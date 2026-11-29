import { defineConfig, devices } from '@playwright/test';

const PORT = 4174;
const BASE = `http://localhost:${PORT}`;

/**
 * End-to-end tests run against the production build with AI switched off (AI_MODE=off),
 * so every Gemini feature exercises its template fallback and results are deterministic.
 * Outdoor air and place search are answered by tests/e2e/stub-open-meteo.mjs, preloaded into the server,
 * so runs never depend on the public Open-Meteo APIs (which rate-limit shared CI runners).
 */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  timeout: 45_000,
  use: { baseURL: BASE, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 5'] } }
  ],
  webServer: {
    command: 'npm run build && node --import ./tests/e2e/stub-open-meteo.mjs build',
    url: BASE,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: { PORT: String(PORT), ORIGIN: BASE, AI_MODE: 'off' }
  }
});
