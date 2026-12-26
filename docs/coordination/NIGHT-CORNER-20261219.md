# Two approaches to the house corner on strip 4927

19 December 2026 UTC · director supporting hills on [lanes](Board.html#lanes) · independent retest requested from desk-recheck

![Clean local round trips](visuals/night-corner-20261219.png)

The [original probe](LANE-READER-INSTALLED-20261218.md) measured only 0.47229 m between the chosen line and a house corner. The saved network routes 316 errands from 51 plots through that bend. The [optional steering function](evidence/night-corner-steering.mjs) targets a point farther north only when the two neighbouring vertices also match, in either order. No route endpoints, terrain, obstacles, texture or archaeological evidence change. This is a walking experiment on a generated lane.

## Reproduction

Run these from the checkout root. Both exercises load the controller, terrain, homes, tree collisions, street props and six moving carts with pedestrians disabled.

```sh
node docs/coordination/evidence/night-corner-20261219.mjs --carts
node docs/coordination/evidence/night-corner-branches.mjs --carts
node --test test/residential-paths.test.mjs test/service-paths.test.mjs test/athens-*.test.mjs
```

The [six-point trial](evidence/night-corner-20261219.mjs) passed 18 of 36 original runs and all 36 after shifting vertex 47 by 25 cm. The [branch test](evidence/night-corner-branches.mjs) then grouped all 35,315 atlas slots by approach. It changed one steering point in each affected path and left 34,999 slots untouched, including empty paths. Of the 316 affected errands, 309 approach on a straight line and seven turn from the north. The latter exposed seven failures even with the first adjustment. [Results and input hashes](evidence/night-corner-results-20261219.json) include the failed controls. The 79 related tests passed.

The two five-point approaches passed 24/72 at the original position, 65/72 at 25 cm, 72/72 at 37.5 cm and 72/72 at 50 cm. Each group tests 30, 60 and 72 Hz, both start directions, 0.42 and 0.50 m radii and world Z offsets of −0.12, 0 and +0.12 m. A clean run reaches the turn, returns within 8 cm, and has no spawn correction, air or recorded collision. Traffic time advances through the suite. These results do not isolate cart phase effects.

Use `steer9750(line, 0.375)` to reproduce the smallest successful tested shift, from (−224, 623) to (−224, 622.625). The helper defaults to 0.50 m for the wider comparison. Local corner clearance at 37.5 cm is 0.75363 m. Do not infer that the entire route has that clearance. Hills should check the complete 9747 journeys, the shifted line against ground wear and vegetation, other offsets and both live walk modes before integration. No production file was changed.
