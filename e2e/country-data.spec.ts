import { expect, test } from '@playwright/test';

import { countriesFixture } from './fixtures/countries';
import { mockCountriesApi, mockCountriesApiFailingThenRecovering } from './support/countries-api';
import { mockFlags } from './support/flags';

/**
 * Phase 3 — country-data: the dataset's HTTP lifecycle as observed through the
 * UI. The `CountriesStore` is a `providedIn: 'root'` singleton, so the dataset
 * is fetched once and reused across in-app navigations; a full page reload
 * builds a fresh app and re-fetches.
 *
 * Interception is registered BEFORE `goto`, because the store's `onInit` hook
 * fires `loadAll()` as soon as the store is first injected.
 */
test.describe('country data lifecycle', () => {
  test('first route issues one request to /all with a fields= query param', async ({ page }) => {
    const api = await mockCountriesApi(page, countriesFixture);
    await mockFlags(page);

    await page.goto('/countries');

    // The grid renders, proving the dataset loaded.
    const grid = page.getByRole('list', { name: 'Countries list' });
    await expect(grid.locator('app-country-card')).toHaveCount(countriesFixture.length);

    // Exactly one request hit the endpoint.
    expect(api.count()).toBe(1);

    // That request carried the `fields=` query param the service appends.
    const url = api.lastUrl();
    expect(url).toBeDefined();
    expect(url).toContain('/v3.1/all');
    const fields = new URL(url!).searchParams.get('fields');
    expect(fields).not.toBeNull();
    expect(fields).toContain('name');
    expect(fields).toContain('cca3');
  });

  test('a second route reuses the cached dataset (request count stays 1)', async ({ page }) => {
    const api = await mockCountriesApi(page, countriesFixture);
    await mockFlags(page);

    await page.goto('/countries');
    await expect(page.getByRole('list', { name: 'Countries list' })).toBeVisible();
    expect(api.count()).toBe(1);

    // In-app navigation to a detail route — the singleton store persists, so
    // no new request fires. A card's routerLink is a client-side navigation.
    await page.getByRole('link').first().click();
    await expect(page).toHaveURL(/\/countries\/[A-Z]{3}$/);
    await expect(page.getByRole('article')).toBeVisible();

    // Still exactly one request — the second route read from the store cache.
    expect(api.count()).toBe(1);
  });

  test('shows the loading indicator while the request is in flight', async ({ page }) => {
    // A deliberate latency keeps the response observably in flight.
    await mockCountriesApi(page, countriesFixture, { delayMs: 1000 });
    await mockFlags(page);

    await page.goto('/countries');

    // While loading, the polite live region is visible and the grid is not.
    const loading = page.getByLabel('Loading countries');
    await expect(loading).toBeVisible();
    await expect(page.getByRole('list', { name: 'Countries list' })).toHaveCount(0);

    // Once the response lands, the indicator is replaced by the grid.
    await expect(loading).toHaveCount(0);
    await expect(page.getByRole('list', { name: 'Countries list' })).toBeVisible();
  });

  test('shows an error panel (role="alert") when the load fails', async ({ page }) => {
    await mockCountriesApiFailingThenRecovering(page, countriesFixture);
    await mockFlags(page);

    await page.goto('/countries');

    // The first request fails — the store enters its error state and the list
    // page renders the error panel.
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('alert')).toContainText('Failed to load countries');

    // No grid while in error.
    await expect(page.getByRole('list', { name: 'Countries list' })).toHaveCount(0);
  });

  test('Retry re-issues the request and recovers', async ({ page }) => {
    const api = await mockCountriesApiFailingThenRecovering(page, countriesFixture);
    await mockFlags(page);

    await page.goto('/countries');

    // First load failed → error panel.
    await expect(page.getByRole('alert')).toBeVisible();
    expect(api.count()).toBe(1);

    // Retry re-issues the request, which now succeeds.
    await page.getByRole('button', { name: 'Retry' }).click();

    // The grid renders and the error panel is gone.
    await expect(page.getByRole('list', { name: 'Countries list' })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);

    // The retry fired a second request.
    expect(api.count()).toBe(2);
  });
});
