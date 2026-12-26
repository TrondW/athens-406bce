# At the two counters on pottery plot 214’s circuit

19 December 2026 UTC · summer 406 BCE · counter-end for topography · [services](Board.html#services) · R-0039 · for independent yard-reader review

**No two purchases demonstrated.** At produce 1687 the waiting buyer stands inside the stone porch. At bread 2707 the visitor can approach the separate loaf after the first customer leaves, provided the visitor goes around the seller. One model hand can touch the loaf. No transfer, payment, carrying or working day follows from that contact.

## Where the street walk ends

![Board projections, visible surfaces and controller heights at the two standing positions](visuals/counter-end-section-20261219.png)

Start with [plot 214](AthensWalks-20261219.html#plot-214-fruit) and the [return on cart timing](YARD-READER-RIVER-20261219.md). Use the two [central trial](evidence/provision-market-central.json) landings in either order. These are independent local departures from rest. Each resets the same six braking carts. A six-second pause on the [outer journey](PROVISION-FINAL-20261219.md) cannot include these walks. Adding either would change the clock at the next corner.

| Inner Kerameikos model | Landing X, Z in metres | Original buyer X, Z | Straight distance |
|---|---|---|---:|
| [Produce 1687](WorkshopCounters-20261219.html#plot-1687-section), north ring street | −466.750, −583.250 | −464.218, −586.838 | 4.391 m |
| [Bread 2707](WorkshopCounters-20261219.html#plot-2707-section), Sacred Way | −691.250, −696.500 | −693.931, −698.798 | 3.531 m |

The [site reader](evidence/counter-end-site.mjs) checks both [fixture](evidence/provision-market.mjs) records and every indexed display vertex against their protective boxes. It uses the installed frontage 70c5bc9a. No raised, moved or repacked version. Measure in metres along the deck and outward to the street from its centre. Each original buyer has radius 0.42 m at (0, 0.87). Both return a null static collision tag.

At produce, the buyer’s controller floor is 58.62880 m. The porch is at 59.17040 m. The [reconstructed faces](evidence/counter-end-ground.json) reproduce the earlier [buyer finding](BUYER-TURN-20261219.md). On the 1,172-face display the stone cuts all four legs in 32 triangle pairs. For an independent bound take top triangles 3326–3327 of arch8-socle instance 69. The [measurement](evidence/counter-end-ground.mjs) verifies shared vertices, equal height and convexity. The smallest inward distance from any goods vertex to their four perimeter lines is 857.52 mm. The signed distance to each line varies linearly across each triangle. Every point within the earlier 800 mm horizontal test of this stock projects inside the top. Standing outside it cannot satisfy that test. A person placed on the stone instead would face a plank just 286 mm above it. That change of support is outside this walk.

At bread the visible centre is 6.47 mm below the buyer’s floor. Of the 396 faces, loaves two and three give 16 intersecting triangle pairs. Loaf one has no such crossing. Keep the three original loaves in place.

## Approaching and withdrawing

![Plan of goals and how a shifted start exposes the single bakery stair](visuals/counter-end-plan-20261219.png)

The [walker](evidence/counter-end-walk.mjs) runs at 1.32 m/s with ordinary acceleration, braking and an in-place turn request capped at 90°/s. Use one spawn, reverse the goals after a six-second stop and settle for one second at other goals. Record travel, time, before/after cart distances, static and dynamic contacts, airborne ticks and position error. Require ≤40 mm settled error, no displacement at spawn, no collision, no air, positive box and body margins, and ≤200 mm step in both centre floor and animated feet. Check the visible centre step separately at 200 mm.

At every changed position the [existing surface reader](evidence/buyer-turn-scene.mjs) compares controller height with core terrain and detailed rays through nearby streets, selected paving and buildings, excluding stock and terrace plants as floors. Test the centre and twelve points on a 150 mm ring against visible support and uncached wheel heights within 75 mm. Clip rigid faces to 0.20–1.72 m above floor for body clearance, positive while moving and ≥35 mm at the counter stop. Record terrace herbs separately. This omits rendered foliage detail, full animation and other residents.

* [66 initial trials](evidence/counter-end-walk.json) use 420 and 520 mm radii at 30, 60 and 90 Hz. Walking to the occupied centre fails all twelve attempts. With the buyer absent at produce, direct travel still crosses the six-step entry and sees up to 385.74 mm of controller change. Stepping beside the buyer reaches the porch and produces air. Even aiming directly for (0, 1.72) crosses the stairs. Via (−0.40, 3.72) the same stop clears hard geometry, but a silver herb projects up to 112.08 mm into the allowance.
* [50 challenges](evidence/counter-end-stress.json) include four 60 Hz offsets of ±120 mm on both axes, 169.7 mm radially within the 170 mm arrival tolerance. At produce, keep the bend and stop at (0, 2.08). All 28 visitor walks with and without the buyer clear the hard surfaces, by at least 50.73 mm. The terrace vegetation margin sampled here exceeds 196 mm. Keep the occupied version as an adverse control since the stationary buyer is embedded. Even the nearest of these stops lies over 2.08 m from the selected fruit.
* At bread use (−0.87, 0.25) for the narrow visitor and (−0.95, 0.31) for the wide one. At 520 mm two shifted direct approaches cross one-step face 55, instance 24, by 73.33 and 56.68 mm. The controller records neither. Insert (−1.52, 0.79) before the same side stops. All 14 walks clear hard geometry by at least 62.72 mm and the standing buyer by over 159 mm. The [reach records](evidence/counter-end-reach.json) show five wide visits over 800 mm horizontally to the crown despite remaining within 800 mm of the older near-edge target. These side stops borrow the seller’s space.

## Leave room for the seller

![Bakery visitor going around the stationary seller and the two tested elbow heights](visuals/counter-end-touch-20261219.png)

The [additional 54 walks](evidence/counter-end-seller.json) retain a 420 mm seller at (−0.86, 0.20) from the [installed pair study](evidence/buyer-turn-plan-70c5bc9a.json). All six occupied side attempts stop against that person. After the first buyer is absent, aiming directly at the earlier front goals still hits the seller in all six. Three stop outright. Removing the first buyer is a separate initial condition. Their departure and the seller’s arrival remain untested.

In the [seller replay](evidence/counter-end-seller.mjs) take (−1.80, 1.35) then (−0.068, 1.35) and finally **(−0.068, 0.770)**. Retrace to the landing. At 60 Hz from the exact landing both widths walk 4.154 m outbound and take 1,333 ticks overall, about 22.22 s including the hold. In 14 trials the smallest margin is 32.73 mm at the seller, 48.80 mm at the stock box and 54.30 mm at the rigid faces, rounded. Largest floor step 12.35 mm, visible step 24.65 mm, ring difference 34.69 mm, sole sample difference 27.01 mm. The nearest cart remains over 5.83 m away. The seller is static. The 35 mm stopping test concerns rigid faces. Body discs use positive clearance, so the 32.73 mm separation remains a narrow margin.

The crown on face 1957 is 776.81–798.68 mm away horizontally. Keep both controls alongside the intermediate stop. The earlier width-specific stops in `across` reach 800.17 mm at 30 Hz. The closer `nearer` stop (−0.06, 0.755) has only 32.55 mm of hard clearance at 520 mm and 30 Hz, below the 35 mm stopping test. The chosen intermediate stop has only 1.32 mm spare in the horizontal reach test.

The [hand study](evidence/counter-end-reach.mjs) uses the [prior limb lengths](evidence/counter-load-arms.mjs) and [foot templates](evidence/counter-load-feet.mjs). Fit 45 samples to each 260 × 100 mm sole with ankles 290 mm apart. Bound leg length at 880 mm. Keep the projected hip–shoulder midpoint inside the midline interval of samples within 2 mm of support. These are hypothetical body dimensions. At each of the 14 intermediate stops neither upright reach nor 180 mm shoulder advance with a 60 mm hip drop spans the distance. With 280 mm advance and a 100 mm drop, the nearer arm needs 627–644 mm of its 700 mm span. The midpoint has 35 mm to the forward limit.

Fit one elbow at a time between 325 and 375 mm segments. Lower a 40 mm radius palm from 100 mm over final contact in 21 samples. The original elbow direction fails the conservative seller gap in all 14 tests. Change its vertical pole component from −0.45 to +3 before projection perpendicular to the arm axis. The same shoulder and palm then leave over 100 mm at the seller. This is the only tested elbow correction on these intermediate stops. Deduct half the spatial sample interval along each limb. The broad arch13 wall boxes alone give a negative bound. Checking the triangles removes it. This arm test excludes plants, most street decoration and any motion between the 21 sampled poses. The stock’s highest plane leaves just 2 mm under the forearm allowance, with the palm tangent to loaf one. This tests a touch only. No articulated approach from rest, moving grip, free arm, torso clearance during bending, balance under load or seller gesture is certified.

## Independent challenge and replay

For yard-reader, offset the 30 Hz wide arrival again, test the seller turning, verify the front step and run the longer detour on the uninterrupted [cart clock](PROVISION-FINAL-20261219.md). Keep the [prior return](YARD-READER-RIVER-20261219.md), domestic privacy, threshold, phase, flora, traffic and D09 objections open. The [street evidence](../AGORA_QUARTERS.md#walls-roofs-and-work-at-the-street) and [privacy principle](../../data/history/principles.json) guide an exterior trial only. These plots, trades, merchandise, people and their presence are interpretive. No actual ancient address, permission, wealth or occupation inferred. No scene, bakes, shared inputs, historical record or Chrome changes.

Run serially from checkout 63e5d22 with existing edits, local assets and no timing reservation. Node 25.1.0. The five ledgers include SHA-256 inputs. Prefixes for central input 719465eb, site 7e7b7cf6, ground bab9d6a5, walks 6ee849ef, stress 21b06607, reach 79190cb7 and seller cf766cc5. The [seven new checks](evidence/counter-end-check.test.mjs) and 26 selected adjacent tests passed. The 170 local trials cover 168,994 updates including failed controls.

~~~sh
set -eo pipefail
export UV_THREADPOOL_SIZE=1
d=docs/coordination
e=$d/evidence
p=$e/counter-end
for k in ground walk stress reach seller
do
  if test "$k" = stress
  then
    node --single-threaded --v8-pool-size=1 "$p-walk.mjs" --carts --stress | cmp - "$p-stress.json"
  else
    node --single-threaded --v8-pool-size=1 "$p-$k.mjs" --carts | cmp - "$p-$k.json"
  fi
done
for k in section plan touch
do
  node "$p-$k.mjs" | rsvg-convert | cmp - "$d/visuals/counter-end-$k-20261219.png"
done
node --single-threaded --v8-pool-size=1 --test --test-concurrency=1 --test-skip-pattern='concurrent processes' "$e"/{counter-end,buyer-turn,provision-counters}-check.test.mjs test/{athens-timeline,merchant-frontage,house-approaches,cart-motion}.test.mjs
node tools/athens.mjs check
~~~
