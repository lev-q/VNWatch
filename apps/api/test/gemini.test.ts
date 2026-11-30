import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { M, INTENT } from "@vnwatch/shared";
import { env } from "../src/config";
import { AIServiceGateway } from "../src/boundary/AIServiceGateway";
import {
  GeminiConversation,
  GEMINI_MODEL,
  productSearch,
} from "../src/boundary/GeminiConversation";

const saved = { ...env };
const reply = (parts: unknown[]) =>
  new Response(
    JSON.stringify({
      candidates: [{ finishReason: "STOP", content: { role: "model", parts } }],
    }),
    { status: 200 },
  );
const final = {
  text: "Mình đã đọc dữ liệu cửa hàng.",
  products: ["CS-001"],
  handoff: false,
  clarification: false,
};
beforeEach(() =>
  Object.assign(env, {
    LLM_PROVIDER: "gemini",
    LLM_API_KEY: "qa-placeholder-only",
    LLM_MODEL: GEMINI_MODEL,
    AI_FORCE_ERROR: "false",
    LLM_TIMEOUT_MS: 15000,
  }),
);
afterEach(() => {
  vi.unstubAllGlobals();
  Object.assign(env, saved);
});

describe("Gemini và công cụ dữ liệu cửa hàng", () => {
  it("chưa có khóa thì không gọi mạng và vẫn dùng luật cục bộ", async () => {
    env.LLM_API_KEY = "";
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const gateway = new AIServiceGateway();
    expect(gateway.supportsConversation).toBe(false);
    expect(gateway.model).toBe("mock");
    const fallback = { yDinh: INTENT.unknown, tieuChi: {}, thieu: [] };
    expect(
      await gateway.goiAPI({ system: "test", data: "test" }, fallback),
    ).toEqual(fallback);
    expect(await gateway.tuVanDuLieu({}, vi.fn())).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("đọc công cụ rồi tổng hợp câu trả lời, giữ chữ ký tư duy và ID của Google", async () => {
    const call = {
      functionCall: {
        name: "xemSanPham",
        args: { maSP: "CS-001" },
        id: "call-1",
      },
      thoughtSignature: "provider-signature",
    };
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(reply([call]))
      .mockResolvedValueOnce(reply([{ text: JSON.stringify(final) }]));
    vi.stubGlobal("fetch", fetcher);
    const reader = vi
      .fn()
      .mockResolvedValue({ sanPham: [{ maSP: "CS-001", soLuongTon: 3 }] });
    const gateway = new AIServiceGateway();
    expect(gateway.supportsConversation).toBe(true);
    expect(
      await gateway.tuVanDuLieu({ cauHoi: "Có nhiều hàng không?" }, reader),
    ).toEqual(final);
    expect(reader).toHaveBeenCalledWith("xemSanPham", { maSP: "CS-001" });
    const [url, options] = fetcher.mock.calls[1];
    expect(new URL(url).hostname).toBe("generativelanguage.googleapis.com");
    expect(String(url).includes(env.LLM_API_KEY!)).toBe(false);
    const body = JSON.parse(options.body);
    expect(body.contents[1].parts[0].thoughtSignature).toBe(
      "provider-signature",
    );
    expect(body.contents[2].parts[0].functionResponse).toMatchObject({
      id: "call-1",
      name: "xemSanPham",
      response: { data: { sanPham: [{ soLuongTon: 3 }] } },
    });
    expect(
      body.tools[0].functionDeclarations.map((t: { name: string }) => t.name),
    ).toEqual(["timSanPham", "xemSanPham", "traCuuChinhSach", "traLoiKhach"]);
  });
  it("không thực thi công cụ ghi dữ liệu hoặc tên công cụ lạ", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(
        reply([
          { functionCall: { name: "xoaSanPham", args: { maSP: "CS-001" } } },
        ]),
      );
    vi.stubGlobal("fetch", fetcher);
    const reader = vi.fn();
    await expect(
      new GeminiConversation(GEMINI_MODEL).answer({}, reader),
    ).rejects.toThrow(M.CHATBOT_AI_LOI);
    expect(reader).not.toHaveBeenCalled();
  });
  it("nhận câu trả lời có cấu trúc từ traLoiKhach mà không thực thi như công cụ đọc", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          reply([{ functionCall: { name: "traLoiKhach", args: final } }]),
        ),
    );
    const reader = vi.fn();
    expect(
      await new GeminiConversation(GEMINI_MODEL).answer({}, reader),
    ).toEqual(final);
    expect(reader).not.toHaveBeenCalled();
  });
  it("thử lại một lần khi Google tạm thời trả 503, trong cùng timeout", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(
        reply([{ functionCall: { name: "traLoiKhach", args: final } }]),
      );
    vi.stubGlobal("fetch", fetcher);
    expect(
      await new GeminiConversation(GEMINI_MODEL).answer({}, vi.fn()),
    ).toEqual(final);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("giới hạn số vòng công cụ, không lặp vô hạn", async () => {
    const fetcher = vi
      .fn()
      .mockImplementation(async () =>
        reply([
          { functionCall: { name: "xemSanPham", args: { maSP: "CS-001" } } },
        ]),
      );
    vi.stubGlobal("fetch", fetcher);
    const reader = vi.fn().mockResolvedValue({});
    await expect(
      new GeminiConversation(GEMINI_MODEL).answer({}, reader),
    ).rejects.toThrow(M.CHATBOT_AI_LOI);
    expect(fetcher).toHaveBeenCalledTimes(4);
    expect(reader).toHaveBeenCalledTimes(3);
  });
  it.each([401, 403, 429, 503])(
    "ẩn phản hồi lỗi Google và không lộ khóa khi HTTP %i",
    async (status) => {
      vi.stubGlobal(
        "fetch",
        vi
          .fn()
          .mockResolvedValue(
            new Response("provider detail must not reach client", { status }),
          ),
      );
      await expect(
        new GeminiConversation(GEMINI_MODEL).answer({}, vi.fn()),
      ).rejects.toThrow(M.CHATBOT_AI_LOI);
    },
  );
  it("chặn JSON lỗi, đầu ra bị cắt và dữ liệu ngoài cấu trúc", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(reply([{ text: "không phải JSON" }]))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                finishReason: "MAX_TOKENS",
                content: { parts: [{ text: JSON.stringify(final) }] },
              },
            ],
          }),
        ),
      )
      .mockResolvedValueOnce(
        reply([
          {
            text: JSON.stringify({ ...final, link: "https://outside.example" }),
          },
        ]),
      );
    vi.stubGlobal("fetch", fetcher);
    for (let i = 0; i < 3; i++)
      await expect(
        new GeminiConversation(GEMINI_MODEL).answer({}, vi.fn()),
      ).rejects.toThrow(M.CHATBOT_AI_LOI);
  });
  it("hết thời gian thì trả lỗi có thể thử lại", async () => {
    env.LLM_TIMEOUT_MS = 500;
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url, options) =>
          new Promise((_resolve, reject) =>
            options.signal.addEventListener(
              "abort",
              () => reject(new Error("timeout")),
              { once: true },
            ),
          ),
      ),
    );
    await expect(
      new GeminiConversation(GEMINI_MODEL).answer({}, vi.fn()),
    ).rejects.toThrow(M.CHATBOT_AI_LOI);
  });
  it("tham số tra cứu bị giới hạn và không chấp nhận SQL/quyền do mô hình tự thêm", () => {
    expect(
      productSearch.safeParse({ tuKhoa: "Casio", sql: "DELETE FROM sanpham" })
        .success,
    ).toBe(false);
    expect(productSearch.safeParse({ giaTu: -1 }).success).toBe(false);
    expect(
      productSearch.safeParse({ tuKhoa: "Casio", conHang: false }).success,
    ).toBe(true);
  });
});
