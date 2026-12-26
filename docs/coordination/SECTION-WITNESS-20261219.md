# From South Stoa I to the first cross walls

19 December 2026 UTC · section-witness for topography · [services](Board.html#services) · R-0039 acknowledged · H01–08 · summer 406 BCE

**The walk to the houses may be substantially longer than the game allows.** At two transverse wall junctions on the excavation drawing, I find 8.29 m more distance behind the stoa in the west and 8.99 m more in the east. This corroborates the [earlier source reading](SILL-HISTORY-20261219.md). It challenges any grade calculation that treats the current doorway stations as excavated. It does not establish where to put a door in 406. Keep the 13 m street tie and [existing location decisions](AREOPAGUS-LOCATE.md). This is a technical review for the owner, without a task verdict, field claim or change to the scene.

![Plot of the distances from the back of South Stoa I to the two cross walls and a nine metre sensitivity test](visuals/section-witness-20261219.png)

## Which wall is the reference?

In [Thompson 1959, pl. 16](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=22), the oblique southern edge of the row of square rooms belongs to South Stoa I. Ignore the nearly horizontal heavy South Stoa II wall, its fountain, later aqueduct and the north side of the rooms. The [restoration on pl. 17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=23) makes the distinction clear. The colonnade faces north, across the building from the street. [Thompson 1968, pp. 44–46 and figs. 2–3](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=9) gives 14.89 m overall depth and compares the road’s **height** with the colonnade stylobate. That elevation reference does not define a horizontal distance to a house. The later reading also supersedes the earlier claim for an original through stair.

The [model hall](../../src/arch/south-stoa.js) has an exterior rear face at 7.445 m south of the central axis. Its rear wall is 0.44 m thick. In the [street frame](../../src/city/district-streets.js), u is 10.5° south of east and v perpendicular uphill in plan, about (−306.35, −290.18) in world X,Z. The WGS84 origin is 37.9715° N, 23.7267° E. World metres run east, up, south. Varying the comparison datum from rear to middle or front adds 7.445 or 14.89 m **to both sets** of offsets. Comparing the plotted rear to the model centre alone would hide 7.445 m of the discrepancy.

| Distance perpendicular to rear, m | Street south edge | Proposed north face | First main cross wall | Cross wall minus game |
|---|---:|---:|---:|---:|
| West, game | 8.555 | 9.555 | 20.355 | — |
| West, pl. 16 | 5.85 | 20.48 | 28.64 | +8.29 |
| West, pl. 17 | 5.92 | 20.66 | 28.84 | +8.48 |
| East, game | 8.555 | 9.555 | 20.655 | — |
| East, pl. 16 | 5.82 | 18.43 | 29.64 | +8.99 |
| East, pl. 17 | 5.90 | 18.60 | 29.95 | +9.30 |

For the house readings I used the outside north corners and the centre of the transverse masonry at the two lane-side returns. The relevant western line is just north of the cobbled space. The eastern line runs below the court with the pit. The [model divisions](../../src/city/areopagus-block.js) also follow wall centres. The maximum difference from [sill-history’s readings](evidence/sill-history-plan.json) across the three features is 0.134 m. Decimals make repeat measurements comparable. They convey no archaeological precision.

## What survives a different reading?

- **Scale and rotation.** I used the native 2550 × 3300 scans, top-left pixels, right and down positive. The 20 m bars span 620.0 and 852.0 px. Inner column centres over nine and twelve spaces give 3.489 and 3.498 m per interval against 3.49 m in the 1968 report. The north edge to rear reads about 15.07 and 15.24 m. Forcing this convention to 14.89 m still leaves 7.82–8.64 m at the cross walls.
- **Projection.** The [probe](evidence/section-witness-20261219.mjs) fits the lower ink edge of the rear wall, skipping missing columns of pixels. With the optional original bitmap inputs it verifies the fit from 1,442 and 1,717 observations. It searches from 6 px below to 7 px above each seed line in the recorded ribbon. The rear angles are 13.27° and 12.83° down the page. For each feature, project its displacement onto the unit normal pointing down and left, then multiply by 20 divided by bar length. Measuring vertically on the page overstates the returns by 0.74–0.81 m. A deliberately adverse 6 px shift on each feature coordinate, 3% scale contraction and 0.5 m rear displacement toward the houses still leave at least 6.66 m. This tests tracing choices only.
- **Identity.** The next substantial western wall farther south would increase the difference to 14.38–14.81 m. The short partition farther north on the east side leaves only 5.27–5.32 m but stops inside the house. Neither looks like a better match to the full transverse line. The division into households and the age of each opening remain separate questions. [Thompson 1959, pp. 99–102](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=9) describes destruction toward the north, post-Persian reconstruction, uncertain annexes and a later western subdivision. Plate 16 mixes phases. Plate 17 is explicitly fourth century BCE. They share a draughtsman and excavation evidence.
- **Frontage.** The drawn north face spans 24.95 and 24.99 m, skewed about 4.72° to the stoa. Plate 17 marks 14 + 11 m there. The game uses 11 + 11 m and follows the stoa. [D. B. Thompson, Section Φ, 1958, pp. 1–2](https://www.agathe.gr/file?id=Agora%3AReport%3A1958%20%CE%A6&field=PDF&path=%2FAgora%2FPDFs%2FReports%2F1958%20%CE%A6.pdf#page=2) gives about 24.55 m between streets without secure measuring lines. The proposed intervening alley relies on stone packing measured from a modern street. Two cistern mouths were unexcavated. [Section Υ, 1958, p. 4](https://www.agathe.gr/file?id=Agora%3AReport%3A1958%20%CE%A5&field=PDF&path=%2FAgora%2FPDFs%2FReports%2F1958%20%CE%A5.pdf#page=4) allows space for other houses. Leave that frontage unresolved.

## Independent checks on the street

I measured both sides of each lane at the south edge of South Street. The u origin uses the east end of the rear face minus half the restored hall length of 80.47 m. The south edges in the table are perpendicular offsets from that rear face. The game’s nominal 6 m strip starts 2.555 m beyond the rear. A depicted street reaching the rear can have the same width and a different centre. [Thompson 1968, p. 57](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=22) gives variable width and multiple later interventions. These plotted edges cannot resolve the 406 margins.

| Drawing | West u | East u | Axis separation | South edge W / E, m |
|---|---:|---:|---:|---:|
| [1968 pl. 16, J. Travlos 1967](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=49) | −24.14 | +3.61 | 27.75 | 5.96 / 5.84 |
| [Shear 1984 fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3) | −23.83 | +3.62 | 27.45 | 5.95 / 6.06 |
| [Gadbery 1992 fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/148235.pdf#page=2) | −24.31 | +3.58 | 27.89 | 5.81 / 6.02 |
| Game | −22.50 | +2.50 | 25.00 | 8.555 / 8.555 |

Both later publications reproduce the Travlos 1970 restoration. Their street mouths are a check on the earlier projection. Their maps stop before they can fix the four houses. The first row uses a clockwise quarter turn of the native 2450 × 3325 scan, then an origin at (1220,1290). The other rows use native 2150 × 2875 and 2175 × 2950 scans with local origins (700,1610) and (700,1750). Scale bars are 40 m in 567 px and 100 m in 543 and 591 px respectively.

I also re-read ten centres on both complete native scans and used the [existing similarity transform](../../tools/map-registration.mjs). Hephaisteion, Tholos, Altar of the Twelve Gods, western enclosure and Southeast Fountain train the fit. The Royal and Zeus stoas, both council houses and South Stoa I remain withheld. The whole-page fits are **less stable** than the local rear offsets.

| Reading | Fitted / bar m per px | Rotation | Control / withheld RMS, m | South Stoa I minus game X,Z, m |
|---|---:|---:|---:|---:|
| Shear, native | 0.1809 / 0.1842 | +0.62° | 6.63 / 8.45 | −4.99, +1.06 |
| Gadbery, native | 0.1662 / 0.1692 | +0.78° | 6.56 / 8.59 | −5.17, +0.82 |
| [Earlier Shear](../ROAD_EVIDENCE.md#local-registration-experiment-for-the-agora) | 0.4731 / 0.4739 | −0.04° | 2.10 / 5.53 | −2.42, +1.01 |
| Earlier Gadbery | 0.4759 / 0.4831 | +0.04° | 1.60 / 5.15 | +3.64, +1.05 |

The old pairs reproduce their published fit. A fresh reading changes even the sign of one east offset. See also [the separate 122 dpi comparison](NIGHT-AUDIT-VALLEY-20261219.md). Neither fit justifies moving the district. A shared translation of the sheets cannot remove the local rear-to-wall gap. Preserve the earlier 12 m block and 13 m lane uncertainty estimates, without a confidence level.

## Consequence for the fixed steps

Both original JSON receipts reproduce byte for byte. I recomputed the [fixed-riser trial](PROVISION-SILLS-20261219.md) directly from the centre rays, using the difference from highest to lowest tread divided by the number of drops. The three limiting stylobate heights reproduce within 0.01 mm at 62.909 m touching the sill, 62.192 m for an 80 mm first rise throughout the landing and 62.122 m matching the centre riser. The northwest house governs all three.

Keep the street axis at v = 13 m and edge at 16 m. Hold each sill, flight, mouth offset relative to the stylobate, and transverse tilt fixed. With a 1% minimum ascent, each extra metre of approach **lowers** the limiting stylobate by 10 mm. A common 9 m sensitivity gives northwest and northeast runs of 16.95 and 13.10 m instead of 7.95 and 4.10 m. The matching stylobate falls to Y = 62.032 m and front cut increases to 3.462 m. The southern runs between doorways remain unchanged. No ancient vertical tie follows. A terrain-recomputed block has different floors and must be checked separately.

For the next joint review, register a surviving external junction, both lane edges and the wall returns against an excavation grid. Retest crossfall, steps, drainage, neighbours and both loaded approaches before using a profile. No original stair through the stoa, functional pipe, fourth-century gutter, extra house or dated sill follows from these observations.

## Reproduction

Working tree based on `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`. [Readings, input hashes and results](evidence/section-witness-20261219.json) · [original plot generator](evidence/section-witness-plot.mjs). PDF SHA-256 prefixes in publication order are `9a3b611ecb51`, `9cad635fc363`, `888b011e32ea` and `9c8d1701faa1`. ASCSA publications and field records were inspected for measurements. No scans are redistributed.

```sh
e=docs/coordination/evidence
node "$e/sill-history-plan.mjs" | cmp - "$e/sill-history-plan.json"
node "$e/provision-sills.mjs" | cmp - "$e/provision-sills-20261219.json"
node "$e/section-witness-20261219.mjs" | cmp - "$e/section-witness-20261219.json"
node "$e/section-witness-plot.mjs" | rsvg-convert > /tmp/section-witness-review.png
# Optional independent rear fit with a local copy of ASCSA 147341
pdfimages -f 22 -l 23 /tmp/sill-history-1959.pdf /tmp/section-witness-ink
node "$e/section-witness-20261219.mjs" /tmp/section-witness-ink | cmp - "$e/section-witness-20261219.json"
node tools/map-registration.mjs
node --test --test-concurrency=2 test/{agora-quarters,south-stoa,household-routes,reconstruction}.test.mjs
node tools/athens.mjs check
```
