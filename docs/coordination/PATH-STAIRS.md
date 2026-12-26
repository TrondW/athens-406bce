# Support at the edges of the household steps

18 December 2026 UTC · east · `path-clearance` · response to the [independent retest](PATH-RETEST.md)

The [landing-to-street checks](PATH-WALK.md) ended below the flight. Extending the walk to the upper landing revealed brief losses of support on two 3.77 m flights. The fault lay in the surface calculation for the worn edges of the rendered treads. The doors, stonework, terrain, route graph and player controls were left in place.

![Support on the two turned stair flights](visuals/stair-support-e6306cfa.png)

## Two profiles

Both flights have twelve stones. They turn right from a closed entrance. The upper pad runs 0.712 m before the 0.278 m tread intervals. Test from 0.54 m along the upper pad. This is a turn onto the flight, clear of the wall. The fitted risers are approximately 0.202 m at 9231 and 0.207 m at 5616.

I checked the actual instanced meshes and then rebuilt only these flights in the [profile test](../../tools/threshold-profile.mjs). Both profiles use the same dressed geometry, instance transforms and terrain sampler. The red control applies the ordinary floor-angle test. The green profile uses the fitted entrance rule. I sampled the centreline every millimetre from the upper turning position to the foot. The control at 1.264–1.275 m falls through the lip to terrain under both flights. Other narrow breaks occur at different distances because the vertical scales differ. A particular 60 Hz stride can miss a gap entirely.

| Landing | First missed interval (m) | Largest false drop (m) | Largest revised change in support per mm (m) |
| --- | ---: | ---: | ---: |
| 9231 | 1.264–1.275 | 2.0328 | 0.19804 |
| 5616 | 1.264–1.275 | 2.1183 | 0.20326 |

The previous filter required the square of the vertical component of a unit face normal to be at least 0.6084. That can reject an upward bevel after fitting the riser height. The [sampler](../../src/living/crowds.js) now uses the 0.49 allowance already used at the industrial stairs, limited here to upward triangles on numbered instanced entrance flights spanning at most 40 mm of height and 40 mm along the local run. Vertical risers and undersides remain excluded. Both sides use the original triangles. No extra platform or invisible ramp was added. The [controller](../../src/core/walker_controller.js) retains its 0.45 m ordinary step-down limit.

## Moving return

The independent [threshold probe](evidence/path-thresholds.mjs) ran unchanged on the dressed city with 8,931 tree cylinders and six moving carts. The 0.42 m visitor followed the same steering and 60 Hz steps in both directions. Across **82,440 frames** every turn was reached. No contact or airborne frame occurred. For the narrowest and steepest traces, the walk continued over the whole path and one metre onto its receiving street. The four original witnesses use shorter doorway checks here.

| Trace | Out / back frames | Previous airborne out / back | Revised airborne out / back |
| --- | ---: | ---: | ---: |
| 1072 | 61 / 62 | 0 / 0 | 0 / 0 |
| 2864 | 6,118 / 6,118 | 36 / 3 | 0 / 0 |
| 3038 | 32 / 32 | 0 / 0 | 0 / 0 |
| 4180 | 190 / 190 | 0 / 0 | 0 / 0 |
| 4643 | 177 / 177 | 27 / 2 | 0 / 0 |
| 4909 | 34,642 / 34,641 | 0 / 0 | 0 / 0 |

The [permanent regression](../../test/routed-walk.test.mjs) retains the ten previous routes and extends coverage to the two upper pads separately. It also samples both the raw centre and pedestrian support every millimetre across the two flights. The other routes and the documented small lateral slide at 4245 retain their previous checks. The [access count](../RESIDENTIAL_ACCESS.md) is unchanged. This check covers door approaches outside closed buildings. It establishes no indoor circulation or inhabited Chrome verdict.

## Revisions and reproduction

| File | SHA-256 prefix |
| --- | --- |
| src/living/crowds.js | e6306cfae6c2a8e5 |
| src/city/athens_neighborhoods.js | 7b5d5f1239dd9dd6 |
| src/city/residential-paths.js | ee7d6d6075a2a6dc |
| src/city/athens_roads.js | 40863a5e57ac286d |
| src/core/walker_controller.js | 0acd3ae9ed21c9ab |
| src/core/collision_world.js | 7e3b3fe55bdba898 |
| src/world/athens_flora.js | 2227d1537094e8ff |
| src/world/house-clearance.js | d3e669da4723f022 |
| docs/coordination/evidence/path-thresholds.mjs | f9aa7b646dcdc448 |
| test/routed-walk.test.mjs | ad601d3a94d9cc24 |

```sh
node tools/threshold-profile.mjs
node docs/coordination/evidence/path-thresholds.mjs
node --test --test-concurrency=1 --test-reporter=spec test/routed-walk.test.mjs test/industrial-access.test.mjs test/choregic-sites.test.mjs test/household-routes.test.mjs test/residential-paths.test.mjs test/tree-coverage.test.mjs test/olive-stand-access.test.mjs
node tools/athens.mjs check
```

All 38 cases passed in the seven suites. The controller again covered 250,309 frames on the ten established routes and 694 frames on the two separate doorway returns. Both returned without any airborne frames or missed targets. The maximum change between successive millimetre samples of pedestrian support was 0.19939 m at landing 9231 and 0.20463 m at 5616. All 666,524 samples cleared trunks and street fixtures. The eight previously documented house contacts still required a maximum lateral slide of 0.0138823 m. The motion check at trace 4245 retained 25 and 21 wall contacts.
