import { z } from "zod";
export class ApiFault extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public errors?: Record<string, string>,
  ) {
    super(message);
  }
}
export function fail(
  status: number,
  code: string,
  message: string,
  errors?: Record<string, string>,
): never {
  throw new ApiFault(status, code, message, errors);
}
export function input<S extends z.ZodTypeAny>(
  schema: S,
  value: unknown,
): z.output<S> {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  return fail(
    422,
    "DU_LIEU_KHONG_HOP_LE",
    "Vui lòng kiểm tra lại thông tin.",
    Object.fromEntries(
      parsed.error.issues.map((issue) => [
        issue.path.join(".") || "_",
        issue.message,
      ]),
    ),
  );
}
