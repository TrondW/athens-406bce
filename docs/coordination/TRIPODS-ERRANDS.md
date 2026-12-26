# Walking the market edge

18 December 2026 UTC · [Household atlas](../Reconstruction.html#lot-2800-432) · [Earlier frontage review](SERVICE-FRONTS-REVIEW.md) · [Side stairs](PATH-SECONDARY-RECHECK.md) · [Street evidence](../ROAD_EVIDENCE.md)

![Two model routes to water converge on a shared landing](visuals/tripods-market-paths-20261218.png)

## The missing connection

The [street axis](../../src/city/athens_master_plan.js) is a useful reference for the district. Directly following it would cut through shop stock, a handcart and the corners of reconstructed houses. On the eastern approach a pack donkey stands across the previous target at (228, 53.25). The first trial through that point stopped all 24 errands from the four northern homes with the animal present. The lower ring also lacked its link to the final stones of the [slope walk](../../src/city/peripatos-route.js).

The [service graph](../../tools/household-routes.mjs) now reserves the loading bay and leads walkers between the stock and the donkey. It uses the existing [landing](../../src/city/tripods-landing.js) at (218, 62) and the last segment towards (207, 67.077) where the lower road intersects it. No street, gate, excavation boundary, house, animal or stall moved. The local controls are conjectured walking lines through the model. They do not locate an ancient market or establish the form of the Street of the Tripods in 406 BCE.

Open the [northern approach](../Reconstruction.html#lot-2800-432) or [southern shrine](../Reconstruction.html#lot-2436-634) and trace water. The seller and water court stay distinguishable from the nearest baker. Four homes formerly reached none of the services. A shrine and two other homes had only a worship link. All seven now reach the full set. Seventy-eight plots changed at least one destination or distance, including 75 changes to worship. No route was assigned to the 411 isolated or blocked plots or to the 154 outside the audit. The [current table](../HOUSEHOLD_ROUTES.md) includes all 4,480 plots with a street connection.

## Controller results

The [recorded trials](evidence/service-walks-apron.json) use atlas `d6670938bcba1bbb`, local paths `ee7d6d6075a2a6dc`, side entries `6b46bf30b7c7c957`, 8,931 tree trunks and 60 Hz controller updates. The target radius is 0.17 m with a 0.42 m player. Each run follows the prescribed points and returns to the starting landing. The cart simulation receives the player position and active state after each movement update as in the application. The earlier tests supplied time alone, so their carts did not brake for the player.

| Starting group | Trips with six carts | Same landing | Distance walked | Updates | Maximum final offset |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Seven original plots](SERVICE-FRONTS.md) | 38 | 4 | 20,915.24 m | 428,220 | 0.1699 m |
| Seven plots near the market | 41 | 1 | 26,229.72 m | 511,384 | 0.1688 m |
| [Former grain customers](evidence/grain-customers.json) | 22 | 0 | 3,493.76 m | 61,720 | 0.1680 m |

All 101 returns finished with no reported contacts, obstruction or lost footing. The grain walk from [the leather workshop](../Reconstruction.html#lot-4708--2268) occurs twice. This gives 100 distinct origin and service pairs. The two groups of seven also returned without carts and animals, matching the recorded motion on every trip. People were disabled throughout.

Walking style mattered. At full speed one trial of the original group stopped at a turning cart near (−636.47, −736.70). The potter and baker brushed walls and an oven. On the improved [pedestrian line](../../tools/pedestrian-line.mjs) the walker uses the opposite side from the cart tracks on the Peripatos and first straight of the Panathenaic Way. The Kerameikos oven turn uses 0.25 m of the southern shoulder, within the available lane. The harness holds the game's ordinary Alt key within a metre of turns. The initial axis, grain test and earlier contact records remain available. This establishes a viable way through, without guaranteeing the same result at every speed, on every cart phase or with an occupied street.

At the side workshop the [independent probe](evidence/service-fronts-review.mjs) previously recorded 16 airborne updates on the terrace joint. With the first tread bedded under the coping, its 5.389 m round trip to 0.75 m outside the closed leaf ended within 0.1294 m of the start over 111 updates, without contact or loss of support. East and paths-recheck tested the wider set separately. Regional lighting inputs reproduced unchanged. Small secondary stairs are outside the simplified city lighting geometry.

## Reproduce and challenge

Use `node tools/service-walk.mjs --roadside --stroll-turns` with and without `--carts`. Repeat the pair with `--tripods`. Run `node tools/service-walk.mjs --carts --grain-customers` for the grain cohort. Compare the archived sums and contact counts. The earlier control used player braking before the wider cart and oven lines were added. A new game build or route export requires a fresh comparison.

The [tests](../../test/service-paths.test.mjs) check actual landings, destinations, gaps, the market obstacles and the two-way orientation of the walking line. Run `node docs/coordination/evidence/service-fronts-review.mjs` for independent geometry and apron checks. Its archive comparison refers to the earlier atlas hash. Compare the current graph separately.

Next test deliveries, fire clearance, water carrying, privacy, disposal and the full city beyond these samples. A model trip cannot identify the inhabitants, justify a sanitation outlet or prove supply capacity. The simulation covers neither rendered motion in Chrome nor pedestrians in an inhabited city.
