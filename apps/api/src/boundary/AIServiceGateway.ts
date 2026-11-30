import { z } from "zod";
import { env } from "../config";
import { fail } from "../services/errors";
import { INTENT } from "@vnwatch/shared";
import {
  GEMINI_MODEL,
  GeminiConversation,
  type ReadShopTool,
} from "./GeminiConversation";

export const classification = z.object({
  yDinh: z.enum([
    INTENT.product,
    INTENT.faq,
    INTENT.order,
    INTENT.staff,
    INTENT.unknown,
  ]),
  tieuChi: z
    .object({
      thuongHieu: z.string().max(100).nullable().optional(),
      nganSach: z
        .number()
        .int()
        .positive()
        .max(1_000_000_000)
        .nullable()
        .optional(),
      kieuMay: z.string().max(50).nullable().optional(),
      duongKinh: z.number().min(15).max(70).nullable().optional(),
      giaTu: z
        .number()
        .int()
        .nonnegative()
        .max(1_000_000_000)
        .nullable()
        .optional(),
      giaDen: z
        .number()
        .int()
        .nonnegative()
        .max(1_000_000_000)
        .nullable()
        .optional(),
      giaTuChat: z.boolean().optional(),
      giaDenChat: z.boolean().optional(),
      matTu: z.number().min(15).max(70).nullable().optional(),
      matDen: z.number().min(15).max(70).nullable().optional(),
      loaiThuongHieu: z.string().max(100).nullable().optional(),
      nhomSanPham: z.enum(["dong-ho", "day-deo"]).optional(),
      doRongDay: z.number().min(8).max(40).optional(),
      chatLieuDay: z.string().max(50).optional(),
      gioiTinh: z.string().max(25).nullable().optional(),
      mucDich: z.string().max(70).nullable().optional(),
    })
    .default({}),
  thieu: z.array(z.string().max(40)).max(8).default([]),
});
export type Classification = z.output<typeof classification>;
export interface LLMProvider {
  classify(system: string, chat: string): Promise<Classification>;
  readonly model: string;
}
const models = {
  openai: "gpt-4o-mini",
  anthropic: "claude-haiku-4-5",
  gemini: GEMINI_MODEL,
};
class RemoteProvider implements LLMProvider {
  readonly model: string;
  constructor(readonly provider: keyof typeof models) {
    this.model = env.LLM_MODEL || models[provider];
  }
  async classify(system: string, chat: string) {
    const key = env.LLM_API_KEY!;
    const signal = AbortSignal.timeout(env.LLM_TIMEOUT_MS);
    const options = { method: "POST", signal };
    let response: Response;
    if (this.provider === "openai") {
      response = await fetch("https://api.openai.com/v1/chat/completions", {
        ...options,
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: "system", content: system },
            { role: "user", content: chat },
          ],
          response_format: { type: "json_object" },
          store: false,
        }),
      });
    } else if (this.provider === "anthropic") {
      response = await fetch("https://api.anthropic.com/v1/messages", {
        ...options,
        headers: {
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.model,
          system,
          messages: [{ role: "user", content: chat }],
          max_tokens: 500,
        }),
      });
    } else {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent`,
        {
          ...options,
          headers: {
            "x-goog-api-key": key,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ parts: [{ text: chat }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
        },
      );
    }
    if (!response.ok)
      return fail(503, "AI_LOI", "Trợ lý chưa thể xử lý yêu cầu.");
    const body = await response.json();
    const raw =
      body.choices?.[0]?.message?.content ??
      body.content?.[0]?.text ??
      body.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof raw !== "string")
      return fail(503, "AI_LOI", "Trợ lý chưa thể xử lý yêu cầu.");
    return classification.parse(
      JSON.parse(raw.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, "")),
    );
  }
}
export class AIServiceGateway {
  private provider =
    env.LLM_PROVIDER !== "mock" && env.LLM_API_KEY
      ? new RemoteProvider(env.LLM_PROVIDER)
      : null;
  get model() {
    return this.provider?.model ?? "mock";
  }
  get supportsConversation() {
    return this.provider?.provider === "gemini";
  }
  async tuVanDuLieu(context: unknown, readTool: ReadShopTool) {
    if (!this.supportsConversation || !this.provider) return null;
    return new GeminiConversation(this.provider.model).answer(
      context,
      readTool,
    );
  }
  createRequest(system: string, data: string) {
    return { system, data };
  }
  async goiAPI(
    request: { system: string; data: string },
    fallback: Classification,
  ) {
    if (env.AI_FORCE_ERROR === "true")
      return fail(503, "AI_LOI", "Trợ lý chưa thể xử lý yêu cầu lúc này.");
    return this.provider
      ? this.provider.classify(request.system, request.data)
      : fallback;
  }
}
