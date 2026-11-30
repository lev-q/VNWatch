import { appendFile, mkdir, writeFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import nodemailer from "nodemailer";
import { env, storage } from "../config";
export const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ] ?? c,
  );
async function record(
  file: string,
  action: string,
  fields: Record<string, unknown>,
) {
  const dir = join(storage, "logs");
  await mkdir(dir, { recursive: true });
  await appendFile(
    join(dir, file),
    JSON.stringify({ at: new Date().toISOString(), action, ...fields }) + "\n",
  );
}
export class EventLogger {
  static ghi(action: string, fields: Record<string, unknown> = {}) {
    return record("events.jsonl", action, fields);
  }
  static async dem(action: string, from: Date, to: Date) {
    const raw = await readFile(
      join(storage, "logs/events.jsonl"),
      "utf8",
    ).catch(() => "");
    return raw.split("\n").filter((line) => {
      try {
        const e = JSON.parse(line);
        return (
          e.action === action && new Date(e.at) >= from && new Date(e.at) < to
        );
      } catch {
        return false;
      }
    }).length;
  }
}
export class AuditLogger {
  static ghi(action: string, fields: Record<string, unknown>) {
    return record("audit.jsonl", action, fields);
  }
}
export class Mailer {
  static async xacNhan(maDH: string, to: string, name: string) {
    const dir = join(storage, "outbox");
    await mkdir(dir, { recursive: true });
    const html = `<!doctype html><html lang="vi"><meta charset="utf-8"><h1>VNWatch đã nhận đơn ${escapeHtml(maDH)}</h1><p>Xin chào ${escapeHtml(name)}, vào VNWatch để theo dõi đơn của bạn.</p></html>`;
    await writeFile(join(dir, `${maDH}.html`), html, { mode: 0o600 });
    if (env.SMTP_URL)
      await nodemailer
        .createTransport(env.SMTP_URL)
        .sendMail({
          to,
          from: "VNWatch <no-reply@vnwatch.vn>",
          subject: `VNWatch – Đơn ${maDH}`,
          html,
        });
  }
}
export function recordFailure(error: unknown) {
  console.error(error instanceof Error ? error.message : String(error));
}
