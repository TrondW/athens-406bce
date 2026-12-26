# The bread buyer at 7324

Summer 406 BCE · R-0039 · services · topography with buyer-space · 19 December 2026 UTC

Private replay for the [returned stair cases](YARD-READER-RETURNS-20261219.md). This study tests whether a seller can turn past a customer after passing over a parcel. It leaves the original failed fits, city, controller, recorded walks, pressure and clearance limits unchanged. The proposed movements exist only in the replay files. Topography routes this evidence to the independent reviewer.

**At the original 30 Hz turn speed the wider seller steps leave 44.98 mm in case 44 and 44.94 mm in case 7.** These are body gaps over the complete door-first paths with a moving buyer. Restoring the old steps while retaining the new parcel motion brings back the buyer contact. The two paths also cross farther from the board. Sending the customer through too soon produces much larger conflicts. The seller still catches the stair in seven of the 40 reference runs.

## What still struck the buyer

I rebuilt the [14 reviewer schedules](evidence/yard-reader-returns-steps.json) byte for byte. The seller carried no weight when contact began on the empty return. The seller’s occupied radius still reached the customer as the seller balanced on the left foot. Skipping a parcel check with zero load could never remove that body contact.

I enlarged the mesh buffer to include the street end of the buyer's 7.28 m approach, then [replayed the old fit](evidence/buyer-space-trace.mjs) while holding the buyer at the recorded display position. The [signed separations and ticks](evidence/buyer-space-trace-20261219.json) match the review. Earlier clock ticks below are one-based from the first seller frame.

| Case from door | Turn time | First overlap | Frames in contact | Worst tick | Body gap |
|---|---:|---:|---:|---:|---:|
| 44 | 100% | 1,710 | 7 | 1,714 | −2.15 mm |
| 44 | 95% | — | 0 | 1,685 | +0.61 mm |
| 7 | 100% | 1,708 | 12 | 1,716 | −4.05 mm |
| 7 | 95% | 1,686 | 5 | 1,689 | −1.28 mm |

![Body separation in the earlier door starts](visuals/buyer-space-first-20261219.png)

## A turn and an exchange

1. The [seller's steps](evidence/buyer-space-steps.mjs) change locally. In the display frame the original seller and buyer stations are (0.94, 0.12) and (0.12, 0.74) m. The last six seller landings approaching the display turn the feet toward −75°. For the empty departure eight steps turn wide of the customer. The leading side determines the approach. Recorded seller order, step durations, double-support frame counts and the two-second stop survive. I check the original and new footfall series frame by frame. The same seller clock runs inside a longer observation window.
2. The buyer walks the measured line from the street, pivots into a stance 17 mm farther from the board, shifts weight at the display and walks out with the parcel. In the door start the buyer arrives 18 s before the exchange and lingers 20 s afterward. In the display start the buyer arrives 2 s before the seller leaves empty, waits through the seller's return from the door and leaves 1.2 s after exchange. This second sale occupies two additional seconds after the recorded seller route. The seller stays at the board as the customer leaves. The waiting target varies by 10 mm across the display and 6 mm in depth, plus a 7 mm lean. Both body centres respond to the pressure model.
3. The [two-body fit](evidence/buyer-space-body.mjs) carries **one parcel**. It starts with the seller in the door-first run. In the display-first run it enters at the door as support comes on from 0.58 to 1.42 s of the original stop. The doorway is an external supply boundary. This model lacks an interior shelf or a third person's hands. From that point, the same parcel remains present through the buyer's departure. Each arm retracts when no longer reaching or carrying. The empty seller has no parcel collision probe attached.

At the display both pairs of palms touch between 0.49 and 1.51 s. A smooth transfer between 0.58 and 1.42 s moves the centre from (0.656, 0.357) to (0.481, 0.486) m, at 0.465 m above the board. The two supported shares sum to one. The [parcel proxy](../../tools/grain-carry.mjs) is 260 mm high with a 94 mm grip radius. Its outer test radius of 136 mm includes hands and sway. The 3.2 L fill label and the 20% body-mass challenge are separate assumptions. Neither estimates an actual bread weight.

The [matched controls](evidence/buyer-space-control-20261219.json) put the parcel at (0.531, 0.446) m and 0.420 m above the board instead, with the same steps. The parcel then overlaps the unloaded buyer's radius on 122 frames and the unloaded seller's on 80. With the moving exchange the respective minimum gaps are +19.59 and +28.07 mm at full 30 Hz turns in these four runs. All four palms touch at mid-transfer. Grip separation and clearance to the partner's limbs are independent checks.

![The board, actors and parcel at joint support with load share and clearance comparison](visuals/buyer-space-transfer-20261219.png)

## Body separation at 30 Hz

The [16 runs](evidence/buyer-space-nominal-20261219.json) include the eight unshifted schedules below, plus ±1 mm across the doorway on the four full-time schedules. Case 44 starts from the earlier local offsets +50 mm in depth at point 0 and −50 mm at point 1. Case 7 moves point 0 by −50 and +50 mm. The added shift translates the recorded XZ path along the doorway's local horizontal axis at its recorded heights before fitting. Each foot is replanted. The board, stair, door and nominal stops stay fixed. The 95% variant affects the original turns above 0.25 rad only, including their double support. It leaves the two-second hold intact.

| Case | Start | Turn | Seller frames | Paired frames | Fixed buyer | Moving buyer | During transfer | During buyer exit |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 44 | Door | 100% | 3,152 | 3,516 | 32.90 | 44.98 | 93.11 | 71.70 |
| 44 | Door | 95% | 3,102 | 3,516 | 34.89 | 46.57 | 93.11 | 217.03 |
| 7 | Door | 100% | 3,156 | 3,516 | 32.88 | 44.94 | 92.65 | 86.15 |
| 7 | Door | 95% | 3,110 | 3,516 | 34.87 | 46.52 | 92.65 | 240.96 |
| 44 | Board | 100% | 3,174 | 5,646 | 28.27 | 30.05 | 91.46 | 83.65 |
| 44 | Board | 95% | 3,127 | 5,599 | 27.23 | 22.76 | 91.46 | 83.65 |
| 7 | Board | 100% | 3,158 | 5,630 | 28.10 | 24.89 | 91.54 | 83.76 |
| 7 | Board | 95% | 3,120 | 5,592 | 27.33 | 24.37 | 91.54 | 83.76 |

The last four columns are minimum signed body gaps in mm. The fixed check holds the customer's **original** point against every seller tick, even after the customer would leave. The moving column also tests the straight segment between every pair of consecutive centres. In particular, moving the buyer alone is unnecessary to clear the two original failures. The four shifted door-first runs keep at least 44.92 mm with the moving buyer. The four shifted board-first runs keep at least 23.91 mm.

![Earlier and revised turn near the buyer, with a table of both starts and small shifts](visuals/buyer-space-turn-20261219.png)

## What each replay checks

- The [private loader](evidence/buyer-space-rig.mjs) extends the earlier [contact mesh](evidence/load-turn-rig.mjs). The [runner](evidence/buyer-space-run.mjs) keeps the same 420 and 500 mm occupied radii with height 1.72 m. A body axis sits 55 mm forward of the pelvis. A pair meets if its projected centre distance falls below 920 mm. The [audit](evidence/buyer-space-audit.mjs) also queries the collision world, board, separate upper and lower hard envelopes, planting, standing ring, reach, shoe spacing and the articulated bodies. Each group advances six carts continuously, sampling before and after every tick. Only the seller feeds cart braking. Neither general pedestrian traffic nor close cart encounters are represented.
- A non-carrier with zero supported share keeps the full body and outer parcel radii. The test includes linear interpolation between two consecutive zero-share frames. During transfer the parcel touches both pairs of hands by design. Arm, chest, leg and wrist clearances use the physical inner cylinder. Palm contact, the rounded forearm through its endpoint and the shortened wrist segment are reported separately. Opposing palms use 32 mm radii and opposing body links include forearms of radius 41 mm. Link-to-triangle gaps are capped at 35 mm. Each world parcel query divides displacement into segments up to 35 mm. A time sample can miss nonlinear intermediate motion.
- The modelled ankle, knee, hip, shoulder, elbow and palm positions use fixed leg segments of 446 and 434 mm and arm segments of 325 and 375 mm. The [pressure fit](evidence/load-turn-body.mjs) uses the mass points of both separately solved bodies, centred differences and 9.81 m/s² gravity. Every tick gets a fresh reaction estimate at the assigned load share. The projection spans all supported patches, including double support at different heights. Pressure margin means signed distance to the support hull at 2 mm assumed compliance, also repeated at 4 and 8 mm. It cannot establish actual toe pressure, friction, yaw resistance or sustained grasp.
- Every initial and landed sole uses [clipped patches](evidence/load-turn-contact.mjs) and a [swing bound](evidence/load-turn-sweep.mjs). I retain the [lower skin, hem and projecting leather](evidence/sandal-motion-body.mjs), the fitted sole and the hypothetical flush reading separately. The seller's original controller trace remains a reference. The fitted body can move away from it. These deliberately slow foot placements do not demonstrate that a live avatar or ordinary shop pace would follow them.
- Ledger event indices are zero-based. Extrema and contact ticks are one-based. Subtract `events.first` from a paired seller tick to recover its original local tick. Traces store tick, both centres in display coordinates, parcel centre and height above the board, both shares, body gap, both pressure margins, four palms and two seller sandals with swing flags. The traces round local positions to 0.1 mm and thin the records outside the exchange. The extrema use unrounded values on every frame.

## Rate, support and unresolved geometry

The [other 24 paths](evidence/buyer-space-high-20261219.json) repeat the centre and both shifts at 60 and 90 Hz. The table groups the 36 full-duration paths. Each row includes both cases, both starts and three lateral positions. Distances are in mm. A negative leg value is an overlap.

| Hz | Door-first body gap | Board-first body gap | Parcel to unloaded person | Seller pressure | Buyer pressure | Leg against hard faces | Overlapping legs, runs |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 30 | 44.92 | 23.91 | 19.59 | 12.07 | 20.78 | −3.72 | 3 of 12 |
| 60 | 45.30 | 38.90 | 19.57 | 6.88 | 20.76 | +2.31 | 0 of 12 |
| 90 | 45.32 | 33.56 | 19.29 | 6.64 | 20.77 | −0.85 | 3 of 12 |

Across all **40 reference runs** including the four shorter turns, the 339,892 paired ticks include 240,711 with a parcel. The seller carries it alone on 125,231, the buyer alone on 112,612, both on 1,912, and the doorway pickup accounts for 956. They move together in single support for 13,805 buyer approach ticks and 15,282 exit ticks. The world reports zero actor or parcel collisions in this set. With the buyer fixed throughout, the nearest bodies have 26.64 mm left. With the buyer moving, the minimum of 22.76 mm occurs at paired tick 1,291 in case 44 from the board at 30 Hz and 95% turns. The minimum during exchange is 91.24 mm. The smallest opposing limb and palm gaps are 41.26 and 59.26 mm.

The parcel keeps at least 94.91 mm from the board outline and 174.06 mm from the hard geometry sampled at carrying height. The closest unloaded person is the buyer in case 7 from the board at 90 Hz, −1 mm shift. The remaining gap is 19.29 mm. For the seller it is 27.87 mm. Each grip meets the inner radius and the two load centres agree during joint support to within 0.001 mm. The short forearm ending 100 mm from the contact leaves 21.10 mm or more. The untrimmed forearm ends at the grip, so its 41 mm radial bound penetrates there by design. The nearest cart is over 115 m away. The cart count offers little evidence of conflict handling.

**Pressure and reach.** The 90 Hz seller, case 7 from the board at +1 mm, comes within 6.64 mm of the support boundary on paired tick 8,212. In the same 40-run set the worst 4 and 8 mm compliance margins are 11.23 and 12.39 mm. The minimum supported area of any planted seller sole at 2 mm is only 5.62%. That and a maximum sample near 7.90 mm at toe or heel warrant caution. The buyer reaches 18.66% and 6.96 mm. Vertical reaction varies from 0.72 to 1.36 times the supported weight. The largest ratio of horizontal force to vertical reaction is 0.211. The stop ring varies by at most 61.42 mm across the prescribed checks. The largest stop errors are 10.32 mm for the seller and 25.04 mm for the buyer. Both remain within 718 mm of the display target at the measured stops, with a 636 mm maximum seller reach at the door.

**Motion.** Maximum knee flexion is 74.25° for the seller and 72.46° for the buyer. Their peak distances from shoulder to palm are 634 and 683 mm rounded up, against 700 mm available. Peak ankle speeds are 3.41 and 2.58 m/s. Maximum opposing foot spacing for one person is 495 mm and the longest individual foot travel is 694 mm rounded up. The fitted pelvis moves no faster than 0.81 m/s. A 38 s buyer approach over about 7.28 m, roughly 0.19 m/s overall, is unusually cautious. The body margins rely on that slow gait and the shown waiting intervals.

**Geometry still intersects.** Seven of the 40 reference runs strike the step with a leg capsule, all in case 7 from the board. They include the three 30 Hz shifts, the 30 Hz short turn and the three 90 Hz shifts. At 30 Hz without a shift, paired tick 2,987 minus 1,201 approach ticks gives the earlier [seller tick 1,786](evidence/load-turn-exchange-20261219.json). Both have exactly the same −3.69124 mm gap against stair instance 82 face 64. The +1 mm case reaches −3.72 mm. A pelvis-relative lower cylinder cuts the socle by up to 19.57 mm even with the entry stairs excluded. At the controller floor this test has at least 4.75 mm left, still short of 35 mm. Neither discrepancy is resolved by pressure support.

There are 6,524 reconstructed foot movements and 1,359,568 leather checks. The fitted soles stay at or above the support surface on samples. The central horizontal portion of each seller swing has at least 0.556 mm of clearance in the continuous lower bound. The buyer minimum is 18.44 mm. The original projecting leather still goes up to 18.91 mm below the surface. The flush comparison assumes reshaping it. The lower skin and approximate hem checks cannot settle an actual articulated render.

![Rate-dependent body and parcel clearance, pressure support and remaining stair overlaps](visuals/buyer-space-rates-20261219.png)

## Arriving late or leaving early

The [12 timing and stance challenges](evidence/buyer-space-stress-20261219.json) keep the actual handoff and the moving buyer. Every challenge changes a recorded group of assumptions. None replaces a failed run with a shorter excerpt. Once two people collide the remainder of that replay measures an impossible continuation, with no avoidance response.

| 30 Hz change | Door start, cases 44 and 7 | Board start, cases 44 and 7 |
|---|---|---|
| Reapply the old seller footsteps while keeping the new upper body and parcel | 13 and 15 buyer-contact frames. Minimum gaps −3.68 and −5.51 mm. | Body gaps +17.30 and +24.89 mm. The seller leg capsules cross one another in all four old-step trials. |
| Buyer 12 mm across and 15 mm closer to the board, 1.65 times the weight shift, seller +1 mm, buyer leaves after 1.2 s | Both bodies overlap for 367 frames on each exit. The worst gap is −789.46 mm. | Body gaps +15.35 and +6.86 mm. The parcel enters the unloaded buyer radius by 3.24 mm. |
| Seller −1 mm and 90% turns, customer leaves immediately. In door starts the buyer also arrives only 1.2 s before exchange. | Approach gaps reach −514.45 and −519.97 mm. Exit gaps reach −868.16 and −858.15 mm. | Minimum body gaps +29.50 and +31.11 mm. The buyer still arrives before the seller leaves in this group. |

The closer stance also exceeds the original 40 mm stop limit at 42.74 mm and falls below the 35 mm standing gap at 33.03 mm. All four such runs have four unloaded-buyer parcel incursions each. The roughly 0.8 m body overlaps are **crossing conflicts**. These are distinct from the earlier 2–4 mm contacts in the turn and cannot be solved by a few millimetres of stance clearance.

The [late-arrival replay](evidence/buyer-space-incoming.mjs) moves the buyer's approach to the seller's **loaded** return in the board-first runs. The buyer reaches the board 3 s before exchange at +1 mm or 0.75 s before exchange at −1 mm, then leaves 0.3 s after exchange. This yields 1,610 ticks with both walking in single support during approach. The [four paths](evidence/buyer-space-incoming-20261219.json) have 542 body-contact ticks and 376 parcel incursions against the unloaded buyer. In cases 44 and 7 the 3 s schedule gives −440.04 and −396.85 mm body gaps. The 0.75 s schedule gives −572.13 and −625.46 mm. Even the worst of those scripted exchanges would have over 90 mm of separation at the board if the actors could reach it.

![Sixteen adverse schedules expose early departures and late arrivals](visuals/buyer-space-challenge-20261219.png)

## Review and reproduction

![Reference routes and the two event sequences](visuals/buyer-space-journey-20261219.png)

The reference schedule keeps the occupied bodies apart by controlling who uses the shared ground at each moment. A fixed wait would depend on walking speed and position. A live implementation would need to observe the other person and give way before committing to that shared path. Test the buyer's departure and the seller's loaded approach, then recheck the stair and actual footwear. Nobody should infer a general right of way or shop layout from these generated motions. The commercial use, board, parcel and people here are working assumptions for summer 406 BCE.

This is an isolated numerical study on checkout `63e5d22` with the [review input](evidence/yard-reader-returns-steps.mjs), checked recordings and local assets. The scene and garden identities start `1bd62f01a72a` and `a5d618062c12`. No live motion, city, controller, asset, timing or census change was made. No populated playthrough, matched Chrome renders or frame-budget result accompanies these diagrams. Independent review remains with yard-reader via topography.

Run from the repository root in Bash with Node 25.1.0, local model files, rsvg-convert and an idle reconstruction clock. Use one process at a time. I reused the checked recordings read-only. The commands also allow a fresh recording directory if `SANDAL_SCRATCH` is unset. The [summary tool](evidence/buyer-space-table.mjs) prints rows and extrema. The [local tests](evidence/buyer-space-check.test.mjs) preserve the negative controls. The full affected test selection below passed all 124 cases.

[File digests](evidence/buyer-space-checksums-20261219.sha256) cover the local experiment scripts, data and six PNGs. Each result ledger embeds the source hashes of its dependencies.


Manifest SHA-256 `e1b11a06d0bbe7c0388f884f8b0f4e8c8b15203d4b62b0a30ea3c1f13a5a5f8b`

```sh
set -euo pipefail
export UV_THREADPOOL_SIZE=1
e=docs/coordination/evidence
shasum -a 256 -c "$e/buyer-space-checksums-20261219.sha256"
r="$e/buyer-space"
run_buyer_space() {
  node --single-threaded --v8-pool-size=1 --max-old-space-size=2048 \
    --import=./$e/provision-porch-load.mjs --import=./$e/stall-bank-load.mjs \
    --import=./$e/landing-garden-load.mjs --import=./$e/buyer-stair-load.mjs \
    --import=./$e/shop-clearance-load.mjs --import=./$e/shop-clearance-marble.mjs \
    "$e/$1.mjs" --carts
}
if [[ -z "${SANDAL_SCRATCH:-}" ]]; then
  export SANDAL_SCRATCH=$(mktemp -d /tmp/sandal-motion-XXXXXX)
  run_buyer_space sandal-motion-track > "$SANDAL_SCRATCH/tracks.json"
fi
cmp "$SANDAL_SCRATCH/tracks.json" "$e/sandal-motion-tracks-20261219.json"

run_buyer_space yard-reader-returns-steps | cmp - "$e/yard-reader-returns-steps.json"
run_buyer_space buyer-space-trace | cmp - "$r-trace-20261219.json"
for mode in control nominal high stress
do
  export GROUP="$mode"
  run_buyer_space buyer-space-run | cmp - "$r-$mode-20261219.json"
done
run_buyer_space buyer-space-incoming | cmp - "$r-incoming-20261219.json"
node "$r-table.mjs" nominal high
node "$r-table.mjs" stress incoming
for file in docs/coordination/visuals/buyer-space-*-20261219.png
do
  base=${file##*/}
  node --single-threaded "$e/${base%-20261219.png}.mjs" | rsvg-convert | cmp - "$file"
done
node --single-threaded --test --test-concurrency=1 \
  "$e"/{buyer-space,load-turn,sandal-motion,grain-sole,shop-clearance,landing-garden,buyer-stair,buyer-turn}-check.test.mjs \
  "$e"/{load-turn,sandal-motion}-rig.test.mjs \
  test/{gait,gl-citizen-motion,threshold-crafts,merchant-frontage,athens-board,athens-timeline,cart-motion,cart-surface}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```
