You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## Commands

This is a **pnpm + Angular CLI** project. Every command runs through `pnpm` and the Angular builders. The `NEVER` column lists the exact wrong forms to avoid — do not pattern-match your way into them (e.g. "Vitest" → the `vitest` CLI, "TypeScript" → `tsc`).

| Need                       | Use                                                           | NEVER                                    | Why                                                                                                                                                                                                                                                                                                                                       |
| -------------------------- | ------------------------------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Run the test suite         | `pnpm test`                                                   | `npx vitest`, `vitest`, `npx vitest run` | Tests run through the `@angular/build:unit-test` builder (Vitest + chromium browser mode). The bare `vitest` CLI does not load the Angular build pipeline and will not work.                                                                                                                                                              |
| Run one spec (TDD loop)    | `pnpm test --include <path/to/file.spec.ts> --coverage=false` | `npx vitest <file>`                      | `--include` accepts a file path; `--coverage=false` skips the coverage pass `angular.json` forces on, for a faster red-green loop.                                                                                                                                                                                                        |
| Run specs by test name     | `pnpm test --filter '<regex>'`                                | —                                        | Matches suite/test names, e.g. `--filter '^CountryTable'`.                                                                                                                                                                                                                                                                                |
| Type-check / build         | `pnpm build`                                                  | `tsc`, `npx tsc`, `npx ng build`         | `pnpm build` (→ `ng build`) is the only real type **and template** check. `tsc` cannot see Angular templates, so it misses template type errors — there is no faster `tsc --noEmit` shortcut.                                                                                                                                             |
| Run the dev server         | `ng serve --port <probed port ≥ 4300>` (see below)            | `npx ng serve`, bare `ng serve`          | `npx` ignores the pnpm lockfile; bare `ng serve` binds 4200 and collides with parallel agents.                                                                                                                                                                                                                                            |
| Run the e2e tests          | `pnpm e2e --port <probed port ≥ 4300>`                        | `npx playwright test`, `playwright test` | `pnpm e2e` (→ `ng e2e`) builds, serves the app, then runs Playwright (chromium) against it. The bare `playwright` CLI skips the Angular build/serve, so tests hit nothing. `ng e2e` serves on 4200 by default; pass `--port` to avoid colliding with parallel agents. Needs the chromium binary: `pnpm exec playwright install chromium`. |
| Add a dependency           | `pnpm add <pkg>`                                              | `npm install`, `yarn add`                | `npm`/`yarn` write a competing lockfile beside `pnpm-lock.yaml`.                                                                                                                                                                                                                                                                          |
| One-off tool not installed | `pnpm dlx <tool>`                                             | `npx <tool>`                             | `pnpm dlx` is the pnpm equivalent of `npx`.                                                                                                                                                                                                                                                                                               |

**Rules for every agent, including Task-dispatched subagents:**

- **pnpm only.** Never `npm` or `yarn` — the package manager is pinned (`pnpm@10.32.1`).
- **Never pass `--watch`** in an agent shell — it hangs forever. `pnpm test` is one-shot by default in non-TTY shells; leave it that way.
- **Dev server = background + teardown.** Per-task verification is `pnpm test` + `pnpm build` (both portless). Only start `ng serve` when a live app is genuinely needed: probe for a free port at/above 4300, start it as a background process so you know the port, then **kill it before you finish** — no leaked node servers:
  ```bash
  port=4300; while lsof -i :$port >/dev/null 2>&1; do port=$((port+1)); done
  ng serve --port $port   # run in background; you now know $port; kill on exit
  ```
- **Do not run `oxfmt` or `oxlint` manually, and do not hand-format code.** The `.husky/pre-commit` hook runs `oxfmt --write` + `oxlint --fix` on staged files. Write code roughly in style and let the hook normalize it. If a commit fails on an unfixable `oxlint` correctness error, the hook surfaces it — fix it then.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.
- Prefer Angular Material components over raw HTML elements when a Material equivalent exists (e.g. `mat-form-field` with `matInput`, `mat-select`, `mat-checkbox`, `mat-menu`, `matButton`). Material components ship built-in accessibility, keyboard support, and theme integration. Use a native HTML element only when Material has no equivalent; use `@angular/aria` primitives only when neither a Material component nor a native element fits.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

### Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `computed()` for derived state
- Set `changeDetection: ChangeDetectionStrategy.OnPush` in `@Component` decorator
- Prefer inline templates for small components
- Prefer Signal Forms (`@angular/forms/signals`) for new forms on Angular 21+; use Reactive forms for complex or legacy forms; do NOT use Template-driven forms
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- Prefer Tailwind CSS utility classes for styling. Only write custom CSS — a component `styles`/`styleUrl` or an inline `style` — when no utility class covers the need.
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Use the `providedIn: 'root'` option for singleton services
- Use the `inject()` function instead of constructor injection

## Testing

- Follow test-driven development (red-green-refactor) for every feature and bugfix: write a failing test first, watch it fail, make it pass with the minimal change, then refactor. Use the `tdd` skill.
- Run tests with the commands in the **Commands** section above — `pnpm test`, never the bare `vitest` CLI.
- UI changes MUST include an accessibility check (AXE / WCAG AA).
- Behaviour is tested with e2e tests (Playwright, `e2e/`); unit tests (Vitest browser mode, `src/**/*.spec.ts`) cover only a module's public contract not exercised through the UI, plus layout/responsive-geometry. No behaviour is tested at both layers. See `docs/adr/0010-e2e-primary-layer-for-behaviour.md`.
