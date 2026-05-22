## MODIFIED Requirements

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
