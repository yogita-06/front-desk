import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { defineConfig, devices } from "@playwright/test";

const localPlaywrightChrome = path.join(
  os.homedir(),
  "AppData",
  "Local",
  "ms-playwright",
  "chromium-1255",
  "chrome-win64",
  "chrome.exe"
);

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:3005",
    trace: "on-first-retry",
    launchOptions: fs.existsSync(localPlaywrightChrome)
      ? { executablePath: localPlaywrightChrome }
      : undefined,
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        ...(fs.existsSync(localPlaywrightChrome) ? {} : { channel: "chrome" }),
      },
    },
  ],
  webServer: {
    command: "npx next start -p 3005",
    url: "http://127.0.0.1:3005/api/health",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
