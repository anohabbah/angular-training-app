import { expect, test } from '@playwright/test';

import { countriesFixture } from './fixtures/countries';
import { expectNoAxeViolations } from './support/axe';
import { mockCountriesApi, mockCountriesApiFailure } from './support/countries-api';
import { mockFlags } from './support/flags';

/**
 * Phase 4 — country-list: the card grid as observed through the served app.
 * The grid renders one card per filtered country, sorted A–Z by common name;
 * each card surfaces flag, name, region, capital and a digit-grouped
 * population; activating a card navigates to its detail route. The non-happy
 * states (flag 404, empty filter) and the four full-page AXE audits each get
 * their own test.
 *
 * Interception is registered BEFORE `goto`, because `CountriesStore`'s `onInit`
 * hook fires `loadAll()` as soon as the store is first injected.
 */

/** Fixture countries sorted A–Z by common name — the grid's expected order. */
const SORTED_COMMON_NAMES = [
  'Australia',
  'Bhutan',
  'Bouvet Island',
  'Brazil',
  'France',
  'Georgia',
  'Germany',
  'Iceland',
  'Japan',
  'South Africa',
  'Vatican City',
];

test.describe('country list grid', () => {
  test.beforeEach(async ({ page }) => {
    await mockCountriesApi(page, countriesFixture);
    await mockFlags(page);
  });

  test('renders one card per fixture country, sorted A–Z by common name', async ({ page }) => {
    await page.goto('/countries');

    const grid = page.getByRole('list', { name: 'Countries list' });
    await expect(grid.locator('app-country-card')).toHaveCount(countriesFixture.length);

    // The card headings, read top-to-bottom, are the fixture names sorted A–Z.
    await expect(grid.getByRole('heading', { level: 3 })).toHaveText(SORTED_COMMON_NAMES);
  });

  test('a card shows its flag, name, region, capital and grouped population', async ({ page }) => {
    await page.goto('/countries');

    // France: capital Paris, region Europe, population 67,391,582.
    const france = page
      .locator('app-country-card')
      .filter({ has: page.getByRole('heading', { level: 3, name: 'France', exact: true }) });

    // The flag image renders with non-empty alt text.
    const flag = france.getByRole('img');
    await expect(flag).toBeVisible();
    await expect(flag).toHaveAttribute('alt', /.+/);

    // Region, capital and digit-grouped population are all on the card.
    await expect(france).toContainText('Europe');
    await expect(france).toContainText('Paris');
    await expect(france).toContainText('67,391,582');
  });

  test("flag alt is flags.alt when present and 'Flag of {name}' when empty", async ({ page }) => {
    await page.goto('/countries');

    // France has a non-empty flags.alt → exposed verbatim as the image alt.
    const france = page
      .locator('app-country-card')
      .filter({ has: page.getByRole('heading', { level: 3, name: 'France', exact: true }) });
    await expect(france.getByRole('img')).toHaveAttribute(
      'alt',
      'The flag of France has three equal vertical bands of blue, white and red.'
    );

    // Georgia has flags.alt === '' → falls back to "Flag of {common name}".
    const georgia = page
      .locator('app-country-card')
      .filter({ has: page.getByRole('heading', { level: 3, name: 'Georgia', exact: true }) });
    await expect(georgia.getByRole('img')).toHaveAttribute('alt', 'Flag of Georgia');
  });

  test('activating a card navigates to /countries/:cca3', async ({ page }) => {
    await page.goto('/countries');

    const france = page
      .locator('app-country-card')
      .filter({ has: page.getByRole('heading', { level: 3, name: 'France', exact: true }) });
    await france.getByRole('link').click();

    // France's cca3 is FRA.
    await expect(page).toHaveURL(/\/countries\/FRA$/);
    await expect(page.getByRole('heading', { level: 1, name: 'France' })).toBeVisible();
  });
});

test('a flag that 404s falls back to the neutral placeholder', async ({ page }) => {
  await mockCountriesApi(page, countriesFixture);
  // Georgia's flag URL filename is `ge.svg` / `ge.png` → fail it.
  await mockFlags(page, { failFor: 'ge' });

  await page.goto('/countries');

  const georgia = page
    .locator('app-country-card')
    .filter({ has: page.getByRole('heading', { level: 3, name: 'Georgia', exact: true }) });

  // The <img> is replaced by the placeholder div (role="img").
  await expect(georgia.locator('[data-testid="flag-placeholder"]')).toBeVisible();
  await expect(georgia.locator('[data-testid="flag-placeholder"]')).toHaveAttribute('role', 'img');
  await expect(georgia.locator('img')).toHaveCount(0);

  // A country whose flag did NOT fail still renders a real <img>.
  const france = page
    .locator('app-country-card')
    .filter({ has: page.getByRole('heading', { level: 3, name: 'France', exact: true }) });
  await expect(france.locator('img')).toBeVisible();
  await expect(france.locator('[data-testid="flag-placeholder"]')).toHaveCount(0);
});

test('shows the empty state when the filter matches nothing', async ({ page }) => {
  await mockCountriesApi(page, countriesFixture);
  await mockFlags(page);

  // A `name` query param that no fixture country matches.
  await page.goto('/countries?name=zzzznomatch');

  await expect(page.getByText('No countries found')).toBeVisible();
  await expect(page.locator('app-country-card')).toHaveCount(0);
});

test.describe('full-page AXE audits', () => {
  test('loaded state passes axe', async ({ page }) => {
    await mockCountriesApi(page, countriesFixture);
    await mockFlags(page);

    await page.goto('/countries');
    await expect(page.getByRole('list', { name: 'Countries list' })).toBeVisible();

    await expectNoAxeViolations(page);
  });

  test('loading state passes axe', async ({ page }) => {
    // A deliberate latency keeps the loading UI on screen for the audit.
    await mockCountriesApi(page, countriesFixture, { delayMs: 3000 });
    await mockFlags(page);

    await page.goto('/countries');
    await expect(page.getByLabel('Loading countries')).toBeVisible();

    await expectNoAxeViolations(page);
  });

  test('error state passes axe', async ({ page }) => {
    await mockCountriesApiFailure(page);
    await mockFlags(page);

    await page.goto('/countries');
    await expect(page.getByRole('alert')).toBeVisible();

    await expectNoAxeViolations(page);
  });

  test('empty state passes axe', async ({ page }) => {
    await mockCountriesApi(page, countriesFixture);
    await mockFlags(page);

    await page.goto('/countries?name=zzzznomatch');
    await expect(page.getByText('No countries found')).toBeVisible();

    await expectNoAxeViolations(page);
  });
});
