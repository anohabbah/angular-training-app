## Why

The filter bar sits as a bare, undecorated form on the country list page, so it
reads as loose page chrome rather than a distinct, scannable control surface.
Its four `mat-form-field` controls also use Material's default `fill` appearance
inconsistently with the outlined look the app is moving toward, and they keep
their natural widths instead of filling the available space.

## What Changes

- The filter bar is presented within a distinct, outlined card surface so it
  reads as one cohesive control region, visually separated from the results
  grid below it.
- The filter controls fill the width of the row they occupy: controls sharing a
  row split it equally, and a control that wraps onto its own row spans that
  row. The row still wraps responsively as viewport width changes.
- Material form fields adopt the `outline` appearance as an application-wide
  default rather than each field opting in.

## Capabilities

### New Capabilities

<!-- None: no new user-facing capability is introduced. -->

### Modified Capabilities

- `country-filter`: adds a presentation requirement covering how the filter bar
  and its controls are laid out (card surface, equal-width responsive row). The
  existing filter behaviour requirements are unchanged.

## Impact

- `src/app/app.config.ts` — adds an application-level provider supplying the
  default Material form-field appearance.
- `src/app/country/filter-bar/filter-bar.ts` — wraps the form in a card and
  adjusts the control layout; `country-list-page` usage is unchanged.
- `src/app/country/filter-bar/filter-bar.spec.ts` — extends coverage for the new
  presentation, including the existing AXE / WCAG AA accessibility check.
- No dependency changes (Angular Material card and form-field are already used).
- No CONTEXT.md or ADR change: the card surface and layout are implementation
  detail, and the default appearance is a single self-documenting provider line.

## Angular practices applied

- Standalone component, `ChangeDetectionStrategy.OnPush`, signal inputs/outputs
  and Signal Forms — all unchanged from the current `FilterBar`.
- Material component preferred over raw HTML per ADR 0008; Tailwind utility
  classes for layout, no custom CSS.
- TDD (red-green-refactor) for the implementation; UI change includes an
  AXE / WCAG AA accessibility verification.
