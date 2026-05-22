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
import { MatCard, MatCardContent } from '@angular/material/card';
import { MatChip, MatChipSet } from '@angular/material/chips';
import { RouterLink } from '@angular/router';

import { CountriesStore } from '../data/countries-store';
import { ErrorPanel } from '../error-panel/error-panel';

@Component({
  selector: 'app-country-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgOptimizedImage, RouterLink, ErrorPanel, MatCard, MatCardContent, MatChip, MatChipSet],
  template: `
    @if (store.error()) {
      <app-error-panel [message]="store.error()!" (retry)="store.loadAll()" />
    } @else if (store.callState() === 'init' || store.loading()) {
      <div aria-live="polite" aria-label="Loading country details">Loading…</div>
    } @else if (country()) {
      <article class="mx-auto max-w-4xl">
        <header class="relative h-85 overflow-hidden rounded-xl shadow-md">
          <div data-testid="flag-container" class="relative h-full w-full">
            @if (!flagError()) {
              <img
                [ngSrc]="flagSrc()"
                [alt]="flagAlt()"
                fill
                loading="lazy"
                class="object-cover"
                (error)="flagError.set(true)"
              />
            } @else {
              <div
                data-testid="flag-placeholder"
                role="img"
                [attr.aria-label]="flagAlt()"
                class="flex h-full w-full flex-col items-center justify-center gap-1 bg-(--mat-sys-surface-container-high) text-(--mat-sys-on-surface-variant)"
              >
                <span aria-hidden="true" class="text-7xl font-bold tracking-[0.2em]">
                  {{ country()!.cca3 }}
                </span>
                <span aria-hidden="true" class="text-base tracking-wide uppercase">
                  Flag unavailable
                </span>
              </div>
            }
          </div>

          <div
            class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 via-black/55 to-transparent px-6 pt-24 pb-6"
          >
            <h1 #heading tabindex="-1" class="text-4xl font-bold text-white focus:outline-none">
              {{ country()!.name.common }}
            </h1>
            <p class="mt-1 text-white/80">{{ country()!.name.official }}</p>
          </div>
        </header>

        <mat-card class="mt-6">
          <mat-card-content>
            <dl class="grid grid-cols-[auto_1fr] gap-x-10 gap-y-3 py-2 text-[15px]">
              <dt class="font-medium text-(--mat-sys-on-surface-variant)">Region</dt>
              <dd class="m-0">{{ country()!.region }}</dd>
              <dt class="font-medium text-(--mat-sys-on-surface-variant)">Subregion</dt>
              <dd class="m-0">{{ subregionDisplay() }}</dd>
              <dt class="font-medium text-(--mat-sys-on-surface-variant)">Capital</dt>
              <dd class="m-0">{{ capitalDisplay() }}</dd>
              <dt class="font-medium text-(--mat-sys-on-surface-variant)">Population</dt>
              <dd class="m-0">{{ populationDisplay() }}</dd>
              <dt class="font-medium text-(--mat-sys-on-surface-variant)">Languages</dt>
              <dd class="m-0">{{ languagesDisplay() }}</dd>
              <dt class="font-medium text-(--mat-sys-on-surface-variant)">Currencies</dt>
              <dd class="m-0">{{ currenciesDisplay() }}</dd>
            </dl>
          </mat-card-content>
        </mat-card>

        <section aria-label="Bordering countries" class="mt-6">
          <h2 class="mb-3 text-lg font-semibold">Bordering Countries</h2>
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
    // The dataset load is triggered by the store's own onInit hook.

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
