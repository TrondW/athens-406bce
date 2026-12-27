# Licensing Boundary & External Data Attributions

## Repository License (MIT)

All source code, procedural geometry/architecture generators, shaders, pipeline scripts, and structured JSON manifests committed to this repository are licensed under the **MIT License** (see [LICENSE](LICENSE)).

This project is forked from [`Leonxlnx/athenaion`](https://github.com/Leonxlnx/athenaion) (Copyright © 2026 Leon Lin, MIT License).

## Fire and smoke

The WebGL hearths use a custom [OpenEmber v0.23.0](https://github.com/opencodepers/openember/tree/v0.23.0) simulation. Copyright © 2026 The OpenEmber authors. The [MIT license](tools/openember/LICENSE) accompanies the adapted code. The [offline recipe](tools/openember/bake.mjs) adapts the emitter example and campfire ring preset. The volume reader follows `openember-io/src/vdb.rs`. Smoke adapts `openember-gpu/src/solver/noise.wgsl` and `openember-render/src/raymarch.wgsl`. Oil flames and embers use the blackbody ramp from `openember-render/src/look.wgsl`. Athens ships its own packed temperature field, without the desktop application.

## Movement

Lykos' starts, his stop from a run, vaults and the arms of his run (`assets/vendor/stride/lykos-moves.bin`) were recorded with [Stride](https://patch.gg/jakey/stride), copyright (c) 2026 jakey, under the MIT licence since 23 December 2026. Stride contains parts of Motion Lab, copyright (c) 2026 blendi (MIT). Full texts and credits are in the [notice](assets/vendor/stride/NOTICE), which must stay with every copy. Stride's own code is not in the game.

## Parthenon frieze

**Block V of the east side is an adaptation of a scan and stands under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), not under MIT:** `assets/reliefs/pf-e5.bin`, `pf-e5-colour.ktx2`, `pf-e5-normal.ktx2` and its place in the picture for the distance, `far-parthenon-colour.ktx2` and `far-parthenon-normal.ktx2`. The scan is "[Large scene from Parthenon frieze](https://sketchfab.com/3d-models/large-scene-from-parthenon-frieze-d897efe667c24a198c942f4b61fa2549)" by danielpett (Daniel Pett), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), of the stone in the British Museum (1816,0610.19). Changed: re-carved as new. The finest detail (under about 14 mm) is carved after pictures which an image model (FLUX.2 klein 4B, Black Forest Labs, Apache 2.0) drew of our own stone, and is conjectural (`pipeline/parthenon_frieze/detail.py`). The outlines of the figures, their broad volumes and the lines and heights of the folds are taken from the scan; bodies, heads, hair, hands, bronze, the missing parts, the cloak over the child's hip and all colours are ours, after the drawings of 1674 ascribed to Jacques Carrey where the stone is lost.

Block II of the west side (`assets/reliefs/pf-w2.bin`, `pf-w2-colour.ktx2`, `pf-w2-normal.ktx2`, and its place in `far-parthenon-colour.ktx2` and `far-parthenon-normal.ktx2`) is likewise adapted, from "[Block II, Parthenon West Frieze](https://sketchfab.com/3d-models/block-ii-parthenon-west-frieze-0f2e44564b8a491495f4513865bbe6d8)" by danielpett (Daniel Pett), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed: re-carved as new, from measurements of the scan; missing parts, faces, hair, bronze and colours are ours.

The other eight blocks of the east side (`assets/reliefs/pf-e1` to `pf-e4`, `pf-e6` to `pf-e9`) are our own carving without a scan. Who stands where, and in which pose, follows the catalogue of A. H. Smith (1892), the drawings of 1674 and the museums' published photographs, looked at only. Faces, hair, folds and colours are conjectural. On all blocks the tools shape their heads after scans of plaster casts in the Royal Cast Collection of the SMK (Public Domain Mark 1.0, listed below; names in `pipeline/reliefs/heads.py`) and their bodies after the MakeHuman base mesh (CC0, listed below).

Depth and proportions were measured on more scans, all [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), of which nothing else is in the game: by danielpett (Daniel Pett) "[Block XXXIII Parthenon](https://sketchfab.com/3d-models/block-xxxiii-parthenon-2a79550394b243ab969e27ab81ee0b8e)", "[Block XXXI Parthenon frieze](https://sketchfab.com/3d-models/block-xxxi-parthenon-frieze-5b286d896ab04b66bd5c2f0193b44126)", "[Block XLIV Parthenon Marbles](https://sketchfab.com/3d-models/block-xliv-parthenon-marbles-0aa96b4145c9450f8d8946a5dbcc358a)"; by ryanfb (Ryan Baumann) "[Parthenon, South Metope XXXI (BM 1816,0610.15)](https://sketchfab.com/3d-models/parthenon-south-metope-xxxi-bm-1816061015-07e002135e654bc683e453c7be360a51)".

## Strict Separation of External Assets & Datasets

The code of this repository is MIT, and so are its own assets. Three sets of files ask for credit instead ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), because they adapt someone's scan: block V of the east frieze, block II of the west frieze, and the picture of the frieze for the distance. They are named above under "Parthenon frieze" with author, source and changes; whoever passes them on must keep that credit.

To keep everything else MIT-licensed while supporting the highest possible archaeological fidelity (including optional non-commercial bare-earth elevation models, museum photogrammetry scans, and Classical literary corpora):

1. **No other non-MIT third-party binaries, scans, DEMs, or corpora are committed to git.** Raw scans stay out in every case.
2. Offline ingestion scripts under `pipeline/` download external datasets into `.gitignore`d `external_assets/` (local dev) and publish processed runtime tiles/meshes to **Cloudflare R2**.
3. Every external dataset is tracked by tier in `data/manifests/` so anyone forking this repo can run in **MIT/CC0/CC-BY Commercial-Safe Mode** or **Max-Detail Non-Commercial Research Mode**.

---

## External Sources Registry

### Tier A — Public Domain, CC0 & Permissive (Commercial-Safe)
- **Curtius & Kaupert — *Karten von Attika* (1875–1894):** Public Domain (scans via Heidelberg University Library).
- **SMK – National Gallery of Denmark (Royal Cast Collection):** Public Domain Mark 1.0 (`api.smk.dk`, `open.smk.dk`). Active 3D scans ingested via `pipeline/fetch_museum_scans.py` and `pipeline/fetch_citizen_scans.py` into gitignored `external_assets/scans/`:
  - 10 hero monument & sanctuary sculptures: `KAS255` (*Athena Pallas Giustiniani*), `KAS838` (*Erechtheion Caryatid C*), `KAS2100` (*Poseidon / Zeus of Artemision*), `KAS1800` (*Acropolis Kore*), `KAS633` (*Standing Sophocles*, 496–406 BCE), `KAS40` (*Athena Lemnia*), `KAS1026` (*Apollo Lykeios*), `KAS2373` (*Bearded Hermes Head* for Classical Herms), `KAS2115` (*Parthenon East Pediment Reclining Dionysus*), `KAS2128` (*Standing Armed Athena*).
  - 14 crowd-LOD (~1.9k-tri) draped/armored Classical Greek citizen archetypes (`external_assets/scans/citizens/citizen_*.glb`) via `pipeline/fetch_citizen_scans.py`: `KAS633` (*Sophocles* + mirrored staff elder), `KAS629` (*Demosthenes*), `KAS240` (*Standing Elder Philosopher*), `KAS199` (*Pudicitia* + mirrored variant), `KAS252` (*Polyhymnia*), `KAS40` (*Belted Peplos Woman*), `KAS1800` (*Kore*), `KAS2126` (*Upright Armed Hoplite*), `KAS207` (*Seated Aristippus*), `KAS202` (*Seated Penelope* + mirrored variant), `KAS537` (*Seated Elder Woman with Vessel*).
  - 7 visually damage-audited near-field Hero-LOD (~28k–36k-tri) + 7 standing Mid-LOD (~5.1k–7.4k-tri) + 4 seated Mid-LOD (~6.1k–6.8k-tri, `external_assets/scans/citizens/{hero,mid,mid_seated}_*.glb`) Classical Greek citizens (intact faces/noses/arms/hands, zero busts/nudes/broken casts, 24-ray BVH AO + curvature + per-face unwelded anatomical region mask `COLOR_0`) via `pipeline/fetch_prop_models.py --hero-citizens` / `--mid-citizens` / `--mid-seated-citizens`: `KAS633` (`{hero,mid}_sophocles.glb`, + mirrored `{hero,mid}_elder_staff.glb` w/ `bakteria`), `KAS629` (`{hero,mid}_demosthenes.glb`), `KAS240` (`{hero,mid}_philosopher.glb`), `KAS199` (`{hero,mid}_woman_chiton.glb`, + mirrored `{hero,mid}_woman_veil.glb`), `KAS2918` (*Hebe* carrying `oinochoe` pitcher & `phiale` bowl — `{hero,mid}_woman_hebe.glb`), and seated theatre audience (`KAS207` `mid_seated_man.glb`, `KAS202` `mid_seated_woman.glb` + mirrored `mid_seated_hestia.glb`, `KAS537` `mid_seated_elder_woman.glb`).
  - Statue gallery `assets/sculpture/`: reduced meshes and baked relief, colour and gloss pictures made by `pipeline/statues/` from the full scans of KAS255, KAS838, KAS2100, KAS633, KAS40, KAS2128, KAS2126, KAS240, KAS202, KAS2118, KAS2373 and KAS2115 (names in `pipeline/statues/figures.py`), for the parapet of Athena Nike also of KAS199, KAS252 and KAS2918 (`pipeline/statues/relief.py`). The carved heads of `assets/reliefs/` are shaped after these and KAS350, KAS458, KAS487, KAS629, KAS745, KAS1026 and KAS1800 (`pipeline/reliefs/heads.py`). The dedications on the summit, `src/data/summit-gifts.bin`, are posed and joined from the same casts and the animals named below (`pipeline/summit-gifts.mjs`). Arms, weapons, cloaks, thrones and colours are the project's own restoration. Committed because the casts carry the Public Domain Mark.
- **Three D Scans** · [Statue of Resting Goat](https://threedscans.com/fondazione-torlonia/statue-of-resting-goat/), Fondazione Torlonia. Oliver Laric, 2021. Free-use archive. The object page gives no specific CC0 declaration. The sculpture dates to the third century BCE, later than the setting. The game uses the form as animal anatomy. The coat, animation and market placement are fictional. Blender removes the plinth, simplifies the geometry and bakes occlusion and a piebald coat.
- **The Metropolitan Museum of Art** · [Terracotta hydria, 17.230.15](https://www.metmuseum.org/art/collection/search/250552). Rogers Fund, 1917. Public Domain, Open Access. Attic red-figure work attributed to the Orpheus Painter, around 430 BCE. The game uses the collection photograph for the journal and a front projection on a new model scaled to 42.49 cm tall. The original wedding scene extends around the jar. The back of this approximation uses plain dark slip. The placement at a flower stall is imagined.
  - Both source records, download addresses and SHA-256 checksums are in [market.json](data/manifests/market.json). Run `python3 pipeline/fetch_market.py` to prepare them under the ignored `external_assets/market/` directory. The runtime only uses `hydria-250552.jpg` and `kid.glb`.
- **Poly Haven:** CC0 PBR textures, 4K PureSky HDRIs & 3D photogrammetry models (`polyhaven.com`):
  - 30 4K/2K PBR texture sets & 4K PureSky HDRIs (`pipeline/fetch_pbr_assets.py` → `external_assets/pbr/`): 4K hero sets (`marble_01`, `clay_roof_tiles_03`, `old_stone_wall_02`, `plastered_stone_wall`, `cobblestone_floor_03`, `stony_dirt_path`) + 2K sets (`kloofendal_48d_partly_cloudy_puresky`, `citrus_orchard_puresky`, `beige_wall_001`, `plastered_wall_02`, `sandstone_blocks_04`, `terracotta_floor_tiles`, `marble_cliff_01`, `rock_boulder_dry`, `clay_roof_tiles_02`, `ceramic_roof_01`, `clay_plaster`, `damaged_plaster`, `plaster_stone_wall_01`, `plaster_brick_01`, `rustic_stone_wall_02`, `mossy_stone_wall`, `cobblestone_floor_02`, `cobblestone_floor_04`, `aerial_ground_rock`, `coast_sand_rocks_02`, `flower_scattered_dirt`, `gravel_floor`, `rough_wood`, `metal_plate`, `bark_platanus`, `bark_brown_02`).
  - Ground strips `src/data/finishes/ground-colour.webp` and `ground-relief.webp`: six layers of earth, gravel, limestone and turf, baked by `pipeline/ground_layers.py` from the CC0 scans above and the project's own `earth.webp`.
  - 70 CC0 3D photogrammetry cliff, boulder, tree, botanical, interior & market prop models (visually audited for 406 BCE authenticity; `pipeline/fetch_cliff_models.py`, `pipeline/fetch_tree_models.py`, `pipeline/fetch_prop_models.py` → `external_assets/pbr/models/`): cliffs/rocks (`coastal_cliff_01/02/04`, `mountainside`, `rock_face_01/02`, `coast_land_rocks_02`, `coast_rocks_01`, `boulder_01`, `namaqualand_boulder_02`, `stone_01`, `sand_rocks_small_01`), trees/botanicals (`searsia_lucida`, `island_tree_01/02`, `tree_small_02`, `pine_tree_01`, `fir_tree_01`, `shrub_01/02/03`, `fern_02`, `flower_gazania`, `grass_medium_02`, `potted_plant_01/02`), interior/courtyard/market props (`ceramic_pot`, `ceramic_vase_01/02/04`, `planter_pot_clay`, `wine_barrel_01`, `brass_pot_01/02`, `brass_pan_01`, `brass_vase_01..04`, `brass_diya_lantern`, `brass_goblets`, `stone_fire_pit`, `throw_pillows_01`, `wicker_basket_01/02`, `WoodenTable_01/02`, `wooden_table_02`, `small_wooden_table_01`, `wooden_bookshelf_worn`, `wooden_stool_01/02`, `folding_wooden_stool`, `wooden_bowl_01/02`, `carved_wooden_plate`, `wooden_cutting_board`, `wooden_spoon`, `wooden_axe_02`, `trowel_01`, `fish_knife`, `wooden_bucket_01/02`, `wooden_crate_01`, `treasure_chest`, `dead_tree_trunk_02`, `dry_branches_medium_01`, `food_pomegranate_01`, `food_apple_01`, `yellow_onion`, `marble_bust_01`).
  - CC0 woven textile & leather PBR sets (`external_assets/pbr/textures/fabrics/`): `rough_linen`, `hessian_230`, `crepe_georgette`, `poly_wool_herringbone`, `curly_teddy_natural`, `brown_leather`, plus procedural Attic border weaves (`greek_woven`).
- **MakeHuman / MPFB2 (`v2.0.18`):** CC0 1.0 base human anatomy, `game_engine` 53-bone rig, Mediterranean skin textures, low-poly eyes, eyebrows (`eyebrow002`, `eyebrow007`), and hair packs (`hair_bun_brown`, `ponytail01`, `culturalibre_hair_02`/`mhair02`) used offline by `pipeline/build_citizen_models.py` and `pipeline/mpfb2_greek_drape.py` to generate cloth-simulated 406 BCE Athenian citizens into gitignored `external_assets/scans/citizens/`. The same package's base mesh, face shapes, skins, eyebrows, eyelashes and teeth, and two skins by its community (`toigo_light_skin_female_freckles`, `onlytheghosts_young_eurasian_female`), all CC0, make the faces of all townspeople and of the named people (`pipeline/build_kin.py` with `pipeline/build_cast.py`; `generated/people/kin.bin`, `kin-skin.ktx2`). Lykos' own head with its teeth, tongue and expressions comes from the same base mesh and face shapes, its form modelled after the project owner's pictures of him (`pipeline/build_hero_head.py`, `generated/people/hero-head.bin`). His skin is mixed from two skins of the same package, `young_caucasian_male` and `young_caucasian_male2`, CC0, browned, with brows and stubble drawn anew (`pipeline/bake_hero_face.py`, `generated/people/hero-skin.jpg`). Its hands and feet with their skin are those of all townspeople seen from near (`pipeline/build_hands.py`, `generated/people/limbs*`). The same base mesh and rig, posed and dressed by cloth simulation, are the models that `pipeline/mural/` draws the figures of the painted boards from (outline, flat colour); no MakeHuman data is shipped with the pictures.
- **Mint (`mintdotgg/free-3d-models`):** CC0 1.0 3D animal & warrior base meshes processed offline into gitignored `external_assets/pbr/models/animals/` (`pipeline/build_animal_models.py`) and `external_assets/scans/citizens/citizen_hoplite.glb` (`pipeline/build_citizen_models.py`):
  - Animals (15 posed/refined variants from 11 CC0 base slugs): `rhodesian-ridgeback-dog` (`dog_standing`, `dog_resting`), `sleeping-curled-cat` (`cat_resting`), `donkey` (`donkey_standing`, `donkey_laden`), `bay-horse` (`horse_standing`), `ox-with-wooden-yoke` (`ox_draft`), `billy-goat` (`goat_standing`), `farm-goat` (`goat_grazing`), `black-faced-sheep` (`sheep_grazing`, `sheep_alert`), `red-rooster` (`chicken_stand`), `brown-hen` (`chicken_peck`), `city-pigeon` (`pigeon_perched`, `pigeon_pecking`). `horse_standing` is also the model from which `pipeline/mural/horse.py` draws the horses of the painted boards.
  - Armored citizen base: `spartan-hoplite-warrior` (refined with sculpted leather `pteryges`, recessed linen tunic, and living 3D eyes inside Corinthian visor as `citizen_hoplite.glb`).
- **Metropolitan Museum of Art Open Access & Getty Open Content:** CC0 2D vase-painting & artifact imagery.
- **Painted pots:** `assets/sculpture/attic-vases.ktx2` is cut from seventeen photographs of the Art Institute of Chicago, the Cleveland Museum of Art and the Metropolitan Museum of Art, all CC0 or public domain. Each is named with its number and address in `data/manifests/artifacts_catalog.json` (`pipeline/museum_vases.py`).
- **Copernicus DEM (GLO-30):** Copernicus DEM License (ESA / DLR / Airbus attribution).
- **Pleiades Gazetteer:** CC BY 3.0 (`pleiades.stoa.org`).
- **iDAI.gazetteer (DAI):** CC BY 4.0 (`gazetteer.dainst.org`).
- **ASCSA Public ArcGIS Online Layers:** CC BY (`ascsa.edu.gr` / `agora.ascsa.net`).
- **`ericflo/webgpu-virtual-mesh` (if integrated/referenced):** Apache-2.0 (`github.com/ericflo/webgpu-virtual-mesh`).

- **Microsoft Rocketbox Avatar Library:** Copyright (c) 2020 Microsoft, [MIT License](https://github.com/microsoft/Microsoft-Rocketbox/blob/master/LICENSE.md), commit `0943055db6ec570bcef9f2c8b41c9e5467c808f9`. Four bodies (`Sports_Male_01`, `Sports_Male_03`, `Sports_Male_04`, `Sports_Female_01`) and twelve animation clips in gitignored `external_assets/rocketbox/`, with the licence file. `pipeline/build_people.py` converts them to `external_assets/people-web/`. `pipeline/hair_masks.py` draws the hair mask `generated/people/woman_a-hair.png` from the woman's head picture. Fitted to or made on these bodies: `generated/people/limbs-man_a.bin` and `limbs-woman_a.bin` (hands and feet, `pipeline/build_hands.py`), `kin.bin` (the seat of the neck, `pipeline/build_kin.py`) and `hair.bin` (hair laid over neck and shoulders, `pipeline/build_hair.py`); the garments `assets/dress/*.cloth`, simulated on them (`pipeline/cloth/`); the figures of `src/data/textiles/peplos-sail.webp` and of three hangings in `household-weaves.webp`, posed with them (`pipeline/limner/`). Their modern clothing is replaced by Greek dress made for this project. The licence, which must go with every copy, also of the published `people-web` files:

  > MIT License
  >
  > Copyright (c) 2020 Microsoft
  >
  > Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
  >
  > The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
  >
  > THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

- **Small noise functions in the shaders:** the hashes `fract(p*.1031)…` follow "[Hash without Sine](https://www.shadertoy.com/view/4djSRW)", Copyright (c) 2014 David Hoskins, and the smooth value noise in `src/living/beasts.js` and `src/sculpt/` follows "[Noise - value - 3D](https://www.shadertoy.com/view/4sfGzS)", Copyright (c) 2013 Inigo Quilez. The simplex noise in `src/core/glsl.js` is from [webgl-noise](https://github.com/ashima/webgl-noise), Copyright (C) 2011 by Ashima Arts (Simplex noise), Copyright (C) 2011-2016 by Stefan Gustavson (Classic noise and others). All three stand under the MIT License, whose text is the one quoted above under Rocketbox. `src/core/gl-clouds.js` stirs its numbers with the last step of MurmurHash3 by Austin Appleby (public domain).
- **three.js r185:** Copyright (c) 2010-2026 three.js authors, [MIT License](https://github.com/mrdoob/three.js/blob/r185/LICENSE); the licence file goes with every copy (`node_modules/three/LICENSE`). `src/vendor/three.module.js` is its WebGL renderer with a few lines added by `tools/three-in-steps.mjs`, so that a picture can be drawn in pieces and similar things can share a shader.
- **threejs-hair-shader:** Copyright (c) 2026 Sander Mørch-Jensen, creategamecharacters.com, MIT License (`github.com/creategamecharacters/threejs-hair-shader`, `src/hair-shader.js`). `src/living/hair-light.js` takes three ideas from it, written anew for our instanced ribbons: tone from root to tip, shade on ribbons seen edge-on, and a lightness of its own for every strand. No file of the project is copied. Its licence:

  > MIT License
  >
  > Copyright (c) 2026 Sander Mørch-Jensen — creategamecharacters.com
  >
  > Permission is hereby granted, free of charge, to any person obtaining a copy
  > of this software and associated documentation files (the "Software"), to deal
  > in the Software without restriction, including without limitation the rights
  > to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
  > copies of the Software, and to permit persons to whom the Software is
  > furnished to do so, subject to the following conditions:
  >
  > The above copyright notice and this permission notice shall be included in all
  > copies or substantial portions of the Software.
  >
  > THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
  > IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
  > FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
  > AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
  > LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
  > OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
  > SOFTWARE.


### Tier B — Open-Culture / Non-Commercial / ShareAlike (External Runtime Only — Never Committed to MIT Repo)
- **FABDEM (v1.2):** CC BY-NC-SA 4.0 (University of Bristol / Fathom; bare-earth 30 m DTM).
- **OpenStreetMap (Overpass API ruin footprints):** ODbL 1.0, © OpenStreetMap contributors (`openstreetmap.org/copyright`). No extract is committed. A few single points read from the map are credited where they stand (`src/data/summit-survey.js`, `src/data/monuments_406bce.js`, `src/city/athens_master_plan.js`).
- **Perseus Digital Library / Scaife Viewer:** CC BY-SA 4.0 (Plato, Xenophon, Thucydides, Pausanias, Aristophanes).
- **Attic Inscriptions Online (AIO):** Creative Commons academic license (`atticinscriptions.com`).
- **ToposText:** Non-commercial educational/research (`topostext.org`).
- **British Museum / Scan the World / Academic Sketchfab Scans:** Per-model CC BY / CC BY-SA / CC BY-NC-SA (checked for each item before use).
- **0 A.D. (Wildfire Games) Reference/Optional Art:** CC BY-SA 3.0+ (kept strictly external if ever used; prefer procedural MIT or CC0 meshes).

## Athens material studies and lighting

Four plates in `src/data/finishes/` (`marble`, `plaster`, `stone`, `earth`) come from an original AI-generated material study made for Athens: white marble, lime plaster, rough stone and compacted soil. The two ground strips are listed above under Poly Haven. All others are drawn by the project's own scripts without a photograph: `lime`, `poros` and `slab` (`pipeline/surface_plates.py`), `ornament-*` (`pipeline/ornament_bands.py`). So are the bark of plane and poplar in `assets/bark/` (`pipeline/plane_bark.py`), the pebble floors in `src/data/pebbles/` (`pipeline/pebbles/`) and the cloths in `src/data/textiles/` (`pipeline/weaves.py`, `pipeline/owl.py`, `pipeline/limner/`). The shader supplies lighting, joint relief, weathering and rain response. The half-float fields in `src/data/irradiance/` are outputs of the Athens C++ bake. See [Lighting and rendering](docs/REALISM.md) for scene inputs and effective resolution.

## Lettering, owl coin and olive branch of the interface

Made for this project; nothing in them was taken from another font, drawing or
photograph.

- `src/ui/type/attic.ttf`, `attic-strong.ttf`, `stoichedon.ttf`: letters drawn
  as strokes in `tools/typeface.mjs`, after the general habits of Attic
  inscriptions of the later fifth century BCE. MIT, like the code.
- `src/ui/type/owl*.png`, `owl.webp`: struck by `tools/coin.mjs` from the same
  dies as the coins at the money changer's table (`src/life/market/metal.js`).
- The olive branch along the edges: drawn by `tools/branch.py`.

## Text face of the interface

- **GFS Neohellenic** · Greek Font Society, copyright 2007, [SIL Open Font
  License 1.1](src/ui/type/neohellenic-OFL.txt). After the New Hellenic of 1927.
  Eight unchanged web files (`src/ui/type/neohellenic-*.woff2`, version 27 of
  [Google Fonts](https://fonts.google.com/specimen/GFS+Neohellenic)): regular
  and italic with Latin, Greek and accented Greek, bold with Latin and Greek.

## Lykos's fingers

[Handcraft](https://github.com/kevintngo/handcraft/tree/af2c578e6489afe88bf5dcc092a5da5cac11be68) © 2026 Kevin Ngo, [MIT license](src/data/handcraft-LICENSE.txt). The local angles and motion cues in [the bank](src/data/handcraft.js) are derived from the right-hand finger and wrist tracks with [the conversion script](pipeline/handcraft.mjs). Athens supplies the skeleton, contact fitting and left-hand axes.
