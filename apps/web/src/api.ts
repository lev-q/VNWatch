import { useEffect, useState } from "react";
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
    public errors?: Record<string, string>,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  options: { signal?: AbortSignal; headers?: Record<string, string> } = {},
): Promise<T> {
  let response: Response;
  try {
    const form = body instanceof FormData;
    response = await fetch("/api" + path, {
      method,
      credentials: "same-origin",
      signal: options.signal,
      headers: {
        ...(body !== undefined && !form
          ? { "Content-Type": "application/json" }
          : {}),
        ...options.headers,
      },
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiError(
      "Không kết nối được VNWatch. Vui lòng thử lại.",
      0,
      "MAT_KET_NOI",
    );
  }
  const json = await response.json().catch(() => null);
  if (
    !response.ok ||
    (json === null && !response.headers.get("content-type")?.includes("json"))
  )
    throw new ApiError(
      json?.message ?? "Máy chủ chưa thể xử lý yêu cầu.",
      response.status,
      json?.code ?? "YEU_CAU_LOI",
      json?.errors,
    );
  return json as T;
}
export function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Không thể xử lý yêu cầu.";
}
export function useRemote<T>(path: string | null, pollMs?: number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(Boolean(path));
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!path) {
      setData(null);
      setBusy(false);
      return;
    }
    const request = new AbortController();
    setError("");
    setBusy(true);
    setData(null);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let first = true;
    const read = () =>
      void api<T>(path, "GET", undefined, { signal: request.signal })
        .then((value) => {
          if (!request.signal.aborted) {
            setData(value);
            setError("");
          }
        })
        .catch((e) => {
          if (!request.signal.aborted && first) setError(errorText(e));
        })
        .finally(() => {
          if (request.signal.aborted) return;
          if (first) setBusy(false);
          first = false;
          if (pollMs) timer = setTimeout(read, pollMs);
        });
    read();
    return () => {
      request.abort();
      clearTimeout(timer);
    };
  }, [path, revision, pollMs]);
  return {
    data,
    busy,
    error,
    reload: () => setRevision((r) => r + 1),
    setData,
  };
}
