## Context

`CountryDetailPage` (`src/app/country/country-detail-page/country-detail-page.ts`)
is a standalone, `OnPush`, lazy-loaded route component for `/countries/:cca3`. It
resolves a country from `CountriesStore`, derives display strings with
`computed()`, manages flag-load errors with a `cca3`-tracking `linkedSignal`, and
moves focus to the `<h1>` on every navigation via `afterRenderEffect`.

A `/prototype` exercise temporarily added a `?variant=` input, a floating
switcher, and three throwaway variant components under a `prototype/` folder. The
"hero overlay" variant was chosen; this change folds it into the real component
and deletes all prototype scaffolding.

The page currently has no unit test; its behaviour is covered by
`e2e/country-detail.spec.ts` (ADR-0010 — e2e is the primary behaviour layer).

## Goals / Non-Goals

**Goals:**

- Replace the flat `<article>` layout with the hero-overlay layout: a full-bleed
  flag banner with the name overlaid on a gradient scrim, a consolidated details
  card, and the bordering-country section below.
- Keep all existing behaviour identical (attribute set, N/A handling, border
  navigation, deep-link, error feedback, focus management).
- Remove the prototype scaffolding entirely.

**Non-Goals:**

- No change to `CountriesStore`, the country schema, routing, or the country
  list/card components.
- No new shared flag component — the detail page has exactly one flag.
- No responsive redesign beyond what Tailwind utilities give for free.

## Decisions

**Fold the chosen layout directly into `CountryDetailPage`; no sub-component.**
The hero layout is one page, not a reusable widget. Inlining keeps the focus
management (`#heading` viewChild + `afterRenderEffect`) and the `flagError`
`linkedSignal` on a single component. The prototype's `proto-flag` component and
`country-display.ts` helpers are discarded — the component already owns
equivalent `computed()` signals.

**Signal-based state shape (unchanged except removal of `variant`):**

- `cca3` — `input.required<string>()`, bound from the route param.
- `country` — `computed()` resolving the country from `CountriesStore`.
- `flagError` — `linkedSignal` that re-tracks `cca3` so a broken flag resets on
  navigation.
- `flagSrc`, `flagAlt`, `capitalDisplay`, `subregionDisplay`, `populationDisplay`,
  `languagesDisplay`, `currenciesDisplay`, `borders` — `computed()` derived state.
- The prototype-only `variant` input is **removed**.

**Component responsibilities & structure.** `CountryDetailPage` stays the single
standalone, `OnPush`, lazy-loaded route component (`country.routes.ts` lazy
boundary unchanged). It renders three states — error panel, loading, loaded (or
"not found"). The loaded state is an `<article>` containing: a `<header>` hero
banner (flag + gradient scrim + `<h1>` + official-name `<p>`), a `mat-card` with
a `<dl>` of the six attributes, and a `<section aria-label="Bordering
countries">` of `mat-chip` links.

**Component selection (ADR-0008 order: Material → native → @angular/aria).** The
details card uses Angular Material `mat-card`/`mat-card-content`; the border
chips use `mat-chip`/`mat-chip-set` (already imported). The flag is an
`NgOptimizedImage` `<img>` in `fill` mode. No interactive widget needs an
`@angular/aria` primitive. The description list is a native `<dl>`/`<dt>`/`<dd>`
— the semantically correct element for a label/value set, with no Material
equivalent.

**Flag fit `contain` → `cover`.** The hero banner is a fixed-height, full-width
band; `object-fit: cover` fills it edge-to-edge with no letterboxing. This
changes the `country-detail` spec's flag scenario wording (handled in the spec
delta).

**Preserve e2e test hooks to minimise churn.** The loaded-state root stays
`<article>` (not a `<div>`); `data-testid="flag-container"` and
`data-testid="flag-placeholder"` are kept on the banner and its error fallback;
`<section aria-label="Bordering countries">` and the `#heading` template ref are
kept. Only the attribute-row markup changes (`<p><strong>` → `<dl>`), so the e2e
rewrite is limited to the attribute-query helper.

## Risks / Trade-offs

- **White hero text contrast over a light flag** → the name sits on a
  bottom-anchored gradient scrim (`from-black/90 via-black/55 to-transparent`);
  the e2e AXE audit verifies WCAG AA, and the scrim is deepened if it flags.
- **`object-fit: cover` crops unusual flag aspect ratios** → accepted; national
  flags are near-uniform ~3:2 and the banner is sized close to that ratio.
- **No e2e coverage of the title-over-banner overlap** → role/text queries can't
  see geometry; a small `country-detail-page.spec.ts` unit test asserts the
  `<h1>` rect sits within the banner rect (ADR-0010 assigns layout geometry to
  the unit layer).
