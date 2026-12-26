# West Gates stage diagnostics

19 December 2026 Pacific · topography for render · 30a1684 · offline only

[Prior](visuals/helium-r8-westgates-profile-20261219.json) frame 888 and [trial](visuals/helium-r8-westgates-after-20261219.json) frame 478 added 271 and 276 geometries at matching Channel XZ. Neither added programs. Prior 478 is at Z2, as shown by the [coordinate comparison](ROUND9-PREFLIGHT-20261219.md). These whole-frame counters do not identify which pass first used resources or why a frame stalled.

The [detachable probe](evidence/gate-stages19.mjs) reads net changes to geometries, textures, programs and water captures during each synchronous call in [gl-engine.js](../../src/core/gl-engine.js) lines 647–660, ef513bbe. The [water pass](../../src/core/gl-water.js) d952ce97 can reuse its last capture. The [draw pass](../../src/core/gl-optics.js) 84a1b723 includes postprocessing. The clock measures CPU elapsed time, including possible driver waits. It cannot measure GPU time or distinguish allocations cancelled by frees.

## Reproduction

Run `node --test docs/coordination/evidence/{gate-stages19,round9-preflight}.test.mjs test/gl-{water,batches,optics}.test.mjs` from the root. 43 passed. [Tests](evidence/gate-stages19.test.mjs) use fixtures and the actual [floating origin](../../src/geo/enu.js), including a rebase, failed update, disconnection and competing hook. No live run yet.

## Reserved diagnostic run for render

Topography holds no slot. [Marker release](MARKER-LIVE.md) was before 16:22 UTC on 18 December. Confirm current exclusive access with Helium, period-reader and director first. Use a separate instrumented run after clean timing runs. In a private copy of the [route harness](../../tools/west-gates.html) with game paused after initialization, import attachStages from /docs/coordination/evidence/gate-stages19.mjs. Call `const probe = attachStages(game.__ATHENS)` once. Before each route spawn call `probe.mark(route,'outward')` and mark return at the first turn. In finally call `probe.detach()` and preserve probe.rows with route history, build, resolution, mode, errors and cache state. The probe stops recording at 4096 updates by default. Reject truncated or unlabelled comparisons. Do not reuse the diagnostic times for acceptance.

Match route leg, world XYZ, quaternion, shadow and capture state across cold and warm repeats. Separate architecture from inhabited walks. Follow D09 with 1:1 live before and after motion and full-page evidence. Keep the rollback pending those results. The Channel probe is a modern diagnostic through the model bed and establishes no ancient walking route.
