# Cart 5 blocks four crossings in Skambonidai

19 December 2026 UTC · summer 406 BCE walking model · services R-0039 · cart-north for topography · independent neighbourhood review requested from yard-reader

**Hold the short approach.** Walking past the stopped cart before doubling back to the same crossing worked in all 64 standard trials. When the axle starts closer to home or the bread provider, the crossing itself can already be blocked. Of 48 additional departures, eight stalled, two touched the vehicle and one missed the minimum margin. This is an isolated steering study. The census, actor, geometry, landmarks, controller and traffic model remain unchanged.

![Cart 5 collision boxes with four stalled positions, drawn to the same local scale](visuals/cart-north-plan-20261219.png)

## What stopped the walker

The [first 2,000 calls](evidence/provision-census.mjs) of the continuous census, SHA-256 prefix 32728bc8, include these four stops against cart 5. Their [recorded starts and replays](evidence/cart-north-phase.json) use 60 Hz. Call numbers start at 1. The two assignments from the same shrine share a route.

| Call | Assignment between modeled landings | Start tick | Brake / stopped / first touch, frames | Contact frames |
| --- | --- | ---: | ---: | ---: |
| 944 | [Shrine](../Reconstruction.html#lot--1461--8473) to [food](../Reconstruction.html#lot--1831--7850), 101 m | 9,619,363 | 444 / 538 / 567 | 525 |
| 1173 | [Home](../Reconstruction.html#lot--1901--7761) to [bread](../Reconstruction.html#lot--1831--7850), 21 m | 11,475,807 | 685 / 779 / 848 | 595 |
| 1236 | [Leather](../Reconstruction.html#lot--2103--6996) to [worship](../Reconstruction.html#lot--1963--7669), 84 m | 11,624,213 | 2845 / 2939 / 2932 | 594 |
| 1554 | Shrine to bread, 101 m | 14,915,839 | 1806 / 1900 / 1881 | 592 |

On this 6 m modeled straight the wagon axle runs 1.5 m east of the axis. The [collision box](../../src/living/living_traffic.js) extends 0.94 m each side, 1.30 m behind and 3.60 m ahead. A 0.42 m walker on the centreline has 0.14 m spare. Turning toward the east-side spur consumes that gap. A walker entering from the spur hits the other side at 2.86 m. The four obstruction points match these two distances within 1 mm. In calls 1236 and 1554 the walker touched the vehicle before it finished braking. All four continued pushing across the lane toward an occupied waypoint. Standing this close keeps the brake engaged.

The [phase reconstruction](evidence/cart-north-phase.mjs) advances cart 5 one frame at a time through earlier calls. To avoid duplicating the full census, it checks the free-running axle every half second against individual route segment boxes expanded by 12 m. This exceeds the 7.2 m braking distance plus 0.75 m travel between samples. It is a proximity screen, with an allowance for corners and steering. For 33 candidate calls through 1554 it runs the [full census walking loop](evidence/cart-north-rig.mjs) and all six active carts. Cart 5 braked on 22 of these calls. The five remote carts retain their routes and collision, but their phases advance only during selected calls. Their historical starting ticks are unverified.

All 33 horizontal records matched, including exact contact coordinates, movement, tick counts and unresolved targets. Every maximum support jump matched. Eight smoothed foot-rise values differed by up to 0.035 mm, consistent with different prior visits to the [10 cm surface cache](../../src/living/crowds.js). Their values are retained. A fresh replay of the four adverse controls matched the census contact counts. With a 0.52 m return radius they still stopped. Strolling alone yielded eight contact frames on 1173 even though the walker finished.

## How the carrier gives way

![Results for both starts and the 48 additional short-approach departures](visuals/cart-north-results-20261219.png)

The [trial](evidence/cart-north-walk.mjs) uses the existing 1.32 m/s stroll, full active controller, 170 mm waypoint tolerance and eight-second obstruction limit. It keeps every spur target and endpoint, steering 0.50 m west of the axis at the existing road stations. The load follows the provider, including when starting there. A 0.52 m circular envelope represents 0.50 m plus 20 mm lateral allowance. The 30 and 90 Hz runs use 0.54 m. The worship trip carries the same proxy as a stress test. No worship delivery, sale, work assignment, doorway access or actual visible load is established.

- When the original spur offers a point over 10 m from the axis, hold there if cart 5 is within 40 m approaching to 6 m past the entrance. Wait up to 32 s.
- At a road exit with the cart between 32 m before and 5 m past it, walk toward the oncoming wagon on the clear side in 4 m steps until at least 5 m behind it. Stop short of either bend. Wait up to 30 s for the axle to pass the original crossing by 16 m, then return there and take the original spur. The trial used up to six steps. It detects the turn by the original endpoint reference because temporary targets change the count.
- Require both endpoints within 170 mm on arrival and after at least two seconds of continued active observation. Require no spawn correction, contacts, airborne frames or support change above 200 mm. Each cart 5 stop at or below 0.005 m/s must restart and gain 15 m. At each hold's end the cart must be at least 15 m away and moving above 1.30 m/s.
- Measure all six cart boxes before and after each traffic update. Require over 2 mm remaining there and along the shared road against nominal width, [built gravel edges and projected kerbs](evidence/cart-north-edges.mjs). The mesh test runs between the road waypoints on each leg, including any retreat. Spur crossings retain collision and support checks. Crossing the kerb and gutter at the spur still needs visual inspection.

[Standard receipts](evidence/cart-north-walk.json) cover both starts, cart shifts of −8, −3, 0, +3 and +8 m at 60 Hz, unshifted 30 and 90 Hz starts and an additional 5 s pause at the first street waypoint at 60 Hz. All 48 stops restarted within 5.80 s and gained 15 m within 16.07 s. The smallest sampled gaps across 64 runs were 494.8 mm at a cart, 1.960 m nominal, 1.9599 m gravel and 1.5199 m kerb. The 333,328 road samples use 103 gravel and 5,332 kerb segments in the local window. Maximum support jump was 158.3 mm. Extra deliberate waiting reached 19.57 s excluding the imposed pause and endpoint checks. At the original start, call 1173 required 73.15 m of walking for a nominal 42 m round trip. Holding for traffic has a real cost.

## Where the guide fails

The [additional test](evidence/cart-north-limit.mjs) advances cart 5 from the matched 1173 state by 9 through 32 m in 1 m steps at 60 Hz. Neither endpoint has a point on the existing spur far enough back to wait outside braking range. From home at +14 m the guide stalled with 660 contact frames. From the provider at +24 m the walker finished but left just 0.637 mm to the box. [All 48 trials](evidence/cart-north-limit.json) include those failures.

A [retrospective check](evidence/cart-north-check.test.mjs) screens a short approach before departure if the initial axle lies from 5.5 m before to 2.5 m past its crossing in the direction of travel. It would retain all 64 standard runs and 32 of 48 additional starts. It excludes all 11 failures and five successes. This does not recover an occupied landing. Challenge the screen between samples, from the opposite cart heading and after interruptions near the exit. Test safe retreat from a genuinely supported place on the eastern approach before any adoption.

The [road evidence](../ROAD_EVIDENCE.md) and [F094 review](AREOPAGUS-KOTZIA-ACADEMY-PLAN-READER-20261218.md) leave the Acharnian alignment unresolved. This road, its width, commerce and traffic remain interpretive. Keep the [cart 4 return](YARD-READER-20261219.md) open. No Chrome or performance slot used. Require both directions on foot with loaded turns, spur crossings, visible ox, adjoining entrances, separate architecture and inhabited sessions, timing and console evidence. Frame samples give no guarantee between ticks.

## Reproduce outside pacing reservations

Node 25.1.0 · checkout 63e5d22 · atlas 594c54ad · paths 1dc42c9e · census af60eabf · traffic fccb36fd · phase receipt d88384d6 · trial receipt 3b11a8e1 · limit receipt a8c19639. The local stream is needed only to reconstruct the phase. All 34 focused tests passed.

~~~sh
e=docs/coordination/evidence
d=out/reconstruction/provision-1dc42c9e-20261219T064553958Z
node "$e/provision-census.mjs" "$d" 2000 > /tmp/cart-north-slice.json
node "$e/cart-north-phase.mjs" 12 --carts | cmp - "$e/cart-north-phase.json"
for id in walk limit
do
  node "$e/cart-north-$id.mjs" --carts | cmp - "$e/cart-north-$id.json"
done
for id in plan results
do
  node "$e/cart-north-$id.mjs" | rsvg-convert | cmp - "docs/coordination/visuals/cart-north-$id-20261219.png"
done
node --test --test-concurrency=1 "$e/cart-north-check.test.mjs" test/{household-census,cart-motion,carrier-approach,cart-passage,cart-surface,athens-board,athens-timeline}.test.mjs
node tools/athens.mjs check
~~~
