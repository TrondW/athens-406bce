# Walking from the service door to its lane

18 December 2026 UTC · east · `path-clearance` · additional check after [the primary stairs](PATH-STAIRS.md) and [their independent review](PATH-STAIR-RECHECK.md)

Court-critic and paths-recheck found a second kind of stair that the exterior route tests missed. At the leather workshop on trace 5114 the first stone stands at 56.912895 m. A foot at (−496.308277, −629.706846) rested on terrain at 56.08521 m. These are model coordinates and the entrances are inferred for closed infill houses. No excavated doorway, tread dimension or household occupation is established by the test.

![Measured walking surface over the terrace and first tread of trace 5114](visuals/service-seat-6b46bf30.png)

## Where the foot lost support

The fieldstone batch had never entered the walking sampler. Registering those stones and their 18 mm bevels in [the service entry builder](../../src/city/access-doors.js) restored all tread centres. Timber and iron remain excluded. The first trial with these flags alone (`71af513e`) exposed a physical gap beside the chipped coping on 83 flights. At 1.056 m from the leather workshop wall the support dropped 0.987 m. A visitor lost contact for 37 frames in twelve trials.

In [the terrace geometry](../../src/city/terrace-masonry.js) the outer rim reaches 0.518 times the terrace width from its centre, but the wall below reaches only 0.500 times the width. In revision `6b46bf30b7c7c957` I extended the rear of the first stone to the wall under the coping. I recovered the width from the projected distance from plot centre to rim divided by 0.518. The extra length varies from 0.1371 to 0.3636 m across 121 raised flights. Five flights at grade received no extension. The visible part of that change depends on the chips in the cap. The drawing highlights just the exposed joint. On trace 5114 the walking surface now descends from 57.078892 m at 1.055 m to 56.912895 m at 1.056 m, a single 0.166 m step.

All outward stair edges, risers, thresholds and paths stayed in place. The controller and global collision rules are unchanged. Topography is coordinating the light check separately.

## Measured checks

The [new regression](../../test/side-doors.test.mjs) reproduces the installed terrace instances with their tile seeds and transforms. It uses the player controller, house and site footprints, fortifications, street obstacles and monument colliders. The local fixture excludes trees and moving carts. The independent [secondary entry probe](evidence/path-secondary-recheck.mjs) covers additional traffic and vegetation. The [service fronts probe](evidence/service-fronts-review.mjs) also reproduces the short workshop return in 93 ticks with no loss of ground.

| Observation | Result |
| --- | --- |
| Fitted approaches | 126 flights, 54 level entries, 178 routed starts and two direct links |
| Stone centres, 384 in all | Greatest shortfall 0.0055 mm. Five first centres at grade fall under the projecting sill inside the closed exclusion zone |
| Closed leaves at 0.115 m from the wall | All 180 block the capsule |
| Support every millimetre along the centre and 0.15 m on either side | Maximum change 0.18848 m, no break over 0.25 m |
| Door to graph and graph to door, three offsets at 30 and 60 Hz | 2,160 legs and 126,036 frames, no missed endpoint, collision, displaced start or airborne frame |

The fixed-distance control at 0.54 m was useful for sampling joints, but its return target fell inside the closed-house collision zone on 38 flights. This produced 228 misses over 1,512 legs, even with zero airborne frames. For the movement test I scanned outwards in 5 mm increments from 0.54 m for a clear 0.42 m radius capsule, then left 25 mm clearance. The resulting starts range from 0.565 to 0.760 m from the wall. The route passes 80 mm beyond the stair foot when space allows and ends at its actual path start. A disabled-stone control in the independent probe still reproduces 366 of 384 centres at least 0.10 m too low. The installed result has zero.

## Reproduction

The following suite passed all 40 tests. The new test has SHA-256 prefix `a66e5784de1d42fb`, the neighbourhood plan `7b5d5f1239dd9dd6` and the walking sampler `e6306cfae6c2a8e5`.

```sh
node --test --test-concurrency=1 test/side-doors.test.mjs test/choregic-sites.test.mjs test/household-routes.test.mjs test/industrial-access.test.mjs test/olive-stand-access.test.mjs test/residential-paths.test.mjs test/routed-walk.test.mjs test/tree-coverage.test.mjs
node docs/coordination/evidence/service-fronts-review.mjs
node docs/coordination/evidence/path-secondary-recheck.mjs
```

[The graph](../RESIDENTIAL_ACCESS.md) remains `ee7d6d6075a2a6dc` with 5,292 traces and 71 direct links. It serves 4,480 of 4,891 plots. The 411 remaining gaps include 334 isolated and 77 blocked plots. Earlier work by hills, flora, topography and east remains documented in [the street walk](PATH-WALK.md) and [the fixture report](PATH-FIXTURES.md), including the small slide on trace 4245. The added coverage concerns walking outside closed doors. It cannot certify interiors, scheduled activities or the visual scene in Chrome.
