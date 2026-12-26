# Historical bible · Athens

**Summer 406 BCE** governs the default city. Before designing, look up the place, then identify what the evidence establishes about its date, location, construction and use. A measured drain can pass through a conjectural courtyard. Keep those two claims separate.

[Open the evidence guide](Reconstruction.html#bible) · [Plant library](PlantLibrary.html) · [Explore the map](Reconstruction.html) · [Machine-readable register](../data/history/athens.json) · [GIS](Athens.geojson) · [Work and independent reviews](coordination/Board.html)

## Plants and gardens

Use the [shared plant library](PlantLibrary.html) to check late-summer form, habitat, evidence and model status before placing a plant. The [register guide](PLANT_LIBRARY.md) explains how to add records. Check [water access](GARDEN_DRYNESS.md) for tended beds and [substitution holds](coordination/plant-holds79.md) before identifying a tree from a mesh. A literary association does not establish the position of a root.

## How an agent uses this record

1. Start with the [shared instructions](../AGENTS.md), [dated rules](../data/history/principles.json) and [open decisions](coordination/HISTORY.md). Get the task and its critic on the [shared desk](coordination/README.md). Search the register by ID, place or material. Check nearby sites, the source page or plate and any competing interpretation. Record the IDs in the brief.
2. Reserve the documented footprint, approach, water, slope and boundary first. Draw possible connections separately. An unplaced record stays searchable. Never turn a modern street address, image, literary reference or an estimated search radius into a precise ancient address.
3. Apply the [exclusions](../data/manifests/anachronisms_406bce.json). A use or structure that may have existed by the target date still needs a dated phase. A replacement suggested in this list is a hypothesis. Mark disputed variants separately in the interface. Keep an unresolved phase out of the build queue.
4. Document the constraint, construction decision, uncertainty, and tests for the actual site. Edit the relevant input below. Rebuild, review the diff, check the dependent routes, ground, occlusion, labels and light. Register a correction through the owner. A separate critic must be able to reproduce it.
5. If dates or coordinates conflict, retain both observations and the size of the mismatch. State how the default resolves it, or put the dependent work on hold. Changing a lock or increasing a tolerance to accommodate the model requires new source evidence and an independent registration review.

Run these commands from the Athens checkout.

```sh
node tools/athens.mjs status
node tools/athens.mjs facts Klepsydra
node tools/history.mjs water-klepsydra
node tools/reconstruct.mjs show agora-industrial-c
npm run history:check
node tools/athens.mjs check
```

After an authorised source edit, coordinate one export using `npm run history:build`. Re-run the checks. `node tools/history.mjs --write` refreshes only the data and GIS and can leave the browser snapshot behind. The checker detects that disagreement. `npm run bake:gi -- --check-inputs` compares the full light transport input with the last recorded bake. Run a fresh bake when actual receivers or occluders change.

## Where each fact lives

| Question | Authoritative inputs and interpretation |
| --- | --- |
| What is known about a place? | [Excavation records](../data/archaeology/) hold raw bibliography and place descriptions. [Survey files](../data/survey/) add phase decisions, source locators, geometry and limits. [The journal](../data/archaeology/work.json) tracks work separately. A submitted stage is a proposal until reviewed. |
| Which dates and identifications are disputed? | [Dated exclusions](../data/manifests/anachronisms_406bce.json), [monument references](../tools/monument-references.mjs), [scene findings](scene-reviews/) and the [architecture audit](ARCHITECTURE_AUDIT.md). A scene study pin marks a camera or modeled household. The objects it discusses may have been found elsewhere. |
| What fixes the origin and heights? | [Transform](../src/geo/enu.js), [terrain provenance](../data/history/terrain.json), [elevation audit](TERRAIN_EVIDENCE.md) and [modern comparison](MODERN_RUINS.md). Preserve the original datum, units, acquisition method, licence and file digest. |
| Where are the fixed points? | [Monument ties](../data/history/monument-ties.json) and [gate, wall, water and coast locks](../data/history/control-lock.json) store the exact published coordinates. The compiler checks the reference separately from the visible scene. |
| Where can people move? | [Fortification survey](FORTIFICATION_SURVEY.md), [street evidence](ROAD_EVIDENCE.md), [residential access](RESIDENTIAL_ACCESS.md) and [service routes](HOUSEHOLD_ROUTES.md). Trampled paths are estimates. The walking scene and 3D wall study have distinct circuits. |
| How does the port work? | [Attic coast and ports](ATTIC_COAST.md), [river courses](ATTIC_WATERS.md), [independent mesh comparisons](HYDROLOGY.md). Distinguish the city gates at Piraeus, three harbour basins and Phaleron's open roadstead. Verify all water crossings, working quays and dry viewpoints. |
| How were homes and workshops made? | [Domestic materials](DOMESTIC_MATERIALS.md), [Agora quarters](AGORA_QUARTERS.md), [western hills](WESTERN_HILLS.md), [fitted houses and catalogue](RECONSTRUCTION.md). Record the observed fabric separately from the restored courses, roof, timber, plaster and furnishings. |
| How was the city fed? | [Land, food and water](#land-food-and-water), [daily life](DAILY_LIFE.md), [ports](ATTIC_COAST.md). |
| What did things cost, what did the law say, what happened in which month? | [Facts for the story](life/HISTORY.md), [prices, coins and measures](life/PRICES.md), [clothes](life/WEAR.md). See [the life behind the story](#the-life-behind-the-story). |
| What does a visitor read at a place? | The ten place files in [src/data/learn](../src/data/learn/), one for each part of the city. See [what the visitor is told](#what-the-visitor-is-told). |
| How did people use the spaces? | [Daily life](DAILY_LIFE.md), [courtyard evidence](COURT_LIFE.md), [neighbourhood review](coordination/LIFE.md), [vegetation evidence](URBAN_FLORA.md). The proposed use of each infill lot stays outside the excavation record. |

The [compiler](../tools/history.mjs) joins these inputs by stable place ID. The generated register contains the rules, terrain manifest, exclusions, control list, sites and source index. Follow each site's source IDs within the same snapshot. Cite the URL, edition, page, plate or figure in subsequent work. Generated reference numbers can change with the source order.

## Coordinates and precision

The plan uses metres east along X, up along Y and **south along Z**. The project origin is 37.9715° N, 23.7267° E with reference elevation zero. Pass latitude then longitude to the local transform. Exchange GeoJSON as longitude then latitude. Keep the original place identifier. A local linearisation is used even at the coast. [Independent projection and terrain tests](HYDROLOGY.md) quantify its limitations.

| Atlas label | Permitted use |
| --- | --- |
| Published locality | Preserve the given coordinates and source exactly. Distinguish a representative site point, entrance, headland, modern landmark and centre of an ancient footprint. |
| Plan fit | Use the indicated transform, other control points, residuals and local offset. A room dimension can be secure while the block rotation remains provisional. |
| Approximate search area | Show the evidence in its neighbourhood. The radius is a working estimate. Never infer a parcel boundary or statistical confidence interval from it. |
| Scene hypothesis | This shows a model, view or comparison. It confers no independent historical authority. |
| No defensible position | Keep evidence available in search without a marker or navigation target. Record the missing control or dating evidence. |
| Measured | Reserved for verified survey coordinates. Require a registered primary source, locator, original coordinate system, transformation and residual. No current ancient site pin has this designation. |

The atlas shows a dashed displacement to the scene point where available. For example, the [Dipylon](Reconstruction.html#circuit-dipylon) comparison is about 7.2 m and the [Asklepieion](Reconstruction.html#monument-asclepieion) comparison is about 40.8 m. Those offsets measure disagreement between two positions. They cannot establish which physical part of a complex the published point denotes. Do not shift the whole sanctuary to erase the number.

**Terrain and scans.** Two modern Copernicus radar surface tiles supply the terrain. Resampling, grading, coastal edits and visible rock alter the surface. The EGM2008 source, zero scene sea plane and a configured but inactive −1.5 m sea-level offset must be distinguished. There is no ancient vertical tie. No LiDAR point cloud has been ingested. The survey descriptions for the Acropolis, Erechtheion and Hephaisteion and the edited drone model are leads. Before use, identify restored or modern fabric and verify scale, orientation and vertical and horizontal error against withheld control points. Reproduce saved grids with `pipeline/.venv/bin/python pipeline/verify_terrain.py`.

**Modern remains.** Run `node tools/ruin-comparison.mjs` to build the independent local layer from the hashed GIS cache. Compare with the dated GIS in a separate layer. Keep © OpenStreetMap contributors and the ODbL terms with the modern dataset. Preserve its original vertices, including open ends. A modern boundary may include a later addition, conservation work or a labelled precinct.

## Decisions that affect the design

- The [circuit study](Reconstruction.html#circuit-trace) interpolates between excavated sections. Its 60 vertices give about 6.12 km in plan. The older walking circuit is about 5.15 km. [Theocharaki's plan and phase discussion](https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=17) are the basis of the comparison. Do not force either line to match a perimeter estimate. Use **N → 3D wall study** to compare.
- The [Kephisos at Eleonas](Reconstruction.html#water-eleonas-crossing) is tied to a [published excavation locality](https://topostext.org/place/380237XEle). The approach stops near the channel. Moved bridge remains do not fix its exact original crossing. At the Great Drain, [Young's excavation](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=16) constrains the date of the later crossing. Leave the gap in the earlier route.
- The [Archaic temple of Dionysus](https://parthenonalive.culture.gov.gr/exhibit/sanctuary-dionysus-eleuthereus-archaic-temple) has a limestone base, poros above and two columns between the side walls. Its east-facing 8 × 13.5 m plan supersedes the later four-column reconstruction. The [later temple](https://parthenonalive.culture.gov.gr/exhibit/sanctuary-dionysus) is excluded. The earlier centre is still a fit.
- At [House C](Reconstruction.html#agora-industrial-c), a preserved brick corner constrains thickness. Compare the [published section](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=73) before choosing dimensions. Avoid copying a restored brick length, regular stone podium or continuous tiled floor to other houses.
- Keep the [north Agora water line](Reconstruction.html#agora-poikile-water), [adjacent rubble](Reconstruction.html#agora-poikile-rubble) and [trapezoidal building south of the Tholos](Reconstruction.html#agora-strategeion) distinct. The last has a disputed use. Neither its plan nor its proximity to the council proves it housed generals.

## Construction techniques, site grading & entrance stairs

Classical Athenian builders adapted structures to the hillsides of Attica through economical earthwork and masonry rather than floating buildings on tall artificial podiums. Use these rules alongside [Domestic materials](DOMESTIC_MATERIALS.md) and the live remediation plan in [Site grading and stairs](SITE_GRADING_AND_STAIRS.md):

1. **Cut-and-fill terracing beats tall free-standing basements.** Excavations in the Agora Industrial District ([Young, *Hesperia* 20, 1951](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=73)), the Areopagus north slope ([Thompson, *Hesperia* 28, 1959](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10)), and Olynthos show builders cutting into uphill marl or bedrock to create a level floor plane instead of importing heavy rubble fill to raise an entire house above its highest corner. Grade a **narrow working/drainage apron (~0.6–1.2 m)** around exterior walls, or split rooms across terrace levels on steep slopes such as Melite and Koile.
2. **Level bearing courses (*euthynteria*) and stepped precincts.** Monumental and votive superstructures begin on a **horizontal levelling course (*euthynteria*)**: delicate torus/scotia base mouldings stay level and intact above the highest corner while the buried dressed bed absorbs the downhill slope. Across sloped sanctuaries and paved courts (such as the Acropolis west court), overcome gradual grade changes with **levelled terraces separated by discrete step runs** rather than running inclined paving slabs obliquely through plinths or walls.
3. **Low stone socles, not residential podiums.** Ordinary *oikiai* used a low rubble or limestone **socle** (~0.45–0.80 m exposed on level ground, deeper only where retaining a cut or downhill face) to protect sun-dried mudbrick from splashback and rising damp. Multi-stepped formal podiums (*krepidoma*) belong to temples, stoas, and civic sanctuaries.
4. **Low doorway thresholds (typically 0–2 steps).** Primary street doorways opened onto heavy stone threshold blocks (*oudos* / *limen*) set **0.15–0.35 m** above local street drainage grade — rarely more than one or two steps up. Do not hoist an entire building footprint above `hMax` when a door-grade or mid-lot cut datum can serve the entrance safely.
5. **Flanked stairs (*parotids* / cheek walls) when ≥ 3 risers are unavoidable.** Where steep rock or retaining walls genuinely require three or more exterior steps (sanctuary approaches, Tripods retaining slopes, hillside lanes, service drops), flank exposed sides with stepped or raked **cheek walls (*parotids*)** or recess the treads into the wall/terrace return. Open-sided multi-step exterior flights are a construction hazard and should not appear in the 406 BCE reconstruction.
6. **Weathered edges, wear layering & corner litter (`D15`).** Reserve razor-sharp 90° arrises for monumental sacred marble (Parthenon, Erechtheion, Hephaisteion). Everyday stone, coping caps, curbs, plaster corners, and rough-sawn boards in any new or upgraded area must show chamfered/bevelled edges, edge chipping, concave junction grime/dust, per-instance variation, and selective corner litter (dry olive leaves, chips, straw, pebbles) along stair heels and kerbs.

*Reconstruction boundary:* Because the base terrain derives from modern 2.34 m / 4.69 m DEM grids, exact local cut-and-fill shapes and individual rubble courses remain interpretive hypotheses unless tied to a published bedrock section (as at House B/C). Keep the CPU surface (`atticaGround()`), rendered mesh, tile caches, and access routes synchronized whenever grading a local terrace.

## Living Museum Artifact Library (≤ 406 BCE, CC0 / Public Domain)

Athens 406 BCE uses a curated, museum-backed prop library so streets, sanctuaries, workshops, courtyards, and interiors draw from real ancient Greek artifacts rather than generic invented blocks. Browse the full interactive catalog in [ArtifactLibrary.html](ArtifactLibrary.html) (generated by `node tools/build-artifact-library.mjs` from [artifacts_catalog.json](../data/manifests/artifacts_catalog.json)).

### Library Inventory (`126` Verified Items, All `126` With 3D GLBs)

| Museum Source | Count | License / Provenance |
| --- | --- | --- |
| **Cleveland Museum of Art (CMA)** | `63` | CC0 1.0 Public Domain, Open Access API |
| **Art Institute of Chicago (AIC)** | `41` | CC0 Public Domain, Open Access API |
| **SMK – Royal Cast Collection** | `14` | Public Domain Mark 1.0 (`KAS*` casts, 3D scans in `external_assets/scans/`) |
| **The Metropolitan Museum of Art (Met)** | `8` | Public Domain (CC0), curated `/objects/{id}` items |

- **Size classes:** **`57` small** (`< 28 cm`), **`55` medium** (`28–65 cm`), **`14` large** (`≥ 65 cm`).
- **Top categories:** *kylix* (`19`), *amphora* (`16`), *sculpture* (`14`), *lekythos* (`12`), *head* (`11`), *vessel* (`10`), *krater* (`9`), *oinochoe* (`8`), *hydria* (`5`), *aryballos* (`3`), *figurine* (`3`), *plaque* (`3`), *pyxis* (`3`), *stamnos* (`3`), *antefix* (`2`), plus *helmet*, *altar*, *relief*, etc.
- **Showcase `v3` GLB props** (see [contact sheet](coordination/visuals/artifact-library-v3-contact-sheet-20261221.png)): `cma-148008` (*Hydria: Frontal Quadriga*, `43.2 cm`), `cma-109291` (*Black-Figure Amphora Type B*, `49.5 cm`), `cma-111527` (*Red-Figure Column Krater*, `56.5 cm`), `cma-156773` (*Band Skyphos*, `11 cm`), `cma-95291` (*Black-Figure Lekythos*, `27 cm`), `cma-108882` (*Antefix with Satyr Face*, `25 cm`).

### Instructions for Agents Using Library Items (`D18`)

1. **Preserve strict MIT repo hygiene.** Never commit downloaded photographs or `.glb` files. Photos live in `.gitignore`'d `external_assets/artifacts/photos/` and generated GLBs live in `external_assets/artifacts/models/` (plus existing SMK scans in `external_assets/scans/`). Commit only metadata updates to `data/manifests/artifacts_catalog.json` and rebuilt `docs/ArtifactLibrary.html`.
2. **Search, fetch, and build via the pipeline:**
   - Filter items in [ArtifactLibrary.html](ArtifactLibrary.html) by size (`small`/`medium`/`large`), district (`Agora`, `Acropolis`, `Tripods`, `Kerameikos`, `Piraeus`, `Domestic`, `Theatre`, `Sanctuary`), category, and museum, then click **Copy spec** for the exact `id`, `modelPath`, `photoTo3d`, and museum `record`.
   - Download missing CC0 reference photos: `python3 pipeline/fetch_artifact_photos.py --workers 10`
   - Build or rebuild real-world-scaled GLBs in headless Blender 5.3:
     `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P pipeline/build_artifact_models.py -- --ids <id...> [--preview]`
   - Regenerate the browser after catalog updates: `node tools/build-artifact-library.mjs`
3. **Preserve historical purity & provenance (`D02` / `D13`).** Every item added to `artifacts_catalog.json` must be dated `≤ 406 BCE` (or clearly flagged as an earlier Archaic survival) and keep its museum name, accession number, dimensions, CC0/Public Domain rights, and canonical `record` permalink. Placement inside Athens (e.g., placing a CMA *krater* on a Tripods courtyard table) must be treated as **conjectural** context rather than an excavated findspot.
4. **Use exact physical scale & grounding.** Always load artifacts at their recorded metre scale (`photoTo3d.heightM`), seat base rings flush on supporting furniture/paving/plinths with zero hover or interpenetration, and do not overwrite existing `external_assets/scans/*.glb` SMK cast scans (`method: "existing-3d-scan"`).

## Lost & Unlocated Places from Ancient Texts

Thirty-four ancient Athenian sites lack securely identified surviving ruins, split cleanly by epistemic tier (`D02` / `D13`):

- **`18` attested-unlocated** sites named directly in primary texts (≤ 406 BCE or describing earlier/5th-century institutions), including the **Prytaneion**, **Anakeion**, **Theseion** (distinct from the Hephaisteion), **Leokoreion**, **Stoa of the Herms**, **Pherrephattion**, **Boukoleion**, **Phreatto**, **Palladion**, **Delphinion**, **Eurysakeion**, **Kynosarges**, **Epilykeion**, **Thesmotheteion**, **Thesmophorion**, **Heros Iatros**, **Kodros/Neleus/Basile** (*IG* I³ 84, 418/7 BCE), and the **Semnai Theai**.
- **`16` hypothesized-conjectural** sites inferred from attested civic offices, late lexicographers, urban hydrology, or modern topographic hypotheses (*Agoranomeion*, *Metronomoi Pavilion*, *Poletai Auction Yard*, *Perischoinisma*, *Basileion*, *Archaia Agora*, *Kydathenaion Springhouse*, *Kuklos*, *Gynaikeia Agora*, *Archaic Ikria* ghost footprint, *Melite Hekataion*, *Kerameikos Clay-Settling Yard*, *Hieropoioi Court*, *Piraeus Deigma*, *Pentekoste Customs Wharf*, *Sitophylakes Grain Sheds*).

- **Registry & sources:** [lost_places_406bce.json](../data/manifests/lost_places_406bce.json) (every entry carries primary citations, `tier`, `wave` 1–4, status, approximate district, `conjectural` placement note, and linked `D18` artifact IDs).
- **4-Wave City Planner Plan:** [CITY_PLANNER_LOST_SITES_PLAN.md](CITY_PLANNER_LOST_SITES_PLAN.md) (zoning logic, terrain grading, bordered paving, and verification checklist).
- **Interactive browser:** [LostPlaces.html](LostPlaces.html) (rebuilt via `node tools/build-lost-places.mjs`, filterable by Tier and Wave).
- **Ready-to-place conjectural 3D kit:** [lost-places.js](../src/city/lost-places.js) (`buildLeokoreion()`, `buildStoaOfTheHerms()`, `buildPrytaneionHearth()`, `buildPhreattoDock()`), built with `RoundedBoxGeometry` (`D15`) and tagged `userData.conjectural = true` (`D13`). Never present any unlocated or hypothesized placement as `measured`.

## Land, food and water

The city of 406 BCE lived on sea-borne grain and on what grew close to its wall. The Spartans held Dekeleia from 413 BCE, so farmland farther out was unsafe (Thucydides 7.27–28). Each plot below stands on ground without a recorded building. Its place, size and plan are conjecture; what is done there follows the texts named in the source file.

| Place | Plan and sources | What a visitor sees |
| --- | --- | --- |
| Great olive orchard by the road to the Academy | [great-grove-plan.js](../src/world/great-grove-plan.js) | Old and young trees, a press house, a cistern, field walls; no harvest, since the olives are still green |
| Vineyard at the vintage | [vintage-plan.js](../src/world/vintage-plan.js) | Pickers, a treading floor, must carried to jars, grapes drying on mats, a watchman's platform |
| Three kitchen gardens inside the wall: two on the Eridanos, one below the public well by the theatre | [garden-plan.js](../src/world/garden-plan.js) | Beds and channels, gourds, beans, cabbages, a well with a sweep |
| Pasture, sheepfold and threshing floor east of the wall | [pasture-plan.js](../src/world/pasture-plan.js) | Sheep and goats near the wall, straw left from the early summer |
| Fruit orchard inside the western wall, behind Melite | [fruit-plan.js](../src/world/fruit-plan.js) | Fig, almond, pear and pomegranate behind a wattle fence, racks of drying figs |
| Thirteen old fields along the roads | [wayside-plan.js](../src/world/wayside-plan.js) | Low walls, stone heaps, a path to a shade tree, weeds of a dry summer |

All of them are entered in the [register of reserved ground](../src/data/reserved-ground.js), so houses, trees and grass keep clear. Plants come from the [plant library](PLANT_LIBRARY.md) (`D23`). A plant that Greece did not know in 406 BCE, such as bougainvillea, prickly pear, tomato, maize or orange, never grows here; dog rose, ivy, vine, bindweed and pomegranate give the colour instead.

## The register in numbers

Counted on 26 December 2026. A find is one entry of our register of excavations: a house, a workshop, a well, a cemetery or, in 150 cases, a stretch of street. Its fit says whether it can have stood or been in use in summer 406. `node tools/reconstruct.mjs check` prints the totals. They differ from the raw `fit` fields of the files, because eleven doubtful dates have been settled since in `data/survey` (`decision`).

| Part | Finds | Fit | Cannot be dated closely enough | Out |
| --- | ---: | ---: | ---: | ---: |
| [Agora](../data/archaeology/agora.json) | 72 | 49 | 15 | 8 |
| [East](../data/archaeology/east.json) | 68 | 25 | 31 | 12 |
| [Hills](../data/archaeology/hills.json) | 56 | 12 | 28 | 16 |
| [Roads](../data/archaeology/roads.json) | 100 | 30 | 63 | 7 |
| Together | 296 | 116 | 137 | 43 |

These are the finds we have registered, not all that are known. Say "296 excavated finds, each weighed against summer 406". Never say "every known dig". Finds that are out are kept with the reason, so that nobody builds them by mistake. For known places that the city leaves out, see `D35`, point 6, in the [decisions](coordination/DECISIONS.md).

## What the visitor is told

At a monument the game shows a thing to notice, what Lykos makes of it, and then the notes. Every note carries one of three marks, and the visitor sees it:

- **Attested**: an ancient text, an inscription or the remains say so. The source stands beside it.
- **Likely**: a reasonable step from the evidence, or the view of a named scholar.
- **Ours**: we had to choose. It says what we chose.

There are 777 such notes: 418 attested, 130 likely and 229 ours. Attested notes always name their source. Nineteen of the likely ones name none, because they are our own inference; where a scholar says it, name them. Whoever writes a new note gives it a mark, keeps the three apart, and never moves a note up a step because it sounds good. When the city changes, the notes that describe it change with it. What Lykos says aloud is his opinion and may be wrong; the notes may not.

## The life behind the story

The story runs from late summer 406 to spring 404. The city stays as it was in summer 406. Later events come as news, scenes and changes at single places. The dates below, with their sources, stand in [HISTORY.md](life/HISTORY.md), section 6; law and status are in section 3, houses in section 4. That file runs on to 403, the story does not.

| When | What the story leans on | Book |
| --- | --- | --- |
| August to about November 406 | Arginousai, the trial of the generals and the man on the meal tub (Xenophon, *Hellenika* 1.6 and 1.7); the freeing of the rowers (Aristophanes, *Frogs* 686-705) | One |
| Winter 406/5 | What a freed man may own and must prove, neighbours, a claim before the court; the old temple of Athena burns (*Hellenika* 1.6.1). **Disputed:** the sentence also names an eclipse of the moon, which points to spring 406. The story puts the fire in winter and says that the date is uncertain | Two |
| Winter to spring 405 | A comic chorus at the Lenaia; the *Frogs* won there early in 405 | Three |
| Spring to autumn 405 | Grain from over the sea, Aigospotamoi (*Hellenika* 2.1), the night the Paralos came in (2.2.3) | Four |
| Autumn 405 to spring 404 | The blockade, hunger, the decree of Patrokleides, the walls taken down (*Hellenika* 2.2; Andokides 1.73-79) | Five |

- **Invented:** Lykos, his neighbours, their houses and everything they say. The recorded events do not change, whatever the player does.
- **Marks.** The museum notes and the clothes use attested, likely and ours. `HISTORY.md` has a finer scale: attested, inferred, disputed, game choice, and (L) for evidence later than spring 404. Statements with † or ‡ rest on a passage nobody has opened yet. Open it before such a line becomes a label or the main point of a scene. The task is `history-passages`.
- **Money.** The unit is the obol, six to a drachma. Prices with a source and prices of our own are kept apart in [PRICES.md](life/PRICES.md).
- **Clothes.** 30 garments in `src/life/wear/catalogue.js`, each with a note on what is known, likely and ours.
- **Popular errors** to keep out are listed in `HISTORY.md`, section 9: pay for the Assembly in 406, chained galley slaves, jurors of 22, numbered hours, guides called *exegetai*.

**Herms.** 47 stand in the city, all listed in [herms.js](../src/data/herms.js): 36 are placed from that table, 11 belong to a street, a gate, a quarter or the theatre that brings its own. Six stand by roads in the manner of Hipparchos, with the place on one side and a maxim on the other. Three were broken in the night of 415 and mended, two came through it whole. The Greek on them is ours, except two maxims handed down as those of Hipparchos ([Plato], *Hipparchos* 229). That a man can travel by them is a game choice; the card of a stone does not say so yet.

## What enforcement covers

[Regression tests](../test/historical-register.test.mjs) deliberately introduce swapped axes, displaced controls, wrong phases, unsupported measurement claims, broken citations and undeclared LiDAR. Checks compare the live source, registry, GIS and embedded site data and verify every proposed service destination. A passing test establishes internal agreement. Source interpretation, actual geometry, path clearance, daylight, movement, material appearance and historical plausibility still require separate inspection. Record unresolved issues on the [board](coordination/README.md), including a reproduction and the missing evidence.
