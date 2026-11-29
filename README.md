# dmg media QA take-home — Playwright (JS)

Two test suites against live sites:

- **inews.co.uk** (mobile Chrome): the politics page sends a GA4 page view tagged `news/politics` with `gcs=G101` and `npa=1` before any cookie choice. After clicking Accept, the very next GA4 hit has `gcs=G111` and `npa=0` (or no `npa`).
- **newscientist.com** (desktop Chrome, device in dark mode): the site loads in dark mode with nothing saved. After accepting cookies and switching to light, `"light"` is saved and stays after a refresh.

## How to run

```bash
npm ci
npx playwright install chromium
npm test                # run both suites
npm run test:headed     # watch them run in a browser
npm run report          # open the test report
```

Run from a UK internet connection: each test checks this first. Outside the UK, run with `FAKE_UK_LOCATION=true npm test` (this is what CI does, see below).

## What's in the repo

- `tests/` — the two test files
- `tests/helpers/` — small helpers: spotting GA4 hits, finding the cookie banner, making sure the site treats us as a UK visitor
- `playwright.config.js` — devices, retries, timeouts, screenshots and traces on failure
- `.github/workflows/playwright.yml` — runs both suites on every push and pull request

## Things I found

1. **The GA4 address changes.** Before consent, hits went to `region1.google-analytics.com`. After consent, to `region1.analytics.google.com`. So the tests check how the address ends, not the full address.
2. **The next GA4 hit fires before the banner disappears.** So the test starts watching just before clicking Accept, then checks the banner is gone, then checks that hit.
3. **The cookie banner doesn't show in Playwright's default headless browser.** The config uses the full Chromium browser instead (`channel: 'chromium'`).
4. **Accessibility bug:** New Scientist's light/dark switch has no label, so screen readers just say "switch".
5. **Location matters.** The cookie banner asks a location service where you are (inews uses `cmp.dmgmediaprivacy.co.uk/locationjson3.html`, New Scientist uses `cdn.metro.co.uk/geo/locationjson.html`), based on your IP address, not your language setting. GitHub's servers are in the US, and a US visitor gets no banner at all, so the tests can't run there as-is.

## How CI handles location

- **Locally**, each test first checks the site really sees a UK visitor, and stops with a clear message if not.
- **In CI** (`FAKE_UK_LOCATION=true`), each test answers those location requests with "GB" using `page.route()`. Everything else stays live: the real site, the real banner and the real GA4 hits.
- I checked this works before relying on it: faking "US" made the banner disappear, and faking "GB" showed the same UK banner as a real UK visit.
- The trade-off: CI simulates a UK visitor rather than being one. Alternatives were a UK proxy (costs money, and cookie banners often block proxies) or a self-hosted runner in the UK (needs a machine that's always on).

## Relying less on live sites

Run most tests against our own test environment. Replay recorded third-party traffic (`page.routeFromHAR()`), fake the location check, and block real analytics from being sent while still checking what the page tries to send. Keep a few live-site tests like these running on a schedule.

## Broken selectors vs real bug vs flaky test

- **Flaky:** passes when retried, or fails at different places each time (usually timeouts).
- **Broken selector:** fails every time when finding an element, but the screenshot shows the page working fine. The site's code has changed, so update the selector.
- **Real bug:** every element is found, but a value is wrong every time, e.g. `gcs` still `G101` after Accept, or the page going back to dark after a refresh.

## Other browsers and real devices

Add Safari (WebKit) and Firefox to the Playwright config. It's easy to do, but tests take longer and these browsers block trackers differently, so expect new failures to look into. For real phones, use a device cloud like BrowserStack on a schedule. It's more realistic, but slower and costs money, so emulated Chrome stays the quick check on every push.

## Use of AI

I used Claude (Anthropic's AI assistant) as a pair-programmer throughout:

- **Planning and investigation:** mapping out the tests, working out which parts would be hardest, and writing throwaway scripts to inspect the live sites. That's how the GA4 host change, the timing of the post-consent hit and the headless banner issue were found.
- **Code:** drafting the helpers, both test files, `playwright.config.js` and the GitHub Actions workflow, then cleaning up the code and fixing flaky runs.
- **README:** drafting and simplifying the wording.

I reviewed every line, ran the suites repeatedly, broke them on purpose to check they fail for the right reasons, and simplified anything I couldn't explain. I can walk through and defend every decision in the repo.
