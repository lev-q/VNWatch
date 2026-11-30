import { config as dotenv } from "dotenv";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { z } from "zod";

export const root = fileURLToPath(new URL("../../../", import.meta.url));
dotenv({ path: resolve(root, ".env") });
const schema = z.object({
  DATABASE_URL: z
    .string()
    .url()
    .refine((v) => v.startsWith("mysql://")),
  JWT_SECRET: z.string().min(32),
  PORT: z.coerce.number().int().min(1).default(3001),
  WEB_ORIGIN: z.string().url().default("http://localhost:5173"),
  STORAGE_DIR: z.string().optional(),
  LLM_PROVIDER: z
    .enum(["mock", "openai", "anthropic", "gemini"])
    .default("mock"),
  LLM_MODEL: z.string().optional(),
  LLM_API_KEY: z.string().optional(),
  LLM_TIMEOUT_MS: z.coerce.number().int().min(500).max(60000).default(15000),
  AI_FORCE_ERROR: z.string().optional(),
  VISUAL_SEARCH_MODE: z.enum(["mau-hash", "clip"]).default("mau-hash"),
  VISUAL_SEARCH_THRESHOLD: z.coerce.number().min(0).max(1).default(0.62),
  PAYMENT_WEBHOOK_SECRET: z.string().min(32),
  PAYMENT_FORCE_ERROR: z.string().optional(),
  VIETQR_MODE: z.enum(["mock", "manual"]).default("mock"),
  VNPAY_MODE: z.enum(["mock", "real"]).default("mock"),
  VNPAY_TMN_CODE: z.string().optional(),
  VNPAY_HASH_SECRET: z.string().optional(),
  VNPAY_RETURN_URL: z.string().optional(),
  BANK_BIN: z
    .string()
    .regex(/^\d{6}$/)
    .default("970436"),
  BANK_ACCOUNT: z
    .string()
    .regex(/^\d{5,20}$/)
    .default("0000000000"),
  BANK_ACCOUNT_NAME: z.string().default("VNWATCH DEMO"),
  BANK_NAME: z.string().trim().default(""),
  SMTP_URL: z.string().optional(),
});
export const env = schema.parse(process.env);
export const storage = resolve(env.STORAGE_DIR || resolve(root, "storage"));
