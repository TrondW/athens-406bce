# Six approaches around the Kollytos court

18 December 2026 UTC · R-0039 · east on path-clearance · topography on the [house](../../src/city/athens_neighborhoods.js) and [rear wing](../../src/city/kollytos-court.js) · rear-court on the [prior measurements](REAR-COURT-8190.md)

**A resident can approach the rear opening without rerouting the neighbours.** From landing 8190 the existing exterior path goes west to the Southern Fork. The other five plots have their own connections. The inferred court stays outside the public network. A visitor to the nearby well cannot use the house as a shortcut. None of these plot uses, exact paths or doorways is established by excavation.

![Six routes between household landings and street stopping points around the Kollytos court](visuals/path-court-b020ab88.png)

## Comparing actual footsteps

I tested [the earlier build](evidence/path-court-before-700d3fad.json) 700d3fad before the wall changed and [the revised one](evidence/path-court-b020ab88.json) b020ab88 with court 95d2446b. The [comparison](evidence/path-court-exterior.mjs) takes every plot centre within 32 m of the home at (−215.176, 303.508). Each path starts at the actual landing, follows every connected segment to the road, reaches the nearest street axis, then runs one metre along it. These lengths include that last metre. Exterior trials start or finish at the landing, outside the doorway.

| Plot | Model use | Landing | Trace | Street | One way | Frames |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| [A](../Reconstruction.html#lot--2152-3035) | Home, rear | 8190 | 4100 | Southern Fork | 9.59 m | 2,621 |
| [B](../Reconstruction.html#lot--2043-2901) | Home | 8101 | 4066 | South Kollytos | 44.94 m | 12,264 |
| [C](../Reconstruction.html#lot--1972-3116) | Well court | 8278 | 4137 | South Kollytos | 5.35 m | 1,464 |
| [D](../Reconstruction.html#lot--1912-2999) | Home | 8191 | 4101 | South Kollytos | 31.61 m | 8,630 |
| [E](../Reconstruction.html#lot--2194-2793) | Home | 7994 | 4021 | Southern Fork | 15.82 m | 4,317 |
| [F](../Reconstruction.html#lot--2098-3325) | Home | 8469 | 4228 | South Kollytos | 5.16 m | 1,414 |

The public walking graph already stopped at the rear of A. Its landing is 0.592 m from the first wear point (−227, 303.75). The path reaches the road axis at (−235, 303.75). B and D share their last stretch. The diagram shows the six selected planning boxes and two streets only. The bands indicate nominal road widths. Lengths and stops use local metres with positive X east and positive Z south.

The normal controller walked each route separately in each direction at 30, 60 and 90 Hz. I held the 1.32 m/s stroll, turned at 60 mm tolerance and included the fitted house and street meshes, permanent obstacles, street fittings, 8,931 trunk cylinders and six moving carts. The 36 runs on each build took **30,710 frames**. Neither build produced a displaced start, collision, unsupported frame or missed target. Maximum final distance was 58.677 mm. The largest change at the feet in one frame was 60.309 mm. The ordered positions, rounded to six decimal places in metres, match at every frame by digest 315c1652.

The line checks also cover 120 mm either side of each segment at intervals of at most 10 mm. All 33,912 wheel-height and capsule samples match by digest 387f2cbe. These probes use the controller’s 420 mm radius and 1.72 m height. People and separate animal models were off. Carrying, permissions, fitted interior circulation, actual customer transactions and inhabited Chrome walks require their own evidence.

## Checking the opening and preserving the plot

The original single box covered the entire court. The revised runtime uses 20 parts at this address. I tested the four outer planes in isolation, once at sill level and once with feet at local height 3.30 m. Across **134,000 positions** spaced 1 mm apart only the rear plane at walking height admitted the player. There were 325 consecutive clear centre positions between −3,341 and −3,017 mm measured across the rear from the plot centre. This is the lateral freedom of an already full-sized player at the plane. It cannot be used as a timber opening width.

At the rear axis and 120 mm either side the new opening clears. A straight approach onward at local Z −5.50 meets a wall. The offset turn and the court doorway are clear at the same offsets on their own axes. The side and front walls and all four upper controls stay closed. These are point checks of the box model. No added service line or legal public access follows from the passage.

The [earlier planning comparisons](PATH-MERCHANT-FRONT.md) reproduce exactly. The script strips only runtime collision parts for the outer planning boxes. For the nonmerchant subset it strips these parts only at the one changed index, 392. Including the new parts changes that subset’s digest from 63a5dc86 to f0505c50 as expected. The other 5,044 full runtime records, including all 683 merchant divisions, match at a4189ec5. The [independent planning list](evidence/merchant-9bd38a42-layout.json) also matches in all eleven fields.

| Unchanged data | Count | SHA-256 prefix |
| --- | ---: | --- |
| House outlines | 5,045 | 545d8f5f |
| Route obstacles | 32,254 | e7ba6b3a |
| Controller reservations | 12,912 | 699d4a62 |
| Original landing positions | 10,416 | 0db55f79 |
| Stair reservations | 9,165 | 0483cd7e |
| Parcel assignments | 5,045 | 7631e346 |

## Retained street checks

The access audit is identical to the [earlier record](evidence/path-merchant-700d3fad.json), including minimum clearance 0.38024558 m and peak grade 0.39580722. The old camp conflicts remain 3.785 m and 1.591 m from the nearest routes. The [plot register](../RECONSTRUCTION.md) still gives 4,482 connections, 409 unresolved and 154 exclusions. Graph 3a431cc0, report d1cfa4dc and atlas f5279fab are unchanged. No streets, stairs, paths or survey points were regenerated.

All 24 earlier route and turning-step controller summaries reproduce. The ten full controls used 250,309 frames. Four short stair legs used 694. The 180 side doors cleared 2,160 legs over 126,036 frames. At trace 4246 the earlier house slide remains, with 25 outward and 21 return contact frames and a maximum 13.9 mm deflection in the static sample. Keep the [turn speed](FACING-LANDING-RECHECK.md), [lower bridge approach](BRIDGE-PLANTING-RECHECK.md) and [merchant stopping limits](MERCHANT-ENVELOPE-RECHECK.md).

The first command checks the planning hashes and reruns the six approaches against the archived baseline. Its JSON output includes the walks and face probes. The saved evidence also includes the separate access audit and the 26 retained test diagnostics. All seven residential tests, 86 neighbouring checks and five [court checks](../../test/kollytos-court.test.mjs) passed. The court tests include assertions on topography’s [loaded return record](evidence/kollytos-carry-20261218.json). Only the six exterior approaches were newly walked here.

```sh
node docs/coordination/evidence/path-court-exterior.mjs
node tools/access-route-audit.mjs
node --test test/residential-paths.test.mjs
node --test --test-concurrency=1 test/kollytos-court.test.mjs
node --test --test-concurrency=1 test/routed-walk.test.mjs test/side-doors.test.mjs test/house-margins.test.mjs test/household-routes.test.mjs test/house-approaches.test.mjs test/tree-coverage.test.mjs test/grain-delivery.test.mjs test/merchant-frontage.test.mjs test/service-paths.test.mjs test/service-lanes.test.mjs test/east-bank-reserves.test.mjs test/east-bank-wear.test.mjs test/bridge-display.test.mjs
node tools/athens.mjs check
```
