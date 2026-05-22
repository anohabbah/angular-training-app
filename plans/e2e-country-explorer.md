# Implementation Plan — e2e tests for the Country Explorer

## Goal

Add a Playwright **e2e test** suite that becomes the primary behaviour layer for
the Country Explorer, and retire the existing unit tests it makes redundant —
per the testing-layer policy in **ADR-0010**.

Success criteria:

- Every e2e-able OpenSpec scenario is covered by an e2e test, organised into
  5 spec files mirroring the OpenSpec capabilities.
- e2e runs deterministically (network intercepted, dedicated fixture).
- AXE audits run full-page in e2e (`@axe-core/playwright`).
- No behaviour is tested at both layers; redundant unit tests are deleted.
- `pnpm test`, `pnpm build`, and `pnpm e2e` all green.

## Locked decisions (from the grilling session, 2026-05-22)

1. **Terminology** — "e2e test" = Playwright (`e2e/`); "unit test" = Vitest
   browser-mode (`src/**/*.spec.ts`).
2. **Default rule** — an OpenSpec scenario → an e2e test. A unit test only for a
   module's own contract the UI doesn't exercise. No double-coverage. (ADR-0010)
3. **Network** — intercept with `page.route()`, serve a **dedicated e2e
   fixture** under `e2e/fixtures/`. Never hit the live API.
4. **Granularity** — ~20-25 e2e test cases across 5 spec files, grouped by
   capability; happy paths consolidated into journeys, each error/empty/edge
   state its own test.
5. **Geometry carve-out** — layout/responsive-geometry assertions stay in the
   unit suite.
6. **AXE** — moves to e2e (`@axe-core/playwright`, full-page). Amends ADR-0004.
7. **Existing unit tests** — redundant ones retired in this effort; a unit test
   is deleted only after the replacing e2e test is green.
8. **Docs** — ADR-0010 canonical (done); `openspec/config.yaml` + `.claude/CLAUDE.md`
   point to it; ADR-0004 amended (done).
9. **This plan** — `plans/e2e-country-explorer.md`.

## TDD method — retrofitting tests to a working feature

The Country Explorer already exists and works, so a correct e2e test goes
**green on arrival**. The `/tdd` skill still governs, two ways:

- **Vertical slices, not horizontal.** One e2e test → green → retire its
  redundant unit test → next. Never write a whole phase's tests then run them.
- **Prove each test can fail.** Because it won't fail on its own, every e2e test
  gets a one-time check: deliberately break the relevant app code/template
  (comment out a binding), confirm the test goes red, restore. A green-on-arrival
  test is worthless until proven to fail. Cheap with `--grep`.
- **Tracer bullet first** (Phase 1): the harness + first real e2e test prove the
  fixture / interception / serve path end-to-end before the rest follow.

## Test architecture

### Dedicated fixture — `e2e/fixtures/countries.ts`

A small (~10 country) curated dataset, each record conforming to `countrySchema`
so the real Zod validation runs in the browser. It must contain, between its
records:

- ≥ 3 distinct **regions** (for the region dropdown + region filter).
- A country with **borders that resolve** within the fixture (e.g. France →
  Germany, both present).
- A country with a **border code absent** from the fixture (→ omitted chip).
- A country with **no borders** (→ "no bordering countries").
- A country **missing `capital`**, one **missing `subregion`**, one with
  **empty `languages`**, one with **empty `currencies`** (→ "N/A" placeholders).
- A currency **without a symbol** and a country with **multiple currencies /
  languages** (→ sorted comma-join, symbol-in-parens formatting).
- Names that make substring search meaningful (e.g. "Germany" + "Georgia" → "ge").
- A population spread wide enough for range filtering to visibly narrow.
- Per-record `flags.alt`: some non-empty, at least one empty (→ alt fallback).

Keep it independent of `src/app/country/data/country.fixtures.ts` (that one
serves the unit suite; neither file should constrain the other).

### Support helpers — `e2e/support/`

- `countries-api.ts` — `mockCountriesApi(page, dataset)` intercepts
  `**/restcountries.com/v3.1/all*` and fulfils with JSON;
  `mockCountriesApiFailure(page)` fulfils non-2xx / aborts; both expose a
  **request counter** so tests can assert "exactly one request" and "no extra
  requests when filtering".
- `flags.ts` — `mockFlags(page, { failFor? })` intercepts flag-image requests,
  returning a stub image normally and `404` for a named country (flag-error test).
- `axe.ts` — `expectNoAxeViolations(page)` wrapping `@axe-core/playwright`'s
  `AxeBuilder`, asserting WCAG AA tags with no violations.

Interception must be registered **before** `page.goto()` — the store loads on
init.

### e2e spec files — `e2e/`

`app-shell.spec.ts`, `country-data.spec.ts`, `country-list.spec.ts`,
`country-filter.spec.ts`, `country-detail.spec.ts`. Delete `e2e/example.spec.ts`
(its title check moves into `app-shell.spec.ts`).

## Phase 0 — Policy rollout

ADR-0010 and the ADR-0004 amendment are **already written** (grilling session).
Remaining doc edits:

- [ ] `openspec/config.yaml` — in the `testing` context block, state that
      behaviour is verified by e2e tests (Playwright) and unit tests cover
      module contracts; reference ADR-0010. In the `specs` rule, change
      _"Phrase each scenario so it maps directly to a Vitest test case"_ to map
      to an **e2e test** (or a unit test for module contracts/geometry per
      ADR-0010). Update the `tasks` rule wording accordingly.
- [ ] `.claude/CLAUDE.md` — in the **Testing** section, add a bullet: behaviour
      is tested with e2e tests, unit tests cover module contracts; see ADR-0010.
- [ ] Verify: `pnpm build` (docs-only, sanity).

## Phase 1 — Harness + tracer bullet

- [ ] `pnpm add -D @axe-core/playwright` (pick a version compatible with
      `@playwright/test` 1.60.0).
- [ ] Create `e2e/fixtures/countries.ts` and `e2e/support/{countries-api,flags,axe}.ts`.
- [ ] Confirm `pnpm e2e --port <probed ≥4300>` propagates the port to
      `playwright.config.ts`'s `baseURL`; if not, make `baseURL` read the served
      port. Delete `e2e/example.spec.ts`.
- [ ] **Tracer bullet** — `app-shell.spec.ts` first test: with the API mocked,
      `goto('/')` redirects to `/countries` and the card grid renders the
      fixture countries. Prove-it-can-fail, then green. This validates fixture +
      interception + serve end-to-end.
- [ ] Verify: `pnpm e2e --port <probed ≥4300>`.

## Phase 2 — app-shell (`e2e/app-shell.spec.ts`)

e2e tests: default route redirects to `/countries`; `/countries` shows the list
page; `/countries/:cca3` shows the detail page; toolbar titled "Country
Explorer" with page title; no sidenav / no menu button; focus moves to the
page `<h1>` on list and on detail navigation.

Retire after green:

- `src/app/app.spec.ts` — retire "toolbar titled", "router outlet", "no sidenav
  or menu button". **Keep** "gives `<main>` padding…" (geometry).
- `src/app/app.routes.spec.ts` — retire the navigation-result assertions; keep
  only any assertion of the lazy `loadComponent` wiring (config the UI can't
  observe), or retire the file if nothing config-only remains.

## Phase 3 — country-data (`e2e/country-data.spec.ts`)

e2e tests: first route needing data issues **one** request to `/all` with a
`fields=` query param; a second route reuses cache (request count stays 1);
loading indicator shown while in flight; error panel (`role="alert"`) on a
failed load; Retry re-issues the request and recovers.

Retire after green: in `src/app/country/data/countries-store.spec.ts`, retire
the HTTP-lifecycle blocks now covered by e2e — `onInit`, `loadAll – success`,
`loadAll – error`, `loadAll – idempotent when loaded`, `loadAll – retry after
error`. **Keep** `loadAll – idempotent while loading` (a concurrency edge
impractical to trigger through the UI) and all pure derived-signal blocks
(`findByCode`, `regions`, `filtered …`, `isEmpty / hasData`).
**Keep untouched:** `country-api.service.spec.ts`, `country.schema.spec.ts`
(module contracts — incl. malformed-record-dropped and incomplete-record-kept).

## Phase 4 — country-list (`e2e/country-list.spec.ts`)

e2e tests: grid renders one card per filtered country, sorted A–Z; card shows
flag, name, region, capital, formatted population; flag `alt` is `flags.alt`
when present and `Flag of {name}` when empty; flag 404 → neutral placeholder;
activating a card navigates to `/countries/:cca3`; empty state when the filter
matches nothing. **AXE full-page audits**: loaded, loading, error, empty.

Retire after green:

- `src/app/country/country-card/country-card.spec.ts` — retire the whole file
  (content, navigation, flag, AXE, and `NgOptimizedImage`/`mat-card` impl-detail
  tests; the card has no module contract and no geometry of its own).
- `src/app/country/country-list-page/country-list-page.spec.ts` — retire the
  behavioural tests (HTTP-on-init, card rendering, empty state, loading, error,
  Retry) and the four `axe` tests. **Keep** "renders the page host as a
  block-level element" and "leaves a vertical gap between `<h1>` and filter bar"
  (geometry). The URL/filter tests are retired in Phase 5.

## Phase 5 — country-filter (`e2e/country-filter.spec.ts`)

e2e tests: filter bar shows name input, region dropdown (with "All regions"),
min/max population inputs; region options are exactly the dataset's distinct
regions; case-insensitive name substring filtering; region filter; population
range incl. one bound empty = unbounded; AND-combination across dimensions;
filtering issues no HTTP request (count stays 1); changing a filter updates the
URL query params and clears emptied ones; opening `/countries` with filter
params seeds the bar and list; filter changes replace history (Back leaves
`/countries`); the filter bar sits in one distinct card surface. **AXE
full-page audit** with the filter bar populated.

Retire after green:

- `src/app/country/filter-bar/filter-bar.spec.ts` — retire the behavioural tests
  (control rendering, region options, seeding, emit-on-change, single-card) and
  `axe`. **Keep** the three width tests (`wide` / `mid-width` / `narrow` —
  geometry). **Judgement call:** the debounce boundary-timing tests ("does NOT
  emit before debounce", "emits after debounce") assert precise timing the e2e
  layer cannot pin reliably — keep them as a `FilterBar` contract unit test if
  the executing agent agrees they fit the "impractical through the UI" clause;
  otherwise retire.
- `src/app/country/country-list-page/country-list-page.spec.ts` — retire the
  remaining URL/filter tests (query-params-drive-store, form→URL navigate,
  empty-strings-dropped-to-null) and "moves focus to `<h1>`".

## Phase 6 — country-detail (`e2e/country-detail.spec.ts`)

e2e tests: detail page renders flag, common + official name, region, subregion,
capital, population, languages (sorted, comma-joined), currencies (sorted, name

- symbol-in-parens, name-only when no symbol); "N/A" for each absent optional
  attribute; flag 404 → placeholder; bordering countries render as named chips,
  unresolvable border codes omitted, no-borders state shown; activating a chip
  navigates to the neighbour and re-renders; deep-link to `/countries/:cca3` with
  an empty store loads correctly; unknown `cca3` → "country not found"; error
  panel + Retry on failed load; focus moves to `<h1>` on detail nav and on a
  border-to-border hop. **AXE full-page audits**: loaded, not-found, error.

Retire after green:

- `src/app/country/country-detail-page/country-detail-page.spec.ts` — retire the
  whole file (all behavioural, including the `flagError` signal-reset test whose
  behaviour the border-hop e2e covers, and the four `axe` tests; no geometry or
  module contract here).
- `src/app/country/error-panel/error-panel.spec.ts` — retire the whole file
  (`role="alert"`, retry emit, `axe` — all exercised through the list/detail
  error-state e2e tests).

## Phase 7 — Final verification

- [ ] `pnpm test` — slimmed unit suite green (module-contract, geometry, config
      tests only).
- [ ] `pnpm build` — type + template check passes.
- [ ] `pnpm e2e --port <probed ≥4300>` — full e2e suite green, AXE included.
- [ ] If the last unit-level AXE assertion is gone, remove the `axe-core`
      devDependency and the `toHaveNoViolations` matcher from `src/test-setup.ts`
      (per the ADR-0004 amendment).
- [ ] Confirm no behaviour is covered at both layers.

## Unit-test retirement summary

| File                          | Action                                                                                |
| ----------------------------- | ------------------------------------------------------------------------------------- |
| `app.spec.ts`                 | Retire behaviour; keep `<main>` padding (geometry)                                    |
| `app.routes.spec.ts`          | Retire nav-result; keep lazy-wiring config or delete                                  |
| `app.config.spec.ts`          | Keep (config wiring)                                                                  |
| `country-card.spec.ts`        | Delete whole file                                                                     |
| `country-list-page.spec.ts`   | Retire behaviour + AXE; keep 2 geometry tests                                         |
| `filter-bar.spec.ts`          | Retire behaviour + AXE; keep 3 geometry tests; debounce-timing = judgement            |
| `country-detail-page.spec.ts` | Delete whole file                                                                     |
| `error-panel.spec.ts`         | Delete whole file                                                                     |
| `countries-store.spec.ts`     | Retire HTTP-lifecycle blocks; keep derived-signal blocks + `idempotent while loading` |
| `country-api.service.spec.ts` | Keep untouched (module contract)                                                      |
| `country.schema.spec.ts`      | Keep untouched (module contract)                                                      |
