// Helpers for spotting GA4 hits and reading what's in them.
//
// GA4 doesn't always send to the same address. On inews the first hit went to
// region1.google-analytics.com, and after accepting cookies it went to
// region1.analytics.google.com. So I check how the address ends, not the full name.

const GA4_HOST = /(^|\.)(google-analytics\.com|analytics\.google\.com)$/i;

// Returns true if this request is a GA4 hit.
// It must go to a Google Analytics address, use the /g/collect path, and have an
// ID starting with "G-". That last check skips Google Ads hits (they start "AW-").
function isGa4Hit(request) {
  let url;
  try {
    url = new URL(request.url());
  } catch {
    return false;
  }
  return (
    GA4_HOST.test(url.hostname) &&
    url.pathname.endsWith('/g/collect') &&
    (url.searchParams.get('tid') || '').startsWith('G-')
  );
}

// Returns the events in a GA4 hit as a list of { name: value } objects.
// Most values are in the URL. Sometimes GA4 bundles several events into one request,
// with one event per line in the body. This handles both cases.
function getGa4Events(request) {
  const url = new URL(request.url());
  const shared = Object.fromEntries(url.searchParams);
  const body = request.postData() || '';
  const lines = body.split(/\r?\n/).filter((line) => line.trim() !== '');

  if (lines.length === 0) return [shared];
  return lines.map((line) => ({ ...shared, ...Object.fromEntries(new URLSearchParams(line)) }));
}

module.exports = { isGa4Hit, getGa4Events };
