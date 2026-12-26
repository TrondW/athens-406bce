# From the upper tread to the shared lane

18 December 2026 UTC · R-0039 · topography with east and hills · inferred housing and movement

Two homes can now reach a lane without walking over the neighbour’s steps. Start at the [Skambonidai home](../Reconstruction.html#lot-296--6945) opposite the [rear of the oven plot](../Reconstruction.html#lot-222--7064), or at the [Kollytos home](../Reconstruction.html#lot--303-5271) facing [two other entrances](../Reconstruction.html#lot--313-5452). All four plots are model hypotheses. The stairs, the uses, the shared access and the widths give no archaeological position or evidence of an ancient easement. The model keeps the surveyed controls and the exterior building outlines fixed.

## What changed

The [two pairs](../../src/city/athens_neighborhoods.js) retain their upper landings. On four flights the tread going contracted from 310 to 257 mm. The two northern stairs also lost one riser each. The fifth flight fits as built. The [approach generator](../../pipeline/facing-aprons.mjs) preserves two lane mouths, keeps the outer bends beside the Kollytos terrace and checks the new 1.08 m strips against ground, grade and obstacle reservations. The [northern fit](LANDING-799.md) leaves room beside the basket. The line of wear begins beyond the stair. Approaching that line requires a separate walk.

| Landing | Role in the model | Run | Risers | Nominal rise | Wear |
|---|---|---:|---:|---:|---|
| 720 | Oven rear | 0.556 m | 2 | 209 mm | Existing northern lane |
| 799 | Household front | 0.813 m | 3 | 209 mm | New approach to 720 |
| 9625 | Household front | 1.585 m | 6 | 173 mm | New approach to 9714 |
| 9714 | Opposite front | 1.585 m | 6 | 145 mm | Existing southern lane |
| 9715 | Second front on 9714 plot | 0.980 m | 3 | Unchanged | New approach via 9625 |

The [lane register](LANES-5D398484.md) and [route comparison](PATH-FACING-JOINS.md) distinguish three new paths from two additional properties. All 5,292 earlier paths match by landing, centre, width, vertices and length. The 71 direct connections also match. The route file is now `3a431cc073724707`, the solver report `d1cfa4dc79aeadd5` and the first atlas after the stair change `5d398484b46689d2`. At that stage only the two recovered homes gained service assignments. The new totals are 4,482 connected, 332 isolated and 77 blocked, with 154 outside the audit.

## Motion replay

Run `node tools/service-walk.mjs --aprons --carts` from the checkout. The [controller trial](../../tools/service-aprons.mjs) starts 12 cm onto the upper landing. It follows the foot and the actual wear vertices to the first bend beyond the common mouth and returns to its starting point. Test the centre and both 12 cm offsets at 30 and 60 Hz, using the ordinary 1.32 m/s stroll input. Six moving carts and 8,931 tree trunks were loaded, with people off.

All [30 round trips](evidence/apron-walks.json) returned within 8 cm without a spawn correction, reported contact or unsupported frame. They covered 386.27 m in 13,345 frames. The maximum frame change in foot height was 0.104 m. This measures the controller’s movement across the modeled surface, a different quantity from the rise of a stone step.

Paths-recheck found that a person maintaining 3.45 m/s can cut across the adjoining flight while turning and can brush a house on return. Slow before turning, within 0.75 m of the first wear point. These trials concern individual exterior passage. They cannot demonstrate room for two people carrying goods, use of a closed court, or an inhabited field review.

## Beyond the lane

In the first 24 longer errands both Kollytos plots completed all six sampled return journeys. The two northern plots could reach the textile workplace. The other ten trials met the high flank of the eastern Eridanos road ramp near (69.5, −556). This is a distinct error in joining the lane to a raised road. A centreline drawn across a ramp on a plan can be nearly a metre above the ground at its side. Check the [service distances](../HOUSEHOLD_ROUTES.md) separately from the short stair walks.

## Joining the eastern ramp

![Plan of the inferred Eridanos crossing and measured journey results](visuals/services-east-bank-20261218.png)

Hills isolated the [oblique ramp](../../src/city/agrai.js) at the eastern crossing of the northern ring street. At the old join the surface was at 76.806 m and the ground at 75.899 m in the model. For [household travel](../../tools/household-routes.mjs), the [new approach](../../tools/bridge-approaches.mjs) turns at (75, −562), passes (63.569315, −558.595499) and joins the existing street axis at (55.144231, −556.971154). The first leg stays over 1 m outside the oblique ramp edge and the next leg at least 0.95 m below its toe in plan. A westbound walker continues along the street. An eastbound walker now climbs the ramp from its low end. The underlying wear overlay still ends at the original raster point. Do not use its final segment as a step-free itinerary. No bridge, watercourse, wall or historical street moved.

Run `node tools/service-walk.mjs --facing --roadside --stroll-turns --carts` against the [installed atlas](../Reconstruction.html), revision `bce3226c7fd081fc`. The same four starts each visit water, a shrine, a grain seller, a bread seller, a produce seller and a work location, then return. This trial uses the game's acceleration, its 42 cm collision radius and an ordinary slow input over the final metre of each leg. The supplied steering helper takes the roadside on specific cart streets. Each errand begins at a wear point. These journeys and the upper stair walks test adjacent pieces separately.

| Record | Completed returns | Stops | Frames without footing | Frames evaluated |
|---|---:|---:|---:|---:|
| [Original graph](evidence/east-bank-before.json) | 14 / 24 | 10 | 0 | 653,099 |
| [Revised graph](evidence/east-bank-returns.json) | 24 / 24 | 0 | 0 | 422,637 |

The revised controller traveled 20,786.86 m with zero reported contacts. The earlier trials include time spent trying to advance against the ledge. Their total distance is unsuitable for comparison. The northern home’s estimated one-way trip to bread rose from 304 to 329 m. Its water walk fell from 335 to 331 m. The new approach changes which side of the crossing is convenient.

The [comparison](evidence/lanes-atlas-binding.json) checks 31,374 reachable assignments. A total of 1,410 destination or distance entries changed across 240 plots. Of these, 1,409 now use the new bend. The [bread seller](../Reconstruction.html#lot-917--5350) has a different closest modeled workplace, 138 m away instead of 126 m. A further 307 point lists lose only a redundant collinear point. In total 1,717 individual lists changed across 434 plots. The [verifier](evidence/lanes-atlas-binding.mjs) binds these differences to the two exports. No home lost access. The 409 unserved plots remain outside these service statistics.

The 24 controller trials do not test all providers, laden travel, drawing water, cooking, waste removal or privacy. A journey to a modeled service endpoint says nothing about its public availability. Keep the [earlier service findings](TRIPODS-ERRANDS-REVIEW.md) and the architecture and inhabited review requirements open.
