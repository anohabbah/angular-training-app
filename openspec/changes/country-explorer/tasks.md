## 1. App shell & routing

- [ ] 1.1 Write a failing test asserting `App` renders a toolbar titled "Country Explorer" and a `<router-outlet>`, with no `mat-sidenav` or menu button
- [ ] 1.2 Strip the `mat-sidenav`, toolbar menu button, and `BreakpointObserver`/`isHandset$` logic and unused imports from `App` / `app.html` to make the test pass
- [ ] 1.3 Write failing router tests: `''` redirects to `/countries`, `/countries` resolves the list page, `/country/:cca3` resolves the detail page
- [ ] 1.4 Define lazy `loadComponent` routes in `app.routes.ts` (list, detail, wildcard → `countries`) and add `provideHttpClient()` to `app.config.ts`

## 2. Data layer: schema & API service

- [ ] 2.1 Write failing tests for the Zod `Country` schema — a complete record parses, a record missing a required field fails `safeParse`
- [ ] 2.2 Implement the Zod schema for the standard attribute set and export the inferred `Country` type
- [ ] 2.3 Write failing tests for `CountryApiService` (mocked `HttpClient`): requests `/all` with the `fields=` param, drops records failing validation, `console.warn`s the dropped count, propagates HTTP errors
- [ ] 2.4 Implement `CountryApiService` (`providedIn: 'root'`) with per-record `safeParse` validation

## 3. CountriesStore

- [ ] 3.1 Write failing tests for `loadAll` — sets `loading`, then `loaded` with countries on success; sets `error` on failure; is idempotent (no second request when already loaded/loading)
- [ ] 3.2 Write failing tests for `retry` — clears `error` and forces a reload after a failure
- [ ] 3.3 Implement the `signalStore` state, `loadAll`, `retry`, and `findByCode` selector
- [ ] 3.4 Write failing tests for the `regions` computed (distinct, sorted) and the default `filtered` computed (all countries, sorted A–Z by common name)
- [ ] 3.5 Implement `withComputed` for `regions`, `filtered`, and the `isEmpty`/`hasData` flags

## 4. Filtering

- [ ] 4.1 Write failing tests for `filtered` under each dimension — case-insensitive name substring, single region, population range with empty bounds unbounded
- [ ] 4.2 Write a failing test for AND-combination across all three dimensions
- [ ] 4.3 Implement the filter setter methods and extend the `filtered` computed to AND the three dimensions
- [ ] 4.4 Write a failing test for `ErrorPanel` — renders the message with `role="alert"` and emits `retry` on button click
- [ ] 4.5 Implement the shared standalone `ErrorPanel` component

## 5. List page

- [ ] 5.1 Write a failing test for `FilterBar` — reactive form renders name/region/population controls, "All regions" option present, emits filter changes
- [ ] 5.2 Implement the `FilterBar` standalone component (reactive form, `input()` regions, `output()` changes)
- [ ] 5.3 Write a failing test for `CountryCard` — renders flag (`NgOptimizedImage`, lazy, alt text), name, region, capital, population; links to `/country/:cca3`
- [ ] 5.4 Implement the `CountryCard` standalone component
- [ ] 5.5 Write failing tests for `CountryListPage` — calls `loadAll`, renders one card per filtered country, shows empty state when none match, shows loading and error+retry states
- [ ] 5.6 Write failing tests for URL↔filter sync — query params seed the store's filter state; changing a filter updates query params and drops empty values
- [ ] 5.7 Implement `CountryListPage` (card grid, states, URL↔filter sync)
- [ ] 5.8 Run an AXE/WCAG AA accessibility check on the list page and fix any violations

## 6. Detail page

- [ ] 6.1 Write failing tests for `CountryDetailPage` — renders the standard attributes for the routed `cca3`; shows "not found" for an unknown code
- [ ] 6.2 Write failing tests for bordering countries — border codes resolve to neighbour names as chips; a chip navigates to that neighbour; "no bordering countries" shown when none
- [ ] 6.3 Write a failing test for deep-link behaviour — direct navigation with an empty store triggers `loadAll`, shows loading, then renders; error state shows error+retry
- [ ] 6.4 Implement `CountryDetailPage` (attributes, border chips, deep-link load, loading/error/not-found states)
- [ ] 6.5 Run an AXE/WCAG AA accessibility check on the detail page and fix any violations

## 7. Verification

- [ ] 7.1 Run the full Vitest suite (`pnpm test`) and confirm all tests pass
- [ ] 7.2 Run `pnpm build` and confirm a clean production build
- [ ] 7.3 Manually verify the browse → filter → detail → border-navigation flow against the live API
