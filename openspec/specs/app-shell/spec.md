# app-shell Specification

## Purpose

Defines the application shell, routing configuration, and cross-cutting navigation behaviour for the Country Explorer.

## Requirements

### Requirement: Lazy-loaded feature routes

The application SHALL define routes for the list and detail pages as a child-route file nested under the `countries` path, each loaded lazily as a standalone component.

#### Scenario: Default route redirects to the list

- **WHEN** the user navigates to the application root (`''`)
- **THEN** the router redirects to `/countries`

#### Scenario: List route

- **WHEN** the user navigates to `/countries`
- **THEN** the router lazily loads and displays the list page component

#### Scenario: Detail route

- **WHEN** the user navigates to `/countries/:cca3`
- **THEN** the router lazily loads and displays the detail page component for the given `cca3`

### Requirement: HttpClient availability

The application SHALL provide `HttpClient` at the application root so the data layer can issue requests.

#### Scenario: HttpClient is provided

- **WHEN** the application bootstraps
- **THEN** `HttpClient` is available for injection by the data layer

### Requirement: Router component-input binding

The application SHALL enable router component-input binding so route parameters and query parameters bind directly to component `input()`s.

#### Scenario: Component input binding is enabled

- **WHEN** the application configures the router
- **THEN** `provideRouter()` includes `withComponentInputBinding()`, making the detail page's `cca3` route parameter and the list page's filter query parameters available as reactive component `input()`s

### Requirement: Shell cleanup

The application shell SHALL present only a toolbar and the routed content, with the unused scaffolded navigation removed.

#### Scenario: Sidenav and menu button removed

- **WHEN** the application shell renders
- **THEN** it contains a toolbar titled "Country Explorer" and a router outlet, and no longer contains a `mat-sidenav`, a toolbar menu button, or `BreakpointObserver`/`isHandset$` logic

### Requirement: Focus management on navigation

On every route activation the application SHALL move keyboard focus to the routed page's `<h1>` heading, so screen-reader users are notified that the page changed and keyboard users resume from the start of the new content rather than from `<body>`.

#### Scenario: Focus moves on list navigation

- **WHEN** the user navigates to `/countries`
- **THEN** keyboard focus moves to the list page's `<h1>` ("Countries"), which is programmatically focusable via `tabindex="-1"`

#### Scenario: Focus moves on detail navigation

- **WHEN** the user navigates to `/countries/:cca3`
- **THEN** keyboard focus moves to the detail page's `<h1>` (the country's common name), which is programmatically focusable via `tabindex="-1"`

#### Scenario: Focus moves on border-to-border navigation

- **WHEN** the user activates a bordering-country chip and the detail page component instance is reused for the neighbour
- **THEN** keyboard focus still moves to the `<h1>` for the newly displayed country
