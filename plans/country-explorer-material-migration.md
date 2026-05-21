# Refactor plan: country-explorer → Angular Material (ADR 0008 alignment)

> Working note. This is a **behavior-preserving refactor** — not an OpenSpec change
> (OpenSpec's `spec-driven` schema requires at least one spec delta; this refactor
> has none). No baseline spec requirement changes. Executed directly on the
> `country-explorer` branch with TDD-refactor discipline; the 122 existing tests
> are the regression net.

## Why

`src/app/country/` was built under ADR 0007 (native HTML / `@angular/aria` first,
Angular Material excluded). ADR 0008 (2026-05-21) made Material the default for UI
components — preference order **Material component → native HTML element →
`@angular/aria` primitive**. The app-shell already uses Material; this feature
lags. `@angular/material@22.0.0-rc.1` / `@angular/cdk@22.0.0-rc.1` are installed
and themed via `src/material-theme.scss`.

## Scope

In scope — the native→Material migration only. Already-compliant structural
conventions (signals, `OnPush`, `inject()`, native control flow, lazy routes,
`NgOptimizedImage`, Signal Forms, no `any`) are unchanged.

## Decisions

1. **`filter-bar`** — stays a Signal Form with its all-string model (intentional,
   recorded decision; not converted to Reactive Forms).
   - `name`, `minPop`, `maxPop`: native `<input>` → `<input matInput>` in
     `mat-form-field`; `[formField]` stays on the native input (low risk —
     `matInput` doesn't own value binding). `minPop`/`maxPop` keep `type="text"`
     `inputmode="numeric"` (model fields are strings); no `min`/`max`/`value`
     attributes (forbidden with `[formField]`).
   - `region`: native `<select>` → `mat-select` + `mat-option`. The Signal Forms
     reference documents `[formField]` only on native controls, so attempt
     `[formField]` on `mat-select` and verify with a test; **if it doesn't bind,
     lift `region` to a plain `signal<string>('')`** driven by `[value]` /
     `(selectionChange)`, outside the form, folded into the existing emit logic
     (region already bypasses the debounce). Code comment explains the split; no
     ADR. The lifted-signal path is the likely outcome.
2. **`error-panel`** — Retry `<button>` → `matButton`. `<div role="alert">` stays
   native (Material has no banner/alert equivalent).
3. **`country-detail-page`** — bordering-country `<a>` pills → `mat-chip-set` of
   chips; each chip a link carrying `routerLink` to the neighbour's detail page.
4. **`country-card`** — raw `<div>` card → `mat-card`; click-to-navigate stays an
   `<a routerLink>` wrapper around the card.
5. **Styling** — the 9 inline `style=` attributes in `country-card` /
   `country-detail-page` → Tailwind utilities. App-owned surface colors (flag
   placeholder, currently hardcoded `#e5e7eb`) → Material system tokens, e.g.
   `bg-[var(--mat-sys-surface-variant)]`. Material components styled by the theme,
   not Tailwind-restyled internally.
6. **`app.config.ts`** — no change. `@angular/animations` is not installed;
   Angular Material 22 components function correctly without an animations
   provider (they skip enter/leave animations only — `mat-select` opens
   instantly, ripples are CSS/JS based). Adding the dependency for cosmetic
   animations is out of scope for an ADR-0008 compliance refactor. The app-shell
   already runs Material with no animations provider.

## Testing

Refactor phase of red-green-refactor — keep all 122 tests green. Update only a
test's **selector** where Material genuinely changes the DOM (notably `mat-select`
rendering `mat-option`s in a CDK overlay); never weaken a behavior assertion.
Prefer Material component harnesses (`MatSelectHarness`, `MatInputHarness`,
`MatButtonHarness`, `MatChipHarness`, `MatCardHarness` via
`TestbedHarnessEnvironment`) over raw DOM queries. Re-run AXE / WCAG AA per
migrated component. vitest browser mode (ADR 0004) supports CDK overlays.

## Execution order

1. `error-panel` — Retry button → `matButton`.
2. `country-card` — `<div>` card → `mat-card`.
3. `country-detail-page` — border pills → `mat-chip-set`.
4. `filter-bar` — text inputs → `matInput`; then `region` → `mat-select`
   (verify `[formField]`↔`mat-select`, apply fallback if needed).
5. Inline-style → Tailwind sweep across `country-card` / `country-detail-page`.
6. Full `pnpm test` + AXE pass + `ng build`.

Each component fully green before the next. Rollback is per-component (isolated
template/`imports` changes) or a branch revert — no data/schema migration.
