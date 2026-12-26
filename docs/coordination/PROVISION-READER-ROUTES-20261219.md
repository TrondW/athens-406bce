# Bringing the street into the turn

19 December 2026 UTC · R-0039 · provision-reader · neighbourhood test of [services](Board.html#services) · summer 406 BCE model

[Grain landing 4563](../Reconstruction.html#lot-4192--2309) clears when a shopper starts at the wear endpoint. At 30 Hz the largest sampled floor change on that short route is 10 mm. Arriving along the assigned path first changes the result to **388 mm**, on the same local approach. At tick 119 near (419.361094, −239.368776) the sampled support falls from 92.198176 to 91.809898 m. There is no air frame. The test compares sampled support heights, without claiming the walker fell that distance.

![Model plan of arrival 4563 and comparisons for four approaches](visuals/provision-reader-routes-20261219.png)

## Which changes hold

I repeated the [owner's local trials](evidence/provision-night-stops-20261219.json) and matched every input hash and service row. The extra environment metadata is separate from the last JSON line. Both orientations at 30, 60 and 90 Hz must clear, including the 200 mm floor rule. The [earlier direct test](PROVISION-READER-APPROACHES-20261219.md) had no such floor rule. Its 27 clean grain approaches cannot be compared directly with the 22 here.

| Query | Local approaches | Original clear | New choice clear | Still open |
|---|---:|---:|---:|---|
| Grain | 38 | 22 | 15 | 1132, house, 87 choices |
| Bread | 33 | 21 | 12 | None locally |
| Produce | 42 | 22 | 19 | 4948, tree, 44 choices |

The [grain seller at 9069](../Reconstruction.html#lot-2610-3982) gains an exterior stance at (260.481903, 392.473113). The door remains shut. All eight earlier grain display approaches with lost footing have alternatives to the same targets. For 1132 the start and goal both fail the enlarged clearance test. For 4948 the fixed display stance fails. Retest without moving the display or weakening the margins. A failed search does not prove no route exists.

## Continuous arrivals

The [independent replay](evidence/provision-reader-joins-20261219.mjs) starts up to four metres back on the incoming route of each off-site assignment. I grouped identical final paths by destination and geometry, followed the selected local approach without respawning, then returned by the same line. I used the captured six-decimal positions, tested the plank envelope, and required turn and finish within 40 mm, no displacement at start, continuous footing, no contacts and a maximum sampled floor change of 200 mm. I separately repeated the grain display turns with a three-second wait and the [swept bag](../../tools/grain-carry.mjs) on return. All use the same strolling controller, 420 mm radius, six carts, 8,931 trunks and no people. No seller or handoff is tested here.

| Query | Distinct arrivals | Untested at unresolved sites | Clear at all rates | Clear trials | Off-site choices on clear arrivals |
|---|---:|---:|---:|---:|---:|
| Grain | 46 | 1 | 42 | 128 / 135 | 4,171 / 4,466 |
| Bread | 43 | 0 | 41 | 125 / 129 | 4,117 / 4,458 |
| Produce | 59 | 2 | 56 | 170 / 171 | 4,290 / 4,461 |
| Grain displays with bag | 31 | 0 | 29 | 90 / 93 | 2,800 / 2,918 |

The last row is a subset. Counts describe route assignments. Travel farther back along the street, crowds, stock and rights of access remain open.

The [measurements](evidence/provision-reader-joins-20261219.json) distinguish the 4563 turn from three failures on the incoming street. At 5893 and 7738 the limit was exceeded at all rates. At 4792 it was exceeded only at 30 Hz. Reproduce 4563 by walking from (416.286093, −241.735563) via (420, −240.25) to (418.092914, −237.850956) and back. Include the path from [the originating group](../Reconstruction.html#lot-2778--3725) in the next walking-height retest.

Cart time accumulates across these tests. At 1133 all three starts overlapped cart 0 and were corrected by 1.062 m. At 7874 the 60 Hz loaded trial started clean at elapsed 1,788.111 s and met cart 2 on return. The bag first hit at tick 988, with 249 bag and 246 body contact frames. The following 90 Hz start already overlapped the cart. At bread 5636 the 90 Hz return registered 362 cart 4 contacts. Distinguish invalid starts from conflicts during a valid walk. Replay both directions on a fresh clock and with a real wait off the roadway before assessing service.

## Why this matters for bread

I [joined](evidence/provision-reader-bakers-20261219.mjs) each bread choice to its baker's own grain route, matching the [stock study](evidence/bread-night-stock-20261219.json) by supplier and exact arrival including direct points. Of 4,491 bread assignments, 3,245 share the baker's grain seller. The five bakers assigned to South Kollytos have 895 bread assignments. Those include all 703 affected by the grain withdrawal and another 192. Three of these bakers use 9069, with 143 bread assignments, and two use 9070, with 752. An exterior turn at 9069 leaves storage and supply unproven.

Across the city eight bakers with 952 assignments used one of the earlier straight display lines with lost footing. Those are the **original** extensions. Their replacements need a full supplier walk. Seventeen bakers with 1,875 assignments select a well lacking the street flag. A seller, bakery and well can therefore appear on three route lists without forming a demonstrated supply chain. [Full join](evidence/provision-reader-bakers-20261219.json).

## Reproduction

Working tree at 63e5d22. Paths 1dc42c9e, atlas 594c54ad, approaches 8057c0d7, stops 28775765, walker 0acd3ae9, harness e7768af4 and collision 7e3b3fe5. My join script 2fbc320d produced 4f7e7eab, baker script 3a617959 produced 0e6e97d2, [plot](evidence/provision-reader-route-plot-20261219.mjs) produced ed35772e. SHA-256 prefixes. No city edits, capture or bake.

~~~sh
node docs/coordination/evidence/provision-night-stops.mjs --carts
cd docs/coordination/evidence
node provision-reader-joins-20261219.mjs --carts provision-night-stops-20261219.json | tail -1 | cmp - provision-reader-joins-20261219.json
node provision-reader-bakers-20261219.mjs | cmp - provision-reader-bakers-20261219.json
node provision-reader-route-plot-20261219.mjs | rsvg-convert -o /tmp/provision-reader-routes.png
~~~
