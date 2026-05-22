# country-detail Specification

## Purpose

Defines the country detail page, including attribute display, bordering-country navigation, deep-link support, and error feedback.

## Requirements

### Requirement: Country detail display

The `/countries/:cca3` page SHALL display the standard attribute set for the
country identified by the route's `cca3` parameter, presented as a hero banner
with a consolidated details card.

#### Scenario: Detail page renders attributes

- **WHEN** the user navigates to `/countries/:cca3` for a country in the dataset
- **THEN** the page shows the country's flag, common and official name, region, subregion, capital, population, languages, and currencies
- **AND** `languages` is rendered as the comma-joined language names sorted alphabetically (e.g. "English, French")
- **AND** `currencies` is rendered as the comma-joined currency names sorted alphabetically, each followed by its symbol in parentheses when the currency has one (e.g. "Euro (€), US Dollar ($)"), and the name alone when it does not

#### Scenario: Country identity is presented as a hero banner

- **WHEN** the detail page renders a country
- **THEN** the country's common name is the page's level-1 heading, overlaid on the flag banner
- **AND** the official name is shown as a subtitle beneath the heading, within the same banner
- **AND** the region, subregion, capital, population, languages, and currencies are presented together as a labelled description list in a single card below the banner

#### Scenario: Flag image is optimized and accessible

- **WHEN** the detail page's flag image is rendered
- **THEN** it uses `NgOptimizedImage` in `fill` mode inside a full-width, fixed-height hero banner, sized to cover the banner (`object-fit: cover`)
- **AND** its `alt` text is the country's `flags.alt` when present, or `Flag of {common name}` when `flags.alt` is empty

#### Scenario: Flag image fails to load

- **WHEN** the detail page's flag image URL returns an error (e.g. HTTP 404)
- **THEN** a neutral placeholder is rendered filling the same hero banner, with the `alt` text preserved

#### Scenario: Optional attribute is absent

- **WHEN** the country legitimately lacks an optional attribute — no capital, no subregion, or no languages / currencies (an empty `{}`)
- **THEN** the page renders an explicit placeholder (such as "N/A") for that attribute rather than an empty space

#### Scenario: Hero layout meets accessibility standards

- **WHEN** the detail page is rendered in its loaded state
- **THEN** the white heading and subtitle text overlaid on the flag banner meet the WCAG AA contrast minimum against the banner's gradient scrim
- **AND** the page passes a full-page AXE audit at WCAG A/AA

### Requirement: Bordering country navigation

The detail page SHALL render each bordering country as an interactive chip labelled with the neighbour's common name, navigating to that country's detail page when activated.

#### Scenario: Borders resolved to names

- **WHEN** the country has one or more border `cca3` codes
- **THEN** each border is shown as a chip whose label is the bordering country's common name, resolved from the cached dataset
- **AND** any border code that does not resolve to a country in the dataset is omitted (no chip rendered); if no border code resolves, the page shows the "no bordering countries" state

#### Scenario: Navigating to a neighbour

- **WHEN** the user activates a bordering-country chip
- **THEN** the app navigates to `/countries/:cca3` for that neighbour
- **AND** the detail page re-renders for the neighbour even though the same component instance is reused (the `cca3` route param is a reactive signal `input()`)

#### Scenario: Country with no borders

- **WHEN** the country has no border codes
- **THEN** the page indicates that the country has no bordering countries

### Requirement: Deep-link support

The detail page SHALL load correctly when opened directly via its URL with no prior navigation.

#### Scenario: Direct deep-link with empty store

- **WHEN** the user opens `/countries/:cca3` directly and the store has not loaded
- **THEN** the page triggers the on-demand dataset load, shows a loading state, and renders the country once data is available

#### Scenario: Unknown country code

- **WHEN** the route's `cca3` does not match any country in the loaded dataset
- **THEN** the page shows an accessible "country not found" message

### Requirement: Detail page error feedback

The detail page SHALL reflect a dataset load failure with accessible feedback.

#### Scenario: Error panel with retry

- **WHEN** the dataset load fails while viewing a detail page
- **THEN** the page shows an error panel with `role="alert"` and a Retry button that re-invokes the store's load method
