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

/** The `route.fulfill` options a mocked response is described by. */
interface MockResponse {
  readonly status: number;
  readonly contentType: string;
  readonly body: string;
}

/** A 200 response carrying `dataset` as the JSON body. */
const okResponse = (dataset: RawCountry[]): MockResponse => ({
  status: 200,
  contentType: 'application/json',
  body: JSON.stringify(dataset),
});

/** A 500 response with the error body shape the store surfaces on failure. */
const errorResponse = (): MockResponse => ({
  status: 500,
  contentType: 'application/json',
  body: JSON.stringify({ message: 'Internal Server Error' }),
});

/**
 * Registers a route on the countries API and returns a {@link RequestCounter}.
 *
 * `respond` decides, per request, how to fulfil it: it receives the 1-based
 * attempt number and returns the {@link MockResponse} to send. This centralises
 * the counter increment, `lastUrl` capture and `route.fulfill` call so the
 * three public mocks each only describe their own response policy.
 */
async function interceptCountriesApi(
  page: Page,
  respond: (attempt: number) => MockResponse | Promise<MockResponse>
): Promise<RequestCounter> {
  let count = 0;
  let lastUrl: string | undefined;
  await page.route(COUNTRIES_API_GLOB, async (route) => {
    count += 1;
    lastUrl = route.request().url();
    await route.fulfill(await respond(count));
  });
  return { count: () => count, lastUrl: () => lastUrl };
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
  return interceptCountriesApi(page, async () => {
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    return okResponse(dataset);
  });
}

/**
 * Intercepts the countries API so it fails on EVERY request with a `500`,
 * keeping the store permanently in its error state.
 *
 * Use this for *static* error-state tests — rendering and AXE-auditing the
 * error UI — where the endpoint must never recover. For the Retry-recovery
 * flow, where the endpoint must succeed on the second attempt, use
 * {@link mockCountriesApiFailingThenRecovering} instead.
 *
 * The returned counter still tracks attempts. MUST be registered BEFORE
 * `page.goto()`.
 */
export async function mockCountriesApiFailure(page: Page): Promise<RequestCounter> {
  return interceptCountriesApi(page, () => errorResponse());
}

/**
 * Intercepts the countries API with behaviour that transitions: the FIRST
 * request fails with `500` (driving the store's error state), and every
 * subsequent request succeeds with `dataset`.
 *
 * Use this for the Retry-recovery flow — load fails, the error panel appears,
 * clicking Retry re-issues the request which now recovers. For a *static*
 * error state that never recovers (error-UI rendering and AXE audits), use
 * {@link mockCountriesApiFailure} instead.
 *
 * MUST be registered BEFORE `page.goto()`.
 */
export async function mockCountriesApiFailingThenRecovering(
  page: Page,
  dataset: RawCountry[]
): Promise<RequestCounter> {
  return interceptCountriesApi(page, (attempt) =>
    attempt === 1 ? errorResponse() : okResponse(dataset)
  );
}
