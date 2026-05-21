# Vitest browser mode for accessibility testing

Unit tests run in Vitest **browser mode** (a real browser provider), not the
default jsdom environment. The accessibility requirement is WCAG AA, which
includes color contrast and focus order — checks that need real layout and
rendering. jsdom computes neither, so an AXE run under jsdom can only verify
structure (roles, names, ARIA), never contrast. Browser mode lets a single
`toHaveNoViolations()` assertion cover structure _and_ contrast, so the AXE
check becomes an automated, regression-proof part of each component's test
rather than a manual browser pass.

The AXE run uses **`axe-core` directly** plus a small in-repo
`toHaveNoViolations` matcher (`src/test-setup.ts`), not the `vitest-axe`
wrapper. `vitest-axe`'s runner loads `axe-core` through `node:module`'s
`createRequire`, which does not exist in a browser, so it cannot run in
browser mode at all; its pre-release also disables every colour-contrast rule
by default — the exact opposite of this ADR's intent. Its only browser-safe
export is the result matcher, a ~20-line function shipped in a package buggy
enough to need workarounds (`export type *` in its public `.d.ts`, an empty
`extend-expect` entry). Calling `axe-core` directly is browser-native, keeps
colour-contrast rules enabled, and the matcher is cheaper to own than to
depend on. `axe-core` is declared as an explicit devDependency — it was
already present in the tree as a transitive dependency, so no new package
enters the lockfile; `vitest-axe` is not used.

The trade-off: browser-mode runs are slower than jsdom and require a browser
provider in the toolchain. Accepted — automated, complete a11y coverage is
worth more than test speed for a project where accessibility is a hard
requirement.
