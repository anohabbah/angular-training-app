# Plan — Move `CountriesStore#loadAll` into the signalStore `onInit` hook

Implementation-only refactor. No observable behavior change, so this is **not**
an OpenSpec change (OpenSpec's `spec-driven` schema is for behavior changes).
The decision and its rationale live in **`docs/adr/0009-countriesstore-self-loads-via-oninit.md`** —
read that first. This file is the implementation checklist.

## Summary

`CountriesStore.loadAll()` is triggered today by each consuming component
(`CountryListPage`, `CountryDetailPage`) calling it in its constructor. Move that
call into the store's `withHooks({ onInit })` hook so the store starts its own
load when first instantiated — making "the store has started loading" an
invariant of the store's existence (correctness by construction). See ADR 0009.

## Scope

**In scope**

- Add `withHooks({ onInit })` to `CountriesStore`, composed after `withMethods`.
- Remove the `this.store.loadAll()` call from both component constructors.
- Update the now-stale `'init'`-branch comment in both page templates.
- Rework `countries-store.spec.ts` for the always-on `onInit` fetch.

**Out of scope**

- No change to `loadAll()`'s logic, idempotency, or signature — it stays a
  public method (the error-panel "Retry" path still calls it directly).
- No change to `FilterState`, `applyFilter`, `findByCode`, or any computed.
- Not removing the unnecessary `TestBed.runInInjectionContext(...)` wrappers
  already present in the store spec — left as-is to keep the diff focused.
- No new HTTP, no new dependency (`withHooks` ships with `@ngrx/signals`).

## Design decisions

All Angular code changes are made with the **angular-developer** skill loaded.

### D1 — `withHooks({ onInit })` composed after `withMethods`

`onInit` must be placed after `withMethods` in the `signalStore(...)`
composition, since features only see what earlier features defined; otherwise
`store.loadAll` is undefined inside the hook.

```
signalStore(
  { providedIn: 'root' },
  withEntities(...), withState(...), withCallState(),
  withComputed(...), withComputed(...),
  withMethods(...),          // defines loadAll
  withHooks({ onInit(store) { store.loadAll(); } }),   // <-- new, last
)
```

Verified against `@ngrx/signals` source (`ngrx-signals.mjs:421-422`): `onInit()`
runs **synchronously inside the `SignalStore` constructor**. So `loadAll()` —
which synchronously calls `patchState(store, setLoading())` then subscribes to
`api.fetchAll()` — has already flipped `callState` to `'loading'` before the
injecting consumer's own constructor body continues.

### D2 — `loadAll()` stays public and idempotent

`ErrorPanel` "Retry" calls `store.loadAll()` directly; idempotency is what makes
a single `onInit` call safe alongside Retry. `onInit` simply becomes the first
caller; Retry remains a later caller after an error.

### D3 — Keep the `@if (callState() === 'init' || loading())` template branch

With `onInit`, the window where `callState` is observably `'init'` closes to
zero (D1). Keep the branch anyway as a defensive, timing-independent guard:
`callState` from `withCallState()` genuinely initializes to `'init'`, and the
expression correctly means "not-yet-successfully-loaded and not-errored."
Removing it would couple template correctness to `onInit` running
synchronously. Only the **comment** explaining the branch is stale and must be
rewritten to say the `'init'` state is now effectively unreachable but retained
as a defensive guard.

### D4 — Rework the store spec for the always-on `onInit` fetch

`TestBed.inject(CountriesStore)` now triggers `onInit → loadAll()`, leaving one
HTTP request pending immediately. Adapt `countries-store.spec.ts`:

- `beforeEach` injects the store and `HttpTestingController` as before —
  `provideHttpClient()` + `provideHttpClientTesting()` are already configured
  before injection, so the `onInit` request lands in the mock queue.
- Success / error / retry / data-shape tests treat the `onInit`-issued request
  as _the_ request under test: `expectOne(API_URL_PATTERN)` + `flush(...)` it
  with their fixtures or a 500, instead of calling `store.loadAll()` first.
- Idempotency tests still hold: "already loading" → `onInit` issued request 1,
  an extra `store.loadAll()` is a no-op, `expectOne` finds exactly one request.
  "Already loaded" → flush the `onInit` request, then an extra `store.loadAll()`
  issues nothing (`expectNone`).
- Pristine-state tests (`isEmpty=true / hasData=false / regions=[]` "before any
  load") are re-expressed as assertions made _while the initial load is in
  flight_ — after `onInit` fired but before the request is flushed, `entities()`
  is still empty — then each flushes the pending request to satisfy
  `afterEach httpMock.verify()`.
- The truly-pristine `callState() === 'init'` state is no longer observable from
  a test; this is inherent and accepted (the spec makes no direct
  `callState() === 'init'` assertion today).

### D5 — Eager fetch on injection is the intended mechanism

Injecting `CountriesStore` now triggers the fetch. This is the mechanism that
enforces the invariant, not a hazard: every signal/method on the store serves
the country dataset, so any consumer that injects it wants the data. The only
real consequence is in tests — any test that transitively injects the store
must provide `provideHttpClient()` + `provideHttpClientTesting()`.

### Component specs

`country-list-page.spec.ts` and `country-detail-page.spec.ts` are expected to
pass **unchanged** — each test creates one component, which injects the store,
whose `onInit` fires the one request each spec already `expectOne`s. Re-run both
to confirm no ordering surprise.

## Implementation tasks (TDD — red/green/refactor)

### 1. Store self-initialization via `onInit` (tracer bullet)

- [ ] 1.1 **RED** — In `countries-store.spec.ts`, add a test that injects
      `CountriesStore` and asserts exactly one `/v3.1/all` request is issued
      **without any explicit `loadAll()` call**. Run `pnpm test` for this file;
      watch it fail (no request today).
- [ ] 1.2 **GREEN** — In `countries-store.ts` add the `withHooks` import and a
      `withHooks({ onInit(store) { store.loadAll(); } })` block after `withMethods`
      (D1). The new test passes. This intentionally breaks the rest of the store
      spec, repaired in group 2.

### 2. Rework the store spec for the always-on `onInit` fetch

- [ ] 2.1 Update the success / error / retry / data-shape tests to treat the
      `onInit`-issued request as the request under test (D4).
- [ ] 2.2 Re-express the pristine-state tests as in-flight assertions, then
      flush the pending request (D4).
- [ ] 2.3 Adjust the idempotency tests so the `onInit` request is the first
      request; confirm an extra `store.loadAll()` issues no second request (D4).
- [ ] 2.4 Run `pnpm test` for `countries-store.spec.ts` — entire file green.

### 3. Remove the redundant `loadAll()` calls from the components

- [ ] 3.1 Confirm the guard tests are green first: `country-list-page.spec.ts`
      "triggers a dataset HTTP request on init" and `country-detail-page.spec.ts`
      "on direct navigation, issues a loadAll request".
- [ ] 3.2 Remove `this.store.loadAll();` from the `CountryListPage` constructor;
      rewrite the stale `'init'`-branch comment in its template (D3).
- [ ] 3.3 Remove `this.store.loadAll();` from the `CountryDetailPage`
      constructor; rewrite the stale `'init'`-branch comment in its template (D3).
- [ ] 3.4 Run `pnpm test` for both component specs — green.

### 4. Verification

- [ ] 4.1 Run the full `pnpm test` suite — all green.
- [ ] 4.2 Run `ng build` — no build errors.
- [ ] 4.3 Accessibility check (AXE / WCAG AA) on `/countries` and a country
      detail page — `aria-live` loading indicator and `role="alert"` error panel
      render correctly; no regression.

## Rollback

Single self-contained commit — no data migration, no feature flag. Rollback is
a plain revert.
