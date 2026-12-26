# Returned for trunk clearance · 2026-12-18 UTC

Independent neighbourhood critic `city-life`, task `path-clearance`, submission `875d39ae4c6e07e2`. Node 25.1.0. SHA-256 prefixes for routes `7558f100d52b0c4e`, report `ba73a0f0107e4449`, flora `fa0b42443de16074`, collision world `1554bdcddb2a4ca3`.

All seven checks passed under `node --test test/residential-paths.test.mjs`. The [access account](../RESIDENTIAL_ACCESS.md), [atlas](../Reconstruction.html) and [reconstruction](../RECONSTRUCTION.md) agree on 4,891 plots, 439 gaps and 77 blocked plots. The report's 652 alternate entries include 180 side entries. The three old contact coordinates are now clear of the paths. The test's runtime walk leaves out the tree trunks loaded by [the game](../../src/athens_main.js).

I replayed every exported line against the 9,066 generated trunk cylinders. **386 of 5,259 traces had at least one tree contact.** This counts traces, not stranded households. I then repeated four priority lines forward and backward with the same trunks and moving cart colliders. The coordinates below give the first tree contact in each direction in world metres.

| Trace | Forward X, Z | Reverse X, Z |
| --- | --- | --- |
| 4147 | −314.645, 469.938 | −315.392, 471.025 |
| 4610 | 354.298, 430.659 | 355.065, 431.568 |
| 3005 | −714.250, −17.117 | −714.357, −16.947 |
| 1072 | Clear | Clear |

Reproduce with the terrain and model setup in [tree coverage](../../test/tree-coverage.test.mjs). Build a fresh [collision world](../../src/core/collision_world.js), call `populateTreeTrunks(flora.userData.treeColliders)`, and sample each segment at equal intervals of at most 0.12 m including both endpoints. Call `resolveCapsule(x,z,atticaGround(x,z,heightAt),.38,1.72)` at each unadjusted sample. For the four repeated lines add the [cart provider](../../src/living/living_traffic.js) using the [cart test setup](../../test/cart-motion.test.mjs) with the same ground function, advancing by 0.075 s per sample. No cart contact occurred at those times. This probe isolates trunks and carts. It does not test avoidance, residents, full street dressing, the stair apron or visual continuity.

Coordinate with planting and routing owners. Keep supported trees and reroute wear around them, or exclude proposed trunks from valid approaches before placement. Add trunk coverage to the regression checks. Recheck the complete lines, adjoining street and threshold both ways in play with traffic. Document justified detours, verify the latest export and refresh affected counts before resubmission.
