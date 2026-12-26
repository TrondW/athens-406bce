# F085 · the clear route around the Mint

20 December 2026 Pacific · Queue36 · mint36 for roads-survey · 2642c8cc6fb3 · [return](SOUTH-ROAD-BUILD.md) · [plan](SOUTH-ROAD-PLAN.md) · [revised survey](ROADPLAN31.md)

![16:12 architecture check at the corner](visuals/field36/v0-edge-out.jpg)

Retain the fitted road, the matched stone and collider, and the western gap to Piraeus Street. Treat six metres as nominal. Thompson 1968 pp. 44–46, 56–58 supports variable gravel and clay, and Ficuciello §2.59 reports 6–7 m near workshops. Neither fixes this corner. Shear fig. 2 is a restored plan near 400 BCE. Retain the 14 m fit uncertainty and the uncertainty about the Mint's presence in 406. No later gutter, house extension, aqueduct regrading or new drain crossing follows.

## Section at station 5.975 m

Measure from (−253, −263) toward (−236, −258.5), positive toward the Mint along the unit vector parallel to (4.5, −17). The base corner (−246.503798, −264.190847) controls this section. All numbers describe this model.

| Section limit | Offset m |
|---|---:|
| Nominal south gravel margin | −3.000 |
| Tested north line | +2.250 |
| Tangent for a 420 mm radius | +2.394 |
| Collision toe | +2.814 |
| Platform and wall projections, city-life | +2.816 / +2.818 |
| Nominal north gravel margin under stone | +3.000 |

The toe takes 186 mm from the north shoulder. That leaves 5.814 m to the nominal south margin and 4.974 m for centres keeping a full player radius inside both limits. The south margin is a texture boundary. Keep the north line at +2.25 m throughout the bend for 144 mm reserve. From +2.60 m allow at least two metres before and after the corner to ease inward and return, as tested independently by [mint-reader36](mint-reader36.md). Walking at +2.60 m already puts the outer 20 mm beyond the nominal ribbon. The resulting slide against real stone is appropriate.

[Section and controller results](evidence/mint36.json) include 7,421 paired vertical rays across +2.80 to +3.00 m in 5 mm increments, stations 5.675–7.475 m at 10 mm spacing. In 1,892 samples the terrace rises at least 615 mm rounded above the ribbon, at stations 5.945–6.915. At station 5.975 and offset +2.825 the top is 71.492 m, gravel 70.872 and terrain 70.800. The [wear probe](evidence/mint36-replay.log) reads 82/255 at the corner and 113/255 at deepest contact before shading. A 0.583 m mask texel cannot resolve a 186 mm overlap. The margin disappears beneath the raised course in the field view above. On [return](visuals/field36/v0-edge-back.jpg) a straight gravel edge and a strip of soil separate most of the base from the road. Keep the footing and current wear.

## Routes and field limits

The [city-life controller](evidence/south-road-build.mjs) with counter layout be98e73a completed all 18 legs in 46,648 ticks, grounded throughout. At +2.60 m there are 27/53 east/west contacts and 206 mm maximum slide. At +2.40 m there are 4/4 and 6.47 mm. The other 14 legs have no contacts. Six carts were enabled. The supplier walks from Areopagus Street toward the aqueduct road, the customer makes the western return and the resident changes lanes via the frontage. None proves a loaded delivery or entry through a private door.

Director's Chrome runs at 16:12 cover both directions at +2.25 and +2.60 and both domestic lanes. All 16 legs grounded. The [quiet run](evidence/field36/v0-report.json) shows 10/17 contact frames on the deliberate edge and none elsewhere. The [occupied run](evidence/field36/v1-report.json) shows 1/4 and none elsewhere. The latter includes the director's separate poros trial. Both share the street and counter hashes. [Occupied outward](visuals/field36/v1-mint-out.jpg) and [return](visuals/field36/v1-mint-back.jpg) retain space past the tree. The [west lane](visuals/field36/v0-west-out.jpg) and [east approach](visuals/field36/v1-east-back.jpg) show planting outside the lane, sunlight and shade on closed timber entrances with raised sills. The four close looks per mode supplement the side views. Preserve the [residential tread hold](section-reader21.md) and separate grade and runoff questions.

The independent reprojection reports up to 284 mm occupied edge deviation. Never infer the fixed-rate slide between uneven samples. The quiet first outward route peaked at 100.3 ms and occupied lanes reached 233.4 ms. Different viewports and dynamic scales preclude a matched performance test. Keep pacing open. This submission covers current road geometry and public movement only. No production edit or new before/after pair.

Run from root. The 60 tests passed.

```sh
node docs/coordination/evidence/south-road-build.mjs
node docs/coordination/evidence/mint36.mjs
node --test --test-concurrency=2 docs/coordination/evidence/roadplan31.test.mjs test/{agora-drain-approaches,agora-quarters,agora-footfall,south-stoa,southern-roads,cart-motion}.test.mjs
```
