import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const cert = fileURLToPath(
  new URL("../../storage/certs/localhost.crt", import.meta.url),
);
const api = process.env.VNWATCH_API_TARGET || "http://127.0.0.1:3001";
const proxy = { "/api": { target: api }, "/uploads": { target: api } };
export default defineConfig({
  plugins: [react(), tailwind()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    proxy,
    https:
      process.env.VNWATCH_DEV_HTTPS === "1" && existsSync(cert)
        ? {
            cert: readFileSync(cert),
            key: readFileSync(cert.replace(/\.crt$/, ".key")),
          }
        : undefined,
  },
  preview: { host: "127.0.0.1", port: 4173, proxy },
});
