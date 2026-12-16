# Lighting and rendering

Run `npm ci` and `npm run serve` after preparing the [external datasets](../ATTRIBUTIONS.md). Start with the [east door at 09:00](http://localhost:8080/?start=parthenon&door=east), then compare the [western court at 15:15](http://localhost:8080/?start=parthenon). People are off by default. The story and character study are available with `?people=1`.

## What the walk shows

The WebGL 2 path uses Three.js r185. The city streamer selects spatial batches. A module worker scatters small finds on deterministic ground tiles. The main thread seats them on visible terrain faces and rejects doorways, obstacles, water and ledges. The walker applies collision before translating stride, impact and body inertia into camera motion. Use `?motion=off` to disable head motion and optical distortion.

The GLSL surface pass preserves per-instance paint and carved details while applying four original material studies. Signed directional lighting follows rebased world coordinates. Direct sun casts filtered shadows. Nearby water selects a clipped, mirrored camera view. A half-resolution pass computes screen-space occlusion and marches toward the sun through the shadow map. Reprojected frames are depth-tested and clamped to their current neighbourhood before adaptive metering, bloom, lens distortion and the final AgX grade.

Compare one effect at a time by appending `&gi=0`, `&debris=0`, `&ssao=0`, `&shafts=0`, `&taa=0`, `&adaptive=0`, `&bloom=0` or `&distortion=0` to a walk URL. The optional [WebGPU path](http://localhost:8080/?renderer=webgpu&hdr=1&start=parthenon) retains the separate TSL materials, probes, scatter and post stack. It requests half-float extended output only on a high dynamic range display. The two renderers differ in lighting and grading. An SDR screenshot cannot verify HDR peak brightness.

## Rebuilding the light fields

A C++17 compiler, the terrain input and the normal project assets are required. From the project root run the following commands.

```sh
npm run bake:gi
python3 pipeline/radiance/test_baker.py
npm test
```

Use `CXX` to select the compiler and `ATHENS_THREADS` to override eight worker threads. For a quick iteration, `npm run bake:gi -- --region=summit --draft` uses eight samples and writes only to `out/cinema/`. Omit `--draft` to replace that production region. Production runs use 768 paths per texel or probe with up to five diffuse bounces. The [integrator notes](../pipeline/radiance/README.md) describe the BVH, estimators and binary format.

| Region | Ground texels | Directional probes | Geometry |
| --- | ---: | ---: | --- |
| City | 53,900 | 36,450 | 5,277 seeded house sites with simplified envelopes, the theatre and Odeion, the Pnyx, temple and civic meshes from the shared builders, and simplified peripheral structures |
| Summit | 28,512 | 29,565 | Parthenon geometry, painted bands, 92 reliefs, Athena, lamps, approaches, the south cliff, the Erechtheion, the Propylaia and the Nike bastion |
| Tripods | 39,744 | 46,200 | Market, eight enterable building shells, covered terraces, nearby houses and local ground |

Ground and paving use world-space lightmaps. Walls and other surfaces use first-order probes with terrain-relative heights. Fine fields fade into the city grid, with sky fill beyond it. Direct sunlight moves with the clock. Indirect light scales with daylight and weather but retains its 15:15 reference sun. Very thin walls can leak light. Moving objects do not contribute to the bake. The summit uses the same metope and inlay meshes as the game and Blender. The separately loaded figures in the triangular pediments are omitted from the bake.

The east chamber has an additional directional reflection for the gold and ivory. Run `blender -b out/parthenon/Parthenon.blend -P pipeline/sanctuary-probe.py` after packing the scene. Cycles captures the diffuse sky return at the centre of the room, with the sculpture, direct sun and point lamps excluded. The panorama is filtered over a 4.5° angular width, weighted by solid angle, and stored in `src/data/naos-radiance.bin` at 256 × 128. Both engines intersect reflected viewing rays with the same local room bounds. This keeps the door highlight aligned as the eye moves. The projection approximates depth at the columns. The lighting pattern is fixed and its brightness varies with daylight. If the probe is missing or malformed, the cast retains its analytic doorway highlight.

## Review

Run the [three-location route](http://localhost:8080/tools/city-review.html?scene=parthenon&also=tripods&also=ilissos&round=webgl&retryHidden=1) in a visible tab. Give each run a unique round name. Save the captures and timings, then use `node tools/import-city-review.mjs ~/Downloads/athens-survey-webgl.json` to archive them locally. Review the stair climb and chamber entry in motion. A clean console and attractive stills alone do not qualify a location. See the [city review plan](CITY_PLAN.md) for the remaining tests.

### Recovering a long survey

The [architecture survey](http://localhost:8080/tools/city-review.html?scene=parthenon&through=roads&round=city-01&retryHidden=1&resume=1&checkpoints=1) follows the city route with people off. Give a changed build a new round name. With `resume=1` the browser writes one complete location to IndexedDB at a time. Reload the same URL in the same browser to continue. A recovered view keeps its date, timings and any performance failures. The survey repeats incomplete stops and those with page errors, missing assets or interrupted visibility. Changing the route, camera definitions, clock, review flags or renderer also prevents reuse.

Use `checkpoints=1` for downloadable groups of eight and save the combined result when the walk ends. Browser storage is local to the origin and can be evicted. The archive on disk is the durable record. If storage is unavailable the survey shows a warning and continues with downloads.

### Visibility and inspection

The WebGL pass selects static instances before Three uploads their transforms. Reflections use their own camera. Sun updates retain offscreen shadow casters. A lower bound on the rendered terrain rejects fully hidden objects, and the walkable rooms also reject distant objects masked by their walls. The room test keeps the door, every window and the entire roof opening clear. Use `horizon=0` to compare with those two occlusion tests disabled. Add `profile=1` to a survey for a conservative estimate of submitted eye geometry and CPU submission times.

In each timed WebGL view, `submission.stages` reports median, 95th percentile and worst CPU submission times in milliseconds. The `draw` interval includes `city` for the scene render and `post` for atmosphere, temporal resolve, bloom pyramid, exposure adaptation and presentation. These timings include any driver waits. GPU execution can continue after a call returns. Compare the stages within individual `submission.stalls` entries for frames above 50 ms. The percentiles for separate stages can fall on different frames.

The geometry profile uses the final eye pass, including the current instance counts and level of detail. `work.triangles`, `work.meshes`, `categories` and `largest` exclude solids hidden by terrain or walls. The totals before that solid-object test are `frustumTriangles` and `frustumMeshes`. For comparisons with older profiles, use `eyeTriangles` and `eyeMeshes` in both reports.

The painted jar and conversation cameras share focus distance and focal length with WebGPU. The WebGL lens samples the resolved linear image and rejects taps whose blur discs cannot reach the sample centre. Closing the interaction clears the lens. Survey photographs reuse the last resolved exposure and temporal history.
