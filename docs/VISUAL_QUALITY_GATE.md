# Athens 406 BCE — Ruthless Visual Quality Gate

Every visual iteration is audited by `@visual-critic` against primary reference benchmarks on disk. **No build is accepted until ALL 11 categories score ≥ 8.5 / 10 with ZERO showstopper defects.**

## Mandatory Side-by-Side Reference Benchmarks
1. `/Volumes/Loadstar/Code/athens/media/shot5.jpg` — Original `athenaion` Parthenon / Athena close-up (chiaroscuro, marble weathering, pediments, ivy, cypresses)
2. `/Volumes/Loadstar/Code/athens/media/shot2.jpg` — Original `athenaion` Acropolis panorama (cliffs, sky clouds, shadows, foreground foliage framing)
3. `/Users/trond/.gemini/antigravity/brain/344e96d5-2162-4070-8bbc-d5537f435f5f/scratch/ac_odyssey/thumb_449m6yXWwR8.jpg` — AC Odyssey Parthenon close-up vs real Parthenon
4. `/Users/trond/.gemini/antigravity/brain/344e96d5-2162-4070-8bbc-d5537f435f5f/scratch/ac_odyssey/thumb_VooYYEeFKEo.jpg` — AC Odyssey Acropolis summit overview
5. `/Users/trond/.gemini/antigravity/brain/344e96d5-2162-4070-8bbc-d5537f435f5f/scratch/ac_odyssey/sb_YgPPP807Pwg_2.jpg` — AC Odyssey ground-level golden-hour streets, paving, shadows, ivy

## 10-Point Scoring Rubric (Target: ≥ 8.5 / 10 in EVERY Category)

| # | Category | Owner | Instant-Fail Showstoppers | Passing Standard (≥ 8.5/10) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Sky, Clouds & Atmosphere** | `@hero-lighting` | Flat pancake-striped clouds; overcast grey sky; horizon seam | Photographic 4K Mediterranean sunlit sky HDRI + natural coastal aerial perspective |
| 2 | **Lighting, Chiaroscuro & Shadows** | `@hero-lighting` | Flat washed-out shadows; high-noon blast; blurry/missing contact shadows | Raking golden sunlight (22°–34°), deep charcoal-umber colonnade shadows (`p10≈25`), crisp near CSM contact shadows |
| 3 | **Photographic PBR Materials** | `@pbr-pipeline` | Smooth beige Play-Doh ground; flat untextured polygons; Perlin-only mush | Real 2K Poly Haven CC0 photographic diffuse+normal+roughness maps across marble, cliffs, earth, paving, clay tiles & plaster |
| 4 | **Acropolis Cliffs & Retaining Walls** | `@acropolis-architect` | Faceted potato icosahedron rocks; flat untextured box walls; clipping | High-res displaced stratified karst cliff faces + chamfered ashlar walls, buttresses, capstones & steps |
| 5 | **Hero Monuments Architecture** | `@acropolis-architect` | Raw `BoxGeometry` / flat-pyramid buildings (Chalkotheke, Erechtheion, Odeion, Bouleuteria, Propylaea) | Every hero monument has real cornices, entablatures, capitals, mouldings, steps & tiled roofs |
| 6 | **Sculpture, Polychromy & Scans** | `@acropolis-architect` | Cylinder/sphere statues; garish neon paint; missing pediments | Sculpted Athena Promachos, 51-figure Parthenon pediments, sculpted Caryatids/votives (or real CC0 museum scans), refined Verri 2023 polychromy |
| 7 | **Ground-Level Dressing & Clutter** | `@living-dressing` | Vast empty flat beige Acropolis/Agora dirt planes | Cracked stone paving, wall-base grass tufts & weeds, cascading cliff/wall ivy, benches, barrels, amphorae, carts, rugs |
| 8 | **Botanical Realism** | `@living-dressing` | Green spheres/cones; sparse floating twigs | Dense, shadowed olive, cypress, plane trees, flowering oleanders & foreground framing branches |
| 9 | **Living Citizens & Scale** | `@living-dressing` | Stiff bowling-pin chess pawns floating without shadows | Articulated Classical figures with natural proportions, draped cloaks, props, grounded contact shadows |
| 10 | **Composition, Framing & Performance** | `@hero-lighting` + all | High GIS drone angles exposing sparse terrain; console errors; <25 FPS | Heroic human/architectural framing on Views 1–4 rivaling `shot5.jpg` & AC Odyssey; 0 WebGPU errors; ≥30 FPS |
| 11 | **Dense Classical Urban Fabric** | `@agora-world` | Sparse suburban houses with wide empty dirt gaps; oversized empty buffer rings around roads/Agora/walls | Tight party-wall contiguous insula blocks hugging narrow 3–5m streets (Travlos / ASCSA Industrial District / Thucydides 406 BCE crowding), interlocking terraced terracotta roofs climbing Melite/Koile/Acropolis skirts up to the Themistoclean Wall & Long Walls |
