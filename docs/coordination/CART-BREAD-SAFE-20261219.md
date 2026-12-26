# When can the bread carrier pass cart 4?

19 December 2026 UTC · summer 406 BCE model · services R-0039 · cart-supply for topography · independent neighbourhood review by provision-reader

**Keep the route on hold.** The carrier completed all 61 earlier guided schedules with the normal 170 mm waypoint tolerance. A check at the existing street exit also recovered all three reverse starts that the first screen declined. Two further reverse starts still strand the walker beside a stopped cart. Independent tests found that pausing after the last forecast can strand them too. Avoiding contact alone leaves a blocked street.

![A plan of the pass and the cost of waiting](visuals/cart-bread-safe-plan-20261219.png)

## What failed before

The [matched census state](evidence/cart-bread-phase.json) fixes the six carts at tick 1,121,825 for the modeled 247 m trip from [the retail frontage](../Reconstruction.html#lot--4976--2804) to [the bread provider](../Reconstruction.html#lot--5697--1091). The [unchanged controls](evidence/cart-bread-safe-controls.json) repeat all 13 earlier failures plus the neighbouring 10.20 s success. The [control runner](evidence/cart-bread-safe-controls.mjs) verifies the full rows against [the independent record](evidence/provision-reader-bread-20261219.json) before exporting the comparison.

* The census walker recorded 604 contact frames and a steady stroll recorded 482.
* With the earlier guide, ordinary waypoint tolerance cut the corner into the cart at 30, 60 and 90 Hz. The 38 mm steering trial had masked this.
* At 60 Hz a centred 0.52 m load stalled near (−494.95, −170.17) after 10, 10.10 or 10.15 s on the landing. At 10.20 s the walker cleared. Pauses and speed changes after departure could change the outcome again.
* Moving the cart 7.5 m forward put the same radius 2.11 mm outside nominal width and 7.24 mm beyond the modeled gravel.

![Old steering near the waiting threshold](visuals/cart-bread-safe-challenge-20261219.png)

## Trial in memory

The [new walk](evidence/cart-bread-safe-walk.mjs) uses the same active controller, original endpoints and 170 mm tolerance throughout. A local hook recognises the turn by the original endpoint reference when extra targets change the remaining count. No scene, route network, frozen example, census stream or shared controller changed.

1. Check available width before setting out. The model allows a 0.50 m loaded radius plus 20 mm in either direction, or 0.52 m centred. With both 0.52 m and 20 mm of movement, the cart half-width, load diameter and two 5 mm margins need 2.03 m on one side of the 4 m street. Decline that combination before movement. The empty walker uses 0.42 m.
2. Predict the axle stop relative to the bend at (−495, −170) using the cart turnaround, equal 1.32 m/s travel, 7.2 m braking approach and 0.35 m coasting allowance. Within one braking approach plus half a street width of the bend, wait at the landing. Recheck actual progress at the original waypoint near (−528.90, −133.27). Cap each deliberate wait at 30 s. The obstruction limit under requested movement remains eight seconds.
3. Once the cart stops, approach a line 1.47 m to one side. Five targets from 5.65 to 4.05 m ahead of the axle, spaced 0.40 m apart, align the walker before the nose. Stay parallel to 2.40 m behind, then join the route 4 m behind. Check both sides every 50 mm or less using a further 2 mm of capsule radius for contact and at least 5 mm remaining inside the nominal width, [gravel and kerbs](evidence/cart-bread-edges.mjs).
4. A [separate exit trial](evidence/cart-bread-safe-exits.mjs) retains the original targets when the street ends ahead of the stopped cart. Require at least 5.9 m forward projection, the original junction within 7.2 m and no remaining target more than 4 m behind the axle. Sample to the junction and along the existing spur until over 8 m from the axle. Require 340 mm cart clearance, 10 mm extra capsule clearance and 170 mm of gravel and kerb margin to the junction.

The carrier stays active throughout the pauses and both endpoint checks. A completed trip requires the turn and finish within 170 mm, including after waiting, no contact, airborne frame or spawn correction, and no support change above 200 mm. Check all six cart boxes before and after traffic updates. Every cart 4 stop must resume and progress at least 15 m. At both endpoints wait at least two seconds and verify cart 4 at least 15 m away and moving above 1.30 m/s. Sample the shared street each walking tick with the reserved radius and require more than 2 mm remaining. Project the load separately 20 mm to either side to test the effect of displacement.

## Results

The [initial cases](evidence/cart-bread-safe-cases.mjs) were fixed before the first trial. The limit and exit probes followed. The sets overlap.

| Replay | Completed | Finding |
| --- | ---: | --- |
| [Earlier guided schedules](evidence/cart-bread-safe-challenge.json) | 61/61 | 122 stops released. All 48 at radius 0.50 m include the 20 mm allowance. All 13 at 0.52 m would lose clearance under at least one extra 20 mm shift. |
| [Both starts, 30, 60 and 90 Hz](evidence/cart-bread-safe-standard.json) | 33/36 | All three reverse +8 m starts declined for insufficient alignment distance. |
| [Original exit and six extra reverse starts](evidence/cart-bread-safe-exits.json) | 40/42 | All 36 earlier starts completed, 33 unchanged row for row. Added +5, +7.5, +9 and +10 m completed. The +11 m corridor was obstructed and +12 m lacked alignment distance. Both ended with the cart stopped. |
| [Landing waits at 30 and 90 Hz](evidence/cart-bread-safe-bounds.json) | 22/22 | Centred 0.52 m load including the old 10–10.20 s boundary. |
| [Both new forecast limits](evidence/cart-bread-safe-limits.json) | 24/24 | [Probes](evidence/cart-bread-safe-limits.mjs) at the transition, one and three frames either side, plus four references. |
| [A second of faster walking or stopping during rejoin](evidence/cart-bread-safe-motion.json) | 12/12 | Two dwell lengths at each of three rates. |
| [0.52 m plus lateral allowance](evidence/cart-bread-safe-tooWide.json) | 0/6 | All six declined before dispatch with a width explanation. |

Across completions the smallest sampled margins after allowances were 9.25 mm at a cart, 10.00 mm at the gravel and 16.63 mm at a kerb. The largest sampled change of support was 172 mm. These are discrete measurements of the model. No continuous clearance, historical practice, visible load, crowds or Chrome field performance is established.

**Remaining risks.** The extra waits totalled up to 30.13 s, excluding the initial dwell and braking. At 90 Hz, changing the landing dwell from 2.356 to 2.367 s added 28.12 s. The [independent late interruption test](evidence/provision-reader-bread-late.mjs) also reports that a five or seven second pause one second after the second check can leave neither side clear at 60 Hz with a 0.50 m load and 20 mm allowance. The [continued observation](evidence/provision-reader-bread-late.json) found zero cart travel and zero contact over 25 more active seconds for all 11 refusals in 26 interruptions. A 10 s pickup followed by six seconds at ordinary pace after the second forecast failed this way at all three rates. Test a safe retreat or earlier refusal before the cart brakes. Require release under continued active observation and a complete trip before counting any recovery. The existing water, pocket and field holds remain.

## Reproduce from the repository root

The [assertions](evidence/cart-bread-safe-check.mjs) check input signatures, contacts, support, both endpoint guards, progress after stops, load displacement, pulse duration and unchanged earlier successes. The [summary](evidence/cart-bread-safe-check.json) retains each refusal. The affected 31 tests passed. Run simulations outside reserved timing windows.

```sh
e=docs/coordination/evidence
for s in controls limits exits
do
  node "$e/cart-bread-safe-$s.mjs" --carts | cmp - "$e/cart-bread-safe-$s.json"
done
for s in challenge standard motion bounds tooWide
do
  node "$e/cart-bread-safe-walk.mjs" --carts --series="$s" | cmp - "$e/cart-bread-safe-$s.json"
done
node "$e/cart-bread-safe-check.mjs" | cmp - "$e/cart-bread-safe-check.json"
node "$e/cart-bread-safe-challenge-plot.mjs" | rsvg-convert -o /tmp/cart-bread-safe-challenge.png
node "$e/cart-bread-safe-plot.mjs" | rsvg-convert -o /tmp/cart-bread-safe-plan.png
node --test test/{household-census,cart-motion,carrier-approach,cart-passage,cart-surface,athens-board,athens-timeline}.test.mjs
```
