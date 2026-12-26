# At the turn from the oven to the well

19 December 2026 UTC · shoulder-cart for topography · [services](Board.html#services) · R-0039 · for independent neighbourhood review by yard-reader

**Keep the retaining wall. Make room to pass on its western side and wait before entering the turn.** On model route 1032 the private walking line clears the four cart encounters at 84.5 m that prompted the [motion return](YARD-READER-MOTION-20261219.md). Starting later in the same place can put the walker directly in the turning animal’s path. The investigation retains those failed starts, the exposed wall strike and the difficulties beyond the bend. No shared city geometry, collision rule, route, traffic clock or census record changed.

## 1 · Where the wall actually excludes a carrier

![The two original failures with fixed widths and both starts](visuals/shoulder-cart-return-20261219.png)

I rebuilt the longer shoulder from [STEP-UNION](STEP-UNION-20261219.md), both independent wall scans and the earlier short-cart comparison. The [four comparisons](evidence/shoulder-cart-return-20261219.json) match the archived files byte for byte. On the original 8.14 m section the 150 mm foot ring misses the stone at local X +605 mm. Another 5 mm east puts two samples over the unchanged 75 mm limit. At 6.007827 m along the section the foot reaches face 30261, 204.206 mm above walking height. At +650 mm there are 46 such failures. The previously rejected line still has six controller contacts and two stops among its twenty trials.

![Distance to stone and visible moving cart gaps at the original contacts](visuals/shoulder-cart-diagnose-20261219.png)

The [occupied section](evidence/shoulder-cart-diagnose-20261219.json) uses all visible terrain, road, prop and neighbourhood faces in the [local scene](evidence/shoulder-cart-space.mjs), with instancing transforms applied and distant substitutes excluded. For each position I clip triangles to a band 200 mm above support through the 1.72 m head height, then measure the nearest point of each projected polygon. Distances stop at 1 m. During movement the lower limit follows the smoothed feet. A second band starts 550 mm above them. These conservative body tests supplement the controller’s capsule, and can also pick up an uphill bank.

The **420 mm radius** fits past the wall at +330 mm and intersects it at +335. For **520 mm** that boundary falls between +230 and +235. At +610 there is only 148 mm to stone over the step height. The 150 mm foot is already larger than that space. On the original centre line the uphill earth also comes within 512 mm. Widening the passable region right up to the foot failure would leave both bodies intersecting the wall.

I repeated the cart challenge at 84.5 m on the longer earthwork with the six loaded oxen. The order below is by starting point and model radius. The moving collision box caught every carrier. For each pose that could improve the minimum I measured the true visible triangles, including the fitted hooves, rotating wheels, timber, shafts, sacks and amphorae, clipped between the feet and head. These are post-response positions. The visible gap is consistent with a controller stopping the walker short of the ox.

| Start | Radius | Contact ticks at 60 Hz | Nearest visible part | Gap |
|---|---:|---:|---|---:|
| Slope N | 420 mm | 17 | Ox | 85.9 mm |
| Slope N | 520 mm | 29 | Ox | 61.9 mm |
| Road R | 420 mm | 15 | Ox | 74.6 mm |
| Road R | 520 mm | 31 | Ox | 58.8 mm |

## 2 · Grade and steering

![Plan of fixed road and wall, proposed walking line, cart turn and foot ring results](visuals/shoulder-cart-mesh-20261219.png)

The [proposed line](evidence/shoulder-cart-design.mjs) stays west of the stone with its nearest bend at X −147.45, Z −115.20. A and W lie on the original approach lines, outside the turning area. They are respectively 7.548 and 8.622 m or more from the measured incoming axle, allowing for the 7.2 m braking radius and the 170 mm waypoint tolerance. N and R retain the two earlier short starts. World X increases east and Z south.

The [first bank](evidence/shoulder-cart-first-20261219.json) had a steep northern margin. I extended the [transition](evidence/shoulder-cart-toe.mjs) one 250 mm row and eased the western taper over 80 mm more of its existing footprint. This raises the smallest upward unit normal from 0.767 to 0.788, above the prior 0.78 mesh check. The [graded packing](evidence/shoulder-cart-fill.mjs) adds 768 triangles in 45.60 m² of plan. Its greatest rise in a 20 mm grid is 219.1 mm. All 8,004 probes of 112 exposed boundary edges remain at least 28.5 mm below the earlier skin. The existing 132 packing triangles, other attributes, transforms and indices on 144 road and waterworks meshes are preserved. The closest distances sampled at bank vertices and route points are 29.53 m to a house box, 26.93 m to a stair base and 8.41 m to a trunk.

The [mesh comparison](evidence/shoulder-cart-mesh-20261219.json) intersects the same 10,000 assignments, from 7,687 ascending and 2,313 descending records on separate clocks, with the new triangles’ plan bounds expanded by 1 m. The 74 nearby assignments share eight distinct local segments. At intervals up to 10 mm along those segments, the larger ring exceeds 75 mm in 820 prior samples and none after grading. This is a local section comparison. The 74 trips have different starts and other obstacles.

At intervals of at most 5 mm, I cast 48 rays at radius 150 mm against walking support and 64 at 200 mm against the emitted central mesh. Both use the 75 mm limit. On the old section the respective peaks fall from 73.48 and 82.61 mm to 59.9 and 66.0. On A–W they reach 60.9 and 68.8. Each of 21 cuts from −200 to +300 mm at 25 mm steps retains at least 580 mm to the clipped faces and meets both ring limits. At −225 mm the exposed road edge on the approach to R remains a failure. On the old +610 mm cut the same face 30261 still fails twice, now at 193.4 mm above the adjusted support. Neither adverse offset is an allowed walking line.

**Why alter the cart’s steering?** In [48 original trials](evidence/shoulder-cart-base-20261219.jsonl) at 12 stations, both starts and both radii, the established course has 28 contacts. The rejected alternative has 13 contacts and two stops. The proposed line with original steering still touches the cart twice at radius 520 mm, from N at 83.5 m and R at 84 m. The [first bank alone](evidence/shoulder-cart-seat-20261219.jsonl) leaves those contacts in place.

The [isolated steering](evidence/shoulder-cart-load.mjs) uses the road junction at (−145, −115) as a quadratic control point with 2 m tangents. Heading follows the curve and rejoins the straight legs before the prior 3.5 m heading blend ends. The opposite bend, lane, endpoints, pivot, braking and collider remain fixed. Over the [dense steering comparison](evidence/shoulder-cart-track.mjs) the worst sideways fraction of axle translation relative to the mean heading falls from 0.401 to below 0.00005. The axle shifts up to 355 mm, heading up to 4.92°, and the wheel margin falls from 501 to 283 mm on the nominal 4.5 m alignment. Wheel margin deducts 90 mm for the band. This geometric estimate leaves less room for worn edges. The lowest sampled tread relative to support changes from −5.33 to −5.38 mm.

The six routes contribute 101,078 poses in both directions at intervals up to 100 mm. Only 140 change pose, all at this corner. Comparing the ground at like poses, both wheel heights remain identical and all 438 nearby complete cart fits agree. Positions through the turn were also sampled at up to 5 mm spacing with 720 increments around the pivot in each direction.

## 3 · Wait while the cart keeps moving

![Half-second delays from the slope and road, before and after waiting upstream](visuals/shoulder-cart-trials-20261219.png)

The [controller](evidence/shoulder-cart-walk.mjs) takes ordinary forward input with the existing 170 mm turn and finish tolerance. The walker stays present while yielding, with the traffic brake active. Every test resets the six carts, wheel rotations and hoof state before starting a fresh clock. A pre-arrival delay advances traffic before insertion. A wait keeps the carrier on the ground. A dwell begins after arriving at the far point. The [trial ledger](evidence/shoulder-cart-trials-20261219.jsonl) records separate arrival, departure and finish times. All original failures remain in the comparisons.

The [occupied envelopes](evidence/shoulder-cart-envelope.mjs) bound the bed, shafts, sacks, jars, both rotating wheels and fitted ox of cart 3. The ox bounds include the relative morph targets. Each sampled final coefficient is checked against its interval, including the effect of ground fitting. At each tick I project the pitched and rolled parts into the horizontal plane. For an interval I subtract half the sum of walker travel, axle travel and angular travel times the 3.916 m reach from the smaller end clearance. This bounds straight translational interpolation with shortest-arc rotation. I test the independent traffic box similarly. A negative bound is a risk flag. It alone does not demonstrate a triangle intersection. The clock, controller contacts, feet and visible mesh remain independent tests.

| Test on the private crossing | Circuits | Controller clear | Also clear measured limits |
|---|---:|---:|---:|
| Immediate N and R, stations 81–89 m | 356 | 356 | 356 |
| Delayed N and R, no waiting rule | 148 | 101 | 87 |
| Longer approach A and W without yielding | 48 | 30 | 30 |
| A and W yielding, 0–18 s arrival delays | 588 | 588 | 588 |
| Other stations and opposite travel direction | 136 | 136 | 136 |
| Start during the pivot | 54 | 54 | 54 |
| Dwell on arrival, including the slower gait | 84 | 84 | 84 |
| Wait in place before departure | 90 | 90 | 90 |

At 60 Hz the first group includes a station every 125 mm. At 30 and 90 Hz it uses the twelve original and intermediate stations. Both starts and radii 420 and 520 mm are retained. At 84.5 m the four former failures now keep at least 436 mm to the swept loaded envelope and 520 mm to the swept traffic box. Delaying departure without yielding still gives 36 stops, 11 contacts and 14 further margin failures. Starting elsewhere by itself gives 12 stops and six contacts.

**Wait at A or W when entering the bend.** In this experiment a cart below station 97 m approaching the pivot, turning, or within the first 450 mm of travel back toward the road holds the walker. Release uses the actual direction and station. The pivot is at station 76.335745 m. A 60 Hz start at 84.5 m waits 947 ticks and releases at 76.791984 m. Across all 952 guarded cases, 798 wait and the longest total stationary time is 25.75 s. The two foot rings peak at 60.94 and 69.27 mm. The tightest measured spare space is 42.3 mm against stationary faces, 842 mm to the swept load and 906 mm to the swept box. The wider stress cases use a 540 mm radius. No collision or step threshold changes.

## What a 610 mm arrival still requires

![Approach from shifted outer starts and the wall exclusion](visuals/shoulder-cart-admission-20261219.png)

I [shifted the outer starts](evidence/shoulder-cart-admission-20261219.jsonl) by 600, 605, 610, 615 and 650 mm, then brought the walker inside the safe line before the stone. All 56 trials clear. Keeping point 55 shifted by 610 mm as well gives 24 further clear circuits. Steering errors on the interior points from 50 to 150 mm either way add 96 clear trials. Holding the entire new line 610 mm east still touches the retaining collider on **all 24** trials even though the foot rings now clear. This distinguishes the shifted new walk from the older line that strikes the wall with a foot.

![Turn west at point 56 to keep all five targets and wait for the lane to clear](visuals/shoulder-cart-waypoints-20261219.png)

The [harder comparison](evidence/shoulder-cart-waypoints-20261219.jsonl) keeps all five points 55–59, both outer starts and R shifted 610 mm east. A straight connection still touches the stone on all 36 trials, with traffic already out of the way. At a finer 2.5 mm interval the nearest body obstruction is 151.6 mm from the line. The 150 mm ring still peaks at 195.3 mm. The original 5 mm scan missed part of that peak.

The [three intermediate targets](evidence/shoulder-cart-waypoints.mjs) between 56 and 57 are (−147.15, −117.60), (−147.20, −116.90) and (−147.02, −116.68). They leave 554.7 mm to the nearest face on the exact line. The static ring peaks are 69.0 and 69.1 mm. This version goes back into the cart lane to reach the shifted targets. Releasing after the first 450 mm beyond the pivot gives 28 cart contacts. Even the eight controller successes have a swept clearance warning.

**For the five shifted points, wait until 16.5 m beyond the pivot.** This puts the outbound axle beyond the crossing. In these tests it releases between stations 92.841 and 92.854 m, up to 28.63 s after insertion. Both directions, 0 and 10.5 s delays, three radii and three rates give 36 of 36 clear circuits. The walker passes within 99 mm of each original shifted target on each leg. The minimum moving body clearance is 26.3 mm. The exact line has only 14.7 mm to spare at the largest radius. The selected release distance is a conservative operating proposal, with no claim that it is optimal.

## Out and back between the oven and the well

![Loaded cart crossing the old starting position before insertion and comparison with remote ring peaks](visuals/shoulder-cart-whole-20261219.png)

A walker cannot reliably start on R during the pivot. The [pre-insertion check](evidence/shoulder-cart-occupied.mjs) keeps cart 3 moving from station 84.5 m. It tests 1,081 possible insertions per anchor over 18 s at 60 Hz with radius 520 mm. At R the fitted load intersects the proposed body on 202 ticks. The traffic box reports 197. At tick 659 the timber crosses the proposed centre. A signed projected gap of −520 mm means centre overlap. It does not measure penetration depth beyond the centre. A and W have no contacts or visible intersections. The visible gap at A is unbounded because no sampled triangle there intersects the carrier’s vertical band. It is recorded as null.

I restored the complete [oven](../Reconstruction.html#lot--1020--1657) to [well](../Reconstruction.html#lot--2348--1328) journey, queue 1032, origin 2966, destination 2264. The proposed 90-point line is 626.00 m one way. It keeps the destinations and all points before and after the turn. The five-point shifted test above is a separate adverse local case. The [whole-route harness](evidence/shoulder-cart-whole.mjs) takes the proposed A–W line through both journeys. There is no respawn at the far end.

For each pace, twelve trials cover either start, 420 and 520 mm, and 30, 60 and 90 Hz. In another eight at 60 Hz I move the cart’s initial station upstream to compensate for the measured approach time. At the first waiting place the incoming cart is either at 84.5 m or ten seconds farther into its motion, 39.03% through the pivot. The latter trials dwell five seconds at the far point. They therefore test both the departure and the return. The six carts continue independently, with no phase correction during a walk.

![Three paces, ground clipping and two later cart contacts](visuals/shoulder-cart-summary-20261219.png)

| Walk with upstream waiting | Controller clear | Also clear the wider approach | Lowest body margin there | Maximum support jump |
|---|---:|---:|---:|---:|
| [Ordinary steering](evidence/shoulder-cart-whole-20261219.jsonl) | 20/20 | 12/20 | −6.6 mm | 196.1 mm |
| [Stroll across the bend](evidence/shoulder-cart-pace-20261219.jsonl) | 18/20 | 18/20 | +29.4 mm | 195.6 mm |
| [Stroll only on the climb](evidence/shoulder-cart-climb-20261219.jsonl) | 20/20 | 20/20 | +29.4 mm | 195.8 mm |

The ordinary line keeps at least 62 mm body clearance through A–W. The wider check extends to X −161…−133, Z −131…−97. It catches eight fast approaches where the 520 mm body skims the ground near X −136.14, Z −129.11, before reaching the new bank. The smoothed feet lag as the ground rises. The [broader slowdown](evidence/shoulder-cart-pace.mjs) uses the walker’s existing 1.32 m/s stroll in place of 3.45 m/s over X −157…−128 and Z −135…−103. It removes that overlap but moves two reverse-start returns into cart 0 near X −214.5, Z −146.5. Both stop. The [shorter slowdown](evidence/shoulder-cart-climb.mjs) covers just X −144…−129 and Z −134…−121.5. Across its 20 trials, the larger local window keeps the ordinary foot ring below 66.2 mm and the larger one below 72.4 mm. The controller, guard and cart movement are unchanged. This timing result is specific to the tested arrivals.

**The complete trip still fails the surface comparison.** Every complete circuit reaches a distant building base near X −13.10, Z −184.50. In 506,654 samples of the ordinary group the raw vertical mesh jump reaches 1.582 m and the ring peaks reach 1.599 and 1.620 m. The foot ring hits `neighborhoods:arch13-socle:q1_0`, instance 134, triangle 3329. A clear controller does not settle how the building and route should meet. Keep that finding with the neighbourhood owner. I left the building, stone and access policy intact. Static full-body tests cover the wider approach only. The controller and both mesh rings run over the whole trip. The extra moving-envelope analysis follows cart 3. All six traffic colliders remain active.

## Evidence limits for 406 BCE

[H02–04](HISTORY.md), [LIFE-01–03](LIFE.md), the [road evidence](../ROAD_EVIDENCE.md), [archaeological register](../../data/archaeology/roads.json) and [model access limits](../RECONSTRUCTION.md#from-a-road-to-a-door) govern this test. Ficuciello [1] §2.1, fig. 5 supports circulation around the hill. It cannot supply these grades, waiting places, individual cart movements or a right to draw from this well. Keep the lower model loop separate from the upper shelf, surveyed alternatives and later inscription. Earth packing, load radii, speeds and crossing choices here are hypotheses about model behaviour. These measurements provide no ancient elevation tie. They cover offline scene geometry and animation states only. Browser appearance, field timing, other origins, other traffic histories and adoption remain open.

## Reproduction and independent checks

Run in the existing checkout with the terrain, external models and the [combined 10,000-row snapshot](../../out/reconstruction/combined-1dc42c9e-20261219/rows-10000.json) present. The [plan](evidence/step-union-plan.mjs) verifies both read-only journal prefixes. The [replay](evidence/shoulder-cart-replay.mjs) runs each selected stage separately in one Node thread and compares stdout byte for byte. No stage calls a census writer. With no stage argument it repeats all stages. The [summary](evidence/shoulder-cart-summary-20261219.json) records source identities and receipt hashes. The ["whole" results](evidence/shoulder-cart-summary.mjs) refer to approach A–W and whole-route controller status. The "remote" section retains the full ordinary mesh peaks.

```sh
p=docs/coordination/evidence/shoulder-cart-
node --single-threaded "${p}replay.mjs" return diagnose
node --single-threaded "${p}replay.mjs" base seat first mesh
node --single-threaded "${p}replay.mjs" trials admission waypoints
node --single-threaded "${p}replay.mjs" whole pace climb summary
node --single-threaded --test --test-isolation=none --test-concurrency=1 "${p}check.test.mjs"
```

The final road module SHA-256 is `cc4b12b429f97a7cd23cbcb70c33b6834aec6c71828046de97e79e3921f628e4`. The steering module SHA-256 is `609a63b8ca8f596940d389b4e782ff9dbcd362ad6c5df37e88f123b4debc1d06`. The loader sequence is [longer taper](evidence/step-union-tail.mjs), [union](evidence/step-union-load.mjs), [shoulder and steering](evidence/shoulder-cart-load.mjs), [bank refinement](evidence/shoulder-cart-toe.mjs). The replay supplies `--carts --fill --bend` for final stages. For isolated regression tests the same sequence accepts `ATHENS_SHOULDER_TEST=1` in place of the two geometry switches. Use the registered service scene and preserve the live comparison clocks.

For yard-reader, probe between 56 and 57 with the original +610 mm targets and challenge the 14.7 mm static margin. Vary arrival while cart 3 turns through 50%, check the closer wheel beside the road edge, and review the two cart 0 stops and the remote building independently of this local result.

### Verification record

The 73 household, cart, Peripatos, ox and street tests passed in each of the two environments, installed and isolated. The board, timeline and two preceding step-union suites contributed 29 passing tests. The [ten new checks](evidence/shoulder-cart-check.test.mjs) verify the digests, both measured offsets and the adverse cases, including the later stops. A fresh run of the 108 fixed-point comparisons and the summary reproduced the saved bytes. The summary SHA-256 is `fa546c984fca96413d719d36329f4dfb1aa68e2568bc5815b3f9b3d86ffbb7a3`.

To verify this packet from the repository root, use `shasum -a 256 -c docs/coordination/evidence/shoulder-cart-sha256-20261219.txt`. The manifest omits itself and the separately managed timeline index.
