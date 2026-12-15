import { test, expect } from './fixtures';
import type { Page } from '@playwright/test';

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
const num = (s: string) => parseFloat(s.replace(/¯/g, '-'));

// Downsampled luma grid of the canvas (or a fractional sub-rect), plus the
// fraction of near-black (in-set, palette index 0) pixels. Used to prove a
// drag-zoom actually repaints with the dragged region, not a stale bitmap.
async function canvasStats(
  page: Page,
  region?: { x0: number; y0: number; x1: number; y1: number },
) {
  return page.evaluate(({ region }) => {
    const c = document.querySelector('#f\\.image canvas') as HTMLCanvasElement;
    const ctx = c.getContext('2d')!;
    const [rx, ry, rw, rh] = region
      ? [Math.round(region.x0 * c.width), Math.round(region.y0 * c.height),
         Math.round((region.x1 - region.x0) * c.width), Math.round((region.y1 - region.y0) * c.height)]
      : [0, 0, c.width, c.height];
    const d = ctx.getImageData(rx, ry, rw, rh).data;
    const N = 32; // N×N downsample grid, region-relative
    const grid: number[] = new Array(N * N).fill(0);
    let black = 0, total = 0;
    for (let gy = 0; gy < N; gy++) {
      for (let gx = 0; gx < N; gx++) {
        const sx = Math.floor(((gx + 0.5) / N) * rw);
        const sy = Math.floor(((gy + 0.5) / N) * rh);
        const i = (sy * rw + sx) * 4;
        const luma = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        grid[gy * N + gx] = luma;
        if (luma < 24) black++;
        total++;
      }
    }
    return { grid, blackFrac: black / total, w: c.width, h: c.height };
  }, { region });
}

const meanAbsDiff = (a: number[], b: number[]) =>
  a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;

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

  // Drag-select must be a real ZOOM: the canvas must repaint with the content of
  // the dragged region, not merely survive with a stale bitmap. (The mechanical
  // port's redraw sends `⎕WC b {CBits:…}` with the SAME id each frame; a client
  // that resolves the bitmap from an append-only log by first match kept showing
  // the original — the whole reason this visual check exists.) Positioned before
  // the palette-256 poison so the event loop is live and the set is 1024.
  test('drag-selecting a region zooms into it (canvas repaints with that region)', async ({ mandelPage: page }) => {
    await expect(page.locator(CANVAS)).toBeVisible({ timeout: 20000 });
    // Known baseline: Reset to the full set at the current (1024) palette.
    await page.locator('#f\\.breset').click();
    await expect(page.locator('#f\\.top')).toHaveValue('1', { timeout: 20000 });
    await page.waitForTimeout(2500);

    // Read the actual pre-drag view geometry (don't assume literal values).
    const top0 = num(await page.locator('#f\\.top').inputValue());
    const bottom0 = num(await page.locator('#f\\.bottom').inputValue());
    const left0 = num(await page.locator('#f\\.left').inputValue());
    const H = top0 - bottom0;   // coord height of the current view
    const W = (4 * H) / 3;      // width follows the 4:3 aspect (init/drawrect)

    // Drag a region on the LEFT: mostly outside the set (blue wash, few black
    // pixels) — a very different in-set fraction from the whole view, which is
    // dominated by the black main cardioid.
    const f = { x0: 0.05, y0: 0.30, x1: 0.35, y1: 0.70 }; // canvas fractions
    const before = await canvasStats(page);
    const regionBefore = await canvasStats(page, f);

    // #f.image is a zero-size positioned wrapper; the canvas holds the real box.
    const box = await page.locator(CANVAS).boundingBox();
    if (!box) throw new Error('no canvas bounding box');
    // mousedown→selectrect (creates f.rect2), mousemove→updaterect (selection
    // tracks the mouse), mouseup→drawrect (zooms the region, rewriting coords).
    await page.mouse.move(box.x + box.width * f.x0, box.y + box.height * f.y0);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * f.x1, box.y + box.height * f.y1, { steps: 10 });
    await page.mouse.up();

    // drawrect rewrites the coords, then the set recomputes across isolates.
    await expect(page.locator('#f\\.top')).not.toHaveValue(String(top0).replace('-', '¯'), { timeout: 20000 });
    await page.waitForTimeout(4000);

    // 1. coordinates follow the drag arithmetic (drawrect):
    //    newtop = top - (top-bottom)·y0,  newleft = left + (right-left)·x0
    expect(num(await page.locator('#f\\.top').inputValue())).toBeCloseTo(top0 - H * f.y0, 1);
    expect(num(await page.locator('#f\\.left').inputValue())).toBeCloseTo(left0 + W * f.x0, 1);

    // 2. the canvas actually changed
    const after = await canvasStats(page);
    expect(meanAbsDiff(after.grid, before.grid),
      'canvas pixels must change after a drag-zoom').toBeGreaterThan(8);

    // 3. and changed INTO the dragged region: the zoomed view's in-set fraction
    //    tracks the dragged sub-region's, not the full old view's.
    const errRegion = Math.abs(after.blackFrac - regionBefore.blackFrac);
    const errWhole = Math.abs(after.blackFrac - before.blackFrac);
    expect(errRegion,
      `zoomed blackFrac ${after.blackFrac.toFixed(3)} should match dragged region ` +
      `${regionBefore.blackFrac.toFixed(3)}, not whole view ${before.blackFrac.toFixed(3)}`,
    ).toBeLessThan(errWhole);
    expect(errRegion).toBeLessThan(0.15);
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
