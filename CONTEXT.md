# Country Explorer

A single-page Angular application for browsing, filtering, and inspecting the
world's countries. Data is sourced live from the public restcountries.com API.

## Language

**Country**:
The central entity. A sovereign or recognized territory identified by its
three-letter `cca3` code. The app works with a standard attribute set: common
and official name, `cca3` code, flag (with alt text), region, subregion,
capital, population, area, languages, currencies, and bordering countries.
_Avoid_: Nation, state, territory (use "Country" for all of them).

**Region**:
A top-level geographic grouping a Country belongs to (Africa, Americas, Asia,
Europe, Oceania, Antarctic). A Country has exactly one Region.
_Avoid_: Continent (the API's regions are not strictly continents).

**Bordering country**:
A Country that shares a land boundary with another, referenced by `cca3` code.
On the detail page each is shown as a chip that navigates to that Country's
detail page. A Country with no land borders (e.g. an island nation) has none.
_Avoid_: Neighbour, adjacent country.

**Filter**:
The composite of criteria that narrows the Country list: a name search, a
single Region, and a population range. The criteria combine with AND — a
Country is shown only if it satisfies every active criterion. The Filter is the
source of truth for which Countries appear in the list.
_Avoid_: Search, query (those name only the text-search part of the Filter).

**Filtered list**:
The list of Countries that satisfy the current Filter, ordered alphabetically
by common name. What the card grid renders.

## Example dialogue

> **Dev:** When you say "show countries in Europe", is Europe a Region or a
> Subregion?
>
> **Domain expert:** Region. Western Europe would be a Subregion — but we only
> filter by Region.
>
> **Dev:** And if I pick the Europe Region and type "ge" in the name search?
>
> **Domain expert:** Both apply together — you'd get Germany and Georgia only
> if Georgia counts as Region Europe. The Filter is everything ANDed.
>
> **Dev:** On Germany's detail page, France is a Bordering country. Clicking it?
>
> **Domain expert:** Navigates to France's detail page. Borders are Countries,
> so they're all reachable.
