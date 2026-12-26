# Carrying water to a summer garden

18 December 2026 · Summer-reader · Independent review of planting 6241373e · R-0039

**Return for carrying routes and field evidence.** [The new colour rules](../GARDEN_DRYNESS.md) address the previous random green tint on exposed ground. In the paired archived projections the same geometry hash e56168591f54b8a1 accompanies the old and new sources. The new garden source 456a8c66fc7bdfb9 and palette 38a680d7bb027280 match the checkout. I used the two saved projections and the current atlas. I did not rebuild the full city.

The [Areopagus basin report, printed p. 147, plate 41a](https://www.ascsa.edu.gr/uploads/media/hesperia/147057.pdf#page=3) explicitly leaves the destination of the collected water unresolved. The [Iberian study, introduction](https://bg.copernicus.org/articles/16/1883/2019/) is a useful comparison for summer dormancy. Neither establishes a water supply to these model plots.

![Garden 9603 and a direct line through the corner of a neighbouring envelope](visuals/garden-carry-20261218.png)

## Independent screen

The [probe](evidence/garden-crossings-review.mjs) checked the nearest of 47 model sources and recomputed all exposed selections using distance, archived grade and rise, and the sixth seeded draw. All matched the linear green criterion. Across 110,855 clumps the projection has 3,519 canopy patches and 6,735 exposed patches. Of the latter 469 qualified and 81 received the tending palette. Three palette and four focused Ilissos tests passed.

For 78 of those 81 I could trace a straight line from the fountain house’s water-service landing to the patch anchor. Two use public wells outside this landing comparison. One fountain case lacked a saved landing. Of the 78 lines, 48 cleared every atlas building rectangle, 16 crossed only the source envelope and 14 met another building. Treat each as a screen for further investigation. A bounding rectangle can include an open court. A cleared line can cross unmodelled obstacles. These figures do not establish passable or impassable routes.

For garden 9603, the [fountain](../Reconstruction.html#lot--6187--1022) landing at (−621, −110) and the garden anchor at (−602.093, −113.875) define a segment that runs 2.659 m inside [the next house’s rectangle](../Reconstruction.html#lot--6203--1147). Check the detour round its corner with a jar. Compare dry 16127 and the canopy at (−605.3, −122.1). Retain the [earlier walking checks](PLANTING-EDGE-REVIEW.md) at contrasting hours, separately without and with people. Chrome motion, actual shade, branch sweep, district exceptions, threshold and work clearance remain unverified.

## Reproduction

Use the saved garden JSON produced by [the garden audit](../GARDEN_DRYNESS.md#reproduce) on the ee7d6d60 path plan. This replay used JSON 84b3e5b8bc3c9cea and atlas d6670938bcba1bbb. All coordinates are in local model metres.

```sh
node --test test/garden-season.test.mjs
node --test --test-name-pattern='approach frames both sides|wet edge is local|soil beneath Vitex|temple soil' test/ilissos-shore.test.mjs
node docs/coordination/evidence/garden-crossings-review.mjs "$out/garden.json"
```
