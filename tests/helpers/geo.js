const { expect } = require('@playwright/test');

// The cookie banner depends on which country the site thinks you're in.
// Setting the language and timezone doesn't change that, because the site looks at
// your IP address. So before each test I ask the cookie banner's own location
// service where we are. If it's not the UK, the test stops with a clear message
// instead of failing later for a confusing reason.

const CMP_LOCATION_URL = 'https://cmp.dmgmediaprivacy.co.uk/locationjson3.html';

async function expectUkVisitor(page) {
  const response = await page.request.get(CMP_LOCATION_URL);
  expect(response.ok(), `CMP location endpoint returned HTTP ${response.status()}`).toBeTruthy();

  const location = JSON.parse(await response.text());
  expect(
    location.Country,
    `These tests need a UK visitor, but the site sees this runner as "${location.Country}". ` +
      'Run from the UK or set UK_PROXY_SERVER (see README).',
  ).toBe('GB');
}

module.exports = { expectUkVisitor };
