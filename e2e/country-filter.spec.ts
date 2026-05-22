import { type Page, expect, test } from '@playwright/test';

import { type RawCountry, countriesFixture } from './fixtures/countries';
import { expectNoAxeViolations } from './support/axe';
import { mockCountriesApi } from './support/countries-api';
import { mockFlags } from './support/flags';

/**
 * Phase 5 — country-filter: the filter bar and URL-driven filtering observed
 * through the served app. The filter bar renders four controls inside a single
 * outlined card; the list page is URL-driven — filter changes navigate (with
 * `replaceUrl: true`) so the query params are the single source of truth.
 * Filtering is 100% client-side: the dataset is fetched once on load and never
 * re-fetched when a filter changes.
 *
 * Interception is registered BEFORE `goto`, because `CountriesStore`'s `onInit`
 * hook fires `loadAll()` as soon as the store is first injected.
 */

/** The fixture's `RawCountry` is intentionally loose — narrow to the name. */
const commonName = (raw: RawCountry): string => (raw.name as { common: string }).common;

/** Fixture common names sorted A–Z — the grid's render order. */
const SORTED_COMMON_NAMES = countriesFixture.map(commonName).sort((a, b) => a.localeCompare(b));

/**
 * Distinct fixture regions sorted via `localeCompare` — the store's `regions`
 * computed order: Africa, Americas, Antarctic, Asia, Europe, Oceania.
 */
const SORTED_REGIONS = [...new Set(countriesFixture.map((c) => c.region as string))].sort((a, b) =>
  a.localeCompare(b)
);

/** The grid's card headings, top-to-bottom. */
const cardHeadings = (page: Page) =>
  page.getByRole('list', { name: 'Countries list' }).getByRole('heading', { level: 3 });

/** Selects a region by opening the mat-select overlay and clicking an option. */
async function selectRegion(page: Page, regionName: string): Promise<void> {
  await page.getByRole('combobox', { name: 'Region' }).click();
  await page.getByRole('option', { name: regionName, exact: true }).click();
}

test.describe('country filter', () => {
  test.beforeEach(async ({ page }) => {
    await mockCountriesApi(page, countriesFixture);
    await mockFlags(page);
  });

  test('the filter bar shows the name input, region dropdown and population inputs', async ({
    page,
  }) => {
    await page.goto('/countries');

    const filterBar = page.locator('app-filter-bar');
    await expect(filterBar.locator('[data-testid="name-input"]')).toBeVisible();
    await expect(filterBar.locator('[data-testid="min-pop-input"]')).toBeVisible();
    await expect(filterBar.locator('[data-testid="max-pop-input"]')).toBeVisible();

    // The region dropdown opens to an overlay that includes the "All regions" option.
    await page.getByRole('combobox', { name: 'Region' }).click();
    await expect(page.getByRole('option', { name: 'All regions', exact: true })).toBeVisible();
  });

  test('the region dropdown options are "All regions" + the 6 distinct fixture regions', async ({
    page,
  }) => {
    await page.goto('/countries');

    await page.getByRole('combobox', { name: 'Region' }).click();
    // Options: "All regions" then the store-sorted distinct regions.
    await expect(page.getByRole('option')).toHaveText(['All regions', ...SORTED_REGIONS]);
  });

  test('case-insensitive name substring filtering narrows the grid', async ({ page }) => {
    await page.goto('/countries');
    await expect(cardHeadings(page)).toHaveText(SORTED_COMMON_NAMES);

    // "ge" is a substring of both "Germany" and "Georgia".
    await page.locator('[data-testid="name-input"]').fill('ge');
    await expect(cardHeadings(page)).toHaveText(['Georgia', 'Germany']);

    // Uppercase yields the identical result — the match is case-insensitive.
    await page.locator('[data-testid="name-input"]').fill('GE');
    await expect(cardHeadings(page)).toHaveText(['Georgia', 'Germany']);
  });

  test('selecting a region narrows the grid to that region', async ({ page }) => {
    await page.goto('/countries');

    await selectRegion(page, 'Asia');
    // Fixture Asia countries: Bhutan, Georgia, Japan (sorted A–Z).
    await expect(cardHeadings(page)).toHaveText(['Bhutan', 'Georgia', 'Japan']);
  });

  test('population range bounds narrow the grid; an empty bound is unbounded', async ({ page }) => {
    await page.goto('/countries');

    // Min only: population >= 80,000,000 → Brazil, Germany, Japan.
    await page.locator('[data-testid="min-pop-input"]').fill('80000000');
    await expect(cardHeadings(page)).toHaveText(['Brazil', 'Germany', 'Japan']);

    // Add a max: 80M..200M → Germany, Japan (Brazil's 212M now excluded).
    await page.locator('[data-testid="max-pop-input"]').fill('200000000');
    await expect(cardHeadings(page)).toHaveText(['Germany', 'Japan']);

    // Clear the min: max-only 0..200M is unbounded below → everything but Brazil.
    await page.locator('[data-testid="min-pop-input"]').fill('');
    await expect(cardHeadings(page)).toHaveText(SORTED_COMMON_NAMES.filter((n) => n !== 'Brazil'));
  });

  test('filter dimensions AND-combine to the intersection', async ({ page }) => {
    await page.goto('/countries');

    // Europe region AND name substring "ge" → only Germany (Georgia is Asia).
    await selectRegion(page, 'Europe');
    await page.locator('[data-testid="name-input"]').fill('ge');
    await expect(cardHeadings(page)).toHaveText(['Germany']);
  });

  test('filtering issues no HTTP request — the request count stays 1', async ({ page }) => {
    const api = await mockCountriesApi(page, countriesFixture);
    await mockFlags(page);

    await page.goto('/countries');
    await expect(page.getByRole('list', { name: 'Countries list' })).toBeVisible();
    expect(api.count()).toBe(1);

    // Apply filters across every dimension — all client-side.
    await selectRegion(page, 'Asia');
    await page.locator('[data-testid="name-input"]').fill('ja');
    await page.locator('[data-testid="min-pop-input"]').fill('1000');
    await expect(cardHeadings(page)).toHaveText(['Japan']);

    // Still exactly one request — the dataset was fetched once on load.
    expect(api.count()).toBe(1);
  });

  test('changing a filter updates the URL query params and clears emptied ones', async ({
    page,
  }) => {
    await page.goto('/countries');

    // A region change writes ?region=.
    await selectRegion(page, 'Europe');
    await expect(page).toHaveURL(/[?&]region=Europe/);

    // A name change writes ?name= (debounced — toHaveURL auto-waits).
    await page.locator('[data-testid="name-input"]').fill('ge');
    await expect(page).toHaveURL(/[?&]name=ge/);
    await expect(page).toHaveURL(/[?&]region=Europe/);

    // Clearing the name removes the param entirely (not left as name=).
    await page.locator('[data-testid="name-input"]').fill('');
    await expect(page).not.toHaveURL(/[?&]name=/);
    await expect(page).toHaveURL(/[?&]region=Europe/);
  });

  test('opening /countries with filter params seeds the filter bar and the list', async ({
    page,
  }) => {
    await page.goto('/countries?name=ja&region=Asia&minPop=1000');

    // The bar controls are seeded from the query params.
    await expect(page.locator('[data-testid="name-input"]')).toHaveValue('ja');
    await expect(page.locator('[data-testid="min-pop-input"]')).toHaveValue('1000');
    await expect(page.getByRole('combobox', { name: 'Region' })).toContainText('Asia');

    // The list is seeded too: name "ja" + Asia + minPop 1000 → only Japan.
    await expect(cardHeadings(page)).toHaveText(['Japan']);
  });

  test('filter changes replace history — Back does not step through filter states', async ({
    page,
  }) => {
    // /countries is the first navigation, so the only prior history entry is
    // the blank start page.
    await page.goto('/countries');
    await expect(page.getByRole('list', { name: 'Countries list' })).toBeVisible();

    // Apply several filters across dimensions — each navigates with
    // replaceUrl: true, so none of them PUSH a new history entry.
    await selectRegion(page, 'Europe');
    await expect(page).toHaveURL(/[?&]region=Europe/);
    await page.locator('[data-testid="name-input"]').fill('ge');
    await expect(page).toHaveURL(/[?&]name=ge/);
    await page.locator('[data-testid="min-pop-input"]').fill('1000');
    await expect(page).toHaveURL(/[?&]minPop=1000/);

    // A single Back leaves /countries entirely. If filter changes had pushed
    // history, Back would step to an earlier /countries?... filter state.
    await page.goBack();
    await expect(page).not.toHaveURL(/\/countries/);
  });

  test('the filter bar sits in one distinct outlined card', async ({ page }) => {
    await page.goto('/countries');

    const cards = page.locator('app-filter-bar mat-card');
    await expect(cards).toHaveCount(1);
    await expect(cards).toHaveClass(/mat-mdc-card-outlined/);
  });

  test('passes a full-page AXE audit with the filter bar populated', async ({ page }) => {
    await page.goto('/countries');

    // Populate the filter bar across dimensions, then audit the live page.
    await selectRegion(page, 'Asia');
    await page.locator('[data-testid="name-input"]').fill('ja');
    await page.locator('[data-testid="min-pop-input"]').fill('1000');
    await expect(cardHeadings(page)).toHaveText(['Japan']);

    await expectNoAxeViolations(page);
  });
});
