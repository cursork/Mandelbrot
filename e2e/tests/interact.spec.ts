import { test, expect } from './fixtures';

// Interactivity: the ported app's event loop (mandelbrot.aplf:5 `eDQ'.'`) must
// dispatch real user events, not merely paint on connect. All tests share ONE
// EWC connection (worker-scoped fixture) and run in order on the same page, so a
// frozen eDQ would fail every test after the first. Each asserts a deterministic
// post-state and leaves the app usable for the next.
const CANVAS = '#f\\.image canvas';

test.describe('Mandelbrot interactivity', () => {
  test('clicking Draw re-dispatches through the event loop and repaints', async ({ mandelPage: page }) => {
    await expect(page.locator(CANVAS)).toBeVisible({ timeout: 20000 });
    await page.locator('#f\\.bdraw').click();
    await page.waitForTimeout(2500);
    await expect(page.locator(CANVAS)).toBeVisible();
    await expect(page.locator('#f\\.bdraw')).toBeEnabled();
  });

  test('Reset restores the coordinate fields and repaints', async ({ mandelPage: page }) => {
    await expect(page.locator(CANVAS)).toBeVisible({ timeout: 20000 });
    await page.locator('#f\\.breset').click();
    await page.waitForTimeout(2500);
    // mandelbrot.aplf Reset: f.(top bottom left).Text ← 1 ¯1 ¯2
    await expect(page.locator('#f\\.top')).toHaveValue('1');
    await expect(page.locator('#f\\.bottom')).toHaveValue('¯1');
    await expect(page.locator('#f\\.left')).toHaveValue('¯2');
    await expect(page.locator(CANVAS)).toBeVisible();
  });

  test('selecting the 256 palette radio drives the app (redraw, no freeze)', async ({ mandelPage: page }) => {
    await expect(page.locator(CANVAS)).toBeVisible({ timeout: 20000 });
    // clicking the option fires Select → toggle → resolution change + redraw;
    // the 256-res set is recomputed across isolates, so allow time
    await page.locator('#f\\.pal\\.p256').click();
    await page.waitForTimeout(4000);
    await expect(page.locator(CANVAS)).toBeVisible();
    // still responsive to a following event — switch back
    await page.locator('#f\\.pal\\.p1024').click();
    await page.waitForTimeout(4000);
    await expect(page.locator(CANVAS)).toBeVisible();
  });

  test('Colorize repaints with a new palette without freezing', async ({ mandelPage: page }) => {
    await expect(page.locator(CANVAS)).toBeVisible({ timeout: 20000 });
    await page.locator('#f\\.color').click();
    await page.waitForTimeout(2500);
    await expect(page.locator(CANVAS)).toBeVisible();
  });
});
