import type { Page } from '@playwright/test';

import type { RawCountry } from '../fixtures/countries';

/**
 * The restcountries.com `/all` endpoint the app fetches. Matched loosely so
 * the `?fields=...` query string the service appends is also intercepted.
 */
const COUNTRIES_API_GLOB = '**/restcountries.com/v3.1/all*';

/** Counts requests that hit the intercepted endpoint. */
export interface RequestCounter {
  /** Number of requests intercepted so far. */
  readonly count: () => number;
}

/**
 * Intercepts the countries API and fulfils it with `dataset` as JSON.
 *
 * MUST be called BEFORE `page.goto()` — the `CountriesStore` `onInit` hook
 * fires `loadAll()` the moment the store is first injected.
 *
 * The returned counter lets a test assert "exactly one request" and
 * "no extra requests when filtering" (filtering is client-side).
 */
export async function mockCountriesApi(page: Page, dataset: RawCountry[]): Promise<RequestCounter> {
  let count = 0;
  await page.route(COUNTRIES_API_GLOB, async (route) => {
    count += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(dataset),
    });
  });
  return { count: () => count };
}

/**
 * Intercepts the countries API and fulfils it with a non-2xx response so the
 * store enters its error state. The returned counter still tracks attempts,
 * which lets a retry test assert the request fired again.
 */
export async function mockCountriesApiFailure(page: Page): Promise<RequestCounter> {
  let count = 0;
  await page.route(COUNTRIES_API_GLOB, async (route) => {
    count += 1;
    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Internal Server Error' }),
    });
  });
  return { count: () => count };
}
