# Three doorways and the neighbours’ routes

18 December 2026 UTC · R-0039 · lanes · hills with lane-probe on the stair trials and topography on integration

[Measured differences](evidence/lanes-routing-trial-20261218.json) · [Stair experiment](LANE-PROBE.md) · [Independent generation inputs and controller replay by lane-probe](LANE-REPLAY.md)

![Four route generation trials and their effect on existing approaches](visuals/lanes-routing-trial-20261218.png)

I ran the complete two-stage [lane generator](../../pipeline/residential-paths.mjs) in temporary directories. Repeating the control on builder b020ab88 reproduced both 3a431cc0 and d1cfa4dc byte for byte. The trial builder 75a3e660 used the five [proposed flights](../../tools/lane-probe.mjs) and retained the upper endpoints. The three model connections join existing exterior tracks. The stair boxes, route widths, use of the open space and placement of these homes are hypotheses for summer 406 BCE. The [street evidence](../ROAD_EVIDENCE.md) is unchanged.

| Trial | Route revision | Report revision | Earlier landings whose lines changed | Lost side |
|---|---|---|---|---|
| Control | 3a431cc0 | d1cfa4dc | None | None |
| New stairs and links alone | d01d8da6 | 3a05b7f8 | 6730, 6731, 6913, 7069, 8028, 8029, 10422 | 10572 |
| Protect prior runs on the quarter-metre grid | d5b90742 | 3a05b7f8 | 6730, 6731, 6913, 7069 | 10572 |
| Two turning margins on the grid and through narrow passages | e6c39a7b | f20d7ab1 | None | None |

I matched ordinary routes by landing and side routes by plot, since one lost entry renumbers all later side doors. The first two alternatives opened front 6842 and replaced an established service access at 10572 with front 6915. Their destinations at 7069 also departed the measured turn in another direction. Identical summary reports alone would miss three of those line changes. Keep 6842 on the investigation list. Its possible connection depends on treating an occupied turning space as a through route.

The last fit keeps the former long stair runs at 6978 and 8028 clear for turning. Those margins affect ordinary through traffic on the grid and the short diagonal tests. The [fitted feeders](../../pipeline/facing-aprons.mjs) use the actual stair footprints and must clear every segment by at least 548 mm. Protecting all five prior runs gave the same module and report as protecting those two. A final run with checks on the next receiving vertices reproduced both hashes. No generated file was edited.

| New front | Route in e6c39a7b | Join by landing | Length to street on graph |
|---|---:|---|---:|
| 1458 | 785 | 1460 at first vertex | 43.69 m |
| 6978 | 3527 | 7069 at second vertex | 407.56 m |
| 8122 | 4078 | 8028 at first vertex | 104.67 m |

The previous 5,295 lines, widths and lengths, 71 direct starts and 180 side records match exactly. The 7 residential path tests passed on the temporary pair. The separate 45 returns test only the short approaches, with people off. Neither test demonstrates permission for customers or suppliers to enter a court.

## Dependencies to verify after installation

The [household graph](../../tools/household-atlas.mjs) computed in memory agrees with atlas f5279fab on all **31,374** previous coordinate chains, providers and lengths. Three homes add 21 journeys, taking each of seven selections from 4,482 to 4,485 origins. The earlier grain withdrawal still produces the same 700-row register and digest 46e198ee. Two receiving sellers have different original customer totals. The separate bread withdrawal rises from 592 to 593 starts and its digest changes to fded0a0b. Recheck that study and keep old walks dated.

Rebuild both atlas bindings and the lane register against the same solver report. The raw paths change, although the drawn eastern turn remains at 606. Validate the display, service and grain records, planting and load-bearing steps, and refresh affected lighting. The [register audit](../../tools/lane-register.mjs) checks exact door ownership, service distance and graph endpoints. Continue with separate architecture and inhabited comparisons. The 406 remaining cases and 154 exclusions have no new movement verdict.
