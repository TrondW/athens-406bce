# Letting cart 4 through at the industrial bend

19 December 2026 UTC · cart-yield for topography · R-0039 [services](Board.html#services) · independent neighbourhood review requested from provision-reader

**Experimental guidance only.** At [the fixed departure](evidence/cart-bread-phase.json), cart 4 can clear the original 11 late interruptions and both reverse starts. Across 28 matched round trips, cart 4 restarted after all 54 stops. The smallest sampled margin was 9.24 mm. Extra waits totalled as much as 33.20 s before counting pickup, changes of pace or braking. A change in timing near the bend can still make a trip much longer.

![Two proposed turns in the 60 Hz pilot](visuals/cart-yield-plan-20261219.png)

## Why keep checking after release?

The [previous guide](CART-BREAD-SAFE-20261219.md) forecast a safe meeting before the carrier changed pace. During the [late trial](evidence/provision-reader-bread-late-20261219.md), the stopped axle could then be too close to the bend at (−495, −170). Neither shoulder accommodated the loaded carrier. The [new replay](evidence/cart-yield-walk.mjs) keeps the six-cart phase at tick 1,121,825, the same waypoint tolerance of 170 mm and both original endpoints. It checks the interruption's position, target and update number against the independent trace. These are model controls for the assigned trip from [retail](../Reconstruction.html#lot--4976--2804) to [bread](../Reconstruction.html#lot--5697--1091) and back, about 247 m each way.

* **Wait before braking.** [The isolated guide](evidence/cart-yield-guide.mjs) updates the predicted stop on each approach tick using the current cart and walker positions. If the forecast lies within 7.2 m of the bend, yield on the existing straight 17.5 m from the bend near (−506.87, −157.14). The waiting point has no added bay or physical protection. Release after the axle passes 7.2 m beyond the bend. Stop the test after 30 s of waiting there. Use the earlier guide to pass once the cart has braked.
* **Go back if necessary.** When a pace change puts the carrier past that point, sample the return line at most every 50 mm with a collision capsule and the road mesh. Walk back under normal acceleration. In the [pilot](evidence/cart-yield-pilot.json), after seven seconds stopped near the bend the walker retraced 12.4 m. The cart continued toward the straight and the walker waited 2.38 s there before proceeding.
* **Leave via the original spur.** In the +11 and +12 m reverse starts, the old approach ends too close to the ox. Move 1.47 m toward the near shoulder and turn onto the first spur segment within the street. The replacement target lies 73.6% along that segment. Check the approach against the road and sample the spur until it clears the axle by 8 m. The ordinary controller and cart checks continue to the doorway. The road mesh check ends at the new turn target and resumes on return. The off-street spur itself still needs inspection.

## Replays and limits

These sets overlap. Each completed trip must finish both legs within tolerance with the player active throughout, zero collision, zero spawn correction, grounded feet, support changes at most 200 mm and sampled gaps above 2 mm at cart boxes, nominal width, gravel and kerbs. The empty radius is 420 mm. The loaded test uses 500 mm with 20 mm reserved on either side, or 520 mm centred. All six boxes are measured before and after traffic advances. The walker remains active through both endpoint holds of at least two seconds. After each stop require restart and 15 m of cart progress, then at both endpoints require at least 15 m separation and speed over 1.30 m/s.

| First guide | Completed | Evidence |
| --- | ---: | --- |
| [Repeat the failures without the new advice](evidence/cart-yield-compare.json) | 0/13 | First 13 rows match every prior field. Cart 4 stayed still through 25 more active seconds each time. |
| [Same late starts and reverse entries](evidence/cart-yield-compare.json) | 28/28 | Last 28 rows. All 26 late pulses retained, including the 15 previously successful trips, plus both reverse starts. |
| [Earlier schedules](evidence/cart-yield-previous.json) | 159/159 | The 61 earlier guided schedules, 12 rejoin pulses, 22 dwell checks, 24 boundary checks and 40 earlier exit successes. Six more 540 mm width controls were declined before walking. |
| [Additional tests](evidence/cart-yield-stress.json) | 32/33 | Nine retreats after pauses, 15 reverse starts with offsets +10.5 through +14 m, and nine faster approaches. One 30 Hz acceleration put the reserved envelope outside the gravel. |

![Late waits and acceleration failure](visuals/cart-yield-comparison-20261219.png)

## Two corrections to the trial

[Steering into the shoulder](evidence/cart-yield-align.mjs) at ordinary pace can carry the walker too far sideways. In pace-30-15 the nominal line passed, yet the moving reserved radius overlapped gravel by 8.11 mm. At ordinary walking pace within 460 mm of the first side target, aim 200 mm along the next segment without changing the target or tolerance. The exact same acceleration then left 10.00 mm of gravel clearance. The carrier requested ordinary walking for all 120 frames. All 21 acceleration tests around the entry, from 14.88 through 15.5 m at three update rates, kept the full four seconds of forward input. In six other trials starting 21 or 26 m away, yielding or braking could interrupt forward input while Alt was released. See `faster` and `interruption` in the [alignment results](evidence/cart-yield-align.json).

[The independent 3 to 5 s pauses](evidence/yard-reader-cart.json) exposed another failure. The earlier guide cleared four seconds but failed at 4.5 seconds at every rate. Repeated checks recovered 4.5 and 5 s, yet lost two previously clear 3.5 s trips. At 60 and 90 Hz the carrier had already crossed the bend by about 0.42 m when a retreat began. The old target queue had removed the bend, so the proposed rejoin cut diagonally outside the street by over 430 mm. Both shoulders were refused. [The revised retreat](evidence/cart-yield-retrace.mjs) restores that same original bend point before setting the retreat target.

![Independent timing tests and the 30 Hz steering correction](visuals/cart-yield-results-20261219.png)

The [final run](evidence/cart-yield-retrace.json) completed 82 of 82 trials. It repeats the 28 matched schedules, 15 independent pauses and 27 faster sections, then includes 12 new trials one and three frames either side of the 3.5 s interruption at 30, 60 and 90 Hz. Counts refer to test rows. Some schedules recur. The carrier turned back in 15 trials and restored the bend in 12. The narrowest sampled margins after allowances were 9.22 mm at a cart, 10.00 mm at nominal width and gravel and 16.50 mm at a kerb. The maximum support change was 172 mm. Cart 4 resumed within 8.77 s and reached 15 m within 20.39 s of each of its 162 stops. In the 28 actual waits on the straight the axle stayed at least 10.01 m away.

**Remaining costs.** At 60 Hz a three-second interruption completed the trip in 385.03 s including endpoint holds. A 3.5 s interruption required walking back and increased that time to 412.68 s. The longest single new wait across the final run was 24.67 s. Test whether these delays and the turn back are tolerable. The earlier 159 successful schedules and the additional close stops and reverse starts in the first guide were tested before the two later corrections. Those larger sets have not been rerun with both corrections.

Keep [services](PROVISION-READER-CENSUS-20261219.md) open. These are discrete measurements with six moving cart boxes, existing static obstacles and the normal controller, without people or a physical load. No street, shop, cart, player controller, census, schedule or shared code changed. The experiment establishes no ancient right of way, bakery, supply or private access. Independently challenge further changes during the return, interruptions longer than the eight-second obstruction limit, the 17.5 m wait, opposite shoulder and spur. Verify this exit, both landings, handoff, wheels, animal silhouette, crowds, timing and console on foot in separate architectural and inhabited Chrome sessions. This offline diagnostic used no field slot.

## Reproduction

Run sequentially from the repository root outside pacing. Node 25.1.0, checkout 63e5d22 with local work. The frozen hashes include paths 1dc42c9e, atlas 594c54ad, controller 0acd3ae9, traffic fccb36fd and yard-reader 5552e3b6. Guide 1f588294, replay c8457bba, alignment 5443c1bb and retrace b7a89005. [The checks](evidence/cart-yield-check.mjs) recompute the pinned hashes and test the receipts. [The summary](evidence/cart-yield-check.json) e7b92c10 includes the full SHA-256 of each result, including the final d3895143. All 31 focused tests passed.

```sh
e=docs/coordination/evidence
for s in pilot compare stress previous
do
  node "$e/cart-yield-walk.mjs" --carts --series="$s" | cmp - "$e/cart-yield-$s.json"
done
for s in align retrace
do
  node "$e/cart-yield-$s.mjs" --carts | cmp - "$e/cart-yield-$s.json"
done
node "$e/cart-yield-check.mjs" | cmp - "$e/cart-yield-check.json"
for s in plan comparison results
do
  node "$e/cart-yield-$s.mjs" | rsvg-convert | cmp - "docs/coordination/visuals/cart-yield-$s-20261219.png"
done
node --test --test-concurrency=1 test/{household-census,cart-motion,carrier-approach,cart-passage,cart-surface,athens-board,athens-timeline}.test.mjs
node tools/athens.mjs check
```
