# Walking under the projecting merchant floor

18 December 2026 UTC · R-0039 · topography and east · [Original 13 trials](evidence/grain-doors.json) · [Matched trials and seven additional approaches](evidence/grain-doors-split.json) · [Controller replay](../../tools/grain-doors.mjs)

The [grain detour review](SERVICE-ALTERNATIVES-REVIEW.md) found two alternative sellers without walking checks and three homes where changing seller changed the entrance used. Extending each walk beyond the street exposed a problem. The collision box projected an upper wall all the way to the ground. At the [original seller](../Reconstruction.html#lot-2610-3982) and the [Peripatos alternative](../Reconstruction.html#lot--88-1942), a person could reach the street and still be stopped before the first step.

![Section and comparison of six approach targets at four modeled grain plots](visuals/merchant-steps-20261218.png)

## Which wall should a walker meet?

The [merchant template](../../src/city/athens_neighborhoods.js) has its street wall at local Z 5.10 m. At the door centres rays through the wooden fastenings reach Z 5.215. Higher up the projecting storey reaches Z 6.15. That outer limit previously applied at all heights. Now the lower collision face extends to Z 5.32 to cover the closed leaf and allow for projecting trim. The full envelope begins at local Y 2.60 to guard the underside of the awning braces. The parts overlap vertically by 40 cm. The low threshold projects onto the step. Scale and orientation vary by placement.

In [both-door tests](../../test/merchant-frontage.test.mjs) across 683 merchant buildings, a 42 cm radius walker could stand 80 cm out from the lower wall at either door. A point 18 cm out stayed blocked, as did the upper storey and rear wall. This is a direct comparison of the two collision shapes for each building in isolation. It gives no archaeological evidence for the height, form or ownership of any of those buildings. It does not test the simultaneous use of the frontage by a queue or a loaded cart.

## Five origins and all four sellers

The original and alternative trips run continuously, from the selected home approach to the vendor target and back. Each home in the first three rows has two distinct front landings. The final two are the nearest affected homes to each Koile alternative by the new service distance. The 8190 approach is at the rear and has no fitted flight. No through route inside a household is assumed.

| Origin | Original landing | Alternative landing | Original and alternative grain walks in metres | Alternate seller |
|---|---:|---:|---:|---|
| [Northern home](../Reconstruction.html#lot-350-3146) | 8293 | 8292 | 251 → 289 | Peripatos |
| [Southwestern home](../Reconstruction.html#lot--3635-5870) | 9853 | 9852 | 1,098 → 1,141 | Western Koile |
| [Home near the original seller](../Reconstruction.html#lot-2505-3786) | 8983 | 8984 | 13 → 532 | Peripatos |
| [Rear approach](../Reconstruction.html#lot--2152-3035) | 8190 | 8190 | 520 → 545 | [Eastern Koile](../Reconstruction.html#lot--5582-475) |
| [Western approach](../Reconstruction.html#lot--3268-5283) | 9602 | 9602 | 1,073 → 1,084 | [Western Koile](../Reconstruction.html#lot--7215-2614) |

The distances above are one-way graph lengths between points of wear. The replay also includes the fitted approaches. The first 13 targets are identical across the two runs. Clean returns increased from three to six. The eastern Koile upper approach now works, and both Peripatos board trips shed their single wall contact. At Peripatos and eastern Koile the turn is 87 cm in front of the board centre. The straight segments from the wear point to those targets measure 4.424 and 1.738 m. The original seller and western Koile have no separate display.

**Seven attempts deliberately remain blocked.** On the short flights at 9070 and 7428 the upper trial places the centre about 18 cm from the wall. The 42 cm radius overlaps the closed door. Each walker now reaches the foot before stopping. Seven separate attempts turned at the foot and returned cleanly. Counting these alongside the six clean matched trials gives **13 clean returns out of 20**, covering 15,903.66 m across 325,209 updates for those 13. All five origins have an exterior round trip to both sellers. A clear return requires no starting correction, lost footing or reported contact, and a finish within 8 cm. Route following slows over the final metre of each segment at 60 Hz. Six carts, braking and 8,931 trunks were present, with people off. No transfer of goods, queue, storage, household passage or inhabited Chrome review follows.

## Version and checks

The earlier code used 9bd38a42. The revised builder is 700d3fad. East compared all 5,045 planning boxes (digest prefix 545d8f5f), 10,416 landings and 9,165 stair reservations and passed 93 tests. The full runtime boxes now include the additional parts. Minimum planned clearance remains 0.38024558 m and maximum grade 0.39580722. The household graph, all seven [withdrawal results](evidence/service-alternatives.json), [700 individual grain starts](evidence/grain-alternatives.json), atlas f5279fab and three lighting inputs were unchanged. The [corrected craft count](SERVICE-ALTERNATIVES.md#other-routines) sums all three textile destinations, 46 + 6 + 4 = 56 of 62. The other six include four leather and two smith choices. Retain the [earlier service limits](CRANK-STATION-REVIEW.md).

Run from the checkout. The first 13 records use the original sequence. The foot option appends the seven additional turns. The archived first run predates the optional foot trials and therefore has a different replay script hash.

```sh
node tools/service-walk.mjs --grain-doors --carts --roadside --stroll-turns --foot
node --test test/merchant-frontage.test.mjs test/service-alternatives.test.mjs test/household-routes.test.mjs
node tools/atlas-evidence.mjs merchants /tmp/merchant-section.png
npm run bake:gi -- --check-inputs
```
