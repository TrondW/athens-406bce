# Athens historical findings and conflicts

Use the H numbers in briefs, reviews and handoffs. This log connects the [project principles](../../data/history/principles.json) to evidence and model decisions. Keep the primary observations in the registers below. Last cross-check on 2026-12-17. Recheck the live files before acting on a discrepancy.

Use the [historical register compiler](../../tools/history.mjs) to check the combined evidence. Read `data/history/athens.json` by record ID and `docs/Athens.geojson` for mapped features. Records without geometry remain in the catalogue. Coordinate `node tools/history.mjs --write` with the register editor after updating primary sources. Review the generated diff. Missing inputs or a failed check keep dependent work open.

## How to read a claim

Use the [architectural audit](../ARCHITECTURE_AUDIT.md) vocabulary. **Documented** requires a measured feature or dated description with a locator. **Reconstructed** identifies a published interpretation. **Interpretive** describes a choice for this world. **Open** flags a question to resolve or bound. Rate the date, location, form and use separately. A securely located foundation can have an uncertain phase or an entirely hypothetical roof.

<a id="H01"></a>

### H01 · Time and exclusions

**Project decision.** Model summer 406 BCE, astronomical year −405. The [world manifest](../../data/manifests/world_config.json) and [solar model](../../src/geo/ephemeris.js) choose August 12 at 09:30 local solar time as a lighting preset. Keep the exact festival day and identification separate from the year unless supported by a dated source.

Apply the [exclusion list](../../data/manifests/anachronisms_406bce.json) before choosing a reference. Preserve the Phase I Pnyx, the unfinished Olympieion, the timber and earth theatre and the open Agora. Omit the later stone theatre, Attalos, Pompeion, later cross-wall and Roman enlargements. Treat suggested replacements, capacities and furnishings as hypotheses subject to the local evidence. Compare the [monument registry](../../src/data/monuments_406bce.js) with the dated audit and the location's [review](../scene-reviews/).

<a id="H02"></a>

### H02 · Coordinates and terrain

**Project convention.** Use [enu.js](../../src/geo/enu.js) with WGS84 latitude then longitude, anchored at 37.9715° N, 23.7267° E. World metres run east along X, up along Y and south along Z. Store plan points as [X, Z]. Export GeoJSON in longitude, latitude order. Retain the original CRS, vertical datum, units and transformation for each new source. The zero elevation in the transform is a reference. It does not put the temple at sea level.

**Model limit.** The [terrain record](../../data/history/terrain.json) identifies a modern Copernicus GLO-30 radar surface with EGM2008 heights, no ingested LiDAR and no ancient vertical tie. The scene uses sea level zero. The configured −1.5 m offset is unapplied. Do not subtract it when importing a point. The [terrain builder](../../pipeline/build_athens_terrain.py) conditions the surface and the [loader](../../src/world/athens_heightfield.js) makes further cuts. Neither a dense mesh nor the “exact” wording in the [look guide](../LOOKDEV_BIBLE.md) establishes surveyed ancient relief. A LiDAR claim needs an identifiable dataset, acquisition date, rights, resolution, reference frame and a traceable processing chain. Keep raw scans outside Git per [asset rules](../../ATTRIBUTIONS.md).

<a id="H03"></a>

### H03 · Location controls

**Reconstructed.** [Monument ties](../../data/history/monument-ties.json) compare scene positions to published localities. Treat offset limits as checks for drift. A site point cannot fix a wall corner. The [Agora fits](../ROAD_EVIDENCE.md#local-registration-experiment-for-the-agora) give held-out RMS differences of 5.53 m and 5.15 m. The proposed eastward correction at South Stoa I changes sign between plans. Do not force a street-width adjustment from this evidence alone.

Keep [Agora geometry](../../data/survey/agora.json) and [Western Hills geometry](../../data/survey/hills.json) with their stated precision, uncertainty and original locators. Compare [Agora registration](../../tools/map-registration.mjs) and [Western Hills registration](../../tools/western-hills.mjs) independently. Preserve fit and withheld controls, orientation, scale and residuals. Repeated readings of related plans can share errors. The [Agora generator](../../tools/agora-survey.mjs) writes the register when run directly. Coordinate that edit with the survey owner.

<a id="H04"></a>

### H04 · Building phases and access

**Mixed evidence.** Start with the find ID in [Agora](../../data/archaeology/agora.json), [eastern and outer districts](../../data/archaeology/east.json), [Western Hills](../../data/archaeology/hills.json) or [roads](../../data/archaeology/roads.json). A record may describe a phase, a whole block or an exposure. Never sum records as unique houses. The [reconstruction queue](../../tools/reconstruct.mjs) permits dating work on uncertain records, excludes out-of-period construction and stops contexts after planning. A compatible date still requires location, plan, build and independent review for a building.

Follow [street evidence](../ROAD_EVIDENCE.md) from an attested edge to a frontage and then to the door. Preserve public shop access, screened courts, shared boundaries, slope, drainage and grade changes. Check [Houses C and D](../INDUSTRIAL_HOUSES.md), the [Areopagus block](../RECONSTRUCTION.md) and [material sections](../DOMESTIC_MATERIALS.md) before extrapolating. Keep the fourth-century cart bridge out of the industrial crossing. Generated wear and rear access routes are interpretations. Recompute [residential access](../../pipeline/residential-paths.mjs) after layout edits and walk the actual route. Published counts in older reports describe earlier layouts.

<a id="H05"></a>

### H05 · Defences and sea routes

**Open registration.** The [comparison layer](../../src/geo/fortification-survey.js) measures about 6.09 km with 13 proposed gates. The [walking plan](../../src/city/athens_master_plan.js) initially measured about 5.15 km with nine. The [published estimate and residuals](../FORTIFICATION_SURVEY.md) explain why stretching either ring to 6.4 km would create false precision. Reconcile each sector with dated masonry, road axes, gate courts, collision, parcels and access. Avoid assuming regular towers or a complete wet moat. Separate the [Long Wall ties](../../src/geo/port-roads.js) from the provisional city attachments and the uncertain Phaleric line. Keep the three Piraeus harbours distinct from Phaleron in the [coastal model](../../src/geo/attic-coast.js).

<a id="H06"></a>

### H06 · Water and the Sacred Gate

**Interpretive flow.** [Attic waters](../ATTIC_WATERS.md) distinguishes excavated beds, later markers, inferred reaches and summer runoff. Follow [channel controls](../../src/geo/attic-waters.js) before planting, moving a crossing or adding a water source. Private vessels and local drains give no warrant for a universal piped system.

**Open registration.** The [Z2 study](../KERAMEIKOS_Z.md) describes a former bank-order conflict. The [current reach](../../src/city/sacred-reach.js) and [court tests](../../test/kerameikos-courts.test.mjs) put the early road southwest of the main channel. Compare the [current house origin](../../src/city/kerameikos-z.js) and the live gate together before moving anything. Knigge's Beilage 4, the phase of channel repairs and common control points remain essential to a measured fit. Record uncertainties even when walking clearance passes.

<a id="H07"></a>

### H07 · Monument review

**18 December 2026 · locality.** The [Athena period study](ATHENA-PERIOD.md) separates the fitted seat above the palm from a possible prop below the arm. Both Parthenon findings remain open.

**Open.** Read [Parthenon findings](../scene-reviews/parthenon.json) and [sanctuary evidence](../SANCTUARY_EVIDENCE.md) for the substitute casts, headdress, left arm, serpent and possible support for Nike. Distinguish the measured floor tooling from an inferred rim and optional water. Check the east sill, fifth bay and side aisles with current lighting and collision. Cross-check the [remaining architectural flags](../ARCHITECTURE_AUDIT.md#remaining-flags) against each live review, particularly the Tholos interior, Zeus Stoa details, Southeast Fountain, Eponymous Heroes and Hephaisteion figures. Reopen any unresolved mismatch. A reviewed exterior grants no approval for a conjectural interior.

### H08 · Survey extensions

Check the [Western Hills study](../WESTERN_HILLS.md) and [coastal reconstruction](../ATTIC_COAST.md) against the corresponding [survey records](../../data/survey/) and [terrain audit](../TERRAIN_EVIDENCE.md). Map coverage includes scene viewpoints, model estimates and source localities. Count precision classes separately before reporting coverage. An archaeological review can remain open even where a marker is displayed.

## Maintaining an entry

1. Amend the relevant source register with the publication, URL, page or plate, observed evidence, period, limitations and alternatives. Preserve contested readings. Link the changed record ID, prior decision and affected scenes in the task handoff.
2. Update the corresponding H entry when guidance changes. Add a dated entry with the next unused H number for a new topic. Keep model choices explicit. Never reuse a retired number.
3. Use the [archaeology journal](../../data/archaeology/work.json) through the [documented commands](../RECONSTRUCTION.md#managing-the-reconstruction). Source changes can make prior stages stale. Mesh-only changes also require a fresh independent walk even if the journal reports no stale records.
4. Run the applicable checks from the repository root. Read the history report for open flags even when it exits successfully. Inspect changed routes from both directions at walking height in two lighting conditions. Record the evidence and any unresolved objections in the scene review before requesting acceptance.

```sh
npm run reconstruct -- check
node tools/history.mjs
node tools/city-history.mjs
node tools/map-registration.mjs
node tools/western-hills.mjs
node --test --test-concurrency=2 test/reconstruction.test.mjs test/city-history.test.mjs test/fortification-survey.test.mjs test/attic-waters.test.mjs test/household-water.test.mjs
node --test --test-concurrency=2 test/kerameikos-courts.test.mjs test/kerameikos-z.test.mjs test/sacred-way.test.mjs test/peiraic-street.test.mjs test/residential-paths.test.mjs
```
