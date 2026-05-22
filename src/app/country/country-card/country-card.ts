import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { MatCard, MatCardContent, MatCardImage } from '@angular/material/card';
import { RouterLink } from '@angular/router';

import { Country } from '../data/country.schema';

@Component({
  selector: 'app-country-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgOptimizedImage, RouterLink, MatCard, MatCardContent, MatCardImage],
  template: `
    <a [routerLink]="['/countries', country().cca3]">
      <mat-card class="overflow-hidden">
        <div mat-card-image data-testid="flag-container" class="h-40 overflow-hidden">
          @if (!flagError()) {
            <img
              [ngSrc]="flagSrc()"
              [alt]="flagAlt()"
              fill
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
              <span aria-hidden="true" class="text-3xl font-bold tracking-[0.2em]">
                {{ country().cca3 }}
              </span>
              <span aria-hidden="true" class="text-xs tracking-wide uppercase">
                Flag unavailable
              </span>
            </div>
          }
        </div>

        <mat-card-content>
          <h3 class="mt-4">{{ country().name.common }}</h3>
          <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt class="font-medium">Region</dt>
            <dd class="m-0 text-right">{{ country().region }}</dd>
            <dt class="font-medium">Capital</dt>
            <dd class="m-0 text-right">{{ capitalDisplay() }}</dd>
            <dt class="font-medium">Population</dt>
            <dd class="m-0 text-right">{{ populationDisplay() }}</dd>
          </dl>
        </mat-card-content>
      </mat-card>
    </a>
  `,
})
export class CountryCard {
  readonly country = input.required<Country>();

  readonly flagError = signal(false);

  protected readonly flagSrc = computed(
    () => this.country().flags.svg ?? this.country().flags.png ?? ''
  );

  protected readonly flagAlt = computed(() => {
    const alt = this.country().flags.alt;
    return alt.trim() !== '' ? alt : `Flag of ${this.country().name.common}`;
  });

  protected readonly capitalDisplay = computed(() => {
    const capitals = this.country().capital;
    return capitals.length > 0 ? capitals.join(', ') : 'N/A';
  });

  protected readonly populationDisplay = computed(() => this.country().population.toLocaleString());
}
