// Suite 1: inews.co.uk analytics and cookie consent (mobile Chrome)
const { test, expect } = require('@playwright/test');
const { isGa4Hit, getGa4Events } = require('./helpers/ga4');
const { consentBanner, acceptButton } = require('./helpers/consent');
const { expectUkVisitor } = require('./helpers/geo');

const POLITICS_URL = 'https://inews.co.uk/category/news/politics';

test.describe('inews.co.uk — GA4 page view and consent', () => {
  test.beforeEach(async ({ page }) => {
    await expectUkVisitor(page);
  });

  test('pre-consent page_view is tagged news/politics, and the very next hit after Accept reflects consent', async ({
    page,
  }) => {
    // Start watching for the page_view before opening the page, so we can't miss it.
    const pageViewRequest = page.waitForRequest(
      (req) => isGa4Hit(req) && getGa4Events(req).some((e) => e.en === 'page_view'),
    );

    await page.goto(POLITICS_URL, { waitUntil: 'domcontentloaded' });

    await test.step('GA4 page_view fires before any consent choice, tagged news/politics with gcs=G101 and npa=1', async () => {
      const pageView = getGa4Events(await pageViewRequest).find((e) => e.en === 'page_view');

      expect(pageView['ep.sub_channel_1'], 'sub-channel').toBe('news/politics');
      expect(pageView.gcs, 'consent state (gcs)').toBe('G101');
      expect(pageView.npa, 'non-personalised ads flag (npa)').toBe('1');

      // The banner is still showing, so this page view really did happen before any choice.
      await expect(acceptButton(page)).toBeVisible();
    });

    await test.step('Accept consent: banner leaves the DOM and the very next GA4 hit has gcs=G111 and npa=0/absent', async () => {
      // The next GA4 hit goes out almost straight after the click, a few seconds
      // before the banner disappears. So I start watching just before clicking.
      // waitForRequest catches the first hit that comes in, so this really is the next one.
      const nextHitRequest = page.waitForRequest(isGa4Hit);

      await acceptButton(page).click();
      await expect(consentBanner(page), 'consent banner removed from the DOM').toHaveCount(0);

      const nextHit = await nextHitRequest;
      const [firstEvent] = getGa4Events(nextHit);

      expect(firstEvent.gcs, `consent state (gcs) on next hit, event "${firstEvent.en}"`).toBe('G111');
      expect(['0', undefined], 'npa should be 0 or absent').toContain(firstEvent.npa);
    });
  });
});
