# Lighting and rendering

Run `npm ci` and `npm run serve` after preparing the [external datasets](../ATTRIBUTIONS.md). Start with the [east door at 09:00](http://localhost:8080/?start=parthenon&door=east), then compare the [western court at 15:15](http://localhost:8080/?start=parthenon). The architectural view disables residents, live animals and their sounds by default. Use `?people=1` for the full story, `?animals=1` for wildlife and working animals alone, or `?people=1&animals=0` for residents alone. Bronze dedications and marble figures stay in the scene.

## What the walk shows

The WebGL 2 path uses Three.js r185. The city streamer selects spatial batches. A module worker scatters small finds on deterministic ground tiles. The main thread seats them on visible terrain faces and rejects doorways, obstacles, water and ledges. The walker applies collision before translating stride, impact and body inertia into camera motion. Use `?motion=off` to disable head motion and optical distortion.

The GLSL surface pass preserves per-instance paint and carved details while applying four original material studies. Signed directional lighting follows rebased world coordinates. The panorama follows the solar bearing. Light shafts, a solar disc, projected cloud shadows and the water pick up that bearing. Sun shadows track a grid in light space, and a separable filter smooths the penumbra without a screen pattern. A single mirrored camera follows the local river slope. Farther bends blend into the sky where a single plane cannot follow the water. A half-resolution pass computes screen-space occlusion and marches toward the sun through the shadow map. Reprojected frames are depth-tested and clamped to their current neighbourhood before adaptive metering, bloom, lens distortion and the final AgX grade.

On WebGL, a second, cached depth map extends direct sun shadows beyond the detailed near map. The outer pass uses the original 5,281 house volumes, a decimated terrain grid and simplified tree crowns with tapered trunks. It follows the sun and covers a 2.34 km square in light space. Its silhouettes are approximate. Compare with `cascade=0` to isolate the effect. The near pass keeps the original canopy geometry. Distant tree shadows blend in between 56 and 70 metres. The detailed secondary trees cast shadows out to 72 metres. In quiet areas it reuses the depth map between changes of the light, the camera anchor or the visible casters. Changes to the clock and floating origin invalidate the cache.

Underfoot, a seeded, two-channel field carries depressions and displaced soil. The street shader follows each road in metres, while the terrain uses a rotated projection across thresholds. The worker fits loose gravel and groups of herbs to the visible surface outside the walking line. Ilissos gravel follows the sloping water ribbon at the bank and blends with the terrain on the landward side. The river shader filters capillary ripples by pixel footprint and softens peaks in the direct specular term before bloom.

The ground shader blends the regional limestone with a scanned soil normal map. Windblown stubble uses deterministic clumps that thin near paths, walls, streams and workshops. The visibility pass clips the ends of indexed terrain strips against the camera and the enclosing room. Original triangles remain available to picking and shadow passes. Four concurrent texture loads share a queue through image decoding and resizing. WebGL preloads 21 of the original 24 city maps. The normal maps for the cliff, clay tiles and cobbles are deferred until requested. The Poros profile recorded the expected 21 resources and two additional plane tree bark maps. WebGPU still preloads complete sets.

Compare one effect at a time by appending `&clouds=0`, `&air=0`, `&contrast=0`, `&gi=0`, `&debris=0`, `&ssao=0`, `&contact=0`, `&shafts=0`, `&taa=0`, `&adaptive=0`, `&bloom=0` or `&distortion=0` to a walk URL. The optional [WebGPU path](http://localhost:8080/?renderer=webgpu&hdr=1&start=parthenon) retains the separate TSL materials, probes, scatter and post stack. It requests half-float extended output only on a high dynamic range display. The two renderers differ in lighting and grading. An SDR screenshot cannot verify HDR peak brightness.

## Motion and resolution

The default quiet market visit starts at 17:45 solar time. The west and east summit views and story keep their original hours. `?hour=15.25` restores the earlier street light. The sky plate follows the sun in azimuth, with bounded vertical stretch. At dawn and sunset the visible sun and moon still use the ephemeris. Cloud shade on the landscape is procedural, so individual clouds do not correspond exactly to shapes in the photograph.

With temporal antialiasing enabled, sustained motion below 30 fps can move the city and air passes to 79% of each output dimension. Depth, sampling radii and projection jitter follow the source pixels. History, metering, presentation and UI stay at their usual resolutions. The full source returns on stopping, during inspection, after a cut or after twenty consecutive fast moving frames. The two pairs of render targets avoid constant reallocation. Use `?dynamic=0` or `?quality=ultra` for a fixed source size. Review files record each still’s scale and a reduced-frame count for each walk segment.

## Rebuilding the light fields

A C++17 compiler, the terrain input and the normal project assets are required. From the project root run the following commands.

```sh
npm run bake:gi
npm run bake:rooms
npm run bake:market
python3 pipeline/radiance/test_baker.py
npm test
```

Use `CXX` to select the compiler and `ATHENS_THREADS` to override eight worker threads. For a quick iteration, `npm run bake:gi -- --region=summit --draft` uses eight samples and writes only to `out/cinema/`. Omit `--draft` to replace that production region. Production runs use 768 paths per texel or probe with up to five diffuse bounces. The [integrator notes](../pipeline/radiance/README.md) describe the BVH, estimators and binary format.

The eight walkable interiors also have local floor visibility maps. Rebuild them with `npm run bake:rooms` after moving furniture, changing a raised platform or replacing a prop. The room exporter loads the furnished, people-free scene including its scanned props. The same BVH traces 768 cosine-weighted rays per sample out to 82 cm. These 832,986 visibility values modulate indirect light on eight floors and three raised mosaics. The day and weather still govern direct shadows. This visibility integral is separate from the five-bounce city bake.

The central Agora uses the same short-range estimator. Run `npm run bake:market` after changing the ground, fixed stalls, vessels, baskets, benches, handbarrows or carts. The exporter traces the actual static procedural stock above the paved ground at 5 cm spacing. It skips empty tiles beyond reach and feathers the outer metre to unoccluded. Market roads share a 1,760 × 1,920 map in city coordinates. Live sunlight, moving people and animals remain separate. The atlas excludes asynchronous scanned props and cannot describe two stacked floors.

| Region | Ground texels | Directional probes | Geometry |
| --- | ---: | ---: | --- |
| City | 53,900 | 36,450 | 5,122 seeded sites with simplified envelopes, seven fitted houses with their own roof and court geometry, the theatre and Odeion, the Pnyx, temple and civic meshes from the shared builders, and simplified peripheral structures |
| Summit | 28,512 | 29,565 | Parthenon geometry, painted bands, 92 reliefs, Athena, lamps, approaches, the south cliff, the Erechtheion, the Propylaia and the Nike bastion |
| Tripods | 39,744 | 46,200 | Market, eight enterable building shells, covered terraces, nearby houses and local ground |

Ground and paving use world-space lightmaps. Walls and other surfaces use first-order probes with terrain-relative heights. Fine fields fade into the city grid, with sky fill beyond it. Direct sunlight moves with the clock. Indirect light scales with daylight and weather but retains its 15:15 reference sun. Very thin walls can leak light. Moving objects do not contribute to the bake. The summit uses the same metope and inlay meshes as the game and Blender. The separately loaded figures in the triangular pediments are omitted from the bake.

The east chamber has an additional directional reflection for the gold and ivory. Run `blender -b out/parthenon/Parthenon.blend -P pipeline/sanctuary-probe.py` after packing the scene. Cycles captures the diffuse sky return at the centre of the room, with the sculpture, direct sun and point lamps excluded. The panorama is filtered over a 4.5° angular width, weighted by solid angle, and stored in `src/data/naos-radiance.bin` at 256 × 128. Both engines intersect reflected viewing rays with the same local room bounds. This keeps the door highlight aligned as the eye moves. The projection approximates depth at the columns. The lighting pattern is fixed and its brightness varies with daylight. If the probe is missing or malformed, the cast retains its analytic doorway highlight.

## Review

Run the [three-location route](http://localhost:8080/tools/city-review.html?scene=parthenon&also=tripods&also=ilissos&round=webgl&retryHidden=1) in a visible tab. Give each run a unique round name. Save the captures and timings, then use `node tools/import-city-review.mjs ~/Downloads/athens-survey-webgl.json` to archive them locally. Review the stair climb and chamber entry in motion. A clean console and attractive stills alone do not qualify a location. See the [city review plan](CITY_PLAN.md) for the remaining tests.

### Recovering a long survey

For a [visual survey](http://localhost:8080/tools/city-review.html?scene=parthenon&through=roads&scout=1&round=visual-01&retryHidden=1&resume=1&checkpoints=1), give each camera at least 12 animation frames and 350 ms to settle. The jar inspection gets 1.2 seconds. `scout=1` skips timed walks and performance sampling. Save the visual survey and import it with `node tools/import-city-review.mjs ~/Downloads/athens-scout-visual-01.json`. These frames go to `out/city-scout/` and cannot qualify a benchmark.

The [architecture survey](http://localhost:8080/tools/city-review.html?scene=parthenon&through=roads&round=city-01&retryHidden=1&resume=1&checkpoints=1) follows the city route with people and animals off. Give a changed build a new round name. With `resume=1` the browser writes one complete location to IndexedDB at a time. Reload the same URL in the same browser to continue. A recovered view keeps its date, timings and any performance failures. The survey repeats incomplete stops and those with page errors, missing assets or interrupted visibility. Changing the route, camera definitions, clock, review flags or renderer also prevents reuse.

Use `checkpoints=1` for downloadable groups of eight and save the combined result when the walk ends. Browser storage is local to the origin and can be evicted. The archive on disk is the durable record. If storage is unavailable the survey shows a warning and continues with downloads.

### Visibility and inspection

The WebGL pass selects static instances before Three uploads their transforms. Reflections use their own camera. Sun updates retain offscreen shadow casters. A lower bound on the rendered terrain rejects fully hidden objects, and the walkable rooms also reject distant objects masked by their walls. The room test keeps the door, every window and the entire roof opening clear. Use `horizon=0` to compare with those two occlusion tests disabled. Add `profile=1` to a survey for a conservative estimate of submitted eye geometry and CPU submission times.

In each timed WebGL view, `submission.stages` reports median, 95th percentile and worst CPU submission times in milliseconds. The `draw` interval includes `city` for the scene render and `post` for atmosphere, temporal resolve, bloom pyramid, exposure adaptation and presentation. These timings include any driver waits. GPU execution can continue after a call returns. Compare the stages within individual `submission.stalls` entries for frames above 50 ms. The percentiles for separate stages can fall on different frames.

During a walk, `cityCalls` and `cityTriangles` record the WebGL draw counts immediately after scene rendering. They include any new shadow draws. The allocation log samples the linked program list and geometry and texture counts at frame boundaries. A program marked `linked` is newly observed, with unknown source length. These counters can miss short-lived resources.

The geometry profile uses the final eye pass, including the current instance counts and level of detail. `work.triangles`, `work.meshes`, `categories` and `largest` exclude solids hidden by terrain or walls. The totals before that solid-object test are `frustumTriangles` and `frustumMeshes`. For comparisons with older profiles, use `eyeTriangles` and `eyeMeshes` in both reports.

The painted jar and conversation cameras share focus distance and focal length with WebGPU. The WebGL lens samples the resolved linear image and rejects taps whose blur discs cannot reach the sample centre. Closing the interaction clears the lens. Survey photographs reuse the last resolved exposure and temporal history.
