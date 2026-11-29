const { expect } = require('@playwright/test');

// The cookie banner depends on which country the site thinks you're in.
// It finds out by calling a location service, which works it out from your IP
// address. Setting the language and timezone doesn't change that.
// The two sites use different location services:
const LOCATION_SERVICES = [
  'https://cmp.dmgmediaprivacy.co.uk/locationjson3.html', // inews
  'https://cdn.metro.co.uk/geo/locationjson.html', // New Scientist
];

// Locally (on a UK connection): check the location services really see us in the UK.
// If not, stop with a clear message instead of failing later for a confusing reason.
async function expectUkVisitor(page) {
  for (const url of LOCATION_SERVICES) {
    const response = await page.request.get(url);
    expect(response.ok(), `${url} returned HTTP ${response.status()}`).toBeTruthy();

    const location = JSON.parse(await response.text());
    expect(
      location.Country,
      `These tests need a UK visitor, but ${url} sees this machine as "${location.Country}". ` +
        'Run from the UK, or set FAKE_UK_LOCATION=true (see README).',
    ).toBe('GB');
  }
}

// In CI (GitHub's servers are in the US): answer the location requests ourselves
// with "GB". Everything else stays live: the real sites, the real banners and the
// real GA4 hits. I tested this on both sites: faking "US" hides the banner, faking
// "GB" shows the same UK banner as a real UK visit.
async function fakeUkLocation(page) {
  const body = JSON.stringify({ Country: 'GB', REGION_CODE: 'EN', CITY: 'LONDON', INEU: true, INUS: false });
  for (const url of LOCATION_SERVICES) {
    await page.route(`${url}**`, (route) =>
      route.fulfill({
        status: 200,
        headers: { 'access-control-allow-origin': '*' },
        contentType: 'application/json',
        body,
      }),
    );
  }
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
