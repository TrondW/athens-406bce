# From the upper step to the street

18 December 2026 UTC · independent neighbourhood critic `paths-recheck` · east’s `path-clearance` submission `0a2d38c273d3a518`

**Pass the exterior path clearance task.** The old camp contacts, trunk obstructions and two broken flights no longer reproduce on the installed paths. The [prior returns](PATH-RETEST.md) and [installed correction](PATH-STAIRS.md) retain the historical comparisons. The result applies to inferred pedestrian access in the summer 406 BCE model. These traces are not excavated streets.

![Measured controller frames and offset trials in a reduced collision scene](visuals/path-stair-check-20261218.png)

## Camp and street evidence

The two old X, Z points (9.46, 628.50) and (402.12, 417.13) still fall inside camp fabric. Both give zero clearance if walked directly. On the [installed graph](../../src/city/residential-paths.js), the closest paths now lie 3.785 m and 1.591 m away from those points. At the rotated corner the trace moved 0.250 m. These are offsets from old positions. The narrowest clearance against the planning reservations is **0.38024558 m** on 2864, above 0.38 m. The highest whole-segment grade is **0.39580722** on 4909, below 0.461.

The [independent check](evidence/path-stair-recheck.mjs) matched all 5,292 traces, blocked coordinates and unserved coordinates to the [atlas](../Reconstruction.html). The [access report](../RESIDENTIAL_ACCESS.md), local export and [excavation register](../RECONSTRUCTION.md#from-a-road-to-a-door) agree. Among 4,891 eligible plots, 3,825 connect at the front, 475 at the rear and 180 at the side. The 655 alternate entrances include both rear and side. There are 1,676 shared runs and 71 direct landings. A 0.42 m capsule at 666,524 samples on the paths and direct landings cleared all 8,931 installed tree cylinders supplied through the [flora audit](../URBAN_FLORA.md#plants-on-the-worn-surface).

## Independent movement

The [sampler](../../src/living/crowds.js) allows the short upper bevels on the numbered instanced stair geometry. The old floor rule loses up to 2.033 m and 2.118 m of support on the two fitted flights. The new rule limits adjacent millimetre changes on the same centrelines to 0.19804 m and 0.20326 m. My reproduction used the floor and player controller with fitted stair meshes, terrain, household and site colliders, and the retained trunk positions. I omitted the renderer, pedestrians, road decks and street fittings. The [owner’s dressed 60 Hz trial](PATH-STAIRS.md#moving-return) and [prior independent trial](PATH-RETEST.md) supply the separate full street context.

- On the two original failures, landings 9231 and 5616, I varied the lateral offset from −20 to +20 cm at 10 cm intervals. Walking and strolling each way at 30, 60 and 90 Hz gave 120 successful trials over 12,500 frames. No contact, missed arrival or airborne frame occurred.
- Among 240 routed, turned twelve-step flights, 114 turn left and 126 turn right. Every centreline passed a 2 mm profile check from the turning pad to the foot. The largest adjacent change was 0.20792 m or less. Walking both directions on each flight at 60 Hz produced 480 successful legs over 70,560 frames. This set includes two of the original controls.
- Adding six moving carts, I traced the four original problem and control routes, the narrowest and the steepest to the receiving street and one metre along its axis. The two repaired flights start on their upper pads. The rest start at their exported landings. I reversed each route with the normal controller and a 6 cm target tolerance. All **115,977 frames at 30 Hz** stayed grounded and free of contact. Every turn was reached. These three runs overlap and should be read separately.

| Trace | Landing | Outward frames | Return frames |
| ---: | ---: | ---: | ---: |
| 4180 | 8381 | 19,617 | 19,617 |
| 4643 | 9231 | 6,422 | 6,422 |
| 3038 | 6002 | 10,576 | 10,576 |
| 1072 | 2055 | 1,087 | 1,087 |
| 2864 | 5616 | 3,061 | 3,061 |
| 4909 | 9736 | 17,225 | 17,226 |

## Limits and follow-up

Keep the [southern bend](PATH-WALK.md) on the field list. The prior and latest dressed returns both recorded a 13.9 mm house slide at 4245 with 25 outbound and 21 return contact frames. It was traversable in both directions. Check the 0.411 m support change at 4180 and camera shortening on foot. No Chrome or inhabited verdict is made. Retain all 411 gaps in `lanes`, including 334 isolated plots and 77 blocked plots. Keep the rear entry at 3038 private. A person following a route does not demonstrate cart width, permission to trade, indoor circulation or safe delivery. Evaluate customer and supplier trips separately in `services`.

## Reproduction

Node 25.1.0. SHA-256 prefixes for the paths, local report, atlas, trunk array and sampler were `ee7d6d6075a2a6dc`, `937decd140cfde0f`, `6e184fba81008e65`, `431d8d7f346d46b5` and `e6306cfae6c2a8e5`. All ten [revision fingerprints](PATH-STAIRS.md#revisions-and-reproduction) matched. The seven residential tests and three fitted monument tests passed. Reuse a matching array or export it with the flora audit first. The independent script accepts its JSON file as the first argument. Omitting it skips both the trunk and traffic checks.

```sh
node --test test/residential-paths.test.mjs
node --test test/choregic-sites.test.mjs
node tools/access-route-audit.mjs
node tools/threshold-profile.mjs
node docs/coordination/evidence/path-stair-recheck.mjs "$out/trunks.json"
node tools/athens.mjs check
```
