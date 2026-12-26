# Cull long strips in the main camera pass

20 December 2026 Pacific · draw33 for pacing · local tree over 87fd175 · independent offline investigation

![Comparison of omitted triangles for two offline walks](visuals/draw33.png)

Seven static meshes together offer a larger reduction in submitted geometry than the timber doors on both sampled paths. The renderer can reuse its [existing clipping and index selection](../../src/core/gl-sections.js) without changing the scene, walking surfaces or baked lighting. This result qualifies a candidate for a timed trial. The performance hold remains.

| Mean triangles skipped per frame | West climb | Jar approach |
|---|---:|---:|
| Three gravel strips | 71,173 | 48,768 |
| Steep road stair flights | 37,464 | 0 |
| Bridge stone and coping | 24,391 | 23,808 |
| Peripatos sacred walkway | 11,360 | 11,351 |
| Seven meshes combined, rounded once | 144,387 | 83,927 |
| Timber alone, same selector | 75,818 | 69,240 |

[Summit profile](evidence/pace31-summit.json) and [market profile](evidence/pace24-market.json) both submit all eight labels in the opening phase. The warm summit climb logged 224 shadow reuses and 13 updates. Its cached median city submission took 42.6 ms for a median 1,601,050 triangles and 279 calls. The warm approach recorded 29 reuses and four updates with 29.1 ms, 2,348,894 triangles and 511 calls. These CPU intervals can include driver waiting. They cannot separate shader time from other GPU work or predict a speedup. Prior [door trial](evidence/doors24.patch) included hardware and stone. The director recorded a slower market result. Keep the tests separate.

## Mechanism and reproduction

A full reach can have a sphere spanning kilometres. The Kephisos upper gravel submits 48,768 triangles even though all its padded runs fall outside these simulated views. Existing stair clipping trims the ends of one draw. The [sparse selector](../../src/core/gl-sparse-runs.js) can also skip unseen middle ranges. Retain opaque, immutable, non-displaced geometry, source ordering, stale attribute checks and the [shadow and reflection fallback](../../src/core/gl-batches.js).

At the root run `shasum -a 256 -c docs/coordination/evidence/draw33.sha256` then `node docs/coordination/evidence/draw33.mjs` against that revision. The [replay](evidence/draw33.mjs) compares stock geometry to temporary clones with staticFittings enabled. Use its exact trial expression in fixedFittings for an isolated field test. The timber comparator stays outside the proposed change. No files under src changed in this study.

The replay uses the production heightfield horizon and batch pass, 294 warm [climb](evidence/stride32-summit-1440.json) and 30 [approach](evidence/stride32-market-1440.json) eye positions, 56° vertical field, 16∶9 and no camera jitter. Summit pitch follows the stair curve. Market yaw is −1.56 rad and pitch −0.24 rad. At −0.45 and −0.12 rad the market trial still removed 85,047 and 83,935 triangles. The [measurements](evidence/draw33.json) exclude head motion, room occlusion, streaming changes, GPU work, dynamic index upload cost and shadow refresh. The script checks source restoration after every step, secondary camera fallback and a forced shadow refresh covering all selected meshes. [Plot source](evidence/draw33-plot.py) uses Pillow and macOS Arial.

The 44 checks in `node --test test/gl-{batches,horizon,sections,terrain-ranges}.test.mjs test/attic-waters.test.mjs test/city-{gate,profile,walk}.test.mjs docs/coordination/evidence/stride32.test.mjs` passed. A performance critic still needs exclusive foreground Chrome comparisons at 1440 × 810, including full-resolution matched captures near the affected stairs, rivers, bridges and walkway. Preserve the 30 fps and 100 ms limits on all legs, cold and warm, with scale, errors and independent inhabited checks. Reject a slowdown, visible loss or regressed shadows. No live or historical verdict.
