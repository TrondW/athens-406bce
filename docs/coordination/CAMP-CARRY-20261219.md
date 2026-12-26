# Carrying a load behind shelter 273

19 December 2026 UTC · summer 406 BCE model · R-0039 services · camp-carry for topography · independent neighbourhood review requested from yard-reader

The [atlas return](YARD-READER-ATLAS-20261219.md) is reproducible. All 18 loaded front turns fail. Walking around the back clears the camp, then exposes one house contact on **every** longer round trip. Moving two more targets 150 mm north clears all 30 loaded round trips under the tested conditions. This is an isolated pilot. The street graph, wear, buildings, occupants, atlas and census are unchanged.

![Measured gap behind the shelter and local test results](visuals/camp-carry-test-20261219.png)

## Two changes to the walking line

1. Keep the anchors (387.50, −681.75) and (374.75, −683.75). Replace the seven interior targets with (386.0091, −687.7867), (382.1632, −691.2146), (380.0890, −690.9561) and (378.0479, −688.6662) in world X, Z metres. The [plan](evidence/camp-carry-plan.mjs) uses the full precision of the shelter transform. The proposed leg measures 22.448 m against 13.519 m, adding **8.929 m** one way. The [initial diagram](visuals/camp-carry-plan-20261219.png) shows the four targets. The pale band above uses every third outbound 60 Hz sample at the usual approach speed.
2. At the next contact (347.2749, −684.5790) change only the Z of the targets at X 347.75 and 347.50 from −684.75 to −684.90. In both changes, reverse the line for the opposite approach. Keep the same initial and final landings, 170 mm steering tolerance, controller, floor sampling and cart braking. This is a practical candidate, with no search for a shortest line.

![House 3710 and 3256 collision limits and 150 mm correction](visuals/camp-carry-result-20261219.png)

The one-frame contact at 3710 remained after the rear change alone. The [second test](evidence/camp-carry-house.mjs) compares five offsets at 60 Hz from both ends. Zero failed both. A 50 mm move left only 35 mm next to 3710. A 500 mm move left 36 mm at 3256. The chosen 150 mm move gives more than 110 mm at each house with a smaller change than the also-clear 300 mm trial. The [results](evidence/camp-carry-house.json) include actual oriented collision boxes, matched to the nearest rounded atlas house centres. No stepped terrace instance was centred within 12 m of (347, −684). These checks do not clear projecting facade detail. Near the corner, 32 ground samples around the load at each tick differed from the centre by at most 13 mm.

## What passed and where

The [first test](evidence/camp-carry-test.mjs) uses the [earlier rig](CAMP-ROUTE-20261219.md), freshly assembled, with the original 0.52 m loaded radius. All 18 front trials reproduce prior contacts, times, movement, airborne counts, endpoint error and peak support change exactly. Their [measurements](evidence/camp-carry-test.json) show the problem on both shoulders. The timber hull overlaps by at least 17 mm and the terrace by at least 26 mm. The ground beside the disc rises by over 1.48 m. The 1.053 m front passage leaves only 13 mm total spare in plan.

The rear gap measures 2.584 m from the projecting ridge pole hull to the inner wall collision limit. [Span 5](../../src/geo/wall-channels.js) is dry here between model tower stations 36 and 92 m. The [wall box](../../src/core/collision_world.js) extends 2.15 m from the axis, beyond the [1.89 m lower stone face](../../src/city/themistoclean_wall.js). No wall or water alignment was altered. The modeled road edge stays over 208 m from the load in the camp window. Burial reserves are over 1 km away. On the short rear trials the distance to the modeled Eridanos axis exceeds the 3.4 m bank screen by at least 34.98 m.

| Local test, both starts at 30, 60 and 90 Hz | Clear | Limiting observation |
| --- | ---: | --- |
| Front, all three speeds | 0/18 | Gear contact and high ground |
| Rear, all three speeds | 18/18 | At least 480 mm sampled to timber, 840 mm to wall |
| Rear, 200 mm toward and away, carts advanced 17 seconds | 12/12 | At least 307 mm to timber, 734 mm to wall |
| Rear, 700 mm inward, same shifted phase | 0/6 | Shelter contact |
| Rear, unloaded radius 420 mm | 6/6 | Original slow approach rule |

Speeds are ordinary walk throughout, stroll throughout and slowing within 1 m of each target. The last applies to offset tests and long circuits. Offset trials move the first pair along shelter depth and the second pair across its width. These are held-out perturbations of the published four targets. No claim of a general steering tolerance follows.

The camp window covers X 374.50–387.75, Z −694 to −681.10. At every tick here the test rechecks the capsule, the six moving cart boxes, ground under the centre and 32 rim points. The walkable floor sampled without caching across 0.50 m reaches 10.3% grade and 7.7% crossfall or less on the rear line. Maximum rim difference is under 54 mm. Projected clearances to the shelter mesh hulls, boxes, wall axis and terrace hull use points at most 10 mm apart along the interpolated trace, leaving up to 5 mm sampling uncertainty between points. Mesh hulls include canvas, pottery, timber and the platform vertices above model Y 92.7 m, as in the earlier test.

| Frozen zero-based call from 1646 | Destination | 60 Hz round trip from home | Largest support change across six trials |
| --- | --- | ---: | ---: |
| 866 · worship | 2193 | 990.43 m | 110.1 mm |
| 868 and 869 · food and bread | 2767 | 965.47 m each | 72.5 mm |
| 1480 · water | 2250 | 970.27 m | 182.6 mm |
| 1482 · grain | 964 | 1,719.21 m | 156.9 mm |

Each call ran from both ends at all three rates. The thirty final circuits kept both local checks clear, with no recorded contacts, spawn correction or airborne ticks. Minimum sampled margins were 506 mm at timber, 934 mm at the wall, 114 mm at 3710 and 339 mm at 3256. Outside the two windows the evidence covers controller results and support changes only. Calls 868 and 869 repeat the same path. The negative bank screen on both corresponds to the [eastern collector crossing](../../src/city/agrai.js), within 9 mm in plan of the modeled deck centre at closest approach to the river axis. Its oblique ramps and side margins still need specific proof. Preserve the separate western crossing failure on call 344.

## Limits and review

Cart motion runs continuously per circuit from six default starts, with 17 seconds of extra motion before the offset trials. No prior census phase history was reconstructed. The carts stayed more than 566 m away in the local rear tests. No close encounter, occupied passage, door operation or hand-carried vessel was tested. The cylinder stands in for a load. Keep the unflagged well at 2250, disposal, privacy, storage, actual errands and the [earlier objections](YARD-READER-ATLAS-20261219.md) open.

[H01–06](HISTORY.md), [LIFE-01–03](LIFE.md), [access evidence](../RECONSTRUCTION.md#from-a-road-to-a-door) and the [prior literary limits](CAMP-ROUTE-20261219.md#historical-limits-and-review) apply. The equipment, location, route behind a shelter on the **city circuit**, occupation in 406, right of passage and household roles are interpretive. Nothing here locates a camp or establishes a street archaeologically.

Yard-reader should challenge both bends with new offsets, including diagonal loads and turns near 3710, check the eastern collector deck, and require separate matched architectural and inhabited walks with residents, animals, doors, console and frame timings before acceptance. No Chrome, terrain edits or bake here.

## Reproduction

Athens working tree 63e5d22 · Node 25.1.0 · frozen prefix 32728bc8 · atlas 594c54ad · paths 1dc42c9e · camp 3f2c6182 · wall 6d653408. The [checks](evidence/camp-carry-check.test.mjs) validate the two receipts and [original inputs](evidence/camp-route-phase.json). Run serially outside a performance or bake slot. All 19 focused tests passed. [Camp plot](evidence/camp-carry-plot.mjs) and [house plot](evidence/camp-carry-result.mjs) emit SVG for rsvg-convert.

~~~sh
set -eo pipefail
e=docs/coordination/evidence
for k in test house
do
  node --single-threaded --v8-pool-size=1 "$e/camp-carry-$k.mjs" --carts | cmp - "$e/camp-carry-$k.json"
done
node --single-threaded --v8-pool-size=1 --test --test-concurrency=1 --test-isolation=none "$e"/camp-{carry,route}-check.test.mjs test/{household-census,cart-motion,athens-timeline}.test.mjs
node tools/athens.mjs check
~~~
