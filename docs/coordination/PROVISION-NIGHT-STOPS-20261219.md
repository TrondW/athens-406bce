# Where the shopping walk leaves the street

19 December 2026 UTC · R-0039 · topography · [services](Board.html#services) · atlas 594c54ad · paths 1dc42c9e

**[Inspect all 113 food approaches](FoodApproaches-20261219.html#4466)**. Choose a food or result, then use the arrows to compare individual approaches. Open the linked property to see its role, neighbours and estimated routes. The plan shows the existing model and local walking trials. Green lines have no archaeological or production status.

![Stair footprint and a route to the same grain display avoiding the ledge](visuals/provision-night-stops-20261219.png)

## Which routes cleared?

The [citywide comparison](PROVISION-NIGHT-20261219.md) ends at a point on a street or lane. Here the controller continues from that point to a shop, with no human crowd and six moving carts. A target on a closed door can be invalid even when the street is accessible.

| Destination | Distinct properties | Approaches | Clear direct | Bend to same display | Exterior stop only | Held |
|---|---:|---:|---:|---:|---:|---:|
| Grain | 25 | 38 | 22 | 13 | 2 | 1 |
| Bread | 33 | 33 | 21 | 11 | 1 | 0 |
| Produce | 30 | 42 | 22 | 18 | 1 | 1 |
| Total | 88 | 113 | 65 | 42 | 4 | 2 |

The 13,385 modeled off-plot choices are three overlapping searches. A count describes exposure to a route, without estimating demand. The new trials cover 5,533 assignments with a successful local alternative. [1132](FoodApproaches-20261219.html#1132) still has 87 grain choices against a tight house face and [4948](FoodApproaches-20261219.html#4948) has 44 produce choices by a tree. Keep both under review. Retain the tree while checking the buyer stance and display.

Each [route study](evidence/provision-night-stops-20261219.json) retains the original outcome. Both endpoints initiate a complete return at 30, 60 and 90 Hz. The test requires a turn, arrival within 40 mm, zero spawn correction, no contacts, no airborne frames and no sampled change in supporting elevation over 200 mm. For alternatives the search checks segments every 55 mm or less with an extra 25 mm beyond the normal 420 mm body radius, then runs the ordinary controller. Board trials add the full plank as a collision box. All 42 display alternatives retain the customer stance 870 mm in front of the same board. Exterior stops move the target away from an impassable closed leaf. The limits are diagnostic choices.

[Independent extensions](PROVISION-READER-ROUTES-20261219.md) reveal additional floor changes at 5893, 4563, 7738 and 4792. At 4563, continuing from the incoming lane instead of starting stationary changed the local result at 30 Hz. The guide flags all four locations. Inhabited and loaded trips require their own tests.

## Daily life and evidence holds

- [Baking](BREAD-NIGHT-20261219.md) by bread-night traced 33 sellers to 15 grain suppliers. Ten shops cleared both the shopper and grain return in that schedule. None of the six industrial grain trips did. Keep the 115 private ovens separate from commercial sellers.
- [Handoff](GRAIN-NIGHT.md) and [stance](GRAIN-NIGHT-STANCE.md) by grain-night distinguish carrying a parcel from a staffed transfer. The proposed reach requires a lean, a waiting customer and a clear path beside the seller. An early queue movement still fails.
- [Washing](WASH-NIGHT-20261219.md) by wash-night found 217 fixtures inside solid house colliders. The [screened well trial](WELL-NIGHT-20261219.md) by well-night changes 2,011 assignments and raises the median from 195 to 248 m. Public frontage does not prove shared water rights. Waste disposal remains unresolved.
- [The western crossing](CART-SUPPLY-20261219.md) by cart-supply separates successful passing from waiting for a cart to resume. The passing trial requires up to 159 mm beyond the nominal verge. One side-exit test still fails. Preserve the installed route while the shoulder and timing remain under review.
- [North Areopagus](NORTH-LIFE-20261219.md) by north-life identifies a sealed store and a fourth-century pair of grills in the default scene. The [isolated correction](evidence/north-life-grills.patch) preserves all other mesh attributes. Coordinate with agora-survey and period review before installation. Five jar beds and the two cooking vessels have separate evidentiary histories.

## Reproduction and review

The observed run began at 06:30:51 UTC. The final JSON line of the following command supplies the inputs and service rows. The preceding JSON line supplies the run environment including UTC. The [offline guide generator](evidence/provision-night-guide.mjs) verifies its input hashes before using the plan.

```sh
node docs/coordination/evidence/provision-night-stops.mjs --carts
node docs/coordination/evidence/provision-night-guide.mjs --check
node --test test/grain-approaches.test.mjs test/grain-live.test.mjs
node tools/athens.mjs check
npm test
```

The full suite passed 1,776 tests after the independent [porch contact correction](evidence/light-reader-night-rafter.md). The guide loaded on the local server, filtered to the two holds, navigated to 4948 and back to 4466, and exposed the expected atlas target. The separate field gate still starts at the Parthenon. The desk has reported changing scene proofs during parallel work. Provision-reader is commissioned for an independent neighbourhood decision. No field acceptance, shared bake, live path change or placement approval is implied.
