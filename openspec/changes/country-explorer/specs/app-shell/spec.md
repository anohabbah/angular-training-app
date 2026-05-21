## ADDED Requirements

### Requirement: Lazy-loaded feature routes

The application SHALL define routes for the list and detail pages, each loaded lazily as a standalone component.

#### Scenario: Default route redirects to the list

- **WHEN** the user navigates to the application root (`''`)
- **THEN** the router redirects to `/countries`

#### Scenario: List route

- **WHEN** the user navigates to `/countries`
- **THEN** the router lazily loads and displays the list page component

#### Scenario: Detail route

- **WHEN** the user navigates to `/country/:cca3`
- **THEN** the router lazily loads and displays the detail page component for the given `cca3`

### Requirement: HttpClient availability

The application SHALL provide `HttpClient` at the application root so the data layer can issue requests.

#### Scenario: HttpClient is provided

- **WHEN** the application bootstraps
- **THEN** `HttpClient` is available for injection by the data layer

### Requirement: Shell cleanup

The application shell SHALL present only a toolbar and the routed content, with the unused scaffolded navigation removed.

#### Scenario: Sidenav and menu button removed

- **WHEN** the application shell renders
- **THEN** it contains a toolbar titled "Country Explorer" and a router outlet, and no longer contains a `mat-sidenav`, a toolbar menu button, or `BreakpointObserver`/`isHandset$` logic
