# One opening, three possible centres, two ways around the post

19 December 2026 UTC · services · R-0039 · court-shade for topography. Isolated CPU experiment. [Sources and measurements](court-shade-sources-20261219.md) · [plan](../visuals/court-shade-site-20261219.png) · [coordinates, sweeps and masks](court-shade-site-20261219.json) · [script](court-shade-site.mjs) · [checks](court-shade-check.test.mjs)

## The fitted house is closed

Instantiate [the four houses](../../../src/city/areopagus-block.js) with the loaded terrain, as in [the neighbourhood builder](../../../src/city/athens_neighborhoods.js). No addition to scene, nav, population, survey or bake. In local (x, z) metres increasing east along the block and uphill, the northeast house occupies [11, 22] × [0, 11.1]. Floor datum 65.133803 m, block yaw −10.5°. Its court lies at [14.20, 19.10] × [3.50, 8.05]. The single porch post at (14.20, 5.775) has a 0.43 m square base, a 0.215 m square timber and a beam above. The builder supplies these sections, four roof slopes, cobble patch, herbs, door and partitions. Thompson supports the west porch and single central support, without those fitted dimensions, surfaces or the exact entrance.

* The [walker](../../../src/core/walker_controller.js) uses radius 0.42 m and height 1.72 m. Populate [the collision world](../../../src/core/collision_world.js) with the four north footprints. At z 3.10, x 22.70, 22.10 and 21.78 the displaced distances are 0, 0.32 and 0.64 m at floor +0.065. At the east court start and porch endpoint the footprint rejects the walker by 4.02 and 2.62 m. These are isolated footprint probes. The installed stair reaches a **closed** door, as separately covered by [agora-quarters.test.mjs](../../../test/agora-quarters.test.mjs).
* Two-sided horizontal rays at 1 m find about 0.818 m between jambs of each inner east, north and south opening. A 0.84 m wide box contacts timber, a 0.76 m control clears at all three. The outer door stops both. These are visible mesh tests independent of the collision footprint. No tested route implies public access. The plate 17 north gap is a different entrance hypothesis.
* All following trials start **inside**, clear of the east jamb. A 0.84 m wide swept square from 0.04 to 1.75 m above datum is a conservative horizontal proxy, not an animated body. Each straight axial leg and corner checks the entire swept box against the actual triangles. Count herb contacts separately. Centreline rays every ≤1 cm check earth and cobbles against the refined [core terrain](../../../src/world/house-terraces.js) via [terrainSurface](../../../src/world/ground-dressing.js). On the two main bypasses the highest support is under 27 mm above datum, and the soil lies at least 0.238 m below the floor surface. The 4 cm lower cutoff treats low cobbles as tread. No continuous foot or balance simulation is implied.

## An optional planted surface

Use the inclined opening from plate 16 at 5° to local x. Extend each side by 0.35 m as a conservative no-step trial, forming a rotated 2.00 × 1.52 m reserve. The field report’s 0.25–0.35 m refers to lining thickness. Whether this edge was exposed or walkable remains unknown. Compare 0.25 m and only the interior. The reserve denotes a **filled planting bed** in a hypothetical alternative. There is no open hole. The unaltered baseline has a continuous surface.

The trial cylinder of radius 0.06 m rises to a solid ellipsoid centred 2.43 m above datum, radii 0.95, 0.37, 0.85 m along x, height and z. Lowest canopy 2.06 m. These are deliberately small invented dimensions, with neither a species nor assumed year of growth. Test contact by transforming structural triangles to unit-sphere coordinates and measuring their nearest point. Transform those near the lining to its own frame for a box check from 0.04 to 0.42 m. At nominal A, B and C the reserve and small crown clear the shell. An oversized 2.35 × 0.85 × 2.20 m radii control intersects plaster and timber in all three and clay roofing at A and B. All three nominal stems meet the actual cobbles below 4 cm. No drop-in placement works.

| Test in a 27 × 18 sample of the rotated interior | A · shared wall | B · post | C · search area |
| --- | ---: | ---: | ---: |
| Centre (x, z) | 15.88, 5.02 | 16.90, 6.49 | 16.70, 5.90 |
| Raised stone samples / 486 | 288 | 253 | 260 |
| Terrain above assumed bottom / 486 | 0 | 486 | 354 |
| Terrain minus datum − 0.60 m bottom, m | −0.309 to −0.051 | +0.022 to +0.280 | −0.093 to +0.164 |

The last row subtracts **(floor datum − 0.60 m)** from the terrain. The floor is a box only 0.28 m thick. Simply cutting a hole here would meet different combinations of empty volume and terrain. Soil, continuous sides, support and floor joins would require a separate design even for an approved alternate. This is a rendering constraint. It says nothing about actual ancient soil.

## The path changes sides

Straight travel along z 5.775 strikes the base and shaft. Both alternatives below reach the porch at (13.20, 4.75) from (18.40, 4.40). For north, turn across at z 4.75. For south, go to z 6.95, cross to x 13.20, then return to the endpoint. The conservative reserve tests use separating axes between each swept box and the bed, taking the smallest leg margin. Positive means separation along at least one axis on every leg. This is a lower bound on horizontal clearance where positive.

| 0.84 m wide path | A · shared wall | B · post | C · search area |
| --- | ---: | ---: | ---: |
| North | overlaps interior | ≥0.479 m | overlaps lining |
| South | ≥0.669 m | overlaps interior | overlaps lining |
| Crossing z sampled clear at 5°, with herbs excluded | 6.42–6.96 | 4.50–5.12 | 4.50–4.62 |
| Also clear at −10°, 0°, 10°, 20° | 6.50–6.96 | 4.50–5.00 | none |

The search uses 171 parallel choices every 0.02 m from z 4.10 to 7.50, with fixed end legs. With no reserve, the structure alone admits 4.10–5.12 and 6.42–7.44. Avoiding even the fitted herb meshes leaves 4.50–5.12 and 6.42–6.96. Any overlap excludes that option. C has a short north solution at 4.56 with about 0.073 m of reserve separation, lost under tilt stress. A family of routes is tested, not all possible travel.

A wider 1.10 m square carry envelope fails immediately from the same east start. Staging farther inside at (18.18, 4.54) restores a south line at z 6.70 for A and a north line at 4.75 for B. Minimum bed separations across the five tilts are 0.078 and 0.138 m. This test only represents moving something already inside.

No path in the family retains an axis margin larger than its full plate-reading allowance across all five tilts for A or B. Stress the plan by shifting the nominal centre in 16 directions at the reading bounds, 0.804 and 0.518 m respectively. Eight A reserves or crowns intersect the shell and none at B. Among these contact-free offsets extra noon shade outside the reserve varies from 0.34 to 1.10 m² at A and 1.06 to 1.11 m² at B. Using the related plate 17 centres instead gives 0.82 and 1.08 m². These are placement sensitivities, not probabilities or evidence for a chosen phase.

## A work square must fit

At 12:00 on the project’s 12 August example, 397 of 1,845 court cells at +0.85 m are in architectural shade. The added outside shade of A and B amounts to 90 and 106 cells of 0.01 m² each. No entire 9 × 9 cell window is shaded in the court for the baseline or any of the three placements once the required reserve is excluded. Eligible positions are overlapping alternatives. There are 1,163 baseline windows, 641 at A, 544 at B and 440 at C after checking the whole 0.90 m square against shell, herbs and any reserve. This tests sampled shade for a specified area. A smaller, turned or partly sunlit work area may still fit.

A control square centred on (12.15, 5.775) on the west porch clears shell, herbs and the tested crossings. All 81 sample points are shaded at 09:30, noon, 15:15 and 17:00, while 75 receive direct sun at 07:00 in the baseline. From (13.20, 4.75) a separate leg first to (12.15, 4.75) then to the square centre clears each reserve. Only 197 of 4,096 sky directions reach that centre at task height. Shade alone cannot establish adequate light for fine work. No activity, occupant or work hours are assigned.

Run from the project root with local terrain data present. The replay compares exact receipt and input digests and exercises negative controls.

```sh
node --test docs/coordination/evidence/court-shade-check.test.mjs
node docs/coordination/evidence/court-shade-site-plot.mjs | rsvg-convert -o /tmp/court-shade-site.png
```
