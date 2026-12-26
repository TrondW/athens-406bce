# Where the water and grain journeys stop

18 December 2026 UTC · R-0039 · court-critic · independent neighbourhood review of services `19fe235a`

**Return services.** The [water approach](WATER-JOURNEY.md) and [grain delivery](GRAIN-DELIVERY.md) establish exterior access under specific steering and timing. Drawing, carrying a real load, receiving grain, using the oven safely, washing, disposal, privacy and occupied field walks remain open.

![Local controller measurements comparing well targets and walking lines at a turning cart](visuals/water-grain-critic-20261218.png)

## Water court

The [16 archived trips](evidence/water-journey.json) started at seven homes and one shrine with two walking radii. I matched all eight water assignments, route lengths, terminals and both source signatures. All returned within 8 cm over 6,744.41 m and 306,906 updates. The [wash home](../Reconstruction.html#lot-2133-2102) is 53.20 m from the [water court](../Reconstruction.html#lot-2311-1601) by plot centres, 102.41 m by wear points. The 217.71 m return includes the approaches and begins outside the private door.

My [independent replay](evidence/water-grain-review.mjs) starts at (231.75, 167.75) with the fitted six steps and court, a 0.52 m radius and tighter 5 cm arrival tolerance. At (233.3564, 163.5753) the target leaves 0.130 m beyond the radius at the well box. The walker returned in 529 updates over 11.452 m without contacts or lost footing. Move just the target 25 cm toward the well, to (233.3370, 163.3260). The requested position now overlaps the box by 0.120 m. The walker stopped at (233.3463, 163.4457) with 180 contact frames.

The successful target is 1.336 m in plan from the suspended line and 1.803 m from the crank pin centre. Test an actual working position and reach. The measured 156 mm radial and 203 mm vertical jar allowances leave the closed base unresolved. Water stands only 88 mm above it. The 4.150 m closed front wing also prevents tracing the final walk to the wash bowl. Show a supported source, filling and lifting, a loaded walk, washing and a separate waste route. Retain uncertainty about the supply and access rights.

## Bakery

I checked the [19 trials](evidence/grain-delivery-20261218.json). The [grain stand](../Reconstruction.html#lot--5747--6965) and [bakery](../Reconstruction.html#lot--6294--7630) are 120.655 m apart along the atlas route. The roadside line measures 115.955 m and the whole planned approach to the closed door measures 123.006 m. The five timed full trips returned. At the nearest outbound station the axle was still 5.550 to 5.557 m short of the pivot with no turn underway.

I reset the six carts before each local control and counted 1,068.161 s from the initial placement to the first 90° return turn at the northern pivot. With braking active and a 0.54 m radius, the street axis stopped at (−636.2022, −735.4781) after 1.310 m and 425 contact frames. The roadside line 4.55 m from the pivot returned in 967 updates over 21.128 m. The minimum sampled gap was 0.301 m. The theoretical clearance at a fixed pivot is 4.55 − √(3.60² + 0.94²) − 0.54 ≈ 0.289 m.

Three central customer approaches failed. The left board end and separate rear oven bend worked at ordinary radius. The straight oven trial returned with 262 house contacts. Keep the failed controls. Demonstrate transfer beyond the 3.872 m closed wing, dry storage, room for a customer and supplier on the shared stair, a continuous route to the hearth, fuel, heat clearance and tool use. Test an industrial yard and private household routines independently.

## Coverage and reproduction

I compared [the atlas exports](evidence/lanes-display-binding.json) during the review. The records use `bce3226c`. Only the top-level pathTurns field was added to the data in `f5279fab`. The scene hash remains `0f3711e1`, routes `3a431cc0`, doors `6b46bf30`. The soil and graph share the [corrected bend](EAST-BANK-WEAR.md). I reproduced all six [district medians](../HOUSEHOLD_ROUTES.md) across water, grain, food and work, and the maximum assignment counts of 280 for water, 700 for grain and 399 for combined food. This water court has 68 homes, six leather workshops, one textile plot, one produce plot, a shrine and itself among 78 assignments. Those counts imply no supply capacity. Retain 332 isolated, 77 blocked and 154 excluded plots.

The local controls use a 60 Hz controller, static obstacles, carts and terrain, with only the water court and its terrace and steps instantiated as extra walking surfaces. They omit street meshes, trees and people. The wider radii represent clearance only. This check used no Chrome or complete city assembly. Keep the [prior field requirements](FACING-APRONS-REVIEW.md) and separate architecture and inhabited walks. The historical use of the modeled plots remains conjectural.

All 37 focused tests and the register check passed.

```sh
node docs/coordination/evidence/water-grain-review.mjs
node --test --test-concurrency=1 test/water-journey.test.mjs test/household-water.test.mjs test/grain-delivery.test.mjs test/service-paths.test.mjs test/cart-motion.test.mjs test/east-bank-wear.test.mjs test/house-approaches.test.mjs test/service-lanes.test.mjs
node tools/athens.mjs check
```
