# houses, round 1

Branch `houses`, head 32362c6 (`base` of about 18:50 merged in).

## What changed
- **Dressed house walls in the live city.** New `src/world/live-fronts.js`; `src/world/house-fronts.js` now shares one layout between the film and the city. The ground is divided into 24 m yards. Each is laid out once as the walker nears (2.2 ms a frame, more after a jump). Goods dissolve at 42-50 m. Jars, benches, looms, washing, tools, ladders, firewood, pipes, joists, rain streaks, lost plaster and splashes all come from the film kit. Doors stay clear and goods have collision. `&fronts=0` turns it off.
- **Door herms and lamps.** Herms use the project's carved head and shaft at 70 % size. Lamp niches light the wall at night.
- **Colour.** Roofs are buff to orange-brown instead of crimson and mustard. Walls are mostly white, with painted lower bands in red, ochre, blue or black. Files: `athens_neighborhoods.js`, `agora-quarters.js`, `planned-quarter.js`, `gl-finish-shader.js`.
- **Plaster.** Corner damage is now mostly low on the wall; the regular brown dashes are gone.
- **Windows.** Thinner lintels and sills, limed reveals, and a lit room behind (floor, painted dado, jars, shelf) instead of black.
- **Roof tiles.** Odd, slipped and canted pans on about 5 % of each pitched roof (`house-tiles.js`).

Small hooks in others' files: `src/athens_main.js` (creates the live fronts), `src/world/tree-batches.js` (exports `allPlacements`), `src/preload.js` (regenerated).

## Pictures
Sheet: `athens-work/houses/shots/compare/sheet.jpg`. The "after" side also contains other agents' merged work (trees, people).
Pairs in `athens-work/houses/shots/base/` and `.../shots/r6/`:
- `tripods.jpg` `182,1.7,-187;168,2,-210;60;9`
- `ring.jpg` `-141,1.7,-588;-110,2,-585;60;16.2`
- `melite.jpg` `-760,1.7,-455;-745,2,-430;60;9`
- `marble.jpg` `-574,1.7,-99;-602,2,-90;60;9`

Close-up: `shots/r5/herm.jpg` (a door and washing; the herm itself is out of frame). Night: `shots/r5/dusk.jpg`, `shots/r5/night.jpg`.

## Cost
- Two scene objects: one BatchedMesh, one InstancedMesh. The batch submits one sub-draw per visible item and may be split by the driver. 850-1,500 goods and 2,400-3,700 wear marks were on show at three places, 2,018 goods at the end of the test walk. Triangles were not measured: the tool's counter reads 1.
- Frame time with everything on against off, same page, 1920x1080, median of 40 frames with a forced GPU wait. "On" was measured twice:

| place | on (first / last) | off |
| --- | --- | --- |
| marble | 56.3 / 50.8 ms | 48.2 ms |
| way | 65.8 / 64.9 ms | 64.4 ms |
| kydath | 42.4 / 42.2 ms | 38.9 ms |

  So roughly 1-8 ms. An earlier comparison across two page loads, before litter was limited to near yards, gave -1 to +9 ms. The city is above 33 ms at these places even with the fronts off, in this test.
- Start: 0.13-0.38 s to index the city, plus up to 0.45 s on the first frame and after each jump.
- Layout: about 70-90 ms of work per yard, spread over frames.

## Tests
- Last run: 186 pass, 5 fail, 2 skipped. The five (`gl-finish`, `household-barriers`, `household-census`, `household-walk-map`, `merchant-frontage`) also fail in `baseline-tests.txt`.
- New `test/live-fronts.test.mjs` (3 tests): doors clear, same result twice, hide and show.
- I changed the expected reveal depth in `test/house-light.test.mjs` from .196 to .26 to match the deeper window. The rule that the jamb comes before the curtain is kept.
- `test/frame-streams` failed here and in `lead` when run before the second merge. It passed in `speed`. Not re-run since.
- `door-fittings` and `porch-layout` (house-of-nikias) still fail. I looked and did not fix them.

## Sources
- Herms at private doors: Thucydides 6.27. The small size, and which house has one, are conjectural.
- Painted dadoes: known from rooms at Olynthus, stated from general knowledge and not looked up this round. Their use on street walls is conjectural, as are the share of painted walls, roof tints and repairs.

## Not verified
- **Hitches.** One 67 m walk was timed while other pages were running: median 52.6 ms, worst 186 ms, 588 of 900 frames over 50 ms. That cannot be pinned on this work or cleared of it. The fronts' own work peaked at 13 ms in a frame. A clean walk is needed.
- **Pops** were not watched in motion, only designed against. Shadows and litter switch without a fade.
- **The film** was not rendered again after the layout code was split.
- Goods were not checked against residents' walking paths.
- 1440x810 was not measured.

## Still weak
- Some houses are still a flat salmon or red from top to bottom (`ring`, `way`).
- Silhouettes, balconies, pergolas, awnings and street laundry lines are unchanged.
- Shutters are still thick and much alike. Doors have no new wear or studs.
- The lamp glow is faint at a distance. Joist rows can look too regular (`marble`).
- After a jump a street takes a second or more to fill.

# houses, round 2

## What changed
- **Lane rhythm** (`src/world/street-front-kit.js`, `street-rhythm.js`, `open-doors.js`; hooks in `live-fronts.js`, `house-fronts.js`). Doors ajar with a court behind, open shop fronts, overhanging upper rooms, balconies, outside stairs, awnings in six cloths, small windows in four makes, corner shrines, Agyieus pillars, spouts, wall drains, worn corner stones. On low yard walls: reed shades over a seat, washing and rugs over the coping, jars on the wall. The same kind is kept at least 12 m apart (7 m for small things), and each new one takes the make whose like stands farthest off. A piece is hung only where wall is drawn behind it, up to the height it needs. Only ordinary houses get these; the excavated houses keep their own openings. The rooms and courts behind doors and shops are painted by a shader and cannot be entered.
- **Shutters** (`house-shutters.js`): 32 mm instead of 50 mm, four makes, one per house type.
- **Excavated houses**: painted lower walls (`room-paint.js`), wall lamps, hearths, kitchen ware on pegs, cushions, cloaks, toys, firewood, hanging baskets, a shoemaker's hides (`home-fittings.js`, `home-plans.js`).
- **Rooms that were closed and are now open**: the house in the lee of the wall (Z2, four wings) and eight rooms on the western Pnyx and at the Koile road. Walkers pass their doors and are stopped by walls and heavy furniture.
- **House of Nikias**: the plain lintel had dropped 14 mm and the lamp heights predated the moulded coping. Both now follow the coping (`interior_streamer.js`, `porch-layout.js`).
- **Night**: lamps beside more doors, at shrines, shops and doors ajar, and their light on the ground. No real light sources were added: these are cards in the existing wear mesh.
- **After a jump** the street is dressed at up to 24 ms on the first frame and up to 13 ms a frame after, instead of 450 ms at once. The dressing therefore appears over a few seconds.
- **Woodwork beyond 110 m**: "speed" had already committed it (`3d6fc5e`, merged here). I did nothing further.

Hooks in others' files: `src/athens_main.js` (passes the house list, exposes `__footAt` for the picture scripts), `src/preload.js`.

## Excavated houses: what follows the dig, what is filled in
Full references are in `docs/INDUSTRIAL_HOUSES.md`, `docs/AGORA_QUARTERS.md`, `docs/KERAMEIKOS_Z.md`, `docs/WESTERN_HILLS.md`. I used those summaries and the source comments; I did not reopen the publications this round. In every house the wall colours, furniture, lamps and their places, roofs, heights and door leaves are filled in.

| House | Follows the dig | Filled in or missing |
| --- | --- | --- |
| C, marble workers' street | wall lengths, court 6.25 x 5 m, 2 m passage, 1.10 m doors of C3 and C9, two drains in C6, loomweights in C9 | exact place and angle; C3 and C9 are deeper than reported; court well and C12 cistern left out (undated for 406) |
| D | court about 4.30 x 4.80 m, 1.20 m passage, D4 reached through D3 | exact place; D6 well and D2 hollow left out |
| A, B, E, F, K, L | A's 1.25 m door and 3.90 m room, B's 21.58 m side, gap of 8 m between D and E, F's trough, K's four spaces and lined well, L's 7.60 m front | most returns, wings and rears |
| Mikion's workshop | 19.75 m corner line, 8 m wall on a 0.55 m base, projecting room | west wing, roof of room 4 |
| Simon the shoemaker | yard about 5.40 x 5.30 m, open shed on its north side, south room, clay floors, terrace wall | depths, doors, roofs; the well is not drawn; hides and tools are placed by us; three neighbours are invented |
| West house, NE Areopagus | three eastern rooms, middle room 4.30 x 2.70 m with off-centre door, court well | west and south enclosure. The raised border and couches in the middle room are our guess from its size and door |
| East house, NE Areopagus | 12.60 x 12.10 m outline | all inner wings |
| Four houses, N slope of the Areopagus | four courts, two 3 m lanes, offset crosswalls, five jar beds in the SW unit | regularised outline; loomweights and grills come from different contexts |
| Building SW of the Tholos | 27 x 20 m trapezoid, three eastern crosswalls | court, depths, doors; use unknown |
| Z2, lee of the wall | date about 420/410-400, rooms round one large court, stone footings under mudbrick | the wall plan itself is a hypothesis (scaled drawing not available), crosswalls, doors, contents. No red paint, since the red stucco belongs to another phase |
| Western Pnyx (6 rooms), Koile road (2 rooms) | dwelling on these slopes; walls partly rock | number, size and place of rooms, everything inside |

"The houses by the Great Drain" are A-L above. The Vari and Dema houses do not exist in the model.

## Pictures, round 2
All under `athens-work/houses/shots/` (git-ignored).
- `compare/lanes.jpg`: ten lanes, end of round 1 (`r6/`) against now (`s5/`). The new vines and most of the flowers in the "after" pictures are verdure's, from the merge.
- `s5/sheet.jpg`: all twelve lanes now. Cameras are in `lanes.sh`.
- `close3-sheet.jpg`: street pieces close up (door ajar, shop, stair, jetty, awning, shrine).
- `compare/dig.jpg`: ten views in the excavated houses, before and after. `dig4/sheet.jpg` and `dig3/sheet.jpg` hold the full sets. Cameras: `node shots/digcams.mjs <name>`.
- `n5/sheet.jpg`: four lanes at night. Cameras in `night.sh`. Round 1 night: `r5/night.jpg`, a different camera.

`dig4` was taken before the last street commit and `dig3` before the Z2 south floor was lifted. Neither later change alters those rooms' plans or furniture.

## Cost, round 2
Same 45 m walk on the Lyceum road, 600 frames, street dressing off and on, twice each. The machine was heavily loaded by other agents' work, so the frame times cannot be read as play speed.

| Run | median ms | p95 | max | frames over 50 ms | dressing's own time, median / max |
| --- | --- | --- | --- | --- | --- |
| 1 off | 46.0 | 53.7 | 83.8 | 113 | - |
| 2 on | 41.3 | 52.4 | 65.1 | 49 | 2.4 / 5.4 |
| 3 off | 36.7 | 47.1 | 56.6 | 5 | - |
| 4 on | 39.1 | 45.5 | 56.1 | 1 | 2.2 / 5.1 |

The dressing's own CPU time per frame stayed at or below 5.4 ms. Frames over 50 ms occurred with it off as well as on, so **the target of no frame over 50 ms was not shown to be met**; it needs a run on a quiet machine. GPU cost was not separated. The walk was measured before the last base merge and before the final placement fix.

## Tests, round 2
247 tests ran without a skip: 242 pass, 5 fail, plus 2 skipped. The five also failed before this round's work: `gl-finish`, `household-barriers`, `household-census`, `household-walk-map`, `merchant-frontage`. `door-fittings` and `porch-layout` now pass. The full suite was not run.

Test files I changed, so please look at them:
- `live-fronts`: new test that no two pieces side by side are alike. I later limited it to the street face, because it was also comparing pieces round the corner on the end walls.
- `house-relief`, `house-window-dressings`: expected sizes follow the thinner shutters.
- `hill-sites` (new entry test) and `kerameikos-z`: follow the opened rooms.

Floating pieces: a page check of windows, stairs and spouts near two stops found 5 of 120 with no drawn wall behind them; after the fix 0 of 180. Other pieces and other districts were checked only by eye in the pictures.

## Still weak
- The wide roads (ring, Lyceum, Olympieion, Melite) still have long plain stretches, mostly low yard walls. The narrow lanes are much stronger. In the twelve views few doors ajar, shops or overhanging rooms are actually in sight.
- House heights and silhouettes were not changed; only added jetties, balconies and stairs vary them.
- Night ground away from lamps is still very dark. Some light pools are cut into strips on steps, and their edges show close up.
- Z2 has a bare pale wall end beside one door. Room K is dim. Thin slits of daylight show at the foot of one wall in the NE Areopagus east house and in L.
- Behind a door ajar or shop front is a painted view, not a room.

## Not verified
- I did not walk each excavated house by hand. Entry is covered by tests for the hill rooms and Z2, and by pictures from inside for C, K, L, Simon, Mikion and the Areopagus houses. A, E, F, the building SW of the Tholos and the corner house have no inside picture from this round.
- The publications were not reopened; the table rests on the project's own notes.
- Only the desktop picture browser was used.
