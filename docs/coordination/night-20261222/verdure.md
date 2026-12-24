# verdure: living plants

Branch `verdure`, commit b3c8ec8 (base d033656 merged in).

## What changed
- **Dry sward** round the walker: `src/plants/grass-field.js`, `grass-ground.js`, `sward.js`. Gold oat and brome in drifts out to 58 m, green by water, short in town, bare on roads, floors and stream beds, trodden round wells. `?sward=0` turns it off.
- **Grown trees** replace the flat scans: `src/plants/trees.js`, `tree-forms.js`, `leaf-atlas.js`, `scans.js`, `patches.js`. Plane (two), stone pine, fig, white poplar, elm, willow, bay, myrtle, mastic, kermes oak, almond, pear, quince, pomegranate. Each has a distant form from the same crown.
- **Placement**: `src/world/shade-planting.js`, `athens_flora.js`, `city-gardens.js`. Species by site, about 7,000 scrub plants on dry hills, trees tried at three wells, square fountains and outside gates, and figs, bays and pomegranates among the in-town olives.
- **Giant reed** on the Ilissos: `src/plants/reed.js`, `src/world/riparian-growth.js`.
- Register, plant library and to-do list updated: `data/history/plant-library.psv`, `docs/PlantLibrary.html`, `docs/PLANT_TODO.md`, `src/plants/library.js`, `species.js`.

Outside my list: `src/athens_main.js` (sward hook), `src/world/field-stubble.js` (straw colour, thinner; this removed the fluorescent tufts), `src/preload.js` (regenerated).

## Pictures
In `athens-work/verdure/shots/`: before `base/sheet.jpg`, after `final/sheet.jpg`. Pairs are `final/pair-NAME.jpg`:
- academy `-1640,1.65,-2180;-1690,4,-2230;60;16.2`
- phaedrus `735,1.65,480;715,2,455;60;16.2`
- agora `-356,1.65,-386;-400,3,-440;60;16.2`
- areslope `-262,1.65,-120;-150,20,-40;60;16.2`
- also field, southslope, dipylon (09:00)

## Cost (one frame, 1920x1080, all passes; base is the lead copy at d033656)
| Place | Calls base > now | Triangles base > now | Median ms, sward off > on |
|---|---|---|---|
| Agora | 2365 > 2498 | 27.1 M > 29.2 M | 38.8 > 39.4 |
| Academy | 100 > 146 | 0.86 M > 1.68 M | 14.1 > 18.7 |
| Field | 160 > 201 | 1.54 M > 2.43 M | 15.0 > 19.7 |
| South slope | 1286 > 1370 | 7.5 M > 8.1 M | 56.9 > 36.4 (noise) |

Timings are noisy because the machine was shared: the south slope pair is not a real gain, and base itself measured 23.2 ms at the Academy. Calls and triangles are the safer figures.

Scripted walk, base > now. Field: median 19.2 > 24.0 ms, longest 29.6 > 39.1. Academy: 20.9 > 20.6, longest 34.7 > 32.7. Agora: 41.6 > 44.4, longest 100 > 107.5, frames over 50 ms 295 > 385 of 1,875. **The Agora misses the frame budget in base and is slightly worse now.** Its 27 M triangles are mostly not plants and need an owner.

## Tests
After the merge:
- 17 plant files (street-herbs to pandroseion-olive): 108 pass, 0 fail.
- dry-sward, plant-models, plant-library, riparian-growth, tree-coverage, field-stubble, summer-meadow, street-flora: all pass.
- `frame-streams` fails here and also on the lead copy without my work.
- `athens-bible` fails, as in the baseline list. The full suite was not run.

Tests I changed, please check: `tree-coverage` (grown trees have their own triangle budgets; far wood limit 260; far scrub under 2.2 m no longer needs a stem above ground), `riparian-growth` (66 batches allowed, was 56; reeds have their own triangle limit), `plant-library` (fig and myrtle now Model), `plant-digest` fixture (reads spray colour). New: `dry-sward`.

## Sources
Cited in code: Aristophanes Clouds 1005-8 (Academy trees, white reed), Andocides 1.133 (white poplar), Plutarch Kimon 13.8 (planes in the Agora), Plato Phaedrus 229a-230b (plane and spring). Cited from memory and existing project notes, not looked up again. Every individual planting spot is conjectural. Crown growth follows Runions et al. 2007. Nothing was downloaded.

## Still weak
- Streets and courts gained trees only. I added no new vines, roses, oleander, jars or ivy, so the lushness request there is only partly met.
- No tree is visible at the theatre well in the final picture. I did not check which wells and gates actually got one.
- The south slope is still sparse, with bright round scrub scans. The ground beyond 58 m is greyer than the sward (ground colour is the ground agent's).
- Crown wind is slight. Olive and cypress keep their old models. Plane trunks look a little pole-like.
- Black poplar, apple, wild pear, holm oak, wild olive and strawberry tree are not built.

## Not verified
Popping at distance changes (the walk was timed, not watched), night, rain, and the 1440x810 budget size.

---

# Round two: the lush city

Branch `verdure`, base of 19:20 merged in. Before and after, same cameras: `athens-work/verdure/shots/round2-pairs.jpg` (before the last merge). Current state with the merged base: `athens-work/verdure/shots/r2f/sheet.jpg`.

## Built
- **Climbers** (`src/plants/climbers.js`): vine with grapes, ivy, rose, honeysuckle, oleander, pomegranate, caper, myrtle and mallow, from painted sprays. 256 to about 1,100 triangles near, about a tenth of that far.
- **Streets** (`src/city/lush-streets.js`): about 6,500 climbers on free house piers, 9,500 plants over yard walls, 1,000 mallows by doors, 1,500 vines or roses led across lanes at 3.45 m. Kept off doors, windows, gates, benches and older planting. Drawn within 95 m, full detail and shadows within 30 m.
- **Benches**: about 90 stone benches in the shade of the trees by wells and gates. They are solid.
- **Hills** (`src/world/hill-herbs.js`): thyme cushions, asphodel stalks, capers and gully herbs on the south slope, Areopagus, Pnyx, hill of the Nymphs and Mouseion; maquis denser there, thickest in hollows.
- **Trees**: leaf sprays are folded, face the light and fade when seen edge-on. The shaded side is lighter and plane bark is pale. Crowns and climbers move in gusts (two pictures 0.6 s apart differ, mostly at the crown edge).
- **Savings**: detailed trees reach 82 to 97 m instead of 118 to 133; tree shadows stop at 60 m instead of 72.

## Ten streets
Green or flowers catch the eye in eight. Weak: Skambonidai (s2, an old olive and small climbers only) and Diomeia (s5, the near right wall is still bare).

## Cost (1920x1080, all passes added, people on)
| View | Calls, base > now | Triangles, base > now |
|---|---|---|
| Agora | 2050 > 2055 | 18.91 M > 19.05 M |
| Kydathenaion street (s6) | 1201 > 1256 | 10.74 M > 10.92 M |
| Kerameikos street (s8) | 2143 > 2215 | 14.59 M > 14.61 M |
| Kollytos street (s10) | 1604 > 1675 | 10.42 M > 10.58 M |
| Academy | 102 > 102 | 0.79 M > 0.79 M |
| South slope | 1263 > 1266 | 8.80 M > 9.42 M |
| Over the roofs from the Areopagus | 1662 > 1704 | 13.41 M > 13.41 M |

So round two is slightly above the base it was merged with: at most 72 calls and 2% triangles in streets, 7% on the south slope. Frame times were 43 to 55 ms now and 53 to 70 ms for base in the city views, but machine load differed between the runs, so do not read that as a gain. **City views here miss 30 frames a second with or without this work.** The base run logged one 404 (it ran from an unpacked copy); mine logged none.

## Requested fix
`outer-treads`: the stubble had been thinned where the sward grows. The test now asks both grasses: none on the tread or the clay platform, both beside them. The sward was not told about these two places before; it now uses the same clearance (`treadClearance`).

## Changes outside my files
`src/athens_main.js` (2 lines), `src/materials/gl-finish-shader.js` (crown breeze, edge fade), `src/world/tree-batches.js` (2 distances), `src/world/field-stubble.js` (one export), `tools/preload.mjs` (two modules loaded late are now listed).

## Tests
New `lush-streets` (4 tests). After the merge these pass: lush-streets, outer-treads, plant-models, plant-library, tree-coverage, house-vines, house-work, house-street-relief, dry-sward, live-fronts, still-matrices, play-budgets, view-grid, cart-routes, city-plan, field-stubble, olive-access. The other plant files passed before the merge and were not rerun. Changed: `outer-treads` as above; `plant-overnight` skips the painted mallow card, which has no folded blades. `src/plants/library.js` also names `world/kerameikos-kit.js` (another agent's grave garlands), which failed `plant-models`. Full suite not run.

## Sources
Theophrastus for rose, ivy, vine, myrtle, caper, mallow and pomegranate; Dioscorides 4.81 and 4.14 (centuries later) for oleander and honeysuckle. From memory, not looked up. Every spot, the density and flowers this late in summer are conjectural. Nothing downloaded.

## Not done or not verified
- No new kitchen gardens, court pergolas or door jars: the existing ones remain. Court interiors were not photographed.
- No trees were added at squares or inside sanctuaries beyond those already there. The benches were placed by rule; the one picture taken has it half hidden behind a person.
- Pnyx: only the dry assembly floor was photographed. Areopagus: only from its steps.
- Not checked: walking (hitches, popping), night, rain, 1440x810.

# Round three, first slice: the great olive orchard

**Where:** between the Academy road and the Eridanos, 214 x 100 m, 240-odd trees. On foot from the Dipylon: Academy road, way in at (-986,-1074), gate (-1014,-1051), press house (-1041,-1001), centre (-1055,-1022), cistern (-1066,-1019), fenced sacred stump (-957,-993), watch hut (-1150,-1063). Silver plots go on toward the Kephisos.

**What:** trunks of eight kinds: old hollow and split ones, many of 30 to 50 cm, young trees tied to stakes, stumps sprouting again. Two paired lance leaves at each joint, silver backs, green and dark olives. Dry-stone wall broken in six places, trodden lanes that fade into stubble, ploughed strips, ladders, press house with a clean press, cistern with trough. Trees keep nine feet from the wall (Solon's law); a test checks it. Position, layout and buildings are conjectural (register item `lost-moriai-orchard`).

**All olives in the city** gain: narrower leaves in more pairs, and silver backs.

**Playtest fixes:** the bun boulders are now four split, bedded shapes in the same places; the pine inside the Diochares gate is removed; the scrub green is duller.

**Hooks outside my files:** `src/athens_main.js` (orchard call, boulder shading), `src/materials/gl-finish-shader.js` (silver backs), `src/world/athens_terrain_mesh.js`, `src/world/limestone-talus.js`, `src/world/grass-ground.js`, `src/world/ground-dressing.js`, `src/core/athens_audio.js` (cicadas), `src/data/places.js`, `src/city/lost-sites.js`, the lost places register.

**Open ground for the next slices** (read from the plan and the air pictures; none surveyed on foot yet):
| Ground | x, z |
|---|---|
| Between the Long Walls, south-west of the city | to be fixed in the vineyard slice |
| West of the wall, wide empty fields | -1700..-1200, -700..-100 |
| North-east of the Academy road | -900..-500, -1250..-950 |
| Beyond the Phaleric wall and the Ilissos | -300..400, 700..1200 |
| East of the city | 700..1200, -300..100 |
| Existing vineyards | -662..-618, -836..-806; -700..-590, -892..-838; -815..-775, -852..-820; Academy -1680, -2225 |

**Pictures:** `verdure/shots/gr4/` (gate, shade, leaf, yard, cist; lane and long at 18 h; acro from the Acropolis, air), `bun1`, `bun2` for the boulders, `shots/q5/dio2.jpg` for the gate.

**Not done or not verified**
- Cost of the orchard: not measured. The picture tool gave 65 to 205 ms a frame while the machine was heavily loaded (load 150 to 260) and reported no usable calls or triangles. "speed" should measure it at (-1009,-1016) looking west.
- A bench with small tools, stools and a blue cloth stands at the press-house door. It is not mine and I did not find what places it.
- From the Acropolis the orchard shows only as pale green rows in the haze.
- Walking through it, night, rain and 1440x810 were not tried.
- `gl-finish` has one failing test (Parthenon shaft edges). It fails the same way in the `next` copy.

# Round three, second slice: the vineyard at the vintage

**Where:** west of the wall, beside the road to Piraeus, 200 x 128 m, 4,278 vines. Corners (-1136,-436), (-1272,-289), (-1366,-377), (-1229,-523). Gate on the road (-1200,-364); treading floor (-1202,-388); drying mats (-1225,-361); watch platform (-1275,-310). `experience`: the place is `vineyard` in `src/data/places.js`.

**What:** low bush vines without support in three forms, a block on forked props, a replanted block of cuttings (war damage), vines led between two rows of small elms along the cart lane. Bunches of separate berries, dark and white; the lower rows are already picked. Yard with plastered treading floor, spout and sunk tank, a basket on a legged tray, eight sunk jars under a reed shade, mats with drying grapes, full and empty baskets, cloaks, bread, must stains, stalks. Fig, almond, pear, quince and pomegranate at the edge, figs nine feet from the boundary, others five (tested). Dry-stone wall with three breaches.

**Conjectural:** place, size, layout, every object's position. Ancient passages in the comments (Hesiod, Homer, Demosthenes, Aristophanes, the Amasis Painter's amphora) are cited from memory, not looked up.

**Orchard corrections:** tree heights vary from 0.80 to 1.17, some crowns hang low, others are pruned open; the trough is cut from one block with chipped edges, worn lip, damp foot and leak stains.

**For `people`** (also exported as `workers` in `src/world/vintage-plan.js`):
| Role | x, z |
|---|---|
| Pickers | -1216,-427; -1223,-422; -1208,-429; -1251,-382; -1258,-377; -1259,-367; -1224,-463; -1232,-454; -1278,-401; -1285,-397 |
| Two treaders on the floor (surface about 0.7 m up) | -1201.4,-388.1; -1202.9,-387.6 |
| Treader in the basket on the tray (about 1 m up) | -1205.3,-399.8 |
| Jar carrier; one turning the drying grapes | -1208,-387; -1223.5,-363 |
| Watcher (platform 2.2 m up) | -1275,-310 |
| Donkey with panniers; boy with a lyre | -1231,-392; -1224,-395 |

**Free ground:** all planting code now asks one function, `onTilledLand` in `src/world/tilled-land.js`. When `src/data/reserved-ground.js` arrives, register the two outlines there (note in the file).

**Hooks outside my files:** `src/athens_main.js` (two lines), `src/data/places.js`, `src/city/lost-sites.js`, the lost places register (now 64), `src/world/pasture-scrub.js`, `src/world/ground-dressing.js`.

**Pictures:** `verdure/shots/v2/` and, after the last corrections, `verdure/shots/v3/`.

**Not done or not verified**
- Cost not measured. `speed` should measure at (-1199,-363) and in the rows at (-1218,-422).
- The heaviest parts by count: near vines 822 triangles each within 17 m, fruit 4,256 per bush within 12 m.
- Not walked; night, rain and 1440x810 not tried. The trough's lip and leak were seen only from about 8 m.
- No people or donkey yet; no foxes.
- The earth between the rows looks pale at noon.
- Tests: 95 pass in 18 plant, orchard, vineyard and place files. `historical-register` and `lane-register` fail here and in `next`: `data/history/athens.json` is out of date there (mostly harbour records), and `docs/coordination/evidence/lanes-5d398484.json` is missing. I did not regenerate the register; whoever owns the harbour change should run `node tools/history.mjs --write`.

## Kitchen gardens, pasture, threshing floor (third slice)

**Where** (all conjectural positions on open ground)
| Place | Centre x, z | Size |
|---|---|---|
| Garden by the Eridanos, well with a sweep | -669,-662 | 34 x 18 m |
| Garden inside the Dipylon | -644,-716 | 27 x 16 m |
| Garden below the theatre well | 60,180 | 18 x 11 m |
| Pasture east of the wall, between the Lyceum road and the Ilissos | 662,-132 | 212 x 126 m |
| Sheepfold / well with two troughs / herdsman's camp | 640,-112 / 672,-98 / 655,-97 | |
| Threshing floor with two straw stacks | 708,-48 | 12.6 m across |

**Gardens:** raised beds with rims, a main channel and side channels fed from a stone tank, about 3,600 single plants: leek, onion, cabbage, lettuce, beet, cowpea on poles, chickpea, dill, mint, snake melon, gourds on the ground and over frames. Figs and pomegranates, dry-stone walls, woven hurdles, dung heap, tools, baskets, tool shelters with hanging garlic. Nothing from the Americas, no citrus, no aubergine.

**Pasture:** grazed and bare ground, 938 thorn bushes, weeds that sheep leave, ten worn paths, droppings, a fold fenced with stakes and dry thorn, brush roof. **Floor:** kerb, post, straw and grain heaps, shovels, forks, winnowing baskets, loose straw, chaff to the south.

**Vineyard corrections:** ploughed ridges between the vines, darker soil; small curled leaves under every vine; mats uneven, in three worn forms, some half empty.

**For `people`:** `flock` (52 animals: kind, act, x, z, heading) and `herders` (7, one of them the dog) in `src/world/pasture-plan.js`; `gardeners` (6) in `src/world/garden-plan.js`. None of them is placed yet.
**For `experience`:** new places `pasture`, `threshing-floor`, `kitchen-gardens` in `src/data/places.js`.

**Found and fixed outside my files:** 25 closed doors with steps stood alone in fields. They belonged to houses that later plans removed. `ownedDoors` in `src/city/access-doors.js` now keeps only doors whose house exists; at present that is none. One line changed in `src/city/athens_neighborhoods.js`. The worn patches in front of them were left. `residential-paths.js` still lists all 180 old doors.
**Other hooks:** `src/athens_main.js` (three lines), `src/city/lost-sites.js`, lost places register (now 66).

**Reserved ground:** `src/data/reserved-ground.js` is not in base yet. All planting asks `src/world/tilled-land.js`; register the outlines from `garden-plan.js` and `pasture-plan.js` there. `rng.begin` is not in base either; each part has its own named random stream.

**Pictures:** `verdure/shots/g4` (gardens, pasture, floor), `g5` (wells, shelters, evening), `g6` (mats), `g8` (vineyard soil). `g9` shows the last corrections (more leaves, moved pomegranate).

**Not done or not verified**
- Cost not measured. Heaviest near parts: soil sheets of the gardens (drawn at any distance), thorn bushes 1,000 triangles each within 26 m, straw stacks 38,000 each within 45 m.
- Closer than about 1 m the bean and gourd leaves look like folded paper: flat colour, few folds, no veins.
- Not walked; colliders, gates, night, rain and 1440x810 not tried.
- `__heightAt` lies up to 0.84 m below the drawn ground near the vineyard. I did not check which height the walker uses there.
- Ancient passages in the comments are cited from memory, not looked up.
- `historical-register` and `lane-register` not run again; the new places are not in `data/history/athens.json`.

## Leaves, climbers, waste ground, orchard (fourth slice)

**1. Leaves.** Bean leaves are three leaflets with curved blades, vein relief and light through them. Gourd, melon and vine use the same painted sheet (`src/plants/leaf-blades.js`). Vines close by are modelled leaf by leaf; dry vine leaves on the ground use the same blade. Vine and ivy on house walls have rounder leaves.

**2. Climbers.** The magenta climber was the pea in `src/city/public-places.js`. Dog rose, bindweed, ivy and vine replace it. No marigold: I found no source for it.

**3. Open ground.** Thirteen old fields outside the wall have field walls with gaps, stone heaps and a path from the road to a shade tree or lean-to (`src/world/wayside-plan.js`). Waste ground has squill in flower, asphodel, thistle, dry fennel, thorn cushions, straw and wall barley. Positions are conjectural.

**4. Orchard inside the wall.** Centre (-998,-242), 44 x 30 m: fig, almond, pear, pomegranate, wattle fence, well, shelter, racks of drying figs. Conjectural position; place `fruit-orchard`, register entry `lost-melite-orchard`.

**Citations read online** (paraphrased in comments): Odyssey 7.112-131 and 14.5-22; Iliad 5.499-502, 13.588-590, 18.561-572, 21.257-262; Hesiod, Works and Days 564-570, 597-614, 805 ff.; Plutarch, Solon 23; Aristophanes, Peace 1144; Demosthenes 53.15-16; Theophrastus, Enquiry into Plants 7.1-5 and 7.13. The Knights fox passage was read without line numbers.
**Corrected:** Demosthenes 53 does not mention vines trained on trees. **Indirect only:** Dioscorides on oleander (4.82 in one edition), through a museum page. **Not found:** Dioscorides on honeysuckle; rose petals in Theophrastus 6.6 were not read.

**5. Cost.** renderer.info, one frame, 1920x1080, all passes, hour 11. "Mine" is the difference with my six farm groups hidden; it leaves out trees, weeds and house climbers.
| View | Millions of triangles | Calls | Mine: triangles | Mine: calls |
|---|---|---|---|---|
| Garden by the Eridanos | 16.23 | 2179 | 2.58 | 80 |
| Garden inside the Dipylon | 7.70 | 934 | 2.12 | 85 |
| Vineyard gate | 5.26 | 221 | 4.11 | 72 |
| Among the vines, before the cut below | 8.19 | 210 | 6.41 | 37 |
| Among the vines, after it (vineyard group only) | 7.64 | 213 | 5.82 | 36 |
| Treading floor | 7.45 | 441 | 4.92 | 74 |
| Open pasture | 3.39 | 272 | 0.75 | 37 |
| Sheepfold | 9.88 | 1494 | 0.97 | 39 |
| Threshing floor | 2.65 | 220 | 0.34 | 24 |
| Orchard, gate / racks | 4.46 / 4.16 | 560 / 497 | 0.94 / 1.12 | 36 / 36 |
| Old field by the Lyceum road (w1) | 4.03 | 262 | 0.96 | 22 |
| Open ground by the pasture (w2 / w4) | 3.12 / 2.89 | 222 / 222 | 0.48 / 0.39 | 21 / 18 |

The vineyard is the heaviest place. I cut the distance of the modelled vines (setting 3.4 to 2 m; 14,500 triangles a plant). The next saving would be their shadows. Hiding single groups in four views showed no cost from the pasture or the old fields when far away. The vineyard still costs about 0.3 M in the view from the orchard, 290 m off behind the city wall.

Soil and beds now have a draw limit: gardens 95 m, pasture 80 m, floor 160 m, vineyard and olive orchard 650 m.

**Hooks outside my files:** `src/athens_main.js` (window.__FRUIT, window.__WAYSIDE), `src/city/public-places.js`, `src/data/places.js`, `src/city/lost-sites.js`, `data/manifests/lost_places_406bce.json` (now 67), `test/city-plan.test.mjs` (pea no longer required).
**For `core`:** register the orchard (`src/world/fruit-plan.js`) and the thirteen fields (`src/world/wayside-plan.js`) as reserved ground.

**Pictures:** `verdure/shots/h3` to `h8`.

**Not verified**
- Not walked: colliders, gates, hitching. Night and rain not tried. No timing.
- Only four of the thirteen fields were seen in pictures (`lyceum`, `eriai`, `diomeia`, `south-gate`). Stone heaps were not checked close up.
- Gourd and melon leaves were not looked at close up after the change.
- The new ivy leaves were seen in one street only.
- `historical-register` and `lane-register` fail; they also failed before this slice. The new places are not in `data/history/athens.json`.

## Cost slice, 23 Dec

Millions of triangles at 1440x810, eye + shadow. "Before" is `next` at ed71e92, counted with the same script. Moving people and animals differ a little between runs.

| View | Before | After | Calls before | Calls after |
|---|---|---|---|---|
| Vineyard, 2 m (whole picture) | 5.43 + 3.46 | 2.92 + 0.96 * | 245 + 47 | 254 + 47 |
| Vineyard row | 8.98 + 3.50 | 5.19 + 0.98 | 850 + 103 | 846 + 106 |
| Vineyard, 8 m | 18.46 + 3.47 | 14.81 + 1.00 ** | 2018 + 101 | 2013 + 104 |
| Vineyard, 20 m | 15.10 + 3.51 | 11.09 + 1.16 | 1737 + 86 | 1731 + 94 |
| Vineyard, 60 m | 16.61 + 3.47 | 13.28 + 1.17 ** | 1945 + 85 | 1940 + 94 |
| Vineyard, 200 m | 3.31 + 0.61 | 3.31 + 0.62 * | 220 + 29 | 219 + 32 |
| Fruit orchard | 2.97 + 1.10 | 1.98 + 0.78 | 247 + 89 | 230 + 95 |
| Eridanos garden, the 16 M view | 14.60 + 3.04 | 13.19 + 2.21 | 1941 + 312 | 1928 + 299 |
| Eridanos garden, inside | 5.49 + 2.59 | 4.67 + 2.08 | 680 + 291 | 660 + 278 |
| Dipylon forecourt | 11.66 + 2.19 | 10.88 + 1.61 | 1588 + 307 | 1550 + 276 |
| Lane in Melite | 3.76 + 1.89 | 3.51 + 1.92 | 453 + 244 | 455 + 245 |
| Agora from the west (-408,-440) | 14.83 + 4.55 | 13.20 + 3.75 | 1616 + 459 | 1558 + 454 |

\* counted after the vineyard change only, before the later sward and wall changes. ** counted before the last ivy, sward and wall changes.

Vineyard group alone: 2.83-3.18 + 2.72-2.88 before, 0.61-0.76 + 0.37-0.53 after. From the orchard it was 0.28; now nothing.

(-420,-400) is inside a house, so the Agora is counted from (-408,-440), looking to (-300,-400).

**What changed**
- Vines: full leaves to 3.5 m, plain leaves to 9.5 m, cards to 26 m, two lighter forms beyond. A light crown throws the shadow to 36 m. The city wall hides the vineyard and the olive grove (`src/world/wall-sight.js`).
- Dry stone walls, hurdles, beans, gourds and pasture bushes change to the light form nearer to the eye.
- Sward: thin ground stops after the tufts that will stand; one triangle a blade beyond 17 m. About 1.15 to 0.82 in the garden, 0.77 to 0.32 in the vineyard.
- Trees on the hand-chosen list were always drawn in full. They now change form at 82-97 m like all others. The sacred olive goes from 224,000 to 44,000 triangles beyond 70 m.
- House ivy: 3,064 to 1,810 triangles; 442 past 13-17 m. The limit of 2,000 stands. The tests now expect four ivy batches (seven street batches), not two (five).
- `src/world/field-ways.js`: one rule for lanes, paths and gateways of all plots, read from the plan files, used by the shrub scatter and the pasture scrub; `test/field-ways.test.mjs`.
- Stone heaps had a hole down to the core; filled.

**Ten heaviest groups after (eye + shadow)**
- Garden: monuments 4.06+0.11, neighborhoods 2.58+0.20, kitchen-gardens 0.73+0.70, acropolis-lookdev 1.16+0.12, terrain 1.02, front:live 0.45+0.45, sward 0.82, roads 0.79, public places 0.40+0.35, living-props 0.44+0.13.
- Agora: monuments 4.02+0.95, living-props 2.46+1.65, neighborhoods 2.33+0.10, front:live 0.45+0.45, roads 0.80, acropolis-lookdev 0.68+0.08, terrain 0.73, sward 0.63, townsfolk 0.20+0.29, fortifications 0.22+0.05.
- Dipylon: neighborhoods 2.91+0.31, monuments 2.63+0.09, roads 1.03, front:live 0.45+0.45, sward 0.84, acropolis-lookdev 0.76, living-props 0.47+0.31, terrain 0.72, fortifications 0.39+0.09, kitchen-gardens 0.24+0.13.
- Melite: neighborhoods 0.93+0.67, front:live 0.45+0.45, public places 0.17+0.47, terrain 0.48, sward 0.47, monuments 0.21+0.14, stone streets 0.26, fortifications 0.17+0.05, townsfolk 0.09+0.11, roads 0.20.

**For others, largest first**
- `front:live` (`src/world/live-fronts.js`): 0.45 + 0.45 in every view, even in the vineyard; drawn whole.
- `monuments-zone:acropolis-parthenon-erechtheion`: 0.69 from the garden and the Agora, 0.39 from the Dipylon.
- `neighborhoods:stepped-terraces` 0.25-0.49, `arch-roof` 0.31-0.54, `arch-cloth` 0.21-0.40, `arch-wood:m-far` 0.21-0.36.
- `erechtheion:eleusinian-parian-reliefs` 0.14 and Nike columns 0.14 from the Eridanos garden; stone-street squares and bed 0.20 everywhere.

**Hooks outside my files:** `src/world/port-kit.js` and `src/world/tree-batches.js` (options spread, until, ending, shade), `src/world/athens_monuments.js` (one call), `src/world/sacred_olive.js`, `test/olive-stand-access.test.mjs`, `test/house-vines.test.mjs`, `test/house-street-relief.test.mjs`.

**Walked with `tools/tour.mjs`:** vineyard 267 m, olive grove 135 m, fruit orchard 119 m, Eridanos garden 35 m: no block, lanes and gateways clear. In the fruit orchard the straight line between the trees leads through fig leaves at head height.

**Pictures:** `verdure/shots/i1` (before), `i2`, `i3`, `i5` (after), `b2`, `b5`, `i4`, `walk`.

**Not verified**
- The tour follows a planned route with the collision body; the hero was not steered by hand. The other gardens, the wayside fields and the pasture were not walked.
- No timing, no night or rain, no search for a visible jump between forms while moving.
- Beyond 10 m the field walls look a little lumpier than before.
- The new light ivy was not looked at close up.
