# Licensing Boundary & External Data Attributions

## Repository License (MIT)

All source code, procedural geometry/architecture generators, shaders, pipeline scripts, and structured JSON manifests committed to this repository are licensed under the **MIT License** (see [LICENSE](LICENSE)).

This project is forked from [`Leonxlnx/athenaion`](https://github.com/Leonxlnx/athenaion) (Copyright © 2026 Leon Lin, MIT License).

## Fire and smoke

The WebGL hearths use a custom [OpenEmber v0.23.0](https://github.com/opencodepers/openember/tree/v0.23.0) simulation. Copyright © 2026 The OpenEmber authors. The [MIT license](tools/openember/LICENSE) accompanies the adapted code. The [offline recipe](tools/openember/bake.mjs) adapts the emitter example and campfire ring preset. The volume reader follows `openember-io/src/vdb.rs`. Smoke adapts `openember-gpu/src/solver/noise.wgsl` and `openember-render/src/raymarch.wgsl`. Oil flames and embers use the blackbody ramp from `openember-render/src/look.wgsl`. Athens ships its own packed temperature field, without the desktop application.

## Strict Separation of External Assets & Datasets

To keep this repository **100% MIT-licensed** while supporting the highest possible archaeological fidelity (including optional non-commercial bare-earth elevation models, museum photogrammetry scans, and Classical literary corpora):

1. **No non-MIT third-party binaries, scans, DEMs, or corpora are committed to git.**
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
- **Three D Scans** · [Statue of Resting Goat](https://threedscans.com/fondazione-torlonia/statue-of-resting-goat/), Fondazione Torlonia. Oliver Laric, 2021. Free-use archive. The object page gives no specific CC0 declaration. The sculpture dates to the third century BCE, later than the setting. The game uses the form as animal anatomy. The coat, animation and market placement are fictional. Blender removes the plinth, simplifies the geometry and bakes occlusion and a piebald coat.
- **The Metropolitan Museum of Art** · [Terracotta hydria, 17.230.15](https://www.metmuseum.org/art/collection/search/250552). Rogers Fund, 1917. Public Domain, Open Access. Attic red-figure work attributed to the Orpheus Painter, around 430 BCE. The game uses the collection photograph for the journal and a front projection on a new model scaled to 42.49 cm tall. The original wedding scene extends around the jar. The back of this approximation uses plain dark slip. The placement at a flower stall is imagined.
  - Both source records, download addresses and SHA-256 checksums are in [market.json](data/manifests/market.json). Run `python3 pipeline/fetch_market.py` to prepare them under the ignored `external_assets/market/` directory. The runtime only uses `hydria-250552.jpg` and `kid.glb`.
- **Poly Haven:** CC0 PBR textures, 4K PureSky HDRIs & 3D photogrammetry models (`polyhaven.com`):
  - 30 4K/2K PBR texture sets & 4K PureSky HDRIs (`pipeline/fetch_pbr_assets.py` → `external_assets/pbr/`): 4K hero sets (`marble_01`, `clay_roof_tiles_03`, `old_stone_wall_02`, `plastered_stone_wall`, `cobblestone_floor_03`, `stony_dirt_path`) + 2K sets (`kloofendal_48d_partly_cloudy_puresky`, `citrus_orchard_puresky`, `beige_wall_001`, `plastered_wall_02`, `sandstone_blocks_04`, `terracotta_floor_tiles`, `marble_cliff_01`, `rock_boulder_dry`, `clay_roof_tiles_02`, `ceramic_roof_01`, `clay_plaster`, `damaged_plaster`, `plaster_stone_wall_01`, `plaster_brick_01`, `rustic_stone_wall_02`, `mossy_stone_wall`, `cobblestone_floor_02`, `cobblestone_floor_04`, `aerial_ground_rock`, `coast_sand_rocks_02`, `flower_scattered_dirt`, `gravel_floor`, `rough_wood`, `metal_plate`, `bark_platanus`, `bark_brown_02`).
  - 70 CC0 3D photogrammetry cliff, boulder, tree, botanical, interior & market prop models (visually audited for 406 BCE authenticity; `pipeline/fetch_cliff_models.py`, `pipeline/fetch_tree_models.py`, `pipeline/fetch_prop_models.py` → `external_assets/pbr/models/`): cliffs/rocks (`coastal_cliff_01/02/04`, `mountainside`, `rock_face_01/02`, `coast_land_rocks_02`, `coast_rocks_01`, `boulder_01`, `namaqualand_boulder_02`, `stone_01`, `sand_rocks_small_01`), trees/botanicals (`searsia_lucida`, `island_tree_01/02`, `tree_small_02`, `pine_tree_01`, `fir_tree_01`, `shrub_01/02/03`, `fern_02`, `flower_gazania`, `grass_medium_02`, `potted_plant_01/02`), interior/courtyard/market props (`ceramic_pot`, `ceramic_vase_01/02/04`, `planter_pot_clay`, `wine_barrel_01`, `brass_pot_01/02`, `brass_pan_01`, `brass_vase_01..04`, `brass_diya_lantern`, `brass_goblets`, `stone_fire_pit`, `throw_pillows_01`, `wicker_basket_01/02`, `WoodenTable_01/02`, `wooden_table_02`, `small_wooden_table_01`, `wooden_bookshelf_worn`, `wooden_stool_01/02`, `folding_wooden_stool`, `wooden_bowl_01/02`, `carved_wooden_plate`, `wooden_cutting_board`, `wooden_spoon`, `wooden_axe_02`, `trowel_01`, `fish_knife`, `wooden_bucket_01/02`, `wooden_crate_01`, `treasure_chest`, `dead_tree_trunk_02`, `dry_branches_medium_01`, `food_pomegranate_01`, `food_apple_01`, `yellow_onion`, `marble_bust_01`).
  - CC0 woven textile & leather PBR sets (`external_assets/pbr/textures/fabrics/`): `rough_linen`, `hessian_230`, `crepe_georgette`, `poly_wool_herringbone`, `curly_teddy_natural`, `brown_leather`, plus procedural Attic border weaves (`greek_woven`).
- **MakeHuman / MPFB2 (`v2.0.18`):** CC0 1.0 base human anatomy, `game_engine` 53-bone rig, Mediterranean skin textures, low-poly eyes, eyebrows (`eyebrow002`, `eyebrow007`), and hair packs (`hair_bun_brown`, `ponytail01`, `culturalibre_hair_02`/`mhair02`) used offline by `pipeline/build_citizen_models.py` and `pipeline/mpfb2_greek_drape.py` to generate cloth-simulated 406 BCE Athenian citizens into gitignored `external_assets/scans/citizens/`.
- **Mint (`mintdotgg/free-3d-models`):** CC0 1.0 3D animal & warrior base meshes processed offline into gitignored `external_assets/pbr/models/animals/` (`pipeline/build_animal_models.py`) and `external_assets/scans/citizens/citizen_hoplite.glb` (`pipeline/build_citizen_models.py`):
  - Animals (15 posed/refined variants from 11 CC0 base slugs): `rhodesian-ridgeback-dog` (`dog_standing`, `dog_resting`), `sleeping-curled-cat` (`cat_resting`), `donkey` (`donkey_standing`, `donkey_laden`), `bay-horse` (`horse_standing`), `ox-with-wooden-yoke` (`ox_draft`), `billy-goat` (`goat_standing`), `farm-goat` (`goat_grazing`), `black-faced-sheep` (`sheep_grazing`, `sheep_alert`), `red-rooster` (`chicken_stand`), `brown-hen` (`chicken_peck`), `city-pigeon` (`pigeon_perched`, `pigeon_pecking`).
  - Armored citizen base: `spartan-hoplite-warrior` (refined with sculpted leather `pteryges`, recessed linen tunic, and living 3D eyes inside Corinthian visor as `citizen_hoplite.glb`).
- **Metropolitan Museum of Art Open Access & Getty Open Content:** CC0 2D vase-painting & artifact imagery.
- **Copernicus DEM (GLO-30):** Copernicus DEM License (ESA / DLR / Airbus attribution).
- **Pleiades Gazetteer:** CC BY 3.0 (`pleiades.stoa.org`).
- **iDAI.gazetteer (DAI):** CC BY 4.0 (`gazetteer.dainst.org`).
- **ASCSA Public ArcGIS Online Layers:** CC BY (`ascsa.edu.gr` / `agora.ascsa.net`).
- **`ericflo/webgpu-virtual-mesh` (if integrated/referenced):** Apache-2.0 (`github.com/ericflo/webgpu-virtual-mesh`).

- **Microsoft Rocketbox Avatar Library:** Copyright (c) 2020 Microsoft, [MIT License](https://github.com/microsoft/Microsoft-Rocketbox/blob/master/LICENSE.md), commit `0943055db6ec570bcef9f2c8b41c9e5467c808f9`. Four bodies (`Sports_Male_01`, `Sports_Male_03`, `Sports_Male_04`, `Sports_Female_01`) and twelve animation clips in gitignored `external_assets/rocketbox/`, with the licence file. `pipeline/build_people.py` converts them to `external_assets/people-web/`. The licence text must accompany any published copy. Their modern clothing is to be replaced by Greek dress modelled for this project.

### Tier B — Open-Culture / Non-Commercial / ShareAlike (External Runtime Only — Never Committed to MIT Repo)
- **FABDEM (v1.2):** CC BY-NC-SA 4.0 (University of Bristol / Fathom; bare-earth 30 m DTM).
- **OpenStreetMap (Overpass API ruin footprints):** ODbL 1.0 (`openstreetmap.org`).
- **Perseus Digital Library / Scaife Viewer:** CC BY-SA 4.0 (Plato, Xenophon, Thucydides, Pausanias, Aristophanes).
- **Attic Inscriptions Online (AIO):** Creative Commons academic license (`atticinscriptions.com`).
- **ToposText:** Non-commercial educational/research (`topostext.org`).
- **British Museum / Scan the World / Academic Sketchfab Scans:** Per-model CC BY / CC BY-SA / CC BY-NC-SA (verified per item in `data/manifests/scans_catalog.json`).
- **0 A.D. (Wildfire Games) Reference/Optional Art:** CC BY-SA 3.0+ (kept strictly external if ever used; prefer procedural MIT or CC0 meshes).

## Athens material studies and lighting

The four WebP plates in `src/data/finishes/` come from an original AI-generated material study made for Athens. They depict white marble, lime plaster, rough stone and compacted soil. The shader supplies lighting, joint relief, weathering and rain response. The three half-float fields in `src/data/irradiance/` are outputs of the Athens C++ bake. See [Lighting and rendering](docs/REALISM.md) for scene inputs and effective resolution.
