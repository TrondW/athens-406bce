# Sculpture: statues from the full museum scans

Copy: `athens-work/sculpture`, branch `sculpture`.

## What changed

- **Pipeline** (`pipeline/statues/`, new). `run.sh WORK OUT FIGURE:FINISH …` takes a raw scan of 400,000 triangles, joins and restores parts, lays pleated cloth, and writes three meshes (22,000 / 4,500 / 1,500 triangles) with relief, shade and colour pictures baked from the full scan. `figures.py` lists what each figure is made of, `paint.py` holds the materials, `preview.sh` renders a studio picture. The "monuments" agent can use the same scripts for temple sculpture.
- **Gallery** (`src/sculpt/gallery.js`, new). `placeStatue({figure,finish,x,y,z,ry,scale})` or `standOn(group,…)`. The near mesh loads within about 8 m, the middle one to 26 m, the far one is instanced to 230 m. Pictures go to the card one per frame. Nothing loads before the first picture.
- **Materials.** Bronze as the Greeks kept it: oiled, golden brown, darker only in the hollows, with inlaid eyes and copper lips. Painted marble with coloured cloth, borders and stars, worn first on the ridges.
- **Placed.** Tyrannicides, ten Eponymous Heroes, Zeus Eleutherios, Athena Promachos, Lemnian Athena, the armed Athena, other dedications on the summit, statues on tall votive columns, heads of the street herms, images in the shrines, the Mother of the Gods, the wooden Dionysos, the reclining Dionysos.
- **Parapet of Athena Nike** (`pipeline/statues/relief.py`, `relief_mesh.py`, `src/arch/nike-parapet.js`). Twelve slabs, each carved as one height field 1.40 x 0.90 m and up to 14 cm deep: full casts turned into the slab, then arms, blown cloth, wings with flight feathers, coverts and scales, armour and cattle. Two bulls led by Victories, a Victory at her sandal, two seated Athenas, a Greek and a Persian trophy, a libation, spoils and more. 28 places, some turned round, no two alike side by side. Outline, ledge, cornice, rail and collision are as they were.

### Second slice

- **Vessels and arms** (`src/sculpt/wares.js`, `pipeline/museum_vases.py`): painted vases with figures from the museum photographs, phiale, oinochoe, prize jar, hydria, lamps, lampstands, tripods, aspis with six devices, pilos helmet, spearheads. Each model has a near and a coarse grade.
- **Furniture** (`src/city/home-fittings.js`): couches on turned or cut legs, tables on lion's paws, the klismos chair, stools with turned legs.
- **Grave reliefs** (`pipeline/statues/relief.py`, `src/city/kerameikos-reliefs.js`): husband and wife; a woman and an older man; a seated wife and her husband. All clasp hands. Carved at 2,000 pixels to the metre; eyes, brows, lips, hair, ribbons and cloth edges traced on the finished carving; key borders, thin worn colour. They stand on every carved stele and naiskos of the generated plots, mirrored and toned.
- **Lion** beside the Mother (`pipeline/statues/lion.mjs`).
- **Soldiers' shields** (`src/living/folk-props.js`): the arm was always inside, but the bowl was one thin skin and the device showed through. Now a finished aspis with lining, arm band and cord.
- **Loading** (`gallery.js`): the nearest statue asks for its files first.

Triangles near / coarse: phiale 4,000/754; oinochoe 4,760/682; prize jar 6,064/800; hydria 13,266/1,020; lamp 2,612/430; lampstand 8,164/894; tripod 13,764/1,614; aspis 7,208/1,010; pilos 2,880/336; klismos 8,488/2,032; turned leg 1,368/336; paw leg 1,608/156; grave relief 11,000/3,000/1,500.

## Sources

- Bronze colour: Plutarch, De Pythiae oraculis 2; Mattusch, Classical Bronzes (1996). Paint: Brinkmann, Gods in Color (2007).
- Grave reliefs: gesture and types, Clairmont, Classical Attic Tombstones (1993). Conjectural: these three compositions, their colours and borders, the choice of tomb.
- Parapet: slabs in the Acropolis Museum (Akr. 972-1013); Carpenter, The Sculpture of the Nike Temple Parapet (1929); Brouskari (1998). Conjectural: poses, order, repeats, gilding.
- Scans: the casts already in `external_assets/scans/_raw`; the bull is the CC0 ox already in the game, without its hump. Nothing was downloaded.

## Later types, still used as raw material

A real figure of 406 BCE is meant everywhere, but some cloth comes from casts of later statues: Sophocles Lateran and KAS240 (4th c. and later; bodies of the elders), Pudicitia KAS199, Polyhymnia KAS252, KAS202 (Hellenistic types; two or three Victories, one Athena), Hebe KAS2918 (Thorvaldsen, 1806; several Victories). Heads and attributes were changed. Still standing as old meshes: Sophocles by the Hephaisteion (`athens_monuments.js`), several shrine images (Apollo, Bendis, Aphrodite, Hestia, Lykos, seated Demeter, herm at Eion). Apollo Lykeios and the theatre Sophocles appear only with `?fantasy=1`.

## Hooks in files of others

`athens_main.js` (mount), `athens_sculptures.js`, `athens_monuments.js` (`nikeSlabs(grp)`), `doorway-herm.js`, `council-lobby.js`, `dionysos-dressing.js`, `public-places.js`, `data/objects.js` (label of the parapet), `preload.js`. Second slice: `athens_neighborhoods.js` (one call), `parthenon-interior.js`, `hephaisteion-interior.js`, `nike-interior.js`, `ilissos-interior.js` (vessels), `greek-dining.js`, `south-stoa-life.js`, `athens_living_props.js`, `sanctuary-surface.js` (grain of bronze and gold), `sanctuary-kit.js`, `trade-kit.js`, `small-kit.js` (`as`), `folk-props.js`.

## Before and after

All paths under `athens-work/sculpture/shots/` unless given in full. Camera strings: `x,y,z;target;fov;hour`.

| What | Before | After | Camera |
| --- | --- | --- | --- |
| Nike parapet, north | `athens-work/sanctuaries/shots/U2/nike-n.jpg` | `n2/nike-n.jpg`, 1 m `n2/near.jpg` | `-157.77,2.5,5.71;-159.40,3.5,-3.20;50;9` |
| Tyrannicides | `b0/tyr3.jpg` | `n2/tyr3.jpg`, 17 h `a6/tyr17.jpg` | `-359.4,1.65,-450.2;-362.5,3.0,-454.5;55;9` |
| Street herm | `b0/herm1.jpg` | `n2/herm1.jpg` | `-363.9,1.8,-488;-365,1.85,-488;45;9` |
| Mother of the Gods | none taken | `a7/mother3.jpg` | council room, statue at -407.58,-400.35 |
| Grave relief, 1.7 m | `e1/st1.jpg` | `e4/st1.jpg` | `-709.8,3.0,-775.2;-711,2.95,-774;50;9;300` |
| Same, 4 m | `e1/st4.jpg` | `e4/st4.jpg` | `-708.0,1.65,-777.0;-711,2.9,-774;50;9;80` |
| Seated wife, 2.4 m and side | `e1/sh1.jpg` | `e4/sh1.jpg`, `e4/shface.jpg`, 17 h `e4/sh17.jpg` | `-689.4,3.7,-809.3;-687.7,3.7,-811;55;9;200` |
| Husband and wife | none | `e4/cou1.jpg`, 17 h `e4/cou17.jpg` | `-725.6,4.0,-806.5;-726.8,3.9,-805.5;55;9;200` |
| Soldier's shield | `e1/row15.jpg` | `e3/row15.jpg` | `-694,1.65,-797;-715,2.6,-790;60;17;80` |
| Mother with lion | `a7/mother3.jpg` | `e3/mo3.jpg`, `e3/mo1.jpg` | `-407.0,2.6,-396.9;-407.5,2.6,-400.35;55;9.6;60` |
| Vases, shields, tripods, armourer | none | `d2/sheet.jpg`, `e1/tri4.jpg` | potters' street, stalls, tripod row |
| Dining room, treasure table, mess room | none | `e2/fur1.jpg`, `e2/fur4.jpg`, `e2/opis1.jpg`, `e2/opis4.jpg`, `e2/mess1.jpg` | House C, Opisthodomos, South Stoa |

The fifth number of a camera string is a count of frames, not seconds. The soft reliefs in `e1` and `e2` were taken after 5 to 14 frames and show the far mesh; statues need about 80 frames after a jump.

## Weak or not checked

- Frame cost was not measured. By count a near grave relief is 11,000 triangles, a near statue 22,000, one draw call each plus shadow; far ones are 1,500 and instanced.
- Statue data is 59.96 MB of the 60 MB allowed. The near normal pictures of the wooden Dionysos, the seated Hestia and the seer were cut to 768 pixels to stay below it; they were not photographed again.
- The grave reliefs share three carvings. Each is a height field, so from the side the profile of a face is a wall. The man is the same cast on all three.
- The armourer's bronze shields look too dark. The lion is half hidden by the offering table. Chairs (klismos) and the lampstand were seen only in a studio picture.
- The parapet of Nike was seen from below at a distance (`e1/nfar.jpg`), not at the middle level.
- Parapet: 28 places share 12 carvings.
- Some scripts gave wrong arrays with numpy under Python 3.14 here; use `python3.11` for the pipeline.
