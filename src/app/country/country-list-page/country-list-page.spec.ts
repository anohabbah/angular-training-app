import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { CountriesStore } from '../data/countries-store';
import { CountryListPage } from './country-list-page';

/**
 * `CountryListPage` unit suite — narrowed after Phase 5.
 *
 * The URL ↔ filter sync and focus-management behaviours moved to the e2e layer
 * (`e2e/country-filter.spec.ts` and `e2e/app-shell.spec.ts`), which exercise
 * them through the served app with real routing. What remains here is the
 * page-host layout geometry.
 */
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

  // ─── Layout ───────────────────────────────────────────────────────────────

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
