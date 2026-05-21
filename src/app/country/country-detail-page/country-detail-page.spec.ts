import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import axe from 'axe-core';

import { CountriesStore } from '../data/countries-store';
import { rawCountry } from '../data/country.fixtures';
import { CountryDetailPage } from './country-detail-page';

const API_PATTERN = (r: { url: string }) => r.url.endsWith('/v3.1/all');

describe('CountryDetailPage', () => {
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        // Eager routes — see note in country-list-page.spec.ts about signal-forms quirk
        provideRouter(
          [{ path: 'countries/:cca3', component: CountryDetailPage }],
          withComponentInputBinding()
        ),
        // Fresh store per test
        CountriesStore,
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/countries/FRA');
  });

  afterEach(() => {
    httpMock.verify();
  });

  // ─── Helper ──────────────────────────────────────────────────────────────

  async function loadStore(countries = [rawCountry()]) {
    httpMock.expectOne(API_PATTERN).flush(countries);
    await harness.fixture.whenStable();
  }

  // ─── 6.1 Route param, standard attributes, not-found ─────────────────────

  it('binds cca3 from the route param', async () => {
    await loadStore();
    const el = harness.routeNativeElement!;
    const h1 = el.querySelector('h1') as HTMLElement;
    expect(h1).toBeTruthy();
    expect(h1.textContent?.trim()).toBe('France');
  });

  it('renders region', async () => {
    await loadStore();
    const el = harness.routeNativeElement!;
    expect(el.textContent).toContain('Europe');
  });

  it('renders subregion', async () => {
    await loadStore();
    const el = harness.routeNativeElement!;
    expect(el.textContent).toContain('Western Europe');
  });

  it('renders capital', async () => {
    await loadStore();
    const el = harness.routeNativeElement!;
    expect(el.textContent).toContain('Paris');
  });

  it('renders population with locale grouping', async () => {
    await loadStore([rawCountry({ population: 67391582 })]);
    const el = harness.routeNativeElement!;
    // Should contain locale-formatted number (e.g. "67,391,582" or "67 391 582")
    expect(el.textContent).toMatch(/67[\s,.]?391[\s,.]?582/);
  });

  it('renders official name', async () => {
    await loadStore();
    const el = harness.routeNativeElement!;
    expect(el.textContent).toContain('French Republic');
  });

  it('renders languages sorted and comma-joined', async () => {
    await loadStore([rawCountry({ languages: { fra: 'French', eng: 'English' } })]);
    const el = harness.routeNativeElement!;
    expect(el.textContent).toContain('English, French');
  });

  it('renders currencies with symbol in parens when present', async () => {
    await loadStore([
      rawCountry({
        currencies: { EUR: { name: 'Euro', symbol: '€' }, USD: { name: 'US Dollar', symbol: '$' } },
      }),
    ]);
    const el = harness.routeNativeElement!;
    expect(el.textContent).toContain('Euro (€)');
    expect(el.textContent).toContain('US Dollar ($)');
  });

  it('renders currency name only when no symbol', async () => {
    await loadStore([rawCountry({ currencies: { CLP: { name: 'Chilean peso' } } })]);
    const el = harness.routeNativeElement!;
    expect(el.textContent).toContain('Chilean peso');
    expect(el.textContent).not.toContain('Chilean peso (');
  });

  it('renders currencies sorted alphabetically by name', async () => {
    await loadStore([
      rawCountry({
        currencies: { ZZZ: { name: 'Zebra Dollar', symbol: 'Z$' }, AAA: { name: 'Alpha Coin' } },
      }),
    ]);
    const el = harness.routeNativeElement!;
    const text = el.textContent ?? '';
    const alphaIdx = text.indexOf('Alpha Coin');
    const zebraIdx = text.indexOf('Zebra Dollar');
    expect(alphaIdx).toBeGreaterThan(-1);
    expect(zebraIdx).toBeGreaterThan(-1);
    expect(alphaIdx).toBeLessThan(zebraIdx);
  });

  it('shows "N/A" for empty capital array', async () => {
    await loadStore([rawCountry({ capital: [] })]);
    const el = harness.routeNativeElement!;
    expect(el.textContent).toContain('N/A');
  });

  it('shows "N/A" for missing subregion', async () => {
    await loadStore([rawCountry({ subregion: '' })]);
    const el = harness.routeNativeElement!;
    expect(el.textContent).toContain('N/A');
  });

  it('shows "N/A" for empty languages', async () => {
    await loadStore([rawCountry({ languages: {} })]);
    const el = harness.routeNativeElement!;
    expect(el.textContent).toContain('N/A');
  });

  it('shows "N/A" for empty currencies', async () => {
    await loadStore([rawCountry({ currencies: {} })]);
    const el = harness.routeNativeElement!;
    expect(el.textContent).toContain('N/A');
  });

  it('shows "Country not found" for an unknown cca3 when loaded', async () => {
    // Navigate to a code that won't be in the dataset
    await harness.navigateByUrl('/countries/ZZZ');
    await loadStore([rawCountry({ cca3: 'FRA' })]);
    const el = harness.routeNativeElement!;
    expect(el.textContent).toMatch(/country not found/i);
  });

  it('does NOT show "Country not found" while loading', () => {
    // Before flushing — store is still loading
    const el = harness.routeNativeElement!;
    expect(el.textContent).not.toMatch(/country not found/i);
    // Drain to satisfy afterEach verify()
    httpMock.expectOne(API_PATTERN).flush([rawCountry()]);
  });

  // ─── 6.2 Bordering countries ─────────────────────────────────────────────

  it('renders border codes as chips with neighbour name', async () => {
    const france = rawCountry({ cca3: 'FRA', borders: ['DEU'] });
    const germany = rawCountry({
      cca3: 'DEU',
      name: { common: 'Germany', official: 'Federal Republic of Germany' },
    });
    await loadStore([france, germany]);
    const el = harness.routeNativeElement!;
    const links = Array.from(el.querySelectorAll('a')) as HTMLAnchorElement[];
    const germanyLink = links.find((a) => a.textContent?.includes('Germany'));
    expect(germanyLink).toBeTruthy();
    expect(germanyLink?.getAttribute('href')).toBe('/countries/DEU');
  });

  it('omits a border code that does not resolve in the dataset', async () => {
    const france = rawCountry({ cca3: 'FRA', borders: ['DEU', 'XYZ'] });
    const germany = rawCountry({
      cca3: 'DEU',
      name: { common: 'Germany', official: 'Federal Republic of Germany' },
    });
    await loadStore([france, germany]);
    const el = harness.routeNativeElement!;
    // XYZ should not appear
    expect(el.textContent).not.toContain('XYZ');
  });

  it('shows "No bordering countries" when borders array is empty', async () => {
    await loadStore([rawCountry({ cca3: 'FRA', borders: [] })]);
    const el = harness.routeNativeElement!;
    expect(el.textContent).toMatch(/no bordering countries/i);
  });

  it('shows "No bordering countries" when all border codes are unresolvable', async () => {
    await loadStore([rawCountry({ cca3: 'FRA', borders: ['XYZ', 'ABC'] })]);
    const el = harness.routeNativeElement!;
    expect(el.textContent).toMatch(/no bordering countries/i);
  });

  it('navigating via a border chip re-renders the page for the neighbour (reused instance)', async () => {
    const france = rawCountry({ cca3: 'FRA', borders: ['DEU'] });
    const germany = rawCountry({
      cca3: 'DEU',
      name: { common: 'Germany', official: 'Federal Republic of Germany' },
      borders: [],
    });
    await loadStore([france, germany]);

    // Navigate to Germany via URL (simulating chip activation)
    await harness.navigateByUrl('/countries/DEU');
    await harness.fixture.whenStable();

    const el = harness.routeNativeElement!;
    const h1 = el.querySelector('h1') as HTMLElement;
    expect(h1.textContent?.trim()).toBe('Germany');
  });

  it('flagError linkedSignal resets when navigating to a different country', async () => {
    const france = rawCountry({ cca3: 'FRA', borders: ['DEU'] });
    const germany = rawCountry({
      cca3: 'DEU',
      name: { common: 'Germany', official: 'Federal Republic of Germany' },
      borders: [],
    });
    await loadStore([france, germany]);

    const el = harness.routeNativeElement!;

    // Simulate a flag error for France
    const img = el.querySelector('img') as HTMLImageElement | null;
    expect(img).toBeTruthy();

    img!.dispatchEvent(new Event('error'));
    harness.fixture.detectChanges();
    await harness.fixture.whenStable();

    // Verify placeholder is shown
    const placeholder = el.querySelector('[data-testid="flag-placeholder"]');
    expect(placeholder).toBeTruthy();

    // Navigate to Germany
    await harness.navigateByUrl('/countries/DEU');
    await harness.fixture.whenStable();

    // Germany's flag should NOT carry the placeholder
    const placeholderAfter = harness.routeNativeElement!.querySelector(
      '[data-testid="flag-placeholder"]'
    );
    expect(placeholderAfter).toBeFalsy();

    const imgAfter = harness.routeNativeElement!.querySelector('img');
    expect(imgAfter).toBeTruthy();
  });

  // ─── 6.3 Deep-link behaviour ─────────────────────────────────────────────

  it('on direct navigation, issues a loadAll request', () => {
    // Verify the request was issued by expecting and draining it
    httpMock.expectOne(API_PATTERN).flush([rawCountry()]);
  });

  it('shows loading state before data arrives (no "not found" flash)', () => {
    // Before flushing — loading
    const el = harness.routeNativeElement!;
    expect(el.querySelector('[aria-live="polite"]')).toBeTruthy();
    expect(el.textContent).not.toMatch(/country not found/i);
    httpMock.expectOne(API_PATTERN).flush([rawCountry()]);
  });

  it('renders country after load completes', async () => {
    await loadStore();
    const el = harness.routeNativeElement!;
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('France');
  });

  it('shows error panel on failed load', async () => {
    httpMock.expectOne(API_PATTERN).flush('err', { status: 500, statusText: 'Server Error' });
    await harness.fixture.whenStable();

    const el = harness.routeNativeElement!;
    expect(el.querySelector('app-error-panel')).toBeTruthy();
  });

  it('re-issues loadAll when Retry is clicked after error', async () => {
    httpMock.expectOne(API_PATTERN).flush('err', { status: 500, statusText: 'Server Error' });
    await harness.fixture.whenStable();

    const retryButton = harness.routeNativeElement!.querySelector(
      'app-error-panel button'
    ) as HTMLButtonElement;
    expect(retryButton).toBeTruthy();
    retryButton.click();
    await harness.fixture.whenStable();

    // A second request must be issued
    httpMock.expectOne(API_PATTERN).flush([rawCountry()]);
  });

  // ─── 6.5 Focus management ────────────────────────────────────────────────

  it('moves focus to the <h1> after route activation', async () => {
    await loadStore();
    const el = harness.routeNativeElement!;
    const h1 = el.querySelector('h1') as HTMLElement;
    expect(h1).toBeTruthy();
    expect(document.activeElement).toBe(h1);
  });

  it('re-moves focus to the <h1> on a border-to-border hop (reused instance)', async () => {
    const france = rawCountry({ cca3: 'FRA', borders: ['DEU'] });
    const germany = rawCountry({
      cca3: 'DEU',
      name: { common: 'Germany', official: 'Federal Republic of Germany' },
      borders: [],
    });
    await loadStore([france, germany]);

    // Navigate to Germany (reuses same component instance)
    await harness.navigateByUrl('/countries/DEU');
    await harness.fixture.whenStable();

    const el = harness.routeNativeElement!;
    const h1 = el.querySelector('h1') as HTMLElement;
    expect(h1.textContent?.trim()).toBe('Germany');
    expect(document.activeElement).toBe(h1);
  });

  // ─── 6.6 Accessibility ───────────────────────────────────────────────────

  it('passes axe checks in the loaded state', async () => {
    await loadStore();
    const results = await axe.run(harness.routeNativeElement!);
    expect(results).toHaveNoViolations();
  });

  it('passes axe checks in the loading state', async () => {
    const results = await axe.run(harness.routeNativeElement!);
    expect(results).toHaveNoViolations();
    httpMock.expectOne(API_PATTERN).flush([rawCountry()]);
  });

  it('passes axe checks in the error state', async () => {
    httpMock.expectOne(API_PATTERN).flush('err', { status: 500, statusText: 'Server Error' });
    await harness.fixture.whenStable();
    const results = await axe.run(harness.routeNativeElement!);
    expect(results).toHaveNoViolations();
  });

  it('passes axe checks in the not-found state', async () => {
    await harness.navigateByUrl('/countries/ZZZ');
    await loadStore([rawCountry({ cca3: 'FRA' })]);
    const results = await axe.run(harness.routeNativeElement!);
    expect(results).toHaveNoViolations();
  });
});
