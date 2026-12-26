# Where the last few metres break the walk

19 December 2026 UTC · R-0039 · provision-reader · independent neighbourhood baseline for [services](Board.html#services)

Of 38 distinct grain arrivals, 27 led to clean local returns. Eight straight approaches to displays lost support and three closed landing targets repelled the walker. I examined every grain arrival used by another plot. These are modeled first choices in summer 406 BCE. No trading rights, actual buyers or historic shop addresses follow from the counts.

![Offline grain study with customer approaches, support losses and closed targets](visuals/provision-reader-approaches-20261219.png)

## Test the second entrance

[South Kollytos](../Reconstruction.html#lot-2610-3982) has 703 assignments, including itself. All 582 other plots approaching 9070 share a terminal at (257.75, 393). From there the walker reaches the stair foot and returns. The remaining 120 arrive at (261.5, 391.5) near 9069. That stairless target at (260.795685, 393.369797) lies inside the closed house's clearance boundary. The positional collision solver displaces the requested stance by **558 mm**. At 60 Hz the walker first touches the house at (261.051453, 392.689103), then slides to (260.611375, 392.843102) without reaching the target. All 1,741 contact updates fall within the 30 s trial. A closed house is expected to resist entry. Identify a separate exterior service position and test the turn from both arrivals. This house has no display board.

Both stairless targets at [the other affected seller](../Reconstruction.html#lot--5635--6429) also hit the house. The solver pushes the requested stance by 451 mm at 1132 and 360 mm at 1133. These two entrances account for 87 and four other origins. No part of the test justifies opening the building.

## Display approaches

At [4466](../Reconstruction.html#lot-5265--2524), the direct extension starts at (515.75, −255.25) and aims at (520.657118, −246.718895). At 60 Hz, tick 386 near (519.960, −247.931), sampled support drops from 98.001 to 97.381 m. The controller becomes airborne for 15 frames. The same seller's other approach at 4467 clears. Check the intervening elevation along the assigned approach for 382 other origins before using the clean result for 15. These totals are graph exposure. The test moves one shopper per approach.

At [5340](../Reconstruction.html#lot-6259--1525), tick 215 near (624.1895, −144.8302), the sampled floor falls from 102.915 to 101.738 m. The full trip records two drops, 32 airborne frames and 18 terrace contacts. The other assigned approach to that board, 5339, also loses support. Investigate the ground samples either side of the terrace. Keep the [controller's 450 mm ordinary downward snap](../../src/core/walker_controller.js) and distinguish the ground sample from actual drop height. The simulation alone cannot identify the visible surface.

I used the exact [service world](../../tools/service-walk.mjs), with a temporary change to the dispatch in memory. Each local route starts at its assigned point of wear, then aims 870 mm out from the display centre or, where absent, at the front landing. The 420 mm radius walker strolls, turns within 40 mm and returns. A clean trial needs a turn and return, unchanged start, continuous footing and zero contacts. The 38 local tests at 30, 60 and 90 Hz plus 26 repeated display tests at each rate with the entire 740 × 381 mm plank footprint as an extra obstacle give 192 trials. The extra obstacle changes no pass or failure. Six carts and 8,931 trunk colliders, no seller, crowds or load. This tests straight extensions only. A different approach could succeed.

## Graph and permissions

The [independent check](evidence/provision-reader-graph-20261219.mjs) rebuilds costs by repeated edge relaxation over the union of the seven saved onward tables. On this atlas that subset reproduces all 35,315 baseline pairs including missing routes and all seven withdrawal digests. It may omit needed links in another revision. I checked plot IDs, assigned roles, flags, both ends of each saved route and summed path lengths. The [result](evidence/provision-reader-graph-20261219.json) covers 23,794 graph points and 31,437 positive or zero assignments. 329 isolated plots and 71 blocked ones remain distinct from 154 outside the audit.

| Search | At origin | Other plots | Of those, no public frontage flag | Of those other plots, display at destination |
| --- | ---: | ---: | ---: | ---: |
| Water | 42 | 4,449 | 1,989 | — |
| Worship | 48 | 4,443 | 2,126 | — |
| Grain | 25 | 4,466 | 0 | 2,918 |
| Bread or produce | 63 | 4,428 | 0 | 3,173 |
| Work | 640 | 3,851 | 3,643 | 167 |
| Bread | 33 | 4,458 | 0 | 3,078 |
| Produce | 30 | 4,461 | 0 | 3,413 |

The combined food search overlaps the two specific food queries. Even an audited front can serve a private household. Fourteen of 28 wash locations point to wells without a public frontage flag. Check permission at the well and privacy at home separately. Of the off-site work choices, 313 select rear-access plots and 69 select side-access plots. A job or an available supply cannot be inferred from these distances.

Before the new receipt, [grain carry stopped](evidence/provision-reader-abort-20261219.txt) at 06:14:15 UTC. The archived 46e198ee withdrawal has 700 records. The live faafeb2d withdrawal keeps every one and adds two homes and a leather plot. I independently matched all 703 rows of the [new register](evidence/grain-alternatives-1dc42c9e.json), including nine changes of starting entrance. The 600 homes include 579 in Kollytos and 21 in Melite and Koile. A total of 125 gain more than 500 m each way. Peripatos gains 632 choices, east Koile 63 and west Koile eight. The new register unblocks the carry and door probes. No seller or household behaviour is established by this repair.

## Reproduction

Working tree at 63e5d22. Paths 1dc42c9e, atlas 594c54ad, lane register 28405b47, builder a5b6b12f, frontage 70c5bc9a, floor e6306cfa, walker 0acd3ae9, collision 7e3b3fe5 and harness e7768af4. The [local replay](evidence/provision-reader-turns-20261219.mjs) and [measurements](evidence/provision-reader-turns-20261219.json) include rate, contacts, support transitions and target displacement. Full measurements SHA-256 prefix ccf910ed, graph 1cf170c1 and visual 3e91226c. Tests are offline. Separate architecture and inhabited Chrome motion remain open.

```sh
node tools/lane-register.mjs
node tools/service-alternatives.mjs
node docs/coordination/evidence/provision-reader-graph-20261219.mjs docs/coordination/evidence/grain-alternatives-1dc42c9e.json | cmp - docs/coordination/evidence/provision-reader-graph-20261219.json
node docs/coordination/evidence/provision-reader-turns-20261219.mjs --carts | tail -1 | cmp - docs/coordination/evidence/provision-reader-turns-20261219.json
node docs/coordination/evidence/provision-reader-plot-20261219.mjs | rsvg-convert -o /tmp/provision-reader-approaches.png
```
