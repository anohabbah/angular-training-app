## ADDED Requirements

### Requirement: Filter bar controls

The `/countries` page SHALL provide an inline filter bar, built as a reactive form, with a name search input, a single-select region dropdown, and a population range (minimum and maximum) input.

#### Scenario: Filter bar is rendered

- **WHEN** the list page is displayed
- **THEN** it shows a name search input, a region dropdown including an "All regions" option, and minimum/maximum population inputs

#### Scenario: Region options come from the dataset

- **WHEN** the country dataset has loaded
- **THEN** the region dropdown lists exactly the distinct regions present in the dataset

### Requirement: Name search filter

The system SHALL filter the country list by a case-insensitive substring match of the search text against each country's common name.

#### Scenario: Matching by partial name

- **WHEN** the user types text into the name search input
- **THEN** the list shows only countries whose common name contains that text, ignoring case

#### Scenario: Empty search text

- **WHEN** the name search input is empty
- **THEN** the name dimension excludes no countries

### Requirement: Region filter

The system SHALL filter the country list to a single selected region, or to all countries when "All regions" is selected.

#### Scenario: A region is selected

- **WHEN** the user selects a specific region
- **THEN** the list shows only countries in that region

#### Scenario: All regions selected

- **WHEN** "All regions" is selected
- **THEN** the region dimension excludes no countries

### Requirement: Population range filter

The system SHALL filter the country list to countries whose population falls within the entered minimum and maximum bounds; an empty bound is treated as unbounded.

#### Scenario: Both bounds set

- **WHEN** the user enters a minimum and a maximum population
- **THEN** the list shows only countries with population at or above the minimum and at or below the maximum

#### Scenario: One bound left empty

- **WHEN** only the minimum (or only the maximum) is entered
- **THEN** the missing bound imposes no limit on that side

### Requirement: AND-combined client-side filtering

The system SHALL combine the name, region, and population dimensions with AND, computing the filtered list client-side from the single cached dataset via `computed()` signals.

#### Scenario: Multiple dimensions active

- **WHEN** more than one filter dimension is active
- **THEN** a country appears in the list only if it satisfies every active dimension

#### Scenario: No extra requests when filtering

- **WHEN** any filter value changes
- **THEN** the filtered list updates without issuing any HTTP request

### Requirement: Filter state synced to URL

The system SHALL reflect the active filter values in the URL query parameters (`name`, `region`, `minPop`, `maxPop`) so a filtered view is bookmarkable, shareable, and survives a page refresh.

#### Scenario: Changing a filter updates the URL

- **WHEN** the user changes any filter value
- **THEN** the corresponding query parameter is updated, and cleared parameters are removed from the URL

#### Scenario: Loading a URL with filter parameters

- **WHEN** the user opens `/countries` with filter query parameters present
- **THEN** the filter bar is initialized from those parameters and the list is filtered accordingly

#### Scenario: Filter changes do not pollute browser history

- **WHEN** the user changes filter values and then presses the browser Back button
- **THEN** the browser leaves `/countries` rather than stepping back through each intermediate filter state (filter navigations replace the current history entry)
