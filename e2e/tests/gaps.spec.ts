import { test, expect } from './fixtures';

// Closed gaps — now plain feature assertions. (colorbutton + trackbar classes
// added; fractal renders; drag-select→zoom now works and is tested in
// interact.spec, once the EWC event dispatch was made case-insensitive and the
// callback-arg extraction ⎕IO-independent + valence-aware.)
test.describe('Mandelbrot × EWC — features (closed gaps)', () => {
  test('colorbutton renders', async ({ mandelPage: page }) => {
    await expect(page.locator('#f\\.cb')).toBeVisible({ timeout: 5000 });
  });

  test('the speed trackbar renders', async ({ mandelPage: page }) => {
    await expect(page.locator('#f\\.speed')).toBeVisible({ timeout: 5000 });
  });

  test('the fractal renders on a canvas', async ({ mandelPage: page }) => {
    // draw builds a CBits bitmap into f.image; BitmapCanvas paints it. The set is
    // computed across isolates, so allow generous time for the first paint.
    await expect(page.locator('#f\\.image canvas')).toBeVisible({ timeout: 20000 });
  });
});
