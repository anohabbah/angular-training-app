import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { CountriesStore } from '../data/countries-store';
import { rawCountry } from '../data/country.fixtures';
import { CountryListPage } from './country-list-page';

const API_PATTERN = (r: { url: string }) => r.url.endsWith('/v3.1/all');

describe('CountryListPage', () => {
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;

  // Eager (non-lazy) routes are used as a test-environment workaround.
  // The production app uses lazy routes; the e2e suite exercises the real
  // lazy-route resolution against the served app.
  // The workaround exists because, in Angular 22 rc.1, TestBed's automatic module
  // reset between tests can trigger "TypeError: this.field(...) is not a function"
  // inside a previously-rendered @angular/forms/signals FormField computed.
  // Eager routes avoid that interaction in this multi-test file.

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        // Use eager (non-lazy) routes so CountryListPage is imported statically,
        // avoiding a lazy-load boundary that interacts poorly with signal forms
        // in test environments.
        provideRouter(
          [
            { path: '', redirectTo: 'countries', pathMatch: 'full' },
            { path: 'countries', component: CountryListPage },
            { path: '**', redirectTo: 'countries' },
          ],
          withComponentInputBinding()
        ),
        // Shadow the root-provided CountriesStore with a fresh instance
        // so each test gets a clean slate (no loaded data from prior tests).
        CountriesStore,
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/countries');
  });

  afterEach(() => {
    // Verify no unexpected HTTP requests remain outstanding.
    httpMock.verify();
  });

  // ─── 5.7 URL ↔ filter sync ────────────────────────────────────────────────

  it('URL query params drive the store filter via the effect', async () => {
    const franceRaw = rawCountry({
      cca3: 'FRA',
      name: { common: 'France', official: 'French Republic' },
      region: 'Europe',
      population: 67_000_000,
    });
    const germanyRaw = rawCountry({
      cca3: 'DEU',
      name: { common: 'Germany', official: 'Federal Republic of Germany' },
      region: 'Europe',
      population: 83_000_000,
    });

    // Navigate with filter params, then flush the request
    await harness.navigateByUrl('/countries?name=fr&region=Europe&minPop=1000');
    httpMock.expectOne(API_PATTERN).flush([franceRaw, germanyRaw]);
    await harness.fixture.whenStable();

    const store = TestBed.inject(CountriesStore);
    // "fr" name filter + Europe region + minPop 1000 → only France matches
    const filtered = store.filtered();
    expect(filtered.some((c) => c.name.common === 'France')).toBe(true);
    expect(filtered.some((c) => c.name.common === 'Germany')).toBe(false);
  });

  it('form→URL: FilterBar filterChange calls Router.navigate with correct params', async () => {
    httpMock.expectOne(API_PATTERN).flush([rawCountry({ cca3: 'FRA', region: 'Europe' })]);
    await harness.fixture.whenStable();

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate');

    // Trigger by selecting a region in the FilterBar's region select
    const loader = TestbedHarnessEnvironment.loader(harness.fixture);
    const select = await loader.getHarness(
      MatSelectHarness.with({ selector: '[data-testid="region-select"]' })
    );
    await select.clickOptions({ text: 'Europe' });
    await harness.fixture.whenStable();

    expect(navigateSpy).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: expect.objectContaining({ region: 'Europe' }),
        queryParamsHandling: 'merge',
        replaceUrl: true,
      })
    );
  });

  it('form→URL: empty string values are dropped to null in queryParams', async () => {
    httpMock.expectOne(API_PATTERN).flush([rawCountry({ cca3: 'FRA', region: 'Europe' })]);
    await harness.fixture.whenStable();

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate');

    // Trigger filterChange by selecting Europe, then back to All regions
    const loader = TestbedHarnessEnvironment.loader(harness.fixture);
    const select = await loader.getHarness(
      MatSelectHarness.with({ selector: '[data-testid="region-select"]' })
    );

    // First select Europe
    await select.clickOptions({ text: 'Europe' });
    await harness.fixture.whenStable();

    // Then clear it (select back to All regions)
    await select.clickOptions({ text: 'All regions' });
    await harness.fixture.whenStable();

    const calls = navigateSpy.mock.calls;
    expect(calls.length).toBeGreaterThan(0);
    // The last call should have region=null (empty string dropped)
    const lastCall = calls[calls.length - 1];
    const queryParams = (lastCall[1] as { queryParams: Record<string, unknown> }).queryParams;
    expect(queryParams['region']).toBeNull();
    // name was never set → also null
    expect(queryParams['name']).toBeNull();
  });

  // ─── 5.9 Focus management ────────────────────────────────────────────────

  it('moves focus to the <h1> "Countries" after route activation', async () => {
    httpMock.expectOne(API_PATTERN).flush([]);
    await harness.fixture.whenStable();

    const h1 = harness.routeNativeElement!.querySelector('h1') as HTMLElement;
    expect(h1).toBeTruthy();
    expect(h1.textContent?.trim()).toBe('Countries');
    expect(document.activeElement).toBe(h1);
  });

  // ─── 5.10 Layout ─────────────────────────────────────────────────────────

  it('renders the page host as a block-level element', async () => {
    httpMock.expectOne(API_PATTERN).flush([]);
    await harness.fixture.whenStable();

    const host = harness.routeNativeElement!;
    expect(getComputedStyle(host).display).toBe('block');
  });

  it('leaves a vertical gap between the <h1> and the filter bar', async () => {
    httpMock.expectOne(API_PATTERN).flush([]);
    await harness.fixture.whenStable();

    const el = harness.routeNativeElement!;
    const h1 = el.querySelector('h1') as HTMLElement;
    const filterBar = el.querySelector('app-filter-bar') as HTMLElement;

    const gap = filterBar.getBoundingClientRect().top - h1.getBoundingClientRect().bottom;
    expect(gap).toBeGreaterThanOrEqual(24);
  });
});
