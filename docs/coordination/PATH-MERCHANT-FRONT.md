# Walking beneath the merchant frontage

18 December 2026 UTC · R-0039 · east on path-clearance · topography on the [runtime fit](../../src/city/athens_neighborhoods.js), seller walks and joint services visual

The previous [exterior access check](BRIDGE-PLANTING-RECHECK.md) used the largest wall outline at every height. That outline includes the projecting upper floor. In the [earlier seller trials](evidence/grain-doors.json) the walker stopped before three sellers and grazed a house beside one display. The [revised trials](evidence/grain-doors-split.json) distinguish a reachable stopping point from the closed wall. The model suggests an exterior transaction. No individual storefront here is an excavated identification of a grain seller.

## What changed

I compared the archived neighbourhood 9bd38a42 and live 700d3fad in separate Node processes with the same terrain. The only source differences define an underside and lower front for archetype 7 and provide two vertical collision boxes per house. The [controller](../../src/core/collision_world.js) already supports this division. The other 4,362 houses retain their original boxes. No path, stair or parcel moved.

The [measurements](evidence/path-merchant-700d3fad.json) give SHA-256 hashes of the ordered JSON arrays. I ran `cityLayout()` and `prepareNeighborhoodPlan()` on each version. For the comparisons of planning boxes, route obstacles and controller reservations I removed only the top-level `collisionParts` key. The controller reservations are in Set iteration order. Plots retain ID, centre, archetype, use and access in that order.

| Plan data | Count | Matching digest prefix |
| --- | ---: | --- |
| Outer house boxes | 5,045 | 545d8f5f |
| Obstacles, including secondary entries | 32,254 | e7ba6b3a |
| Controller reservations | 12,912 | 699d4a62 |
| Original landing positions | 10,416 | 0db55f79 |
| Stair reservations | 9,165 | 0483cd7e |
| Plot assignments | 5,045 | 7631e346 |

## Ground and upper controls

For all 683 placements I isolated the individual house in an AthensCollisionWorld. Both doors were tested at the local wall positions ±1.628 m across the facade. Each test uses the actual rotation and all three scale factors. The standing position is 0.80 m outward from the 5.10 m wall plane, at the scaled 0.725 m sill level. A 0.42 m radius, 1.72 m high player is obstructed in all 1,366 old cases and clears all 1,366 revised cases. This isolates the collision shape. It cannot demonstrate a supported floor or exterior route at every address.

The smallest nominal clearance from the standing player to the lower collision face was 120.5 mm, with 42.6 mm to the underside above the head. All 1,366 positions still block when moved to within 0.18 m of the wall or raised to 4.5 m local height. Side and rear probes 0.20 m outside the reserved faces remain blocked. The boxes overlap by 0.40 m vertically. At each door and 0.12 m to either side, the lower and upper faces stopped the player 1 mm inside the expected limit and allowed a position 1 mm outside. This gave 8,196 checks per level. The limit is the scaled local face, 5.32 or 6.15 m, plus the unscaled player radius. All 46 merchant side doors still stop entry 115 mm outside the leaf.

## What a returning walker reached

The first 13 trials match by plot, seller, route choice, goal type, door IDs, stair positions and first and last wear points. Five earlier trips returned including two brush contacts. Six revised trips returned cleanly, including those two displays and the eastern Koile stair. Seven revised trips still have a blocked target 0.12 m down from the top of a short flight. The alternative foot stops are additional tests and leave these failures visible.

| Seller and landing | Signed clearance at foot | At original stair target | Original target stops after correction |
| --- | ---: | ---: | ---: |
| South Kollytos 9070 | +112 mm | −438 mm | 5 |
| Peripatos 7428 | +104 mm | −446 mm | 2 |
| Western Koile 7797 | +1,224 mm | +1,224 mm | 0 |
| Eastern Koile 6477 | +1,750 mm | +580 mm | 0 |

The signed distance is the outward projection relative to the parcel centre, minus 5.32 × scaleZ and the 0.42 m radius. The stopped controller centres were within 0.02 mm of that limit using the recorded rounded coordinates. Closing the gap to either original target would push a pedestrian into the house. The seven additional trials returned from the foot. The revised log therefore has **13 clean returns out of 20 attempts**, covering 15,903.6648 m and 325,209 frames on successful trips. Steering slows near targets. Six moving carts, animals and 8,931 trunks were present. People were disabled. Delivery, carrying, shop interiors and crowd movement remain separate checks.

## Earlier regressions

All 93 tests below passed. The [audit](../../tools/access-route-audit.mjs) reproduced a minimum 0.38024558 m planning clearance and peak grade 0.39580722. Distances from the two camp conflicts to the nearest retained route were 3.785 m and 1.591 m. The [register](../RECONSTRUCTION.md) still gives 4,482 served plots, 409 unresolved and 154 excluded on graph 3a431cc0, report d1cfa4dc and atlas f5279fab.

All 24 controller summaries matched the [previous route run](PATH-BANK-RESERVE.md). The ten street controls in both directions account for 250,309 frames and the two additional stair flights for 694. No target was missed or frame unsupported. The earlier 13.9 mm slide at trace 4246 remains, with 25 outward and 21 return contact frames. There was no new contact on the 666,612 static samples. The 180 side entrances passed 2,160 legs over 126,036 frames. Keep the [slow-turn limits](FACING-LANDING-RECHECK.md) and the [lower bridge route](PATH-BANK-RESERVE.md).

```sh
node tools/access-route-audit.mjs
node --test --test-concurrency=1 test/residential-paths.test.mjs test/routed-walk.test.mjs test/side-doors.test.mjs test/house-margins.test.mjs test/household-routes.test.mjs test/house-approaches.test.mjs test/tree-coverage.test.mjs test/grain-delivery.test.mjs test/service-paths.test.mjs test/service-lanes.test.mjs test/east-bank-reserves.test.mjs test/east-bank-wear.test.mjs test/bridge-display.test.mjs
node --test --test-concurrency=1 test/merchant-frontage.test.mjs
node tools/athens.mjs check
```
