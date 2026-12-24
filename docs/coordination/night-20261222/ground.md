# Ground underfoot

Branch `ground`, commit a7ff915 (base merged in).

## What changed
- `src/materials/ground-layers.js` (new): terrain blends six scanned layers by height: trodden earth, packed fines, dry turf, gravel with leaves, limestone, thin stony soil. Two shifted copies hide tiling. Limestone ledges with joints break through on slopes. Damp and dark at wall feet.
- `src/materials/street-surface.js` (new): paved streets and packed-earth roads. Earth in the joints, polished middles, cart ruts, dust along walls.
- `src/world/loose-stones.js` (new): pebbles, field stones and limestone blocks around the walker. They keep off roads, paving, floors and collision shapes. `?stones=0` turns them off.
- `pipeline/ground_layers.py` (new) bakes `src/data/finishes/ground-colour.webp` and `ground-relief.webp` (3.6 MB together).
- `src/core/gl-engine.js`: loads and uses the above; dry limestone is rougher; fine relief fades with distance.
- `src/city/stone-streets.js`: the `uv` attribute now carries wear and crown height, not world position. No stone moved.
- `src/world/hill-relief.js`: the hill pattern no longer paints ground near the viewer. That caused the flat yellow sand at Koile and the Dipylon.
- `src/materials/meadow.js`: ground colours removed, plant masks kept.
- Hooks: 5 lines in `src/athens_main.js`; `src/preload.js` regenerated; note in `ATTRIBUTIONS.md`.
- Tests: new `test/ground-surface.test.mjs`; `field-stubble` and `pnyx` updated because they named the two removed soil textures.

## Pictures (`athens-work/ground/shots/`)
`before-after.jpg`: before left, after right. The after pictures predate the last shader fixes and the merge; `m1/sheet.jpg` and `m3/sheet.jpg` are later.
- Acropolis north slope `-60,1.65,-150;0,12,-60;60;10`
- Paved street `-600,1.65,-500;-560,1,-470;60;10`
- Yard in Koile, looking down `-1150,1.65,395;-1153,0,398;60;16`
- From 60 m up `-300,60,150;-200,0,0;55;10`

The Koile eye-level and Agora rows are NOT like for like: the before camera stood elsewhere.
Also: `t1` (night, dawn), `rain`, `film`.

## Cost
- Loose stones: at most 4 draws in view, and 3 more in each shadow pass that takes them. Pools cap triangles at about 250,000; counted at the test views: 31,000 to 62,000.
- Texture memory about 42 MB on the GPU (calculated, not measured). Sampler count unchanged.
- One exclusive `--bench` run each at 1440x810, median frame in ms, this copy against the `speed` copy (which lacks these changes but may hold newer speed work): Koile 17.5 / 20.9, north slope 23.5 / 25.6, Areopagus 29.4 / 28.6, paved street 34.2 / 33.7, Agora 42.5 / 42.2. No measurable added cost. The paved street and the Agora miss 30 fps in both copies.

## Tests
`ground-surface field-stubble pnyx gl-street`: 39 pass on the final code. `gl-surface-detail street-impressions survey-corridors foreshore city-visibility` passed before the merge. `frame-streams` fails here; the same test passes in the `speed` copy, whose version of the test file is newer than the one in base. Its source files are identical. The full suite was not run.

## Sources
Poly Haven CC0 scans already in `external_assets/pbr`, and the project's own `earth.webp`. Nothing was downloaded. Placing of ledges, stones, ruts and wear is conjectural; no historical claim is made for it.

## Still weak
- A faint tread-like pattern remains on the steep Areopagus face at 9:30. It was there before, stronger. Shadow bias is not the cause; the half-resolution sun-contact pass is my untested suspect.
- That face still glints at 6:48, less than before.
- No special damp patches at fountains and no loose straw. The Agora plaza material and the field tracks outside the walls keep their old finish.
- Loose stones were timed only in a slow sideways camera move; no real walk or hitch check. Not looked at in motion.

# Second assignment: Acropolis summit and Agora square

## What changed
Summit
- `src/materials/ground-layers.js` (`summitRock`), `src/core/gl-engine.js`, `src/world/civic-ground.js`, `civic-growth.js`: worked grey limestone with cracks and cuttings; grass only in cracks, at wall feet and on the rim.
- `src/world/summit-gifts.js` (new), `src/data/summit-gifts.bin` (3.1 MB, baked by `pipeline/summit-gifts.mjs`, previewed by `pipeline/figure-sheet.mjs`): 14 dedications (among them Theseus and the Minotaur, Athena and Marsyas, Phrixos, Diitrephes, Perikles, Anakreon, the Wooden Horse and the bronze chariot), inscribed stelai, the Lapis Primus, old temple foundations, Erechtheion scaffold, and Zeus Polieus' yard with altar, barley, ox, table and pen.
- `src/arch/civic-courts.js`: the yard's door stands open. `src/core/collision_world.js`: footprints of the new bases.
- `src/world/summit-votives.js`: later or unsourced pieces taken out (D24); one nude figure replaced by a dressed one.

Agora
- `civic-ground.js`: swept, trodden square. `src/world/agora-ground.js` (new): five starting posts, earth beds round the planes.
- `src/city/market-frames.js`, `athens_living_props.js`: woven screens instead of brown boxes on two booths in three, a changers' table.

Faults from the museum notes
1. Chalkis decree: moved north of the court wall and turned to the Processional Way. The note's camera ("experience" agent) must follow `decreeBase` in `summit-votives.js`; its old camera will miss it.
2. Table: `src/world/greek-table.js` (new) replaces the three modern tables with trestle and three-legged ones, in the market and through `interior_streamer.js`.
3. Tritopatreion: `kerameikos-outer-meadow-patch` now has the terrain material.

Leftovers: `src/world/spill-ground.js` (new), damp at 32 fountains and wells, straw at stables. Dry ground no longer has a clear reflective film.
Hooks: `src/athens_main.js` (off with `?gifts=0`), `src/preload.js` regenerated.

## Pictures (in the copy's `shots/`)
Before: `S0/` (summit), `A0/` (Agora). After: `G1/ G2/ G3/ G4/ G5/ G6/ G9/`. Best after views:
- decree (G3), minot `-68.5,1.65,-18.6;-69.3,.7,-14.2;60;10.5`, chariot `-171,1.65,-39;-165.6,2,-34.6;60;15`, lapis `-81.4,1.65,-21.6;-80.2,1.7,-24.7;62;16.5` (G4)
- prom `-104,1.65,-29;-88,3,-37;65;9`, north `-24,1.65,-29;8,2,-22;65;8.5`, court `-61,1.65,-19.5;-68,1.2,-12;65;10`, ox `44.2,2.1,-43.5;45,.9,-39.8;65;10`, stable `219,1.65,-968;220.5,.1,-971.5;65;10` (G5)
- backs `-338,1.65,-352;-372,1,-346;65;10` (G4), trit (G3), areo `-262,1.65,-50;-210,3,-90;60;6.8` and 9.5 (G6)
The before and after sets were not all taken from the same cameras.

## Cost
Triangles, counted offline: bases 13,448; Zeus yard 3,062; posts 660; tree beds 6,240; damp 13,440; one booth screen 704 (one instanced draw per trade); changers' table 3,456; tables 336 to 664. Near figures only within 23 to 27 m.
Speed: no valid comparison. Both `--bench` runs shared the machine. Medians in ms, additions on / off (`?gifts=0`): court 104.9 / 48.0, north 73.4 / 34.8, Agora 76.7 / 55.3. The first run's page took 222 s to load against 44 s, so load on the machine differed greatly; the gap cannot be assigned to the additions, nor ruled out. **An exclusive run is needed.** The switch does not cover the screens, tables or ground material.

## Tests
`civic-hall summit-gifts summit-votives summit-dedications acropolis-decree tripods-ground gl-batches kerameikos-courts vineyard gymnasium-groves market-frames market-stock gl-market kitchen-stock civic-ground ground-surface`: 159 pass, 0 fail. Earlier in this branch a second group (summit-court, summit-paving, propylaea, peripatos, the agora set, gl-street, pnyx and others): 163 pass, 0 fail, before the screen, straw and damp edits. After the last height change of the damp only `summit-gifts` was rerun. `all` was not run.
Expectations I changed because contents changed on purpose: counts in `summit-votives` and `summit-dedications`, place and turn in `acropolis-decree`, grass shares in `civic-ground`, and in `civic-hall` the clear point tested in Zeus Polieus' yard moved off the centre, where the altar and ox now are.

## Sources
Stevens 1936 (cuttings and bases; page numbers in comments); Pausanias book 1; Herodotus 5.77 (chariot on the left as one enters); Plutarch, Cimon 13.8 (planes); Demosthenes 18.169 (wicker booth screens). The starting line (Shear, Hesperia 44, 1975, 363-365) is cited from general knowledge and was not checked. Poses, the yard's furniture, damp and straw are conjectural.

## Left out on purpose
Chalkotheke, the inscription of Ge, a chariot inside the court: D24 and the dates. Water channels to the planes were not built.

## Still weak
- South side of the Parthenon is still bare.
- Zeus Polieus' yard floor is smooth and plain; the ox is simple close up.
- The damp at fountains is visible but faint (G9). Tree beds have a clean edge. No straw at the gate stables.
- Not seen in motion; no hitch check. Interiors with the new tables were not photographed.
