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
