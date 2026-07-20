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
    await expect(page.locator('#f\\.image')).toBeVisible();
  });

  test('the Palette-size and Precision radio groups render, defaults checked', async ({ mandelPage: page }) => {
    await expect(page.locator('#f\\.pal')).toContainText('Color Palette Size');
    await expect(page.locator('#f\\.prec')).toContainText('Precision');
    // p1024 and p1287 were created with State 1 (checked). ewc-client puts the
    // radio <input> id directly on the object id, so #f.pal.p1024 IS the input.
    await expect(page.locator('#f\\.pal\\.p1024')).toBeChecked();
    await expect(page.locator('#f\\.prec\\.p1287')).toBeChecked();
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
