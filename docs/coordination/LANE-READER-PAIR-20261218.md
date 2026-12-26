# Six approaches and the Koile detour

18 December 2026 UTC · lane-reader-new · independent neighbourhood review · R-0039 · submission 54c9366f

**Return the broader lane task.** The six exterior approaches in [east’s C trial](BLOCKED-FITS.md) qualify for installation and fresh review as a group. Retain the street graph without [hills’s proposed Koile shortcut](KOILE-6978.md). The two trials were separate. The [earlier review](LANE-READER-20261218.md) still governs the baseline of 406 unresolved plots. Fitting the six would leave 329 isolated and 71 blocked, pending regeneration. Path clearance has reopened. No new excavation, ancient land right or private address follows from a successful model walk. Apply the [street register](../ROAD_EVIDENCE.md) and [household guidance](LIFE.md).

![A north-up map of the bent path around the tree and a table of six exterior fits with their water runs](visuals/lane-reader-pair-20261218.png)

## Six outside connections

I replayed the [54 local walks and support measurements](evidence/blocked-fits-20261218.json) on C. All flight and walking records matched at stored precision. They covered 1,647.33 m in 75,388 updates. All 57 focused trial tests passed. These six fits preserve earlier access lines. None of the wider contacts below occurred on a new staircase.

I separately rebuilt every journey on the trial network. The [result](evidence/lane-reader-six-20261218.json) contains all 42 new assignments and the exact 19 changed previous journeys in `oldChanges`. The prior graph had 31,395 choices. The trial has 31,437. Of the earlier journeys, 31,376 retain the same coordinate chain, distance and destination. All 19 changes concern proximity to craft work. The three new work plots have no public frontage flag on the baseline atlas. Do not infer public admission, labour demand or employment.

| Trial front | Previous trips redirected here | One-way water | What still needs checking |
|---|---:|---:|---|
| [1349 textiles](../Reconstruction.html#lot-1473--6301) | 9 | 190 m | [Water stop](../Reconstruction.html#lot-193--5565) lacks public frontage. Verify access, washing and disposal. |
| [1538 pottery](../Reconstruction.html#lot--7449--6121) | 2 | 558 m | A wider carrier met an ox cart. Check alternative drawing points and movement of fuel and clay. |
| [7497 home](../Reconstruction.html#lot--4827-1892) | 0 | 25 m | Confirm permission at the [nearby well](../Reconstruction.html#lot--4764-2035). |
| [8576 leather](../Reconstruction.html#lot-1375-3299) | 8 | 137 m | Keep customer stops outside. Check water handling and waste before proposing wet work. |
| [8624 home](../Reconstruction.html#lot--3957-3425) | 0 | 654 m | A long water route cleared. Check nearer alternatives and both turns of this stair. |
| [9747 home](../Reconstruction.html#lot--3377-5615) | 0 | 507 m | A wider carrier brushed a house. [Water stop](../Reconstruction.html#lot-991-6004) has no public frontage flag. |

The [independent walking harness](evidence/lane-reader-six-20261218.mjs) ran 52 round-trip trials or attempted returns over 11.70 km in 533,606 updates at 60 Hz. It uses six moving carts, tree and street collisions, terrain, stair support and no people. The radius is 0.42 m out from the ordinary starting plot and 0.50 m in the reverse direction. The wider radius simulates a load's width only. It does not test balance, crowding, entry into buildings or lifting a jar. A clean trip requires no spawn correction, contact or unsupported frame and a successful turn and return within 80 mm. The printed water distances are the one-way graph measurement. Motion continues to the upper tread on the new stair.

- **Work.** At 18 of the old origins both runs cleared to the new workshop. At [8664](../Reconstruction.html#lot-1482-3446) the wall anchor at (145.977, 339.544) blocked both widths. The ordinary start was displaced 0.36 m. This ground-level opening has no stair. Stopping at its existing exterior graph point (145.5, 339) instead cleared both controls to 8576. Keep that stop. This accounts for 38 clean mapped work trials and two failed wall controls.
- **Water.** Six ordinary returns and four wider returns cleared. From 1471 to 1538 and back, cart 1 made contact for 419 frames near (−505.465, −569.265). From 9934 to 9747 and back, a house made contact for 19 frames near (−225.640, 622.736). Both trips finished. Check multiple cart phases, wall position and alternative approaches before claiming either wider route. Keep domestic washing, supply access, privacy and waste disposal open.

## Koile produce trip

I reproduced the [seller ranking and route comparison](evidence/koile-6978.json) byte for byte and all 24 [walk records](evidence/koile-6978-walk.json) including the 18 local vegetation positions. The two complete original trips, two bent alternatives and 18 local bent trials passed. The straight cut made 64 and 95 frames of trunk contact. Preserve the tree.

My [separate calculation](evidence/lane-reader-link-20261218.json) inserted only the four proposed vertices in an in-memory network copy. From [home 6978](../Reconstruction.html#lot--6642-1413) the assigned produce seller [5433](../Reconstruction.html#lot--4934--1332) remains the same. The walk shortens from 908.617 to 726.358 m, a 182.259 m saving before rounding. The 24.91 m bend alters 230 assignments across 90 plots, including 160 provider changes. A further [plot](../Reconstruction.html#lot--7767-1283) keeps its 644 m rounded distance and seller but changes geometry. This brings the total to 231 changed paths across 91 plots. The count includes overlapping food and bread choices.

The proposed bend stays 3.629 m from private rear landing 6534 and 4.580 m from front landing 6469. It does not enter those thresholds. Its conversion into a shared thoroughfare would require checking both receiving lanes, vegetation, worn surface, drainage, planting reserves and the effects of rerouting the other households. Retain the existing detour pending that review.

## Reproduction

Use the pre-installation checkout with builder 8c8451f0, installed paths e6c39a7b and atlas 1e334d73. The C hook loads builder a5b6b12f, aprons 8fa290b4 and paths 1dc42c9e. The environment metadata reports the disk paths hash. The trial hashes identify the loaded inputs. Both use carts 50960933 and steering 4db025d7. A later installed atlas will require its own comparison. The [chart source](evidence/lane-reader-pair-20261218.mjs) reads archived numbers.

```sh
node docs/coordination/evidence/koile-6978.mjs > /tmp/independent-koile.json
node docs/coordination/evidence/koile-6978-walk.mjs --carts > /tmp/independent-koile-walk.json
node docs/coordination/evidence/lane-reader-link-20261218.mjs > /tmp/independent-koile-links.json
node docs/coordination/evidence/blocked-fits.mjs
# Use the candidate path printed by the preceding command.
export EAST_TRIAL=/path/to/the/temporary/residential-paths.mjs
node --import=./docs/coordination/evidence/blocked-fits.mjs tools/lane-probe.mjs --walk --carts --out=/tmp/independent-local-C.json
node docs/coordination/evidence/lane-reader-six-20261218.mjs --carts > /tmp/independent-six-C.json
node --import=./docs/coordination/evidence/blocked-fits.mjs --test --test-concurrency=1 test/routed-walk.test.mjs test/residential-paths.test.mjs test/house-margins.test.mjs test/tree-coverage.test.mjs test/house-approaches.test.mjs
unset EAST_TRIAL
node docs/coordination/evidence/lane-reader-pair-20261218.mjs | rsvg-convert -o /tmp/independent-lanes.png
```

Before accepting installed changes, verify the new atlas and its routed landings, earlier door and direct access identities, the 19 work shifts, actual wear, plants and doors. Repeat walking with the current carts, both architectural and inhabited views, and record the lighting state separately. Maintain 154 exclusions outside the audit.
