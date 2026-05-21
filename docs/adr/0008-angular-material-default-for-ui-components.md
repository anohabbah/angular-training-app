# Angular Material as the default for UI components — supersedes ADR 0007

Angular Material is the default for UI components and interactive widgets in the
Country Explorer. When a component or control is needed, the order of preference
is: **an Angular Material component → a native HTML element → an `@angular/aria`
primitive**. Hand-written `role`/`aria-*` attributes plus keyboard handlers
remain rejected.

This reverses the priority set by ADR 0007. ADR 0007 made `@angular/aria` the
first choice for interactive widgets and deliberately kept Material out, because
Material imposes Material Design styling. We now weigh that differently:
Material's breadth, built-in accessibility, keyboard interaction, focus
management, and visual consistency across the app outweigh the styling cost.
`@angular/aria` drops to a last resort — reached only when a widget genuinely
cannot be built from a Material component or a native element, for example a
bespoke widget that must be Tailwind-styled in a way Material's theming cannot
accommodate. It stays a pinned dependency (`@angular/aria@22.0.0-rc.1`) for that
case.

This coexists with the Tailwind-for-styling convention as follows. Material
components are styled by the Material theme (`src/material-theme.scss`); we do
not Tailwind-restyle their internals. Tailwind utilities remain the tool for
layout, spacing, positioning, and any native markup we own; custom CSS is still
the last resort, written only when no utility covers the need. The accepted
trade-off — the very thing ADR 0007 was protecting against — is that Material
components carry Material Design's look: the app's visual design is
Material-themed, not fully bespoke. Under this ADR that is intended, not an
oversight.

Concretely: new form controls use `mat-form-field`/`matInput`, `mat-select`,
`mat-checkbox` and the like; menus use `mat-menu`; buttons use Material's button.
The region filter — a native `<select>` under ADR 0007 — may now be a
`mat-select`. Native HTML stays correct where Material has no equivalent or adds
nothing: headings, paragraphs, list structure (`<ul>`/`<li>`), and plain links.

For OpenSpec artifacts: a proposal or design that introduces an interactive
widget or control MUST name the Material component it uses (e.g. "a `mat-select`
region filter", "a `mat-menu`"), or name the native element or `@angular/aria`
primitive when Material does not fit — following the preference order above.

_Decided 2026-05-21, superseding ADR 0007._
