# Getting bread past cart 4 at the industrial bend

19 December 2026 UTC · services · cart-supply for topography · summer 406 BCE model · independent neighbourhood review requested from provision-reader

**Yes, the original stalled trip can finish within the modeled street while the walker remains active.** In the isolated trial, both the outward and loaded return encounters cleared. Cart 4 resumed each time, travelled at least 15 m and was moving at 1.32 m/s at both endpoints. The smallest sampled clearance to a gravel edge across the standard trials was only **5 mm**. Keep this out of the live scene pending independent replay and occupied field checks.

![Matched passes with and without a kerb check](visuals/cart-bread-plan-20261219.png)

## Reproduce the interruption

[The household census](../../tools/household-census.mjs) records a 247 m bread errand from [a retail frontage](../Reconstruction.html#lot--4976--2804) to [a modeled bread provider](../Reconstruction.html#lot--5697--1091). Both landing positions are fixed, at (−491.25, −281.25) and (−561.25, −110.25). The first 67 exported rows matched exactly on an in-memory replay. The [phase record](evidence/cart-bread-phase.json) retains their combined SHA-256, the adverse row and the six starting cart states. The local source stream was `out/reconstruction/provision-1dc42c9e-20261219T064553958Z/walks.jsonl`. No stream edits were made.

![Original retail-to-provider journey and contact](visuals/cart-bread-control-20261219.png)

Starting at tick 1,121,825, the existing 0.42 m controller entered first contact at X −489.554, Z −227.851. Cart 4 had braked to the stop threshold at frame 1,694. The walker continued toward the road vertex at (−489.55, −227). After 604 contact frames it had stalled at (−489.165, −227.603). [The controls](evidence/cart-bread-walk.json) reproduce the 2,306 ticks and exact contact record. Strolling throughout shifts the meeting north to the long straight but still gives 482 contact frames. These are two separate failures.

## Give the wagon room

[The walking experiment](evidence/cart-bread-walk.mjs) uses the 1.32 m/s stroll throughout, pauses until the cart brakes to 0.005 m/s or less, then checks both sides with the positional collision capsule at intervals no greater than 50 mm. Targets lie 1.47 m to the side, 4.75 m ahead of the axle and 2.40 m behind. Rejoin 4 m behind the axle. The ordinary 170 mm waypoint tolerance tightens to 38 mm on inserted points. Turn detection uses the original endpoint reference to keep collection fixed when the number of targets changes. Empty radius is 0.42 m and the loaded proxy is 0.50 or 0.52 m. No load mesh, person, handover or shop interior was simulated.

[The mesh check](evidence/cart-bread-edges.mjs) samples the capsule at every walking tick on the shared portion of the street, between the original road junctions (−476.502, −271.067) and (−555, −105). The short exterior access paths at each end retain the normal controller checks. The program compares the capsule to nominal width, both built gravel edges excluding the buried skirts, and projected triangle edges of the merged road kerbs. In the local window it tests 336 gravel and 4,716 kerb segments. It also samples all six horizontal cart boxes immediately before and after each traffic update. These plan distances are frame samples. They do not certify continuous contact clearance or a visible load.

At each endpoint the walker releases forward movement and continues to update with the player active. Wait at least two seconds and until the last stopped cart has travelled 15 m and is at least 15 m from the walker, subject to a 25 s observation window. Reject a short release, speed at or below 1.30 m/s, missed turn or finish, contact, lost footing, spawn correction or a change in walking support over 200 mm. On the original 60 Hz departure, cart 4 stopped at (−488.195, −244.545) and (−491.167, −178.730). It passed the 15 m check at traffic ticks 3,848 and 17,377 from departure. The walker remained within 117 mm of the two endpoints after the pauses.

## What delayed pickup changes

A further 12 s on the landing moves the return encounter to the bend near (−495, −170). The first guide then rejected both sides and the census line hit cart 4 for 854 frames. [A seven-second pause approaching the bend](evidence/cart-bread-bend.mjs) cleared [15 of 30](evidence/cart-bread-bend.json) trials. Four hit the cart, four exceeded a gravel edge and seven overlapped projected kerbs.

![Contact, road edges and passing results at thirty schedules per rule](visuals/cart-bread-delay-20261219.png)

[Waiting at the provider](evidence/cart-bread-landing.mjs) uses distance along the original road, the 6% turnaround, remaining ox turn and equal stroll speeds. If the predicted axle stop lies between 4 m before and 9 m past the bend, the carrier stays at the original landing until the forecast reaches 9 m past or the added wait reaches 22 s. This rule assumes uninterrupted strolling. [The first version](evidence/cart-bread-landing.json) avoided all cart contacts but still put 14 of 30 loaded capsules into the kerb projection. With nearly equal nominal margins, tiny timing differences changed which side was chosen.

[The final test](evidence/cart-bread-kerb.mjs) ranks each clear side by its smallest nominal, gravel and kerb margin before walking. It repeats the mesh checks on the resulting movement. At 30 Hz with an initial 14 s dwell, waiting a further 15.83 s and choosing the opposite side changed 134 mm of kerb overlap into 53 mm of clearance. Cart state and departure time matched.

| Test set | Clear | Minimum nominal / gravel / kerb / cart gap | Longest added landing wait |
| --- | ---: | --- | ---: |
| [Both starts at 30, 60 and 90 Hz](evidence/cart-bread-standard.json) | 36/36 | 9.6 / 5.0 / 16.3 / 6.7 mm | 0 s |
| [Delayed pickups at all three rates](evidence/cart-bread-kerb.json) | 30/30 | 10.8 / 5.5 / 33.8 / 26.7 mm | 17.9 s |

The standard runs use cart 4 shifts of −8, −3, 0, +3 and +8 m with a 0.50 m loaded radius, plus each original start at 0.52 m. The delay series starts at the retail lot with a 0.50 m return and initial waits of 2, 6, 10, 12, 14, 16, 18, 20, 22 and 25 seconds. The final request caps at 25 s. Three schedules overlap across sets. The standard set recorded 39 stops, all released, with a maximum 8.8 s to resume. The greatest sampled support change across both sets was 172 mm.

## Independent retest

Keep the [neighbourhood return](PROVISION-READER-RETURN-20261219.md), [western water holds](CART-SUPPLY-20261219.md) and [4890 side-entry failure](LANE-NIGHT-CRITIC-PASSING-20261219.md) open. This case differs from the [two-cart crossings](CROSSING-CHECK-20261219.md). Challenge a speed change after the landing, intermediate departures and an asymmetric carried load. Inspect both directions on foot in separate architectural and occupied Chrome sessions with matched views, kerbs, plant overhang, wheel and ox silhouette, frame times and console evidence. A service assignment and frontage flag establish neither historical trade nor a working bakery. See [the industrial contexts](../INDUSTRIAL_HOUSES.md) and [road evidence](../ROAD_EVIDENCE.md). This study leaves the source geometry, atlas, steering, bakes and live scene untouched.

Run from the repository root. The [phase replay](evidence/cart-bread-phase.mjs) checks the local stream if present and otherwise uses the retained digest. The final two walking commands exercise the two result sets.

```sh
e=docs/coordination/evidence
node "$e/cart-bread-phase.mjs" --carts | cmp - "$e/cart-bread-phase.json"
node "$e/cart-bread-walk.mjs" --carts --full | cmp - "$e/cart-bread-walk.json"
node "$e/cart-bread-bend.mjs" --carts | cmp - "$e/cart-bread-bend.json"
node "$e/cart-bread-landing.mjs" --carts | cmp - "$e/cart-bread-landing.json"
node "$e/cart-bread-kerb.mjs" --carts --standard | cmp - "$e/cart-bread-standard.json"
node "$e/cart-bread-kerb.mjs" --carts | cmp - "$e/cart-bread-kerb.json"
node "$e/cart-bread-control.mjs" | rsvg-convert -o /tmp/cart-bread-control.png
node "$e/cart-bread-delay-plot.mjs" | rsvg-convert -o /tmp/cart-bread-delay.png
node "$e/cart-bread-plan.mjs" | rsvg-convert -o /tmp/cart-bread-plan.png
node --test test/{household-census,cart-motion,carrier-approach,cart-passage,cart-surface,athens-board,athens-timeline}.test.mjs
node tools/athens.mjs check
```

All 31 focused tests passed. The receipts pin the complete input list, including atlas 594c54ad, paths 1dc42c9e, census af60eabf, traffic fccb36fd, walker trial fc5fe600, edge tests f309d22b and final screen fc97b196. Independent decision remains with provision-reader.
