import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CountriesStore } from './countries-store';
import { makeCountry } from './country.fixtures';

const API_URL_PATTERN = (r: { url: string }) => r.url.endsWith('/v3.1/all');

describe('CountriesStore', () => {
  let store: InstanceType<typeof CountriesStore>;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    // Injecting the store runs its onInit hook, which issues the dataset
    // request. Every test below therefore starts with one request already in
    // flight; tests consume it via expectOne(API_URL_PATTERN).
    store = TestBed.inject(CountriesStore);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  // ─────────────────────────────────────────────────────────────────────────
  // onInit — the store self-initializes its load when first created
  // ─────────────────────────────────────────────────────────────────────────

  describe('onInit – self-initializing load', () => {
    it('issues the dataset request on store creation, with no explicit loadAll call', () => {
      // The store was injected in beforeEach. No loadAll() is called in this
      // test — the onInit hook must have triggered the request on its own.
      const req = httpMock.expectOne(API_URL_PATTERN);
      expect(store.loading()).toBe(true);

      req.flush([]);
      expect(store.loaded()).toBe(true);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 3.1  loadAll — basic happy / error / idempotent paths
  // (the load under test is the one onInit issued)
  // ─────────────────────────────────────────────────────────────────────────

  describe('loadAll – success', () => {
    it('sets loading=true while the request is in flight', () => {
      expect(store.loading()).toBe(true);
      expect(store.loaded()).toBe(false);

      httpMock.expectOne(API_URL_PATTERN).flush([]);
    });

    it('sets loaded=true and populates entities after success', () => {
      const france = makeCountry();
      const germany = makeCountry({
        cca3: 'DEU',
        name: { common: 'Germany', official: 'Federal Republic of Germany' },
      });

      httpMock.expectOne(API_URL_PATTERN).flush([france, germany]);

      expect(store.loaded()).toBe(true);
      expect(store.loading()).toBe(false);
      expect(store.entities().length).toBe(2);
    });

    it('indexes entities by cca3', () => {
      const france = makeCountry();

      httpMock.expectOne(API_URL_PATTERN).flush([france]);

      expect(store.entityMap()['FRA']).toBeDefined();
      expect(store.entityMap()['FRA'].name.common).toBe('France');
    });
  });

  describe('loadAll – error', () => {
    it('sets error to a non-empty message on HTTP failure', () => {
      httpMock
        .expectOne(API_URL_PATTERN)
        .flush('boom', { status: 500, statusText: 'Server Error' });

      expect(store.error()).toBeTruthy();
      expect(store.loading()).toBe(false);
      expect(store.loaded()).toBe(false);
    });
  });

  describe('loadAll – idempotent while loading', () => {
    it('does not issue a second request when already loading', () => {
      // onInit already issued the first request — the store is loading.
      expect(store.loading()).toBe(true);

      // An extra loadAll() while in-flight must NOT issue another request.
      TestBed.runInInjectionContext(() => store.loadAll());

      // Only one outstanding request should exist.
      httpMock.expectOne(API_URL_PATTERN).flush([]);
    });
  });

  describe('loadAll – idempotent when loaded', () => {
    it('does not issue a second request when already loaded', () => {
      // Resolve the onInit load.
      httpMock.expectOne(API_URL_PATTERN).flush([]);

      expect(store.loaded()).toBe(true);

      // loadAll() after a completed load must NOT issue another request.
      TestBed.runInInjectionContext(() => store.loadAll());

      httpMock.expectNone(API_URL_PATTERN);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 3.2  loadAll retry after error — clears error and re-fetches
  // ─────────────────────────────────────────────────────────────────────────

  describe('loadAll – retry after error', () => {
    it('clears error and re-issues the request on a second loadAll call', () => {
      // The onInit load fails.
      httpMock
        .expectOne(API_URL_PATTERN)
        .flush('oops', { status: 500, statusText: 'Server Error' });

      expect(store.error()).toBeTruthy();

      // Retry — must re-fetch and clear the error while loading.
      TestBed.runInInjectionContext(() => store.loadAll());

      expect(store.loading()).toBe(true);
      expect(store.error()).toBeFalsy();

      // Flush the retry request successfully.
      httpMock.expectOne(API_URL_PATTERN).flush([makeCountry()]);

      expect(store.loaded()).toBe(true);
      expect(store.error()).toBeFalsy();
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // findByCode — case-insensitive helper
  // ─────────────────────────────────────────────────────────────────────────

  describe('findByCode', () => {
    beforeEach(() => {
      // Resolve the onInit load with a single country.
      httpMock.expectOne(API_URL_PATTERN).flush([makeCountry()]);
    });

    it('finds a country by its uppercase cca3 code', () => {
      expect(store.findByCode('FRA')?.name.common).toBe('France');
    });

    it('finds a country by its lowercase cca3 code', () => {
      expect(store.findByCode('fra')?.name.common).toBe('France');
    });

    it('returns undefined for an unknown code', () => {
      expect(store.findByCode('ZZZ')).toBeUndefined();
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 3.4  regions computed — distinct, sorted
  // ─────────────────────────────────────────────────────────────────────────

  describe('regions', () => {
    it('returns distinct, sorted region values', () => {
      httpMock
        .expectOne(API_URL_PATTERN)
        .flush([
          makeCountry({ cca3: 'FRA', region: 'Europe' }),
          makeCountry({ cca3: 'DEU', region: 'Europe' }),
          makeCountry({ cca3: 'BRA', region: 'Americas' }),
          makeCountry({ cca3: 'NGA', region: 'Africa' }),
        ]);

      expect(store.regions()).toEqual(['Africa', 'Americas', 'Europe']);
    });

    it('is empty while the initial load is in flight', () => {
      // onInit has issued the load; no entities exist until it resolves.
      expect(store.regions()).toEqual([]);

      httpMock.expectOne(API_URL_PATTERN).flush([]);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 3.4  filtered default — all countries, sorted A–Z via localeCompare
  // (includes a diacritic name to ensure localeCompare is used, not UTF-16)
  // ─────────────────────────────────────────────────────────────────────────

  describe('filtered (default — no filter applied)', () => {
    it('returns all countries sorted A–Z by common name using localeCompare', () => {
      httpMock.expectOne(API_URL_PATTERN).flush([
        makeCountry({
          cca3: 'ZWE',
          name: { common: 'Zimbabwe', official: 'Republic of Zimbabwe' },
        }),
        makeCountry({
          cca3: 'ALA',
          name: { common: 'Åland Islands', official: 'Åland Islands' },
        }),
        makeCountry({ cca3: 'FRA', name: { common: 'France', official: 'French Republic' } }),
        makeCountry({
          cca3: 'ARG',
          name: { common: 'Argentina', official: 'Argentine Republic' },
        }),
      ]);

      const names = store.filtered().map((c) => c.name.common);
      // "Åland Islands" must sort alongside 'A', not after 'Z' (localeCompare)
      expect(names).toEqual(['Åland Islands', 'Argentina', 'France', 'Zimbabwe']);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 3.5  isEmpty / hasData flags
  // ─────────────────────────────────────────────────────────────────────────

  describe('isEmpty / hasData', () => {
    it('isEmpty=true and hasData=false while the initial load is in flight', () => {
      // onInit has issued the load; no entities exist until it resolves.
      expect(store.isEmpty()).toBe(true);
      expect(store.hasData()).toBe(false);

      httpMock.expectOne(API_URL_PATTERN).flush([]);
    });

    it('isEmpty=false and hasData=true after load', () => {
      httpMock.expectOne(API_URL_PATTERN).flush([makeCountry()]);

      expect(store.isEmpty()).toBe(false);
      expect(store.hasData()).toBe(true);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // Shared fixtures for filtered – individual dimensions and AND-combination
  // ─────────────────────────────────────────────────────────────────────────

  const sharedFrance = makeCountry({
    cca3: 'FRA',
    name: { common: 'France', official: 'French Republic' },
    region: 'Europe',
    population: 67_391_582,
  });
  const sharedGermany = makeCountry({
    cca3: 'DEU',
    name: { common: 'Germany', official: 'Federal Republic of Germany' },
    region: 'Europe',
    population: 83_200_000,
  });
  const sharedBrazil = makeCountry({
    cca3: 'BRA',
    name: { common: 'Brazil', official: 'Federative Republic of Brazil' },
    region: 'Americas',
    population: 214_000_000,
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 4.1  filtered — individual filter dimensions
  // ─────────────────────────────────────────────────────────────────────────

  describe('filtered – individual dimensions', () => {
    const france = sharedFrance;
    const germany = sharedGermany;
    const brazil = sharedBrazil;

    beforeEach(() => {
      httpMock.expectOne(API_URL_PATTERN).flush([france, germany, brazil]);
    });

    it('filters by case-insensitive name substring', () => {
      TestBed.runInInjectionContext(() =>
        store.applyFilter({ name: 'ran', region: '', minPop: null, maxPop: null })
      );
      const names = store.filtered().map((c) => c.name.common);
      expect(names).toContain('France');
      expect(names).not.toContain('Germany');
      expect(names).not.toContain('Brazil');
    });

    it('is case-insensitive for name filter (uppercase input)', () => {
      TestBed.runInInjectionContext(() =>
        store.applyFilter({ name: 'FRANCE', region: '', minPop: null, maxPop: null })
      );
      expect(store.filtered().map((c) => c.name.common)).toContain('France');
    });

    it('filters by exact region', () => {
      TestBed.runInInjectionContext(() =>
        store.applyFilter({ name: '', region: 'Europe', minPop: null, maxPop: null })
      );
      const names = store.filtered().map((c) => c.name.common);
      expect(names).toContain('France');
      expect(names).toContain('Germany');
      expect(names).not.toContain('Brazil');
    });

    it('empty region excludes nothing', () => {
      TestBed.runInInjectionContext(() =>
        store.applyFilter({ name: '', region: '', minPop: null, maxPop: null })
      );
      expect(store.filtered().length).toBe(3);
    });

    it('filters by minPop (lower bound)', () => {
      TestBed.runInInjectionContext(() =>
        store.applyFilter({ name: '', region: '', minPop: 80_000_000, maxPop: null })
      );
      const names = store.filtered().map((c) => c.name.common);
      expect(names).toContain('Germany');
      expect(names).toContain('Brazil');
      expect(names).not.toContain('France');
    });

    it('filters by maxPop (upper bound)', () => {
      TestBed.runInInjectionContext(() =>
        store.applyFilter({ name: '', region: '', minPop: null, maxPop: 70_000_000 })
      );
      const names = store.filtered().map((c) => c.name.common);
      expect(names).toContain('France');
      expect(names).not.toContain('Germany');
      expect(names).not.toContain('Brazil');
    });

    it('null minPop is unbounded on the lower side', () => {
      TestBed.runInInjectionContext(() =>
        store.applyFilter({ name: '', region: '', minPop: null, maxPop: null })
      );
      // All 3 countries should pass the population filter when both bounds are null.
      expect(store.filtered().length).toBe(3);
    });

    it('null maxPop is unbounded on the upper side', () => {
      TestBed.runInInjectionContext(() =>
        store.applyFilter({ name: '', region: '', minPop: 1, maxPop: null })
      );
      expect(store.filtered().length).toBe(3);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 4.2  filtered — AND-combination across all three dimensions
  // ─────────────────────────────────────────────────────────────────────────

  describe('filtered – AND-combination', () => {
    it('applies all three filters simultaneously', () => {
      httpMock.expectOne(API_URL_PATTERN).flush([sharedFrance, sharedGermany, sharedBrazil]);

      // name contains 'rance' AND region is 'Europe' AND population <= 70M
      TestBed.runInInjectionContext(() =>
        store.applyFilter({ name: 'rance', region: 'Europe', minPop: null, maxPop: 70_000_000 })
      );

      const result = store.filtered();
      expect(result.length).toBe(1);
      expect(result[0].name.common).toBe('France');
    });
  });
});
