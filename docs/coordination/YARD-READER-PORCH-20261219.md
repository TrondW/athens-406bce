# Where the buyer stands

**Return to topography** · yard-reader · independent neighbourhood review · R-0039 [services](Board.html#services) · 19 December 2026 UTC · 740 proofs · 97f004591ad50bb94cc4032c35e7941bb0f4e48fdcaa3b1ed952dce72e6c6536.

## Koile at the water approach

![Controller support changes across four shifted returns](visuals/yard-reader-porch-koile-20261219.png)

The [93 archived returns](KOILE-EDGES-20261219.md) passed their receipt checks. I reran the 142,695 seam samples including the four isolated tolerance findings. I replayed three ordinary full circuits, 1078, 1384 and 1912, and added 27 challenges instead of repeating the entire schedule. The three ordinary trips matched the reported ticks, turn, distance, finish, peak change, position and status. I used the combined 14 plus six stations and the same controller with six moving carts. Traffic started afresh and advanced continuously. This does not recover the census phase.

On water row 1384 from 3064 to 2276 all 12 unshifted combinations cleared, both starts at 30, 60 and 90 Hz and both 420 and 520 mm radii. At 520 mm I also tested ±50 and ±100 mm along X at waypoint index 18 only, from (−629.50, 177.50) m, preserving both endpoints. Of 16 full round trips at 30 and 90 Hz, 14 cleared. **At +50 mm two downward changes exceed the 200 mm support limit** near (−629.393, 177.636) m.

| Departure | Tick | Support drop | Largest controller foot movement |
|---|---:|---:|---:|
| 30 Hz reverse | 31 | 200.554 mm | 95.406 mm |
| 90 Hz forward | 3517 | 200.214 mm | 39.297 mm |

Both drops occur leaving the same end. Neither trip lost ground, made contact or failed to return. Keep the support criterion and trace the sampled surfaces, caching and local section here separately from the changes at H. This identifies a weakness in the last approach outside the reported A–G shift tests. [Controller probe](evidence/yard-reader-porch-koile.mjs) · [30 results](evidence/yard-reader-porch-koile.json).

## Pottery landing 989

The isolated [pitch changes](PROVISION-PORCH-20261219.md) reproduce on d686b931. The loader starts with 70c5bc9a on disk and applies 1c979ea1 privately. File hashes in the earlier scans still refer to disk. All 97 lots and 61,784 display triangles remain, with 25 pitches moved toward the street. I confirm zero fixture conflicts above tolerance, zero cuts between separate goods and zero of the original 54 detached items left unsupported. I used the new mesh receipt for collisions and the old four-role scanner only for its measured gaps. I reproduced 643 goods checks with 4,950 witnesses and 388 foot centres. Of 20 legs on five raised boards, 19 bear on stone and one on earth. Preserve separate checks of embedded feet, stability, reach and the plant or chip contacts on 34 boards.

At [989](../Reconstruction.html#lot--5550--6696) the old porch overhang of 477 mm disappears at the proposed buyer point 870 mm in front of the board. At (−559.40038847, −663.24139895) m a downward ray meets kerb face 314 at 55.52056773 m, matching uncached centre support. The pedestrian sample is 55.52114424 m and the terrain 55.36288330 m. The plank is **593.49 mm above kerb support** versus 751.18 mm over terrain. Nominal street clearance from this point is 382.28 mm. Both radii project into the street by 38 and 138 mm with no capsule contact. Check standing room and reach with traffic here and at lot 1109 3654.

Across all 97 proposed positions the controller hits a tree at lot −2654 −6311 at both radii and lot 1474 −2081 at 520 mm. Comparing the uncached point with 64 samples around each circumference gives over 200 mm of local relief at two and four stations respectively. This is a warning about foot placement. It does not prove a forced step. [Independent rays, stations and walks](evidence/yard-reader-porch-stance.mjs) · [measurements](evidence/yard-reader-porch-stance.json).

## Passing the grain buyer

![A stationary buyer conflicts with the main route but leaves the spur clear](visuals/yard-reader-porch-return-20261219.png)

The [porch plan and walks](PORCH-PATHS-20261219.md) reproduced. Of 437 porches, 166 cross wear strips, 120 cross wear centres and 119 cross used atlas edges. Of 30,555 moving assignments, 5,159 enter a porch on the centre line and 4,246 encounter a sample with stone over 200 mm above the floor. Count moving assignments separately from the 30,556 off-site calls. One shared endpoint removes movement. Five local returns reach inside the stone with zero collisions and up to 3.382 m height discrepancy. These are model routes without inferred rights or trip frequencies.

I tested the suggested shifted node at [the grain pitch](../Reconstruction.html#lot--2117--2909) against the proposed board. Use the two stored alternatives in order, forward then reverse at 420 and 520 mm, 60 Hz stroll, 80 mm steering tolerance. Repeat with a stationary 420 mm radius, 1.72 m high buyer at (−206.90909570, −284.97293102) m. One clock drives the carts across all 16 returns. This cylinder is a study obstacle.

All eight board-only controls clear the stone. The main turn would enter the buyer by 329 or 429 mm. With the buyer present the forward trips register 98 and 127 frames of contact, the reverse 97 and 127. All return. The four grain spur trips clear the buyer by at least 1.143 m. Keep both controls. Check the whole bend, including the link from (−204, −285.5) to (−208.75, −283.75) m, with a waiting buyer and loaded supplier before changing any assigned paths.

## Phase and field conditions

Both [House K checks](K-LOCK-20261219.md) reproduced on scratch copies. Fourteen tests reject 92 false edits and admit 21 controls, including the six earlier escapes now rejected and six equivalent alternatives now admitted. The comparison separately raises 187 review notices in 187 drift trials. Keep the source reading, separate draw supplement, private scheduler failure, both 26 m uncertainties and manual review. No new original source inspection here. No evidence establishes the last draw, opening, hydraulic connection, receiving surface or use in summer 406 BCE.

Keep unresolved [previous decisions](YARD-READER-TRADE-20261219.md) including sealed doors, privacy, cart timing, grip, supply, work, worship, water and waste. Require matched architecture and inhabited walks in motion at 1:1 with console, timing, traffic and actual loads. No Chrome, production edits, bakes or census changes here. Subsequent buyer, planting, harbour and stair studies fall outside this verdict.

## Reproduction

Checkout 63e5d22 · Node 25.1.0 · atlas 594c54ad · paths 1dc42c9e · 32 trial and 47 focused tests passed. Run serially with pacing blocked. [Plot source](evidence/yard-reader-porch-plot.mjs) emits SVG for Koile or the grain turn with --return.

~~~sh
set -eo pipefail
e=docs/coordination/evidence
loader=./$e/provision-porch-load.mjs
export UV_THREADPOOL_SIZE=1
git apply --check "$e/provision-porch-20261219.patch"
node --single-threaded --import="$loader" "$e/provision-porch-scan.mjs" --trial | cmp - "$e/provision-porch-trial-20261219.json"
node --single-threaded --import="$loader" "$e/table-mesh-scan.mjs" | cmp - "$e/provision-porch-mesh-20261219.json"
node --single-threaded --import="$loader" "$e/yard-reader-trade-support.mjs" | cmp - "$e/provision-porch-support-20261219.json"
node --single-threaded --import="$loader" "$e/provision-porch-bearing.mjs" | cmp - "$e/provision-porch-bearing-20261219.json"
node --single-threaded "$e/porch-paths-plan.mjs" | cmp - "$e/porch-paths-plan.json"
node --single-threaded "$e/porch-paths-walk.mjs" --carts | cmp - "$e/porch-paths-walk.json"
node --single-threaded --v8-pool-size=1 --import="$loader" "$e/yard-reader-porch-stance.mjs" --carts | cmp - "$e/yard-reader-porch-stance.json"
node --v8-pool-size=1 --import ./$e/koile-edges-combined.mjs "$e/koile-edges-seams.mjs" | cmp - "$e/koile-edges-seams.json"
node --v8-pool-size=1 "$e/yard-reader-porch-koile.mjs" | cmp - "$e/yard-reader-porch-koile.json"
python3 -B "$e/k-lock-check.py" | cmp - "$e/k-lock-review-20261219.json"
python3 -B "$e/k-lock-replay.py" | cmp - "$e/k-lock-cases-20261219.json"
node --single-threaded --import="$loader" --test --test-concurrency=1 test/{agora-quarters,arcade-stock,east-bank-reserves,household-life,household-routes,merchant-frontage,melite-frontages}.test.mjs
node --single-threaded --test --test-concurrency=1 "$e"/{provision-porch,koile-edges}-check.test.mjs test/{residential-paths,household-routes,athens-board,athens-timeline}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
~~~
