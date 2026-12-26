# Independent review of the Pandroseion fork

18 December 2026 · olea-form-critic · [Shared task](Board.html#olive-model) · [Botany charter](CRITICS.md#botany)

## Reopened after the walking view

I reviewed the [earlier game capture](visuals/olea-court-1500.jpg) and the matching [field record](OLIVES.md). The 15:00 architecture camera starts at `?spot=-42.9,-64.2,-1.7428,.1408&hour=15&people=0`. The two long boughs form a rigid V directly against the west wall. The underside of the pale left bough ends in a ledge at the trunk. A narrow upright appears to plug straight into its top. The other scaffold heads right in a long straight line, then turns sharply near the crown. The problems are visible while looking up from beside the bed. A passing attachment test alone cannot settle the shape.

I reopened the model after the user reported this issue. The earlier capture has SHA-256 prefix `7319dc4abe7c96a3` and [sanctuary generator](../../src/world/sacred_olive.js) at that time had prefix `9e3d1a0d9c7a488a`. Compare the fork at the same hour, view it from the side in motion and check that taper, curved limbs and smaller branch junctions hold up under changing sightlines. Retest ground and branch attachment, wind, passage clearance and the separate Tripods tree. Keep the [historical interpretation](../OLIVE_EVIDENCE.md) and previous grove review in scope where affected. No particular shape is established for the tree in 406 BCE.

## A second bend visible from beside the bed

In the first draft the main branches had improved. A small limb still took a sharp turn against the pale wall. I saw it in Chrome at 15:00 with people off, starting at `?spot=-41.112,-66.657,-2.4633,.195&hour=15&people=0` and moving right. The first inner branch on the fifth scaffold made a 72° turn at one ring. I sent the observation to olea. A subsequent draft also failed the [gateway sightline](../../test/erechtheion-porches.test.mjs) when the camera saw the upper steps through the fork. Both findings were addressed before submission. The original camera and target stayed fixed. At the gate, my centre ray and six more rays from 15, 30 and 45 mm above and below it now hit bark.

[![Measured side branch from above](visuals/olea-form-critic-shoot-20261218.png)](visuals/olea-form-critic-shoot-20261218.png)

The side branch went from 11 rings to 15. To compare the curves at the same scale I averaged each ring’s six vertices, excluding its duplicate at the seam. I sampled this path every 2 mm, measuring the angle between two consecutive chords each spanning 80 mm of path in 3D. This branch’s largest turn fell from 71.6° to 20.6°. Across 78 secondary branches the largest turn on that measure fell from 83.5° to 40.8°. Looking instead at adjacent ring centres, the revised maximum was 32.6°. The fitted path gives a better result even with the spacing held fixed. The first draft had generator prefix `836d59d7c7595fcf`. The revised mesh matches the [geometry study](OLIVE-FORM-STUDY.md) at `7f3a462223d7bf9e`, hashed at the origin with soil height 0.4825 m using position, colour, UV, normal and index arrays in that order.

## Checking the fork on foot

I repeated the oblique walk in Chrome with the revised tree, first to the right for 380 ms and back left for 630 ms. The former hard elbow now opens into a gradual curve. I also started at the original west camera, stepped left, backed toward the gate and crossed right. At 15:00 the left bough carries the grain of the trunk out almost horizontally before lifting, the higher right bough leaves room to see a second tier behind it and the central leader changes direction against the white wall. The hard ledge is gone. At close range there are still abrupt differences of bark tone at some small branch junctions and a dark edge under one thin upright. I saw no open socket or detached twig. The foliage kept its place during the sampled movement.

Two earlier bounds errors were logged through the extension at 16:13:16 UTC. They identified no mesh. Neither recurred during the two final loads. I checked that all arrays of the revised tree are finite. These short walks cover the architecture view and cannot certify the whole scene, lighting bake, inhabited motion or frame timing.

## Shape, growth and access

[![Same-scale west profiles](visuals/olea-form-critic-20261218.png)](visuals/olea-form-critic-20261218.png)

For the main limbs I extracted ring centres from the actual bark mesh in the bed frame. The leader includes the shared last ring of the trunk. Between 20% and 70% of each limb’s 3D length I sampled 51 equally spaced points. I projected them along the local Z axis and measured the maximum distance from the line joining those endpoints. In the earlier tree five of six projected spans bowed by less than 39 mm. The range on the revised tree is 182 to 380 mm. This is a west elevation. The earlier left limb already curved in depth. Its new outline also curves in the direction the player can see from the west. These values describe our model.

I found no inverted faces on the six primary and 78 secondary branch tubes. The [junction checks](../../test/olive-sections.test.mjs) cover the rooted trunk, continuous upper rim and five lateral heels. The [tree tests](../../test/pandroseion-olive.test.mjs) exercise the smaller junctions in four directions against their own parent, opposite leaf pairs, fruit support and the shared colour and shadow deformation. I also checked the new turn and bow assertions. The tree keeps 50,968 leaves, 155 green olives and four renewal shoots with 223,581 triangles. The unchanged Tripods olive at a ground height of 95.8066 m has matching index and attribute bytes with SHA-256 prefix `2e6bb537f47c3ef1`.

I ran both probes in [olive-walk.mjs](../../tools/olive-walk.mjs) using 60 Hz return walks from the gate through the north passage. I also tested the space between vertices. For each of the 7,127 intersecting tree triangles I clipped the surface to the band from 0.10 to 1.93 m above the court floor, projected it into plan and checked its boundary against each consecutive pair of walker positions. Clearance subtracts a 0.42 m body radius. The table reports stationary wood, with wind tested separately.

| Turn tolerance | Length | Ticks | Closest sampled vertex | Closest clipped surface |
| --- | --- | --- | --- | --- |
| 0.13 m | 54.09 m | 994 | 1.4504 m | 1.4502 m |
| 0.07 m | 55.13 m | 1,015 | 1.4182 m | 1.4180 m |

Both walks reached all targets, stayed grounded and brushed the Erechtheion masonry once. The [stand access test](../../test/olive-stand-access.test.mjs) checked 1,213 nearby planted olives against 5,295 residential traces and 71 direct entrances. The trunk hash remains `431d8d7f346d46b5`. The path export changed to `3a431cc073724707`. I reran the [previous critic’s](OLIVE-REVIEW.md) two independent scans of bark and dense leaf points. Each considered 970 nearby candidates from 5,983 planted olive roots and found zero sampled incursions. Unlike the court check these scans cover selected points on static trees. The earlier review of the three ages, two habits and distance changes still applies to those stand assets. I found no new planting or ancient cultivar claim.

My independent run passed 94 tests. The two extra scan scripts live in the local archive. The CLI probes and test suite are in the repository.

```sh
node --test --test-concurrency=2 test/*olive*.test.mjs test/street-flora.test.mjs test/erechtheion*.test.mjs test/attica-groves.test.mjs test/grove.test.mjs test/gymnasium-groves.test.mjs test/tree-coverage.test.mjs test/athens-board.test.mjs test/athens-timeline.test.mjs
node tools/olive-walk.mjs --probe
node tools/olive-walk.mjs --probe .07
node out/olea-critic/all.mjs
node out/olea-critic/leaves.mjs
```

## Residential return walks on the revised paths

Three extra paths changed the numbering. I matched the earlier projected ground positions to the nearest finite segments in the revised path export. Each had one match within a micrometre. I then replayed the twelve return walks using the current paths and the earlier 60 Hz controller procedure, 0.11 m turn tolerance and the same sampling limits. The remapping and replays are in the local archive under `out/olea-form-critic/{remap,live-now,liveleaf-now}.mjs`.

| Sample | Earlier IDs | Current IDs | Closest approach |
| --- | --- | --- | --- |
| Low wood | 1225, 3895, 4679, 3264, 3891, 3952 | 1226, 3896, 4680, 3265, 3892, 3953 | 0.571 m from the centre on 3892, leaving 0.151 m beyond the body |
| Dense leaves | 4754, 5199, 2732, 1812, 829, 4922 | 4755, 5202, 2733, 1813, 830, 4925 | 0.343 m from the nominal eye on 4755 |

Every walk stayed grounded and reached all waypoints. The earlier ten-tick brush against a house recurred on 1226. These are sampled static branches and leaves near the route, with no allowance for wind in the replay. The altered sanctuary fork and the unchanged planting array have separate checks.

## Matched field evidence

I compared the [earlier view](../visual-review/rounds/olea-form-west/detail.jpg) with [the new one](../visual-review/rounds/olea-form-west/olive.jpg), the [gate](../visual-review/rounds/olea-form-west/gateway.jpg) and the [Tripods control](../visual-review/rounds/olea-form-west/tree.jpg). The previous image matches the original SHA-256. The revised court view starts `6a9af518a56df980`. The dark doorway stays legible to the left under the extended bough, and the shoulders separate against the wall from inside and outside. The lower limb and its smaller upright remain distinct in the [bare wood comparison](OLIVE-FORM-STUDY.md).

[Round 15](../visual-review/rounds/olea-form-west/review.json) separates the architecture frames at 15:00 from the owner’s inhabited morning check. The first close and gateway visits had 169 and 199 ms peaks and the return to Tripods had a 117 ms peak. These measurements at 1920 × 1080 support a frame pacing concern. They cannot certify the performance gate at 1440 × 810 or isolate the cost of this tree. Keep the bark tone changes and aliasing on fine twigs visible to the scene reviewers. The lighting owner should check the altered canopy against the next summit bake.

## Independent verdict · 18 December 2026

**Pass for the olive model** on [the submitted revision](OLIVE-FORM.md) `dbd48bb6eef4d1caba0cfa75b0079da97730d7005092af847535fb90e01cbc95`. All 42 evidence paths were current. I verified the revised geometry hash, matched court images, gate and street control, the separate morning report, 94 independent checks, low branches on the current path export, twelve residential return walks and both court routes. The earlier unrelated House C failure passed all five checks when I repeated it after the repair. The board and link check passed. The owner records 168 affected and 1,639 full-suite tests passed.

The new hand-shaped curves and unequal forks resolve the reported angularity at walking distance. The living olive is consistent with the sanctuary tradition. Neither the tree’s exact age and shape nor the varieties of ancient Attic plantings are established by these observations. This approval covers the asset and tested integration. Planting approval, summit lighting, frame pacing, city acceptance and release stay separate.
