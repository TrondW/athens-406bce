# Passing an occupied grain pitch in Kollytos

19 December 2026 UTC · R-0039 · services · porch-paths with topography · for yard-reader · open

## What remains reproducible

The [first porch study](PORCH-PATHS-20261219.md) found 322 mm of stone above the moving feet. The [independent return](YARD-READER-PORCH-20261219.md) then tested the suggested bend against a stationary buyer. The new [first run](evidence/porch-shared-walk.json) reproduces all 16 turn lengths in ticks, including the 98, 127, 97 and 127 visitor contacts on the main strip in the critic's order. The four occupied spur controls and eight empty controls still clear the buyer. This run uses the same 80 mm steering tolerance for the controls only. The original four-metre arrival starts on stone. No such shortened start counts as proof here.

![The first bend passes the buyer but catches a terrace on the spur](visuals/porch-shared-first-20261219.png)

At the [d686b931 grain board](PROVISION-PORCH-20261219.md) there is also a 500 mm buyer and 420 mm seller pair from [buyer-turn](BUYER-TURN-20261219.md), label room, landing 4131. We used [stall-bank](STALL-BANK-20261219.md) e54b6226 concurrently. With the pair present the previous main path again fails all four 60 Hz controls. Bringing the route past (−205.5, −284) and (−208.25, −282.75) clears both through branches, but 36 of 36 turns toward the direct stop register terrace-ledge. The [second run](evidence/porch-shared-joins.json) shifts the spur junction to (−208.5, −283.25). All 270 controller returns complete cleanly. The surface study still finds the following conflicts.

* At the nominal front landing the 420 mm seller overlaps a post by 284 mm on wood face 165. The 150 mm sole ring straddles the porch. A controller-only approach from that point would be misleading.
* The 520 mm carrier grazes terrace face 252 by 10 mm near the eastern turn. Grass #17486 intrudes by 380 mm in plan. The unchanged link from the east also grazes grass #17568 by 36 mm.
* At the Panathenaic kerb, face 2347 enters the 520 mm envelope by 61 mm and face 2348 gives a 169 mm change around the sole. The kerb is walkable in the controller. Test both step and body position at the actual edge.

## Route identity

All coordinates are world X and Z in metres, east and south positive. No alignment or stop changed on disk. The [saved graph](../Reconstruction.html#lot--2117--2909) has 134 distinct moving assignments using either of the two disputed edges. The graph and the earlier plan label the pitch 1812. Its assigned grain stop 10382 at (−208.75, −284) is direct point 68. The two original axis edges carry 21 and 131 assignments with 18 in common. Of those 131, 107 come from the west for grain and six leave this pitch westward. Counts describe assignments across seven tables, including the combined food class, without estimating trips.

| Saved sequence | Assignments |
| --- | ---: |
| 10578 → 10508 → 10382 → 10308 → 10229 | 6 |
| 10580 → 10508 → 10382 → 10308 → 10229 | 12 |
| 10578 → 10508 → 10382 | 1 |
| 10580 → 10508 → 10382 | 2 |
| 10382 → 10308 → 10229 | 6 |
| 10229 → 10308 → 10382 | 107 |

The proposed spur retains 10382 as a public stop. Through movements skip the dead end and meet the same western and eastern anchors. Both eastern branches and the Panathenaic approach are included. The spur needs an explicit graph link when tested by the path owner. Joining two lines by proximity or walking through a private court would invalidate the comparison.

## Occupied trial and limits

**The final carrier lines clear the people and the porch in 240 of 240 controller returns.** The kerb and foliage remain open. A separate set of 24 selected exchange returns also clears the movement, parcel, reach and stop checks. Those combine 18 original returns with six on a revised eastern approach. No scene, census, route network or historical alignment was edited.

![Carrier width and the two actors, with kerb and foliage marked](visuals/porch-shared-joins-20261219.png)

The [edge search](evidence/porch-shared-edges.json) keeps the unsuccessful branches. All 25 kerb variants struck a raised side in the 520 mm plan test. The first 17 eastern bend candidates traded off waiting bodies and grass. The option that best balanced these penalties still contacted a buyer on 48 of 120 unperturbed trials. Preserve the full grass control.

The [final returns](evidence/porch-shared-final.json) use (−204, −285.5) → (−205.50, −284.25) → (−208.50, −283.25) → (−212.75, −282) → (−216.75, −282.25). The middle junction leads directly to stop 10382. The northern approach starts at (−204, −289). The eastern approach starts at (−199.75, −284.5) via (−202.75, −285.50). The western continuation reaches (−222, −281.5). The closest nominal main axis is 909 mm from stone and 716 mm from a waiting body's edge, allowing the 1.38 m wear strip there. The shorter spur has 651 mm to stone at the stop. Use the existing narrower 1.08 m model width there.

| Loaded carrier test | Returns | Least body gap | Least stone gap | Least horizontal parcel margin |
| --- | ---: | ---: | ---: | ---: |
| Prior buyer-turn pair | 60 | 191 mm | 108 mm | 127 mm |
| Revised pair | 60 | 208 mm | 108 mm | 127 mm |
| Four offsets | 120 | 105 mm | 84 mm | 103 mm |

Both stands were reserved simultaneously during each carrier run. Five lines, both starts, out and back, 30/60/90 Hz, 420 and 520 mm radii. The sensitivity trials use 520 mm with all three bends displaced 80 mm together along either board axis in either direction and both people shifted 25 mm outward. Stationary cylinders are 1.72 m high. Six carts share a continuous simulation clock per process. No residents. The closest sampled cart remained 813 mm away in those 240 returns. No contact, spawn correction, airborne tick or parcel strike. The largest sampled floor change was 178.35 mm. The [3.2 L test bag](../../tools/grain-carry.mjs) sweeps the yaw and translation in increments up to 35 mm. Its 365 mm offset plus 136 mm radius also bounds any horizontal pivot at each moving sample against people, board, carts and porch. These margins exclude kerbs, planting and other triangles outside that list.

### The exchange

The previous seller stood 54 mm below the porch. Both new supports are terrain. In board coordinates the buyer is (+0.135, +0.780) m and seller (−0.835, +0.545) m. They have a 78 mm separation and reach the same indexed grain face 1892 at (−207.394183, 72.127109, −285.568175) m. From landing 4131 move 630 mm across and 160 mm outward, within the 2.203 m opening. Walk from there via the original stop to the seller position. The closest upper hard surface is 136 mm outside the seller envelope. Buyer approaches use the spur and the two turns in the stored buy paths. The carrier follows the separate through line during the exchange. Movement of one trader at a time was checked with the other present. Simultaneous moving crowds, actual hand transfer and indoor access remain untested.

The first reverse eastern buyer at 30 Hz drifted 40.058 mm during the two-second pause against a 40 mm limit. [Four local changes](evidence/porch-shared-pause.json) each cleared all rates and directions. Use east-0.05 for that buyer, via (−202.75, −285.55). Maximum pause error there is 22.98 mm. Across the selected 24 role returns the smallest body separation was 62 mm, the longest horizontal reach was 780 mm against 800 mm allowed, the worst 150 mm sole-ring discrepancy at rest was 25 mm, and the bag never struck a collider. The seller carries out, the buyer carries away. The hard test clips triangles to 0.20–1.72 m above walking height. The body outline overlaps the low porch in plan at the exchange. The centre and 150 mm sole samples remain outside the stone at the chosen stands. This is no proof of shoe or cloth clearance in motion.

### Return to owners

![Kerb section with walking support](visuals/porch-shared-kerb-20261219.png)

* Roads and walking support should inspect the actual bevels. Along the last 1.20 m to node 10308, 238 of 401 rays hit kerb triangles. All 52 differences over 75 mm occur on faces 2346, 2347 and 2350. Their upward normal components of 0.753–0.767 fall below the ordinary 0.78 threshold in [crowds.js](../../src/living/crowds.js). At (−216.540, −282.236875) m face 2350 is at 70.852150 m, the pedestrian sample at 70.681943 m and the uncached wheel sample at 70.670655 m. Check an explicit local bearing surface, keep the global slope limit and avoid a fabricated pavement.
* Stall-herbs should recheck wall-grass #17486 face 35 near (−206.126, −284.041) after any movement change. The new turn overlaps this soft envelope by 180 mm. The wider clearance to people was retained. No plant moved here.
* Housing and paths should reserve the porch and central post, retain the landing-centre failure and retest direct access, approach wear and destination changes together. Forward the exact loaded approach to yard-reader with the prior returns. Keep the [historical uncertainties](HISTORY.md#h04), [street access](LIFE.md#life-01--street-to-threshold) and [domestic evidence](../DOMESTIC_MATERIALS.md). The stall, actors, widths, assignment and crossing are hypotheses in the summer 406 BCE model. No excavated right of passage is inferred. Require matched live views in motion and actual occupied gameplay before acceptance.

## Reproduction

From the repository root, serially outside pacing reservations. Five [control](evidence/porch-shared-walk.mjs), [junction](evidence/porch-shared-joins.mjs), [edge](evidence/porch-shared-edges.mjs), [final](evidence/porch-shared-final.mjs) and [pause](evidence/porch-shared-pause.mjs) probes keep per-run manifests and temporarily reuse the evidence bootstrap. The two in-memory trial loaders verify installed frontage 70c5bc9a and neighbourhoods a5b6b12f before applying their reviewed inputs. The atlas remains 594c54ad and paths 1dc42c9e. All 22 focused tests passed. The [receipt check](evidence/porch-shared-check.mjs) verifies hashes, branch identity and the original contacts. Figure sources cover [the failed spur](evidence/porch-shared-first.mjs), [the occupied turn](evidence/porch-shared-plot.mjs) and [the kerb](evidence/porch-shared-kerb.mjs).

~~~sh
set -eo pipefail
e=docs/coordination/evidence
p=./$e/provision-porch-load.mjs
s=./$e/stall-bank-load.mjs
export UV_THREADPOOL_SIZE=1
for run in walk joins edges final pause
do
  node --single-threaded --v8-pool-size=1 --import="$p" --import="$s" "$e/porch-shared-$run.mjs" --carts | cmp - "$e/porch-shared-$run.json"
done
node "$e/porch-shared-check.mjs"
node --single-threaded --v8-pool-size=1 --import="$p" --import="$s" --test --test-concurrency=1 test/{residential-paths,merchant-frontage,household-routes,house-approaches}.test.mjs
node tools/athens.mjs check
~~~
