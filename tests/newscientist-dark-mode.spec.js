// Suite 2: newscientist.com dark mode and cookie consent (desktop Chrome, device set to dark)
const { test, expect } = require('@playwright/test');
const { consentBanner, acceptButton } = require('./helpers/consent');
const { expectUkVisitor } = require('./helpers/geo');

const HOME_URL = 'https://www.newscientist.com/';
const STORAGE_KEY = 'colourSchemeAppearance';

const readStoredScheme = (page) =>
  page.evaluate((key) => window.localStorage.getItem(key), STORAGE_KEY);

test.describe('newscientist.com — dark mode default and light override', () => {
  test.beforeEach(async ({ page }) => {
    await expectUkVisitor(page);
  });

  test('loads dark from the device setting, and a manual switch to light persists over a refresh', async ({
    page,
  }) => {
    const html = page.locator('html');
    // The light/dark switch has no label, so I find it as "the switch inside the header".
    // That's also an accessibility issue: screen readers just say "switch".
    const appearanceSwitch = page.locator('header').getByRole('switch');

    await page.goto(HOME_URL, { waitUntil: 'domcontentloaded' });

    await test.step('defaults to dark with nothing stored yet', async () => {
      // First make sure the browser really is pretending to be in dark mode.
      expect(await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches)).toBe(true);

      await expect(html).toHaveAttribute('data-theme', 'dark');
      expect(await readStoredScheme(page), `${STORAGE_KEY} should not be set yet`).toBeNull();
    });

    await test.step('accept the consent modal and confirm it is removed from the DOM', async () => {
      await acceptButton(page).click();
      await expect(consentBanner(page)).toHaveCount(0);
    });

    await test.step('switch to light in the header: data-theme="light" and the choice is stored', async () => {
      await expect(appearanceSwitch).toBeChecked(); // ticked means dark
      await appearanceSwitch.click();

      await expect(appearanceSwitch).not.toBeChecked();
      await expect(html).toHaveAttribute('data-theme', 'light');
      // The site might save the choice a moment later, so keep checking for a few seconds.
      await expect.poll(() => readStoredScheme(page)).toBe('light');
    });

    await test.step('after a refresh, the stored light choice still beats the device dark setting', async () => {
      await page.reload({ waitUntil: 'domcontentloaded' });

      // The device is still in dark mode, but the saved choice should win.
      expect(await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches)).toBe(true);
      await expect(html).toHaveAttribute('data-theme', 'light');
      expect(await readStoredScheme(page)).toBe('light');
      // The site remembered the cookie choice, so the banner isn't covering the switch.
      await expect(appearanceSwitch).toBeVisible();
      await expect(appearanceSwitch).not.toBeChecked();
    });
  });
});
