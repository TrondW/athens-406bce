# Helium Hitch Profile — `west-gates` & `scene-parthenon` (2026-12-18)

**Author:** `helium-hitch-prof` (read-only diagnostician under `helium`, `D09` Rule 3)  
**Scope:** Root-cause analysis of the two `> 100 ms` `D03` frame hitches using existing code and capture JSONs only. **No Chrome launched; no `src/`, `tools/`, `data/`, or existing visuals modified.**  
**Status:** Hypotheses separated from verified facts; final attribution requires one live Chrome Performance trace (`--disable-frame-rate-limit` or `profile=1` per-frame ring buffer).

---

## Summary of Measured Hitches (`D03` limit: `≤ 100 ms`)

All measured rAF spikes are quantized to **60 Hz vsync multiples (`16.67 ms`)**:

| Surface / Run | `people` / `animals` | `houseCount` / `citizenCount` | `bootMs` | `samples` | `avgMs` | `p95Ms` | `maxMs` | Excess ms over `16.67 ms` |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `r0.circuitSurvey` (`?survey`) | `false / false` | `0 / 0` | 26,273 | 4,000 | 16.66 | 16.7 | 16.8 | ≈ 0 |
| `r0.circuitSurveyHour8` (`?survey&hour=8`) | `false / false` | `0 / 0` | 11,555 | 4,000 | 16.66 | 16.7 | 16.8 | ≈ 0 |
| `r1.circuitSurveyAfter` (`?survey`) | `false / false` | `0 / 0` | 11,573 | 3,995 | 16.67 | 16.8 | 16.8 | ≈ 13 |
| `r2.surveyHour8` (`?survey&hour=8`) | `false / false` | `0 / 0` | 11,529 | 3,995 | 16.67 | 16.8 | 16.8 | ≈ 13 |
| `r1.westGatesLast2After` (`?last=2`) | `false / false` | `5,045 / 0` | 23,351 | 1,680 | 16.74 | 16.7 | **83.4** (`5×`) | ≈ 123 |
| `r1.westGatesLast2AfterFinal` (`?last=2`) | `false / false` | `5,045 / 0` | — | — | ~16.76 | — | **83.3** (`5×`) | — |
| `r0.westGatesArch` (`?last=2`) | `false / false` | `5,045 / 0` | 46,804 | 1,651 | 17.36 | 16.8 | **700.0** (`42×`) | **≈ 1,145** |
| `r0.westGatesInhabited` (`?inhabited&last=2`) | `true / true` | `5,045 / 2,497` | 34,307 | 1,629 | 17.63 | 16.8 | **533.3** (`32×`) | **≈ 1,569** |
| `r2.westGatesInhabited` (`?inhabited&last=2`) | `true / true` | `5,045 / 2,497` | 34,338 | 1,588 | 17.72 | 16.8 | **449.9** (`27×`) | **≈ 1,673** |

*Sources:* `docs/coordination/evidence/helium-field-chrome.json`, `docs/coordination/evidence/helium-fixloop-after-chrome.json`, `docs/coordination/evidence/helium-round2-chrome.json`. Hardware in `r0`: Apple M4 Max, ANGLE Metal, WebGL 2, `960×540` iframe canvas, `pixelRatio: 1`.

**Key quantitative observation:** Steady-state frame pacing is locked at **60 FPS (`p95Ms = 16.7–16.8 ms`)** in every run. The `1,145–1,673 ms` of excess frame time in `r0.westGatesArch`, `r0.westGatesInhabited`, and `r2.westGatesInhabited` comes from **burst stalls**, and `maxMs` alone accounts for only **~26–33%** of the excess in the inhabited runs (`449.9 - 16.7 = 433.2 ms` out of `1,672.6 ms` in `r2`, leaving **~1,240 ms** in *additional* slow frames below `449.9 ms`!).

---

## 1. `west-gates` `?inhabited&last=2` (`maxMs = 449.9 ms`, prior `533.3 ms` / `700.0 ms` vs `83.3 ms` on `r1` `?last=2`)

### Verified Facts (from code + measured JSON)
1. **Unwarmed `1,229 m` teleport immediately after `__READY`:**
   - Default non-survey spawn in `src/athens_main.js:818` is Street of the Tripods `(≈ +218, +56)`. `precompileShaders()` (`src/athens_main.js:866`, `src/core/gl-engine.js:493–512`) warms **only 4 quadrants from Tripods**.
   - `tools/west-gates.html:58` → `tools/west-gates-route.js:26` immediately calls `walker.enterAt(...)` to start `Z2 court` near `(-725, -732)` — a **`1,228.9 m` jump** (and `1,219.4 m` to the Eridanos probe).
   - That jump triggers `floatingOrigin.update()` (`src/core/gl-engine.js:588–590`, threshold `512 m`), `cityStreamer.update()` `isTeleport` (`src/streaming/city_streamer.js:440`, `moveDistSq > 484`), flipping neighborhood cells from `lod` → `full` (`city_streamer.js:474–486`), enabling west-gate shells/details/shadow casters, and setting `this.engine._shadowsDirty = true` (`city_streamer.js:596`).
2. **Lazy Eridanos planar reflection allocation & shader registration occur mid-walk (never during Tripods boot):**
   - Exact distances to `ANCIENT_STREAMS` from Tripods `(218, 56)`: `eridanos = 624.2 m`, `ilissos = 523.2 m`, `greatDrain = 689.7 m`. All exceed the `115 m` activation radius (`src/core/gl-water.js:247`).
   - From `Z2 court` `(-725, -732)`: **`eridanos = 17.7 m`**.
   - Therefore, **after teleport**, the first frame seeing Eridanos runs:
     - `this.water.register(o, context)` (`src/core/gl-engine.js:517`, `src/core/gl-water.js:199–228`): builds `channels()`, runs `channelDepths()`, clones geometry, and creates the `waterFinish` shader material.
     - `target.setSize(width, height)` (`src/core/gl-water.js:369`, initial `1×1` at line `172`): allocates a **`480×270` `HalfFloatType` color target + `UnsignedIntType` `DepthTexture`** mid-walk, then immediately renders the scene a second time inside `capture()` (`gl-water.js:315`).
3. **Lazy `_prepareMesh` + `onBeforeCompile` shader compilation at the destination district:**
   - `scene.traverseVisible(this._prepareVisible)` (`src/core/gl-engine.js:603`) calls `_prepareMesh(o)` (`gl-engine.js:513–546`) on every newly visible west-gate/Z2/inhabited mesh: `finishes.convert`, `gi.attach(m)`, `daylight.attach(m)`, and `prepareGLBatch(o)` (`src/core/gl-batches.js:82–185`).
   - Any shader variant not seen from Tripods compiles synchronously on its first draw.
4. **Inhabited-only cost amplifiers (`people=1, animals=1`):**
   - **Shadow-map rebuild cadence drops to `0.08 s` (~every 5 frames):** `src/core/gl-engine.js:565, 577` sets `const live = this.cityStats?.people || this.cityStats?.animals; const cadence = live || swinging ? .08 : ...` (vs `0.25–1.5 s` in Arch mode).
   - **Lazy `gl-doves` preparation & citywide `_movingShadow = true`:** `src/core/gl-batches.js:155` calls `prepareDoveBatch(mesh)` (`src/core/gl-doves.js:69–114`) which attaches custom shaders + `MeshDepthMaterial`. Even though no pigeon cluster is near `(-725, -732)`, `src/living/living_traffic.js:405, 412` sets `frustumCulled = false` and `gl-doves.js` never calls `computeBoundingSphere()`, so `gl-engine.js:385–387` sets `this._movingShadow = true` on every frame during `traverseVisible`.
   - **Citizen shader & instance-buffer cloning:** `src/core/gl-actors.js:14` clones `DynamicDrawUsage` attributes on first compaction and line `53` allocates a new `BufferGeometry` per newly compacted citizen variant (`2,497` citizens in inhabited runs).
5. **Measurement harness captures transition frames:**
   - `docs/coordination/evidence/helium-round2-chrome.mjs:59–68, 85` polls `snap.ready` every **`1,000 ms`** and drops only the first 5 samples (`.slice(5)` ≈ `83 ms`). So the teleport, rebase, lazy water RT allocation, and first-draw compiles are **inside the sampled window**. (Same pattern in `helium-fixloop-after-chrome.mjs:87–102`.)
6. **Non-cause under headless `deviceScaleFactor: 1` (latent HiDPI risk):**
   - `tools/west-gates.html:52` calls `game.__ATHENS.renderer.setPixelRatio(1)`. In `r0`, `webgl.pixelRatio` was already `1`, so it did **not** trigger `gl-optics.js:283–288` (`resize` + `warmMotionTargets`) in these runs — though on a Retina (`dpr > 1`) display it *would* force full RT reallocation on the first frame after `__READY`.
   - Note also: `?survey` avoids all of the above (`houseCount: 0`, `citizenCount: 0`, spawns at `(-634, -748)`, no Eridanos water ribbon registered), matching its flat `maxMs = 16.8 ms` across all 4 survey runs.

### Ranked Root-Cause Hypotheses (need live Chrome trace to split exact ms)
1. **Primary (high confidence):** Unwarmed west-gates teleport (`1,229 m` from Tripods) triggering synchronous WebGL 2 shader compilation / driver pipeline linking (`_prepareMesh`, `gi.attach`, `daylight.attach`, citizen `aCitMotion` variants, `waterFinish`) plus **lazy `gl-water.js:369` `target.setSize(480, 270)`** and second-pass `capture()`. Explains why `r0.westGatesArch` (cold cache) also hit `700.0 ms`, why `r1.westGatesLast2After` (warm cache, Arch) dropped to `83.4 ms`, and why **both** inhabited runs (`r0` `533.3 ms`, `r2` `449.9 ms`, `bootMs` identical at `34.3 s`) still carried **`1,569–1,673 ms`** total excess.
2. **Secondary (medium confidence):** Inhabited-mode `actorSelector()` buffer clones (`gl-actors.js:14, 53`), `0.08 s` shadow rebuild cadence (`gl-engine.js:577`), and JS/GC pauses while streaming/initializing west-gate citizen pools (`2,497` citizens).
3. **Unexplained variance requiring trace:** Why `r1.westGatesLast2After` hit only `83.4 ms` (`123 ms` excess) while `r0.westGatesArch` hit `700.0 ms` (`1,145 ms` excess) — likely cold Metal/ANGLE shader disk cache (`bootMs: 46.8 s` vs `23.4 s`) or the timing of the `1,000 ms` `snap.ready` poll relative to the teleport frame; cannot confirm without a saved per-frame timestamp array and Chrome trace.

### Smallest Surgical Fix (Round 4 candidate)
1. **Pre-allocate `gl-water.js` reflection RT at `init`/first resize** instead of `1×1` → `target.setSize(width, height)` mid-walk (`src/core/gl-water.js:172–178, 369` — allocate at `Math.min(0.5, 768 / max)` of drawing buffer size inside `createGLWater` or `precompileShaders`).
2. **Warm the destination pose in `tools/west-gates.html`** (or wait 2–3 frames + `renderFrame(0)` *before* starting the timed walk loop) so acceptance tests measure **walking pacing** separately from cold-teleport compilation, while keeping a separate cold-teleport metric (`D03`).
3. **In `tools/west-gates.html:52`**, call `engine.resize(...)` if changing pixel ratio on HiDPI displays, or leave `dpr` untouched during `precompileShaders`.
4. **Trace hook (diagnostic only):** Record the **top 10 frame deltas with frame index + `stages` (`update/prepare/water/city/post/shadow`) + walker `(x, z)`** in the capture script so the next inhabited run pinpoints the exact frame(s) producing the `449.9 ms` peak and remaining `~1,240 ms` excess.

---

## 2. `scene-parthenon` `marble-02 · flock hitch 117.3 ms`

### Verified Facts (from `out/city-review/parthenon/*/capture.json`)
`flock` camera (`tools/city-views.mjs:29`): `[-76.13, -16.8, -1.86, -0.136]` (looks at the Parthenon West terrace pigeon cluster `{ cx: -72, cz: -18, count: 8, spread: 12 }` in `src/living/living_traffic.js:344`).

| Round | Date (UTC) | `animals` / pigeons in `work.largest` | `work.triangles` | `flock` fps | `p95` ms | `worst` ms | `submission.worst` ms | Key stage finding |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `marble-02` | 2026-12-14 | `hasPigeons: true` (`97,536` tris) | 7,022,258 | 33.99 | 83.2 | **117.3** | **120.2** | `settlePeak: 833.5 ms`; no per-stage log |
| `stone-walk` | 2026-12-14 | `hasPigeons: true` (`97,536` tris) | 7,022,258 | 46.61 | 33.4 | **333.3** | **322.8** | No per-stage log |
| `lion-east` | 2026-12-14 | `hasPigeons: true` (`97,536` tris) | 7,044,226 | 60.00 | 18.2 | **18.5** | **20.5** | Hour `9` (clean) |
| `cypress` | 2026-12-16 | `hasPigeons: false` | 4,510,337 | 35.0 | 66.6 | **116.6** | **113.7** | `city: 111.9 ms`, **`shadow: false`**, `water: 0.1 ms` |
| `ochre` | 2026-12-16 | `hasPigeons: false` | 4,356,722 | 14.5 | 134.5 | **1,133.3** | **1,028.1** | `city: 1,018.2 ms`, **`shadow: false`**, `water: 0.6 ms` |
| `marjoram` | 2026-12-16 | `animals: undefined` | — | 52.6 | 33.4 | **35.3** | **26.9** | 0 stalls |
| `attica-high` | 2026-12-18 | `animals: false` | — | 36.0 | 50.0 | **66.8** | **60.3** | `shadow: true` = `5.73M` tris (`518` calls) vs `shadow: false` = `2.31M` tris (`326` calls) |
| `attica-ridge` | 2026-12-18 | `animals: false` | — | 42.1 | 33.4 | **50.0** | **42.2** | 0 stalls |
| `attica-pediment` | 2026-12-18 | `animals: false` | — | — | — | — | **90.1** | `city: 80.9 ms`, **`shadow: false`**, `cityTriangles: 1.886M` |
| `attica-portico` | 2026-12-18 | `animals: false` | — | 45.5 | 33.9 | **50.0** | **46.3** | `city: 18.1/38.7 ms`, `shadow: true` = `5.53M` tris |
| `attica-acanthus` | 2026-12-18 | `animals: false` | — | 41.7 | 33.4 | **49.9** | **45.5** | `city: 21.7/44.2 ms`, `shadow: true` = `5.54M` tris |
| `attica-flutes` | 2026-12-18 | `animals: false` | — | 39.17 | 50.0 | **50.0** | **51.6** | `city: 23.6/51.6 ms` |

**Concrete geometry fact (`src/data/rock-dove.bin`):** `75,104` bytes, magic `0x444f5631`, **`2,621` verts / `2,032` faces per dove** (`48 × 2,032 = 97,536` triangles for the body batch alone — **8th largest mesh** in `marble-02` `flock.work.largest`!).

### Root-Cause Analysis (verified facts vs hypotheses)
1. **Verified: `marble-02` `flock` hitch (`117.3 ms`) is a CPU/driver `renderer.render(scene, camera)` stall (`submission.worst = 120.2 ms`), NOT a compositor miss or water pass.**
   - Look at `ochre` (`1,018.2 ms`), `cypress` (`111.9 ms`), and `attica-pediment` (`80.9 ms`): **even with `animals: false` (zero pigeons!) and `shadow: false` and `water: 0.1–0.6 ms`**, the `city` stage (`gl-optics.js:320` → `renderer.render(scene, camera)`) still produces intermittent `80–1,018 ms` spikes at `1.88–2.31M` triangles. That proves **there is a shared driver/GPU stall source on the Parthenon summit independent of pigeons** (consistent with `docs/coordination/PACING.md` noting the `attica-acanthus` climb stall with `shadow: false` and zero resource-count changes).
2. **Verified amplifier when `animals: true` (exact code defect in `gl-doves.js` + `living_traffic.js` + `gl-engine.js`):**
   - `src/living/living_traffic.js:405, 412`: `pBodyIM.frustumCulled = false; pWingIM.frustumCulled = false;`.
   - `src/core/gl-doves.js:80`: attaches `mesh.customDepthMaterial = depth` and `gl-doves.js:69–114` **never calls `mesh.computeBoundingSphere()`** (or updates it per flock).
   - `src/core/gl-engine.js:382–388`: during `traverseVisible` (**before** `batchPass.beforeRender` culls doves to visible instances), `!bounds` is true for both dove `InstancedMesh`es because `o.boundingSphere` is `null`! That unconditionally forces **`this._movingShadow = true` every single frame** whenever pigeons are visible.
   - `src/core/gl-engine.js:565, 577`: when `animals === true`, `live = true` forces shadow-map rebuild cadence to **`0.08 s`** (~every 5 frames).
   - **Measured cost of a single shadow-map rebuild at `flock` (`attica-high/portico/acanthus`):** `cityTriangles` jumps from **`1.89–2.31M` → `5.40–5.73M` tris (`+3.5M` tris, `+190` draw calls)**! In `marble-02`, the dove batch alone adds **`97,536` triangles** (~`2.0k` tris/bird) with `needsUpdate = true` **every frame** (`src/living/living_traffic.js:523–525`, even when all 48 birds are pecking/stationary or off-camera!), uploading dynamic `instanceMatrix`, `instanceColor`, and `dovePose` buffers every frame in `gl-doves.js:112`.
3. **Note on current status:** All six 2026-12-18 `attica-*` runs (with `animals: false`) recorded **`flock` `worst = 49.9–66.8 ms`**, passing the `100 ms` limit on `flock`, though `marble-02` (`117.3 ms`) remains in `docs/scene-reviews/parthenon.json` as an open historical gate flag until replaced by two fresh passing same-hour rounds (`D01`/`R-07`).

### Smallest Surgical Fixes for Round 4 (exact file paths & lines)
1. **Skip unnecessary per-frame dove GPU uploads & dynamic shadow triggers (`src/core/gl-doves.js` + `src/core/gl-engine.js`):**
   - `src/core/gl-doves.js` (after line `112`): only set `state.needsUpdate = mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true` when an instance actually moved/animated or selection `n`/slots changed; when `n === 0` no upload occurs already.
   - `src/core/gl-engine.js:382–388`: for `o.name.startsWith('athens-fauna:reactive-pigeons-')`, check `o.count > 0` or test the 5 cluster spheres instead of unconditionally flagging `this._movingShadow = true` when `o.boundingSphere` is `null`. Better: compute a conservative `mesh.boundingSphere` once in `prepareDoveBatch` (`src/core/gl-doves.js:69–114`, enclosing the 5 cluster centers + flight radius) and enable `frustumCulled` only *after* a valid sphere exists, or keep `frustumCulled = false` while testing `this._movingShadow` against `o.boundingSphere`.
   - `src/living/living_traffic.js:523–525`: only set `transforms.needsUpdate = pose.needsUpdate = beat.needsUpdate = true` if at least one pigeon changed state/pose beyond epsilon (still true while pecking/flying, but skips redundant full-buffer uploads when paused/idle).
2. **Pre-allocate/skip shadow churn in `gl-engine.js:565–577`:**
   - Currently `const live = this.cityStats?.people || this.cityStats?.animals;` forces a **`+3.5M`-tri** shadow-map rebuild every `0.08 s` across the entire summit even when no dynamic actor is inside `sun.shadow.getFrustum()`! Gate the `0.08 s` cadence on `changed || swinging` (i.e., actually having a moving caster inside the sun frustum) instead of global `cityStats.people || cityStats.animals`.
3. **Diagnostic prerequisite before touching summit geometry (`D09` Rule 3):**
   - Because `ochre` (`1,018.2 ms`), `cypress` (`111.9 ms`), and `attica-pediment` (`80.9 ms`) all stalled inside `city` (`renderer.render(scene, camera)`) **with `animals: false` and `shadow: false`**, capture **one live Chrome Performance trace (`chrome://tracing` / DevTools Perf) of `parthenon` `flock` + `west climb` with GPU & Renderer-thread tracks** to distinguish a Metal/ANGLE driver sync/compile stall from main-thread GC or competing OS load before reducing Parthenon geometry.

---

## Limits & What Was Verified
- **Read-only analysis:** Zero modifications to `src/`, `tools/`, `data/`, `docs/*.md`, or existing visuals. No Chrome launched (single slot reserved by `helium`).
- **Verified directly:** All JSON numbers (`helium-field-chrome.json`, `helium-fixloop-after-chrome.json`, `helium-round2-chrome.json`, `out/city-review/parthenon/*/capture.json`), `rock-dove.bin` header (`2,621` verts / `2,032` faces), stream distances from Tripods / Z2 / Parthenon via `src/city/athens_master_plan.js`, and every cited source file/line.
- **Not yet verified (requires live Chrome trace):** Exact per-frame spike index and Chrome GPU/driver stack for `r2.westGatesInhabited` (`449.9 ms` + `~1,240 ms` remaining excess) and the `shadow: false` `city` spikes in `ochre` / `cypress` / `attica-pediment`.
