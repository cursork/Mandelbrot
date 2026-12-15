import { test, expect } from './fixtures';

// The mechanically ⎕WC→eWC ported Mandelbrot builds its whole control panel on
// connect (init). These assert the parts EWC already renders correctly — i.e.
// the mechanical port "just works" for standard ⎕WC widgets.
test.describe('Mandelbrot control panel', () => {
  test('the form renders', async ({ mandelPage: page }) => {
    await expect(page.locator('#f')).toBeVisible();
  });

  const buttons: [string, string][] = [
    ['bdraw', 'Draw'],
    ['bedit', 'Edit'],
    ['bsave', 'Save'],
    ['breset', 'Reset'],
    ['bquit', 'Quit'],
    ['bhelp', 'Help'],
    ['color', 'Colorize'],
  ];

  test('all action buttons render with their labels', async ({ mandelPage: page }) => {
    for (const [id, label] of buttons) {
      const btn = page.locator(`#f\\.${id}`);
      await expect(btn, `#f.${id} should be visible`).toBeVisible();
      await expect(btn, `#f.${id} should read "${label}"`).toContainText(label);
    }
  });

  test('the image element is present', async ({ mandelPage: page }) => {
    // #f.image is a zero-size positioned wrapper (the canvas inside carries the
    // box, asserted in gaps.spec) — presence, not visibility, is the contract
    await expect(page.locator('#f\\.image')).toBeAttached();
  });

  test('the Palette-size and Precision radio groups render with their options', async ({ mandelPage: page }) => {
    // Assert the groups and their option labels render — NOT the DOM element
    // type. EWC may render a radio as a styled <div> with click handling; what
    // matters is that the option is present and (below, in interact.spec) that
    // selecting it drives the app. Which one is "checked" is behaviour, tested
    // by interaction, not by asserting an <input> exists.
    await expect(page.locator('#f\\.pal')).toContainText('Color Palette Size');
    await expect(page.locator('#f\\.pal')).toContainText('256');
    await expect(page.locator('#f\\.pal')).toContainText('1024');
    await expect(page.locator('#f\\.prec')).toContainText('Precision');
    await expect(page.locator('#f\\.prec')).toContainText('645');
    await expect(page.locator('#f\\.prec')).toContainText('1287');
  });

  test('the zoom Combo and coordinate labels render', async ({ mandelPage: page }) => {
    await expect(page.locator('#f\\.zoom')).toBeVisible();
    await expect(page.locator('#f\\.labs')).toContainText('Top');
    await expect(page.locator('#f\\.labs')).toContainText('Bottom');
    await expect(page.locator('#f\\.labs')).toContainText('Left');
  });

  test('the deep-zoom coordinate edits carry their initial values', async ({ mandelPage: page }) => {
    // longnumeric fields; the Edit <input> id is the object id, so #f.top IS the
    // input. ¯ is the APL high-minus as delivered in the WC Text.
    await expect(page.locator('#f\\.top')).toHaveValue('1.25');
    await expect(page.locator('#f\\.bottom')).toHaveValue('¯1.25');
    await expect(page.locator('#f\\.left')).toHaveValue('¯2.25');
  });
});
