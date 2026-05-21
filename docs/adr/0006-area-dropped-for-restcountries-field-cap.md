# `area` dropped from the standard attribute set

The restcountries.com v3.1 `/all` endpoint requires an explicit `fields=`
query parameter and accepts **at most 10 fields** — an 11th field returns
HTTP 400. The Country's standard attribute set (CONTEXT.md) needs eleven
field groups: `name`, `cca3`, `flags`, `region`, `subregion`, `capital`,
`population`, `area`, `languages`, `currencies`, and `borders`. One had to go.

We dropped **`area`**. Of the eleven, it is the only attribute that is neither
a Filter dimension (`region`, `population`, `name`), nor Country card content
(`flags`, `name`, `region`, `capital`, `population`), nor used for navigation
(`cca3`, `borders`) — it was a single read-only statistic on the detail page.
`subregion` was the runner-up candidate but it gives geographic context and
reads as more genuinely "standard" than a raw square-kilometre figure. Every
other field earns its place in a filter, the card grid, or border resolution.
So `area` is not requested, not in the Zod schema, not in CONTEXT.md's standard
attribute set, and not shown on the detail page.

The `fields=` list is therefore exactly 10 and must stay that way. A future
engineer should not re-add `area` (or any 11th field) to the request — it would
return HTTP 400 and the error panel would replace the entire app on first load,
with retry equally doomed. To reintroduce `area`, a different field must first
be removed from the request, or the single `/all` fetch (ADR-0001) must be
split — a deliberate decision, not a one-line addition.
