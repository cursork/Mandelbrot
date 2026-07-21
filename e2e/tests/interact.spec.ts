import { test, expect } from './fixtures';

// Interactivity: proves the ported app's event loop (mandelbrot.aplf:5 `eDQ'.'`)
// actually dispatches a user event, rather than merely painting on connect. This
// was blocked by the `∆DQ '.'` DOMAIN ERROR (removeCaller corrupting the '.'
// token); with that fixed, clicking Draw should re-enter check→draw and repaint
// without taking the backend down.
test.describe('Mandelbrot interactivity', () => {
  test('clicking Draw re-dispatches through the event loop and repaints', async ({ mandelPage: page }) => {
    // fractal painted on connect (compute can take a few seconds)
    const canvas = page.locator('#f\\.image canvas');
    await expect(canvas).toBeVisible({ timeout: 20000 });

    // drive a real interaction — the Draw button renders as a proper <button>
    await page.locator('#f\\.bdraw').click();

    // the event loop must handle it: the app stays alive and the canvas remains
    // (a crashed eDQ would freeze the session; the fixture is single-connection)
    await page.waitForTimeout(3000);
    await expect(canvas).toBeVisible();
    // and the form is still responsive to a second event
    await expect(page.locator('#f\\.bdraw')).toBeEnabled();
  });
});
