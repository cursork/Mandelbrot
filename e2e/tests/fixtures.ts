import { test as base, expect, Page, chromium } from '@playwright/test';

const BROWSER_URL = process.env.BROWSER_URL || 'http://localhost:22322';

// ONE EWC connection for the whole (serial, workers:1) run. EWC Browser mode is
// single-session, and the ported app's Initialise churns/NONCEs on reconnect —
// so re-navigating per describe takes the backend down. A worker-scoped fixture
// connects once and shares the page across every spec. The form #f is delivered
// on connect (before the heavy compute), so tests read a static DOM.
export const test = base.extend<object, { mandelPage: Page }>({
  mandelPage: [
    async ({}, use) => {
      const browser = await chromium.launch({ headless: !process.env.HEADED });
      const context = await browser.newContext({ viewport: { width: 1300, height: 1000 } });
      const page = await context.newPage();
      await page.goto(BROWSER_URL, { waitUntil: 'domcontentloaded' });

      // The form arrives over the WS shortly after load; one reload covers the
      // rare case where the socket races the initial HTML.
      let ok = false;
      for (let i = 0; i < 2 && !ok; i++) {
        try {
          await page.waitForSelector('#f', { timeout: 8000 });
          ok = true;
        } catch {
          await page.reload({ waitUntil: 'domcontentloaded' });
        }
      }
      if (!ok) await page.waitForSelector('#f', { timeout: 8000 });

      await use(page);
      await browser.close();
    },
    { scope: 'worker' },
  ],
});

export { expect };
