# Where the eastern path enters the road

18 December 2026 UTC · R-0039 · topography · [Original marker acceptance](MARKER-PERIOD-PASS.md) · [Independent discrepancy](EAST-BANK-WEAR-REVIEW.md) · [Route and terrain](EAST-BANK-WEAR.md)

![Matched diagrams of the path and ramp in the solver and the two corrected displays](visuals/markers-lane-606-20261218.png)

Both maps previously stopped a faint inferred line on the raised side of the eastern Eridanos crossing. The [travel map](../../src/ui/athens_map_overlay.js), [atlas](../Reconstruction.html), service graph and ground wear now use the [same bend](../../src/city/east-bank-walk.js). Take the modeled path at (75, −562) through (63.569315, −558.595499) to the street at (55.144231, −556.971154). The original trace 606 remains in the solver records. Its last segment fails as an approach on foot. No street alignment, research position or historical interpretation changed. The ramp and pedestrian fit are conjectural.

The [offline generator](../../tools/reconstruction-atlas.mjs) stores a sparse drawing correction beside the original scene. It applies the correction before calculating view bounds. This matters when zooming in near the new end of the path. The normal travel map retains its 1.35 m filter. The separate circuit study keeps these inferred lanes off.

## Verification

Compare `bce3226c7fd081fc` with `f5279fab24c70382` using the [display receipt](evidence/lanes-display-binding.json). Every existing payload key matched exactly, including the scene, 543 research entries, sources, plate data and tasks. The only added key is `pathTurns`, with one entry. The scene digest is `0f3711e1d230d7e9`. The atlas now renders a different line for this one path while preserving the original scene for measurement. The [lane probe](../../tools/service-lanes.mjs) checks the display revision as well as the preceding network and survey hashes.

Run `node --test test/bridge-display.test.mjs test/atlas-records.test.mjs test/guide-target.test.mjs test/historical-register.test.mjs` and `npm run history:check`. All 20 combined tests and the export check passed. The [new test](../../test/bridge-display.test.mjs) compares the travel canvas commands for 1,676 paths to the fitted coordinates and runs the shipped atlas drawing loop clipped around the low join. The previous [eight Chrome guide walks](MARKER-LIVE.md) remain dated to the earlier guide review. This follow-up uses recorded draw commands and the standalone code. It adds no new Chrome walk. Keep vegetation reservations, speed, occupied motion and the actual position of the crossing separate from map selection.
