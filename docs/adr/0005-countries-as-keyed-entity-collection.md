# Country dataset stored as a keyed entity collection

The `CountriesStore` holds the loaded countries as a normalized
`@ngrx/signals/entities` collection keyed on `cca3` (`withEntities` with a
`selectId: (c) => c.cca3` `entityConfig`), not as a plain `Country[]` array.
`cca3` is the domain's natural identity — CONTEXT.md defines a Country as
"identified by its three-letter `cca3` code" — and the detail page's access is
entirely keyed: it resolves the route `cca3` to one Country, then each border
`cca3` to a neighbour's name. A keyed `entityMap()` makes `findByCode` a direct
lookup and removes hand-written scanning code, while the `filtered` and
`regions` computeds derive from `entities()` at no extra cost.

`@angular-architects/ngrx-toolkit` ships `withEntityResources`, which would
bundle this entity collection with resource-based loading in a single feature.
It is **deliberately not used**. `withEntityResources` is typed
`<Entity extends { id: EntityId }>` and accepts no `selectId`, so it would
force an `id` field onto the `Country` model — either renaming the domain's
`cca3` identity term or carrying a duplicate `id` copy of it. We chose to keep
`cca3` as the single identity: `withEntities` (custom `selectId`) for storage
plus `withCallState` and a hand-written idempotent `loadAll()` for loading. The
cost is three store features instead of one; the benefit is that the model
matches the domain glossary exactly and the load mechanism stays a separate,
independently-revisable decision. A future engineer should not "consolidate"
onto `withEntityResources` without first reintroducing an `id` field — the
extra feature is intentional.
