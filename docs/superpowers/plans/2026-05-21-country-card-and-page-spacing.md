# Country-card `mat-card-image` Refactor + Page Spacing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Display the country-card flag via Angular Material's `mat-card-image` directive, and give the country-list-page proper page padding and heading spacing.

**Architecture:** Two independent UI changes. (1) In `country-card`, move the flag into the Material card media slot by putting `mat-card-image` on the existing flag wrapper `<div>` (the directive matches any element and supplies the `position: relative` that NgOptimizedImage `fill` needs); switch the flag to `object-cover`. (2) Add padding to the app-shell `<main>` scroll container, make the list-page host a block element, and add a gutter below its `<h1>`.

**Tech Stack:** Angular 22 (rc), Angular Material 22, TypeScript, Tailwind CSS, Vitest (Chromium browser mode).

---

## Conventions for every task

- Tests run with `pnpm test` (`ng test` → Vitest, Chromium browser mode). It runs the whole suite; after each run, look at the specific test named in the step.
- `classList` assertions work on detached elements. Geometry assertions (`getComputedStyle`, `getBoundingClientRect`) require the element to be **attached to `document.body`** — the relevant tasks below include that wiring.
- Commits trigger husky + lint-staged (oxfmt auto-formats staged files) — this is expected; let it run.
- Follow `.claude/CLAUDE.md`: standalone components, `OnPush`, signals, native control flow, host bindings in the `host` object, Tailwind for layout.

---

## File Structure

| File                                                          | Responsibility                     | Action |
| ------------------------------------------------------------- | ---------------------------------- | ------ |
| `src/app/country/country-card/country-card.ts`                | Country card component + template  | Modify |
| `src/app/country/country-card/country-card.spec.ts`           | Country card tests                 | Modify |
| `src/app/app.css`                                             | App-shell styles (`:host`, `main`) | Modify |
| `src/app/app.spec.ts`                                         | App-shell tests                    | Modify |
| `src/app/country/country-list-page/country-list-page.ts`      | List page component + template     | Modify |
| `src/app/country/country-list-page/country-list-page.spec.ts` | List page tests                    | Modify |

---

## Task 1: Refactor the country-card flag to `mat-card-image`

**Files:**

- Modify: `src/app/country/country-card/country-card.ts`
- Test: `src/app/country/country-card/country-card.spec.ts`

- [ ] **Step 1: Write the failing tests**

In `country-card.spec.ts`, add these two tests inside the `describe('CountryCard', …)` block, in the `// ─── 1. Flag image ───` section (after the existing `'renders the flag img with fill mode and lazy loading'` test):

```ts
it('renders the flag img with the object-cover class', async () => {
  await setup();
  const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
  expect(img.classList.contains('object-cover')).toBe(true);
});

it('applies the mat-card-image directive to the flag container', async () => {
  await setup();
  const container = fixture.nativeElement.querySelector(
    '[data-testid="flag-container"]'
  ) as HTMLElement;
  expect(container.classList.contains('mat-mdc-card-image')).toBe(true);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test`
Expected: `renders the flag img with the object-cover class` FAILS (img still has `object-contain`), and `applies the mat-card-image directive to the flag container` FAILS (container has no `mat-mdc-card-image` class). All other tests pass.

- [ ] **Step 3: Apply the refactor**

Replace the entire contents of `src/app/country/country-card/country-card.ts` with:

```ts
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
              class="flex h-full w-full items-center justify-center bg-[var(--mat-sys-surface-variant)]"
            >
              <span aria-hidden="true">🏳</span>
            </div>
          }
        </div>

        <mat-card-content>
          <h3>{{ country().name.common }}</h3>
          <p><strong>Region:</strong> {{ country().region }}</p>
          <p><strong>Capital:</strong> {{ capitalDisplay() }}</p>
          <p><strong>Population:</strong> {{ populationDisplay() }}</p>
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
```

What changed vs. the original: `MatCardImage` added to the import and `imports` array; `<mat-card>` → `<mat-card class="overflow-hidden">`; the flag wrapper `<div>` gained `mat-card-image` and dropped the now-redundant `relative` and `w-full` classes (the directive supplies `position: relative`; a block `<div>` is already full card width); the flag `<img>` class `object-contain` → `object-cover`. The class body is unchanged.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm test`
Expected: PASS — the two new tests pass, and every pre-existing `country-card.spec.ts` test (fill mode + lazy loading, svg source, alt text + fallbacks, name/region/capital/population, router link, error-fallback placeholder, no-layout-shift, AXE) still passes.

- [ ] **Step 5: Commit**

```bash
git add src/app/country/country-card/country-card.ts src/app/country/country-card/country-card.spec.ts
git commit -m "refactor: display country-card flag via mat-card-image"
```

---

## Task 2: Add page padding to the app-shell `<main>`

**Files:**

- Modify: `src/app/app.css`
- Test: `src/app/app.spec.ts`

- [ ] **Step 1: Write the failing test**

In `src/app/app.spec.ts`, add an `afterEach` that detaches the fixture, and add the padding test. After the change the `describe('App', …)` block's setup section reads:

```ts
describe('App', () => {
  let fixture: ComponentFixture<App>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture?.nativeElement?.remove();
  });
```

Then add this test inside the same `describe` block:

```ts
it('gives <main> padding so page content does not touch the viewport edges', () => {
  document.body.appendChild(fixture.nativeElement);
  fixture.detectChanges();

  const main = fixture.nativeElement.querySelector('main') as HTMLElement;
  const styles = getComputedStyle(main);

  expect(parseFloat(styles.paddingTop)).toBeGreaterThan(0);
  expect(parseFloat(styles.paddingRight)).toBeGreaterThan(0);
  expect(parseFloat(styles.paddingBottom)).toBeGreaterThan(0);
  expect(parseFloat(styles.paddingLeft)).toBeGreaterThan(0);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm test`
Expected: `gives <main> padding so page content does not touch the viewport edges` FAILS — `<main>` currently has `padding: 0`, so `parseFloat(styles.paddingTop)` is `0` and `toBeGreaterThan(0)` fails. All other tests pass.

- [ ] **Step 3: Add the padding**

Replace the entire contents of `src/app/app.css` with:

```css
:host {
  display: flex;
  flex-direction: column;
  height: 100dvh;
}

main {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 1.5rem;
}
```

The only change is the added `padding: 1.5rem;` (24px) on `main`. The vertical scrollbar renders outside the padding box, so it stays pinned to the window edge while content gets breathing room.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm test`
Expected: PASS — the new test passes; the three pre-existing `app.spec.ts` tests still pass.

- [ ] **Step 5: Commit**

```bash
git add src/app/app.css src/app/app.spec.ts
git commit -m "style: pad the app-shell main so page content clears the edges"
```

---

## Task 3: Space the country-list-page host and heading

**Files:**

- Modify: `src/app/country/country-list-page/country-list-page.ts`
- Test: `src/app/country/country-list-page/country-list-page.spec.ts`

The routed component rendered by `RouterTestingHarness` is attached to the document (the existing focus test relies on `document.activeElement`), so `getComputedStyle` and `getBoundingClientRect` return real values with no extra wiring.

- [ ] **Step 1: Write the failing tests**

In `country-list-page.spec.ts`, add these two tests inside the `describe('CountryListPage', …)` block (a good spot is after the `// ─── 5.9 Focus management ───` test):

```ts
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
  expect(gap).toBeGreaterThan(0);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test`
Expected: `renders the page host as a block-level element` FAILS — the host computes `display: inline` (custom-element default), not `block`. `leaves a vertical gap between the <h1> and the filter bar` FAILS — the `<h1>` has no bottom margin, so the gap is `0`. All other tests pass.

- [ ] **Step 3: Apply the spacing**

In `src/app/country/country-list-page/country-list-page.ts`:

(a) Add a `host` binding to the `@Component` decorator. The decorator's metadata becomes:

```ts
@Component({
  selector: 'app-country-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  imports: [FilterBar, CountryCard, ErrorPanel],
  template: `
```

(b) Add a `mb-6` bottom-margin class to the `<h1>`. The heading line becomes:

```html
<h1 #heading tabindex="-1" class="mb-6">Countries</h1>
```

Leave the rest of the file (the `template` body, `styles`, and the class) unchanged.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm test`
Expected: PASS — both new tests pass; every pre-existing `country-list-page.spec.ts` test (render states, URL↔filter sync, focus management, all four AXE checks) still passes.

- [ ] **Step 5: Commit**

```bash
git add src/app/country/country-list-page/country-list-page.ts src/app/country/country-list-page/country-list-page.spec.ts
git commit -m "fix: space the country-list-page host and heading"
```

---

## Task 4: Full-suite and runtime verification

**Files:** none (verification only).

- [ ] **Step 1: Run the full test suite**

Run: `pnpm test`
Expected: PASS — the entire suite is green, including all AXE/WCAG-AA checks in `country-card.spec.ts` and `country-list-page.spec.ts`.

- [ ] **Step 2: Runtime visual check**

Run: `pnpm start` (dev server; use `--port 4287` if the default port is busy: `pnpm start -- --port 4287`).

Open the app and confirm:

- The page content no longer touches the viewport edges; there is a visible gap below the `<h1>` heading.
- Country cards show the flag as a full-width band at the top, filled edge-to-edge (`object-cover`), clipped to the card's rounded top corners.
- A country with a broken flag URL still shows the 🏳 placeholder in the flag band with no layout shift.

Stop the dev server when done.

---

## Self-Review

- **Spec coverage:**
  - Work item 1 (card refactor: `mat-card-image`, `object-cover`, `overflow-hidden`, `MatCardImage` import) → Task 1. ✓
  - Work item 2 fix (a) host `display: block` → Task 3. ✓
  - Work item 2 fix (b) page padding → Task 2. ✓
  - Work item 2 fix (c) `<h1>` gutter → Task 3. ✓
  - Testing: card `object-cover` + `mat-mdc-card-image` tests → Task 1; `<main>` padding test → Task 2; host `display` + h1-gap tests → Task 3; AXE re-run via the existing suite → Task 4. ✓
- **Placeholder scan:** No TBD/TODO; every code and test step shows complete content. ✓
- **Type consistency:** `data-testid="flag-container"` and `data-testid="flag-placeholder"` hooks are preserved exactly; `setup()`, `httpMock`, `API_PATTERN`, `harness` are all existing helpers used as the current specs use them. ✓
