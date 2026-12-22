# The early G–J alley · local construction limits

20 December 2026 Pacific · routes33 · agora-ne-alley/plan · working files over 87fd175 · summer 406 BCE

**Plan only the local relationship of the early wall, western gutter and passage.** Keep the [approved 34 m search area](SURVEY33.md) at X −257, Z −208 as a label. Leave the street graph, building footprints, terrain, collisions, water and vegetation unchanged. [Plan data](evidence/alleyplan33.json) separates the reported features, a dimensioned trial, unknowns and later comparison. Unknown elevations stay null.

![Local section and conditional separation readings](visuals/alleyplan33.png)

## Surviving evidence and drawing control

[Section Ω, p. 22](https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-25) places J below the northeast part of Roman House H. The north and east polygonal masonry and lots Ω 511 and 517 help date J. [P. 23](https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-26) identifies the earlier north–south passage under the eastern peristyle aisle, a curved stone gutter on its west and an estimated width of 2.20 m. No early road metal was found. [P. 24](https://www.agathe.gr/id/agora/reportpage/1971-%CE%A9-27) relates it to fifth-century G and J. Keep the Q20/Q21 discrepancy and the possibility that the passage postdates the earliest house floors. [The dating verdict](ALLEYJUDGE31.md) allows a probable trace without assuming occupation in the target summer.

[Shear 1973, pp. 151–152](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=32) places the early gutter beside a wall remnant beneath the central court. I tested the curved band south of the round feature under grid C against the longer eastern band near J in [fig. 5, p. 149](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=29). The western candidate adjoins short dark wall fragments west of it near crop rows 410 and 520. These are reading aids on a mixed-period drawing. Neither the identity of each stroke nor the choice of corresponding edges is secure. Stop at the interrupted linework. Do not reconstruct the entire band as surviving gutter.

Render PDF p. 29 with Poppler at 3750 px page height. Pixel axes run right and down from the upper left. The 20 m bar spans approximately x 841–1899. The [previous reading](ALLEY33.md) of J scaled to this height spans about 666 px or 12.59 m, consistent with 12.60 m. To inspect the four cuts, crop from (1090,935) at 780 × 1310 px. The plan data records the ink limits in crop coordinates.

| Full page row | West candidate x, crop px | East candidate x, crop px | Midpoint difference, m | Nearest to farthest ink, m |
|---:|---:|---:|---:|---:|
| 1185 | 228–266 | 624–662 | 7.49 | 6.77–8.20 |
| 1270 | 205–242 | 635–673 | 8.14 | 7.43–8.85 |
| 1348 | 203–238 | 642–677 | 8.30 | 7.64–8.96 |
| 1479 | 214–251 | 655–689 | 8.31 | 7.64–8.98 |

Only the first interval contains exactly 7 m. These are horizontal image spans, without allowance for curvature, stroke selection or a different definition of the road line. They neither refute the approximate shift nor support using it to set out two kerbs. The roughly 7 m change, the expanded G, 2.50 m lane, 0.55 m poros gutter and branches south of J belong to the later realignment. Exclude them and all doors restored on [fig. 4](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=28).

## Section and access constraints

- **West.** Use x = 0 as a transverse reference at the western margin on the G side. Show the gutter in stone beside the surviving wall indication. The drawn curve is schematic. No specific stone type, thickness, cuts, mortar, invert, bed, footing projection or wall elevation follows. Avoid transferring J's north and east masonry to this edge.
- **East.** Show x ≈ +2.20 m as a broken dimension line toward J. No surveyed east kerb, threshold or entrance follows. The report leaves open whether the gutter counts toward the width. No longitudinal origin, measured length, absolute bearing or continuation to Upper South Road or F088. Do not create an artificial end wall.
- **Grade and drainage.** Leave paving, slope, crossfall, steps and both end levels unassigned. No established input or outlet. No active flow, irrigation, bridge or junction. Neither the [comparative materials](../DOMESTIC_MATERIALS.md) nor another Areopagus lane supplies the missing surface. Hold a finite section until surveyed wall bases, gutter boundaries, bed levels and a supported surface profile are available.
- **Passage.** If the estimated 2.20 m includes edge losses, a single 0.84 m walker leaves 1.36 m for all obstructions, two leave 0.52 m and two with 0.10 m drift on each side leave 0.12 m. Even the later 0.55 m gutter would exceed the two-person allowance if treated as impassable. This sensitivity does not supply the early gutter width. No household door, customer or supplier route, passing, loaded access or cart clearance is approved.

The [location replay](evidence/survey33.test.mjs) confirms a 71 mm static capsule displacement against procedural infill at the marker. Current Y 78.555 m is model terrain only. The [paired house gap](NE-TERRACE-LOCATE.md) remains disputed. Seek PD 2114, surveyed grid controls and contemporary levels before world fitting. Recheck the two sides, foundations and supporting soil, water outlet, finished widths, adjoining plots and both approaches in matched live Chrome with separate architecture and inhabited walks. No model, field or access acceptance here.

## Replay

All 30 tests passed. [Tests](evidence/alleyplan33.test.mjs) check source reading arithmetic, absence of invented placements and width sensitivity. [Plot](evidence/alleyplan33-plot.py) uses the local data. Recheck stroke identification against the cited original. The principal publication SHA-256 is recorded in the data.

```sh
node --test --test-concurrency=1 docs/coordination/evidence/{alleyplan33,alley33,survey33}.test.mjs test/{agora-quarters,reconstruction,historical-register}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```
