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

## Adding a decision

Append the next D number, date, origin, affected IDs, exact scope and reason. Link the source, test or review and the tasks to reopen. Identify any superseded ID and preserve what is still valid. Put measurements in the primary register and dated experiments in their own report. Keep active assignments and verdicts in the journal.
