## ADDED Requirements

### Requirement: Filter bar presentation

The filter bar SHALL be presented within a single distinct card surface that
visually separates it from the country results below it. Its controls SHALL be
laid out in a horizontal row that wraps responsively: controls that share a row
SHALL each occupy an equal share of that row's width, and a control that wraps
onto a row by itself SHALL span the full width of that row.

#### Scenario: Filter bar is contained in a card

- **WHEN** the list page is displayed
- **THEN** the name search, region dropdown, and population inputs all appear
  inside one card surface that is visually distinct from the results below it

#### Scenario: Controls fill a shared row equally

- **WHEN** the viewport is wide enough for two or more filter controls to sit on
  the same row
- **THEN** each control on that row occupies an equal share of the row's width

#### Scenario: A control wrapping alone fills its row

- **WHEN** the viewport width forces a filter control to wrap onto a row of its
  own
- **THEN** that control spans the full width of its row

#### Scenario: Filter bar presentation meets accessibility standards

- **WHEN** the filter bar is rendered
- **THEN** it passes an automated AXE audit with no violations, meets WCAG AA
  (including colour contrast and visible focus), and every control remains
  reachable and operable by keyboard
