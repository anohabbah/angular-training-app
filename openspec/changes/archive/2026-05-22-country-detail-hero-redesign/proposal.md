## Why

The `/countries/:cca3` detail page opens abruptly: a small `object-fit: contain`
flag in a fixed 300×200 box, then a flat stack of `<p><strong>label:</strong>
value</p>` rows. It has no visual hierarchy or header treatment. A `/prototype`
exercise put three candidate layouts on the live route behind a `?variant=`
switcher; the "hero overlay" layout was chosen and is now folded into the
product.

## What Changes

- The flag becomes a full-bleed, full-width, fixed-height **hero banner**. The
  common name (level-1 heading) and official name (subtitle) are overlaid on a
  gradient scrim within the banner.
- The flag image fit changes from `object-fit: contain` in a fixed-size box to
  `object-fit: cover` filling the hero banner; it still uses `NgOptimizedImage`
  in `fill` mode.
- The flag-load-failure placeholder fills the same hero banner (no longer a
  separate "fixed-size container").
- `region`, `subregion`, `capital`, `population`, `languages`, `currencies` move
  into a single consolidated card, presented as a labelled **description list**.
  The official name moves out of its own row into the hero subtitle.
- The throwaway prototype `?variant=` switcher and its three variant components
  are removed.

No behaviour changes: the same attribute set is shown, bordering-country
navigation, deep-link support, and error feedback are untouched.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `country-detail`: the **Country detail display** requirement changes how the
  flag and the country identity are presented — flag fit `contain` → `cover`
  inside a hero banner, and the common/official name overlaid on the banner with
  the attribute set rendered as a description list. The Bordering country
  navigation, Deep-link support, and Detail page error feedback requirements are
  unchanged.

## Impact

- **Code**: `src/app/country/country-detail-page/country-detail-page.ts`
  rewritten to the hero layout; the prototype scaffolding folder
  `src/app/country/country-detail-page/prototype/` deleted (including the
  `?variant=` input and floating switcher).
- **Tests**: `e2e/country-detail.spec.ts` rewritten — attribute assertions move
  from `<p>`-row queries to description-list (`<dt>`/`<dd>`) queries; a new
  `country-detail-page.spec.ts` unit test covers the hero's layout geometry.
- **Dependencies**: none added — `MatCard`/`MatChip` are already in use.
- **Angular practices applied**: standalone component, `ChangeDetectionStrategy.
OnPush`, signal `input()` for the route param, `computed()` for derived
  display values, `linkedSignal` for the per-navigation flag-error reset,
  `afterRenderEffect` for focus management, `NgOptimizedImage` (`fill` mode) for
  the flag, native control flow (`@if`/`@for`), Angular Material `mat-card` and
  `mat-chip` over raw markup, Tailwind utilities for styling.
- **Accessibility**: must pass the e2e AXE audit at WCAG AA — the white hero text
  sits on a gradient scrim that must meet AA contrast; the `<h1>` keeps
  `tabindex="-1"` and receives focus on every navigation; the flag placeholder
  keeps `role="img"` with preserved `alt` text.
