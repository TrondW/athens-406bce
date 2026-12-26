# Residential access under motion · 2026-12-18 UTC

Contributor `hills`, task `path-clearance`, owner `east`. [Original review](PATH-REVIEW.md) and [neighbourhood brief](CRITICS.md#neighbourhood). Pending independent review.

## What changed

The revised [generator](../../pipeline/residential-paths.mjs) preserves all 180 fitted side entries and the previous 4,452 served plots. A [local passage](../../pipeline/clearance-links.mjs) west of the Nymphs ridge reaches another 28 plots. Among 4,891 eligible plots the new totals are 3,825 with front access, 475 with rear access and 180 with side access. Of the remaining 411, 77 lack a usable front start. The 5,292 traces and 71 direct landings count approaches. A parcel can have multiple approaches.

The local passage follows the ground beside a stair around a retaining wall. It is pedestrian wear inferred from the built model. The [street evidence](../ROAD_EVIDENCE.md) does not establish this detail or a public right of way in 406 BCE. Its 25 cm grid endpoints are connected by explicit turns in continuous coordinates. Every segment must clear the existing footprint reservations, civic and water exclusions, wall boundary and grade checks before it can enter the search. The planning boxes leave about 0.81 m at the turn. The centreline is 0.384 m from the outer coping reservation and at least 0.424 m from the stair. The ground here lies about 1.95–2.18 m below the terrace deck. The [battered wall](../../src/city/terrace-masonry.js) recedes beneath the projecting stone cap. This passage supports a single pedestrian. It would be inappropriate to infer a cart route from the width of the painted wear.

The [final turn adjustment](../../pipeline/walking-clearance.mjs) tests 0.4202 m against house and fixed collision footprints while preserving 0.3802 m against all additional reservations. It keeps branches joined and rejects a shift that crosses another reservation or exceeds grade. A fallback permits up to 16 mm of normal controller slide along a solid wall. The generator prints each affected turn for explicit review. The [planting reserve](../../src/world/house-clearance.js) keeps proposed tree trunks off the resulting surface.

## Repeat the checks

Run `node --test test/residential-paths.test.mjs test/household-routes.test.mjs test/tree-coverage.test.mjs test/routed-walk.test.mjs`. Coordinate any regeneration with the current owner. Local terrain and model data are required. Trace numbers start at zero. The [walk test](../../test/routed-walk.test.mjs) uses the landing index and parcel centre to track the original four cases across regeneration.

| Prior trace | Current trace | Landing | Plot X, Z in m | Adjoining street |
| --- | --- | --- | --- | --- |
| 4147 | 4180 | 8381 | −315.260, 326.108 | Itonian road |
| 4610 | 4643 | 9231 | 307.051, 425.181 | South Kollytos |
| 3005 | 3038 | 6002 | −711.517, −45.052 | Koile road, rear entry |
| 1072 | 1072 | 2055 | 212.921, −536.823 | North ring |
| New passage | 2977 | 5851 | −876.749, −69.367 | Street of the Marble Workers |
| Southern bend | 4245 | 8502 | 181.834, 318.333 | South Kollytos |

The four regression sites include the previous forward and reverse trunk contacts near (−314.645, 469.938) and (−315.392, 471.025), (354.298, 430.659) and (355.065, 431.568), (−714.250, −17.117) and (−714.357, −16.947). The control on trace 1072 exposed a house corner at the larger player radius. Its first wear point moved from (203.500, −538.750) to (203.602, −539.168).

At the southern bend seven previously served plots rely on one turn. The gap between the house reservation and the square bounding corner of the adjacent terrace at (224.44, 342.17) is about 0.789 m. The line comes within 0.4061 m of the house and 0.3825 m of the coping reservation. It satisfies the 0.38 m planning check. The 0.42 m controller may slide against the house by 13.9 mm. The terrace reservation includes a projecting corner with a bevel and is a separate planning mask. This is a congested turn even when the controller passes.

## First revision · Test conditions and measured limits

The first local controller check used the actual 0.42 m player radius, the ground surface and installed static collision rules. At 60 Hz the simulated walker steered from turn to turn with the forward and stroll keys, aiming within 6 cm of each point. The segment from (−871.25, −165.00) to (−858.50, −172.75) took 1,170 frames each way with zero contacts. At the southern house the run from (222, 343.75) to (227.5, 341.75) took 278 frames each way. The controller registered a house slide on 25 forward and 23 reverse frames. Maximum separation from the target segment, including normal steering around vertices, was 26 mm forward and 37 mm reverse. Both runs reached their final points. The 13.9 mm figure above measures the push at the planned centreline, separately from steering.

On the first revision the access and service suites passed all 13 checks. The access module had SHA-256 prefix `9cdc8373519c6304`, the local report `a97573a3784c543d`, generator `03d2506e4de280dc` and clearance solver `02ac555212eb9e0d`. The tree screen on this revision tested 8,930 cylinders at 665,924 locations, including both endpoints of each segment and all direct starts. The 0.42 m capsule had zero trunk contacts.

## Dressed motion on the six controls

The second run built the actual house, terrace, road and street furniture groups, the trunk cylinders, the walkable floor sampler and the cart collision provider. The test mocks texture and tree model loading. The tree collision positions are synchronous. The player begins at the modeled landing, walks to the first point of wear, follows any shared branch to the street, crosses to the nearest road axis and travels one more metre along it. A second visitor repeats the walk in reverse. Sampling every 0.12 m or less checks both 0.38 m and 0.42 m radii at 1.72 m height. The contact sample advances traffic by 0.075 s. The moving player uses normal keyboard steering and collision response, with carts advanced at 60 Hz.

| Trace | Samples each way | Outward frames | Return frames | Frames against a solid, outward / return |
| --- | ---: | ---: | ---: | ---: |
| 4180 | 7,471 | 39,221 | 39,221 | 0 / 0 |
| 4643 | 2,397 | 12,694 | 12,694 | 0 / 0 |
| 3038 | 4,003 | 21,143 | 21,143 | 0 / 0 |
| 1072 | 422 | 2,171 | 2,171 | 0 / 0 |
| 2977 | 2,226 | 11,277 | 11,276 | 0 / 0 |
| 4245 | 1,194 | 6,090 | 6,090 | 25 / 21 |

All 185,191 frames remained grounded. All twelve walks reached every turn within 6 cm. Only the already recorded house slide occurred. Traffic timing is one reproducible sequence. The camera arm shortened to its minimum near several walls. The steepest local change in floor support was 0.411 m on trace 4180. The controller negotiated it both ways. These checks exercise the controller offline in architecture mode with carts added. A rendered camera review and a populated walk remain separate. The [western access drawing](visuals/western-passage.png) shows the modeled gap.

## Other blocked lines identified by the same run

A wider sample used ground heights on all traces before attaching the moving carts. The static load included the street furniture built by the crowd module. In addition to the eight samples at the southern slide, 45 combinations of tag and 5 m grid cell recorded a displacement across 31 traces. The grid count can include several samples of the same object. This diagnostic identifies places to walk. A displacement alone cannot establish a blocked street.

The two boundary stones near (−579.08, −665.17) and (−500.31, −168.19) deflected the player along the edge. A focused 60 Hz controller run with the actual road surfaces reached both ends in each direction. Four terminals at the [north retaining wall](../../src/city/peripatos-north.js) stopped the player in both directions. The four routes were 2419, 2564, 2620 and 2669 near (−39.92, −137.33), (−0.83, −131.17), (−57.24, −134.12) and (−94.06, −127.10). Up to 25 plots have traces using these endpoints. Private access from another landing remains possible for some. This diagnostic prompted separate corrections to the road furniture, market positions and path generation. The following revision repeats the checks.

## Second revision · Keep the northern wall intact

The northern Peripatos passes above the houses. Previously the routing grid treated the whole projected road edge as reachable from the lower ground. In the model the [northern wall](../../src/city/peripatos-north.js) carries a continuous road bench. The [access reservation](../../pipeline/clearance-links.mjs) follows its three downhill faces. It uses the same 2.41 m offset from the road centre, a conservative 0.47 m half-depth and 1 m extra length at the turns. These are planning bounds. They do not imply an ancient thickness or the excavation of a retaining wall in this precise location.

The four lanes now share the ground below the retaining wall. They reach the existing bend at (−146.75, −116.25). Neither masonry nor street geometry changed. The [comparison drawing](visuals/peripatos-approaches.png) follows each complete sequence of turns. The new network retains every previous routed landing ID and all direct points. It changes the vertices or width of 21 traces, and the lengths from 45 starts after shared sections are included. The shared count falls from 1,677 to 1,676. The plot and door counts above remain the same.

| Trace | Landing | Plot X, Z in m | Extra distance | Samples each way | Outward / return frames |
| --- | --- | --- | ---: | ---: | ---: |
| 2419 | 4743 | −4.701, −209.764 | 111.67 m | 2,505 | 13,192 / 13,192 |
| 2564 | 5041 | 19.030, −171.129 | 154.42 m | 1,906 | 10,069 / 10,070 |
| 2620 | 5148 | −52.830, −169.010 | 93.67 m | 1,145 | 6,076 / 6,075 |
| 2669 | 5243 | −88.539, −159.586 | 35.71 m | 610 | 3,222 / 3,222 |

The four focused controller walks reached the Peripatos and returned to their landings. Across 65,118 frames no contact, missed turn or loss of ground support occurred. The largest change between consecutive floor samples was 0.286 m near the western bend. The maximum displacement along any residential trace on the wider 0.42 m static check was 13.9 mm at the already recorded southern bend. No other street fixture displaced the sample after the concurrent stall and monument adjustments.

The route module has SHA-256 prefix `ee7d6d6075a2a6dc`, the report `937decd140cfde0f`, the generator `408da7bebe7bf48c`, the reservation helper `77640bcde3ec4b8f`. Use the [regression suite](../../test/routed-walk.test.mjs) with all ten controls and the [fittings test](../../test/choregic-sites.test.mjs). These measurements describe model access. The public use of private premises, ancient street rights, rendered camera continuity and movement among live pedestrians still need separate evidence.

## Installed revision check

A second run of the complete generator with output redirected to scratch storage reproduced the installed module and report byte for byte. The combined access, household and motion run passed 14 of 14 checks on that data. The separate fixture suite passed three checks. The ten paths were walked in both directions over 250,309 simulated frames, including the apron, any shared section, the transverse crossing onto the street and one metre along the street. Every turn was reached and every frame retained ground support. The remaining contact is the short southern wall slide on trace 4245 documented above.

The [updated tree reserve](../../src/world/house-clearance.js) and the revised fixture positions were active. A 0.42 m capsule at 666,524 samples across all traces and direct points cleared all 8,931 tree cylinders and all street fixtures. Eight samples at the southern house required at most 0.013883 m of lateral correction. The [motion test](../../test/routed-walk.test.mjs) now fails on any additional fixture contact or slide beyond the reviewed bound. SHA-256 prefixes for this run are `ce87b4d7d001a92c` for the motion test, `50915e8e0390f5cf` for flora, `82b5c052a1cc881e` for the reserve and `81f527697fac7b21` for the collision world. The results are submitted to the owner for independent review.
