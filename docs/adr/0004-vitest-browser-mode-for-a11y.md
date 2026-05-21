# Vitest browser mode for accessibility testing

Unit tests run in Vitest **browser mode** (a real browser provider), not the
default jsdom environment. The accessibility requirement is WCAG AA, which
includes color contrast and focus order — checks that need real layout and
rendering. jsdom computes neither, so `vitest-axe` under jsdom can only verify
structure (roles, names, ARIA), never contrast. Browser mode lets a single
`toHaveNoViolations()` assertion cover structure *and* contrast, so the AXE
check becomes an automated, regression-proof part of each component's test
rather than a manual browser pass.

The trade-off: browser-mode runs are slower than jsdom and require a browser
provider in the toolchain. Accepted — automated, complete a11y coverage is
worth more than test speed for a project where accessibility is a hard
requirement.
