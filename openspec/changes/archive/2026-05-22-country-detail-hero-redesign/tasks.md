## 1. Rewrite the e2e suite to the description-list shape (RED)

- [x] 1.1 In `e2e/country-detail.spec.ts`, replace the `<p>`-row `row(page, label)` helper with a `detail(page, label)` helper that locates the `<dd>` paired with a `<dt>` of the given exact term.
- [x] 1.2 Rewrite the ~13 attribute assertions across the suite from `row('X:')` to `detail('X')` (drop the trailing colon); move the "Official Name" assertion to the hero subtitle; update the module-header comment to describe the hero/`<dl>` layout.
- [x] 1.3 Run `pnpm e2e` and confirm the rewritten assertions fail against the still-flat page — this is the red state. (9 failed, 9 passed.)

## 2. Fold the hero layout into the component (GREEN)

- [x] 2.1 Rewrite `src/app/country/country-detail-page/country-detail-page.ts` loaded state as the hero layout: `<article>` root, a `<header>` hero banner with the inlined `NgOptimizedImage` flag (`object-fit: cover`) and gradient scrim holding the `<h1>` and official-name subtitle, a `mat-card` with a `<dl>` of the six attributes, and the `<section aria-label="Bordering countries">` chip list. Preserve the `data-testid="flag-container"` / `data-testid="flag-placeholder"` hooks, the `#heading` ref, and focus management.
- [x] 2.2 Run `pnpm e2e` and confirm the suite (incl. `app-shell.spec.ts`) is green. (52 passed.)

## 3. Add the hero geometry unit test

- [x] 3.1 Add `src/app/country/country-detail-page/country-detail-page.spec.ts` with two layout-geometry assertions: the `<h1>` rect sits within the hero banner rect (overlay), and the `<h1>` sits in the lower half of the banner (scrim placement).
- [x] 3.2 Run `pnpm test --include src/app/country/country-detail-page/country-detail-page.spec.ts --coverage=false` and confirm it passes. (2 passed.)

## 4. Remove the prototype scaffolding

- [x] 4.1 Delete the `src/app/country/country-detail-page/prototype/` folder and confirm no prototype imports, the `variant` input, the `@switch`, or `<proto-switcher>` remain in `country-detail-page.ts`.
- [x] 4.2 Run `pnpm build` and `pnpm e2e` to confirm nothing referenced the removed files.

## 5. Verify

- [x] 5.1 Run `pnpm build`, full `pnpm test`, and full `pnpm e2e` (incl. the three AXE audits) — all green. (build clean; 38 unit tests; 52 e2e.)
- [x] 5.2 Manually verify on `ng serve`: hero banner renders, name overlaid, six-row `<dl>` card, border chip navigates and re-focuses the new `<h1>`, broken-flag placeholder fills the banner, no floating switcher.
