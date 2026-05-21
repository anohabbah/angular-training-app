# Angular Aria for headless interactive widgets

> **Superseded by [ADR 0008](0008-angular-material-default-for-ui-components.md)
> on 2026-05-21.** Angular Material is now the default for UI components and
> interactive widgets; `@angular/aria` is a last resort, not the first choice.
> The decision below is kept for history. Its rejection of hand-rolled
> `role`/`aria-*` attributes still holds.

Interactive widgets that go beyond a native HTML control need full WAI-ARIA
behaviour — keyboard interaction, focus management, roving tabindex,
ARIA-attribute state, screen-reader semantics. We use `@angular/aria`
(`@angular/aria@22.0.0-rc.1`, already a dependency) for these patterns:
combobox/autocomplete, listbox, tabs, accordion, menu/menubar, toolbar,
tree, and grid. Its directives are headless — they own the accessibility
logic and toggle the `aria-*` attributes; we own the markup and the Tailwind
styling, targeting those attributes (`[aria-expanded]`, `[aria-selected]`, …)
in CSS.

Native HTML stays the first choice. Where a native element exists and fits,
it ships the best accessibility for free and we use it — the Country Explorer
region filter is a native `<select>` (design.md) and should not be rebuilt as
an `ngCombobox` without a concrete reason (custom filtering, or styling a
native control cannot reach).

Hand-writing `role` and `aria-*` attributes plus keyboard handlers was the
alternative — rejected. Each of these patterns is a well-specified,
easy-to-get-subtly-wrong authoring pattern, and our automated check
(`vitest-axe`, ADR-0004) verifies structure and colour contrast but not
keyboard semantics: a hand-rolled menu can pass AXE and still trap or
mis-order focus. `@angular/aria` implements the pattern once, correctly.
Angular Material was the other alternative — also accessible, but it imposes
Material Design styling; `@angular/aria` is the choice when a widget must be
styled with Tailwind to match the app.

For OpenSpec artifacts: a proposal or design that introduces an interactive
widget MUST name the `@angular/aria` primitive (e.g. "an `ngCombobox`
autocomplete", "an `ngTabs` panel") rather than "a custom dropdown with ARIA
attributes". Note the terminology trap — `aria-live`, `role="alert"` and
"ARIA attributes" in the existing `country-explorer` artifacts are plain HTML
attributes on otherwise-native markup, _not_ this package; the two are easy
to conflate.

`@angular/aria` is currently a release candidate (`22.0.0-rc.1`). Keep the
version pinned and expect possible API changes before the stable release.
