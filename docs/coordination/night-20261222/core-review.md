# Review of the model repairs (core)

Judged at 9e21663, on a frozen copy in `scratch/snap-new`, because core moved on during the review. The files named under "must fix" are unchanged at ae02e25. Hero work was left out. Core was not edited.

## Must fix

**1. The visitor walks into terraces, stairs, bridges and temple platforms.**
`src/world/ground.js:74` (`y>best&&y>from+CLIMB`) with `src/core/walker_controller.js:501` and `:1126` (`canStepTo`).
A floor more than 1.1 m above the feet is now skipped as "overhead". But the walker is stopped at a high edge only because `canStepTo` sees that high floor. Now it gets the earth under the platform and lets him in. Most platforms have no collider of their own.
- In the running game, the real `StreetWalkerController` was walked at 14 edges for 1.7 s each. It got under the floor at all 14. Height of the floor above his feet:

| Place | Start | Floor above feet |
|---|---|---|
| House terrace | (-853.5, 233.5) | 4.8 m |
| House terrace | (-212.1, 31.9) | 4.3 m |
| Entry stair | (-123.9, 162.4) | 3.5 m |
| Bridge side | (134.1, 320.5) | 3.3 m |
| Odeion platform | (140.7, 123.7) | 6.5 m |
| Olympieion foundation | (579.6, 263.8) | 1.8 m |
| Propylaia pavement | (-124.2, -38) | 1.9 m |
| Erechtheion steps | (-22.5, -74) | 4.1 m |

- Offline, the same controller was run against a sample of edges, once with the feet height and once without it (`from=Infinity`, the old rule):

| Edge | Walked | Inside now | Inside with old rule |
|---|---|---|---|
| House terraces (`neighborhoods:arch`) | 151 | 42 | 0 |
| Entry stairs | 152 | 60 | 0 |
| Paving of `agora-perimeter-paving` | 152 | 44 | 0 |
| Bridges | 152 | 69 | 0 |
| Olympieion foundation | 195 | 189 | 0 |
| Odeion platform | 120 | 96 | 0 |

- Direction: a floor may be skipped as overhead only if its maker says one can pass beneath it (bridge span, gate passage). Every other high floor should still block in `canStepTo`. Add a test that walks at a terrace, a stair flank and a platform; `ground` and `routed-walk` pass today and do not see this.

**2. 25 side doors with steps stand in the open with no house.**
`src/city/access-doors.js:10-11`, built at `src/city/athens_neighborhoods.js:5691`.
All 25 doors still shown are named after houses that are no longer built. The nearest house wall is 8 to 159 m away, for example (578.3, -487.7) with six steps and 90 m to the nearest house, and (662.6, -122.6) with 159 m. In the game the group is present and visible, count 25. They also enter the list of landings, so paths and wear treat them as real.
The fault is older than the repair: `access-doors.js` is unchanged and the distances are the same at e2e5b63. The names now make the cure one line: keep a door only if its house exists. `test/house-names.test.mjs` checks that the door names differ, not that the houses exist. MODEL_AUDIT row 2 ("side doors ... refer to those names") reads as if this were checked.

## Should fix

**3. 568 of the 650 paths that count as walked lead to houses that are gone.** `src/city/residential-reserves.js:51`. `stillWalked` asks for the house only inside a planned quarter. `layApproaches` skips such paths on the ground, but `src/ui/athens_map_overlay.js:14`, `src/world/olive-stand-access.js:11` and the reserves at `residential-reserves.js:67` still use them. `src/ui/atlas.js:215` filters nothing and draws all 5,304 trails, 4,654 of them closed. `src/city/long-wall-camp.js:40` does not filter either. Counted by comparing names with the lots.

**4. The name test skips what it should catch.** `test/house-names.test.mjs`: a walked path whose door is missing is passed over with `continue`, so finding 3 stays green.

**5. Rows of houses still depend on their order.** `src/city/athens_neighborhoods.js:4418` names a row by a running number. Adding or removing one row gives every later row another row's numbers. That contradicts `src/core/rng.js` ("leaves all the others alone") and MODEL_AUDIT row 3. By reading.

**6. Matching by position remains.** `src/world/garden-carry.js:36-37` joins by array index, `src/city/city-plan.js:114` finds kept houses within 3.5 m. MODEL_AUDIT row 2 says kept houses refer to names. By reading.

**7. Others ask the walker for ground far away from him** and now get an answer limited by his own height: `src/core/walker_controller.js:926` (follow camera), `src/ui/photo.js:67`, `src/ui/moments.js:110,138`, `src/ui/experience.js:260,309`. A camera over a terrace can get the earth below it as its floor. By reading; not reproduced. Curing 1 in `canStepTo` alone would leave this open.

**8. `test/session.test.mjs` is red** in the frozen copy (`game/hero-study.js`) and in core now (also `core/gl-engine.js`). Row 9 says "Repaired".

**9. Not all camera places are gone.** `src/living/crowds.js` keeps "[223.75, 56.10, 3.4] ... unobstructed camera" and the Nikias "sightline" box, which also pushes walkers. The box may be right as a doorway; then give that reason. Row 11 says "Repaired".

**10. Small.** Some planting sections share one starting number (`src/world/flora-streams.js`: inner olives and kerameikos orchard; pines, courtyard trees and district groves; south slope groves, hillside parks and theatre rim). Harmless while only one of each draws. MODEL_AUDIT finding 2 says 4,109 corrections; the table holds 4,026.

## Fine

- **Names.** 7,010 houses, 7,010 names; no two of the same kind within 4 m. Door names are unique. A path with an existing door starts at most 1.6 m from it.
- **Stale paths on the ground.** `east-bank-wear` failed at 9e21663, because a path was laid to a door that had moved. The later 3 m check in `house-approaches.js` cures it; the test passes in core now.
- **Trees where the circles were.** 21 trunks now stand in the old circles. None is in a road, lane, doorway, building or on a floor (each trunk tested against roads, lanes, landings and colliders). Pictures at (-228,54), (110,222), (-290,-404) and (310,245) show nothing wrong.
- **People where the circles were.** In the game at the Erechtheion porch, Agora, Nikias, Panathenaic Way, Kydathenaion and Pnyx: nobody inside the dropped circles stands in a wall.
- **What carries feet.** Among 307 declared floors I found no table, jar or roof, going by their names.
- **`dates.js`, `road-parts.js`, `reserved-ground.js`.** Read, and their tests pass. `session.js` itself: only read, no fault found.

## Not settled

- Five pairs or groups stand 2.5 to 5 m deep in a house's collision box, for example (-470.8,-522.6), (173,-261), (198,-233), (-439.5,-29.4). They may be court scenes in open yards. They are outside the dropped circles, so this repair did not cause them. I did not look.
- 856 of 11,984 trees stand on a raised floor by the unlimited rule, many on entry stairs in the outer city, for example (-453.5,-1181.6). None is in a dropped circle. I did not compare with the city before the repair or look at pictures, so this is a lead, not a finding.
- The page with the city before the repair timed out. "Old rule" in finding 1 is therefore today's city with the feet height switched off, not the old build.

Scripts: `scratch/crit1b.mjs` (walks, trees), `crit5.mjs` (doors, paths), `walkin.js` and `people2.js` (in the game).

---

# Second look, 22 December 23:35

Judged at 5d9c615 with its working tree at 23:19 (committed since as 17ae788), frozen in `scratch/snap-new`. Tests rerun on core at about 23:33.

**Verdict: both must-fix repairs hold. Approved, once the two red tests below are green.**

## The first findings again

- **1, walking into solid ground: cured.** Same edges, same controller: of 1,757 walks at 22 kinds of edge, none gets under a floor. In the running game all 14 spots now bar the way (floor above feet at most 0.12 m; before, up to 6.5 m).
- **2, loose side doors: cured.** One side door is left, `4:-502:-236/side`; its house stands, the door is 1.1 m from the wall and 5.9 m from a road.
- **3, stale paths: cured.** 96 paths count as walked; none lacks its house or its door. Atlas, map, camp and olive walks now all ask `stillWalked` or `stands`.
- **4 and 5: cured.** The name test now fails on a missing door, and a row takes its number from its place.
- **7, cameras: cured by 1.** A high floor is reported again whatever the height of the feet, so photo camera, follow camera and moments get the top of a terrace. Only the four declared spans still depend on the feet. By reading.
- **9:** the reasons are now stated.

## Is anyone stopped who should pass?

Not found.
- **All ways:** every road, street and walked trail was walked in both directions, 2,396 walks. 2,374 arrive. The other 22 stop at a wall, stall, bench or house on the centre line, and all 22 stop with the earlier rule too.
- **In the game:** the Klepsydra stair to the cave and back, the Paved Court and back, and through the doors of all eight walk-in houses.
- **Tests:** gates, Propylaia, Klepsydra, Agrai, the Eridanos footbridge and the interior route pass. I did not walk the gate passages and the Propylaia separately in the game.
- **Two-storeyed houses:** covered only where a street or trail passes one.
- **Guard walls:** nobody I sent out from the Odeion platform got through or over the wall.

## New

**Should fix**
- **`test/odeion.test.mjs:460` is red** (budget of the hall: under 120,000 triangles and 36 meshes). It now has 122,452 triangles and 40 meshes. The new cap mesh is one of the 40; I did not trace the others.
- **`test/session.test.mjs` is red again** in core: `game/story-mode.js` reads the window. In 5d9c615 itself the file did not parse (an apostrophe in a test title, line 19); that is mended.

**Know this**
- **`openBelow` changes nothing in the city today.** At no point under the four spans does the way below open. Under the footbridge, the Ilissos decks and the Agrai deck there is less than 2.1 m of room (1.4, 1.9 and 0.8 m at most). Under the Eridanos decks it reaches 2.6 m, but another solid floor bars every point. That is no loss to a visitor, but the audit should not say that one can walk beneath the bridges.
- **Jumping gets a visitor up walls he cannot walk up.** At 24 of 170 edges he gained 1.3 to 2.3 m only by jumping, for example at the Brauroneion rock steps (-106.6,-16.1) and (-259.3,-270.2). `src/core/walker_controller.js:1125` adds the 0.72 m step to the height of the jump. The ground repair did not bring this in: the controller is unchanged. Decide whether it is wanted.

Still open, as agreed: 6 and 10. The two leads under "Not settled" (people deep in house boxes, trees on raised floors) were not followed up.

Scripts: `scratch/crit6.mjs`, `crit7.mjs`, `crit8.mjs`, `crit9.mjs`, `again.js`.
