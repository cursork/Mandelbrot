import { test, expect } from './fixtures';

// Closed gaps — now plain feature assertions:
//   - colorbutton  — ColorButton class added (classes/colorbutton + client)
//   - trackbar     — Trackbar class added (classes/trackbar + client)
//   - fractal      — renders after the 700⌶+⊃ workaround, client tree-answer of
//                    State, and the ∆DQ '.' fix that made the app drivable.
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

// Remaining gap, encoded as an EXPECTED FAILURE (test.fail). The drag-select →
// zoom flow is not wired end-to-end: the image's capture rect sends a single
// MouseDown (utils/handleMouseDown) but not the mousemove/mouseup stream that
// selectrect → updaterect → drawrect needs to compute a zoom region — the
// "synchronous ⎕WG per mouse-move" frontier flagged at the outset. When it's
// implemented, this test UNEXPECTEDLY PASSES and Playwright flags it, prompting
// removal of test.fail() here.
test.describe('Mandelbrot × EWC — remaining gaps (expected failures)', () => {
  test('drag-selecting a region on the image zooms in (coordinates change)', async ({ mandelPage: page }) => {
    test.fail();
    await expect(page.locator('#f\\.image canvas')).toBeVisible({ timeout: 20000 });
    const before = await page.locator('#f\\.top').inputValue();
    const box = await page.locator('#f\\.image').boundingBox();
    if (!box) throw new Error('no image bounding box');
    await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.35);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(3000);
    const after = await page.locator('#f\\.top').inputValue();
    expect(after).not.toEqual(before);
  });
});
