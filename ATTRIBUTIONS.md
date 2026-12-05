# Licensing Boundary & External Data Attributions

## Repository License (MIT)

All source code, procedural geometry/architecture generators, shaders, pipeline scripts, and structured JSON manifests committed to this repository are licensed under the **MIT License** (see [LICENSE](LICENSE)).

This project is forked from [`Leonxlnx/athenaion`](https://github.com/Leonxlnx/athenaion) (Copyright © 2026 Leon Lin, MIT License).

## Strict Separation of External Assets & Datasets

To keep this repository **100% MIT-licensed** while supporting the highest possible archaeological fidelity (including optional non-commercial bare-earth elevation models, museum photogrammetry scans, and Classical literary corpora):

1. **No non-MIT third-party binaries, scans, DEMs, or corpora are committed to git.**
2. Offline ingestion scripts under `pipeline/` download external datasets into `.gitignore`d `external_assets/` (local dev) and publish processed runtime tiles/meshes to **Cloudflare R2**.
3. Every external dataset is tracked by tier in `data/manifests/` so anyone forking this repo can run in **MIT/CC0/CC-BY Commercial-Safe Mode** or **Max-Detail Non-Commercial Research Mode**.

---

## External Sources Registry

### Tier A — Public Domain, CC0 & Permissive (Commercial-Safe)
- **Curtius & Kaupert — *Karten von Attika* (1875–1894):** Public Domain (scans via Heidelberg University Library).
- **SMK – National Gallery of Denmark (Royal Cast Collection):** CC0 / Public Domain (`open.smk.dk`, `sketchfab.com/smkmuseum`).
- **ThreeDScans.com:** Public Domain / CC0 museum laser scans (`threedscans.com`).
- **Poly Haven:** CC0 PBR textures & photogrammetry (`polyhaven.com`).
- **Metropolitan Museum of Art Open Access & Getty Open Content:** CC0 2D vase-painting & artifact imagery.
- **Copernicus DEM (GLO-30):** Copernicus DEM License (ESA / DLR / Airbus attribution).
- **Pleiades Gazetteer:** CC BY 3.0 (`pleiades.stoa.org`).
- **iDAI.gazetteer (DAI):** CC BY 4.0 (`gazetteer.dainst.org`).
- **ASCSA Public ArcGIS Online Layers:** CC BY (`ascsa.edu.gr` / `agora.ascsa.net`).
- **`ericflo/webgpu-virtual-mesh` (if integrated/referenced):** Apache-2.0 (`github.com/ericflo/webgpu-virtual-mesh`).

### Tier B — Open-Culture / Non-Commercial / ShareAlike (External Runtime Only — Never Committed to MIT Repo)
- **FABDEM (v1.2):** CC BY-NC-SA 4.0 (University of Bristol / Fathom; bare-earth 30 m DTM).
- **OpenStreetMap (Overpass API ruin footprints):** ODbL 1.0 (`openstreetmap.org`).
- **Perseus Digital Library / Scaife Viewer:** CC BY-SA 4.0 (Plato, Xenophon, Thucydides, Pausanias, Aristophanes).
- **Attic Inscriptions Online (AIO):** Creative Commons academic license (`atticinscriptions.com`).
- **ToposText:** Non-commercial educational/research (`topostext.org`).
- **British Museum / Scan the World / Academic Sketchfab Scans:** Per-model CC BY / CC BY-SA / CC BY-NC-SA (verified per item in `data/manifests/scans_catalog.json`).
- **0 A.D. (Wildfire Games) Reference/Optional Art:** CC BY-SA 3.0+ (kept strictly external if ever used; prefer procedural MIT or CC0 meshes).
