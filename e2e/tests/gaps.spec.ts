import { test, expect } from './fixtures';

// Known EWC gaps, encoded as EXPECTED FAILURES (test.fail). Each asserts the
// behaviour the native ⎕WC app has; it fails because EWC lacks the feature.
// When EWC gains it, the test UNEXPECTEDLY PASSES — Playwright reports that as a
// failure, prompting removal of test.fail() here and the matching entry in
// MANDELBROT-EWC-PORT.md.
test.describe('Mandelbrot × EWC gaps (expected failures)', () => {
  test('colorbutton renders [gap B6: no ColorButton class in EWC]', async ({ mandelPage: page }) => {
    test.fail();
    await expect(page.locator('#f\\.cb')).toBeVisible({ timeout: 3000 });
  });

  test('the speed trackbar renders [gap: no TrackBar class in EWC]', async ({ mandelPage: page }) => {
    test.fail();
    await expect(page.locator('#f\\.speed')).toBeVisible({ timeout: 3000 });
  });

  test('the fractal renders on a canvas [gap B8: DIRECT-mode read NONCE halts before draw]', async ({ mandelPage: page }) => {
    test.fail();
    // draw builds a CBits bitmap into f.image; BitmapCanvas paints it.
    await expect(page.locator('#f\\.image canvas')).toBeVisible({ timeout: 3000 });
  });
});
