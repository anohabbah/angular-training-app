import { expect, test } from '@playwright/test';

import { countriesFixture } from './fixtures/countries';
import { mockCountriesApi } from './support/countries-api';
import { mockFlags } from './support/flags';

/**
 * Phase 1 tracer bullet — proves the e2e harness end-to-end: dedicated
 * fixture + API/flag interception + the served Angular app all wired up.
 *
 * Interception is registered BEFORE `goto`, because `CountriesStore`'s
 * `onInit` hook fires `loadAll()` as soon as the store is first injected.
 */
test('redirects "/" to /countries and renders the fixture countries', async ({ page }) => {
  const api = await mockCountriesApi(page, countriesFixture);
  await mockFlags(page);

  await page.goto('/');

  // '' redirects to 'countries' (app.routes.ts).
  await expect(page).toHaveURL(/\/countries$/);

  // The card grid renders one card per fixture country.
  const grid = page.getByRole('list', { name: 'Countries list' });
  await expect(grid.locator('app-country-card')).toHaveCount(countriesFixture.length);

  // Card content proves the fixture JSON survived Zod validation in-browser.
  await expect(page.getByRole('heading', { name: 'France', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Japan', exact: true })).toBeVisible();

  // The store loaded the dataset with exactly one API request.
  expect(api.count()).toBe(1);
});

test.describe('app shell', () => {
  test('/countries shows the list page', async ({ page }) => {
    await mockCountriesApi(page, countriesFixture);
    await mockFlags(page);

    await page.goto('/countries');

    // The list page's own <h1>.
    await expect(page.getByRole('heading', { level: 1, name: 'Countries' })).toBeVisible();
  });

  test('/countries/:cca3 shows the detail page', async ({ page }) => {
    await mockCountriesApi(page, countriesFixture);
    await mockFlags(page);

    await page.goto('/countries/FRA');

    // The detail page renders an <article> with the country's name as its <h1>.
    await expect(page.locator('article')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'France' })).toBeVisible();
  });

  test('toolbar and document title both read "Country Explorer"', async ({ page }) => {
    await mockCountriesApi(page, countriesFixture);
    await mockFlags(page);

    await page.goto('/countries');

    // The persistent shell toolbar.
    await expect(page.locator('mat-toolbar')).toContainText('Country Explorer');
    // The document <title>.
    await expect(page).toHaveTitle(/Country Explorer/);
  });

  test('shell has no sidenav and no menu button', async ({ page }) => {
    await mockCountriesApi(page, countriesFixture);
    await mockFlags(page);

    await page.goto('/countries');

    // The scaffolded sidenav and menu button were removed from the shell.
    await expect(page.locator('mat-sidenav')).toHaveCount(0);
    await expect(page.getByRole('button')).toHaveCount(0);
  });

  test('focus moves to the page <h1> on the list page', async ({ page }) => {
    await mockCountriesApi(page, countriesFixture);
    await mockFlags(page);

    await page.goto('/countries');

    // afterNextRender moves focus to the list page's <h1>.
    await expect(page.getByRole('heading', { level: 1, name: 'Countries' })).toBeFocused();
  });

  test('focus moves to the detail <h1> on detail navigation', async ({ page }) => {
    await mockCountriesApi(page, countriesFixture);
    await mockFlags(page);

    await page.goto('/countries/FRA');

    // afterRenderEffect moves focus to the detail page's <h1>.
    await expect(page.getByRole('heading', { level: 1, name: 'France' })).toBeFocused();
  });
});
