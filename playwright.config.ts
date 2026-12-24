import { SOFTWARE_GL_ARGS } from "@johnmorrisdotca/kazoku-ui/testing";
import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.TEST_PORT ?? 9126);
if (!Number.isInteger(port) || port < 9125 || port > 9149) throw new Error("TEST_PORT must be in 9125 to 9149.");
const baseURL = `http://127.0.0.1:${port}/`;

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.demo.ts",
  reporter: "list",
  globalSetup: "@johnmorrisdotca/kazoku-ui/testing/global-setup",
  use: { baseURL, locale: "en-US", reducedMotion: "reduce", launchOptions: { args: [...SOFTWARE_GL_ARGS] } },
  webServer: { command: `node scripts/dev.mjs ${port}`, url: baseURL, reuseExistingServer: false },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] } },
    { name: "desk", use: { viewport: { width: 1366, height: 900 } } },
  ],
});
