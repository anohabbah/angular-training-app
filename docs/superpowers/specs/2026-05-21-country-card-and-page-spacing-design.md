# Design — country-card `mat-card-image` refactor + country-list-page spacing

**Date:** 2026-05-21
**Branch:** `country-explorer`
**Status:** Approved — ready for implementation planning

## Summary

Two follow-up UI changes on the country explorer:

1. **Card refactor** — display the flag in `country-card` via Angular Material's
   `mat-card-image` directive instead of the current hand-rolled flag container.
2. **Page spacing** — `country-list-page` content currently runs edge-to-edge and its
   three blocks are cramped; add page padding and a gutter below the heading.

Neither is run through the OpenSpec workflow (decided with the user); this design doc
plus a superpowers implementation plan covers it.

## Work item 1 — Card refactor to `mat-card-image`

### Background

`country-card` currently renders the flag in a custom container:
`<div data-testid="flag-container" class="relative h-40 w-full overflow-hidden">`
holding an `NgOptimizedImage` `fill` image with `object-contain`, plus an error-fallback
placeholder.

Angular Material 22's `MatCardImage` directive has selector `[mat-card-image], [matCardImage]`
— it matches **any** element, not only `<img>`. It applies the `mdc-card__media` styling
(`position: relative`, `box-sizing: border-box`, corner-radius inheritance) and projects the
element into the card's media slot. It does **not** force `width: 100%`.

### Decisions

- **Flag fit:** `object-cover` — the flag fills the fixed-height band edge-to-edge with no
  letterbox bars. Non-3:2 flags are cropped slightly. (User chose this over `object-contain`
  and natural-aspect.)
- **Directive placement:** `mat-card-image` goes on the **wrapper `<div>`**, not the `<img>`.
  Rationale: NgOptimizedImage `fill` mode makes the `<img>` `position: absolute`, which needs
  a sized, positioned parent — `mat-card-image` on the wrapper supplies `position: relative`,
  and the error-fallback placeholder (a `<div>`) shares the same band. Placing the directive
  on the `<img>` directly is not viable: it either breaks `fill` layout or forces explicit
  `width`/`height` that fights `object-cover` (dev-mode aspect-ratio warnings), and the
  placeholder cannot carry the same directive.

### Target template (`country-card.ts`)

```html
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
```

### Changes

- Add `MatCardImage` to the component `imports`.
- Flag wrapper `<div>`: add `mat-card-image`; remove `relative` and `w-full` (redundant — the
  directive supplies `position: relative`; a block `<div>` is already full card width).
- Flag `<img>`: `object-contain` → `object-cover`.
- `<mat-card>`: add `overflow-hidden`. The media element is not the card's literal first child
  (an empty title slot precedes it), so Material's `:first-child` corner-radius inheritance
  does not fire; clipping the card keeps the full-bleed flag band inside the rounded top
  corners.
- Component class body (inputs, signals, computed values) — unchanged.
- The fixed band height stays `h-40` (160px). NgOptimizedImage stays in `fill` mode.

## Work item 2 — country-list-page spacing

### Root causes (pre-existing, unrelated to the filter-bar change)

1. `<app-country-list-page>` host computes `display: inline` (custom-element default).
2. No horizontal page padding — heading, filter card, and country grid run edge-to-edge.
3. `<h1>Countries</h1>` has no bottom margin — 0px gap to the filter card, and its on-load
   focus outline collides with the card.

### Changes

`src/app/app.css` — padding on the scroll container:

```css
main {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 1.5rem;
}
```

24px on all four sides. The vertical scrollbar renders at the outer edge of the scroll
container, outside its padding box, so it stays pinned to the window edge while the content
gets breathing room. Padding lives on the app shell `<main>` so the gutter is shared
consistently with the country-detail route.

`country-list-page.ts`:

- Host: add `host: { class: 'block' }` — fixes the `display: inline` default.
- `<h1>`: add `class="mb-6"` — 24px gutter below the heading, matching the filter card's
  existing `mb-6` and clearing the focus outline off the card.

No change to the country grid (`grid-template-columns: repeat(auto-fill, minmax(260px, 1fr))`)
— the card keeps its size.

## Testing

TDD red-green-refactor — one failing test before each behavioural change.

**`country-card.spec.ts`** — add:

- Flag `<img>` carries the `object-cover` class.
- Flag container carries the `mat-mdc-card-image` class (directive applied).

Existing tests stay green (structure preserved): fill mode + lazy loading, svg source, alt
text and its fallbacks, name/region/capital/population rendering, router link, error-fallback
placeholder, no-layout-shift on flag error, AXE.

**`app.spec.ts`** — add:

- `<main>` has non-zero padding.

**`country-list-page.spec.ts`** — add:

- Gap between `<h1>` and `<app-filter-bar>` is non-zero.
- The component host computes `display: block`.

Layout assertions read real computed geometry — the browser-mode test build renders real
Tailwind/CSS.

**Accessibility:** existing `country-card` AXE test stays; re-run AXE on the list page. The
spacing change improves the pre-existing h1 focus-outline collision. Must pass WCAG AA.

**Verification:** `pnpm test` green, then `pnpm start` to visually confirm the spaced page
and the cover-cropped flags.

## Files touched

- `src/app/country/country-card/country-card.ts`
- `src/app/country/country-card/country-card.spec.ts`
- `src/app/app.css`
- `src/app/app.spec.ts`
- `src/app/country/country-list-page/country-list-page.ts`
- `src/app/country/country-list-page/country-list-page.spec.ts`
- `.gitignore` — `.superpowers/` added (already done)

## Out of scope

- Circular `mat-card-avatar` flag (rejected — circular crop is lossy for flags).
- A centered max-width content container (not requested; minimal-implementation).
- Country-detail page styling.
