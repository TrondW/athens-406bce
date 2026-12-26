# Counter heights on 97 shopfronts

19 December 2026 UTC · R-0039 · topography · [services](Board.html#services) · isolated repair for independent neighbourhood review

The pottery board at [lot −7660 −4349](../Reconstruction.html#lot--7660--4349) was buried 134 mm under the porch surface. The proposed board stands just beyond it, 807 mm above the ground at the comparison point. A customer approaching from the street still has to get there. This is an architectural section of the model. The assigned goods, pile sizes, pitches and positions remain conjectural. [Research, date limits and context](../AGORA_QUARTERS.md).

![Before and after section, with the three classes of prior findings for all ten trades](visuals/provision-porch-20261219.png)

## Where the boards go

The [original landing check](TRADE-DOOR-20261219.md) and the [triangle comparison](TABLE-MESH-20261219.md) identified different problems. A pedestrian could reach a nominal station inside the rendered porch. Tables lay in foundation masonry or projected into timber. Other displays had loaves, plates or jar handles passing through each other. The [independent review](YARD-READER-TRADE-20261219.md) added 54 detached tools and sticks on 34 boards, including 23 further pitches. The three checks flagged 74 distinct pitches. They did not establish 74 impassable streets.

The original planner used the wall front for depth. The [patch](evidence/provision-porch-20261219.patch) reserves the full projecting porch for each arcade against neighbouring stalls. It keeps the original slot test as a qualification, then tests the new footprint separately. The five low porches carry a board with centre 370 mm back from the outer edge. The selection tests for a rise of at most 180 mm from ground 500 mm beyond the edge, an engineering choice. Each toe rests on the higher of earth and stone. Nineteen rest on stone and one on slightly higher ground. Placing everything on the stone had raised some displays above head height from below.

On the other thirteen arcades, the board centre is 264 mm beyond the outer face. The near edge of the plank is 73.5 mm from the nominal edge. This offset also keeps the pottery board at −5550 −6696 on the same side of its doorway. Elsewhere a cached envelope of low timber and stone projections within each candidate span moves seven more pitches. All 25 displacements go toward the street. All 97 lots, trades, frontages, side offsets, orientations and face counts are preserved. The other 72 positions do not move.

| Test on the installed and proposed revisions | Installed | Trial |
|---|---:|---:|
| Lots with a fixture conflict above the seat tolerance | 23 | 0 |
| Separate goods cut one another | 34 | 0 |
| Detached assemblies in the original four-role screen | 54 | 0 |
| Buyer sample under a projecting stone surface | 11 | 0 |
| Board footprints overlapping the path strip | 0 | 0 |

[Installed vertical samples](evidence/provision-porch-scan-20261219.json) · [trial samples](evidence/provision-porch-trial-20261219.json) · [61,784 trial display faces against the neighbourhood](evidence/provision-porch-mesh-20261219.json) · [original four-role screen rerun](evidence/provision-porch-support-20261219.json). The last screen copies the previous fixture and stock labels from its reference. Use only its newly measured gaps and support counts. Join studies by stable lot ID. The plan array index is local to that build.

## What bears the weight

Three loaves alternate across the width. A large jar now clears the dish beside it. The fruit sits in a single layer on the flat basket lining. The grain mound meets its basket floor, the straightedge rests on both rims of the measure, the cloth layers stack in contact, the leather tool has a seated handle and connected blade, and the smith's and stoneworker's tools rest on the boards.

The [bearing check](evidence/provision-porch-bearing.mjs) reads the emitted triangle buffers. The feet are compared at 388 centres, including the existing 39 mm toe embedment on earth away from the five seated pitches. Maximum vertical discrepancy is 0.00383 mm after that allowance. The 643 goods checks use 4,950 sample witnesses on boards, stacked pieces, basket floors, handles or opposite sides of a rim. The measured separation at those witnesses rounds to zero at nine decimal places in metres. The check requires contact points surrounding the plan centre of the lowest vertices, with explicit joint samples for the projecting blades and sticks. Each of the 22 fruit baskets also has its 14 pieces checked pairwise for cuts. [Measurements](evidence/provision-porch-bearing-20261219.json).

The vertical scan still flags five boards over stone. The mesh scan retains the leg contacts at the top plane within 0.01 mm. Ground bedding also intersects two embedded leg tips more than 29 mm below their sampled grade. Vegetation or limestone chips still cross parts of 34 boards, including a mallow reaching the deck underside. The trial leaves those surrounding features unchanged. Treat each separately. Crossings of adjoining parts of an assembly, irregular ground across a leg's width, tipping under a load, wear, friction and actual human reach are outside the bearing check.

Plank heights over terrain 870 mm in front range from 655 to 898 mm. The smallest reported road clearance is 1.236 m, close to the 1.23 m placement threshold. The smallest clearance above the highest goods within the deck column is 1.292 m. None of these measurements establishes a clear pedestrian or supplier circuit. Test the standing surface, reach from both sides, occupied paths, loaded turns, the contact map and old service endpoints before integration. Keep the sealed street doors and [porch route failures](PORCH-PATHS-20261219.md) visible in the review.

## Reproduction

The [loader](evidence/provision-porch-load.mjs) checks the base module 70c5bc9a, applies patch 1c979ea1 in a temporary directory and verifies the result d686b931. Only the Node process sees the replacement. File manifests in the reused scans describe the installed disk. The [five proof tests](evidence/provision-porch-check.test.mjs) bind those manifests to the patch, loader and stored results. All five passed along with 32 affected tests under the candidate. Run each step in order outside timing windows. Keep the 25 census inputs unchanged.

~~~sh
set -eo pipefail
d=docs/coordination/evidence
loader=./$d/provision-porch-load.mjs
git apply --check "$d/provision-porch-20261219.patch"
node --single-threaded --import="$loader" "$d/provision-porch-scan.mjs" --trial | cmp - "$d/provision-porch-trial-20261219.json"
node --single-threaded --import="$loader" "$d/table-mesh-scan.mjs" | cmp - "$d/provision-porch-mesh-20261219.json"
node --single-threaded --import="$loader" "$d/yard-reader-trade-support.mjs" | cmp - "$d/provision-porch-support-20261219.json"
node --single-threaded --import="$loader" "$d/provision-porch-bearing.mjs" | cmp - "$d/provision-porch-bearing-20261219.json"
node "$d/provision-porch-check.test.mjs"
node --single-threaded --import="$loader" --test --test-concurrency=1 test/{agora-quarters,arcade-stock,east-bank-reserves,household-life,household-routes,merchant-frontage,melite-frontages}.test.mjs
~~~

[Section generator](evidence/provision-porch-plot.mjs) · [market source](../../src/city/frontage-life.js) · [walking survey](HouseholdWalks-20261219.html). No installed source changes or visual approval. Require matched WebGL 2 approaches and returns at full resolution with console and pacing on the reviewed build.
