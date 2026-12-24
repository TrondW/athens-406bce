# Audit: workarounds that stand in for a missing model

22 December 2026. Counts are searches of `src/` in the live folder on that day (674 modules, 210,490 lines); they are lower bounds, because a workaround written differently is not found. Findings are ordered by reach. "Direction" is the repair; its state is in the table at the end.

## 1. A building has no footprint of its own

1. **Location.** `src/world/athens_flora.js` `isInsideBuildingCore`, `isInsideMonumentFootprint`; `src/living/crowds.js` `canPlaceAt` (from line 2193); `src/city/athens_roads.js` `isNearDoor` and the stair skip test near line 2254; `src/core/collision_world.js` `populateMonumentsAndProps`; `src/world/stoa-clearance.js`; `src/arch/south-stoa.js` `overlapsSouthStoa`; `src/city/market-pitches.js` line 26.
2. **Workaround.** Whoever must avoid a building writes its position again as a circle or box: `if (Math.hypot(x - 232.0, z - 42.5) < 9.6 + pad) return true; // House of Nikias`. 113 lines compare a position with typed-in coordinates this way, 46 of them in the planting code and 25 in the crowd code.
3. **Missing model.** A place (building, court, altar, pool) is known only as a drawing. Its ground plan, its doors and the space it needs are not data that others can ask for. `MONUMENTS_406BCE` has a centre, a bearing and sometimes `W`, `D` or `L` or `radius`, but only for monuments, and with different field names per building.
4. **Impact.** Correctness: moving or removing a building leaves its shadow behind in other files. This has happened. Five rotundas and a peristyle are built only with `?fantasy=1`, yet the historical city still keeps circles of 22 to 30 m free of planting for them, and plants rings of cypress and lavender around them (`v6LandmarkFraming`, about 36 cypress positions, before other tests), with nothing in the middle. Extension: a new building needs edits in up to five files. The Parthenon is named in 34 modules, the Tholos in 17.
5. **Direction.** One register of places: outline, clearance per purpose (planting, people, stalls, roads), doors, and when the place exists. Planting, crowd, stalls, roads and collision ask it.

## 2. A house is a result of dice, not a thing

1. **Location.** `src/city/athens_neighborhoods.js` about 4530 to 4690; `src/city/residential-plots.js`; `src/city/residential-paths.js`; `src/city/quarter-outlines.js` `keptHouses`.
2. **Workaround.** Houses come from a seeded random walk. To change one, the code recognises it by where the dice first put it: `archIdx === 8 && Math.hypot(x + 486.2, z + 165.1) < 2`. `residentialPlot` looks up a correction under `archetype:round(x):round(z)`. 4,109 plots have such a correction, against 4,891 audited plots, so about 84% of the generated answers were not good enough to keep. Paths, landings, centres and lengths are parallel arrays of 5,304 entries joined by index. `keptHouses` are found again within 0.6 m in one file, 3.5 m in another and 13 m in a third.
3. **Missing model.** A house has no identity. Its *first random position* serves as its name, although the position is the thing being corrected.
4. **Impact.** Maintainability: removing one house renumbers doors and paths, a known hazard in `AGENTS.md`. Correctness: two houses that round to the same metre share a key; three different search radii can choose different houses.
5. **Direction.** Give each house a permanent id and keep accepted houses as records. Corrections, paths and doors refer to the id. The generator becomes a tool that proposes new records.

## 3. Variation depends on the order of work

1. **Location.** About 25 comments in `src/` protect the "seed" or "draw order", among them `athens_neighborhoods.js` 4612, 4630, 4769, 4867; `athens_living_props.js` 1822, 1920; `athens_flora.js` 2046, 4207, 4510; `market-pitches.js` 105; `stoa-clearance.js` 36.
2. **Workaround.** Random numbers are drawn and thrown away for things that will not be built, or things are built and removed afterwards ("Removing a misplaced tree must not advance the RNG or reseat its neighbours").
3. **Missing model.** The look of a thing (colour, height, lean) belongs to that thing. Here it belongs to its place in a queue.
4. **Impact.** No local change is local. Extension: every author has to know and respect the hidden order. Performance: small, some work is done and discarded.
5. **Direction.** Derive the random source from the identity of the thing (`rng(id, 'colour')`). For existing scenery, freeze the present results first, otherwise the whole city changes at once.

## 4. "The ground" has at least six answers

1. **Location.** `heightAt` and `naturalHeightAt` in `src/world/athens_heightfield.js`; `atticaGround` in `src/world/attica-ground.js`; `portSurface` in `src/geo/port-layout.js`; `walkableHeightAt` inside `src/living/crowds.js` 2006; `getInteriorFloorY` and `_groundYAt` in `src/core/walker_controller.js` 486; `marketFloor` in `src/athens_main.js` 267.
2. **Workaround.** `heightAt` is used on 737 lines in 113 files. `walkableHeightAt` then patches it: a branch for one harbour by coordinates (`x < -2780 && z > 2630`), one for the Parthenon, one for the gateway stair, a nine-point sample with up to 1.4 cm of "uphill lift", string arguments `'wheel'` and `'stall'`, and a height window of 1.55 m or 4.8 m over the terrain, with exceptions of 4 and 7 m stored on meshes. 83 lines add or subtract a hand-chosen offset near a height sample.
3. **Missing model.** Three different things share one word: the measured terrain, the surface that is drawn, and a surface that can carry a foot. A position is (x, z), so only one floor can exist at each point; which floor depends on where you stand is not expressible.
4. **Impact.** Correctness: beyond 1,200 m the terrain sample can lie metres below what is drawn. Objects float or sink where two callers choose differently, which reviewers reported again tonight. Extension: a bridge with a path below it, an upper storey or a gallery cannot be handled without another exception. The crowd module owns the ground that the player walks on.
5. **Direction.** One ground service with named questions: `terrain(x, z)`, `drawn(x, z)`, `support(x, z, {from, foot})`. Buildings register their floors. The service lives in its own module.

## 5. The renderer guesses what a thing is from its name

1. **Location.** `src/core/gl-batches.js` (24 lines), `src/core/gl-engine.js` (13), `src/core/gl-sections.js` (11), `src/materials/gl-finish.js` (13), and 40 more files; 169 lines in 43 files in all.
2. **Workaround.** Regular expressions over mesh names decide shadow, batching, distance and material: `/^(?:tripods-(?:prize-|choregic-|bronze-brazier…)|athens-street-amphorae|r38:street-agora-amphorae…/`. `partitionStreets` and the zone merge then rename or split meshes, so the patterns allow for suffixes such as `:c12_4`.
3. **Missing model.** A mesh cannot say what role it has (casts shadow, wall, street furniture, moves, small detail). 164 different `userData` flags exist, without a common definition.
4. **Impact.** Correctness: a new or renamed object silently loses its shadow or batching. Performance: an unknown name falls back to its own draw call. Rewording a label can change the picture.
5. **Direction.** A declared role on each object, set by its maker; one function that answers `roleOf(object)`; the old patterns kept in one place as a fallback and removed one by one.

## 6. A material is written for one renderer and guessed for the other

1. **Location.** `src/materials/gl-finish.js` `classifyFinish` (line 66), `makeMaterial`, `convert`; 212 modules import `three/webgpu` or `three/tsl` although the page uses WebGL 2 unless `?renderer=webgpu`.
2. **Workaround.** Builders make WebGPU node materials. At load each is replaced by a WebGL one whose kind is guessed from its name in about 40 ordered tests, for example `/gold(?!en-sunlit)|gilt/`, and single meshes such as `label === 'market:goat'`. White is taken to mean "colour unknown" and replaced from a table.
3. **Missing model.** There is no description of a substance (Pentelic marble, limewash, bronze) that is independent of a renderer.
4. **Impact.** Correctness: the order of the tests matters; a truly white object cannot be expressed. Extension: each new material needs a name that hits the right pattern. Performance: materials are built twice.
5. **Direction.** `material.userData.finish = {kind, …}` declared where the material is made. The name tests remain only for undeclared ones, with a test that counts them and may only go down.

## 7. Existence in time is a switch, not a property

1. **Location.** `src/data/period.js`; `fantasy` on 228 lines in 29 files outside the unused modules; `oldPlan` (`?plan=old`); free-text `completed` in `src/data/monuments_406bce.js`.
2. **Workaround.** Structures that did not exist are hidden by `if (!fantasy)` wherever somebody remembered. `completed` holds about 30 different wordings ("c. 406-400 BCE", "Late 5th c. BCE") that no code can compare.
3. **Missing model.** A place has no "from", "until", "certainty" that a program can read, and no list of the reconstructions it belongs to.
4. **Impact.** Correctness: finding 1's empty circles exist because the planting code was not among the places that remembered. Extension: another year, or "show only what is certain", cannot be done.
5. **Direction.** `from`, `until`, `certainty` and `scene` on each place in the register of finding 1, checked in one function `standsIn(scene)`.

## 8. A road has no parts

1. **Location.** `src/city/athens_roads.js`, 32 lines that test `road.id === '…'`, down to a single vertex: `id==='street_of_marble_workers' && x===-489 && z===-236.5`.
2. **Workaround.** A road is one line with one style. Steps, kerbs, gutters, landings and junctions are switched off by name and by coordinate boxes.
3. **Missing model.** A road consists of stretches with their own width, surface, slope treatment and edges, and it meets others in junctions.
4. **Impact.** Maintainability: tonight's gutter fault at the foot of the climb was of this kind. If a vertex moves, its exception stops applying without notice.
5. **Direction.** Stretches in the road data (`from`, `to`, surface, kerb, gutter, steps) and junction records. The existing exceptions can be moved there one by one.

## 9. Parts talk through the window object

1. **Location.** `src/living/crowds.js` 4199, `src/streaming/city_streamer.js` 415 and 426, `src/streaming/interior_streamer.js` 7435, 7738, 7747, `src/core/webgpu_engine.js` 779, `src/athens_main.js` 267.
2. **Workaround.** `window.__WALKER`, `__READY`, `__BENCH_ACTIVE`, `__INTERIORS` are read by modules; `window.__REVIEW_GPU_ERRORS`, a review flag, decides whether the market floor is measured.
3. **Missing model.** There is no session object that holds the walker, the phase of loading and the mode.
4. **Impact.** Order of loading decides behaviour. Tests must fake a window. A review can see another program than a visitor.
5. **Direction.** A small `session` module with `walker`, `phase`, `measuring`. The window names stay as read-only views for the test tools.

## 10. Two programs in one tree

1. **Location.** 135 modules, 33,402 lines, are not reached from `index.html`: `src/main.js`, all of `src/modules` and `src/acropolis`, `src/terrain`, `src/water`, `src/vegetation`, `src/ruins` and others. `src/world/heightfield.js` and `src/world/athens_heightfield.js` both export `heightAt`.
2. **Workaround.** None as such; the earlier program was left beside its successor. It is listed because it causes mistakes: 48 files import one `heightAt`, 45 the other.
3. **Missing model.** "Athens" and the earlier invented site share names and folders without a boundary.
4. **Impact.** Maintainability: searches and audits hit the wrong program. At first no effect on what is served to a visitor was found. That was wrong: see the state of repair.
5. **Direction.** Move it to a separate folder or remove it. **This needs the owner's decision**, since it is somebody's earlier work.

## 11. Places are kept empty for old camera positions

**Location.** `src/world/athens_flora.js:1670` (`HERO_CAMERA_EYES`, tested by `isBlockingHeroCamera` in about twenty places); `src/living/crowds.js:2230` and `:4091` (circles "so no citizen photobombs the camera", and a push that moves walkers out of them).

**Workaround.** The camera positions of old review pictures are written into the planting and the crowd as circles where nothing may stand. Trees, shrubs, crops and people avoid them.

**Underlying problem.** A viewpoint belongs to a visit, not to the city. The city model has no word for "view", so a picture's needs were stored as facts about the ground. A real cause for open ground (a court, a stand, a threshing floor) and a camera look the same in the code.

**Impact.** Correctness: bare patches exist where history gives no reason for them, and walkers bend around nothing. Extensibility: a new picture needs a new hole in the planting; removing a picture never closes one.

**Direction.** Record a viewpoint as a place with a purpose, and let only the picture tools use it. Where the open ground is historically right, give the real reason as a place instead.

## Looked for, evidence insufficient

- **Date and calendar.** There is one fixed date with an adjustable hour. The new story runs over weeks, so a real calendar will be needed, but I found no workaround for it yet.
- **People.** Residents, posts and crowd are three lists that are converted into each other in `src/living/folk-city.js`. This looks like a missing "person" entity, but the area is being rewritten tonight, so I did not judge it.
- **Evidence and confidence.** Fields exist for gates and lost places. Whether they are used consistently for all buildings was not checked.

## Further evidence found while repairing

- **Finding 1/7.** `parcel-exclusions.js` was a half-finished register that kept houses off buildings which are not shown in the historical city. Inside six of eight such footprints there was not one tree or plant.
- **Finding 4.** Every drawn surface less than 1.55 m above the earth counted as ground unless it was excluded. That included tapestries, gilt trim, wicker trophies, a kitchen rack and dry grass.
- **Finding 8.** On the climb to the Acropolis the pavement is a raised slab beside the cart lane; an open wedge shows between them, because no record says which part of the road the slab is.

## State of repair

The work was done in a separate copy, tested there and carried into the project folder on 23 December 2026. "Repaired" means that the change passed its tests.

| Finding | State |
|---|---|
| 1 | Partly: one register of reserved ground (`src/data/reserved-ground.js`) serves planting, crowd and houses. Several monument boxes in `athens_neighborhoods.js`, the market pitches and the collision shapes still carry their own copies. Replacing them moves houses, and then the light must be baked again. The houses still avoid the imagined places too. Freeing that ground was tried: it brings 25 houses, but takes away eight houses that carry scenes, because a row's later houses follow from the earlier ones |
| 2 | Repaired for houses, doors and paths: every house has a permanent name from its first seat (`residentialPlot().id`, `plannedHouse()`), and every door is named by house and side. Paths, side doors, kept houses, the map and the refugee camp ask by name whether the house still stands (`src/city/standing-houses.js`, generated, checked by `test/house-names.test.mjs`). This removed 25 stairs that stood in open fields and some 570 trails to houses that no longer exist. Still matched by place: jar carriers (`src/world/garden-carry.js`) and the blocks around kept houses (`city-plan.js:114`) |
| 3 | Repaired where one stream served many things: 47 planting sections (`flora-streams.js`) and 139 rows of houses plus the farms (`house-streams.js`). The city was the same before and after. A row takes its number from where it lies. A few planting sections still share a starting number, harmless while each is used once |
| 4 | Repaired: one ground service (`src/world/ground.js`); a floor is declared by its maker, only faces that look up carry, and only a span declared `openBelow` can be passed beneath, where there is 2.1 m of room. None of today's bridges leaves that much, so this is a rule for later spans. The first version guessed that from height alone and let visitors walk into terraces; an independent review found it |
| 5 | Repaired, with one exception: every maker declares what its object is (`src/core/roles.js`), and the renderer, night lights, far forms and wall dressing ask there. Judged by name: 2,531 of 6,622 meshes at the start, now 0 of 6,781, and 0 of 9,007 after walking into six temples and halls and eight houses. One old mistake it brought to light: industrial houses had bare walls because "industrial" contains "dust". Name patterns remain only in `src/core/name-fallback.js`, for undeclared things; `test/render-roles.test.mjs` lets the count only fall. Exception: `src/core/gl-city-shadow.js:72` still knows the terrain by name; that file is being edited by another program of the owner. Not run: the WebGPU path. City streaming and some tools outside the renderer still use names |
| 6 | Partly: each material declares its substance (`src/materials/finish.js`). Judged by name: 901 of 1,178 at the start, now 0 of 1,191. Not repaired: builders still write WebGPU materials that are rebuilt for WebGL when they load, so materials are made twice. Ending that means choosing one renderer, which is the owner's decision |
| 7 | Partly: monuments and later buildings carry years that a program compares (`src/data/dates.js`, `test/dates.test.mjs`), and reserved ground asks for them. The rest is the older imagined city (`?fantasy=1`), kept alive by 228 lines in 29 files. It is not a question of dates but a second city; the clean repair is to retire it, as with finding 10, and that is the owner's decision |
| 8 | Repaired for the surface: levels, steps, shoulders, verges and stones are properties of each road (`src/data/road-parts.js`). Lane rules in the crowd and widths in the wall survey still know roads by name. Steps: which streets got steps that follow the side slope was a list of three roads. On the eight other steep stretches the road covered one end of the steps, 0.17 to 0.70 m. All follow the slope now, without a list |
| 9 | Repaired: `src/core/session.js` owns the shared state and publishes it for tools |
| 10 | Moving or removing the old program needs the owner's decision. Five live files did reach into it for one helper class and so loaded 1,300 of its lines in every visit; that class now has its own file, and `test/one-program.test.mjs` keeps the two apart |
| 11 | Repaired: the circles for old cameras are gone; four places keep their open ground for a stated reason |
