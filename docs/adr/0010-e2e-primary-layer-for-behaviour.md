# e2e tests are the primary layer for behaviour; unit tests cover module contracts

Status: accepted

From 2026-05-22, behaviour described by an OpenSpec scenario is verified by an
**e2e test** (Playwright), not a unit test. A **unit test** (Vitest browser
mode) is written only for a module's own public contract that the app UI does
not exercise. The same behaviour is not tested at both layers.

This ADR is the single source of truth for the testing-layer policy.
`openspec/config.yaml` and `.claude/CLAUDE.md` point here.

## Context

The Country Explorer had only unit tests: colocated `src/**/*.spec.ts` files run
in Vitest browser mode, most of which render a single component in isolation and
assert app behaviour through it. From the app's point of view those tests are
coupled to implementation — "which component renders the population" is internal
structure; move it and the test breaks though behaviour is unchanged. The
`/tdd` skill names that the warning sign of a bad test: _"your test breaks when
you refactor, but behaviour hasn't changed."_ Playwright e2e was scaffolded but
unused. We decided to make e2e the primary behaviour layer.

## Decision

**Layer canon.** "e2e test" = the Playwright suite in `e2e/`. "unit test" = the
Vitest browser-mode suite (`src/**/*.spec.ts`). The unit suite stays in browser
mode (real Chromium, real Tailwind) — see the geometry carve-out and ADR-0004.
It must not be reverted to jsdom.

**Rule.**

1. An OpenSpec scenario — app behaviour the user sees and does — is verified by
   an **e2e test**.
2. A **unit test** is written only for a module's own public contract not
   exercised through the app UI: pure logic with many input permutations
   (`country.schema`, `CountryApiService`, the `CountriesStore` derived
   signals), or states impractical to trigger through the UI.
3. **Geometry carve-out.** Layout / responsive-geometry assertions (grid column
   reflow, filter-bar equal-width rows) stay in the unit suite — Vitest browser
   mode renders real Tailwind geometry far less brittly than Playwright viewport
   assertions.
4. No behaviour is tested at both layers.

**AXE.** Accessibility audits run in the e2e suite (`@axe-core/playwright`,
full-page, per meaningful page state), not per-component in the unit suite.
Full-page audits catch cross-component defects — duplicate landmarks, broken
heading order, page-wide focus order — that per-component audits structurally
cannot see. This amends ADR-0004.

## Consequences

- e2e against the third-party `restcountries.com` API is non-deterministic, so
  the e2e suite intercepts the network with Playwright `page.route()` and serves
  a dedicated fixture (`e2e/fixtures/`). The real `CountriesStore`, Zod
  validation and client-side filtering still run — it remains a genuine e2e test.
- Existing isolated-component unit tests whose behaviour the e2e suite now
  covers are retired. A unit test is deleted only after the e2e test that
  replaces its coverage is green.
- "unit test" in this project officially names a real-browser component test.
  Reverting it to jsdom breaks ADR-0004's colour-contrast checks and the
  geometry carve-out.
