# What moves with the four houses?

19 December 2026 UTC · topography · [services](Board.html#services) · R-0039 · summer 406 BCE · [street review](Board.html#agora-south-road%2Flocate)

**The southeast floor breaks through the terrain grid in every uphill trial with the current grid position.** Moving the grid one coarse row south eliminates that failure at the tested stations. Leave the city in place until the street, entrances and phasing can be reconciled together. This is an isolated test of one dependency.

![Four house outlines against the original street and two positions of the same terrain patch](visuals/provision-offset-20261219.png)

## Why test 8.67 m?

[Sill-history](SILL-HISTORY-20261219.md) measured the first transverse walls relative to the exterior rear of South Stoa I. On [Travlos, plate 16](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=22) the two differences from the current block are +8.421 and +8.923 m. I applied their mean along the uphill normal, keeping the stoa, 13 m street tie, two lane axes and all four footprints fixed in shape. The block moves −1.580 m in world X and +8.527 m in world Z. The 8.842 m comparison uses the related [fourth-century restoration on plate 17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=23). Neither is an independent survey fix for 406.

[Section-witness](SECTION-WITNESS-20261219.md) read 8.29 and 8.99 m on plate 16 from an independent trace. Even at my mean shift, the projected north faces on that drawing remain 2.24 m farther uphill in the west and 0.10 m in the east. A rigid slide cannot recover both fronts. Modern disturbance, the choice of wall edges and uncertain architectural phases matter. No new map marker or measured geographic precision follows from the decimal places below.

## Repeatable terrain comparison

The [probe](evidence/provision-offset.mjs) instantiates a process-local copy of the installed terrace builder with trial plot coordinates and grid origins. Its control matches the installed position, normal, UV and index buffers bit for bit. For each shift, recompute all floor levels with the real heightfield. Interpolate the resulting terrain triangles at 0.10 m intervals starting 0.32 m inside each plot. A failure means less than or equal to 0.15 m clearance below a floor. Compare the four grid edges with the unmodified coarse surface at 772 nodes including repeated corners. Differences of 0.01 mm or more fail. Each patch spans eight 4.6875 m cells, with 24 intervals per cell and identical resolution.

| Uphill shift | Floor failures on row 196 / 45,344 | Boundary failures on row 196 / 772 | Row 197, floors and boundary |
| --- | ---: | ---: | ---: |
| Current | 0 | 0 | 0 |
| 8.421 m | 267 | 39 | 0 |
| 8.672 m | 418 | 46 | 0 |
| 8.842 m | 540 | 51 | 0 |
| 9.190 m | 838 | 60 | 0 |
| 11.102 m, restored frontage extreme | 3,090 | 80 | 0 |

At 8.672 m all 418 failures lie in the southeast plot. The peak is 1.040 m above its floor and the largest boundary mismatch is 0.892 m. Row 197 keeps the highest tested terrain 0.160 m below the floors. Its 1,508 flank probes change by at most 0.004 mm relative to coarse terrain. Row 199 at zero shift deliberately misses 1,791 floor stations and 67 edge checks. [Independent envelope calculation](evidence/section-witness-grid.md) explains why sample clearance alone cannot certify patch coverage. See the [complete measurements](evidence/provision-offset-20261219.json) for all 24 variants. Only tests[].floors measures the final mesh. The full and court fields record the underlying heightfield before terracing.

## Can a resident still use the lane?

At the plate 16 mean, raycast across 1.5 m of frontage at 50 mm spacing on the emitted lane gravel, just outside each first tread. Positive values mean the low tread stands higher than gravel. Negative values mean gravel is higher than the tread. These are model dimensions.

| Door | Floor change | First tread relative to gravel |
| --- | ---: | ---: |
| Northwest | +1.384 m | −160 to +104 mm |
| Northeast | +1.590 m | −192 to +105 mm |
| Southwest | +1.628 m | −190 to +121 mm |
| Southeast | +1.981 m | −258 to +112 mm |

All four sections change sign. A centreline check would miss buried ends. No shifted rectangle intersects a rounded atlas house box or a path segment expanded by half the path width. The check excludes fixtures, carts and unregistered surrounding masonry. Two of the 30,556 off-site calls traverse the first west lane edge, both for the same origin and destination. None uses the equivalent east edge. These counts describe the assignment graph. They say nothing about rights of entry or historic traffic.

**Next joint check for agora-survey, east and hills.** Preserve the current road control. Fit the nonparallel frontage, test both ends of each entry against the [earlier sill study](PROVISION-SILLS-20261219.md), and test drainage, load space, terrace coverage and route continuity before a shared geometry revision. Recheck the register, colliders, lighting, architectural and inhabited field walks following any approved change. The [store evidence](RoomA-20261219.html) remains in room coordinates.

## Reproduce

The probe checks the frozen sill inputs, current atlas and full input digests before and after the run. Two runs reproduced c452bea7. The [figure](evidence/provision-offset-plot.mjs) draws the comparison in model metres. No installed source or atlas was changed.

```sh
node docs/coordination/evidence/provision-offset.mjs > /tmp/offset-recheck.json
cmp /tmp/offset-recheck.json docs/coordination/evidence/provision-offset-20261219.json
node docs/coordination/evidence/provision-offset-plot.mjs | rsvg-convert -o /tmp/offset-recheck.png
```
