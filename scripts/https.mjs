import { mkdir, access } from "node:fs/promises";
import { execFileSync } from "node:child_process";
await mkdir("storage/certs", { recursive: true });
try {
  await access("storage/certs/localhost.crt");
} catch {
  execFileSync(
    "openssl",
    [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-sha256",
      "-nodes",
      "-days",
      "30",
      "-subj",
      "/CN=localhost",
      "-addext",
      "subjectAltName=DNS:localhost,IP:127.0.0.1",
      "-keyout",
      "storage/certs/localhost.key",
      "-out",
      "storage/certs/localhost.crt",
    ],
    { stdio: "ignore" },
  );
}
console.log("Chứng chỉ cục bộ đã sẵn sàng. Mở https://localhost:5173.");
const { spawn } = await import("node:child_process");
const child = spawn("pnpm", ["dev"], {
  shell: process.platform === "win32",
  stdio: "inherit",
  env: {
    ...process.env,
    WEB_ORIGIN: "https://localhost:5173",
    VNWATCH_DEV_HTTPS: "1",
  },
});
process.on("SIGINT", () => child.kill("SIGINT"));
process.on("SIGTERM", () => child.kill("SIGTERM"));
child.on("exit", (code) => {
  process.exitCode = code ?? 0;
});
