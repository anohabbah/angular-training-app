# country-list Specification

## Purpose

Defines the country list page, including the responsive card grid, card content and navigation, empty state, and loading/error feedback.

## Requirements

### Requirement: Country card grid

The `/countries` page SHALL render the filtered country list as a responsive grid of cards, ordered alphabetically by common name, with every filtered country rendered (no pagination or virtualization).

#### Scenario: Grid renders the filtered list

- **WHEN** the country dataset has loaded and a filter is applied (or no filter is active)
- **THEN** the page renders one card per country in the filtered list, sorted A–Z by common name

#### Scenario: Responsive layout

- **WHEN** the viewport width changes between handset, tablet, and desktop sizes
- **THEN** the card grid reflows its column count to fit the available width

### Requirement: Card content and navigation

Each country card SHALL display the country's flag, common name, region, capital, and population, and SHALL navigate to that country's detail page when activated.

#### Scenario: Card displays summary attributes

- **WHEN** a country card is rendered
- **THEN** it shows the flag image, common name, region, capital, and formatted population

#### Scenario: Flag image is optimized and accessible

- **WHEN** a card's flag image is rendered
- **THEN** it uses `NgOptimizedImage` in `fill` mode inside a fixed-size container with `object-fit: contain` and lazy loading
- **AND** its `alt` text is the country's `flags.alt` when present, or `Flag of {common name}` when `flags.alt` is empty

#### Scenario: Flag image fails to load

- **WHEN** a card's flag image URL returns an error (e.g. HTTP 404)
- **THEN** the card renders a neutral placeholder in the same fixed-size container, with no layout shift and the `alt` text preserved

#### Scenario: Activating a card opens the detail page

- **WHEN** the user clicks or presses Enter on a country card
- **THEN** the app navigates to `/countries/:cca3` for that country

### Requirement: Empty state

The `/countries` page SHALL show an accessible empty-state message when the filtered list contains no countries.

#### Scenario: Filter matches nothing

- **WHEN** the active filter excludes every country
- **THEN** the page shows a clear "no countries found" message instead of an empty grid

### Requirement: List page loading and error feedback

The `/countries` page SHALL reflect the store's loading and error state with accessible feedback.

#### Scenario: Loading indicator

- **WHEN** the dataset is still loading
- **THEN** the page shows a loading indicator announced via `aria-live`

#### Scenario: Error panel with retry

- **WHEN** the dataset load has failed
- **THEN** the page shows an error panel with `role="alert"` and a Retry button that re-invokes the store's load method
