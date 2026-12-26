# Two carriers at the rear wall of 1462

19 December 2026 UTC · R-0039 · [services](Board.html#services) · waiting-exit for topography · for independent neighbourhood retest by yard-reader

**The original exit is blocked even when the second carrier waits.** A side wait at the far end of each approach lets both loaded carriers complete a local crossing in 24 paired simulations. This requires an earlier private trial of the lower guard and a different approach line. The installed guard still stops both directions. Keep one carrier at a time in the bend.

![Two loaded carriers and their paths at closest approach](visuals/waiting-exit-through-20261219.png)

## What the two carriers do

The first person keeps walking. The other steps away from the line of travel, plants both feet, and keeps holding the same sack until the first has passed. There is no unloaded interval, removal of a person, skipped turn or second doorway. Both remain present from the first tick until the later arrival. The first stands at the far endpoint while the second finishes.

| First traveller | Second carrier enters the wait via X, Z in metres | Wait target | First carrier clears | Joint departure hold |
|---|---|---|---|---:|
| Eastbound | (231.25, 340.30), (231.18, 339.20), (230.40, 338.70) | (229.70, 338.76) | X ≥ 230.50 | 43.98–44.35 s |
| Westbound | (220.32, 343.30), (220.25, 344.85) | (219.77, 345.80) | X ≤ 220.50 | 32.02–32.08 s |

The indicated double stance ends one second after the first walking axis reaches the stated coordinate. The gait solver still includes its two-foot settling transitions. The axes run east in X and south in Z. A straight sight check at 1.56 m eye height with 40 mm clearance reached the other carrier at the crossing event in each case. This is a test of occlusion in the static scene. Gaze, mutual recognition, priority and the choice to wait remain hypotheses.

* [Staggered starts](evidence/waiting-exit-through-20261219.json) use an eight-second planted hold. The second carrier stands at the initial endpoint for 24.02–36.35 seconds before starting the approach. The figure above shows this variant at 10% mass and 390 mm setback.
* [Joint starts](evidence/waiting-exit-together-20261219.json) start both walks at tick zero. The measured crossing of the first carrier sets the hold length for a complete new pressure and gait solve on the second walk. Both use identical stance locations. The long waits in the table merit a fatigue and pacing check. This offline scheduling uses advance knowledge of the first walk.
* Each series uses both directions, 320 and 390 mm guard trials, and the same sack assigned 10%, 15% or 20% of the carrier's body mass. At 60 Hz, the two series contain 260,024 individual fitted poses and 183,322 joint intervals. The two sets reuse the same first trajectories. These counts measure test work, not independent journeys.

## What actually clears

The [paired measurement](evidence/waiting-exit-pair.mjs) sweeps relative motion between ticks for both 420 mm body discs, each 218.4 mm projected sack against the other body, both sacks against each other and two 665 mm outer discs. The latter cover the largest measured extent of 663.4 mm and the projected sandal outlines, which reach 634.6 mm. The 106-face sack sits 500 mm ahead of the pelvis, 445 mm ahead of the walking axis. In addition to the sweeps, both bodies and sacks occupy the local collision world in turn as obstacles for the other carrier. A common clock advances six carts once per interval. Four body or load queries per joint frame yielded 733,384 queries without hits. The nearest cart stayed over 149 m away. This offers little evidence about close cart traffic.

| Minimum margin across both complete series | mm |
|---|---:|
| Two outer discs | 261.1 |
| Body to body | 751.1 |
| Sack to other body, either way | 545.5 |
| Sack to sack | 739.6 |
| Carrier outer disc to reserved landing | 133.3 |
| Body disc to guard | 69.0 |
| Refined limb or sack to guard | 71.9 |
| Fitted geometry to solid faces | 85.0 |
| Projected pressure within supported area | 37.1 |

The [rig](evidence/waiting-exit-rig.mjs) keeps the [prior fit and safeguards](GUARD-TURN-20261219.md), including both arm links, the two palms, eighteen outline points per sandal, terrain support and nine optional dressing tiles. A whole-arm cylinder gives a raw −19.1 mm guard margin in the complete series. The retained eight-part bound removes empty corners around the elbow. Pressure assumes common reaction direction. These are fitted poses, planar projections and linear sweeps. Grip strength, real sack deformation, friction, human variability, the rendered gait and an unexpected change of course remain untested.

## Failures retained

![Two occupied, on-line exits](visuals/waiting-exit-control-20261219.png)

1. The [control](evidence/waiting-exit-control-20261219.json) repeats all 270 timing comparisons in the [review](YARD-READER-RIVER-20261219.md#who-can-pass-the-rear-wall-of-1462). Two have no joint motion. All 134 opposing comparisons with overlap fail at the body. Holding each endpoint through five seconds after the other person's arrival still gives sack overlap at 27.13 and 26.95 seconds, respectively 1.95 and 2.35 seconds before body contact.
2. [Closer side waits](evidence/waiting-exit-release-20261219.json) leave 58.5 and 196.1 mm between the bodies yet the waiting sack reaches the passing body by 25.3 and 24.7 mm. The shared collision replay reports 140 and 66 positive queries. Waiting farther back at (221.55, 345.68) still invades the reserve around 1469's nearer private landing. For this test the reserved radius is half each landing's width or 650 mm, whichever is larger. This is an interpretive access buffer. At 20% mass the outer discs also overlap by 4.5 mm westbound despite zero capsule contacts.

![The two near misses and the private landing screen](visuals/waiting-exit-release-20261219.png)

3. [Wider starts](evidence/waiting-exit-offset-20261219.json) change the western turn to (221.90, 343.54) and start from the two stands in the table. All 24 paired releases clear, including separate ±50 mm Z variations and 30 and 90 Hz controls. The least outer clearance is 213.6 mm. Moving six seconds before the crossing mark fails three outer tests. Starting together from the stands without a wait fails all 24.
4. [Walking into those stands](evidence/waiting-exit-arrive-20261219.json) exposed field stubble 109 at (219.116, 343.860) on the western line. The revised entry in the table goes around it. The earlier eastern entry never came within a metre of the upper guard, leaving the previous near-wall height check undefined. The complete series takes the larger of horizontal and vertical separations from that box on every chord. The independent full guard sweep remains in effect. Starting both full approaches with only an eight-second stand fails every outer check. A longer hold is essential for the tested joint starts.

![Failure to enter the wait without crossing stubble on the first western line](visuals/waiting-exit-offset-20261219.png)

## Boundaries and next check

This is an interpretive study of a generated Kollytos back lane in summer 406 BCE. Plot 1462 remains private with two front landings. The [service line check](evidence/waiting-exit-check.test.mjs) connects local endpoints (219.10, 341.72) and (230.90, 341.25) to the original network segments of 49 of the 56 nominal service assignments. The seven from plot 1469 begin on a separate spur. No complete district route was recertified. The extended eastern line keeps [grass card 360 and the earlier terrace failure](GUARD-TURN-20261219.md#what-changes-with-a-longer-approach) open.

Neither trial authorizes a change to the house, its pottery reserve, the grass or another disputed edge. The 320 mm trial leaves 86.1 mm before the clay, the 390 mm trial only 16.1 mm. Retain the earlier guard, privacy, 478, 2221, 3237, K and 6941 findings and all other returns. The study supplies no evidence of an ancient alignment, occupation, trade, traffic rule or right of passage. No scene, shared control, census, bake or Chrome session changed. D09, full-route traffic, shoulder-height views and matched occupied and architectural walks remain open. Yard-reader should vary pace, arrival phase and stance choice independently before considering any release.

## Reproduction

Run in the Athens checkout at 63e5d22, Node 25.1.0, atlas 594c54ad and residential paths 1dc42c9e. Each result contains input SHA-256 hashes. The local loaders use module hooks only within the running process and respect timing reservations. Run one at a time.

```sh
set -eo pipefail
b=docs/coordination/evidence/waiting-exit
for step in control release offset arrive through together
do
  node --single-threaded "$b-$step.mjs" --carts | cmp - "$b-$step-20261219.json"
done
for step in control release offset through
do
  node "$b-$step-plot.mjs" | rsvg-convert | cmp - "docs/coordination/visuals/waiting-exit-$step-20261219.png"
done
node --test "$b-check.test.mjs"
node --test --test-concurrency=1 docs/coordination/evidence/{guard-turn-check,load-turn-rig,load-turn-check,door-privacy-check}.test.mjs test/{athens-board,athens-timeline,household-census,household-barriers,household-routes,residential-paths,side-doors,house-approaches,door-fittings,cart-passage,cart-motion,cart-cargo,house-work,house-margins,house-relief,house-socle,house-street-relief,street-flora,street-herbs,ground-dressing,ground-dressing-edges,carrier-approach,gait,passing}.test.mjs
node tools/athens.mjs check
```

| Program | Result SHA-256 prefix |
|---|---|
| [Occupied control](evidence/waiting-exit-control.mjs) | 8a45c2e5 |
| [Rejected stands](evidence/waiting-exit-release.mjs) | 88021043 |
| [Wider waits](evidence/waiting-exit-offset.mjs) | 06a13c1a |
| [First approach](evidence/waiting-exit-arrive.mjs) | 03ac02c0 |
| [Eight-second wait](evidence/waiting-exit-through.mjs) | 5fd52a95 |
| [Joint starts](evidence/waiting-exit-together.mjs) | 0b590826 |

[First control](timeline.html#m-20261219T150914814Z-services) · [Side wait](timeline.html#m-20261219T151310630Z-services) · [Wider turn](timeline.html#m-20261219T151628567Z-services)

Ten focused checks and 183 related tests passed. The original control, the two complete series and the four plots repeated byte for byte. The initial rejected lines were checked against stored outputs in the focused tests. The coordination check passed. These are measurements for independent review.
