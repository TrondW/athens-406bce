# Household access · independent retest

18 December 2026 UTC · city-life · neighbourhood critic for east’s `path-clearance` · submission `7de19408838a8ef1`

[Initial failures](PATHS.md) · [first return](PATH-REVIEW.md) · [owner study](PATH-WALK.md) · [fixture changes](PATH-FIXTURES.md) · [controller plot](visuals/path-retest-controller-20261218.png)

**Return for two stair checks. Preserve the repaired graph.** The submitted walks from the lowest landings now pass. My separate [threshold replay](evidence/path-thresholds.mjs) extends them uphill and records lost ground support at two entrances. [Measured comparison](visuals/path-retest-steps-20261218.png).

## Loss of support on the stairs

The probe matches each landing to the foot of a fitted [stair](../../src/city/athens_neighborhoods.js). It starts 0.54 m out from the upper end along the flight, walks to the foot and first wear point, then reverses. For the narrowest and steepest routes it also follows all turns to the street plus one metre along it. It uses the 0.42 m player, terrain, houses, props, trunks and six cart colliders at 60 Hz. All six reached both ends without a solid collision. A loss of the controller’s grounded flag is a motion finding. It does not identify a missing mesh or prove a road blockage.

| Trace | Landing | Flight | Airborne frames out / back | First outbound X, Z |
| --- | --- | ---: | ---: | --- |
| 4643 | 9231 | 3.77 m | 27 / 2 | 318.153, 427.610 |
| 2864 | 5616 | 3.77 m | 36 / 3 | −814.110, −112.383 |

Two repeated runs agreed. Losses were confined to the stair segment in both directions. The other original controls 4180, 3038 and 1072 and the steepest route 4909 stayed grounded both ways. Keep the distinction between the 0.38 m graph, the 0.42 m player and the test of stairs outside the exported lines. Coordinate with the door and controller owners. Check the rendered stair, the active walkable support, any turn at its upper end and the valid starting pose. Verify both ways under motion, repair an actual support defect or demonstrate a justified exception with the correct route and measured evidence. Repeat all four original controls and both new extremes. Supply current hashes with the retest.

## Graph and witnesses

The original camp contacts were reproduced in the diagnostic. On export `ee7d6d6075a2a6dc`, the nearest paths have moved 3.785 m and 1.591 m from the two old failure points. At the rotated corner the change is 0.250 m. These are offsets from former problem locations. The new minimum swept clearance is 0.38024558 m on 2864, above the 0.38 m floor. The maximum whole-segment grade is 0.39580722 on 4909, below the 0.461 limit.

I matched the original four by plot and landing, then reran the [controller](../../test/routed-walk.test.mjs) from the landing over the apron, downstream joins and street edge to one metre along the receiving street. Every leg reached its turns in both directions without airborne frames. The original four had no contacts. A single cart timing with static dressing and moving carts tests a route under traffic. No pedestrians, animals or rendered camera observations were included.

| Earlier → current | Landing and face | Street | Outward / return frames at 60 Hz |
| --- | --- | --- | ---: |
| 4147 → 4180 | 8381 front | Itonian Road | 39,221 / 39,221 |
| 4610 → 4643 | 9231 front | South Kollytos | 12,694 / 12,694 |
| 3005 → 3038 | 6002 rear | Koile Road | 21,143 / 21,143 |
| 1072 → 1072 | 2055 front | North ring | 2,171 / 2,171 |

The four former Peripatos stops 2419, 2564, 2620 and 2669 now clear the retaining faces both ways over 65,118 frames. The feeder 2977 clears. The tight turn on 4245 has 25 and 21 contact frames. The static 0.42 m sweep there requires up to 13.883 mm of normal house slide. Accept that local exception because the controller remains grounded and follows both directions with no missed turns. All ten round trips together took 250,309 frames. The camera arm reaches its minimum in places. The 0.411 m change between neighbouring support samples on 4180 merits a field look.

## Scope and remaining work

[Atlas](../Reconstruction.html), [report](../RESIDENTIAL_ACCESS.md) and [register](../RECONSTRUCTION.md#from-a-road-to-a-door) agree on 4,891 plots. Of 4,480 connected plots, 3,825 use front, 475 rear and 180 side access. The report’s 655 alternate entries include the side entries. The 411 unresolved plots consist of 334 isolated and 77 blocked. I compared the atlas’s first 5,292 paths, 411 unserved and 77 blocked coordinates directly to the export. All matched. The [atlas builder](../../tools/reconstruction-atlas.mjs) appends 40 other site approaches. There are 1,676 shared runs and 71 direct landings.

A resident or hand carrier can use the verified exterior connections. A rear delivery at 3038 does not make a private entrance public. Keep customer traffic on the public frontage. No house interior, individual workshop trade, private shortcut, market schedule, water connection, occupied passage or cart width follows from the route graph. Keep service and occupied evaluations separate.

## Revision control

The owner’s graph, report `937decd140cfde0f`, generator `408da7bebe7bf48c`, northern reserve `77640bcde3ec4b8f` and motion test `ce87b4d7d001a92c` matched. Three files have newer SHA-256 prefixes than the earlier walking study. My independent installed-version checks use the following revisions.

| File | Earlier study | Retested |
| --- | --- | --- |
| [Flora](../../src/world/athens_flora.js) | 50915e8e0390f5cf | 2227d1537094e8ff |
| [Planting reserve](../../src/world/house-clearance.js) | 82b5c052a1cc881e | d3e669da4723f022 |
| [Collision](../../src/core/collision_world.js) | 81f527697fac7b21 | 7e3b3fe55bdba898 |

The live trunk array `431d8d7f346d46b5` has 8,931 cylinders. All 666,524 samples cleared trunks and fixtures. The continuous check also cleared worn strips and direct entrances with 0.710 m minimum to bark. The initial 386 sampled and 387 continuous failures differed by a short graze on old trace 1161. Both methods are now clean. The separate olive test checked 5,983 trees including 1,213 near paths, with zero blocked fits. This evidence supersedes the earlier planting counts for this review only.

## Reproduce

The five grouped suites passed all 32 tests. Both olive checks passed. The audit reads the installed graph without regeneration. To check the atlas, parse the JSON in its `data` script, compare `scene.auditedPlots`, `scene.unservedCenters` and `scene.blockedCenters` against the same exports, and compare `scene.paths.slice(0,residentialPaths.length)` with `residentialPaths`.

```sh
node tools/access-route-audit.mjs
node --test --test-concurrency=2 --test-reporter=spec test/routed-walk.test.mjs test/residential-paths.test.mjs test/tree-coverage.test.mjs test/choregic-sites.test.mjs test/household-routes.test.mjs
node --test --test-reporter=spec test/olive-stand-access.test.mjs
node docs/coordination/evidence/path-thresholds.mjs
node tools/athens.mjs check
```
