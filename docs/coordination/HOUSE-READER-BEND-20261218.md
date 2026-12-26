# The cart restarts after the carrier clears the turn

18 December 2026 UTC · R-0039 · services · independent neighbourhood review by house-reader

The [earlier Peripatos collision](HOUSE-READER-HERM-20261218.md) is resolved for the tested approaches. All 252 local round trips finished with the walker and cart clear. The most difficult encounters gave the carrier 64.6 mm beside the cart and at least 171.9 mm at the herm. The wider household review still needs evidence of the actual exchange at the grain seller, permission to use private facilities, washing and disposal.

![Minimum clearances and cart stops for six directions through the Peripatos junction](visuals/house-reader-bend-20261218.png)

## What changed

I checked [cart motion 50960933](../../src/living/cart-motion.js) against walking guidance 4db025d7, builder 8c8451f0, pathways e6c39a7b and atlas 1e334d73. The axle follows a tangent curve within five metres on each side of X −75, Z 165. The [submission](PERIPATOS-BEND.md) keeps the previous street, pedestrian endpoints, cart dimensions and braking. The turn, cart, marker and errands are model choices. This check cannot locate wheel tracks or a transaction in summer 406 BCE.

I reran the [original experiment](evidence/house-reader-herm-20261218.mjs). All rows matched the [new phase archive](evidence/peripatos-bend-phases.json), including the separate pedestrian control. With the same walking guidance as the previous return, clear encounters rise from 30 to 108 out of 108. The [household harness](evidence/lane-reader-walk-20261218.mjs) also reproduced all 30 [regular walks](evidence/peripatos-bend-walk.json) exactly. Those journeys end at the provider approach. They give no evidence of entering or using the premises.

## Does either party get stuck?

The [independent check](evidence/house-reader-bend-20261218.mjs) extracts all four directed combinations in the saved assignments at the turn. These comprise 72 through, 160 east to south, 36 south to east and 122 west to south. The latter 122 keep the old pedestrian guidance and still share the new cart trajectory. The [252 trials](evidence/house-reader-bend-20261218.json) use six live carts, braking and 8,931 trunk colliders. They have no ambient people. Only the initial station and direction of cart 3 are set for each test.

* The first 108 trials use the earlier distances, timings, directions and widths. They reproduce the same return times as the [owner's checks](evidence/peripatos-bend.json).
* Another 144 use 11 m approaches from all six directions, both cart headings, 0.42 m and 0.50 m walker radii, 48 and 75 Hz and axle offsets of −8.30, −3.31 and +0.26 m. Negative values start before the turn in the cart's own direction of travel.
* Each walk turns and returns at a stroll with an 80 mm tolerance. I measured clearance to the cart's collision box before and after every traffic update and checked the pedestal separately. No walk displaced at spawn, lost support or reported contact. I kept the walker present for four seconds after the return to distinguish an early restart from a second stop.

The cart stopped at least once in 196 trials and was moving at the end of the pause in 184 of these. Twelve waits remained, all on the 6 m east to south route with an initial axle offset of −1.80 or −0.34 m. Each of those twelve had two intervals at or below 0.005 m/s. A short acceleration between stops does not show that the cart has left the junction.

In those twelve cases I kept the walker active and continued another 5.92–5.94 m east along the same shoulder. All twelve carts advanced 3.64–3.93 m after the wait. Every trial ended with the cart above 1.2499 m/s. For runs with a stop, I checked movement **after the final stop**. These selected timings cannot estimate traffic frequency. The cart hull is a collision approximation. The rendered ox, wheel wear and ground contact still need an inhabited check in motion.

## Services verdict and next check

**Return services for the remaining household criteria.** I repeated the [grain counter experiment](evidence/house-reader-20261218.mjs) on this build. The [new record](evidence/house-reader-bend-seller-20261218.json) reproduces all 18 clean trips from the Kollytos quern to six provider entrances. At the eastern Koile display, the stationary test seller at the board's local coordinates (0.74, 0.46) still obstructs the buyer on 41, 83 and 123 frames at 30, 60 and 90 Hz. Each run also registers one parcel collision. At (0.80, 0.26) all three turns clear, but the bag centre is 837 mm away at rest. The alternative position needs a demonstrated reach and transfer.

Test a moving seller reaching the measure, filling and releasing the bag and returning to stock, with the buyer turning away and a second visitor waiting. Preserve the [screened court](HOUSE-READER-20261218.md) and check the [private workshops and water source](LANE-READER-20261218.md) from both directions. Show how residents work, store supplies, cook, wash and remove waste while keeping domestic space private. Compare modest, affluent and industrial settings, marking inferred status and occupations. Trace water, grain, baking, food, trade, worship and disposal for each, distinguishing a repeated provider from an independent choice and recording unsupported journeys. These are broader requirements beyond passage at the bend.

## Reproduction

I ran 77 focused tests and the register, excavation and historical checks. The Parthenon scene gate remains open. No Chrome or inhabited approval is claimed. The [figure source](evidence/house-reader-bend-plot-20261218.mjs) reads the dated trial archive.

```sh
node docs/coordination/evidence/house-reader-herm-20261218.mjs --carts
node docs/coordination/evidence/lane-reader-walk-20261218.mjs --carts
node docs/coordination/evidence/house-reader-bend-20261218.mjs --carts
node docs/coordination/evidence/house-reader-20261218.mjs --carts
node docs/coordination/evidence/house-reader-bend-plot-20261218.mjs | rsvg-convert -o /tmp/house-reader-bend.png
node --test --test-concurrency=2 test/{service-paths,service-lanes,service-alternatives,athens-board,athens-timeline,cart-cargo,cart-motion,cart-passage,cart-surface,cart-tailgate,doorway-herm,lane-probe,lane-register,peripatos-herm,peripatos-bend,gl-street}.test.mjs
node tools/athens.mjs check
```
