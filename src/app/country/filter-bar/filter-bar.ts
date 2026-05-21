import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { MatCard, MatCardContent } from '@angular/material/card';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';

export interface FilterBarValue {
  name: string;
  region: string;
  minPop: number | null;
  maxPop: number | null;
}

function parsePopulation(value: string): number | null {
  if (value.trim() === '') return null;
  const n = Number(value);
  return isNaN(n) ? null : n;
}

const DEBOUNCE_MS = 300;

@Component({
  selector: 'app-filter-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormField,
    MatCard,
    MatCardContent,
    MatFormField,
    MatLabel,
    MatInput,
    MatSelect,
    MatOption,
  ],
  template: `
    <mat-card appearance="outlined" class="@container mb-6">
      <mat-card-content>
        <form class="grid grid-cols-1 gap-4 @md:grid-cols-2 @4xl:grid-cols-4">
          <mat-form-field class="w-full">
            <mat-label>Country name</mat-label>
            <input
              matInput
              id="filter-name"
              data-testid="name-input"
              type="text"
              placeholder="Search by name…"
              [formField]="filterForm.name"
            />
          </mat-form-field>

          <mat-form-field class="w-full">
            <mat-label>Region</mat-label>
            <mat-select
              id="filter-region"
              data-testid="region-select"
              [formField]="filterForm.region"
            >
              <mat-option value="">All regions</mat-option>
              @for (r of regions(); track r) {
                <mat-option [value]="r">{{ r }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field class="w-full">
            <mat-label>Min population</mat-label>
            <input
              matInput
              id="filter-min-pop"
              data-testid="min-pop-input"
              type="text"
              inputmode="numeric"
              placeholder="Min population"
              [formField]="filterForm.minPop"
            />
          </mat-form-field>

          <mat-form-field class="w-full">
            <mat-label>Max population</mat-label>
            <input
              matInput
              id="filter-max-pop"
              data-testid="max-pop-input"
              type="text"
              inputmode="numeric"
              placeholder="Max population"
              [formField]="filterForm.maxPop"
            />
          </mat-form-field>
        </form>
      </mat-card-content>
    </mat-card>
  `,
})
export class FilterBar {
  readonly regions = input<string[]>([]);
  readonly initialFilter = input<FilterBarValue>({
    name: '',
    region: '',
    minPop: null,
    maxPop: null,
  });
  readonly filterChange = output<FilterBarValue>();

  private readonly destroyRef = inject(DestroyRef);

  /** The internal Signal Forms model — all-string intentionally (see design.md). */
  private readonly model = signal({
    name: '',
    region: '',
    minPop: '',
    maxPop: '',
  });

  protected readonly filterForm = form(this.model);

  /** One-shot seed guard — set to true after the first initialFilter is applied. */
  private seeded = false;

  /**
   * Baseline snapshot of the last known form value. Initialized to the empty
   * model so that the initial effect run is a no-op (current === baseline).
   * The seed effect updates this synchronously before model.set(), ensuring
   * the watch effect sees no delta after seeding.
   */
  private lastValue = { name: '', region: '', minPop: '', maxPop: '' };

  /** Single shared debounce timer for name and population inputs. */
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // Seed the form from initialFilter exactly once.
    effect(() => {
      const init = this.initialFilter();
      if (this.seeded) return;
      this.seeded = true;
      const seeded = {
        name: init.name,
        region: init.region,
        minPop: init.minPop !== null ? String(init.minPop) : '',
        maxPop: init.maxPop !== null ? String(init.maxPop) : '',
      };
      // Update lastValue BEFORE model.set() so that when the watch effect
      // runs asynchronously it finds no delta → emits nothing.
      this.lastValue = seeded;
      this.model.set(seeded);
    });

    // Watch the form value — region emits immediately, name/population debounce.
    // Emits ONLY when the value has changed relative to lastValue (the baseline).
    effect(() => {
      const val = this.filterForm().value();

      // Deep-equal check against the baseline — no delta means no action.
      if (
        val.name === this.lastValue.name &&
        val.region === this.lastValue.region &&
        val.minPop === this.lastValue.minPop &&
        val.maxPop === this.lastValue.maxPop
      ) {
        return;
      }

      if (val.region !== this.lastValue.region) {
        // Region changed — cancel pending debounced emits and emit immediately.
        if (this.debounceTimer !== null) {
          clearTimeout(this.debounceTimer);
          this.debounceTimer = null;
        }
        this.lastValue = { ...val };
        this.emitCurrent();
        return;
      }

      // Name / population — debounced.
      if (this.debounceTimer !== null) clearTimeout(this.debounceTimer);
      this.debounceTimer = setTimeout(() => {
        this.debounceTimer = null;
        this.lastValue = { ...this.model() };
        this.emitCurrent();
      }, DEBOUNCE_MS);
    });

    this.destroyRef.onDestroy(() => {
      if (this.debounceTimer !== null) clearTimeout(this.debounceTimer);
    });
  }

  private emitCurrent(): void {
    const val = this.model();
    this.filterChange.emit({
      name: val.name,
      region: val.region,
      minPop: parsePopulation(val.minPop),
      maxPop: parsePopulation(val.maxPop),
    });
  }
}
