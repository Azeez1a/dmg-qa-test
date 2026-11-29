// @ts-check
const { defineConfig, devices } = require('@playwright/test');

const isCI = !!process.env.CI;

// Settings both suites share, so the sites treat us as a UK visitor.
const ukVisitor = {
  locale: 'en-GB',
  timezoneId: 'Europe/London',
  // Use the full Chromium browser. The cookie banner never shows up in Playwright's
  // default lightweight headless browser, so the consent steps wouldn't work.
  channel: 'chromium',
  // Optional: send traffic through a UK proxy when running somewhere outside the UK,
  // like GitHub's servers. See the README.
  proxy: process.env.UK_PROXY_SERVER
    ? {
        server: process.env.UK_PROXY_SERVER,
        username: process.env.UK_PROXY_USERNAME,
        password: process.env.UK_PROXY_PASSWORD,
      }
    : undefined,
};

module.exports = defineConfig({
  testDir: './tests',
  retries: isCI ? 2 : 0, // these are live sites, so allow 2 retries in CI (Playwright still marks those as "flaky")
  timeout: 90_000, // max time for a whole test; these pages are heavy with ads and trackers
  expect: { timeout: 15_000 }, // max wait for each check
  reporter: isCI ? [['github'], ['list'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],

  use: {
    actionTimeout: 15_000, // max wait for each click
    navigationTimeout: 45_000, // max wait for each page load
    trace: 'retain-on-failure', // only keep traces and screenshots when a test fails
    screenshot: 'only-on-failure',
  },

  // One project per suite, each with the device the brief asks for.
  projects: [
    {
      name: 'inews-mobile-chrome',
      testMatch: 'inews-analytics-consent.spec.js',
      use: { ...devices['Pixel 7'], ...ukVisitor },
    },
    {
      name: 'newscientist-desktop-chrome-dark',
      testMatch: 'newscientist-dark-mode.spec.js',
      use: { ...devices['Desktop Chrome'], ...ukVisitor, colorScheme: 'dark' },
    },
  ],
});
