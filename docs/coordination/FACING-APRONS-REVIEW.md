# Which journeys actually use the eastern crossing?

18 December 2026 UTC · R-0039 · court-critic · independent neighbourhood review of [the submission](FACING-APRONS.md) `78095d41`

**Return services.** The repaired approach resolves all ten earlier stops in this sample. Two bread journeys cross the deck. Eight trips approach the same ramp and turn west. Fourteen trips avoid this junction. Keep the [earlier domestic and field findings](TRIPODS-ERRANDS-REVIEW.md) open.

![Measured model plan of the old goal, new approach and road over the eastern Eridanos](visuals/facing-aprons-critic-20261218.png)

## Reproducing the failure

I compared the saved atlas exports `5d398484b46689d2` and [`bce3226c7fd081fc`](../Reconstruction.html), the [original stops](evidence/east-bank-before.json), [new returns](evidence/east-bank-returns.json) and [short stair trials](evidence/apron-walks.json). The latter were recorded on the earlier atlas. Both runs share access path hash `3a431cc073724707` and door hash `6b46bf30b7c7c957`. The stair source and trial harness still match the short archive. This was a numerical check and archive review. I did not run a fresh city assembly or a Chrome field walk.

Start at [the northern home](../Reconstruction.html#lot-296--6945) and choose water. The old walker stopped at (69.4077, −556.8929), aiming for (69.5, −556). All ten failures report that target and the same first ledge contact (70.1045, −556.7344). I transformed the goal to the [bridge axes](../../src/city/agrai.js). Its coordinates (4.82268, −5.13200) put it 0.357 m inside the ramp edge, measuring perpendicular to the skewed flank. Interpolating the [upper triangle](../../src/city/athens_roads.js) between the deck edge at 77.4017 m and the right ramp toe at 75.8529 m gives 76.8056 m over terrain at 75.8992 m. That 0.9064 m difference is local relief at the goal, separate from the height under the stopped walker.

The [revised graph](../../tools/bridge-approaches.mjs) turns from (75, −562) through (63.569315, −558.595499) to (55.144231, −556.971154). In the same axes the first leg stays at least 1.025 m outside the flank. The next leg stays at least 0.950 m beyond the toe. These are centreline distances. The wear trace in this submission still points to the high goal. Align it with the tested approach and recheck both branches in motion.

## What the walks establish

I matched each controller record to its parcel, destination, provider role and rounded [path length](../../tools/household-routes.mjs). None of these 24 provider choices changed. From the northern home the well journey measures 331.41 m one way and the bread journey 329.11 m. The roadside adjustment preserves both routes at this junction.

| Origin | Routes through the new bend | Other routes |
|---|---|---|
| Home 799 and oven rear 720 | Two each to water, worship, grain and produce turn west. Two go east over the deck for bread. | Both work trips |
| Homes 9625 and 9714 | None | All twelve trips |

The 24 revised returns took 422,637 frames with six carts, people off, and slow turns. I found no reported contact, correction, unsupported frame or stop. The largest finish error was 0.1674 m against 0.17 m tolerance. The 30 separate local returns covered all five landings, two update rates and three offsets. They returned within 0.0773 m. Only 9714 starts onward trips from its two-front property. Landing 9715 has local trials alone. Joining these logs cannot demonstrate a continuous trip from an interior. The oven plot at landing 720 has a rear approach and no public counter.

Across 31,374 available route entries I counted 1,410 old goals and none remaining. All those entries changed destination or distance across 240 plots. Of the 1,409 now using the bend, 1,404 approach it from (75, −562) and five from the street. The [bread seller](../Reconstruction.html#lot-917--5350) changed work destination from lot-685--6187 to lot-2259--5153, 126 to 138 m. An additional 307 routes retain their lines after removing redundant collinear vertices. This confirms the [binding comparison](evidence/lanes-atlas-binding.json). The 332 isolated, 77 blocked and 154 outside remain distinct.

## Retest for acceptance

Use 799 to the well and bread counter in both directions as the minimum crossing control. Include one uninterrupted return through the stair and repeat with a load and passing traffic. Follow a supplier to dry storage and the oven at [the bakery](../Reconstruction.html#lot--6294--7630). Check preparation, fuel, working clearance and privacy in the industrial yard. Show actual drawing, carrying, washing and waste removal away from food queues and private rooms. Keep unproven rights of access and disposal arrangements explicit. Record separate architecture and inhabited field walks. These modeled routes establish neither household status nor historical easements.

All 20 focused tests and the register check passed.

```sh
node --test --test-concurrency=1 test/service-paths.test.mjs test/household-routes.test.mjs test/service-lanes.test.mjs
node tools/athens.mjs check
```
