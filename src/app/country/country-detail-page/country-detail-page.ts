import { NgOptimizedImage } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { MatChip, MatChipSet } from '@angular/material/chips';
import { RouterLink } from '@angular/router';

import { CountriesStore } from '../data/countries-store';
import { ErrorPanel } from '../error-panel/error-panel';

@Component({
  selector: 'app-country-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgOptimizedImage, RouterLink, ErrorPanel, MatChip, MatChipSet],
  template: `
    @if (store.error()) {
      <app-error-panel [message]="store.error()!" (retry)="store.loadAll()" />
    } @else if (store.callState() === 'init' || store.loading()) {
      <div aria-live="polite" aria-label="Loading country details">Loading…</div>
    } @else if (country()) {
      <article>
        <div data-testid="flag-container" class="relative h-[200px] w-[300px] overflow-hidden">
          @if (!flagError()) {
            <img
              [ngSrc]="flagSrc()"
              [alt]="flagAlt()"
              fill
              loading="lazy"
              class="object-contain"
              (error)="flagError.set(true)"
            />
          } @else {
            <div
              data-testid="flag-placeholder"
              role="img"
              [attr.aria-label]="flagAlt()"
              class="flex h-full w-full items-center justify-center bg-[var(--mat-sys-surface-variant)]"
            >
              <span aria-hidden="true">🏳</span>
            </div>
          }
        </div>

        <h1 #heading tabindex="-1">{{ country()!.name.common }}</h1>
        <p><strong>Official Name:</strong> {{ country()!.name.official }}</p>
        <p><strong>Region:</strong> {{ country()!.region }}</p>
        <p><strong>Subregion:</strong> {{ subregionDisplay() }}</p>
        <p><strong>Capital:</strong> {{ capitalDisplay() }}</p>
        <p><strong>Population:</strong> {{ populationDisplay() }}</p>
        <p><strong>Languages:</strong> {{ languagesDisplay() }}</p>
        <p><strong>Currencies:</strong> {{ currenciesDisplay() }}</p>

        <section aria-label="Bordering countries">
          <h2>Bordering Countries</h2>
          @if (borders().length > 0) {
            <mat-chip-set>
              @for (neighbour of borders(); track neighbour.cca3) {
                <a mat-chip [routerLink]="['/countries', neighbour.cca3]">{{
                  neighbour.name.common
                }}</a>
              }
            </mat-chip-set>
          } @else {
            <p>No bordering countries</p>
          }
        </section>
      </article>
    } @else {
      <p role="alert">Country not found</p>
    }
  `,
})
export class CountryDetailPage {
  readonly cca3 = input.required<string>();

  protected readonly store = inject(CountriesStore);

  private readonly headingRef = viewChild<ElementRef<HTMLHeadingElement>>('heading');

  /** Resolved country — reactive on cca3() changes. */
  protected readonly country = computed(() => this.store.findByCode(this.cca3()));

  /**
   * flagError is a linkedSignal so it resets to false whenever cca3 changes.
   * This prevents carrying a placeholder from a broken-flag country to the
   * next country when the component instance is reused across navigation.
   */
  protected readonly flagError = linkedSignal(() => {
    this.cca3(); // track cca3 so this resets on navigation
    return false;
  });

  protected readonly flagSrc = computed(() => {
    const flags = this.country()?.flags;
    return flags?.svg ?? flags?.png ?? '';
  });

  protected readonly flagAlt = computed(() => {
    const c = this.country();
    if (!c) return '';
    const alt = c.flags.alt;
    return alt.trim() !== '' ? alt : `Flag of ${c.name.common}`;
  });

  protected readonly capitalDisplay = computed(() => {
    const capitals = this.country()?.capital ?? [];
    return capitals.length > 0 ? capitals.join(', ') : 'N/A';
  });

  protected readonly subregionDisplay = computed(() => {
    const sub = this.country()?.subregion ?? '';
    return sub.trim() !== '' ? sub : 'N/A';
  });

  protected readonly populationDisplay = computed(() => {
    const c = this.country();
    return c ? c.population.toLocaleString() : 'N/A';
  });

  protected readonly languagesDisplay = computed(() => {
    const langs = this.country()?.languages ?? {};
    const values = Object.values(langs).sort((a, b) => a.localeCompare(b));
    return values.length > 0 ? values.join(', ') : 'N/A';
  });

  protected readonly currenciesDisplay = computed(() => {
    const currencies = this.country()?.currencies ?? {};
    const entries = Object.values(currencies)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((c) => (c.symbol ? `${c.name} (${c.symbol})` : c.name));
    return entries.length > 0 ? entries.join(', ') : 'N/A';
  });

  /** Resolved border neighbours — codes that don't resolve are omitted. */
  protected readonly borders = computed(() => {
    const borderCodes = this.country()?.borders ?? [];
    return borderCodes
      .map((code) => this.store.findByCode(code))
      .filter((c): c is NonNullable<typeof c> => c !== undefined);
  });

  constructor() {
    // Kick off data load (idempotent — no-op if already loading/loaded).
    this.store.loadAll();

    // Focus management: focus the <h1> whenever cca3 changes (initial load + border hops).
    // afterRenderEffect runs after Angular updates the DOM, so the heading exists.
    afterRenderEffect(() => {
      this.cca3(); // re-run on navigation (incl. reused-instance border hops)
      this.country(); // re-run once the country data resolves (cold deep-link)
      const heading = this.headingRef();
      if (heading) {
        heading.nativeElement.focus();
      }
    });
  }
}
