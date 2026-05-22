import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';

import { CountryCard } from '../country-card/country-card';
import { CountriesStore } from '../data/countries-store';
import { ErrorPanel } from '../error-panel/error-panel';
import { FilterBar, FilterBarValue } from '../filter-bar/filter-bar';

/** Coerce a query-param string (string | undefined) to number | null. */
function toNumberOrNull(value: string | undefined): number | null {
  if (value === undefined || value === '') return null;
  const n = Number(value);
  return isNaN(n) ? null : n;
}

@Component({
  selector: 'app-country-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [FilterBar, CountryCard, ErrorPanel],
  template: `
    <h1 #heading tabindex="-1" class="mb-6 focus:outline-none">Countries</h1>

    <app-filter-bar
      [regions]="store.regions()"
      [initialFilter]="{ name: name(), region: region(), minPop: minPop(), maxPop: maxPop() }"
      (filterChange)="onFilterChange($event)"
    />

    @if (store.error()) {
      <app-error-panel [message]="store.error()!" (retry)="store.loadAll()" />
    } @else if (store.callState() === 'init' || store.loading()) {
      <!-- The 'init' state is effectively unreachable: the store's onInit hook
           sets 'loading' synchronously when the store is first injected, before
           this template renders. The check is kept as a defensive guard so the
           branch never depends on that timing detail. -->
      <div aria-live="polite" aria-label="Loading countries">Loading…</div>
    } @else {
      @if (store.isEmpty()) {
        <p class="empty-state">No countries found</p>
      } @else {
        <h2 class="sr-only">Country results</h2>
        <ul class="country-grid" aria-label="Countries list">
          @for (country of store.filtered(); track country.cca3) {
            <li>
              <app-country-card [country]="country" />
            </li>
          }
        </ul>
      }
    }
  `,
  styles: `
    .country-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 1.5rem;
      list-style: none;
      margin: 0;
      padding: 0;
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
  `,
})
export class CountryListPage {
  protected readonly store = inject(CountriesStore);
  private readonly router = inject(Router);

  // Query-param input()s — bound via withComponentInputBinding()
  // The transform coerces undefined (absent query param) to the empty-string default.
  readonly name = input('', { transform: (v: string | undefined) => v ?? '' });
  readonly region = input('', { transform: (v: string | undefined) => v ?? '' });
  readonly minPop = input<number | null, string | undefined>(null, { transform: toNumberOrNull });
  readonly maxPop = input<number | null, string | undefined>(null, { transform: toNumberOrNull });

  private readonly headingRef = viewChild.required<ElementRef<HTMLHeadingElement>>('heading');

  constructor() {
    // URL → store: whenever query-param inputs change, sync to store.
    // The dataset load is triggered by the store's own onInit hook.
    effect(() => {
      this.store.applyFilter({
        name: this.name(),
        region: this.region(),
        minPop: this.minPop(),
        maxPop: this.maxPop(),
      });
    });

    // Focus management: move focus to <h1> after first render.
    afterNextRender(() => {
      this.headingRef().nativeElement.focus();
    });
  }

  protected onFilterChange(value: FilterBarValue): void {
    void this.router.navigate([], {
      queryParams: {
        name: value.name || null,
        region: value.region || null,
        // ?? (not ||) keeps a legitimate 0 bound in the URL; || would wrongly drop minPop=0.
        minPop: value.minPop ?? null,
        maxPop: value.maxPop ?? null,
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
