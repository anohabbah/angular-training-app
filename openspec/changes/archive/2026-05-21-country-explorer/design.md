## Context

The app is a freshly scaffolded Angular 22 project (`@ngrx/signals`, `@angular-architects/ngrx-toolkit`, `zod`, Material, Tailwind, Vitest already installed) with an empty `app.routes.ts` and a Material sidenav shell that holds no content. This change builds the Country Explorer experience on top.

Design decisions are recorded in:

- `CONTEXT.md` — domain glossary (`Country`, `Region`, `Bordering country`, `Filter`, `Filtered list`).
- `docs/adr/0001` — client-side filtering over a single full fetch.
- `docs/adr/0002` — URL as the source of truth; the store's filter values are a one-way projection of the URL.
- `docs/adr/0003` — card grid; `ag-grid` intentionally unused.
- `docs/adr/0004` — unit tests run in Vitest browser mode so `vitest-axe` can verify WCAG AA color contrast.
- `docs/adr/0005` — countries stored as a `cca3`-keyed entity collection; `withEntityResources` intentionally unused.
- `docs/adr/0006` — `area` dropped from the standard attribute set because the `/all` endpoint caps `fields=` at 10.

Constraints: all code follows the Angular best practices in `.claude/CLAUDE.md` and `openspec/config.yaml`; implementation follows TDD (Vitest); UI work includes an automated AXE/WCAG AA assertion.

## Goals / Non-Goals

**Goals:**

- A working browse → filter → inspect flow over live restcountries.com data.
- A single, on-demand-loaded source of truth for country data shared by both pages.
- Filter and detail state fully described by the URL (bookmarkable, refresh-safe).
- Accessible loading, error, empty, and not-found states.

**Non-Goals:**

- User-facing sort controls (order is fixed alphabetical).
- Subregion filtering, pagination, or virtual scrolling.
- Using `ag-grid-angular` (kept installed but dormant — ADR-0003).
- Server-side filtering (ADR-0001).

## Decisions

### Data layer: a typed API service + Zod schema

A `providedIn: 'root'` `CountryApiService` wraps `HttpClient`. It requests `GET https://restcountries.com/v3.1/all?fields=name,cca3,flags,region,subregion,capital,population,languages,currencies,borders` — exactly 10 fields, the maximum the `/all` endpoint accepts (an 11th field returns HTTP 400; this is why `area` is not in the standard attribute set — ADR-0006). The raw response is validated with a Zod array element schema using per-record `safeParse`: failing records are dropped and the dropped count is `console.warn`-ed (spec `country-data`). The schema's inferred type is the canonical `Country` model — no hand-written interface duplicating it.

**Required vs optional fields.** "Dropped" must mean _genuinely malformed_ — never a real country that legitimately omits a field. restcountries v3.1 omits fields for real territories: Antarctica has no `capital`/`subregion`, island nations omit `borders`, and `flags.alt` is empty for a large fraction of records. The schema therefore requires only `name.common`, `name.official`, `cca3`, `flags` (`svg` or `png`), `region`, `population`; `capital` (→ `[]`), `subregion` (→ `''`), `borders` (→ `[]`), `languages` (→ `{}`), `currencies` (→ `{}`), and `flags.alt` (→ `''`) are optional with defaults. `findByCode(cca3)` uppercases its argument so a hand-typed lowercase deep link still resolves.

_Alternative considered:_ a hand-written `Country` interface + a single `schema.array().parse()`. Rejected — one bad upstream record would blank the whole app, and a duplicated interface drifts from the schema. _Alternative considered:_ marking the whole standard set required — rejected, it would silently drop Antarctica and every island nation and make the `console.warn` count non-zero on a healthy response.

### State: one root `CountriesStore` via `signalStore()`

A single `signalStore({ providedIn: 'root' })`:

- **Country collection** (`withEntities` from `@ngrx/signals/entities`): the loaded countries are held as a normalized entity collection keyed on `cca3` via an `entityConfig` with `selectId: (c) => c.cca3` (the `Country` model has no `id` field). It exposes `entities()`, `entityMap()`, and `ids()`. `cca3` is the domain's natural identity (CONTEXT.md), so the keyed collection mirrors the model and gives the detail page O(1) `cca3` lookups for the country itself and for each bordering-country code.
- **Filter state** (`withState`): the filter values only — `name: string`, `region: string`, `minPop: number | null`, `maxPop: number | null`.
- **Request state** (`withCallState()` from `@angular-architects/ngrx-toolkit`): provides the `callState` (`init | loading | loaded | error`) and the derived `loading` / `loaded` / `error` computed signals. This is used instead of a hand-rolled `status` union — it is the configured stack's idiom and makes the `country-data` spec's "`loading` is `true`" wording literally correct.
- **Computed** (`withComputed`): `filtered` — `entities()` narrowed by the AND of all three filter dimensions, sorted A–Z by common name via `localeCompare` (locale-aware, so diacritics like "Åland Islands" sort next to their base letter rather than after "Z" as a default UTF-16 sort would place them); `regions` — distinct regions present in `entities()`, sorted; `hasData`, `isEmpty` convenience flags.
- **Methods** (`withMethods`): `loadAll()` — idempotent: returns immediately if `callState` is `loading` or `loaded`; otherwise sets `loading` (which clears any prior `error`), calls the API service, and on success populates the collection via `setAllEntities(...)` and sets `loaded` (or `error`). Because the guard only short-circuits on `loading`/`loaded`, calling `loadAll()` again after a failure re-fetches — so there is **no separate `retry()` method**; the error panel's retry binds straight to `loadAll()`.
- **Filter setters** (`applyFilter({ name, region, minPop, maxPop })`): patches the four filter values. It is **not a public mutation API** — it is invoked only by the list page's URL→store sync (see below). The store's filter values are a one-way projection of the URL (ADR-0002).
- `findByCode(cca3)` is a plain selector helper used by the detail page (no separate fetch); it reads `entityMap()` after uppercasing its argument for a case-insensitive lookup.

_Alternative considered:_ a plain `countries: Country[]` array instead of `withEntities`. Rejected — `cca3` is a real primary key and the detail page's access pattern (resolve the route `cca3`, then each border `cca3` to a name) is entirely keyed, so a normalized collection deletes hand-written lookup code; the `filtered`/`regions` computeds derive from `entities()` at no extra cost. _Alternative considered:_ `@angular-architects/ngrx-toolkit`'s `withEntityResources` (entities + resource-based loading bundled in one feature). Rejected — it is typed `<Entity extends { id: EntityId }>` and accepts no `selectId`, so it would force an `id` field onto `Country` duplicating `cca3` (or renaming the domain's identity term); `withEntities` + `withCallState` instead preserves `cca3` as the sole identity and keeps the load mechanism a separate, deliberate decision. See ADR-0005. _Alternative considered:_ two stores (data + filter) or a plain service with bare signals. Rejected — one store keeps the `filtered` computed colocated with its inputs and matches the configured stack. _Alternative considered:_ a hand-rolled `status` union — rejected in favour of `withCallState`, the toolkit the stack already mandates.

### URL is the source of truth for filter + detail state

The detail country is the `:cca3` route param. Filter values live in query params (`name`, `region`, `minPop`, `maxPop`). `provideRouter()` enables `withComponentInputBinding()`, so route params _and_ query params bind directly to component `input()`s — one reactive URL-read idiom for both pages, no `route.snapshot` / `queryParams.subscribe` double-path.

**URL → store (read).** `CountryListPage` declares `name`, `region`, `minPop`, `maxPop` as `input()`s; `minPop`/`maxPop` carry a `transform` coercing the query-param string to `number | null`. A single `effect()` pushes the input values into the store via `applyFilter(...)`. This is the _only_ writer of the store's filter values.

**URL → form (seed, once).** The URL→store `effect()` keeps the _list_ filtered, but nothing in that path writes the `FilterBar`'s controls — so on a deep link / refresh the list page also passes the current `name`/`region`/`minPop`/`maxPop` input values to `FilterBar` as `initialFilter`, and `FilterBar` seeds its form from them a single time. This honours the `country-filter` spec's "the filter bar is initialized from those parameters" without adding a second URL writer: it is a one-shot read, not an ongoing binding. _Regions-arrive-late nuance:_ query params resolve synchronously but `regions` loads async with the dataset, so the one-shot seed can set the region control to e.g. `"Europe"` before that `<option>` exists. A native `<select>` simply shows no selection until the matching option is rendered, then reconciles to it — acceptable and left as-is; the seeded _value_ is retained on the control regardless of option timing.

**Form → URL (write).** The `FilterBar`'s signal form is the only thing that writes the URL. Name and both population inputs debounce (~300 ms) before navigating; the region `<select>` navigates immediately. All filter navigations use `router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl: true })` — empty values are mapped to `null` so they drop out of the URL, and `replaceUrl: true` keeps per-keystroke changes out of browser history (the Back button leaves `/countries` cleanly; the URL is still bookmarkable).

_Alternative considered:_ in-memory or `localStorage` filter state. Rejected — ADR-0002. _Alternative considered:_ a `route.snapshot` seed + `queryParams` subscription on the list page — rejected, it is a second URL-read idiom and the seed/subscribe double-path is a feedback-loop hazard.

### FilterBar form type

`FilterBar` is built with **Signal Forms** (`@angular/forms/signals` — `form()`), not reactive forms. It is a brand-new form on an Angular 22 (v21+) project, so it follows the framework's current default; Signal Forms is also signal-native — consistent with the `signalStore` and the `computed`-driven filtering — and its per-field `debounce()` schema rule expresses the "name and population debounced, region immediate" requirement directly, with no RxJS stream-merging.

The form model is **all-string**: `{ name: '', region: '', minPop: '', maxPop: '' }`. Signal Forms forbids `null` model fields, but a population bound is genuinely tri-state — empty (unbounded), `0`, or `N`. Typing the bounds as `string` makes `''` the natural empty value and satisfies the no-null rule. `FilterBar` parses each bound at its `output()` boundary — `''` or non-numeric → `null`, numeric → `number` — the inverse of the `initialFilter` seed conversion (`number | null → string`) and consistent with the URL→`input()` transform. The `CountriesStore`'s filter state is **unchanged** — `minPop`/`maxPop` stay `number | null` (the store is a one-way projection of the URL — ADR-0002). Population inputs are `<input type="text" inputmode="numeric">`: `[formField]` cannot bind a `type="number"` input to a `string` field. No validators are needed — `min > max` yields an empty list (the empty state covers it) and non-numeric input is swallowed by the lenient parse. **A future engineer should not "fix" the form model to `number | null`** — that re-introduces the `null` the Signal Forms API rejects; the string model is deliberate.

_Alternative considered:_ reactive forms — the project's prior default. Rejected: for a v21+ new form the `angular-developer` skill (which, on this project, takes precedence over `.claude/CLAUDE.md`) prefers Signal Forms; `.claude/CLAUDE.md` and `openspec/config.yaml` have been updated to match. _Alternative considered:_ `number | null` form fields — rejected, it defies the Signal Forms no-null rule. _Alternative considered:_ `number` fields with `0` as an "unbounded" sentinel — rejected, `maxPop: 0` overloads a meaningful value and reads as "maximum population zero".

### Routing & lazy-loading boundaries

`app.routes.ts` holds three top-level routes: `{ path: '', redirectTo: 'countries', pathMatch: 'full' }`, `{ path: 'countries', loadChildren: () => import('./country/country.routes').then((m) => m.countryRoutes) }`, and a wildcard redirect to `countries`. The `countries` path is a componentless parent — its children render straight into the root `<router-outlet>`, no shell component needed. `country.routes.ts` lives in the `country/` feature folder and exports `countryRoutes: Routes` — two child routes, each a lazily `loadComponent`-ed standalone component: `'' → CountryListPage` and `':cca3' → CountryDetailPage`. So the list page is `/countries` and the detail page `/countries/:cca3` — one coherent tree, replacing the earlier sibling `country` (singular) / `countries` (plural) split. `app.config.ts` adds `provideHttpClient()` and enables `withComponentInputBinding()` on `provideRouter()` so route/query params bind to component `input()`s (it reaches the nested `:cca3` param unchanged).

### Component responsibilities (all standalone, `OnPush`)

- `App` (shell) — toolbar + `<router-outlet>`. The `mat-sidenav`, menu button, `BreakpointObserver`/`isHandset$`, and now-unused imports are removed.
- `CountryListPage` — calls `store.loadAll()`; declares `name`/`region`/`minPop`/`maxPop` as query-param `input()`s and runs the URL→store `effect()`; renders `FilterBar`, the card grid, and loading/error/empty states.
- `FilterBar` — a signal form whose model is all-string (`name`, `region`, `minPop`, `maxPop` — see _FilterBar form type_); takes `regions` and an `initialFilter` (`{ name, region, minPop, maxPop }`) via `input()`, emits filter changes via `output()` (debounced for name/population). No store dependency. It seeds the form from `initialFilter` **exactly once** (on first set), so a deep-linked/refreshed URL is reflected in the controls; thereafter the form is the sole writer and `initialFilter` is ignored — seeding on every change would echo per-keystroke URL writes back into the form and fight the user's typing. The list page turns the change outputs into `router.navigate(..., { replaceUrl: true })` calls.
- `CountryCard` — presentational; `country` via `input()`; renders the flag, name, region, capital, population; the whole card is a router link to `/countries/:cca3`.
- `CountryDetailPage` — `cca3 = input.required<string>()` (route param via `withComponentInputBinding`, so border-chip navigation that reuses the component still updates); calls `store.loadAll()`, resolves the country and its borders' names via `store.findByCode`, renders attributes, border chips, and loading/error/not-found states.
- `ErrorPanel` — shared presentational component: `message` via `input()`, `retry` via `output()` (wired to `store.loadAll()`), `role="alert"`.

**Flag images.** Country flags have varying aspect ratios (square, pennant, wide) and restcountries gives no per-country pixel dimensions. Flags use `NgOptimizedImage` in **`fill` mode** inside a fixed-size `position: relative` container with `object-fit: contain` and lazy loading — no distortion, no layout shift, no aspect-ratio warnings. Each flag-rendering component holds a `flagError` signal bound to the `<img>`'s `(error)` event; on a broken/404 flag URL it renders a neutral placeholder in the _same_ fixed container, preserving the alt text. On `CountryDetailPage` the same component instance is reused across border-to-border navigation, so `flagError` is a `linkedSignal` keyed on `cca3` — it resets to `false` whenever the country changes, while the `(error)` handler still writes `true` on a genuine failure. (Each `CountryCard` is a fresh instance per country, so a plain signal suffices there.) When `flags.alt` is empty the alt text falls back to `Flag of {common name}`.

**Detail attribute rendering.** `population` is formatted with locale grouping. `languages` and `currencies` are restcountries record objects, not scalars, so the detail page joins them for display: `languages` → its values (names) comma-joined, sorted alphabetically; `currencies` → each currency as `name` plus `symbol` in parentheses when a symbol exists (else `name` alone), comma-joined and sorted by name. An empty `languages`/`currencies` (`{}`) renders the same `"N/A"` placeholder as any other absent optional attribute.

**Page render states.** Both pages pick exactly one render state via a fixed precedence ladder: (1) `error` → `ErrorPanel`; (2) `loading` _or_ `init` → loading indicator (`init` is treated as `loading` so the sliver between component construction and `loadAll()` setting `loading` never shows a wrong state); (3) only once `loaded` — the list page shows the empty state when `filtered` is empty, otherwise the grid; the detail page shows the country when `findByCode` resolves, otherwise "not found". The key rule: **the empty state and the "not found" state are reachable only in the `loaded` branch** — never while `loading` — otherwise "No countries found" flashes during every cold load and "Country not found" flashes on every deep link before the data arrives. Because the load is one-shot, the store clears `error` when it sets `loading` and vice versa, so steps (1) and (2) are mutually exclusive by construction.

### Accessibility approach

Loading indicators use `aria-live="polite"`; error panels use `role="alert"`; flag images carry descriptive `alt` text; border chips and cards are keyboard-activatable with visible focus; the filter bar uses associated `<label>`s.

**Focus management on navigation.** Each page renders a single `<h1>` (list: "Countries"; detail: the country's common name) made programmatically focusable with `tabindex="-1"`. On route activation focus is moved to that `<h1>`, so screen readers announce the new page and keyboard users resume from the top of the new content rather than `<body>`. The detail page does this in an `effect()` keyed on `cca3`, so a border-to-border hop re-focuses the heading despite the component instance being reused. This behaviour is **not covered by `vitest-axe`** — axe audits a static DOM snapshot and has no concept of a route transition — so it is verified by explicit tests that assert `document.activeElement` is the `<h1>` after navigation.

The AXE check is automated: unit tests run in **Vitest browser mode** (ADR-0004) and each UI component's test asserts `toHaveNoViolations()` via `vitest-axe`. Because browser mode does real layout and rendering, this single assertion covers structure (roles, names, ARIA) _and_ WCAG AA color contrast — neither of which jsdom can verify. This adds `vitest-axe` (and a browser-mode provider) as devDependencies. Route-change focus management (above) is the one a11y behaviour `vitest-axe` cannot reach and is tested separately.

## Risks / Trade-offs

- **restcountries.com `/all` contract drift** (it has changed before, e.g. requiring `fields=`) → isolate the endpoint and field list in `CountryApiService`; Zod validation fails loudly and the error panel surfaces it.
- **Whole dataset held in memory (~250 records)** → acceptable and deliberate (ADR-0001); not suitable if the dataset grows large, which it will not here.
- **URL↔store sync feedback loop** (a sync writing the URL re-triggering the store) → broken by a strict one-way flow: form → URL (the only writer), URL → `input()`s → `effect()` → store (the only reader path). The store has no public filter setters.
- **Rendering all ~250 image cards** → mitigated by lazy-loaded flag images in fixed-size containers (`NgOptimizedImage` `fill`), so layout is stable regardless of each flag's aspect ratio.
- **`ag-grid` left installed but unused** could read as an oversight → ADR-0003 records the intent.

## Open Questions

None — all design branches are resolved.
