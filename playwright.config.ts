import { defineConfig, devices } from "@playwright/test"

const port = 4173

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 5"] } },
  ],
  webServer: {
    command: `bun run start --port ${port}`,
    url: `http://127.0.0.1:${port}/login`,
    reuseExistingServer: !process.env.CI,
    env: {
      SESSION_PASSWORD:
        process.env.SESSION_PASSWORD ??
        "ci-session-password-not-a-real-secret-32",
      BUDDY_API_URL: process.env.BUDDY_API_URL ?? "https://api.example.com",
    },
  },
})
