# country-data Specification

## Purpose

Defines the data layer that fetches, validates, caches, and exposes the country dataset as the single source of truth for all features.

## Requirements

### Requirement: On-demand dataset load

The system SHALL fetch the full country dataset from the restcountries.com v3.1 API exactly once per application session, on demand, and SHALL serve it from the `CountriesStore` as the single source of truth for all features.

#### Scenario: First consumer triggers the fetch

- **WHEN** any route (list or detail) first needs country data and the store has not yet loaded
- **THEN** the store issues one HTTP request to the `/all` endpoint with an explicit `fields=` query parameter covering the standard attribute set

#### Scenario: Subsequent consumers reuse cached data

- **WHEN** a second route needs country data after a successful load
- **THEN** the store serves the already-loaded data without issuing another HTTP request

#### Scenario: Endpoint requires an explicit field set

- **WHEN** the dataset request is built
- **THEN** it MUST include a `fields=` query parameter, because the `/all` endpoint returns HTTP 400 when none is supplied

### Requirement: Runtime validation of country records

The system SHALL validate every country record from the API against a Zod schema, dropping records that fail validation and loading the valid remainder.

#### Scenario: Valid records load

- **WHEN** the API response is received and all records satisfy the Zod schema
- **THEN** every record is parsed into a typed `Country` and stored

#### Scenario: Invalid record is dropped

- **WHEN** one or more records fail Zod `safeParse`
- **THEN** the failing records are excluded, the valid records are still loaded, and the count of dropped records is logged via `console.warn`

#### Scenario: Legitimately-incomplete record is kept

- **WHEN** a record omits an optional field that real countries genuinely lack — `capital`, `subregion`, `borders`, `languages`, `currencies`, or flag alt text
- **THEN** the record passes validation, the missing field is defaulted (empty array, empty string, or empty object), and the record is NOT counted as dropped

Only `name.common`, `name.official`, `cca3`, `flags` (`svg` or `png`), `region`, and `population` are required; a record is dropped only when one of those is missing or malformed.

### Requirement: Loading and error state

The `CountriesStore` SHALL expose observable loading and error state so consuming pages can render accessible feedback.

#### Scenario: Loading in progress

- **WHEN** the dataset request is in flight
- **THEN** the store's `loading` state is `true` and `error` is empty

#### Scenario: Request fails

- **WHEN** the dataset request fails (network error or non-2xx response)
- **THEN** the store's `loading` state is `false` and `error` holds a non-empty message

#### Scenario: Retry after failure

- **WHEN** a consumer invokes the store's load method again after a failed load
- **THEN** the store clears the error, sets `loading` to `true`, and re-issues the request
