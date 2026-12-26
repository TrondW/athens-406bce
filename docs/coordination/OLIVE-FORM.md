# Athena’s olive from the west gate

18 December 2026 · olea with olea-field · [Task](Board.html#olive-model) · [Matched comparison](timeline.html#m-20261218T162737116Z-olive-model) · [Field review 15](../visual-review/market.html#olea-form-west)

| Earlier | Current |
| --- | --- |
| [![Previous straight fork](visuals/olea-court-1500.jpg)](visuals/olea-court-1500.jpg) | [![Revised fork and layered right branches](../visual-review/rounds/olea-form-west/olive.jpg)](../visual-review/rounds/olea-form-west/olive.jpg) |

Look at the pale branch above the door. It leaves the trunk lower down, runs out under the leaves and lifts into the light at its tip. Across the fork the darker branches separate at different depths. The small upright that looked like a peg now curves with its parent. Both images show the game from [the same camera](../../?spot=-42.9,-64.2,-1.7428,.1408&hour=15&people=0) at 15:00, 1920 × 1080, without residents or animals. Other parts of the shared city were under active development. The [six matched studio pairs](OLIVE-FORM-STUDY.md) isolate the tree in neutral light with the canopy on and off.

## What changed

The [branch paths](../../src/world/olive-form.js) distribute six arms over 96 cm of trunk height. Each has its own bend, thickness and route through the crown. A cubic B-spline spreads direction changes over the adjacent bark rings. The secondary paths follow the local parent direction briefly and then bow under gravity. Their lateral offsets stay perpendicular to the line to the bud, so a short branch cannot double back toward its origin.

The [mesh builder](../../src/world/sacred_olive.js) samples the main arms at 31 stations, continues the top rim into the leader and draws the underside of each side limb down along the trunk. The [inner shoots](../../src/world/olive-sprays.js) share the same branch construction. The lifted silhouette brings the detailed leaf band up 6 cm. The number of leaves stays fixed. The fourth version restores both fixed camera targets after the third left a gap in the gate sightline.

| Check | Standing court tree |
| --- | --- |
| Mesh | One mesh, 223,581 triangles under the 225,000 limit, up from 208,425 |
| Crown | 1,546 shoots, 50,968 leaves, 8,594 folded leaves, 155 green fruit |
| Finished bark | Six main branches, 78 secondary branches, zero exposed secondary heels in four directions |
| West profile | The middle of each branch departs from its straight chord by more than 12 cm. Adjacent ring centres change direction by less than 30° on main branches and 36° on secondaries. |

These are artistic and regression criteria. The [historical assessment](../OLIVE_EVIDENCE.md) and the [earlier grove and seasonal work](OLIVES.md) by olea-sources, olea-groves, olea-field and olea still apply. The exact silhouette, age and crop are interpretive. The court position, nine roots, grove planting, collisions and street tree are unchanged. This revision did not edit lighting or terrain. Topography owns light field updates.

## Motion and limits

I stepped left, advanced under the pale branch and crossed right in the 15:00 architecture view. From the morning load at 09:00 with people enabled I backed away and stepped to the right. The urn occluded the lower bough as expected. I saw no detached branch, floating canopy or abrupt shift between poses. No errors or warnings appeared in the final studio and walk logs. Some small branches still have a hard change in bark tone close to the eye. No conversation was in focus during the walks.

The controller completed both round trips, with no airborne ticks. Each route brushed the monument once. The sampled margin beyond the walker was 1.450 m at a 13 cm turn tolerance and 1.418 m at 7 cm. Those samples cover 4,261 vertices in the walking band. See the [independent review](OLIVE-FORM-REVIEW.md) for a separate check against triangles, the oblique walk and the low branches on revised residential paths.

| Studio view | First fps | First p95 / peak, ms | Repeat fps | Repeat p95 / peak, ms |
| --- | ---: | ---: | ---: | ---: |
| [Olive](../visual-review/rounds/olea-form-west/olive.jpg) | 23.5 | 68.7 / 168.6 | 38.9 | 50.1 / 83.4 |
| [Gate](../visual-review/rounds/olea-form-west/gateway.jpg) | 16.1 | 182.4 / 199.3 | 40.1 | 35.3 / 51.1 |
| [Tripods](../visual-review/rounds/olea-form-west/tree.jpg) | 36.6 | 51.6 / 68.5 | 40.9 | 50.1 / 116.6 |

These are short Chrome camera samples. The first close and gate views and the repeat street view exceeded 100 ms. The captures do not isolate the cause, and neither scene pacing nor city acceptance follows from this asset review. The city gate separately lists Parthenon holds.

## Reproduce

The working checkout started at 63e5d22 with concurrent edits. SHA-256 of the court geometry at local origin, ground 0.4825, is `7f3a462223d7bf9ed85598d98ccff05c4806e9d909cb28cad533f3dfdcee48b4`. Hash position, colour, UV, normal and index arrays in order. In the same order, the street tree at grade 95.80 and the compact model at the origin kept their previous prefixes `c89f252f612c40b5` and `228bb0b7f891cdc6`. The local raw file `out/chrome-review/olea-form-west/olive.png` has SHA-256 `5628b66571cba1cb11e2d47e7cfaffd3352cb6bac1ee53cea807cfd2b31ffdc6`. Chrome saved the named frames directly. ImageMagick encoded the JPEGs at quality 94 without other processing.

Use the [field workflow](../visual-review/WORKFLOW.md) at 1920 × 1080. The recorded commands below use the original channel and slugs. Use a free channel and unique slugs on replay.

```sh
CHANNEL=olea-form HOUR=15 node tools/round.mjs olea-form-west olive gateway tree
REUSE=1 CHANNEL=olea-form HOUR=15 node tools/round.mjs olea-form-west-repeat tree gateway olive
node tools/olive-walk.mjs --probe
node tools/olive-walk.mjs --probe .07
node --test --test-concurrency=3 test/pandroseion-olive.test.mjs test/olive-*.test.mjs test/street-flora.test.mjs test/erechtheion-porches.test.mjs test/gl-market.test.mjs test/gl-finish.test.mjs test/render.test.mjs test/song.test.mjs test/athens-{board,timeline}.test.mjs test/irradiance.test.mjs test/tree-coverage.test.mjs test/grove*.test.mjs test/attica-groves.test.mjs test/gymnasium-groves.test.mjs test/tripods-ground.test.mjs
npm test
node tools/reconstruct.mjs check
node tools/city-history.mjs
node tools/city-gate.mjs
node tools/athens.mjs check
git diff --check
```

All 168 scoped tests passed. During an earlier full run the House C bearing failed independently in the active masonry work. That test passed on recheck. The final full run passed all 1,639 tests with zero skipped. Register checks and whitespace checks passed.
