## 0. Test infrastructure

- [x] 0.1 Add a Vitest setup file (`src/test-setup.ts`) registering an in-repo `toHaveNoViolations` matcher (`expect.extend`) over `axe-core`, wire it into the `@angular/build:unit-test` builder (`setupFiles`), and add it to `tsconfig.spec.json`; confirm `pnpm test` runs a `toHaveNoViolations()` assertion in a real browser (ADR-0004). `axe-core` promoted from transitive to explicit devDependency; `vitest-axe` removed — its runner uses `node:module` and cannot run in browser mode (ADR-0004)

## 1. App shell & routing

- [x] 1.1 Write a failing test asserting `App` renders a toolbar titled "Country Explorer" and a `<router-outlet>`, with no `mat-sidenav` or menu button
- [x] 1.2 Strip the `mat-sidenav`, toolbar menu button, and `BreakpointObserver`/`isHandset$` logic and unused imports from `App` / `app.html` to make the test pass
- [x] 1.3 Write failing router tests: `''` redirects to `/countries`, `/countries` resolves the list page, `/country/:cca3` resolves the detail page
- [x] 1.4 Define lazy `loadComponent` routes in `app.routes.ts` (list, detail, wildcard → `countries`); add `provideHttpClient()` and `withComponentInputBinding()` (on `provideRouter`) to `app.config.ts`

## 2. Data layer: schema & API service

- [x] 2.1 Write failing tests for the Zod `Country` schema — a complete record parses; a record missing a _required_ field (`name.common`/`name.official`/`cca3`/`flags`/`region`/`population`) fails `safeParse`; a record missing an _optional_ field (`capital`/`subregion`/`borders`/`languages`/`currencies`/`flags.alt`) still parses with that field defaulted
- [x] 2.2 Implement the Zod schema with the required/optional split and defaults; export the inferred `Country` type
- [x] 2.3 Write failing tests for `CountryApiService` (mocked `HttpClient`): requests `/all` with the `fields=` param, drops records failing validation, `console.warn`s the dropped count, propagates HTTP errors
- [x] 2.4 Implement `CountryApiService` (`providedIn: 'root'`) with per-record `safeParse` validation

## 3. CountriesStore

- [x] 3.1 Write failing tests for `loadAll` — sets `loading`, then `loaded` with countries on success; sets `error` on failure; is idempotent (no second request when already `loading`/`loaded`)
- [x] 3.2 Write a failing test that invoking `loadAll` again after a failure clears the error and re-issues the request (no separate `retry` method)
- [x] 3.3 Implement the `signalStore` with `withEntities` (`Country` collection keyed on `cca3` via an `entityConfig` `selectId`), `withState` (filter values only), `withCallState`, `loadAll` (populates the collection via `setAllEntities`), and the case-insensitive `findByCode` `entityMap` lookup
- [x] 3.4 Write failing tests for the `regions` computed (distinct, sorted) and the default `filtered` computed (all countries, sorted A–Z by common name) — include a country with a diacritic in its common name (e.g. "Åland Islands") so the test fails under a default UTF-16 sort and passes only with `localeCompare`
- [x] 3.5 Implement `withComputed` for `regions`, `filtered`, and the `isEmpty`/`hasData` flags

## 4. Filtering

- [x] 4.1 Write failing tests for `filtered` under each dimension — case-insensitive name substring, single region, population range with empty bounds unbounded
- [x] 4.2 Write a failing test for AND-combination across all three dimensions
- [x] 4.3 Implement the `applyFilter` setter and extend the `filtered` computed to AND the three dimensions
- [x] 4.4 Write a failing test for `ErrorPanel` — renders the message with `role="alert"` and emits `retry` on button click
- [x] 4.5 Implement the shared standalone `ErrorPanel` component

## 5. List page

- [x] 5.1 Write a failing test for `FilterBar` — signal form renders name/region/population controls, "All regions" option present, emits filter changes (debounced for name/population)
- [x] 5.2 Implement the `FilterBar` standalone component (signal form, all-string model, `input()` regions, `output()` changes)
- [x] 5.3 Write a failing test for `CountryCard` — renders the flag (`NgOptimizedImage` `fill` mode, lazy, `flags.alt` or `Flag of {common name}` fallback), name, region, capital, population; links to `/country/:cca3`
- [x] 5.4 Write a failing test for the flag-error fallback — a broken flag URL renders a placeholder in the same fixed-size container
- [x] 5.5 Implement the `CountryCard` standalone component (flag container, `flagError` signal, card router link)
- [x] 5.6 Write failing tests for `CountryListPage` — calls `loadAll`, renders one card per filtered country, shows empty state when none match, shows loading and error+retry states, and does **not** show the empty state while `loading` (only in the `loaded` branch)
- [x] 5.7 Write failing tests for URL↔filter sync — filter query-param `input()`s drive the store via an `effect()`; changing a filter updates query params, drops empty values, and replaces the history entry
- [x] 5.8 Implement `CountryListPage` (card grid, states, query-param `input()`s, URL→store `effect()`, form→URL navigation)
- [x] 5.9 Write a failing test asserting focus moves to the list page's `<h1>` ("Countries", `tabindex="-1"`) on route activation, then implement it (`document.activeElement` is the `<h1>` after load)
- [x] 5.10 Add `toHaveNoViolations()` (`axe-core`) assertions to the list page and its child-component tests; fix any violations

## 6. Detail page

- [x] 6.1 Write failing tests for `CountryDetailPage` — `cca3` route param as a signal `input()`; renders the standard attributes (placeholder for absent optional ones); shows "not found" for an unknown code
- [x] 6.2 Write failing tests for bordering countries — border codes resolve to neighbour names as chips; a border code absent from the dataset is omitted (no broken chip); a chip navigates to that neighbour and the page re-renders despite the reused component instance; navigating from a country whose flag errored to one with a valid flag resets the `flagError` `linkedSignal` so the placeholder is not carried over; "no bordering countries" shown when none
- [x] 6.3 Write a failing test for deep-link behaviour — direct navigation with an empty store triggers `loadAll`, shows loading (and does **not** flash "not found" while `loading`), then renders; error state shows error+retry
- [x] 6.4 Implement `CountryDetailPage` (attributes, flag with error fallback, border chips, deep-link load, loading/error/not-found states)
- [x] 6.5 Write failing tests asserting focus moves to the detail page's `<h1>` (the country's common name, `tabindex="-1"`) on initial load _and_ re-moves to it on a border-to-border hop despite the reused component instance (`effect()` keyed on `cca3`), then implement it
- [x] 6.6 Add `toHaveNoViolations()` (`axe-core`) assertions to the detail page tests; fix any violations

## 7. Routing consolidation

- [x] 7.1 Update `app.routes.spec.ts` so the detail page resolves at the nested `/countries/:cca3` (and `/countries` still resolves the list page, `''` still redirects) — failing against the current flat `country/:cca3` route
- [x] 7.2 Create `src/app/country/country.routes.ts` exporting `countryRoutes: Routes` — two child routes, each a lazy `loadComponent`: `'' → CountryListPage`, `':cca3' → CountryDetailPage`
- [x] 7.3 Replace the flat list/detail routes in `app.routes.ts` with a single lazy `{ path: 'countries', loadChildren: () => import('./country/country.routes').then((m) => m.countryRoutes) }`; keep the `''` and wildcard redirects
- [x] 7.4 Update the `routerLink`s in `CountryCard` and the `CountryDetailPage` border chips from `['/country', cca3]` to `['/countries', cca3]`
- [x] 7.5 Update the detail-URL assertions in `country-card.spec.ts` (href `/countries/FRA`) and `country-detail-page.spec.ts` (harness `create`/`navigateByUrl` and the neighbour-chip href)

## 8. Verification

- [x] 8.1 Run the full Vitest suite (`pnpm test`) and confirm all tests pass
- [x] 8.2 Run `pnpm build` and confirm a clean production build
- [x] 8.3 Manually verify the browse → filter → detail → border-navigation flow against the live API
