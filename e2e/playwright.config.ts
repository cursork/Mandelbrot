import { defineConfig } from '@playwright/test';

// Playwright config for the Mandelbrot/EWC e2e suite. Modelled on the ewc-client
// demo suite (ewc-client/playwright.config.ts): tight visual-diff tolerance,
// serial (workers:1, one EWC session), screenshot baselines per spec.
const TEST_TIMEOUT = parseInt(process.env.TEST_TIMEOUT || '60000', 10);
const MAX_DIFF_PIXELS = parseInt(process.env.MAX_DIFF_PIXELS || '100', 10);
const THRESHOLD = parseFloat(process.env.THRESHOLD || '0.2');
const UPDATE_BASELINES = process.env.UPDATE_BASELINES === '1' || process.env.UPDATE_BASELINES === 'true';

export default defineConfig({
  testDir: './tests',
  timeout: TEST_TIMEOUT,
  expect: {
    timeout: 10000,
    toHaveScreenshot: { maxDiffPixels: MAX_DIFF_PIXELS, threshold: THRESHOLD },
  },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    actionTimeout: 10000,
    trace: 'retain-on-failure',
    screenshot: process.env.SCREENSHOTS === 'always' ? 'on' : 'only-on-failure',
  },
  snapshotDir: 'tests/baselines/screenshots',
  snapshotPathTemplate: '{snapshotDir}/{testFileDir}/{testFileName}-snapshots/{arg}{ext}',
  updateSnapshots: UPDATE_BASELINES ? 'all' : 'missing',
});
