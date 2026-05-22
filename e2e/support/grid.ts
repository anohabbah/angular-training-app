import type { Page } from '@playwright/test';

import { type RawCountry, countriesFixture } from '../fixtures/countries';

/**
 * Locating the countries grid and its cards — the single home for the
 * grid-list locator and the fixture render-order derived from it. The grid
 * renders one `app-country-card` per filtered country, each carrying a
 * level-3 heading (the common name), sorted A–Z.
 */

/** The fixture's `RawCountry` is intentionally loose — narrow to the name. */
export const commonName = (raw: RawCountry): string => (raw.name as { common: string }).common;

/**
 * Fixture common names sorted A–Z — the grid's render order.
 * `localeCompare` matches the store's `filtered` sort.
 */
export const SORTED_COMMON_NAMES = countriesFixture
  .map(commonName)
  .sort((a, b) => a.localeCompare(b));

/** The countries card grid — an ARIA `list` named "Countries list". */
export const countriesGrid = (page: Page) => page.getByRole('list', { name: 'Countries list' });

/** The grid's level-3 card headings, top-to-bottom (the order/contents). */
export const cardHeadings = (page: Page) => countriesGrid(page).getByRole('heading', { level: 3 });

/** A country card located by its level-3 heading (the common name). */
export const cardFor = (page: Page, name: string) =>
  page.locator('app-country-card').filter({
    has: page.getByRole('heading', { level: 3, name, exact: true }),
  });
