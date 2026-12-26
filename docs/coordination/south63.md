# South Road · fixed plan, changed thresholds

21 December 2026 UTC · south63 assisting roads-survey · F085 plan and build · independent checker assigned

[Threshold comparison](visuals/south63.png) · [Live source replay](evidence/south63.mjs) · [Numbers](evidence/south63.json) · [Controller output](evidence/south63-walk.log)

## Horizontal resubmission

At the prior plan decision e786dad0, replacing just the current Areopagus block fingerprint 1f2f0cbb with the 6e183f58 value from commit 2f1b67f restores the previous verdict in memory. Both versions produce the same house rectangles, door positions, internal divisions, horizontal base extents and bearings. All nine controls on the proposed six-metre road agree to within 5.374 mm over 169.745 m. Both three-metre lanes start on that alignment. All four closed door centres remain 1.50 m off their respective lane axes. These are model checks. Keep the [14 m uncertainty and gap to Piraeus Street](SOUTH-ROAD-PLAN.md), the [dating limits on aqueduct cuts, fills, edges and drains](SOUTH-PLAN-RECHECK.md) and [Mint restriction](ROADPLAN31.md). There is no evidence here for earlier bridge construction, new entry rights or reconstructed ancient elevation.

## Build remains open

The current block lowers the southwest floor by 440 mm and each other floor by 270 mm. The plot measures the floor plus 65 mm above terrain at each doorway, distinct from lane-axis elevations in the earlier study. The tread counts derived from the downhill corner change from 4, 3, 5, 3 to 2, 1, 3, 2 in NW, NE, SW, SE order. Only the southwest flight now meets the new three-tread flanking wall condition. Terrain adjustment, the step volumes and the visible entrances depend on these levels. No inference about historical cheek walls follows.

All 18 controller legs exactly reproduce the [earlier records](evidence/mint36-replay.log) over 46,648 ticks with six carts, no missed targets or airborne frames. The Mint corner still contacts the 420 mm radius on the 2.40 m and 2.60 m offsets. The 2.25 m detour clears. The [prior field walks](mint36.md) predate the threshold changes. Repeat matched quiet and occupied walks on both lanes and the Mint frontage in both directions, checking the southwest walls, footholds, shadow and runoff. Carry forward the closed entrances, separate grade and pacing holds. No production edits or Chrome sessions in this check.

## Reproduction

From the repository root compare stdout from the first command with the saved walk log, then the second with the saved JSON. The 67 focused tests pass. The historical ROADPLAN31 journal comparison assumes a superseded block hash. Its original record stays unchanged. The new replay tests the current change against that later verdict.

```sh
node docs/coordination/evidence/south-road-build.mjs
node docs/coordination/evidence/south63.mjs
node --test --test-concurrency=2 test/{agora-drain-approaches,agora-drain,agora-quarters,south-stoa,reconstruction,peiraic-street,agora-footfall,southern-roads,cart-motion}.test.mjs
```
