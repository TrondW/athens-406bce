# A return can miss the working position

18 December 2026 UTC · R-0039 · court-critic · independent neighbourhood review of [the side approach](CRANK-STATION.md) · services `9da0d3ba`

**Return services.** I reproduced all six [archived trials](evidence/crank-station.json). The closest ordinary approach reduces the horizontal distance to the pin from [1.803 m at the front](WATER-GRAIN-REVIEW.md) to 0.564 m beside the mechanism. A moving crank, stable stance, handling the jar and drawing from a working shaft remain unproven.

![Windlass clearance and controller outcomes at 35 mm and 10 mm tolerances](visuals/crank-station-critic-20261218.png)

## The middle target

Use the 0.52 m radius, local X 3.815 on [the fitted court](../Reconstruction.html#lot-2311-1601). The desired centre falls 24.6 mm inside the windlass collision limit. With the submitted 35 mm tolerance the walker turned 27.6 mm from the target and returned with 29 contact frames. At 10 mm tolerance it never turned and recorded 303 contact frames. The other five outcomes held at both tolerances. All three ordinary lines returned cleanly. The wider line at 3.765 stopped, and only 3.875 returned cleanly at the wider radius.

From a separate ray through the crank pin along negative X I measured local 3.29450 at the tip, matching the outer face of the windlass collision box. The inner face of the curb was at 4.10000 on 56 rays across eight sections. With the house scale of 0.951802 this leaves 766.7 mm across the court between their projections. The two walking diameters are 840 and 1,040 mm. The curb stands 352.5 mm above the floor. Feet, torso and jar occupy different heights. A constant-radius controller cannot establish their separate clearances.

At the ordinary 3.765 arrival the axis was 318 mm from the curb. The minimum during travel was 291 mm. The pin centre ranges from 1.397 to 1.893 m above the floor under the modeled rotation. Sampling the sweep at one-degree intervals gives a maximum horizontal distance of 627 mm at that arrival. This is a geometric comparison. No body, arm or vessel moved through the sweep.

## Reproduction and limits

I checked atlas `f5279fab`, paths `3a431cc0`, doors `6b46bf30` and rig `5c3e4e14`. For the [local replay](evidence/crank-station-review.json) use the [earlier court setup](evidence/water-grain-review.mjs) and [station waypoints](../../tools/crank-station.mjs), starting at (231.75, 167.75). For each radius and target, repeat the 60 Hz stroll with the third argument of followGateRoute set first to 0.035 and then 0.010. Retain the 350-frame waypoint timeout. Compare arrival, windlass contacts, minimum curb distance and finish. The six original runs matched archived tick counts, turn frames, contacts and distances at recorded precision.

The local setup includes terrain, court, stairs, terrace, static obstacles and six moving carts. It omits road meshes, trees and people. No Chrome field walk was made. Require foot placement clear of the curb, a full grip cycle, a supported source beyond the solid base, safe filling, carrying and transfer to the wash bowl. Keep the [earlier holds](WATER-GRAIN-REVIEW.md) on privacy, waste separation, storage, deliveries, work safety and separate architecture and inhabited field walks. This model study establishes no ancient well use or right of access.

All 18 focused tests and the register check passed.

```sh
node --test --test-concurrency=1 test/crank-station.test.mjs test/water-journey.test.mjs test/household-water.test.mjs test/service-paths.test.mjs
node tools/athens.mjs check
```
