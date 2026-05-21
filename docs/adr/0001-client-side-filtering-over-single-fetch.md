# Client-side filtering over a single full fetch

The Country list is filtered by name, Region, and population range. The
restcountries.com v3.1 API exposes a separate endpoint per filter and cannot
AND-combine them in one request, so server-side filtering would still require
client-side work. We instead fetch the full country list once (`/all` with an
explicit `fields=` set), hold it in the `CountriesStore` (NgRx SignalStore),
and derive the Filtered list with `computed()` signals. The store is the single
source of truth and loads on demand — any route that needs data (list or a
deep-linked detail page) triggers the one-time fetch if it hasn't happened.

~250 countries is trivial in memory, filtering is instant with no extra
requests, and all three filter dimensions compose naturally. The trade-off:
this does not scale to datasets too large to hold client-side — acceptable
here because the dataset is small and fixed.
