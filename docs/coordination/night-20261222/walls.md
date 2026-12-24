# Walls, gates and the land outside them

Branch `walls`, base 442ec26.

## What changed

- `src/city/themistoclean_wall.js`: lime-washed brick, wider merlons under tiled saddles, timber flaps in the narrow openings, a roofed walk on about one length in four, and two kinds of tower: stone with a hipped roof, or a stone foot with a plastered brick shaft and an open platform. The daytime torches, banner code, false keystone arches and stepped merlon caps are gone.
- `src/city/road-gates.js` (new): the eleven gates outside the Kerameikos. They have different heights, stone courses, roofs, halls and hoists, a hollowed sill with ruts 1.44 m apart, boulders for bollards and doors standing open.
- `src/city/outworks.js` and `src/world/outworks-kit.js` (new): about 230 placed things. Each gate has a watch post, notices and hawkers chosen for its road, and all but the Dipylon and Sacred Gate, which already had their own dressing, gain a gate god. Outside are troughs and goods, brick yards, heaps of stone for repairs, painted tombs and mounds, small shrines, wells, hives, threshing floors, reed huts and gardens. Along the wall near the walker are fitted stone courses, reused grave stones, column drums and a ball-player base set in the socle, and ten sally ports, each with a door on both faces.
- `src/city/kerameikos-plots.js`: burial beds raised so the terrain no longer shows through. `kerameikos-gates.js`: a ceiling inside the tower rooms. `kerameikos-stone.js`: one option for deeper courses. `kerameikos-wares.js`: finer edges on the drying shelves.

Small edits outside my files:

- `src/athens_main.js`: one import and one block that places the outworks before the plants.
- `src/materials/gl-finish.js` and `gl-finish-shader.js`: colours of the wall's plaster and tile, and a sharp-edged plaster loss that shows the brick.
- `src/city/athens_neighborhoods.js`: one tint, blue for the sunk fields of the grave stones.
- `src/city/athens_living_props.js`: two tints, lighter stone for the grave enclosures.
- `test/fortification-finish.test.mjs`: one threshold lowered (150 to 24), because the wider merlons and brick towers changed the range it measured.
- `test/kerameikos-plots.test.mjs`: a bed may now stand 4.4 to 45 cm above the ground instead of exactly 4.5 cm.

## Left out on purpose

- No continuous ditch or proteichisma. `docs/FORTIFICATION_SURVEY.md` finds evidence only for local works in the Kerameikos and says a continuous wet ditch would exceed it. The brief asked for both, so this is for the lead to decide.

## Sources

Thucydides 1.93 (haste, reused stelai), 7.28 and 8.69 (the watch). IG II2 463 (brick, roofing and flaps; a century later, so the roofed lengths are conjectural). Theocharaki, Hesperia 80 (2011). Aristophanes, Wasps 875 and Acharnians 34, 212ff. Plato, Lysis 203a. Jones, Graham and Sackett, BSA 68 (1973). Athens NM 3476. I cited these from memory and from the project's own notes. I did not look them up again.

Conjectural: gate buildings, roofs and heights, which lengths are roofed, the sally ports, and the kind and position of everything in `outworks.js`. The fitted stone is attested at selected repairs only, but is drawn round the whole circuit.

## Pictures

All under `athens-work/walls/shots/`. Before is `b1/sheet.jpg`; after is `final/sheet.jpg`. `merged/sheet.jpg` repeats four views after merging `base`. The same camera was used before and after for these:

| View | Camera |
| --- | --- |
| Acharnian Gate, `ach` | `180,1.65,-1100;176,4,-1054;60;16.5` |
| East wall, `wallE` | `520,1.65,-250;480,5,-371;60;9` |
| Phaleric Gate, `south` | `185,1.65,600;185,4,541;60;9` |
| Inside the Dipylon, `dip_in` | `-640,1.65,-745;-677,4,-788;60;16.5` |

`a6/sheet.jpg` has the night, threshing floor, Sacred Gate, camp and roofed-walk views. It was taken before the last commit.

## Cost

- City wall itself, whole circuit: 51 meshes and 643,294 triangles before; 35 meshes and 797,194 triangles after.
- Outworks loaded near a gate, measured in the page after the merge: 36 to 42 meshes and 182,000 to 215,000 triangles, each drawn again for shadows when in shadow range. In the middle of the city: none.
- Filling a gate's surroundings from empty took 18 to 52 ms in one frame. That only happens after a jump of more than 40 m. The 52 ms case (Piraeus, the first one run) is just over the 50 ms limit. When walking, one model is built per frame.
- Frame rate and walking hitches were NOT measured. Two `--bench` runs never got their turn, and I stopped the second. Please time the Piraeus and Phaleric gates.

## Tests

- Before the last changes to the outworks and drying racks, 15 files: 92 pass, 2 fail. One was `kerameikos-yard` (fixed since). The other is `long-wall-shelters`, "sky through the wall at 436,9.5", which also fails on the untouched copy.
- After merging `base`: `outworks`, `fortification-finish`, `kerameikos-yard`, `kerameikos-plots`, `gl-street-walls`, `kerameikos-courts` and `wall-margin`, 57 pass, 0 fail.
- Not rerun after the merge: `survey-fortifications`, `fortification-survey`, `kerameikos-z`, `funerary-precinct`, `west-gates-walk`, `camp-contacts`, `wall-courses`, `long-wall-shelters`. The full suite was not run.
- `kerameikos-yard`: the shelves, braces and work boards now have square edges. The chamfer left ware over a gap and also broke the test's triangle limit.

## Still weak

- Not worked on: the Pompeion plot, the Dipylon fountain house, the state burial ground, the potters' yard and the refugee camp. They are as they were, apart from the burial beds, stone tints and drying shelves.
- In the pictures, onions on the Phaleric stall look like plain balls up close, and the gate stalls have few people at them.
- The brick yard seen in `a6` is overgrown with weeds.
- At night the gates are very dark; the watch fires do little.
- The view from the wall-walk was looked at once (`a5`), not composed.
- For whoever owns `small-kit` and `public-places`: their two-sided cloth probably has the same striped shadows I fixed here with `shadowSide = BackSide` and a lining. I did not check.

# Round two: front door, potters, camp, small faults

## What changed

- **Street of tombs and state graves.** Three in five grave fronts carry a sculpted, painted group (`src/sculpt/grave-marbles.js`, baked by `node tools/bake.mjs graves` into `generated/grave-marbles-v1.bin`, 1.7 MB): mistress with maid, grandmother with infant, two hoplites, farewell. Beyond 38 m these fronts show only the painted field. A lion, hounds and mourning sirens stand on the plots. Each tomb has its own gifts: white-ground lekythoi with painted scenes, tied ribbons, wreaths, baskets, pomegranates.
- **State burial ground.** The funeral of Thucydides 2.34: tent, tribal chests, the empty bier, wagons, the speaker's platform.
- **Dipylon.** Worn slabs close the green strip in the outer opening. Water jars queue at the spout; an altar stands at the pier (the one found, IG II² 4983, is later, so an altar here in 406 is conjectural).
- **Pompeion plot.** The building (about 400) is left out. There are footings being cut, procession gear and a pen for victims. All conjectural.
- **Potters' yard.** Painters' awning with red-figure pots in three stages, slip and brushes, three settling basins, wedging slab, crates in straw, waster heap with test rings.
- **Camp.** The box tents are gone. 347 sites now have one of four dwellings (sailcloth tent, hair tent, reed hut, hut of house doors and beams), with washing, cooking, bedding, toys, a hen coop, a loom, a cask with bedding (Aristophanes, Knights 792). One light mesh each from afar, the full model within 40 m. The 13 older detailed households are unchanged.
- **Gates at night.** Four pine torches at each of the 13 gates, and flames on the watch fires, lit when the sun is below 5 degrees. They use the camp flame material, which skylight's `night-lights.js` looks for. I have NOT seen the two together: skylight is not in base yet.
- **Bare ground.** `src/city/trodden.js`: whoever places something registers the ground, and grass and weeds thin out there.
- **Small faults.** Onions and garlic have necks, roots and cloves. The pale dashes came from the tower corner stones standing 12 cm proud; now 2 cm.

## Pictures

After (final): `athens-work/walls/shots/r2g/sheet.jpg`. Yard, onions and corner stones: `shots/r2f/sheet.jpg`, `shots/r2e/sheet.jpg`. Before: `shots/r2a/sheet.jpg`, `shots/r2b/sheet.jpg`.

| View | Camera |
| --- | --- |
| Dipylon court | `court:-672,1.65,-772;-690,3,-806;64;16` (also in r2a) |
| Tombs, road | `sema:-712,1.65,-826;-760,2.5,-876;62;16` (also in r2a) |
| Lion / siren | `-721.5,2.3,-814;-724.2,2.2,-810.6;50;16` / `-749.5,2.4,-837;-752.2,2.5,-834.6;50;16` |
| State funeral | `-972,1.65,-1034;-960,1.3,-1048;70;16` |
| Painters | `-637.4,1.6,-822;-636.5,.9,-818.9;56;15` |
| Camp | `-1470,1.65,664;-1456,1.1,656;66;16` and `-1978,1.65,922;-1973,1.2,931;64;17` |
| Gate at night | `-697,1.65,-812;-680,3,-785;64;20.3` |

## Edits outside my files

`src/sculpt/figure.js` (two masks returned), `src/city/athens_neighborhoods.js` (relief choice), `src/world/small-kit.js` (`bulb`), `src/plants/grass-ground.js` and `src/world/ground-dressing.js` (two hooks to `untrodden`), `src/athens_main.js` (flames and sun height passed to the outworks), `src/living/folk-city.js` (`more`), `src/preload.js`.

## People in these places

`kerameikosPosts(plan)` (`src/city/kerameikos-life.js`) and `campPosts()` (`src/city/camp-dwellings.js`) give groups in the post format of `folk-city.js`. After the last merge I joined them in: `peopleTheCity` takes `more=[]`, and its call in `src/athens_main.js` now runs after the outworks are built. Two painters, a man kneading clay, mourners at the bier, women at the spout and in the camp appear in `athens-work/walls/shots/r2k/sheet.jpg`. "people" should know about the moved call.

## Cost

Everything the outworks hold round the walker, in all directions (the camera culls what is behind it), measured in the page:

| Place | Meshes | Triangles |
| --- | --- | --- |
| Dipylon court | 68 | 661,501 |
| Street of tombs | 95 | 1,024,678 |
| State graves | 43 | 583,856 |
| Potters' yard | 59 | 499,268 |
| Camp | 28 | 217,826 |
| City centre | 2 | 33,020 |

The street of tombs was 1,482,136 before I shortened the reach of the gifts (23 m) and reliefs (38 m). The distant camp is 86 meshes and 170,670 triangles in all. After a jump of more than 40 m the surroundings are filled in one frame: 21 to 247 ms. Walking, at most one new model is built per frame.

Frame rate and walking hitches were NOT measured. A `--bench` run was first in line for over 15 minutes and never got all three places, so I stopped it. Please time the street of tombs first.

## Tests

After the merge with base, 16 files: 110 pass, 1 fail (`kerameikos-plots`, which still counted the replaced reliefs). I changed that count and reran the file: 8 pass. After the last change of distances: `kerameikos-life`, `long-wall-shelters`, `kerameikos-plots`, `outworks`, 28 pass, 0 fail. After the final merge and the people hook: `townsfolk`, `kerameikos-life`, `outworks`, `long-wall-shelters`, 22 pass, 0 fail. The other 12 files were rerun after that merge too: 90 pass, 0 fail. I also rewrote the camp parts of `long-wall-shelters` and `gl-brazier` for the new dwellings, and added `kerameikos-life`. The full suite was not run.

## Still weak

- People in the camp are few in the views I took. Their cost is not in the table above.
- Weeds still stand a few metres in front of the brick yard by the Koile Gate, none in it.
- The gate torches look small from 30 m, and the gates stay dark until skylight's lamps arrive.
- The Eridanos is still swimming-pool turquoise (skylight's water). The Sacred Gate got no new modelling.
- Existing kilns, wheel and drying racks were not remodelled.
