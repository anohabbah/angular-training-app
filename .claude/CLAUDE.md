You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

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
- Tests run with Vitest via `pnpm test`.
- UI changes MUST include an accessibility check (AXE / WCAG AA).
