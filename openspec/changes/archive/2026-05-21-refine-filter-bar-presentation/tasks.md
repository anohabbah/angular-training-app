## 1. Application-wide form-field appearance default

- [x] 1.1 RED: add a failing test (e.g. `app.config.spec.ts`) that `appConfig` provides `MAT_FORM_FIELD_DEFAULT_OPTIONS` with `{ appearance: 'outline' }` — a genuine red→green for the config deliverable (a test that supplies the token itself would pass regardless).
- [x] 1.2 GREEN: add `{ provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: { appearance: 'outline' } }` to the providers in `src/app/app.config.ts` (angular-developer skill loaded).
- [x] 1.3 Run `pnpm test` and confirm 1.1 now passes.

## 2. Filter bar card surface

- [x] 2.1 RED: add a failing test that `FilterBar` renders its `<form>` inside a single outlined `mat-card` (per the `country-filter` "Filter bar is contained in a card" scenario).
- [x] 2.2 GREEN: in `filter-bar.ts`, import `MatCard` and `MatCardContent` from `@angular/material/card`, add them to `imports`, and wrap the existing `<form>` in `<mat-card appearance="outlined" class="mb-6"><mat-card-content>` (angular-developer skill loaded; no card header/title).
- [x] 2.3 Run `pnpm test` and confirm 2.1 now passes; `CountryListPage` markup is unchanged.

## 3. Equal-width, row-filling controls (container-query grid)

- [x] 3.1 RED: add failing layout tests (browser mode, per ADR 0004) that pin the `mat-card` container width: (a) a wide card lays the four controls out as one row of equal-width columns; (b) a narrow card stacks the controls one per row, each spanning the full row (per the `country-filter` equal-share / wrap-alone scenarios).
- [x] 3.2 GREEN: in `filter-bar.ts`, add Tailwind `@container` to the `<mat-card>`, change the form container to `grid grid-cols-1 @md:grid-cols-2 @4xl:grid-cols-4 gap-4`, and remove the old `flex`/`flex-wrap`/`flex-1`/`min-w-48!` classes; ensure each `mat-form-field` fills its grid track (confirm exact container variants empirically; no custom CSS, no `!important`).
- [x] 3.3 Run `pnpm test` and confirm 3.1 now passes.

## 4. Accessibility and regression verification

- [x] 4.1 Extend the existing AXE / WCAG AA check in `filter-bar.spec.ts` to cover the carded layout: assert no AXE violations and that every control is keyboard-reachable with visible focus (per the `country-filter` accessibility scenario).
- [x] 4.2 Run the full `pnpm test` suite and confirm the existing filter-behaviour and URL-sync tests still pass.
- [x] 4.3 Run `ng build` and confirm there are no build errors.

## 5. Refactor

- [x] 5.1 Review the touched files for duplication and clarity; keep `FilterBar` focused and the template simple. Re-run `pnpm test` after any refactor step.
