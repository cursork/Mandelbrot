import { test, expect } from './fixtures';

// Formerly the "gaps" spec: three EWC gaps encoded as expected failures. All
// three are now CLOSED, so they're plain assertions of working features:
//   - colorbutton  — ColorButton class added (classes/colorbutton + client)
//   - trackbar     — Trackbar class added (classes/trackbar + client)
//   - fractal      — renders after the 700⌶+⊃ workaround, the client tree-answer
//                    of State, and the ∆DQ '.' fix that made the app drivable.
test.describe('Mandelbrot × EWC — features (were gaps)', () => {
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
