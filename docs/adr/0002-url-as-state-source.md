# URL as the source of truth for filter and detail state

The Filter values (name, Region, population min/max) sync to query params
(`?name=&region=&minPop=&maxPop=`), and the selected Country is a route param
(`/country/:cca3`). Every meaningful view — a filtered list or a specific
country — is therefore bookmarkable, shareable, and survives a refresh.

We chose this over in-memory-only state (resets on refresh) and over
`localStorage` persistence (survives refresh but isn't shareable and can
surprise users with stale filters). The cost is router↔store synchronisation
logic for the filter values. This is a deliberate, consistent stance: the URL
fully describes what the user is looking at.
