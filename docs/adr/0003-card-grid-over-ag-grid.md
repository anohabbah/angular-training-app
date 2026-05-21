# Card grid for the Country list; ag-grid intentionally unused

The Country list is rendered as a responsive grid of Material cards (flag,
name, Region, capital, population), not as a data table. A Country list is a
visual, image-led browse experience, and a card grid is the conventional and
more mobile-friendly shape for it.

`ag-grid-angular` is installed in `package.json` but is **deliberately not
used** by this feature. It is kept for a planned later training exercise. A
future engineer should not treat the unused dependency as an oversight and wire
it into the Country list — the card grid is the intended presentation.

_Validated 2026-05-21 with a throwaway UI prototype that rendered all 250
countries as both a Material card grid and an ag-grid data table. The card grid
was the clear choice; ag-grid turned the page into a data table, the wrong shape
for an image-led browse._
