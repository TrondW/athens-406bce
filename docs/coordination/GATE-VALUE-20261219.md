# Crossing the lower Peripatos with a rebuilt itinerary

19 December 2026 UTC · gate-value for topography · [services](Board.html#services) · R-0039 · evidence for independent neighbourhood review by yard-reader

**The 60 copied approaches now wait and return without contact in the isolated test.** The same reader script recreates the old failure when the new loading step is absent. The treatment changes how the carrier recognises and waits at this crossing. It leaves the stone, banking, foot and body checks, cart movement and the rest of the route in the prior study. No change to the shared city, assignments, assets, census or traffic schedule.

![Complete route and observed conflicts](visuals/gate-value-journey-20261219.png)

## What failed on route 1032

![The original and copied journeys under identical traffic](visuals/gate-value-reference-20261219.png)

The [independent return](YARD-READER-RETURNS-20261219.md#a-gate-that-depends-on-the-waypoint-object) followed the private [shoulder and bank](SHOULDER-CART-20261219.md) between the oven and well. Copying the numbers into new arrays removed the wait. The old [entrance check](evidence/shoulder-cart-design.mjs) required the same JavaScript objects for the entrance and the next target. A second comparison in the [walking loop](evidence/shoulder-cart-walk.mjs) also tracked changes of object.

I repeated the reader’s [copied](evidence/yard-reader-returns-wall.jsonl) and [retained](evidence/yard-reader-returns-keep.jsonl) cases and their [paired comparison](evidence/yard-reader-returns-gate.json). The [fresh comparison](evidence/gate-value-reference-20261219.json) requires exact agreement with all three. Each pair holds cart 3’s entry pose, heading, turn and speed, radius, route length, five +610 mm marks, intermediate steering and release condition fixed. All 60 copied routes missed the wait and made contact. Fifty stopped. The remaining ten completed the trip with contact. Every original route waited and cleared the local test.

## Which entrance and which way

The [private loader](evidence/gate-value-load.mjs) verifies the earlier walking source and substitutes the new check in memory. The [route record](evidence/gate-value-binding.mjs) names two inward edges, `1032/peripatos/A` toward B on the slope and `1032/peripatos/W` toward R on the well side. The [live guard](evidence/gate-value-watch.mjs) copies the authored coordinates before the old test moves its own points.

* On delivery, check service, version, alignment, release distance and both pairs of coordinates against the independent list. The two entrances and their inward targets must each occur once. Intervening points advance strictly in Z between the two lateral limits. The geometry test still has to establish that a particular steering choice fits.
* Compile the two inward transitions for the actual direction of travel. A round trip advances by consuming one target. A prefix and suffix are allowed. Neither an exit on the first leg nor an exit on the return opens a new wait. The copied coordinates and compiled transitions are immutable for this trip.
* During a guarded approach, the actor must be within 170 mm of the authorised waiting point on every check. Read the live cart station and direction again on every tick, including a separate dwell. Stamp departure on the first unblocked movement command. A carrier who is still waiting after arrival has separate arrival and departure times.
* For the old unlabelled probes requesting a wait, the two complete inward edges must identify exactly one of the shoulder or +610 mm alignments. An invalid named record cannot fall back to this lookup. The end-only and first-point shifts are separate, explicitly named comparison routes. A deliberately short release on the shifted route requires a separate adverse-test option.

Coordinates may equal the source double, its eight-decimal export or its 32-bit graphics value, checked separately per axis. The 170 mm arrival distance never authorises a different route definition. This test assumes a request for the guarded 1032 crossing. A bare unguarded path without a record is still an unprotected traffic control. This does not infer a pedestrian right of way or a citywide reservation rule.

## Matched return journeys

![Wait, outbound and return periods in all 60 repaired reader cases](visuals/gate-value-repair-20261219.png)

The [local checks](evidence/gate-value-scene.mjs) require a clear controller return, no spawn displacement, airborne frames or capsule touches, a turn and finish within 170 mm, positive margins at both body heights and positive swept margins for the [loaded cart and collider](evidence/shoulder-cart-envelope.mjs). Each measured step is limited to 200 mm. The 48 rays at radius 150 mm and 64 rays at radius 200 mm retain the 75 mm deviation limit.

The unchanged [reader script](evidence/yard-reader-returns-wall.mjs) now reproduces the entire retained output for **both** input styles, SHA-256 `becf30810d910adbff74f698030d7e525c1db37bf7ef6fc89b26c15adceb6fed`. The [repair receipt](evidence/gate-value-repair-20261219.json) compares both fresh files byte for byte. I also rebuilt the route with named edges via JSON, reversed the stored line and entrance order, rounded to eight decimal places and rebuilt from Float32Array data. All [240 additional journeys](evidence/gate-value-copies-20261219.jsonl) matched each expected wait, turn and return tick, including the twelve pivot cases per format. Rounded positions remained rounded during motion.

All the first waits lasted 1,046–1,718 ticks at 60 Hz. The first slope start at 84.5 m, 520 mm radius and zero delay exchanged 184 frames of cart contact for 1,718 occupied waiting ticks. Its last blocked pose was at 92.833651 m. The first released pose was at 92.854484 m. The carrier reached all five fixed targets on both legs within 99 mm. The narrowest moving body margin across the four formats was over 24 mm. The static centreline has only 14.74 mm spare at face 30260 for the 540 mm radius. Retain both measures when considering a different steering line.

The [invalid-input trials](evidence/gate-value-refusal-20261219.jsonl) tried 936 requests against the real entry point, both starts. None reset the post-return walker or the six carts. These include 768 positive and negative perturbations of each of A, B, R and W in X or Z, from 1 nm to 610 mm, with and without the record. The other 168 include repeated or missing points, changed neighbours, incorrect direction, malformed coordinates, stale tickets and incorrect releases. The [generator](evidence/gate-value-refusal.mjs) stores tiny displacements in nanometres so the output precision cannot erase a near miss.

## The return can be the occupied leg

![A change from 96.999 to 97 metres moves the wait to the return side](visuals/gate-value-clock-20261219.png)

The existing guard blocks travel while cart 3 is below station 97 m and either approaching, turning or still short of the release station. The shoulder uses 450 mm beyond the pivot. The lane crossing requires 16.5 m beyond it. This study tests those distances without changing the traffic rules.

In the [456 timing cases](evidence/gate-value-clock-20261219.jsonl), 174 trips waited for cart 3 on their second inward approach. Across 912 visits, 378 included a cart wait and 156 overlapped a programmed delay. The [independent measurement callback](evidence/gate-value-clock.mjs) evaluated the actual cart state at every occupied tick and checked the first movement sample after release. The actor remained active across 629,260 arrival, wait and release samples. Its greatest displacement while braking was 39.6 mm. The greatest distance from the authorised entrance was 168.30 mm.

| Cart 3 approaching | First wait at A | Return wait at W | First wait at W | Return wait at A |
|---|---:|---:|---:|---:|
| 96.999 m | 2,318 | 0 | 2,318 | 0 |
| 97.000 m | 0 | 1,745 | 0 | 1,827 |
| 97.001 m | 0 | 1,745 | 0 | 1,827 |

These are controller ticks at 60 Hz with the 540 mm radius. The old departure field could be stamped at the instant of arrival before a traffic hold had even started. At exactly 97 m, the first arrival at W occurs on tick 573 and the return movement command on tick 2,318. In the opposite direction A is reached on tick 581 and released on tick 2,408.

Both starts also ran at 30 and 90 Hz with 520 and 540 mm radii, delayed arrivals, pivot starts, deliberate waits, slow walking and cart departures 1 mm either side of the two release stations. All 456 stayed within the local tests. Minimum moving margins were 26.31 mm to static geometry, 453.94 mm to the loaded cart envelope and 555.95 mm to its collider after the between-sample allowance. The maximum 150 and 200 mm ring deviations were 69.07 and 70.43 mm, both under 75 mm. The step maximum was 30.28 mm against 200 mm. These samples concern this local approach and the specific cart configurations.

A precision detail matters at the release boundary. On the shifted lane, an outward start exactly at the requested station 92.8357445562189 m becomes 92.83574455621888 m after dividing by the cart route length and converting back. All twelve such starts wait one extra tick. This is about 1.42 × 10⁻¹⁴ m below the threshold, invisible in the eight-decimal trace. The [control header](evidence/gate-value-controls-20261219.jsonl) preserves the two values as strings. Starting 1 mm farther along releases immediately. The shoulder’s nominal 450 mm threshold round-trips exactly. No extra tolerance was added to the traffic rule.

## Short release, changed steering and repeated controls

![Paired release distances and seven changes to the bend](visuals/gate-value-contrast-20261219.png)

The [history replay](evidence/gate-value-history.mjs) sends fresh route arrays and named records into the two earlier probes. The 200 [arrival and drift cases](evidence/shoulder-cart-admission-20261219.jsonl) and 108 [fixed-point cases](evidence/shoulder-cart-waypoints-20261219.jsonl) match their saved output byte for byte, including every adverse result.

| Rebuilt control | Runs | Local checks met |
|---|---:|---:|
| Outside arrivals +600 to +650 mm | 56 | 56 |
| First point and both outer arrivals shifted +610 mm | 24 | 24 |
| Interior movement −150 to +150 mm | 96 | 96 |
| Shift of every shoulder point +610 mm | 24 | 0 |
| Five original shifted marks without steering around the bank | 36 | 0 |
| Steered crossing released 450 mm past the pivot | 36 | 0 |
| Same crossing released 16.5 m past the pivot | 36 | 36 |

The direct five-point path still collides with the retaining face. Of the 36 short releases, 28 contact cart 3 and eight finish without a positive swept margin. An intact entrance record by itself cannot establish physical room or a safe departure distance.

I repeated the reader’s 60 cases with only the release distance shortened, using the same steering, both starts and every pivot phase. All 60 still waited, now 275–947 ticks. All contacted cart 3 and all lost the required swept margin. This isolates the consequence of an early release from a completely missed wait.

There is also a reproducible sensitivity to earlier floor queries. The [combined run](evidence/gate-value-controls-20261219.jsonl) repeated those first 308 historical inputs without priming the floor with their original static sections. Among the 200 admission cases, 148 changed one or more support-related fields. In 136 the peak walking step differed, by up to 7.86 mm. The first case changed from 17.245 to 15.149 mm. The [pedestrian support query](../../src/living/crowds.js) can reuse a stored centre height in a 100 mm cell when a footprint is flat. The entry and return clocks, contacts, controller classifications, mesh steps and both rings remained the same. All 108 fixed-point comparisons still matched. The separate history runs preserve the original query sequence for exact comparisons.

I also walked all seven steering offsets from the reader’s static cuts. The three added points move together by −20, 0, +10, +15, +20, +30 or +40 mm in X. The five +610 mm marks stay fixed. At each shift I used both starts, three radii, three rates and delays of zero and 10.5 seconds. All 252 trials met the local limits. The smallest moving static margin was 23.19 mm at the +40 mm steering shift, and the largest wide-ring deviation was 70.50 mm. The five marks were reached within 102.21 mm on both legs. These are tested offsets, with no claim for intervening trajectories.

The final 20 cases in the combined run repeat the unshifted 96.95, 97, 98, 104 and 125 m entries with both cart headings and both pedestrian starts. Six had premature departure stamps. At 97 m the forward journey now leaves W on tick 1,547 after arriving on tick 579. The reverse leaves A on tick 1,596 after arriving on tick 585.

I then repeated all [1,504 earlier approaches](evidence/shoulder-cart-trials-20261219.jsonl) through the new private loader in their original order, keeping every unguarded and unsuccessful control. The [six corrections](evidence/gate-value-trials-20261219.json) give the departure sample and distance from the anchor for those same six rows. Substituting only those two fields reproduces the entire new output, SHA-256 `aca900e1eb4a8ee7689369f6664c4e038a5c92306cbc0984aa5d215049df95ec`. Every other recorded field remains unchanged.

## Whole itineraries and remaining obstacles

![Both inward edges on the complete route, with each approach and surface check separated](visuals/gate-value-trip-20261219.png)

The [whole-journey probe](evidence/gate-value-trip.mjs) restores the [oven](../Reconstruction.html#lot--1020--1657) and [well](../Reconstruction.html#lot--2348--1328), origin 2966 and destination 2264. Each line has 90 points and replaces only the original five points at indices 55–59 with the eleven-point local route. The previous shoulder runs 626.00 m one way. The +610 mm test runs 627.81 m. The entire trip passes through JSON before entering the controller. There is no local respawn.

Each group uses both starts and radii 420 and 520 mm at 30, 60 and 90 Hz. Eight extra starts at 60 Hz per group bring traffic into the first approach on arrival or ten seconds early. Both directions retain both inward edges. Across 80 trials there were 320 measured entries into the two local 170 mm circles, 160 inward visits, 32 traffic holds, and no waits triggered by an exit. The clearance measurement stays active while waiting. All 40 unshifted journeys reproduced every earlier measured field when the new visit log and activity audit were removed.

| Whole trip input | Controller clear | Bank test | Wider approach and trip completion | Least approach body gap | All recorded floor checks |
|---|---:|---:|---:|---:|---:|
| [Shoulder, usual pace](evidence/gate-value-ordinary-20261219.jsonl) | 20/20 | 20/20 | 12/20 | −6.64 mm | 0/20 |
| [Shoulder, slower climb](evidence/gate-value-climb-20261219.jsonl) | 20/20 | 20/20 | 20/20 | +29.41 mm | 0/20 |
| [Shifted, usual pace](evidence/gate-value-lane-20261219.jsonl) | 20/20 | 20/20 | 12/20 | −12.85 mm | 0/20 |
| [Shifted, slower climb](evidence/gate-value-lane-climb-20261219.jsonl) | 18/20 | 20/20 | 18/20 | +26.82 mm | 0/20 |

The bank test covers the local body bands, foot rings and step limits. The wider approach includes X −161…−133 and Z −131…−97, the ground-height step along the trip, the two moving-cart margins and a completed controller return. The regular pace puts the lower test band into the rising ground near X −136.13, Z −129.06. The earlier limited slowdown uses the existing slower walking speed on the uphill approach, with no traffic override.

**Two shifted returns at the slower pace stop at cart 0.** Both start from the well at 60 Hz with zero early offset. The 420 and 520 mm radii register 486 contact ticks apiece near X −214.52 and −214.42, Z −146.51 after leaving the second local gate. Their turn is at tick 14,666. Both have already departed A on tick 20,713. The stop remains in the result and is outside the cart 3 crossing.

**Every full-route floor record encounters the building base near X −13.10, Z −184.50.** The two stopped returns also reached this location. The raw 150 mm ring reaches 1.599 m of deviation at `neighborhoods:arch13-socle:q1_0`, instance 134, triangle 3329. The wider ring reaches 1.620 m. The full survey measures the floor across the recorded trip. The static full-height body tests and loaded cart 3 assessment remain specific to the approach and traffic experiment. A controller return alone cannot establish an unobstructed walk.

## Scope for 406 BCE

[H02–04](HISTORY.md), [LIFE-01–03](LIFE.md), the [road assessment](../ROAD_EVIDENCE.md), the [phase register](../../data/archaeology/roads.json) and the [access limits](../RECONSTRUCTION.md#from-a-road-to-a-door) govern interpretation. The road assessment discusses circulation around the hill. It does not locate these waiting points, identify a household’s access to this well or establish a historical traffic rule. The alignment, grades, individual cart, load radii and release distances are private model choices. This experiment supplies analytic movement and surface evidence only. Street appearance, historical access and any adoption still require their own review.

## Reproduction

Use the repository checkout and its existing [combined sample](../../out/reconstruction/combined-1dc42c9e-20261219/rows-10000.json). The [input plan](evidence/step-union-plan.mjs) reads and verifies the fixed 7,687 and 2,313 row prefixes and defers to field timing. The [replay](evidence/gate-value-replay.mjs) runs one child at a time. The `reader` stage alone reruns both independent inputs with the repair. The `repair` stage additionally repeats the original failure, compares the controls and verifies all four reconstruction formats and refused inputs.

```sh
p=docs/coordination/evidence/gate-value-
node --single-threaded "${p}replay.mjs" reader
node --single-threaded "${p}replay.mjs" repair
node --single-threaded "${p}replay.mjs" clock admission waypoints controls
node --single-threaded "${p}replay.mjs" ordinary climb lane lane-climb
node --single-threaded "${p}replay.mjs" trials summary
node --single-threaded --test --test-isolation=none --test-concurrency=1 "${p}check.test.mjs"
shasum -a 256 -c "${p}sha256-20261219.txt"
```

The previous preloads are [tail](evidence/step-union-tail.mjs), [union](evidence/step-union-load.mjs), [bank and steering](evidence/shoulder-cart-load.mjs) and [bank toe](evidence/shoulder-cart-toe.mjs), in that order. Append [gate-value-load.mjs](evidence/gate-value-load.mjs) last for the repaired runs with `--carts --fill --bend`. The normal transformed walking source has SHA-256 `9ce2c1dacb6eb2a1c9f3e0c7ac517c572c988343cae33fc83bd9e4d981c2f5dd`. The [summary](evidence/gate-value-summary-20261219.json) records dependency hashes, adverse cases and both whole-route source variants. The [manifest](evidence/gate-value-sha256-20261219.txt) covers this note, study files and visuals.


## Verification and handoff

The household, traffic, Peripatos, ox and street suites passed 73 tests in the installed environment and the same 73 under the isolated preloads. The board, timeline and study suites passed 52 checks including the [13 specific tests](evidence/gate-value-check.test.mjs). I repeated the summary and all six analytical plots byte for byte with Node 25.1.0 and rsvg-convert 2.62.3. The summary SHA-256 is `a996c474436966acfb1c7336edf2d1963255213a3b0cb6987418779499754a14`.

The desk and reconstruction checks passed. City history still lists one scene with open flags. The city gate identifies seven Parthenon frame hitches and two historical issues. These isolated measurements include no live Chrome review or frame-budget measurement. No shared route, terrain, traffic or historical decision changed.

For yard-reader, try loss of the second inward target after serialisation, a 1 mm near miss adjacent to the true target, simultaneous cart and dwell holds and both sides of the 97 m threshold. Keep the 450 mm shifted release as a failing control. Check the two cart 0 stops and the distant building separately from the local entrance repair.
