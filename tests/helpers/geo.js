const { expect } = require('@playwright/test');

// The cookie banner depends on which country the site thinks you're in.
// It finds out by calling this location service, which works it out from your IP
// address. Setting the language and timezone doesn't change that.

const CMP_LOCATION_URL = 'https://cmp.dmgmediaprivacy.co.uk/locationjson3.html';

// Locally (on a UK connection): check the site really sees us as a UK visitor.
// If not, stop with a clear message instead of failing later for a confusing reason.
async function expectUkVisitor(page) {
  const response = await page.request.get(CMP_LOCATION_URL);
  expect(response.ok(), `CMP location endpoint returned HTTP ${response.status()}`).toBeTruthy();

  const location = JSON.parse(await response.text());
  expect(
    location.Country,
    `These tests need a UK visitor, but the site sees this runner as "${location.Country}". ` +
      'Run from the UK, or set FAKE_UK_LOCATION=true (see README).',
  ).toBe('GB');
}

// In CI (GitHub's servers are in the US): answer the banner's location request
// ourselves with "GB". Everything else stays live: the real site, the real banner
// and the real GA4 hits. I tested this: faking "US" hides the banner, faking "GB"
// shows the same UK banner as a real UK visit.
async function fakeUkLocation(page) {
  await page.route(`${CMP_LOCATION_URL}**`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html', // same as the real response
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ Country: 'GB', REGION_CODE: 'EN', CITY: 'LONDON', INEU: true, INUS: false }),
    }),
  );
}

// Called before each test: fake the UK location if FAKE_UK_LOCATION is set,
// otherwise check we really are in the UK.
async function useUkVisitor(page) {
  if (process.env.FAKE_UK_LOCATION === 'true') {
    await fakeUkLocation(page);
  } else {
    await expectUkVisitor(page);
  }
}

module.exports = { useUkVisitor };
