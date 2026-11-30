import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 60_000,
  reporter: "list",
  use: {
    baseURL: process.env.VNWATCH_WEB_URL ?? "http://localhost:5173",
    viewport: { width: 1440, height: 950 },
    launchOptions: process.env.VNWATCH_CHROMIUM
      ? { executablePath: process.env.VNWATCH_CHROMIUM }
      : undefined,
  },
  webServer: [
    {
      command: "pnpm --filter @vnwatch/api start",
      url: `http://127.0.0.1:${process.env.PORT || 3001}/api/health`,
      reuseExistingServer: true,
      timeout: 30_000,
    },
    {
      command: "pnpm --filter @vnwatch/web dev",
      url: "http://localhost:5173",
      reuseExistingServer: true,
      timeout: 30_000,
    },
  ],
});
