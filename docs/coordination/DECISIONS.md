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

## D19 · The city is planned: known places first, streets next, then level ground and houses

**21 December 2026. Origin: project owner.** Supersedes hand-fitting single houses and props in the residential quarters. Affects every lane that places something in the city.

1. **The owner's finding.** Houses, stalls and monuments looked scattered, slopes cut through the feet of buildings, and main streets were dirt.
2. **Order of planning.** Known monuments, gates, walls and registered streets stay where the registers put them. Invented side streets, blocks, plots, squares and gardens fill the ground between. `src/city/city-plan.js` holds the plan. Its invented parts are conjecture and must be labelled so.
3. **Level first.** `src/world/city-grading.js` levels streets and plots before anything is built. Steep lanes become broad stone steps, and beds on a slope stand behind dry-stone terrace walls. A cart street keeps a cobbled ramp beside its steps.
4. **Stone streets.** Streets 3.4 m wide or more are cobbled between cut kerbs. Narrower lanes have gravel between kerbs. The Athenian parallels are metalled gravel and cobble. No street of large slabs is known by 406.
5. **Do not hand-place on a scattered plot.** Add to the plan, or test against `publicPlaces()` and `cityPlan()`. `?plan=old` shows the former layout for comparison only.
6. **Checks.** `test/city-plan.test.mjs` covers overlaps, street access, buried or hanging walls, steps, squares and water.

## D20 · Limewashed and painted streets, with flowers

**21 December 2026. Origin: project owner.** Supplements D16. Affects house finishes, yard walls and planting in the planned quarters.

1. **The owner's finding.** Houses were one dull brown. The owner wants white, colour and flowering streets, as in the Plaka today.
2. **Finish.** About half the planned houses are limewashed. The others take ochre, rose, red earth, blue-grey or green washes, with painted doors and shutters. The colours, their mix and how common they were are **artistic licence**: no exterior sample gives a citywide palette.
3. **Flowers.** Climbers on yard walls and over lanes, pots at doors, oleander and pomegranate in squares. The kinds grow in the Aegean. Their number and their late-August bloom are licence.
4. **No bougainvillea.** It is South American and unknown in Europe before the eighteenth century, so D02 excludes it. A magenta everlasting pea on the same walls gives a similar effect.

## D21 · Lost and unlocated places stand where the plan has room for them

**21 December 2026. Origin: project owner.** Supplements D13, D18 and D19. Affects every lane that uses [CITY_PLANNER_LOST_SITES_PLAN.md](../CITY_PLANNER_LOST_SITES_PLAN.md) or `data/manifests/lost_places_406bce.json`.

1. **Use the research, not its coordinates.** The document's sources are useful. Its positions do not fit this model's map: the Agora group would land on the north slope of the Acropolis, and two harbour sites under water. `src/city/lost-sites.js` holds the positions in use, each worked out from the named neighbours in the sources.
2. **Twenty places are built**, all conjectural in position and plan, and tagged `conjectural` with their `lostPlaceId`. The others are listed in `notBuilt` with a reason. See [LOSTSITES81.md](LOSTSITES81.md).
3. **Add a site there**, not with the stand-alone builders in `src/city/lost-places.js`. The plan then clears the plot, levels it, opens its gate and keeps trees, stalls and boulders off it.
4. **Agora stalls stand in rows** by trade, back to back, with an aisle before every counter (`marketRows` in `market-pitches.js`). The grouping by trade is attested in comedy. Which trade stood where is conjecture.
5. **Checks.** `test/lost-sites.test.mjs`.

## D22 · The ways round the Acropolis are levelled

**21 December 2026. Origin: project owner.** Supplements D17 and D19. Affects the summit, the last stretch of the Panathenaic Way, the ring road, the south walk and the foot of the Propylaea ramp.

1. **The owner's finding.** Roads round the rock rolled over mounds. Builders would have cut and filled first.
2. **Summit.** `levelSummit` in `src/world/way-grading.js` brings the whole top down to the terrace already cut round the Parthenon, with a slight swell.
3. **Ways.** `gradeWay` gives each way one steady climb and lays it level from side to side. A cut gets its full width. A fill stops short where a parapet holds it.
4. **Forecourt.** The Way, both arms of the ring road and the ramp now meet on one paved court at 121.4 m. No forecourt of this size or outline is attested. It is **conjectural**, and its mesh is tagged so. The two side openings in the ramp walls and the 77-step descent beside the ramp were our own earlier inventions and are gone.
5. **Known levels stay.** The Parthenon, Erechtheion and Propylaea keep their floors. Seeded houses choose sites from `naturalHeightAt`, the ground before this work, so they do not move.
6. **Checks.** `test/propylaea.test.mjs` walks all three arms on to the court and up the ramp. `peripatos`, `peripatos-north` and `summit-court` cover the rest.

## D23 · One plant library, kept by botany

**21 December 2026. Origin: project owner.** Supplements D20. Affects every plant, tree, crop and cut stem.

1. **One library.** `src/plants/library.js` lists every form the city draws and the file that makes it. `species.js` holds shared colours and leaf outlines, `scans.js` the scanned trees and `curtains.js` the hanging vine and ivy.
2. **Ownership.** The holder of the `vegetation` task owns form and look. The owners of streets, gardens and stalls own position. Neither edits the other's files without a note on the board.
3. **New plants join the library** before they are placed.
4. **Checks.** `test/plant-models.test.mjs` changes a species' colours and confirms that its models follow. It also fails on plant models outside the library. `tools/plant-study.mjs` photographs all of them.
5. **Brief.** See [the plant library](../PLANT_LIBRARY.md).

## D24 · Stevens 1936 fixes positions on the western Acropolis

**21 December 2026. Origin: project owner.** Supplements D02 and D22. Affects the Propylaea, Nike temple, Promachos, Brauroneion, circuit walls and every object in the entrance court.

1. **Check against it.** Before placing or changing anything between the Propylaea and the Parthenon, read [the comparison with Stevens](ACROPOLIS-STEVENS.md) and the page it cites.
2. **Positions.** His rock cuttings and foundations outrank our earlier coordinates. His restorations stay labelled as reconstructions.
3. **Date.** He draws the court over several centuries. Keep D02: leave out what came after 406.
4. **No more scattering.** Do not add statues, urns or stelai to the court at free positions.
5. **Sources.** The owner keeps primary sources in a [Gemini Notebook](https://notebook.google.com/notebook/df6847c5-dec5-47a6-a216-598451b4962d). Add each new source there with `python3 tools/notebook-sources.py add URL "Title"`.

## D25 · No Roman staircases on the climbs

**21 December 2026. Origin: auditor, under the owner's request to check against primary sources.** Supplements D02, D22 and D24. Affects the Propylaea, the east slope of the Hephaisteion and every monumental outdoor stair.

1. **Propylaea.** The marble stair in front of the gate dates from Claudius, 41–54 CE. It is replaced by one broad ramp, 21.2 m wide (`src/arch/western-ramp.js`). Width and line follow Hollinshead 2015, p. 47. The road surface, cleats and parapets are **conjectural**.
2. **Hephaisteion.** The axial flight down to the market is later than the mid-first century CE (D. B. Thompson, *Hesperia* 6 (1937), p. 400). It gives way to an informal earth climb.
3. **Evidence.** [Two climbs from the city](sources76-access.md).
4. **Rule.** Date a stair before building it. The steps of a temple's own base are not affected.

## D26 · Public stonework, the temple hill and the Painted Stoa

**22 December 2026. Origin: auditor, under the owner's request for craft detail.** Supplements D15 and D25. Affects public buildings in poros and limestone, the hill of the Hephaisteion and the Stoa Poikile.

1. **Coursed walls.** Flat walls of public poros and limestone buildings show squared blocks in staggered courses 0.48 m high, with their own tone and grain (`src/materials/wall-courses.js`). Poros columns and walls carry a thin lime coat. Both are common practice of the period. Block sizes and the coat on any one building are **conjectural**. A surveyed course height for a building replaces ours.
2. **Temple hill.** The Hephaisteion stands on an earth-banked crown with a worn path. The raised podium, paved apron, kerb and carved altar had no source and are gone. Thompson puts the levelling of the hilltop in the early third century BCE, so our level crown is **conjectural**. It corrects "informal earth climb" in D25 only by giving it a line.
3. **Painted Stoa.** Four boards follow Pausanias 1.15 in subject and order: Oinoe, the Amazons, Troy taken, Marathon. Composition, poses, names beside most figures and sizes are **conjectural**. Laodike among the Trojan women is attested by Plutarch, *Cimon* 4. Miltiades carries no name, after Aeschines 3.186. Shields taken from Skione hang in clean bronze, those said to be from Sphakteria are black with pitch.
4. **Repainting.** Edit `pipeline/stoa-paintings-scenes.js` and run `node pipeline/stoa-paintings.mjs`. Do not retouch the WebP files.
5. **Checks.** `test/wall-courses.test.mjs`, `test/hephaisteion.test.mjs`.

## D27 · The council houses, Tholos and Great Drain follow the excavation reports

**22 December 2026. Origin: auditor, under the owner's request to build from the digs.** Supplements D02, D24 and D26. Affects the west side of the Agora.

1. **Sources.** Thompson, *Hesperia* Suppl. 4 (1940) and 6 (1937), and *Agora* XIV (1972). The findings and their page numbers are in [the evidence table](COUNCIL-EVIDENCE-20261222.md).
2. **Tholos.** A hall to walk into, level with its yard, with six unfluted columns, a clay floor and a steep roof of diamond tiles. The stepped podium, radial ribs, gilt finial and raised kitchen stair had no source and are gone. Heights, windows, timbers, furniture and the north service door are **conjectural**. The north yard wall is drawn moved, though the source links the move both to the newer council house (p. 87) and to a later kitchen (p. 78).
3. **Council houses.** Both are placed from Suppl. 4, fig. 62, checked on *Agora* XIV, pl. 5. The old hall moves 10 m south-east, the new one 8 m east. The modern map outline belongs to the later Metroon, so do not return to it.
4. **New council house.** Three courses of grey ashlar with rough centres. The height of the stone and everything above it are **conjectural**. Its interior stays closed, so the 1.50 m thickness of the lower wall does not show. Both halls use the excavated sizes for their foundations, and the walls stand back on them by a distance of ours. The broad flight to its south forecourt follows Suppl. 4, fig. 62. The number of steps and the level of the forecourt are **conjectural**.
5. **Great Drain.** An open mouth beside the Tholos yard, then flush slabs north. The mouth, its 30 m length and its taper are the excavator's reconstruction, which he calls probable (Suppl. 4, p. 106). The channel is 1 m deep where it goes under cover. The built south-west branch is later. `ANCIENT_STREAMS.greatDrain` stays only as the reservation that seeds the houses. Use `openDrain` and `coveredDrain` from `src/world/agora-drain.js` for anything a visitor sees.
6. **Holes in the ground.** `src/world/terrain-holes.js` cuts the drawn ground for the channel. The height grid is not cut, so walkers need a collider.
7. **Repainting the eaves.** Run `node pipeline/tholos-tiles.mjs`.
8. **Checks.** `test/council.test.mjs`, `test/agora-drain.test.mjs`, `test/agora-drain-approaches.test.mjs`.

## D28 Fork below the Tholos, 2026-12-22

Origin: owner directive on excavated homes. Tasks: `excavated-homes`, `city-plan`. Supersedes the position and room plan of Simon's shop in `HOMES82.md`.

1. **Sources.** Thompson, *Hesperia* 23 (1954), pp. 51–55, and *Agora* XIV (1972), pp. 117–118, 173–174, pls. 5, 64, 88.
2. **Simon's house.** Moved 41 m north-east to the tip of the wedge between two streets. The main street up its east side is now drawn past both stones, in the packed earth and gravel the report describes, and market stalls keep out of it. The yard of 5.40 by 5.30 m, the open shed on its north side, the larger south room and the fitted limestone terrace are recorded. Depths, doors, roofs, furniture and terrace height are **conjectural**.
3. **Boundary stones.** The first stands against that terrace facing north-east. The second is added 21 m south, where a side street came in, and its text runs right to left. Widths of 0.31 and 0.315 m follow the caption of pl. 64. The visible height of the first is **conjectural**.
4. **Neighbours.** The plan marks small buildings in the rest of the wedge without rooms. Three plots, `forkPlots`, fill part of it as **conjecture**. Keep them out of `quarterPlans`, or seeded houses move.
5. **Street of the Marble Workers.** It now follows the north-west side of the wedge. `marbleLots` stays as the seed line.
6. **Hill of the Hephaisteion.** Marble-and-gilt planters are gone from every sanctuary in the historical view, and so is one brazier on the hill. No find supports them.
7. **Checks.** `test/excavated-homes.test.mjs`, `test/survey-fortifications.test.mjs`, `test/residential-paths.test.mjs`, `test/agora-stoa.test.mjs`.

## D29 Councillors' benches below the Hephaisteion, 2026-12-22

Origin: owner directive on excavated detail. Task: `city-plan`.

1. **Source.** Thompson, *Hesperia* 6 (1937), pp. 218–220 and 223; *Agora* XIV (1972), p. 71, pls. 5, 68a.
2. **Recorded.** Four rows of soft grey poros, about 40 m long, in line with the temple's east front. Blocks 0.965–2.275 m long, mostly 0.59 m wide, showing 0.25–0.30 m. Rows 1.55–1.60 m apart, each top level with the foot of the row above. Mid fifth century. Thompson has the councillors watch the Panathenaic procession from them.
3. **Conjectural.** The Stoa of Zeus's builders broke up much of the lowest row. The 9 m missing at its north end, a total length of 38.5 m (measured on pl. 5, where the text gives about 40), the single blocks and the slight fall along the rows are ours.
4. **Left out.** The undated rock cutting behind the top row.
5. **Path.** The worn climb to the temple now passes north of the rows.
6. **Checks.** `test/kolonos-benches.test.mjs`.

## D30 Owner verdicts after second returns, 2026-12-22

Origin: owner, under `D10.6`. Tasks: `acropolis-plan`, `city-plan`, `excavated-homes`.

1. **Accepted as they stand.** The Acropolis plan (`D24`), the Hephaisteion hill (`D26.2`), and the streets and terrace by Simon's house (`D28`).
2. **Follow-ups, not blockers.** The caves of the Acropolis cliff. New review pictures of the Hephaisteion hill.
3. **Still open.** Ground paving and planting. The owner will look at it in person before giving a verdict.

## D31 The chamber of the newer council house opened, 2026-12-22

Origin: owner directive on excavated detail. Task: `city-plan`.

1. **Source.** Thompson, *Hesperia* 6 (1937), pp. 142–151, 160, pls. VI–VIII; *Agora* XIV (1972), pp. 31–34. Page notes: `docs/coordination/COUNCIL-EVIDENCE-20261222.md`.
2. **Recorded.** Beddings for four columns, a floor cut in the rock that drains to the middle of the east side, and foundations inside the east wall (pp. 145–146). Pl. VIII places the columns 6.04 m apart and 2.30 m from the east and west walls.
3. **Inferred by the excavator.** The use of those foundations for a passage and for the ends of the seating (p. 148). Timber seats in straight or angled rows facing east, and main doors at the north and south ends of the east passage. Both doors are now open.
4. **Conjectural.** Ten rows 0.74 m apart, rising 0.22 m each, with 535 places of 0.5 m. For the later marble phase Thompson fits twelve rows of about 0.62 m and just over 500 places (p. 160). No row count is known for 406. The column order (after loose Pentelic pieces that may belong), beams, ceiling, plaster, the stepped walls and caps at the ends of the wings, altar, platform, rail, table and wax tablets are also ours. Ancient authors name a platform, a rail and an altar of the Council, but not which hall held them.
5. **Simplified.** The wall is 0.65 m thick throughout. *Agora* XIV gives about 1.50 m for its lower part. The floor is level, without the recorded fall.
6. **Left out.** The curved marble seats, the south porch, the gateway and the paintings by Protogenes, all later than 406. A direct east door is uncertain.
7. **Checks.** `test/council.test.mjs` walks from the north door to the altar and the top row, and out by the south door.
8. **Owner verdict.** Accepted as it stands on 2026-12-22, after two returns on walking (`D10.6`). A thin sunlit sliver high in the north-east corner remains.

## D32 The Klepsydra and its paved court, 2026-12-22

Origin: owner directive on excavated detail. Task: `acropolis-plan`.

1. **Source.** Parsons, *Hesperia* 12 (1943), pp. 191–230. Page notes: `docs/coordination/KLEPSYDRA-EVIDENCE-20261222.md`.
2. **Recorded.** The spring house, draw basin, platform, eight low steps, orthostates and coping, post and rail sockets, and the sunken court with its walls, all from the measured plan and sections.
3. **Conjectural.** Seven court steps, the west wall and the court parapets are the excavator's restoration. The entrance height, the rock, the woodwork above its sockets, pulleys and jars are ours.
4. **Place.** Fitted to six points of our model, which agree within 4.2 m. The spring marker moved about 26 m west. The gazetteer point stays in the register as a reference only.
5. **Left out.** Every later repair, the Roman well house and stair, and the two walls that were planned and never built.
6. **Open.** Our Panathenaic Way passes about 40 m west of the court. Parsons has it meet the north-west corner.
7. **Checks.** `test/klepsydra.test.mjs` walks into the court and down to the basin, and back.
8. **Owner verdict.** Accepted as it stands on 2026-12-22, after two returns (`D10.6`). Every must-fix is corrected.

## D33 Rendering upgrade, hills, vine leaves and skin, 2026-12-22

Origin: owner directive to raise the whole rendering pipeline, and to fix vine leaves, waxy faces and distant hills. Tasks touched: `optics`, `optics-water`, `optics-temporal`. Details: [R-09](RENDERING.md#R-09).

1. **Live city and film.** Sky-matched image light, reflections in polished stone, metal and glazed pottery, object velocity in the temporal resolve, richer grading, eroded hills, bluer distance, vine leaves, leaf shadows and yard-wall detail levels.
2. **Live city only.** Shutter blur. It is off with reduced motion. The film averages real sub-frames instead.
3. **Film only.** The new skin shader in `src/living/skin-light.js`. The live crowd keeps its own skin.
4. **Conjectural.** Hill gullies, scrub, ribs and field plots are a drawn pattern. Only the heights come from the elevation model.
5. **Status.** Not independently reviewed.

## D34 City wall, thirteen gates and the Panathenaic Way moved to their best-supported line, 2026-12-22

Origin: the owner asked for the places to stand where the evidence puts them. Tasks touched: `piraeus-walls`, `city-planning`, `roads`. It replaces the fitted wall ring used until now.

1. **Wall.** The rendered ring follows the 60 survey controls of the separate wall study (`?survey=1`). Thirteen gates sit on it. Accuracy differs by stretch and is recorded with each control in [FORTIFICATION_SURVEY.md](../FORTIFICATION_SURVEY.md).
2. **Roads.** Each gate road was led to its new opening. Four roads were added at gates that had none: Eriai (street register f065), North-east (f075), Melitides (the pass road by Koile) and the South Gate. The roads to the Academy and the Lyceum were led on to their grounds. Those last two lines are fitted, not surveyed.
3. **Panathenaic Way.** Between the Agora and the slope it now follows the mapped line past the Eleusinion, about 30 m east of our old one. The new line is also gentler: about 1 in 5 on average on the last climb and up to 1 in 4 in places (0.26 at about (-209, -129)), where the old one was 1 in 3. This closes most of the gap noted in D32.6.
4. **Streets and houses.** The quarters were laid out again inside the new ring. The seeded house plots are unchanged. Those outside the wall, on a road or on the ground of a sanctuary are dropped.
5. **Conjectural.** The infill streets in the west, the tents along the new Long Wall line and all minor lanes.
6. **Curve of the Way.** Its bend above the Mint and its last climb were fitted by measurement, so that no kerb folds and the Mint stair stays clear. The kerbs and steps of the climb follow the whole curve. The cut gutters end at the foot of the climb (changed the same day, after review: they surfaced on the bend and have no support there). Since 23 December there are none anywhere along the Way: the excavated ones are Hellenistic and later (`docs/ROAD_EVIDENCE.md`).
7. **Trails.** A trail that the new wall, a house or a yard wall closes is no longer drawn or reserved (`stillWalked`). `test/kept-lanes.test.mjs` walks every trail that remains, in both directions.
8. **Archived layout.** `?plan=old` keeps the scattered houses, not the old wall. Seven checks that walked every one of its journeys now stop at the moved wall, so they are skipped with that reason (`wallMoved` in `test/support/old-plan.mjs`).
9. **Status.** Wall, gates and roads were reviewed on 2026-12-22 by a second agent, which measured 78 points, 6,126 m, 231.9 ha and 13 passable gates and found the text substantially true. The points it corrected are included above. Its limit: the trail check cannot show whether a trail was dropped wrongly.

## D35 Known places the city lacked, 2026-12-22

Origin: the same request, extended to what was still missing. Evidence: [MISSING-SANCTUARIES-406.md](MISSING-SANCTUARIES-406.md) and [MISSING-SUBURBS-PIRAEUS-406.md](MISSING-SUBURBS-PIRAEUS-406.md). Register: wave 5 of `data/manifests/lost_places_406bce.json`.

1. **Built from measured remains.** The Eleusinion temple platform, altar, long base and precinct, the altar of Aphrodite Ourania, the niches of Eros and Aphrodite, the oval shrine of Nymphe and the Tritopatreion boundary stones.
2. **Built on an attested or approximate site, with a conjectural plan.** Artemis Aristoboule, Amyneion, Pandemos, Ge and Demeter, Pythion, Nymphs and Demos, the war graves, the court of about 415 to 400, Academy, Lyceum, and at Piraeus the Hippodamian Agora, Artemis Mounichia, Asklepieion, Bendideion and Mounichia theatre.
3. **Conjectural in place as well.** Herakles Alexikakos, the Metroon at Agrai, the spring of the *Phaedrus*, the Barathron and the hippodrome.
4. **Moved from the brief.** The Metroon stands 26 m south of its point, because our Ilissos runs through it. The Pythion moved about 20 m on to even ground. The Eros and Aphrodite face stands north of its point, clear of the modelled crag. Pandemos and Ge stand beside the west approach, clear of its stairs.
5. **Inscriptions.** Boundary texts follow the published ones. The casualty lists carry the ten tribe names only, with no invented names of men.
6. **Left out.** Kronos and Rhea, Dionysos in the Marshes, Zeus Soter, the stone theatre at Zea, the later Eleusinion gateway and stoa, the fourth-century temple of Aristoboule and Plato's school.
7. **Code.** Models in `src/world/sanctuary-kit.js`, plots in `src/city/lost-sites.js`, temple in `src/arch/eleusinion.js`.
8. **Status.** Not independently reviewed.

## D36 Shared models instead of workarounds, 2026-12-22

Origin: the owner asked for an audit of workarounds in the code, and then for their repair. Audit, evidence and state of each repair: [MODEL_AUDIT.md](../MODEL_AUDIT.md). Rules that follow for everybody:

1. **Floors.** A thing that people may walk on is declared by its maker with `standable(mesh, reach)` from `src/world/ground.js`. Nobody recognises a floor by its name. Ask heights with `ground.support(x, z, who, feet)`.
2. **Reserved ground.** Ground that belongs to something is listed once in `src/data/reserved-ground.js`, with the purpose it is kept from. Do not type a building's position into another file. A place kept free of trees gives its reason. Ground is never kept empty for a camera.
3. **Names of houses and doors.** A house is named by its first seat (`15:-292:-860`) or by its street in the plan (`plan:street:x:z`), a door by house and side. Refer to these names. List numbers change and must not be stored.
4. **Random numbers.** Planting begins a named part of the stream for each job, old houses one for each row. New work begins its own part, so that it moves nothing else. Prove it with `node tools/city-fingerprint.mjs`.
5. **Roads.** Level stretches, steps, shoulders and stones are properties in `src/data/road-parts.js`, each with its reason.
6. **Dates.** Monuments carry `built: [earliest, latest]`, and `stood()` in `src/data/dates.js` answers yes, perhaps or no for 406. For seven monuments the recorded dates allow 406 but do not prove it; `test/dates.test.mjs` names them.
7. **Shared state.** Modules share the walker, interiors and readiness through `src/core/session.js`, not through `window`.
8. **The earlier program.** 1,300 lines of it were loaded in every visit through one helper class. It is now cut off, and a test keeps it so. Whether to remove it is the owner's decision.

## D37 The city as a game, and the land that feeds it, 2026-12-22

Origin: owner requests of 22 December: more detail everywhere, play modes, quests and a main person, a decision on riding, natural sound, an olive orchard, more vineyards and pastures, and the supply of daily life. The choices below were made by the lead and are open to change.

1. **An invented hero in recorded events.** Lykos, a freed rower from Arginousai, stands in for the unnamed man of the meal tub (Xenophon, *Hellenika* 1.7.11). His name, past and private scenes are ours, and the Journal says so. The course of the trial follows Xenophon and does not change; the player decides what Lykos says and how four families live with it. The trial fell in October, so a card moves the date.
2. **Restraint.** No magic, combat, floating markers or score pop-ups. Nobody dies on screen. Sokrates speaks little and is never given an invented quotation.
3. **The museum stays.** Free roam and guided walks need no story. Picture links and film cameras load no hero. Everything of the game loads late.
4. **The horse.** Yes, with the rules of the period: bareback or on a cloth, no stirrups, mounted by a leap. The rider gets down at the gate and leads him through the city's crowd. Riding is for the roads and open ground outside.
5. **Land.** The season is the start of the vintage: grapes ripe, grain long cut, olives green. The great orchard and the vineyard lie outside the wall, on ground without a recorded building; their exact places and plans are conjecture. In a year of war, with Dekeleia in Spartan hands, land close to the wall is worked hard and land farther out lies waste.
6. **Sound.** Voices of the city come from real things in it: a tree with cicadas, a cart, a hammer. No recording without a clear licence; no music by other people.
7. **Cast.** Named people have their own bodies in `src/living/cast.js`. Everybody is clothed.
8. **Status.** Built and tested in parts by separate agents. Not yet played through from beginning to end, not heard by ear, not tried on a real phone or gamepad.

## D38 One look for the game, and the ground everybody shares, 2026-12-24

Origin: the owner's messages of 24 December 2026. They found the interface too much like a stock AI page and chose, of the directions shown, the olive green and silver one. The same day they listed what was wrong while playing: feet that bend at the ground, stairs and stoops walked through, grass in stone, trees in walls, a drift to the left, goals that are not marked, people and jars that do not give way, too little head room, odd hands, stiff boatmen and nobody swimming.

1. **Look.** `DESIGN.md` is the rule and `src/ui/look.css` with `src/ui/look.js` hold every colour, letter and edge. Olive green for the ground, struck silver for metal and lines, the owl coin for goals, an olive branch as the only ornament. Corners are square and only coins are round. No screen brings colours of its own. `test/look.test.mjs` and `test/screen-rules.test.mjs` hold this.
2. **Ground.** Whoever walks stands on the soil that is drawn (`soil` in `src/athens_main.js`), never on the survey (`heightAt`). In the harbour `portSurface` carries people. Floors and steps of small buildings are read off their models by `tools/place-solids.mjs`, those of houses by `tools/house-solids.mjs`.
3. **Solid means solid.** What is drawn solid stops a walker, and nothing invisible does. He ducks where it is low and stops only where a man could not pass.
4. **Plants keep off stone.** After a change to houses or trees run `tools/tree-room.mjs`; after a change to floors, kerbs or steps run `tools/bake-solids.mjs`, or its `--at` for the places that `test/solid-ground.test.mjs` names.
5. **Goals show.** A step of the story has its place on the map and the compass, and the person to speak to has a coin over the head. New steps give a place or a person, or they do not show. This replaces the words "no floating markers" in D37, point 2; the owner asked for the coin.
6. **The street answers.** People give way when he runs into them. Jars rock, tip and sometimes break; a few hold an obol. None of it costs him standing or hurts anybody.
7. **Water.** Above the waist he swims, and so does the boy.
8. **Camera.** The view never steers him. It gets the shape of the picture, so that he stands nearer the middle on a telephone. Cloth and leaves between him and the camera part: a material says so with `userData.partsBefore` (`true` for leaves, `'cloth'` for a sheet), because `src/materials/gl-finish.js` builds the drawn material anew. Its solid shape then needs `blocksCamera:false`, or the camera stays in front of the cloth and ends up in his head. A material that keeps its own shader takes `partBefore()` directly, on a fresh one (`freshKit()`): a copy of one already drawn carries the city's lights twice and does not compile.
9. **Telephones start by touch from the first moment.** Until 24 December every device with a touch screen stopped with an error while loading. `test/touch-start.test.mjs` holds the repair. Try such things with `node tools/play.mjs serve COPY DIR --phone`; switching to touch after loading does not show them.
10. **The picture remembers.** It is smoothed over several frames. Only a leap to another hour may make it forget (`isLeap` in `src/core/gl-engine.js`), not the clock of the day going on.
11. **Status.** Built by separate agents, joined and tested together, reviewed by two agents who had not built it. The second of them looked again after the repairs. The dark spots and holes in the men's mantles came from the ply beneath, which stuck through the one above; `pipeline/cloth/plies.py` puts it back, in the lighter forms that throw the shadows as well. The count of cloth points inside the left arm (`test/cloth.test.mjs`) now takes only the outer end where the arm is folded away and not drawn, with a limit of 40 instead of 100. Changed after the second reviewer's last look and seen only by the lead: seated men's forearms under the wool and the shadow dabs at the elbow. Still open: a tiny hole at the left shoulder of some walkers, a narrow slit in the front of a folded mantle, a slightly ragged fold when the arm is held behind the back, a gap above his head when one looks along a hut from inside, and the camera close behind his head in the narrowest lanes. The sound was measured, not heard. Not tried on a real telephone.

## D39 Lykos, the way people talk, the city walk, and the version of 26 December, 2026-12-26

Origin: the owner's messages of 24 to 26 December 2026. Supplements D37 and D38. This entry closes a version; what is left stands on the [board](Board.html) under the task names given in point 9.

1. **Lykos.** Made new from head to foot after two pictures the owner sent. He starts in a brown sack tunic with a cord and can buy nicer clothes over time. Clothes are never needed for the story and never shown as a number: [WEAR.md](../life/WEAR.md). The owner's pictures, and everything made directly from them, stay out of the public repository and are sent nowhere. Apart from these two, no picture or scan of a real person is used for his likeness.
2. **Talk.** The owner found the conversations stilted. All of them were written again after [VOICES.md](../life/VOICES.md): somebody wants something, lines answer each other, contractions are the rule. The museum texts at the monuments were not part of this.
3. **The city walk.** Independent critics walked all 81 sectors as visitors on 24 and 25 December. What is found on such a walk goes on the [bug list](bugs/index.html) (`tools/bugs.mjs`), with a place and a picture, not on the board. It closed with 270 of 285 entries repaired. On 26 December the list holds 291: 278 repaired, six rejected because there was no fault, seven open.
4. **Herms are places to return to.** The owner's idea. 47 stones in `src/data/herms.js`: whoever has greeted one can go back to it. That one travels by them is a game choice. The card of a stone does not tell the visitor so yet (`history-passages`).
5. **Smoothness first.** Nothing goes in that makes walking, camera or controls worse. Speed is measured before and after: [PERFORMANCE.md](../PERFORMANCE.md).
6. **The picture round a walker.** Whatever moves writes its own number into the fourth channel of the picture (`src/core/gl-own-normal.js`), so that the smoothing does not take the street for his body: [R-10](RENDERING.md#R-10).
7. **Online.** The page can be opened by anyone who has the address and is hidden from search engines. The address stays out of this public repository: [HOSTING.md](../HOSTING.md). Every new version online, every push and every change of address needs the owner's yes, each time.
8. **The teaser.** 60 seconds, made by the game itself, accepted by the owner on 26 December, which is not an independent verdict (`teaser-film`). Its numbers can be traced: [tools/teaser](../../tools/teaser/README.md). Never write that the city holds every known find. Ours is a register of 296 entries, 150 of them stretches of street, each weighed against summer 406.
9. **Left open.** `release-repairs` (online the same evening), `story-playthrough`, `load-and-memory`, `real-devices`, `city-faults`, `figures-close`, `harbour-ships`, `west-gable`, `parthenon-inside`, `history-passages`, `public-launch`, `owner-choices` and `board-recheck`. A search through the workshop reports for points that had been lost added `relief-places` (102 of 128 places for a relief stand empty), `parthenon-frieze` (all but the east side and one block of the west still wears older casts), `hephaisteion-art`, `street-life` and `second-look`. Found while closing: the baked light of all four regions (summit, city, Street of the Tripods, Agora) belongs to an earlier state of the buildings. `node pipeline/bake-irradiance.mjs --check-inputs` and `node pipeline/bake-agora-light.mjs --check-inputs` say so. How much of it one can see has not been measured. The task is `light-rebake`. `slice-loading` stays returned: nobody has measured a first visit with and without the store of finished shaders, and `load-and-memory` now asks for it.
10. **Status.** Lykos and the repairs were looked at by agents who had not made them. The version as a whole has had no independent verdict (`city-verdict`). Approvals given before 22 December are stale wherever their files have changed since.

## Adding a decision

Append the next D number, date, origin, affected IDs, exact scope and reason. Link the source, test or review and the tasks to reopen. Identify any superseded ID and preserve what is still valid. Put measurements in the primary register and dated experiments in their own report. Keep active assignments and verdicts in the journal.
