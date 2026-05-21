## Context

`FilterBar` (`src/app/country/filter-bar/filter-bar.ts`) is a standalone,
`OnPush`, Signal-Forms component. Its template is a bare
`<form class="flex flex-wrap gap-4">` holding four `mat-form-field` controls
(name, region, min/max population). It is consumed by `CountryListPage` as
`<app-filter-bar>` directly above the results grid. `app.config.ts` provides no
Material configuration, so every `mat-form-field` renders with Material's
default `fill` appearance.

This change is presentation-only: the filter behaviour, the Signal-Forms model,
the debounce, and the URL sync (see `country-filter` spec) are untouched.

## Goals / Non-Goals

**Goals:**

- Present the filter bar as one distinct, outlined card surface.
- Make filter controls fill their wrapping row equally.
- Set `outline` as the application-wide default `mat-form-field` appearance.

**Non-Goals:**

- No change to filter logic, the all-string Signal-Forms model, debounce, or
  URL synchronisation.
- No card header/title — the four field labels are self-describing.
- No change to `CountryListPage` markup beyond what spacing requires; its
  `<app-filter-bar>` usage stays identical.
- No `subscriptSizing` override — it stays at Material's `fixed` default.

## Decisions

### 1. App-level default form-field appearance via provider

Add to `app.config.ts` providers:
`{ provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: { appearance: 'outline' } }`.

- **Why app-level:** the appearance is an app-wide visual convention, not a
  filter-bar concern. A single self-documenting provider keeps every current and
  future `mat-form-field` consistent without per-field `appearance="outline"`.
- **Alternatives considered:** (a) `appearance="outline"` on each of the four
  fields — repetitive and silently divergeable; (b) a component-level provider
  in `FilterBar` — scopes the default too narrowly for an app-wide convention.
- `appearance` only is set; `subscriptSizing` is intentionally left at `fixed`.

### 2. Card lives inside `FilterBar`, not the page

Wrap the `<form>` in `<mat-card appearance="outlined"><mat-card-content>` within
`filter-bar.ts`. Add `MatCard` and `MatCardContent` (from
`@angular/material/card`) to the component `imports`.

- **Why inside the component:** `FilterBar` owns its own presentation chrome, so
  `CountryListPage` needs no markup change and the card travels with the
  component wherever it is reused.
- **Material component over raw markup** per ADR 0008: `mat-card` is the card
  surface; `appearance="outlined"` gives the border-only (non-elevated) look.
- **Alternative considered:** wrapping `<app-filter-bar>` in a card inside
  `CountryListPage` — rejected; it splits the component's presentation across
  two files.

### 3. Equal-width, row-filling controls via a container-query grid

Make the `<mat-card>` a query container (Tailwind `@container`) and lay the form
out as a CSS grid whose column count responds to the _card's own_ width:
`grid grid-cols-1 @md:grid-cols-2 @4xl:grid-cols-4 gap-4`. Each `mat-form-field`
is a grid item that fills its track.

- **Why a grid, not flexbox.** Grid columns are equal by construction, so no
  per-field width class is needed, and a control alone on a row (the
  single-column regime) spans the full row. This avoids the two workarounds the
  flex approach required: `flex: 1 1 0%` shrinks fields toward zero (forcing an
  explicit `min-width`), and that `min-width` then loses the cascade to
  Material's `.mat-mdc-form-field { min-width: 0 }` (forcing `!important`). The
  grid needs neither — no `min-width`, no `!important`.
- **Why container queries, not viewport breakpoints.** `FilterBar` owns its own
  presentation chrome (Decision 2) and is meant to travel with the component.
  Viewport `sm:`/`lg:` prefixes key the layout off the global browser width;
  container `@md:`/`@4xl:` prefixes key it off the card's own width, so the
  layout stays correct wherever the card is placed. It is also unit-testable by
  pinning the container element's width — no viewport manipulation needed.
- **Column breakpoints.** One column when the card is narrow, two at mid widths
  (`@md`), four when the card is wide enough (`@4xl`) — chosen so each field
  stays comfortably readable. The implementer confirms the exact container
  variants empirically.
- **Why Tailwind utilities:** layout styling per project convention; no custom
  CSS, no `!important`.
- **Alternative considered:** content-driven `flex flex-wrap` + `flex-1` —
  rejected after implementation revealed it needs an explicit `min-width` plus
  `!important` to overcome Material's `min-width: 0`. A `grid auto-fill` was
  also rejected: its fixed column tracks mean a lone control would not span its
  row.

### 4. Spacing below the card

Add `mb-6` to the `<mat-card>` (1.5rem, matching the results grid `gap`) so the
card does not butt against the grid in `CountryListPage`.

## Risks / Trade-offs

- [Nested outlined borders — the outlined card border around outlined form
  fields] → Accepted; this is a conventional Material pattern. The AXE / WCAG AA
  scenario in the `country-filter` spec verifies contrast and focus visibility.
- [The app-wide `outline` default affects any future `mat-form-field`, not just
  the filter bar] → Intended: it is an app-wide convention. Today the filter bar
  holds the only `mat-form-field`s, so the visible blast radius is zero.
- [`mat-card-content` padding plus the form fields' `fixed` subscript space
  could read as slightly tall] → Accepted; left as-is to avoid layout shift if
  validation messaging is ever added.

## Migration Plan

Not applicable — a presentation refinement with no data, API, or routing
change. Rollback is reverting the two source files and the provider line.
