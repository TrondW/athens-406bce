# Athens decisions and findings

These entries condense the owner's Athens directions through 17 December 2026. They are working instructions. A decision about how to depict Athens is never evidence about ancient Athens. The dates below identify the discussion or review. The [live board](Board.html) and [activity journal](events.json) hold assignments and verdicts.

## D01 · 12–17 December · What counts as progress

A visitor should be able to stop, turn around and keep walking without breaking the illusion. Prioritise warm, photographic detail, plausible use, visual depth and environmental storytelling. Start at the west approach to the Parthenon, then work through the [ordered locations](../../tools/city-scenes.mjs). Run specialists in parallel on independent work. Check transitions, unframed corners, slopes and interiors on foot. Extend the catalogue for newly exposed routes. A survey cursor reports coverage. It cannot award approval.

For each visual iteration verify the actual game in Chrome. Publish a fresh [field review tab](../visual-review/WORKFLOW.md) with matched progress images, motion, highlights, regressions, scorecard and the next defect. Use Blender as a reference. Keep the five-point field notes separate from the [two 9/10 scene reviews](../CITY_PLAN.md#acceptance). Demonstrate the requested standard against Assassin’s Creed Odyssey and GTA VI with comparable observed evidence. A reference supplies a quality target only. Do not import another game's assets or infer historical facts from it.

## D02 · 13–17 December · Historical default

The project chooses summer 406 BCE. Keep the [historical principles](../../data/history/principles.json), [phase decisions](HISTORY.md#H01) and [exclusions](../../data/manifests/anachronisms_406bce.json) ahead of inherited fantasy guidance. The archived Athenaion prompt, image references and old landmark checklist can inform composition. Their waterfalls, aqueducts, rotundas, later monuments and invented skyline do not control the historical city. Keep disputed visualisations opt-in, labelled and separately tested. Preserve the centered west stair on the standard Parthenon approach. The [optional earlier Chalkotheke](../CITY_PLAN.md#what-is-reconstructed) can change the flight. Neither route establishes ancient access.

## D03 · 13–17 December · Rendering contract

Use Three.js r185 and WebGL 2 as the baseline. Keep one deterministic scene definition for gameplay and offline lighting. Preserve seeded geometry, spatial batching, collision, worker-generated debris, original photographic texture work, GLSL detail, weathering and wetness. Maintain C++ BVH tracing with 768 samples per active texel and five diffuse bounces, lightmaps and directional probes. Test realtime sun, filtered shadows, SSAO, volumetric shafts, planar reflections, temporal accumulation, adaptive exposure, bloom, grading and optional WebGPU HDR. Apply grounded inertia, subtle head motion and lens distortion. See [measured capabilities and limits](RENDERING.md). Require 30 fps or better per view and walk leg at the specified reference size, aim for 60, and reject peaks above 100 ms. Identify the hardware, cold start, motion scale and renderer.

## D04 · 16–17 December · Architecture and inhabitants

People and animals may stay off for the architectural review. Preserve authored gameplay and saved progress. Revisit the inhabited experience separately with dialogue, work, gesture, traffic, audio and the song. Use precise profiles where monumental workmanship warrants them. Inspect domestic and utilitarian stone at arm’s length for hand-cut variation, believable construction and repaired edges. Retest distant silhouettes, thresholds and collision. See [life and use](LIFE.md) and [the cast research](../PEOPLE.md).

## D05 · 17 December · Location and evidence

Begin with walls, gates, streets, terrain, water, coastline and harbour connections. Fit blocks and plots to those constraints. Preserve verified coordinates and measurements at the accuracy their sources support. Record unresolved control conflicts. Keep unlocated evidence searchable. Selectable markers should open research, source locators, related sites, phase and precision. The [terrain audit](../TERRAIN_EVIDENCE.md) identifies modern radar data. There is no basis here for claiming a LiDAR reconstruction. A geographic match or photorealistic view cannot resolve a disputed date.

## D06 · 17 December · Urban life and botany

For every placement explain access, neighbours, inhabitants’ routines and service routes. Show work and commerce, modest and affluent households and industrial constraints without assigning an occupant's status from a plan alone. Check water, food, grain, baking, worship, deliveries, clothing care, washing, waste and privacy. Give plants a credible reason to thrive. Research each taxon, represent late summer, vary ages and growth, and document the species, habitat, source, asset and placement guidance for reuse. Have a botanical critic inspect the asset and the walk. See [court evidence](../COURT_LIFE.md) and [summer planting](../URBAN_FLORA.md).

## D07 · 17 December · Sharing and accountability

Use the existing Athens checkout and its existing origin. Keep reviewed work reproducible there. Preserve the licence boundaries in [attributions](../../ATTRIBUTIONS.md). Every task has a critic role. The coordinator appoints a distinct reviewer to examine proof. Reviewers can reject, return and reopen. The first catalogue audit found 566 stages. Survey integration changed that count within this review. Use the current scheduler. The [commissioning team](CRITICS.md) cannot approve its own work.

At setup, director integrated the system, archaeology wrote the historical index, city_life wrote the daily-life index and investigated path clearance, render checked rendering and bakes, review_audit reconciled acceptance rules and wrote the critic briefs, dashboard built the offline board and board_tests exercised the journal. The stewardship critic must be independent of those contributions.

## D08 · 18 December 2026 · Visual timeline

The project owner requested a newest-first [visual timeline](timeline.html) beside the [task board](Board.html). All agents, including delegated workers and critics, must [post milestones](README.md#visual-milestones) with one paragraph and a visual. This applies to every queue. The [timeline task](Board.html#timeline) covers the new workflow. Recheck [coordination](Board.html#coordination) after the guide and command changes. D01 and D07 still govern field evidence and independent decisions.

## D09 · 18 December 2026 · Visual-first tool-use loop and swarm orchestration

Following owner direction on AI-driven 3D quality loops and the live Chrome catch of a submerged armorer stall inside the Eridanos channel (`west-gates`, where headless capsule probes reported `Contacts: None`), all build and polish rounds operate under six orchestration rules:

1. **World bible & reference discipline first.** Consult [the historical bible](../HISTORICAL_BIBLE.md), [dated principles](../../data/history/principles.json), and district reference views before geometry or material edits. Scale everything in real metres with human eye-height checks and late-summer Mediterranean weathering. Preserve modular/procedural determinism across gameplay and offline bakes (`D03`).
2. **Tight render → inspect → fix-worst-3 → re-render loop.** In each visual round, capture up to 6 key views (plus motion walks via the [field workflow](../visual-review/WORKFLOW.md)), inspect renders 1:1 against the target brief, rank defects by player impact, fix the **worst 3 concrete issues**, re-capture **matched before/after** views (unique filenames, never overwriting prior evidence), and log results as timeline milestones (`D08`).
3. **Runtime-first root-cause diagnostics.** Before editing rendering, shader, water, or terrain code, isolate the exact root cause (e.g., frame-0 `sun.shadow.map` ordering in `gl-water.js` vs. Three.js r185 `setValueT1Array`) with read-only diagnostics so patches are minimal and preserve unrelated behavior.
4. **Disjoint parallel swarm ownership.** Coordinators spawn specialist workers with explicit non-overlapping write sets, a read-only diagnostic lane for uncertain bugs, one exclusive live Chrome capture slot at a time, and one distinct critic lane. Never claim another owner's task or silently alter shared geographic/historical alignments (`src/city/athens_master_plan.js`, `src/world/*`, `data/archaeology/*`) without source evidence and owner direction.
5. **SHA-256 drift & downstream handoff checks.** Record before/after short SHA-256 fingerprints for every edited shared file in the milestone/report and flag downstream tasks whose input manifests drift (e.g., `src/core/collision_world.js`, `src/city/market-pitches.js`, `src/city/athens_living_props.js`).
6. **Exposed harness & early performance budget.** Keep deterministic test routes, zero-error console assertions (`GL_INVALID_OPERATION`, 404s, shader warnings), `__ATHENS` state getters (pose, grounding, renderer, hour, counts), and frame-time checks (`≥ 30 FPS`, peaks `≤ 100 ms` per `D03`) inside every capture script. Flag any hitch (`> 100 ms`) or missing telemetry getter as an open follow-up.

## D10 · Finish one route before widening

**21 December 2026. Origin: project owner, who approved the plan in the [quality audit](../QUALITY_AUDIT_20261221.md).** Affects `coordination`, `relief`, `light`, `planting`, `pacing`, `inhabited`, `lanes`, `civic`, the Propylaia, Hephaisteion, market and Pnyx scenes, and the whole excavation queue.

1. **Priority.** Bring the walk from the Street of the Tripods to the Agora to final quality before widening to other districts.
2. **Paused.** No new claims on excavation stages or alley work (`lanes`). Finish or safely park the edit in hand, leave a note and stop. Ownership, evidence, holds and verdicts are preserved. A pause is neither a release nor an approval.
3. **First step.** Owners of uncommitted source edits get their affected tests passing, then commit only their own files. No bulk staging. No push or deployment is authorised here.
4. **Lanes.** A: period corrections, then ground and trees. B: baked light, Agora then Pnyx. C: build and load size, then people. An agent takes a lane by claiming its tasks. Files stay disjoint between lanes.
5. **Period corrections need a cited primary source** before geometry changes: the Propylaia approach (ramp or stair), the Acropolis plant urns, the Hephaisteion stair and its capitals.
6. **Review for this route.** One before/after pair and one independent review per change, using fixed cameras. After two returns, the owner decides. Block on a wrong period, a broken walk, console errors, failing tests or a clear visual regression. Log everything else.

This narrows D09's round-by-round reporting for this route. Independent review, historical rules (D02), the WebGL 2 baseline (D03) and disjoint ownership (D09) still apply. Scene acceptance criteria are unchanged.

## D11 · Auditor builds the lanes, other agents take the pickup list

**21 December 2026. Origin: project owner.** Replaces item 4 of D10. The rest of D10 stands.

1. **`auditor` does all three lanes:** `slice-loading`, `slice-period`, `slice-light`, `slice-ground` and `slice-people`.
2. **Other agents pick up, in this order:** `land-local-work`, `slice-sources`, `slice-props`, `slice-walk`, `people-reference`, `storage-inventory`. One agent per task. Then review `auditor` submissions, since the author cannot.
3. **Files reserved by `auditor`:** `src/materials/pbr_textures.js`, `src/core/gl-irradiance.js`, `src/core/gl-engine.js`, `src/data/irradiance/`, `pipeline/bake-irradiance.mjs`, `src/world/athens_sculptures.js`, `src/world/athens_monuments.js`, `src/world/athens_flora.js`, `src/living/crowds.js`, `src/world/summit-votives.js`, `src/arch/hephaisteion.js`, `src/data/web-surfaces.js`, `pipeline/bake-agora-light.mjs`, `pipeline/web_surfaces.py`, `src/core/gl-sky.js`, `src/core/webgpu_sky.js`, `pipeline/build_people.py`, `pipeline/people-study.html`, `pipeline/greek_dress.py`, `pipeline/pack_dress.py`, `pipeline/greek_kit.py`, `pipeline/greek_hair.py`, `pipeline/people_fix.py`, `src/living/greek-dress.js`, `src/living/people-lod.js` and `src/athens_main.js`. If you have an uncommitted edit in one of these, commit it through `land-local-work` first.

## D12 · Existing tasks merged, narrowed, paused and split

**21 December 2026. Origin: project owner**, approving the task audit. Posted by `auditor`. D10 and D11 stand. IDs, owners, evidence and verdicts are all kept.

1. **Merged:** `relief` into `land-local-work`. `planting`, `olive-model` and `botanical-library` into `vegetation`, which waits for `slice-ground`. `flora` finishes the open `planting` pass first. Do not start new work under a merged ID.
2. **Narrowed:** `light` excludes the Agora. `pacing` covers hitches after loading. Startup shader compilation moves to `slice-loading`.
3. **Paused until the Tripods to Agora route is accepted:** `lanes`, `services`, `houses` and `coverage`. Owners keep them. Park open edits and leave a note.
4. **Split:** `masonry` adds `masonry-fronts` and `masonry-lod`. `optics` adds `optics-water` and `optics-temporal`. `inhabited` adds `inhabited-song` and `inhabited-life`. New parts are P2, after the D11 pickup list. Owners of the original tasks count as contributors and cannot review them.
5. **Loosened:** `city-verdict` waits for the listed project tasks and all scenes. It no longer waits for paused or merged tasks, desk tasks or excavation stages. New project tasks must be added to its list by hand.

## D13 · Period-appropriate creative license for evident gaps

**21 December 2026. Origin: project owner.** Supplements `D02` and `D09`. Does not override `D02` historical exclusions, cited measurements, or `D11` file reservations.

1. **Principle.** When the excavation record is silent or a reused/generated asset leaves an implausible gap (a hovering pose, missing furniture, barren corner, or unclad architectural transition), use informed creative license to supply the most plausible late-5th-century BCE detail rather than shipping a visibly broken or sterile scene. Label conjectural additions plainly in task notes and registers so evidence and restoration stay distinct.
2. **Case in point — `seatedHestia` (Acropolis south sanctuary plinth `[-56, -26]`).** A seated bronze goddess cannot hover above a bare flat stone plinth with a severed right forearm (the current `citizen_seated_hestia.glb` citizen asset has no seat geometry and is missing its right forearm). The most plausible, historically grounded fix is to **keep Hestia seated on a fitted cast-bronze or marble *diphros* (four-legged stool with turned legs) or *thronos* integrated onto the plinth, with a complete draped *chiton* and repaired right forearm** (e.g., holding a libation *phiale* or resting on the knee). Swapping to a standing scan (`kore` / `athenaLemnia`) is acceptable only as a temporary fallback if the forearm cannot be repaired quickly.
3. **Ownership under `D11`.** Because `src/world/athens_sculptures.js` and `src/world/summit-votives.js` are reserved by `auditor`, `auditor` executes the `seatedHestia` *diphros*/*thronos* fix in `slice-people` / `slice-period`.

## D14 · Proceed with ground while lighting is corrected

**21 December 2026. Origin: project owner after the second D10 return.** The owner allows `auditor` to proceed with `slice-ground` while resolving both open `slice-light` findings. Remove only the lighting prerequisite from ground in [tasks.json](tasks.json). D11 ownership and file reservations stand. D12 still requires `slice-ground` before `vegetation`.

The [second lighting review](lightcritic76-recheck.md) verified the revised spacing and timing. Keep `slice-light` open. Reconcile the city field with current geometry and archive the revised matched morning and afternoon pairs including 09:00. Recheck the input fingerprints after ground edits, then return the evidence to the independent rendering critic. The [route findings](walk76.md) remain open for the required repeat walk.

## D15 · Weathered edges, wear layering & corner litter for non-sacred fabric

**21 December 2026. Origin: project owner.** Supplements `D09` and `D13`. Keeps precision sacred temple mouldings (`isFineMarbleMat`: Parthenon, Erechtheion, Hephaisteion) crisp and untouched.

1. **Requirement for all new areas.** Everyday stone blocks, coping slabs, curbs, parapet caps, rough-sawn timber boards, beams, and plastered corners must **not** ship as razor-sharp 90° untextured boxes. Apply:
   - chamfered/bevelled edges (`boxC` chamfers or rounded bevel shader nodes) and slight hand-dressed asymmetry;
   - layered world-space wear (edge bleaching, corner chipping, dust/grime in concave junctions, subtle per-instance tint variance);
   - deterministic corner litter (dry olive leaves, stone chips, straw, loose pebbles) tucked selectively along concave stair heels, kerbs, and wall bases.
2. **Global shader baseline.** `src/materials/marble.js` (`applyRealTimeWeathering` parameters) sets elevated `boxBevelRadius`, `boxBevelStrength`, `boxRimStrength`, `boxChipStrength`, and `boxGrimeStrength` on everyday stone, plaster, flagstone, terracotta, and timber while preserving fine temple marble precision.
3. **Citywide rollout.** Tracked by task `weathered-edges` (P2, critic: `construction`).

## D16 · Ground, plants and small objects around the Agora and the Parthenon

**21 December 2026. Origin: project owner.** Supplements D06, D13 and D15. Affects `slice-ground`, `slice-props`, `vegetation`, the market, Hephaisteion and Parthenon scenes.

1. **The owner's finding.** Bare dirt and one bland ground cover are heavily overused and make the whole city feel fake. Plants are underused.
2. **Two places come first:** the area around the Parthenon and the Agora. Both have to be convincing at walking height.
3. **Ground must change with use and place.** Trodden routes, drains, shade, wall feet, exposed bedrock and neglected edges must not share one surface.
4. **Plants need a reason to grow where they stand** and must fit late summer. D02 still excludes later planting such as the Hellenistic Hephaisteion garden.
5. **Widen the kit of small eye-level objects** a great deal, with several worn versions each. Evidence or a conjecture label is still required.
6. **Lane.** `auditor` does this within `slice-ground`. Keeping an area clear of plants now needs a stated reason, such as a doorway, a route or a sightline that matters.

## D17 · Every paved area ends in a cut, bordered edge

**21 December 2026. Origin: project owner.** Supplements D16. Affects every paved court, terrace, walk and street, in all lanes.

1. **Never leave a ragged edge.** Paving must not end in steps, broken slab ends or slivers. Whole slabs fill the middle, cut slabs meet a continuous border row, and the border follows the outline.
2. **Use the shared builder** `pavedCourt` in `src/world/paved-court.js`. Follow neighbouring kerbs, bases and rock-cut steps when choosing an outline.
3. **Test it.** `test/summit-paving.test.mjs` shows the required checks: covered once, continuous border, no steps, no slivers.
4. **Pattern.** Use a plain dressed border outdoors. The research found no evidence for meanders or inlay on outdoor paving in this period. Those belong to indoor pebble floors. See [PAVING78.md](PAVING78.md). The extent of the summit flagstones remains conjecture.

## D18 · Living Museum Artifact Library for city props

**21 December 2026. Origin: project owner.** Supplements D02, D13 and D16. Affects all agents placing small, medium or large ancient Greek props in streets, sanctuaries, workshops and interiors.

1. **Canonical catalog.** Select museum-referenced props from [artifacts_catalog.json](../../data/manifests/artifacts_catalog.json) (`126` verified CC0/Public Domain items dated ≤ 406 BCE: CMA `63`, AIC `41`, SMK `14` large casts, Met `8`; `57` small, `55` medium, `14` large). Browse and copy specs via [ArtifactLibrary.html](../ArtifactLibrary.html).
2. **Photo-to-3D pipeline.** When only museum photographs exist, generate real-world-scaled GLBs (`56`-segment lathe vessels with Attic clearcoat sheen, raised fillet collars, flattened NURBS strap handles, or planar-UV relief slabs/lamps) using headless Blender 5.3 via `pipeline/build_artifact_models.py`. Download CC0 photos with `pipeline/fetch_artifact_photos.py`.
3. **MIT hygiene & provenance.** Keep downloaded photos and `.glb` files in `.gitignore`'d `external_assets/artifacts/` (never commit binaries). Preserve every item's museum accession number, date, CC0 rights, and `record` URL. Treat placement inside Athens as conjectural context unless backed by an excavated findspot. Do not overwrite SMK 3D scans (`method: "existing-3d-scan"`).

## Adding a decision

Append the next D number, date, origin, affected IDs, exact scope and reason. Link the source, test or review and the tasks to reopen. Identify any superseded ID and preserve what is still valid. Put measurements in the primary register and dated experiments in their own report. Keep active assignments and verdicts in the journal.
