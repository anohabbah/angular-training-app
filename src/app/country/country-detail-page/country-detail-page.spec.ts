import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { CountriesStore } from '../data/countries-store';
import { rawCountry } from '../data/country.fixtures';
import { CountryDetailPage } from './country-detail-page';

/**
 * `CountryDetailPage` unit suite — layout geometry only.
 *
 * The page's behaviour (attribute display, N/A handling, border navigation,
 * deep-link, error feedback, focus management) is covered by the e2e layer
 * (`e2e/country-detail.spec.ts`). What lives here is the one property e2e
 * role/text queries structurally cannot see: the hero overlay — the country
 * name geometrically sitting on top of the flag banner. See ADR-0010.
 */
const API_PATTERN = (r: { url: string }) => r.url.endsWith('/v3.1/all');

describe('CountryDetailPage', () => {
  let httpMock: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        // Eager (non-lazy) route — the production app lazy-loads this component;
        // the e2e suite exercises the real lazy-route resolution.
        provideRouter(
          [{ path: 'countries/:cca3', component: CountryDetailPage }],
          withComponentInputBinding()
        ),
        // Fresh store per test, shadowing the root-provided singleton.
        CountriesStore,
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/countries/FRA');
    // The store self-loads on init; serve it a single raw France record.
    httpMock.expectOne(API_PATTERN).flush([rawCountry()]);
    await harness.fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('overlays the country name on the flag banner', () => {
    const el = harness.routeNativeElement!;
    const header = el.querySelector('header')!.getBoundingClientRect();
    const h1 = el.querySelector('h1')!.getBoundingClientRect();

    // The <h1> sits within the hero banner's bounds — overlaid on the flag,
    // not stacked below it. The +1px tolerates sub-pixel rounding in
    // getBoundingClientRect.
    expect(h1.top).toBeGreaterThanOrEqual(header.top);
    expect(h1.bottom).toBeLessThanOrEqual(header.bottom + 1);
  });

  it('places the name in the lower half of the hero banner', () => {
    const el = harness.routeNativeElement!;
    const header = el.querySelector('header')!.getBoundingClientRect();
    const h1 = el.querySelector('h1')!.getBoundingClientRect();

    // The title rides the bottom-anchored gradient scrim, not the top.
    expect(h1.top).toBeGreaterThan(header.top + header.height / 2);
  });
});
