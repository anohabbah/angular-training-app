import { withCallState, setLoading, setLoaded, setError } from '@angular-architects/ngrx-toolkit';
import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { entityConfig, setAllEntities, withEntities } from '@ngrx/signals/entities';

import { CountryApiService } from './country-api.service';
import { Country } from './country.schema';

/** Entity config — Country has no `id` field; key on `cca3`. */
const countryConfig = entityConfig({
  entity: {} as Country,
  selectId: (c: Country) => c.cca3,
});

/**
 * Filter state kept separately from entity state.
 *
 * `minPop` and `maxPop` are `number | null` deliberately. The FilterBar
 * component uses an all-string signal-form model internally and converts
 * string inputs to `number | null` at its `output()` boundary before
 * dispatching here — keeping numeric semantics in the store while the
 * form layer stays loosely typed. Do NOT change these to strings.
 */
interface FilterState {
  name: string;
  region: string;
  minPop: number | null;
  maxPop: number | null;
}

const initialFilter: FilterState = {
  name: '',
  region: '',
  minPop: null,
  maxPop: null,
};

export const CountriesStore = signalStore(
  { providedIn: 'root' },

  // Normalized entity collection keyed on cca3.
  withEntities(countryConfig),

  // Filter values only (no loading status here).
  withState<FilterState>(initialFilter),

  // Provides callState, loading, loaded, error signals + setLoading/setLoaded/setError.
  withCallState(),

  withComputed((store) => ({
    /** Distinct region values present in the collection, sorted via localeCompare. */
    regions: computed(() =>
      [...new Set(store.entities().map((c) => c.region))].sort((a, b) => a.localeCompare(b))
    ),

    /** Countries matching all active filter dimensions, sorted A–Z by common name. */
    filtered: computed(() => {
      const name = store.name().toLowerCase();
      const region = store.region();
      const minPop = store.minPop();
      const maxPop = store.maxPop();

      return store
        .entities()
        .filter((c) => {
          if (name && !c.name.common.toLowerCase().includes(name)) return false;
          if (region && c.region !== region) return false;
          if (minPop !== null && c.population < minPop) return false;
          if (maxPop !== null && c.population > maxPop) return false;
          return true;
        })
        .sort((a, b) => a.name.common.localeCompare(b.name.common));
    }),

    /** True when the entity collection has at least one entry. */
    hasData: computed(() => store.entities().length > 0),
  })),

  // Second withComputed so isEmpty can derive from filtered (computed in the pass above).
  withComputed((store) => ({
    /** True when the filtered list is empty. */
    isEmpty: computed(() => store.filtered().length === 0),
  })),

  withMethods((store) => {
    const api = inject(CountryApiService);

    return {
      /**
       * Idempotent load — returns immediately when already loading or loaded.
       * Re-fetches after an error (no separate retry method).
       */
      loadAll(): void {
        const state = store.callState();
        if (state === 'loading' || state === 'loaded') return;

        patchState(store, setLoading());

        // No explicit unsubscription needed: the store is root-scoped
        // (`providedIn: 'root'`) and HttpClient observables complete after a
        // single emission, so the subscription tears itself down automatically.
        api.fetchAll().subscribe({
          next: (countries) => {
            patchState(store, setAllEntities(countries, countryConfig), setLoaded());
          },
          error: (err: unknown) => {
            const message = err instanceof Error ? err.message : 'Failed to load countries';
            patchState(store, setError(message));
          },
        });
      },

      /** Updates all four filter fields atomically. */
      applyFilter(filter: FilterState): void {
        patchState(store, filter);
      },

      /**
       * Case-insensitive lookup by alpha-3 code.
       * Returns the matching Country or undefined.
       */
      findByCode(cca3: string): Country | undefined {
        return store.entityMap()[cca3.toUpperCase()];
      },
    };
  }),

  // The store loads itself: `onInit` runs once when the store is first
  // instantiated, so "the load has started" is an invariant of the store's
  // existence — no consumer has to remember to trigger it. See ADR 0009.
  // Must be composed after `withMethods` so `loadAll` exists here.
  withHooks({
    onInit(store) {
      store.loadAll();
    },
  })
);
