import { defineConfig } from '@playwright/test';

/**
 * Records the ~2 minute demo video (WebM, 1280×720, with on-screen captions) against the live site,
 * so the real Gemini answers appear. Run: `npm run demo:video` (optionally DEMO_URL=http://localhost:4173).
 * The video lands in demo-output/ (git-ignored).
 */
export default defineConfig({
  testDir: 'tests/demo',
  outputDir: 'demo-output',
  timeout: 240_000,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: process.env.DEMO_URL ?? 'https://aangan-598370845591.asia-south1.run.app',
    viewport: { width: 1280, height: 720 },
    video: { mode: 'on', size: { width: 1280, height: 720 } },
    launchOptions: { slowMo: 120 },
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata'
  }
});
