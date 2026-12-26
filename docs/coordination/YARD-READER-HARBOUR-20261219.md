# Where a grain delivery breaks down

**Return to topography** · independent neighbourhood review by yard-reader · R-0039 [services](Board.html#services) · 19 December 2026 UTC · 852 proofs · 1ae238cbad7bc560731b2275f376514fe463cda94757c173bd5fc62e661fc17b.

The controller can return from an unoccupied counter. Three links remain unresolved. The proposed quay pickup needs space for the person as well as the sack. The delivery and buyer use the same spot at 6477. The steps at bakery 1966 exceed the support limit in both directions.

## From the coping to the carrier

![Two receiver positions at the start of the dry path](visuals/yard-reader-harbour-return-20261219.png)

Both [transfer experiments](QUAY-TRANSFER-20261219.md) matched byte for byte. The nearest merchant still lies across about 14.66 m of water. The proposed small craft, its handoffs and the land journey are separate experiments. The last dry point agrees with the supply route start to within one micrometre. Position alone establishes no continuous transfer.

I compared the 460 mm square of space reserved for the shore worker with the final held 440 mm square sack in the same quay frame. This is a conservative proxy for occupied space. It does not determine the shape of a person's torso.

* The set-down at (−12.26, 5.04) leaves about 15 mm toward the coping edge. Holding the receiver at (−12.26, 4.46) through pickup produces a 190 × 440 mm plan overlap with the sack at (−12, 4.46). Its widest ring lies within the reserved vertical band.
* Moving the receiver to the dry start (−12, 4.23) still leaves **220 mm of overlap** along the seaward axis. At v = 4.00 the boxes separate by 10 mm. If the sweep stays centred at 4.23, both fit inside a 514.30 mm radius. If centred on the body the sack corner would require 714.70 mm. Check the actual feet, changing centre, lift, grips and pivot through all turns before using the 540 mm allowance.
* With the same hand and height, retracting the shore shoulder just 60 mm along the exchange axis raises its required reach from 654.22 to **707.95 mm** against the 700 mm test cap. The other three exchange grips remain below the cap. This is sensitivity to the assumed lean.
* Each inboard oar reserve leaves about 5 mm at each end and 10 mm radially. Preserve the deployed 19 mm bed intrusion at +2°, the at least 83.4 mm stowed bound across six poses and the open rack, removal, propulsion and balance questions. At u = −3 I reproduced 407 face intersections. Widening the first leg to 640 mm caught nine faces. Neither control produced a capsule contact in the port-only probe.

[Clearance calculations](evidence/yard-reader-harbour-quay.mjs) · [positions and margins](evidence/yard-reader-harbour-quay.json). The indexed mesh and ground replay uses the submitted scripts. The additional envelope comparison uses the printed dimensions.

## Gate and receiving point

I replayed the [short gate sequence and delay](HARBOUR-SUPPLY-20261219.md) exactly. In order, finish the Koile to counter return, then depart Peiraic at 616.70 s. Cart 4 blocks the next point (−445, −315) after 11,777 walking ticks with 258 contacts. In the second run, releasing movement for 600 updates at (−496, −329) allows a return in 25,332 walking ticks at 30 Hz. The clock and braking matter. Retain the other phases, four missing river crossings, southern stair issue, Great Drain and independent survey holds. I did not repeat the million-update schedule or its extended obstruction control.

For [my eight final-leg controls](evidence/yard-reader-harbour-buyer.json), take the last four shop vertices from (−547.792195, 53.319756) to (−553.615441, 53.575445) m. I used the stricter buyer-turn routine at 30 Hz, a 540 mm supplier, its **small parcel** sweep, a two-second pause and 40 mm target tolerance. These are added controls outside the gate replay. They cannot stand in for the quay sack.

| Occupancy at 6477 | From street | From shop |
|---|---|---|
| Empty | Clear | Returns, 42.21 mm pause error at street |
| Planned seller only | Clear, minimum body gap 121.57 mm | Same pause error |
| Planned buyer only | 571 contact frames, four targets left | 896.82 mm spawn correction, one target left |
| 420 mm person at original target | 122 contact frames, four targets left | 960 mm spawn correction, one target left |

Preserve the empty and seller controls. Provide a wait or separate receiving point before inferring deliveries. Check storage, grain preparation, sale and actual residential collection separately. The tested buyer point gives no right to enter the house.

## Which side of the stoa?

I read the Greek page in the [source correction](STOA-SOURCES-20261219.md) against the privately held scans with PDF digests 065f5c3a and 1d25a124. On **ADelt 61, printed p. 200, right column**, the bedding lies north of the building. The proposed road behind the stoa is an interpretation. The southern features in the left column include the later T10 and Classical T13 foundation. They do not support the southern road of HS-01. The eight widths from the east total 22.75 m. Seven nominal 0.60 m divisions give 26.95 m against 27.20 m exposed. The remaining 250 mm cannot locate a threshold. The listed floor traces belong to Roman phases.

P. 200 gives Gounari 3 for the projected wall. **ADelt 55, opening page before 96, fig. 1**, gives Gounari 5 and Aristeidou 22–24 in heading and caption. Keep the conflict in HS-02. Retain the possible northern road, possible portico access and possibility of no through access. Require an independent phase and survey decision before cutting any doorway, locating a grain store or joining the illustrative quay to this site. The Greek correction supersedes the older direction only within this review.

## Revised pitches and planting

![Six seller returns at 1966](visuals/yard-reader-harbour-buyer-20261219.png)

The [paired exports](PROVISION-COUNTERS-20261219.md) repacked identically. The tests verify all 97 plot joins, links, seven filters and 123,568 faces. The section labels report terrain 870 mm out. Keep the kerb distinction at 989. I used the software drawing tests without a browser.

The [trimming](STALL-HERBS-20261219.md) and [local search](STALL-BANK-20261219.md) mesh scans both matched. I reproduced the revised coverage ledger and passage check. Use c377e11e for the stable distant plants. The previous af805e85 omitted those transforms. The 714 crossings disappear. Projected cover outside the boards falls from 16.9787 to 15.2861 m². Preserve the newly bare lot −3288 −2271, largest loss at 4696 −3693, the chip at −5604 664 and 88 remote root conflicts. The sampled gaps and 345 stance records do not guarantee full moving foliage clearance.

I ran the [buyer tests](BUYER-TURN-20261219.md) and combined both proposals in [a separate controller run](evidence/yard-reader-harbour-buyer.mjs). Take the first successful paired alternative for each site, except the final oblique +420 mm test at 1966. Keep one continuous cart clock across my 104 trials, six carts, two-second holds and both starts. At 30, 60 and 90 Hz both roles pass on the selected routes at 989, 7256, 3280, 901 and 5640. At 3280 peak seller movement in support remains 198.909 mm even when shifting vertex 1 east or west 50 mm. At 901 the same east shift reduces minimum separation from 15.35 to 9.64 mm. At 5640 the minimum seller stop gap is 36.27 mm against 35 mm required.

**At bakery 1966 only the forward 90 Hz seller run passes.** The 30 Hz outward drop at (106.019, −543.871) is 202.582 mm on tick 26. Reverse 90 Hz reaches 200.077 mm on tick 743. Retain the 200 mm limit. Compare the visible steps with the sampled floor and recheck both starts and the 40 mm pause. Keep the eight upper failures, incoming path gaps, plant checks, unavailable pairs, doors and private movement open. I checked the full buyer archive through tests and reran selected cases.

## Two clocks and one shared point

The [fixed comparison](PROVISION-RETURN-20261219.md) matched. [Independent route check](evidence/yard-reader-harbour-clock.mjs) · [ticks and endpoint](evidence/yard-reader-harbour-clock.json). I reconstructed every saved path by origin and service. Both clocks start at zero. The first 5,000 use 50,104,484 updates and the last 50 use 419,416. No duplicate assignment. Only row 498 shares a single point at (−476, −758.25). The combined 4,294 clear outcomes leave 25,506 off-site assignments untested in this sample. Keep both outcomes of all 14 changed pairs.

In isolation the submitted verifier accepts a synthetic first row of about 500 m labelled shared endpoint with zero ticks. The actual journals are sound on this check. Retain their hashes and clock chains and require a one-point path for every shared endpoint in future comparisons. I read the journals without controlling either worker.

## Scope and reproduction

All unresolved [earlier decisions](YARD-READER-PORCH-20261219.md) stand, including Koile 1384, the occupied porch turn, cart timing, private access, phase, washing and disposal. Later Koile, stairs, shared spur and register work are outside this digest. Require matched architecture and inhabited walks at 1:1 with actual loads, frame times and console. No Chrome, production, survey, bake, census or register edits. Checkout 63e5d22 · Node 25.1.0 · atlas 594c54ad · paths 1dc42c9e. [Original plots](evidence/yard-reader-harbour-plot.mjs) take no flag for 1966 or --return for the quay.

Use the linked reports' serial counter export and packing commands, the 5,000 and 50 comparison, the two mesh replays, revised planting ledger and stance replay. The following isolate the return. Run serially outside timing reservations with pacing blocked.

~~~sh
set -eo pipefail
export UV_THREADPOOL_SIZE=1
e=docs/coordination/evidence
p=./$e/provision-porch-load.mjs
s=./$e/stall-bank-load.mjs
node --single-threaded "$e/harbour-supply-walk.mjs" --carts --short | tail -1 | cmp - "$e/harbour-supply-short-20261219.json"
node --single-threaded "$e/harbour-supply-support.mjs" --carts --pause | tail -1 | cmp - "$e/harbour-supply-pause-20261219.json"
node --single-threaded "$e/quay-transfer-trial.mjs" | cmp - "$e/quay-transfer-20261219.json"
node --single-threaded "$e/quay-transfer-oars.mjs" | cmp - "$e/quay-transfer-oars-20261219.json"
for k in quay clock
do
 node "$e/yard-reader-harbour-$k.mjs" | cmp - "$e/yard-reader-harbour-$k.json"
done
node --single-threaded --import="$p" --import="$s" "$e/yard-reader-harbour-buyer.mjs" --carts | cmp - "$e/yard-reader-harbour-buyer.json"
node --single-threaded --test --test-concurrency=1 "$e"/{provision-counters,provision-return,buyer-turn,trade-door,provision-porch}-check.test.mjs test/{grain-approaches,merchant-frontage,cart-motion,cart-passage,attic-coast,port-approach,attic-hydrology,long-wall-channels,peiraic-street,agora-drain-approaches,athens-board,athens-timeline}.test.mjs
node --single-threaded --import="$p" --import="$s" --test --test-concurrency=1 test/{house-margins,house-approaches,merchant-frontage,street-herbs,athens-board,athens-timeline}.test.mjs "$e"/{table-mesh,buyer-turn}-check.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
~~~

The two test batches passed 81 and 73 checks respectively, with overlap.
