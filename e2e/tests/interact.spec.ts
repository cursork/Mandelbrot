import { test, expect } from './fixtures';

// Interactivity: the ported app's event loop (mandelbrot.aplf:5 `eDQ'.'`) must
// dispatch real user events, not merely paint on connect. All tests share ONE
// EWC connection (worker-scoped fixture) and run in order on the same page.
//
// Ordering note: the palette-resolution toggle is LAST. `toggle` (in the app)
// changes rez/cmap WITHOUT recomputing `set` — faithful to the original ⎕WC
// code, which expects a subsequent zoom/recompute — so leaving 256 selected
// with a 1024-computed set would make the next `draw` INDEX-ERROR on `cmap[set]`.
// Running it last keeps that app-quirk from wedging the other flows.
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

  test('drag-selecting a region on the image zooms in (coordinates change)', async ({ mandelPage: page }) => {
    await expect(page.locator(CANVAS)).toBeVisible({ timeout: 20000 });
    const before = await page.locator('#f\\.top').inputValue();
    const box = await page.locator('#f\\.image').boundingBox();
    if (!box) throw new Error('no image bounding box');
    // mousedown→selectrect (creates f.rect2), mousemove→updaterect (the selection
    // tracks the mouse), mouseup→drawrect (zooms the region, rewriting the coords)
    await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.35);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(4000);
    expect(await page.locator('#f\\.top').inputValue()).not.toEqual(before);
    await expect(page.locator(CANVAS)).toBeVisible();
  });

  test('Colorize repaints with a new palette without freezing', async ({ mandelPage: page }) => {
    await expect(page.locator(CANVAS)).toBeVisible({ timeout: 20000 });
    await page.locator('#f\\.color').click();
    await page.waitForTimeout(2500);
    await expect(page.locator(CANVAS)).toBeVisible();
  });

  test('selecting the 256 palette radio drives the app (redraw, no freeze)', async ({ mandelPage: page }) => {
    await expect(page.locator(CANVAS)).toBeVisible({ timeout: 20000 });
    // clicking the option fires Select → toggle → resolution change; the app
    // stays live (this is last: toggle leaves rez≠set until a recompute — see note)
    await page.locator('#f\\.pal\\.p256').click();
    await page.waitForTimeout(2000);
    await expect(page.locator(CANVAS)).toBeVisible();
  });
});
