## Context

The app is a freshly scaffolded Angular 22 project (`@ngrx/signals`, `zod`, Material, Tailwind, Vitest already installed) with an empty `app.routes.ts` and a Material sidenav shell that holds no content. This change builds the Country Explorer experience on top.

Design decisions were resolved in a prior grilling session and are recorded in:
- `CONTEXT.md` — domain glossary (`Country`, `Region`, `Bordering country`, `Filter`, `Filtered list`).
- `docs/adr/0001` — client-side filtering over a single full fetch.
- `docs/adr/0002` — URL as the source of truth for filter and detail state.
- `docs/adr/0003` — card grid; `ag-grid` intentionally unused.

Constraints: all code follows the Angular best practices in `.claude/CLAUDE.md` and `openspec/config.yaml`; implementation follows TDD (Vitest); UI work includes an AXE/WCAG AA verification step.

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

A `providedIn: 'root'` `CountryApiService` wraps `HttpClient`. It requests `GET https://restcountries.com/v3.1/all?fields=name,cca3,flags,region,subregion,capital,population,area,languages,currencies,borders`. The raw response is validated with a Zod array element schema using per-record `safeParse`: failing records are dropped and the dropped count is `console.warn`-ed (spec `country-data`). The schema's inferred type is the canonical `Country` model — no hand-written interface duplicating it.

*Alternative considered:* a hand-written `Country` interface + a single `schema.array().parse()`. Rejected — one bad upstream record would blank the whole app, and a duplicated interface drifts from the schema.

### State: one root `CountriesStore` via `signalStore()`

A single `signalStore({ providedIn: 'root' })`:

- **State** (`withState`): `countries: Country[]`, `status: 'idle' | 'loading' | 'loaded' | 'error'`, `error: string | null`, and filter values `name: string`, `region: string`, `minPop: number | null`, `maxPop: number | null`.
- **Computed** (`withComputed`): `filtered` — `countries` narrowed by the AND of all three filter dimensions, sorted A–Z by common name; `regions` — distinct regions present in `countries`, sorted; `hasData`, `isEmpty` convenience flags.
- **Methods** (`withMethods`): `loadAll()` — idempotent: returns immediately if `status` is `loading` or `loaded`; otherwise sets `loading`, calls the API service, sets `countries`/`loaded` or `error`. `retry()` clears `error` and forces a reload. `setName`, `setRegion`, `setMinPop`, `setMaxPop` patch filter state.
- `findByCode(cca3)` is a plain selector helper used by the detail page (no separate fetch).

*Alternative considered:* two stores (data + filter) or a plain service with bare signals. Rejected per the grilling session — one store keeps the `filtered` computed colocated with its inputs and matches the configured stack.

### URL is the source of truth for filter + detail state

The detail country is the `:cca3` route param. Filter values sync to query params (`name`, `region`, `minPop`, `maxPop`). The list page owns the sync: on init it seeds the store's filter state from the snapshot query params; a reactive form drives changes, and form-value changes (debounced for the text input) call `router.navigate([], { queryParams, queryParamsHandling: 'merge' })` with empty values mapped to `null` so they drop out of the URL. Query-param changes flow back into the store. The store stays the single read surface for components.

*Alternative considered:* in-memory or `localStorage` filter state. Rejected — ADR-0002.

### Routing & lazy-loading boundaries

`app.routes.ts`: `{ path: '', redirectTo: 'countries', pathMatch: 'full' }`, `{ path: 'countries', loadComponent: ... }`, `{ path: 'country/:cca3', loadComponent: ... }`, plus a wildcard redirect to `countries`. Each page is a lazily `loadComponent`-ed standalone component. `app.config.ts` adds `provideHttpClient()`.

### Component responsibilities (all standalone, `OnPush`)

- `App` (shell) — toolbar + `<router-outlet>`. The `mat-sidenav`, menu button, `BreakpointObserver`/`isHandset$`, and now-unused imports are removed.
- `CountryListPage` — calls `store.loadAll()`, owns the URL↔filter sync, renders `FilterBar`, the card grid, and loading/error/empty states.
- `FilterBar` — a reactive form (`name`, `region`, `minPop`, `maxPop`); takes `regions` via `input()`, emits filter changes via `output()`. No store dependency.
- `CountryCard` — presentational; `country` via `input()`; renders flag (`NgOptimizedImage`, lazy, explicit dimensions), name, region, capital, population; the whole card is a router link to `/country/:cca3`.
- `CountryDetailPage` — reads `:cca3`, calls `store.loadAll()`, resolves the country and its borders' names via `store.findByCode`, renders attributes, border chips, and loading/error/not-found states.
- `ErrorPanel` — shared presentational component: `message` via `input()`, `retry` via `output()`, `role="alert"`.

### Accessibility approach

Loading indicators use `aria-live="polite"`; error panels use `role="alert"`; flag images carry descriptive `alt` text; border chips and cards are keyboard-activatable with visible focus; the filter bar uses associated `<label>`s. Each UI task ends with an AXE check.

## Risks / Trade-offs

- **restcountries.com `/all` contract drift** (it has changed before, e.g. requiring `fields=`) → isolate the endpoint and field list in `CountryApiService`; Zod validation fails loudly and the error panel surfaces it.
- **Whole dataset held in memory (~250 records)** → acceptable and deliberate (ADR-0001); not suitable if the dataset grows large, which it will not here.
- **URL↔store sync feedback loop** (a sync writing the URL re-triggering the store) → make seeding idempotent and treat the URL as authoritative on navigation; only user input writes the URL.
- **Rendering all ~250 image cards** → mitigated by lazy-loaded flag images with explicit dimensions to avoid layout shift.
- **`ag-grid` left installed but unused** could read as an oversight → ADR-0003 records the intent.

## Open Questions

None — all design branches were resolved in the grilling session.
