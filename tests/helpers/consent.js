// Both sites use the same dmg cookie banner: <div data-project="mol-fe-cmp">.
// Its CSS class names look random (e.g. "button_cVc76") and can change with any
// update, so I find the banner by that attribute and the button by its text.

const consentBanner = (page) => page.locator('[data-project="mol-fe-cmp"]');

const acceptButton = (page) =>
  consentBanner(page).getByRole('button', { name: 'Accept', exact: true });

module.exports = { consentBanner, acceptButton };
