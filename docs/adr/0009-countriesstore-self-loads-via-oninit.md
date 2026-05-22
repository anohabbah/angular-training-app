# `CountriesStore` self-loads via the signalStore `onInit` hook

The `CountriesStore` dataset load was triggered by each consuming component
calling the store's idempotent `loadAll()` in its own constructor
(`CountryListPage`, `CountryDetailPage`). We now move that call into the store's
`withHooks({ onInit })` hook, composed after `withMethods`, so the store starts
its own load the first time it is instantiated. `loadAll()` stays a public,
idempotent method — the error-panel "Retry" path still invokes it directly.

The motivation is correctness by construction. With per-consumer triggering,
nothing guarantees the store ever loads: a future consumer that injects the
store and forgets the `loadAll()` call gets a store stuck forever in `'init'`,
with no compile-time or runtime signal that anything is wrong. Moving the
trigger into `onInit` makes "the store has started loading" an invariant of the
store's existence — there is nothing left for a consumer to get wrong. It also
removes the incidental duplication of the `loadAll()` call across two
constructors, but that DRY win is a side effect, not the reason.

The accepted trade-off is the loss of an explicit, greppable `store.loadAll()`
call site at each consumer: injecting `CountriesStore` now _is_ what triggers
the network fetch. We considered keeping the explicit calls (rejected — that is
the very footgun this removes) and a lazy/guarded `onInit` (rejected — it
re-introduces the per-consumer decision). Eager fetch on injection is the
mechanism that enforces the invariant, not a hazard, because every signal and
method on the store (`filtered`, `regions`, `findByCode`, `entities`,
`isEmpty`) exists only to serve the country dataset — there is no
dataset-free use of this store. The one real consequence is in tests: any test
that transitively injects `CountriesStore` must provide `provideHttpClient()` +
`provideHttpClientTesting()`, and the store can no longer be observed in its
pristine pre-load state.

This sits below the altitude of ADR 0001, whose "loads on demand — any route
that needs data triggers the one-time fetch" stays observably true: a route is
still the demand that causes the load. ADR 0005 designated the load mechanism
as "a separate, independently-revisable decision"; this ADR is that revision.

_Decided 2026-05-22._
