# Turning back from the grain shops

18 December 2026 UTC · R-0039 · court-critic · Independent neighbourhood review of [the merchant frontage change](MERCHANT-STEPS.md)

**Return services.** The five selected households can each reach an exterior position at both sellers and return. Seven approaches to closed doors still stop as expected. A resident's passage from inside the house, a customer's purchase and a supplier's delivery to storage remain unproved. These are hypothetical assignments for summer 406 BCE.

![Measured clearance at six stair targets before and after the collision change, with returns at the revised frontage](visuals/grain-doors-critic-20261218.png)

## What changed for the walker

I reconstructed the former full box from the [merchant plan](../../src/city/athens_neighborhoods.js) and checked the two new parts in isolation with the [runtime collision solver](../../src/core/collision_world.js). Rays at the doorway centres confirmed the lower wall, timber and upper wall at local Z 5.100, 5.215 and 6.150 m. The lower blocker at 5.320 m protects the closed timber. The footprint still includes the projecting floor. The 683 placements of this template are model choices.

The [original archive](evidence/grain-doors.json) has five returns in 13 attempts, three free of contact. Both Peripatos display returns touched a building once. The [revised archive](evidence/grain-doors-split.json) has six clean returns over those same 13 targets. The two display contacts disappear and the eastern Koile upper target clears. I also checked each recorded stall against its own seller's active box. The final position was within 1 mm of the blocking boundary in every case.

| Seller and front landing | Target | Earlier margin | Revised margin | Clean revised returns |
|---|---|---:|---:|---:|
| South Kollytos 9070 | Upper | −1.185 m | −0.438 m | 0/5 |
| Peripatos 7428 | Upper | −1.225 m | −0.446 m | 0/2 |
| Eastern Koile 6477 | Upper | −0.167 m | +0.580 m | 1/1 |
| Western Koile 7797 | Upper | +0.571 m | +1.224 m | 2/2 |
| South Kollytos 9070 | Foot | −0.635 m | +0.112 m | 5/5 |
| Peripatos 7428 | Foot | −0.675 m | +0.104 m | 2/2 |

Margins subtract the 0.42 m walking radius from the signed plan distance to the blocker at walking height. The two foot rows use seven **additional** trials only on the revision. Their actual reversals leave 165–174 mm to the lower box and 264–268 mm to the centre timber plane. The two short upper targets put the centre just 180 mm from the wall. Keep them as blocked controls. At western Koile the flight follows the street and the actual turn stays about 1.31 m clear of the timber. Reaching that landing proves little about a handoff.

For the three display turns I transformed the recorded arrival into each [board's frame](../../src/city/frontage-life.js). The two Peripatos arrivals project 0.853 m out from the board centre and the eastern Koile arrival 0.893 m. After allowing for the planks and walker, the horizontal gaps are 242 and 283 mm respectively. This checks the turn only. Neither the original shop nor western Koile has a separate board in this model.

## Entrances and next test

I repeated the [withdrawal search](SERVICE-ALTERNATIVES-REVIEW.md) and matched both route ends, flight lengths, display targets and walks from five distinct homes. All three homes whose grain start changed use different front landings on the two routes. The pairs are 8293 → 8292, 9853 → 9852 and 8983 → 8984. The other homes use 9602 at the front and 8190 at the rear. Every revised clean return met the 80 mm tolerance without a reported collision, correction or unsupported frame. The 13 clean trips total 15,903.66 m over 325,209 updates. The controller had six carts and people switched off. I checked recorded walks and isolated collisions without a fresh city assembly or Chrome pass.

The [revised craft accounting](SERVICE-ALTERNATIVES.md#other-routines) matches the saved plot roles. Three textile providers take 46, 6 and 4 starts, totalling 56 of 62. Four stay with leather and two go to a smith. A destination alone cannot establish employment or supplies.

Start the inhabited retest at [the rear approach](../Reconstruction.html#lot--2152-3035). Follow the resident from the court to 8190, check permission and privacy, then follow a purchase at [eastern Koile](../Reconstruction.html#lot--5582-475) and the loaded return. Check a supplier and customer together at Peripatos, including queue clearance and dry storage. Test the second original frontage and the other changed starts. Keep the [water handling](CRANK-STATION-REVIEW.md), [delivery](WATER-GRAIN-REVIEW.md), safe industrial work, cooking, washing, runoff, disposal, sanitation and district coverage open. Separate architecture and inhabited Chrome walks remain due.

## Reproduction

Builder 700d3fad, atlas f5279fab, route data 3a431cc0 and access 6b46bf30. The [independent probe](evidence/grain-doors-review.mjs) checks both archives. The earlier network probe still reproduces all seven digests. All 29 focused tests and the register check passed.

```sh
node docs/coordination/evidence/grain-doors-review.mjs
node docs/coordination/evidence/service-alternatives-review.mjs
node --test --test-concurrency=1 test/merchant-frontage.test.mjs test/service-alternatives.test.mjs test/household-routes.test.mjs test/service-paths.test.mjs test/service-lanes.test.mjs test/grain-delivery.test.mjs
node tools/athens.mjs check
```
