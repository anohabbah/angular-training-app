import type { Page } from '@playwright/test';

import type { RawCountry } from '../fixtures/countries';

/**
 * The restcountries.com `/all` endpoint the app fetches. Matched loosely so
 * the `?fields=...` query string the service appends is also intercepted.
 */
const COUNTRIES_API_GLOB = '**/restcountries.com/v3.1/all*';

/** Counts requests that hit the intercepted endpoint and exposes their URLs. */
export interface RequestCounter {
  /** Number of requests intercepted so far. */
  readonly count: () => number;
  /** URL of the most recent intercepted request, or `undefined` if none yet. */
  readonly lastUrl: () => string | undefined;
}

/** Options for {@link mockCountriesApi}. */
export interface MockCountriesApiOptions {
  /**
   * Simulated server latency, in milliseconds, applied before the response is
   * fulfilled. Use this to make the in-flight `loading` state observably long
   * enough for a web-first assertion — a deliberate latency model, not an
   * arbitrary test sleep. Defaults to `0` (fulfil immediately).
   */
  readonly delayMs?: number;
}

/**
 * Intercepts the countries API and fulfils it with `dataset` as JSON.
 *
 * MUST be called BEFORE `page.goto()` — the `CountriesStore` `onInit` hook
 * fires `loadAll()` the moment the store is first injected.
 *
 * The returned counter lets a test assert "exactly one request" and
 * "no extra requests when filtering" (filtering is client-side); `lastUrl`
 * lets a test assert the `?fields=` query param the service appends.
 */
export async function mockCountriesApi(
  page: Page,
  dataset: RawCountry[],
  options: MockCountriesApiOptions = {}
): Promise<RequestCounter> {
  const delayMs = options.delayMs ?? 0;
  let count = 0;
  let lastUrl: string | undefined;
  await page.route(COUNTRIES_API_GLOB, async (route) => {
    count += 1;
    lastUrl = route.request().url();
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(dataset),
    });
  });
  return { count: () => count, lastUrl: () => lastUrl };
}

/**
 * Intercepts the countries API and fulfils it with a non-2xx response so the
 * store enters its error state. The returned counter still tracks attempts,
 * which lets a retry test assert the request fired again.
 */
export async function mockCountriesApiFailure(page: Page): Promise<RequestCounter> {
  let count = 0;
  let lastUrl: string | undefined;
  await page.route(COUNTRIES_API_GLOB, async (route) => {
    count += 1;
    lastUrl = route.request().url();
    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Internal Server Error' }),
    });
  });
  return { count: () => count, lastUrl: () => lastUrl };
}

/**
 * Intercepts the countries API with behaviour that transitions: the FIRST
 * request fails with `500` (driving the store's error state), and every
 * subsequent request succeeds with `dataset`.
 *
 * This is exactly what a Retry test needs — load fails, the error panel
 * appears, clicking Retry re-issues the request which now recovers.
 *
 * MUST be registered BEFORE `page.goto()`.
 */
export async function mockCountriesApiFailingThenRecovering(
  page: Page,
  dataset: RawCountry[]
): Promise<RequestCounter> {
  let count = 0;
  let lastUrl: string | undefined;
  await page.route(COUNTRIES_API_GLOB, async (route) => {
    count += 1;
    lastUrl = route.request().url();
    if (count === 1) {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Internal Server Error' }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(dataset),
    });
  });
  return { count: () => count, lastUrl: () => lastUrl };
}
