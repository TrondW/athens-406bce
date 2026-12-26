# Road builds · 20 December 2026

Independent neighbourhood review by roads-dec20 of 27 submissions by roads-survey. Return all 27 for missing build evidence. Each had an outstanding plan and zero attached proof files. Existing studies and tests remain useful. No source or historical change.

![Controller outcomes](visuals/roads-dec20.png)

## Method

Run `node docs/coordination/evidence/roads-dec20.mjs` at checkout 87fd175 with local terrain. See [probe](evidence/roads-dec20.mjs) and [raw results](evidence/roads-dec20.jsonl). A 60 Hz controller follows each vertex within 6 cm at stroll speed, with a per-segment limit of 80 frames per metre plus 240 frames. Each reverse run starts independently. Carts share one continuous clock. Buildings, trees and street obstacles participate. People and animals are off. Contact counts are frames with a reported tag. Drift is distance from the current segment's infinite line.

Six submissions describe default walking paths. The other 21 explicitly submit survey surfaces only. For these, the challenge projects the registered study coordinates onto the default walk. A miss demonstrates why a study line cannot stand in for a playable route. The intended location may differ within the stated uncertainty. Do not remove buildings, gates or vegetation to force those coordinates through. An arrival establishes neither a road surface nor a historically valid alignment.

| Route | Direction | Frames | First contact by tag (x,z m) and counts | Air frames | Peak drift m | End or timeout x,z |
|---|---|---:|---|---:|---:|---|
| f001/road-peripatos-sacred-walkway | 1 | 18392 | peripatos:retaining (-167.49, 51.41) × 1 | 0 | 0.155 | arrived |
| f001/road-peripatos-sacred-walkway | -1 | 18392 | peripatos:retaining (-164.09, 54.32) × 204 | 0 | 0.155 | arrived |
| f001/road-peripatos-saddle-promenade | 1 | 2453 | clear | 0 | 0.005 | arrived |
| f001/road-peripatos-saddle-promenade | -1 | 2453 | clear | 0 | 0.005 | arrived |
| f001/road-peripatos-west-terrace | 1 | 2565 | clear | 0 | 0.022 | arrived |
| f001/road-peripatos-west-terrace | -1 | 2565 | clear | 0 | 0.018 | arrived |
| f001/road-asclepieion-terrace-apron | 1 | 273 | clear | 0 | 0.000 | arrived |
| f001/road-asclepieion-terrace-apron | -1 | 273 | clear | 0 | 0.000 | arrived |
| f005 | 1 | 8398 | house (288.32, 48.68) × 5136 | 25 | 11.788 | 362.29, 94.80 |
| f005 | -1 | 10233 | terrace-ledge (573.00, 173.94) × 309 / house (569.75, 174.02) × 5895 | 38 | 7.008 | 484.66, 156.80 |
| f010 | 1 | 6323 | terrace-ledge (399.17, 409.11) × 52 / house (392.61, 411.36) × 3263 / tree (367.22, 431.92) × 69 | 60 | 3.128 | 332.61, 455.43 |
| f010 | -1 | 5641 | tree (357.79, 438.24) × 121 / house (374.90, 426.67) × 404 / terrace-ledge (381.24, 418.44) × 670 | 15 | 2.723 | 381.52, 418.59 |
| f013 | 1 | 13295 | house (284.76, 59.99) × 8794 / tree (280.91, 152.78) × 36 | 47 | 9.483 | 282.53, 173.68 |
| f013 | -1 | 6493 | house (273.20, 216.96) × 1061 / terrace-ledge (277.86, 185.74) × 1544 | 0 | 4.522 | 278.08, 185.71 |
| f015 | 1 | 4689 | house (143.68, 193.15) × 4243 | 0 | 4.555 | 147.94, 205.54 |
| f015 | -1 | 6241 | tree (237.26, 280.29) × 109 / house (223.75, 268.39) × 3580 | 49 | 12.921 | 191.70, 237.05 |
| f027 | 1 | 11155 | house (-390.89, 135.77) × 5548 / tree (-349.71, 146.52) × 23 / terrace-ledge (-326.54, 153.72) × 46 | 60 | 5.110 | -258.00, 177.84 |
| f027 | -1 | 4253 | house (68.76, 208.83) × 329 / terrace-ledge (61.23, 210.58) × 910 | 0 | 4.141 | 48.38, 207.41 |
| f037 | 1 | 5767 | house (-176.86, 311.19) × 4185 | 0 | 15.150 | -149.07, 339.35 |
| f037 | -1 | 4087 | house (-122.30, 460.20) × 2721 | 0 | 7.711 | -129.56, 438.60 |
| f038 | 1 | 7772 | house (-392.99, 136.21) × 303 / terrace-ledge (-456.81, 149.11) × 1426 | 34 | 3.399 | -456.99, 152.85 |
| f038 | -1 | 12773 | wall:long-south (-1083.23, 285.24) × 5296 | 0 | 19.936 | -1060.66, 291.51 |
| f041 | 1 | 10031 | clear | 0 | 0.007 | arrived |
| f041 | -1 | 10031 | clear | 0 | 0.009 | arrived |
| f042 | 1 | 13065 | clear | 0 | 0.011 | arrived |
| f042 | -1 | 13065 | clear | 0 | 0.012 | arrived |
| f044 | 1 | 6073 | clear | 0 | 0.022 | arrived |
| f044 | -1 | 6073 | clear | 0 | 0.027 | arrived |
| f045 | 1 | 8023 | prop:market-stall (-513.08, -145.93) × 3390 | 0 | 0.419 | -527.61, -127.19 |
| f045 | -1 | 13156 | terrace-ledge (-592.66, -55.94) × 54 / house (-586.64, -64.45) × 2713 / prop:herm-pedestal (-547.34, -105.08) × 19 / prop:market-stall (-528.67, -125.35) × 4647 | 59 | 5.126 | -514.89, -142.60 |
| f047 | 1 | 17854 | traffic:ox-cart-4 (-545.14, -115.68) × 3915 | 0 | 5.130 | -492.06, -180.68 |
| f047 | -1 | 14587 | traffic:ox-cart-4 (-460.03, -280.60) × 132 | 0 | 0.906 | arrived |
| f048 | 1 | 6681 | clear | 0 | 0.012 | arrived |
| f048 | -1 | 6681 | clear | 0 | 0.013 | arrived |
| f049 | 1 | 9351 | wall:themistoclean (-903.33, -463.64) × 7575 | 0 | 2.590 | -902.35, -466.03 |
| f049 | -1 | 11393 | prop:artisan-kiln (-579.53, -347.74) × 5097 | 0 | 0.106 | -579.56, -347.64 |
| f058 | 1 | 12018 | gate:sacred-inner (-708.23, -723.69) × 3757 | 0 | 0.097 | -708.59, -724.03 |
| f058 | -1 | 27005 | tree (-761.11, -754.65) × 16 / gate:sacred-inner (-710.94, -725.41) × 7321 | 0 | 0.218 | -710.91, -725.15 |
| f062 | 1 | 10481 | gate:dipylon (-675.41, -786.46) × 506 / prop:herm-pedestal (-624.77, -734.81) × 57 / house (-606.08, -718.30) × 5848 | 0 | 4.197 | -604.62, -719.68 |
| f062 | -1 | 4529 | monument:propylaea-column (-160.25, -30.05) × 45 / monument:propylaea-wing (-163.52, -33.93) × 3886 | 0 | 2.420 | -165.79, -33.45 |
| f064 | 1 | 5451 | monument:royal_stoa (-385.64, -514.44) × 683 / monument:stoa_zeus-wing (-386.77, -502.30) × 13 / monument:stoa_zeus-column (-385.95, -501.40) × 80 / prop:herm-pedestal (-380.05, -493.11) × 167 / prop:civic-seat (-381.18, -488.84) × 45 / prop:market-stall (-381.57, -467.25) × 2347 | 0 | 5.872 | -382.22, -466.85 |
| f064 | -1 | 8496 | monument:tholos (-415.97, -365.02) × 297 / terrace-ledge (-401.71, -381.98) × 32 / prop:market-stall (-383.62, -444.81) × 3834 | 28 | 1.360 | -382.36, -451.35 |
| f065 | 1 | 2531 | terrace-ledge (-382.19, -561.99) × 375 | 0 | 0.395 | -381.82, -562.04 |
| f065 | -1 | 15365 | tree (-585.29, -957.63) × 69 / wall:themistoclean (-520.83, -843.62) × 498 / gate:eriai (-519.54, -844.11) × 7709 | 0 | 1.362 | -519.54, -844.11 |
| f073 | 1 | 9547 | house (-244.98, -499.06) × 1925 / terrace-ledge (-228.88, -547.43) × 942 | 0 | 6.683 | -210.91, -600.94 |
| f073 | -1 | 5945 | house (-184.57, -672.54) × 3619 | 60 | 7.414 | -210.28, -612.38 |
| f076 | 1 | 4008 | wall:themistoclean (396.72, -687.16) × 939 / tower:wall:themistoclean (404.25, -680.91) × 1845 | 0 | 7.126 | 404.25, -680.91 |
| f076 | -1 | 4480 | terrace-ledge (398.04, -644.65) × 815 | 0 | 4.764 | 402.75, -648.19 |
| f083 | 1 | 10083 | house (-160.46, -397.40) × 719 | 19 | 4.556 | arrived |
| f083 | -1 | 10229 | house (-144.29, -388.56) × 757 / terrace-ledge (-163.78, -398.58) × 9 | 0 | 4.556 | arrived |
| f086 | 1 | 6764 | prop:market-stall (-127.94, -327.71) × 1006 | 0 | 0.387 | -127.23, -328.17 |
| f086 | -1 | 5907 | prop:market-stall (-126.92, -329.76) × 95 | 0 | 0.724 | arrived |
| f087 | 1 | 6822 | terrace-ledge (-328.29, -215.73) × 743 | 0 | 1.333 | -328.34, -214.50 |
| f087 | -1 | 4812 | house (-265.00, -216.92) × 317 / terrace-ledge (-305.88, -215.62) × 1106 | 34 | 5.902 | -305.85, -216.31 |
| f094 | 1 | 9889 | clear | 0 | 0.017 | arrived |
| f094 | -1 | 9889 | clear | 0 | 0.012 | arrived |
| f095 | 1 | 7271 | terrace-ledge (182.95, -1160.73) × 46 | 0 | 2.307 | arrived |
| f095 | -1 | 7195 | terrace-ledge (187.59, -1164.96) × 54 | 0 | 2.330 | arrived |
| academy | 1 | 83145 | tree (-813.33, -1015.76) × 211 | 0 | 0.791 | arrived |
| academy | -1 | 83134 | tree (-814.09, -1017.17) × 200 | 0 | 0.791 | arrived |

## Retests for roads-survey

Clear each plan with its assigned critic. Supply a mapping to the default implementation, separate surviving edges from hypotheses and provide both directions from adjoining streets and obstructed starts. Show the public route to relevant thresholds for residents, customers and suppliers, or document why a role does not apply. Check private boundaries, planting, runoff and lighting on foot in separate architectural and inhabited Chrome runs. Preserve limits in [the register](../../data/archaeology/roads.json) and [survey](../../data/survey/roads.json).

| Build | Submitted revision prefix | Required local check |
|---|---|---|
| roads-f001/build | cf590a8310f48f88 | Explain 204 reverse retaining contact frames on the sacred walkway and test offsets at the interrupted shelves. |
| roads-f005/build | 256e2fd60a12df7a | Map the study to actual frontage. Approach the gate north of the Archaic temple footprint. Keep the gate passage, shrine boundaries and cemetery distinct. |
| roads-f010/build | 4c7461c4097ec998 | Map the study to actual frontage. Give the street about 3 m between edges and allow gravel renewals. Leave the central brick drain and the western house to their later phases. |
| roads-f013/build | 1b19d4dee71eb17c | Map the study to actual frontage. Allow 2.95 m at the crossing widening toward 3.5 m. Reserve the west shoulder for a separately dated conduit. |
| roads-f015/build | b08c4d35ff680ac9 | Map the study to actual frontage. Retain a 5.5 m Classical interval at Weiler and the poros footing as a junction constraint. Do not identify its function or import the narrower Roman street. |
| roads-f027/build | cf2acb053274aed0 | Map the study to actual frontage. Leave the cross-slope interval between house ends and the sanctuaries open, with slope runoff beside it. Stop before the later theatre route. |
| roads-f037/build | e891f590585947e5 | Map the study to actual frontage. Keep a southeast approach over 4.8 m across where recorded. Allow renewed compact surfaces and roadside plots. Exclude the fourth-century conduit. |
| roads-f038/build | abf7e7608892750d | Map the study to actual frontage. Use the limestone bed and northern drain. Follow existing wheel channels around 1.4 m apart, opening the road from local 3.5 m pinches to broad junctions only where justified. |
| roads-f041/build | 1bf6942910ddd20f | Reconcile the 53 m shift at the fork and test wear and domestic branches on the 3.8 m strip. |
| roads-f042/build | c2737077e262c4a2 | Reconcile variable margins and Great Drain levels at Z = −260 before testing doorstep access. |
| roads-f044/build | 29ef5ec1c0bae726 | Demonstrate the local 1 m pinch and dwelling access beside the illustrative 1.22 m climb. |
| roads-f045/build | c0ad1491cfd91ac5 | Map the study to actual frontage. Represent contraction of the original 4–5 m road by workshops. Keep only restricted passage below the assembly approach and omit the later twin ramp arrangement. |
| roads-f047/build | 775e36fb725b2766 | Map the study to actual frontage. Narrow to about 2.8 m near the crossing and retain the rise restricting carts. Keep workshop waste at the margin and distinguish the branch toward the saddle. |
| roads-f048/build | 78cdd32938f78177 | Check the two boundary stones separately and trace sanctuary runoff at the saddle. |
| roads-f049/build | cf2236e67f5154ce | Map the study to actual frontage. Trace the direct road to Marble Workers with an approximate 6 m opening at the junction. End verified cart travel west of the Great Drain. Leave the later 8.6 m bridge out. |
| roads-f058/build | 8fe0602bbb93528e | Map the study to actual frontage. Keep pedestrian and cart traffic on the south bank with a separate water aperture north of the road. Show local reused stone and allow the tomb-road fork. |
| roads-f062/build | 5f3611440ad94e72 | Map the study to actual frontage. Allow a broad gravel approach near ten metres, with variation across the Agora and local renewals. Avoid projecting the later 29 m widening or Roman paving back into 406. |
| roads-f064/build | 91b175be2e9fd00d | Map the study to actual frontage. Preserve approaches to civic buildings and space alongside the drainage run. Let the road diverge slightly from the drain near the boundary stone. |
| roads-f065/build | 506527a309591f11 | Map the study to actual frontage. Use about 3.5–4 m near the shop doors, opening toward the approximately five-metre early suburban reach. Keep later narrowing out. |
| roads-f073/build | 64da66f3116f0e3e | Map the study to actual frontage. Keep a broad commercial entrance about seven metres at the square, tapering locally toward five metres. Allow the northwest branch and exclude the later basilica closure. |
| roads-f076/build | 28641b43d72677c1 | Map the study to actual frontage. Preserve the successive worn surfaces and early movement. The 3.35–3.40 m envelope derives from younger edges and cannot define 406. |
| roads-f083/build | 749611247feb2c29 | Map the study to actual frontage. Retain five to six metres of compacted street beside the earlier southern shops. Keep the Ionic porticoes and speculative extension to Tripods out. |
| roads-f086/build | 30fba11ddb0cdc18 | Test the market stall at (−127.23, −328.17) with 1,006 outbound contact frames. Reconcile the 4.5 m study and 5.2 m walking widths beside the early conduit. |
| roads-f087/build | 45f7dd69f9c1089b | Map the study to actual frontage. Use the irregular domestic fronts to limit the road. Keep the two transverse alley mouths open, with no assumed uniform width or paving. |
| roads-f094/build | 9373c191bae83957 | Map the study to actual frontage. Keep a five-metre approach with local 3.3–3.4 m constraints, crossing the older northeast diagonal. Do not copy the later bridge span. |
| roads-f095/build | d42395db354fe8a2 | Map the study to actual frontage. Maintain a 4.5–4.8 m oblique crossing where supported. Stop the southwest extension outside the curtain pending a separate gate determination. |
| roads-academy/build | 183c59c112530edc | Map the study to actual frontage. Retain a public apron over forty metres wide near the gate, narrowing toward an eighteen-metre passage. Distinguish the worn cart route from gathering space. The expansion date and far bends remain inferential. |

See [hill sections](PLAN-READER-HILL-ROADS-20261218.md), [Pnyx path evidence](PLAN-READER-PNYX-SADDLE-20261218.md), [Great Drain levels](F042-SECTION-20261218.md) and [aqueduct sections](AREOPAGUS-KOTZIA-ACADEMY-PLAN-READER-20261218.md). All 52 tests passed under `node --test --test-concurrency=1 test/{peripatos*,survey-corridors,survey-fortifications,fortification-survey,southern-roads,*hill*,routed-walk}.test.mjs`.

## Local file SHA-256

- src/city/survey-fortifications.js `bae1b804da8d81a28e3f23e77345b534413765587074c7dca15983d42da179ab`
- src/city/hill-sites.js `a388c896ccbcb6af263be3d44c8fee41dd773ef5c02adfe630e94e84fb936116`
- src/city/district-streets.js `da086c589e9d08d994c1d28ee10e5344d36e504eb99eceae0b8e7a763268aaa3`
- src/city/peripatos-route.js `f9d2366bedc5fb7d1a7f216a3f413d1d4bd9c80a9bda9c90c1ac7cefa8a006cc`
- src/core/walker_controller.js `0acd3ae9ed21c9ab74f20df562a3c24cdec86857f7026403e6355bfacfaf27bf`
- src/core/collision_world.js `7e3b3fe55bdba89801fdd99ab4402c9c7025bbccf1fa5bc065c27945cf0b61e4`
- data/survey/roads.json `41f9ab1f94f3e4f0228a1db050ac2a2348c0bc5deffe8bedf2a7062ee1a95d99`

## Aqueduct Street narrowing

The full 60-leg run reproduced byte for byte. F086 is the only modeled route to miss a waypoint. Repeat the last 12 m with `node docs/coordination/evidence/roads-dec20.mjs --stall`. The [18 focused runs](evidence/roads-dec20-stall.jsonl) show contact-free arrival both ways at offsets −2, −1.5 and −1 m, using the outward segment normal (−dz, dx) normalized to unit length. All six approaches from −0.5 through +2 m in half-metre steps timed out against a market stall. A reverse start within an obstacle can be displaced before the first step, so arrival alone cannot certify either end. Check whether the intended approach should skirt the stall on the negative side and keep public access to the counter. Preserve the collision shape until mesh, wear, occupied turning room and historical width can be compared together.
