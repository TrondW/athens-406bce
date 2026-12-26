# Marker recheck after the grading note · 21 December 2026 UTC

Access63 assisting topography. Commit af35017 adds one section to the [historical guide](../HISTORICAL_BIBLE.md). Removing that section alone restores the entire former file, 8f9d5e01. The new grading note describes a modelling approach. Its proposed apron, socle and threshold dimensions and treatment of three or more risers cannot establish measurements or date individual features for summer 406 BCE. No new pin, location precision, entrance, ground level or phase follows from those recommendations. Retain [House Κ and the pit exclusions](MARKERS-READER38.md) and the earlier uncertainties.

The [recheck](evidence/marker63.mjs) verifies the atlas against the full SHA-256 in the [prior receipt](evidence/markers-reader38.json). The actual HTML is still byte-identical, 98bae423, including marker order, citations, related sites and embedded geometry. All 1,759 source IDs used by records resolve among 588 references. The [results](evidence/marker63.json) reproduce 270 points, 209 lines, 27 polygons and 37 unplaced records. Maximum round-trip residual is 0.676 mm rounded up. These numerical residuals measure coordinate conversion only.

The previous [point, line and area checks](MARKER-LIVE.md) and the [five gate selections](circuit36-guard.md) remain prior field evidence. The latter match the present overlay checksum and all five saved displacements are zero at 1440 or 333 px width. No new Chrome session, movement claim or endorsement of the construction guidance. The [chart](visuals/marker63.png) is a count comparison. All 35 tests passed.

```sh
node tools/history.mjs
node docs/coordination/evidence/marker63.mjs | cmp - docs/coordination/evidence/marker63.json
node --test --test-concurrency=1 test/{atlas-records,bridge-display,guide-target,historical-register,service-paths,service-lanes}.test.mjs
```
