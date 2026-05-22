import { type Page, expect, test } from '@playwright/test';

import { countriesFixture } from './fixtures/countries';
import { expectNoAxeViolations } from './support/axe';
import {
  mockCountriesApi,
  mockCountriesApiFailingThenRecovering,
  mockCountriesApiFailure,
} from './support/countries-api';
import { mockFlags } from './support/flags';

/**
 * country-detail: the `/countries/:cca3` detail page observed through the served
 * app. The page resolves a country from the store and renders it as a hero
 * banner — the flag with the common name (the `<h1>`) and the official name
 * overlaid on it — above a card whose description list holds
 * region/subregion/capital/population, sorted languages and currencies, plus a
 * set of bordering-country chips; absent optional attributes display "N/A";
 * unresolvable border codes are dropped; an unknown code shows "Country not
 * found"; a failed load shows the error panel with Retry. Focus moves to the
 * detail `<h1>` on every navigation, including border-to-border hops where the
 * component instance is reused.
 *
 * Interception is registered BEFORE `goto`, because `CountriesStore`'s `onInit`
 * hook fires `loadAll()` as soon as the store is first injected.
 */

/** The `<dd>` value paired with the `<dt>` term of the given label. */
const detail = (page: Page, label: string) =>
  page
    .locator('dt', { hasText: new RegExp(`^${label}$`) })
    .locator('xpath=following-sibling::dd[1]');

/** The "Bordering countries" section. */
const borderSection = (page: Page) => page.getByRole('region', { name: 'Bordering countries' });

test.describe('country detail', () => {
  test.beforeEach(async ({ page }) => {
    await mockCountriesApi(page, countriesFixture);
    await mockFlags(page);
  });

  test('renders the flag, names and standard attributes for a country', async ({ page }) => {
    await page.goto('/countries/FRA');

    // Flag image with non-empty alt.
    const flag = page.getByTestId('flag-container').getByRole('img');
    await expect(flag).toBeVisible();
    await expect(flag).toHaveAttribute('alt', /.+/);

    // Common name in the <h1>; official name in the hero subtitle — both
    // scoped to the hero <header> so this asserts the overlay, not a stray match.
    await expect(page.getByRole('heading', { level: 1, name: 'France' })).toBeVisible();
    await expect(page.locator('article header').getByText('French Republic')).toBeVisible();

    // Region, subregion, capital, formatted population.
    await expect(detail(page, 'Region')).toContainText('Europe');
    await expect(detail(page, 'Subregion')).toContainText('Western Europe');
    await expect(detail(page, 'Capital')).toContainText('Paris');
    await expect(detail(page, 'Population')).toContainText('67,391,582');

    // Single-language / single-currency formatting.
    await expect(detail(page, 'Languages')).toContainText('French');
    await expect(detail(page, 'Currencies')).toContainText('Euro (€)');
  });

  test('renders currencies sorted by name, with symbol-in-parens and name-only fallback', async ({
    page,
  }) => {
    // Bhutan: { INR: Indian rupee ₹, BTN: Bhutanese ngultrum (no symbol) }.
    // Sorted by name → "Bhutanese ngultrum, Indian rupee (₹)".
    await page.goto('/countries/BTN');

    await expect(page.getByRole('heading', { level: 1, name: 'Bhutan' })).toBeVisible();
    await expect(detail(page, 'Currencies')).toContainText('Bhutanese ngultrum, Indian rupee (₹)');
  });

  test('renders multiple languages comma-joined in sorted order', async ({ page }) => {
    // South Africa's `languages` map is in non-sorted insertion order
    // ({ zul: Zulu, afr: Afrikaans, eng: English }), so this assertion only
    // passes if `languagesDisplay` genuinely `localeCompare`-sorts the values.
    await page.goto('/countries/ZAF');

    await expect(page.getByRole('heading', { level: 1, name: 'South Africa' })).toBeVisible();
    await expect(detail(page, 'Languages')).toContainText('Afrikaans, English, Zulu');
  });

  test('shows "N/A" for a missing capital', async ({ page }) => {
    // Vatican City has no `capital` key.
    await page.goto('/countries/VAT');

    await expect(page.getByRole('heading', { level: 1, name: 'Vatican City' })).toBeVisible();
    await expect(detail(page, 'Capital')).toContainText('N/A');
  });

  test('shows "N/A" for a missing subregion', async ({ page }) => {
    // Australia has no `subregion` key.
    await page.goto('/countries/AUS');

    await expect(page.getByRole('heading', { level: 1, name: 'Australia' })).toBeVisible();
    await expect(detail(page, 'Subregion')).toContainText('N/A');
  });

  test('shows "N/A" for empty languages and empty currencies', async ({ page }) => {
    // Bouvet Island has `languages: {}` and `currencies: {}`.
    await page.goto('/countries/BVT');

    await expect(page.getByRole('heading', { level: 1, name: 'Bouvet Island' })).toBeVisible();
    await expect(detail(page, 'Languages')).toContainText('N/A');
    await expect(detail(page, 'Currencies')).toContainText('N/A');
  });

  test('a flag that 404s falls back to the ISO-code placeholder', async ({ page }) => {
    await mockCountriesApi(page, countriesFixture);
    // `'fr'` matches France's flag URL filename (fr.svg/fr.png).
    await mockFlags(page, { failFor: 'fr' });

    await page.goto('/countries/FRA');

    const placeholder = page.getByTestId('flag-placeholder');
    await expect(placeholder).toBeVisible();
    await expect(placeholder).toHaveAttribute('role', 'img');
    // The placeholder shows the country's cca3 code in place of the flag.
    await expect(placeholder).toContainText('FRA');
    await expect(page.getByTestId('flag-container').locator('img')).toHaveCount(0);
  });

  test('renders bordering countries as named chips, omitting unresolvable codes', async ({
    page,
  }) => {
    // France borders ['DEU', 'XXX'] — DEU resolves to Germany, XXX is absent.
    await page.goto('/countries/FRA');

    const borders = borderSection(page);
    await expect(
      borders.getByRole('heading', { level: 2, name: 'Bordering Countries' })
    ).toBeVisible();

    // Exactly one chip — Germany — the unresolvable XXX produces no chip.
    const chips = borders.getByRole('link');
    await expect(chips).toHaveCount(1);
    await expect(chips).toHaveText('Germany');
    await expect(chips).toHaveAttribute('href', '/countries/DEU');
  });

  test('shows the no-borders state when no border code resolves', async ({ page }) => {
    // Vatican City borders ['ITA'] — ITA is absent from the fixture.
    await page.goto('/countries/VAT');

    const borders = borderSection(page);
    await expect(borders.getByText('No bordering countries')).toBeVisible();
    await expect(borders.getByRole('link')).toHaveCount(0);
  });

  test('shows the no-borders state for a country with an empty borders array', async ({ page }) => {
    // Iceland has `borders: []`.
    await page.goto('/countries/ISL');

    const borders = borderSection(page);
    await expect(borders.getByText('No bordering countries')).toBeVisible();
  });

  test('activating a border chip navigates to the neighbour and re-renders', async ({ page }) => {
    await page.goto('/countries/FRA');

    await borderSection(page).getByRole('link', { name: 'Germany' }).click();

    await expect(page).toHaveURL(/\/countries\/DEU$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Germany' })).toBeVisible();
    // The detail content re-rendered for the neighbour.
    await expect(detail(page, 'Capital')).toContainText('Berlin');
  });

  test('a deep-link to /countries/:cca3 loads correctly from a cold store', async ({ page }) => {
    // No prior list visit — the store fetches on init and the detail resolves
    // once the data arrives.
    await page.goto('/countries/FRA');

    await expect(page.getByRole('article')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'France' })).toBeVisible();
    await expect(detail(page, 'Capital')).toContainText('Paris');
  });

  test('an unknown cca3 shows "Country not found"', async ({ page }) => {
    await page.goto('/countries/ZZZ');

    const alert = page.getByRole('alert');
    await expect(alert).toBeVisible();
    await expect(alert).toHaveText('Country not found');
  });

  test('a failed load shows the error panel; Retry recovers and renders the detail', async ({
    page,
  }) => {
    // First request fails (500); the Retry-driven request succeeds.
    await mockCountriesApiFailingThenRecovering(page, countriesFixture);
    await mockFlags(page);

    await page.goto('/countries/FRA');

    // The error panel is shown.
    await expect(page.getByRole('alert')).toBeVisible();

    // Retry recovers and the detail page renders.
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'France' })).toBeVisible();
    await expect(detail(page, 'Capital')).toContainText('Paris');
  });

  test('focus moves to the <h1> on detail navigation and on a border-to-border hop', async ({
    page,
  }) => {
    await page.goto('/countries/FRA');

    // Initial detail navigation focuses France's <h1>.
    await expect(page.getByRole('heading', { level: 1, name: 'France' })).toBeFocused();

    // A border hop France → Germany re-focuses the new <h1>.
    await borderSection(page).getByRole('link', { name: 'Germany' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Germany' })).toBeFocused();
  });

  test('the programmatically-focused <h1> shows no visible focus ring', async ({ page }) => {
    await page.goto('/countries/FRA');
    await expect(page.getByRole('heading', { level: 1, name: 'France' })).toBeFocused();

    // Activate the border chip with the keyboard so the browser's interaction
    // modality is "keyboard" when afterRenderEffect moves focus to the new <h1>.
    // Under that modality a programmatic .focus() draws a :focus-visible ring —
    // which a non-interactive, Tab-unreachable heading must not show.
    await borderSection(page).getByRole('link', { name: 'Germany' }).press('Enter');

    const heading = page.getByRole('heading', { level: 1, name: 'Germany' });
    await expect(heading).toBeFocused();
    await expect(heading).toHaveCSS('outline-style', 'none');
  });

  test('passes a full-page AXE audit in the loaded state', async ({ page }) => {
    await page.goto('/countries/FRA');
    await expect(page.getByRole('article')).toBeVisible();

    await expectNoAxeViolations(page);
  });

  test('passes a full-page AXE audit in the not-found state', async ({ page }) => {
    await page.goto('/countries/ZZZ');
    await expect(page.getByRole('alert')).toBeVisible();

    await expectNoAxeViolations(page);
  });

  test('passes a full-page AXE audit in the error state', async ({ page }) => {
    await mockCountriesApiFailure(page);
    await mockFlags(page);

    await page.goto('/countries/FRA');
    await expect(page.getByRole('alert')).toBeVisible();

    await expectNoAxeViolations(page);
  });
});
