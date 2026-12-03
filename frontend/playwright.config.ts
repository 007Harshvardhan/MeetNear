import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests against the real stack:
 *   docker compose up -d postgres mailpit   (repo root)
 *   DEMO_DATA=true RATE_LIMIT_REGISTER_PER_HOUR=1000 RATE_LIMIT_FORGOT_PER_HOUR=1000 ./mvnw spring-boot:run   (backend/)
 *   (the suite signs up many accounts from one IP, so the per-IP limits are raised for local runs)
 *   npm run dev                             (frontend/, NEXT_PUBLIC_AUTH_MODE=http)
 * then: npm run test:e2e
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  // The dev server compiles pages on first hit; give assertions room when many tests run at once.
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
