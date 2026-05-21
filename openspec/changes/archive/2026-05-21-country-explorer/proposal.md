## Why

The app is currently an empty shell with a "Country Explorer" toolbar and no routes. Country Explorer needs its core experience: browsing every country, narrowing the list by name, region, and population, and inspecting a single country in depth — all sourced live from the public restcountries.com API.

## What Changes

- Add a data layer that fetches the full country dataset once from restcountries.com v3.1 (`/all` with an explicit `fields=` param), validates each record with Zod (`safeParse`, dropping only genuinely malformed records — fields legitimately absent for real countries are optional with defaults), and holds it in a root-provided `CountriesStore` (`@ngrx/signals` with `withEntities` keyed on `cca3` + `@angular-architects/ngrx-toolkit`'s `withCallState`) as the single source of truth, loaded on demand.
- Add a `/countries` list page: an inline filter bar above a responsive card grid; each card shows flag, name, region, capital, population and links to the detail page; all ~250 filtered cards rendered with lazy-loaded flag images.
- Add a client-side filter (name search, single-select region, population range) combined with AND, derived via `computed()` signals and synced to URL query params.
- Add a `/countries/:cca3` detail page showing the standard attribute set, with bordering countries as clickable chips that resolve `cca3` codes to names and navigate onward; supports direct deep-linking with on-demand data load.
- Add accessible loading and error states — an error panel with a Retry button (`role="alert"`) on both pages.
- **BREAKING** Remove the scaffolded `mat-sidenav`, toolbar menu button, and `BreakpointObserver`/`isHandset$` logic from `App`; add lazy-loaded feature routes (`''` → `/countries`).

Out of scope: user-facing sort controls (fixed alphabetical order), subregion filter, pagination/virtual scroll. `ag-grid-angular` stays installed but intentionally unused (ADR-0003).

## Capabilities

### New Capabilities

- `country-data`: Fetching, Zod-validating, and storing the country dataset in the `CountriesStore` as a single, on-demand-loaded source of truth.
- `country-list`: The `/countries` list page — responsive card grid, card content, navigation to detail, and empty state.
- `country-filter`: Client-side filtering by name, region, and population (AND-combined), with filter state synced to URL query params.
- `country-detail`: The `/countries/:cca3` detail page — standard attribute display, bordering-country navigation chips, and deep-link support.
- `app-shell`: Application shell cleanup, lazy-loaded routing for the list and detail pages (a `country.routes.ts` child-route file nested under `countries`), and route-change focus management.

### Modified Capabilities

<!-- None — no existing specs. -->

## Impact

- **Code**: `src/app/app.ts`, `app.html`, `app.routes.ts`, `app.config.ts` (`provideHttpClient()`, `withComponentInputBinding()`); new feature folders for data, list, filter, and detail.
- **Dependencies**: Uses already-installed `@ngrx/signals`, `@angular-architects/ngrx-toolkit`, `zod`, `@angular/material`, `rxjs`, Tailwind. The accessibility tooling is already installed — the `@vitest/browser-playwright` browser-mode provider is a devDependency and `angular.json` runs the `@angular/build:unit-test` builder with `browsers: ['chromium']` (ADR-0004). AXE is run via `axe-core` directly with a small in-repo `toHaveNoViolations` matcher (the `vitest-axe` wrapper cannot run in browser mode — ADR-0004); `axe-core` is promoted from a transitive to an explicit devDependency, so no new package enters the lockfile. `ag-grid-angular` left dormant.
- **External**: Depends on the restcountries.com v3.1 public API (no key required).
- **Angular best practices applied**: standalone components, signals/`computed()`, `input()`/`output()`, `inject()`, `ChangeDetectionStrategy.OnPush`, native control flow, `class`/`style` bindings, signal forms for the filter bar, lazy-loaded routes, `providedIn: 'root'` store/service, `NgOptimizedImage` for flags, no `any`.
- **Accessibility**: must pass AXE checks and meet WCAG AA — focus management on navigation, color contrast, ARIA for the filter bar, loading (`aria-live`) and error (`role="alert"`) states, and accessible flag `alt` text (with a `Flag of {common name}` fallback). Verified by automated `axe-core` `toHaveNoViolations()` assertions running in Vitest browser mode.
