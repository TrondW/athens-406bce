# Rendering and review log

**Scope** · Playable Athens in summer 406 BCE. Aim for photographic materials, convincing motion and a sense of daily life as the visitor turns, approaches, enters and leaves. A cinematic still can expose defects. Approval requires the playable walk.

## Which instructions apply

<a id="R-01"></a>

**R-01 · Direction.** Follow the current [walk guide](../../README.md), [city review plan](../CITY_PLAN.md) and [reconstruction register](../RECONSTRUCTION.md). The [prototype prompt](../PROMPT.md), [module contract](../CONTRACT.md), [art bible](../ART_BIBLE.md) and [composition plan](../COMPOSITION.md) describe Athenaion’s nine-shot composition. Their fictional geography, shot coordinates, ban on external assets and offline video workflow do not govern the live city.

Keep the [look studies](../LOOKDEV_BIBLE.md) and [earlier quality gate](../VISUAL_QUALITY_GATE.md) for natural contrast, colour separation, crisp silhouettes and rejection of visible repeating grids. Check proposed pigments, plantings and landmarks against dated evidence. Exclude speculative domes, aqueducts and ornamental pools from historical mode. Legacy shot labels or another game’s depiction cannot establish a building’s location, date or finish. Keep intentional comparisons behind named switches.

## What exists and where it stops

| ID | Project evidence | Implication for changes |
| --- | --- | --- |
| <a id="R-02"></a>R-02 | [Three.js 0.185.0](../../package.json), [entry point](../../src/athens_main.js), [WebGL 2](../../src/core/gl-engine.js), [spatial batches](../../src/core/gl-batches.js), [worker-fed ground dressing](../../src/world/ground-dressing.js) | Preserve repeatable seeds, scene scale, rebasing, culling bounds, camera and shadow visibility. Check that debris actually meets the visible ground and avoids water, doors and walking lines. Test fallback without a worker. |
| <a id="R-03"></a>R-03 | [Surface shader](../../src/materials/gl-finish-shader.js), [material binding](../../src/materials/gl-finish.js), [provenance](../../ATTRIBUTIONS.md) | Four original generated plates cover earth, marble, plaster and stone. Other assets include external maps and scans. Record origins and licence terms. Check micro-normals, roughness, edge wear, rain response and grazing light at 1:1. Keep finer carved stone distinct from irregular domestic masonry. Avoid painting fixed sunlight into albedo. |
| <a id="R-04"></a>R-04 | [Shared scene export](../../pipeline/bake-irradiance.mjs), [C++17 BVH tracer](../../pipeline/radiance/baker.cpp), [binary format](../../pipeline/radiance/README.md), [field tests](../../test/irradiance.test.mjs) | Production city, summit and Tripods fields use 768 samples per active texel or probe, up to five diffuse bounces, ground lightmaps and signed first-order directional probes. Indirect sunlight retains a 15:15 reference. Simplified envelopes, omitted moving objects, thin walls and field boundaries limit accuracy. A valid binary header cannot prove the scene still matches the bake. |
| <a id="R-05"></a>R-05 | [Far shadows](../../src/core/gl-city-shadow.js), [planar reflection](../../src/core/gl-water.js), [optical shaders](../../src/core/gl-optics-shaders.js), [post-processing](../../src/core/gl-optics.js) | Inspect filtered direct shadows, screen-space occlusion, ray-marched shafts, temporal history, exposure, bloom and grading while moving. Test near/far transitions and river bends. One reflection plane approximates nearby reaches. Motion can lower internal linear resolution to 79% **or two thirds**. Record the actual scale, including on fast turns. [Rendering notes](../REALISM.md) describe only the first reduction. |
| <a id="R-06"></a>R-06 | [Controller](../../src/core/walker_controller.js), [walking camera](../../src/core/walking-camera.js), [population rules](../../src/living/population.js), [story tests](../../test/architecture-mode.test.mjs), [WebGPU output](../../src/core/webgpu_engine.js) | Test collision, inertia, footsteps, lens response and reduced motion (`?motion=off`). Default architectural work leaves people and animals off. Retest dialogue, saves and cart passage with `?people=1` before populated approval. For `?renderer=webgpu&hdr=1`, record the actual backend and display. A fallback, an SDR image or a WebGL pass cannot certify extended output. |

**When geometry changes** · Identify affected exporters, receivers and neighbours. Coordinate one writer per bake. For instance, `npm run bake:gi -- --region=summit --draft` writes eight-sample diagnostics to `out/cinema/`. For production, select the affected region without `--draft` or use `npm run bake:gi` for all three. Rebuild [room contacts](../../pipeline/bake-room-contacts.mjs) with `npm run bake:rooms` and [Agora contacts](../../pipeline/bake-market-contacts.mjs) with `npm run bake:market` when their fixed inputs change. These local visibility maps are separate from bounced light. The Tripods flower stall and sanctuary have additional [local bake procedures](../CITY_PLAN.md). Record inputs, options, output hashes and a matching in-game comparison before claiming freshness.

## Review and handoff

<a id="R-07"></a>

**R-07 · Acceptance.** The [catalog](../../tools/city-scenes.mjs) owns scene and camera IDs. Use the [technical gate](../../tools/city-gate.mjs), [historical review](../../tools/city-history.mjs) and [visual criteria](../CITY_PLAN.md#acceptance) together.

1. Run `npm test`, plus `python3 pipeline/radiance/test_baker.py -v` for lighting. Use `npm run city:loop` to inspect geometry and existing archives. This command advances the survey cursor and captures no new browser frames. Use `node tools/city-gate.mjs` for the earliest unresolved decision and `node tools/city-history.mjs` for historical gaps. Inspect their output even on exit code zero.
2. Run `npm run serve`. In a foreground tab, use [city review](../../tools/city-review.html) with a fresh round name, for example `?scene=parthenon&round=stone-test-01&profile=1&series=9,9,15.25`. Import the saved JSON with `node tools/import-city-review.mjs PATH_TO_JSON`. Record build identity, backend, hardware, settings and scene. Never mix passes from different builds or cherry-pick around a failed round. Share the archive location with the reviewer. Local `out/` is ignored by Git. Missing evidence keeps the decision open.
3. Require two consecutive clean same-hour reviews and a distinct contrasting-hour capture. At 1440 × 810, require at least 30 fps in each measured view over at least two seconds, and at least 30 fps on each required walking leg. Record p95 and peak times. Reject peaks above 100 ms, missing resources, errors or input loss. The jar study is an untimed reference. Scout images, the [street atlas](../CITY_PLAN.md#walking-surface-and-street-atlas) and offline Cycles comparisons supplement timed reviews.
4. Have an independent critic review movement, sound, interactions, reverse directions and neighbouring scenes. Inspect each category in both passes and document the observations behind every score in [scene reviews](../scene-reviews/). Require at least 9/10 in **each** of lighting, materials, composition, movement and rendering. Preserve the history findings and reject unresolved flags. Add uncovered approaches to the catalog. A green automated check alone cannot award visual quality.

<a id="R-08"></a>

**R-08 · Baseline on 2026-12-17.** A local read of `locationProblems` across 35 scenes and 163 camera slots found zero accepted locations. The [Parthenon](../scene-reviews/parthenon.json) had seven recorded hitches over 100 ms and two open historical questions. The [market](../scene-reviews/market.json) lacked complete console, motion and visual sign-off. The other 33 lacked the required review pair. The [scene log](../CITY_PROGRESS.md) also records uneven frame pacing, repetitive house surfaces, abrupt gravel transitions and branch joints. Recheck those defects in the current build. This is a dated observation. Use live gates and current archives for decisions.

<a id="R-09"></a>

**R-09 · Pipeline upgrade on 2026-12-22.** See `D33`.

| Part | Where | Note |
| --- | --- | --- |
| Image light | `gl-skylight.js` | The current sky, without the sun's disc, filtered for every roughness. Refreshes with hour, rain and mist, at most twice a second. `&ibl=0` turns it off. |
| Reflections | `gl-mirror.js` | Traced through the last frame inside the material. Glossy opaque kinds only. Street and terrain already use 15 or 16 texture units and are left out. `&ssr=0`. |
| Bounced light | `gl-irradiance.js` | Metals take no diffuse light. Sky reflections are blocked where the baked field is dark. |
| Object velocity | `gl-movers.js` | The nearest 12 moving bodies as upright cylinders. |
| Shutter blur | `gl-optics*.js` | Camera sweeps and near walkers. `&motionBlur=0`. |
| Hills | `src/world/hill-relief.js` | No new textures. Detail under about two pixels fades out. |
| Leaf shadows | `cardShadows` in `gl-finish-shader.js` | Offsets toward the sun. The normal offset made thin cards shade themselves in stripes. |
| Yard walls | `planned-quarter.js`, `city_streamer.js` | One simple mesh per cell beyond 65 m, and shared materials. |

Frame time from `tools/render-bench.mjs`, 1920 × 1080, mean ms, waiting for the GPU after every frame:

| View | New effects off | New effects on | On, with yard-wall levels |
| --- | ---: | ---: | ---: |
| Parthenon | 40.9 | 41.0 | 38.0 |
| Agora | 67.8 | 67.0 | 55.6 |
| Dipylon | 63.0 | 61.9 | 42.0 |
| Overview | not measured | not measured | 84.2 |

Waiting for the GPU overstates play. Eight frames sent back to back averaged 39.1 → 28.5 ms in the Agora and 35.9 → 20.8 ms at the Dipylon. Neither is the `R-07` acceptance run. The next largest costs are the monuments and the house trim.

<a id="R-10"></a>

**R-10 · Whose pixel it is, 2026-12-26.** See `D39`. The smoothing over several frames, the shutter blur and the pictures in between used to take everything within 60 cm of a walker for his body, so the ground about his feet was blurred in a visible circle. [gl-movers.js](../../src/core/gl-movers.js) now asks each pixel whose it is. People, animals and what they wear write their own normal as a number into the fourth channel of the picture ([gl-own-normal.js](../../src/core/gl-own-normal.js)). A new garment or a new animal that does not write it is taken for street and smears. Known limit: walls close beside a passer-by above knee height could still smear.
