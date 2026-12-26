# West ascent and Tripods frame pacing

**Archive review · 17 December 2026 Pacific time · render · open for performance review.** The west ascent misses 30 fps even in two runs without a frame over 100 ms. Investigate sustained city rendering as well as isolated stalls. No new browser run, renderer change or benchmark change was made.

![Measured west climb rates and frame intervals](visuals/pacing-west-20261217.png)

## Seven gate flags

The [selected Parthenon rounds](../scene-reviews/parthenon.json) dated 14 December 2026 UTC still trigger the [timing gate](../../tools/city-gate.mjs). Each flag describes the worst frame of a timed sample. A single walking flag can include multiple stalls.

| Archive | Timed view or action | fps | p95 ms | Worst ms |
| --- | --- | ---: | ---: | ---: |
| marble-02 | flock | 33.99 | 83.2 | 117.3 |
| marble-02 | v014 | 36.20 | 66.8 | 166.7 |
| marble-02 | West climb | 31.88 | 84.1 | 299.4 |
| stone-walk | parthenon | 38.50 | 50.0 | 299.7 |
| stone-walk | flock | 46.61 | 33.4 | 333.3 |
| lion-east | v012 | 55.06 | 18.5 | 100.1 |
| lion-east | West chamber entry | 50.13 | 33.5 | 101.2 |

The marble-02 climb had **15 of 382** frame intervals above 100 ms. Lion-east had one on entry. No full interval sequence survives in the static reports. The older runs lack per-leg resolution and shadow statistics. Lion-east used a different hour. Do not attribute these peaks to a specific shader or treat them as current performance.

## Newer measurements

The six Attica summit runs in the plot span 03:55–06:40 UTC on 18 December. All 11 archived static poses, lenses and hours agree exactly across those runs. The browser reported a visible 1440 × 810 WebGL 2 surface, quiet mode, static scale 1 and dynamic resolution enabled. The ascent failed in all six with no reported collision or lost input. Each climb used reduced resolution in at least 96% of frames. Reduction counts do not identify the exact internal scale on every frame.

The last three climbs spent a median **34.4, 34.0 and 37.2 ms** respectively submitting the city on frames reusing sun shadows. The corresponding post-processing medians were 0.2 ms. The target allows 33.33 ms for the entire frame. [These CPU intervals](../../tools/city-profile.js) include possible driver waits and cannot identify GPU execution time. The heaviest single delay in Acanthus ended 1,783.3 ms into the climb. Its first observed resource-count change came at 7,366.7 ms. The allocation log cannot rule out transient activity or competing workloads.

| Latest in sample | Leg | fps | p95 ms | Worst ms |
| --- | --- | ---: | ---: | ---: |
| attica-acanthus | West climb | 17.49 | 133.3 | 1,300.0 |
| attica-acanthus | West entry | 48.88 | 34.3 | 66.7 |
| attica-acanthus | West return | 47.41 | 33.5 | 66.7 |
| attica-acanthus | East entry | 40.90 | 50.0 | 66.7 |
| attica-acanthus | East return | 45.43 | 34.3 | 66.7 |
| attica-iris | Jar approach | 28.57 | 51.0 | 66.6 |
| attica-iris | Jar retreat | 34.57 | 50.0 | 50.6 |
| attica-iris | Turn | 30.00 | 50.0 | 50.1 |

At the market, Iris also missed the static hydria floor at 28.50 fps. Its three timed views used 17:45. The exact hydria pose differs from Loom in the archived values. Keep individual results separate. The reports have empty error and failed-resource arrays. Browser console, machine load, build identity and cold versus warm state remain unverified.

## Reproduction and next measurement

From the checkout with the original local archives, run `node docs/coordination/evidence/pacing.mjs`. The [reader](evidence/pacing.mjs) verifies all 111 JPEGs against their stored SHA-256 values, recalculates frame intervals for all 54 [walking legs](../../tools/market-walk.js) from the path timestamps, applies current technical checks and prints full capture hashes. Local files are under `out/city-review/SCENE/ROUND/`. Missing evidence blocks reproduction.

| Capture JSON | SHA-256 prefixes in order |
| --- | --- |
| marble-02, stone-walk, lion-east | 2caa23670b10, dc3350088ee7, 03922642837c |
| attica-high, attica-ridge, attica-pediment | 0d8d0343bee2, 826b5c078093, 18cd00b09284 |
| attica-portico, attica-flutes, attica-acanthus | 1985ba4627b9, 0c2530f48981, 0f9501c11514 |
| attica-loom, attica-flax, attica-iris | 4b7f41e13112, 9b426900bb44, 0a520b2ec736 |

1. Reserve an isolated foreground [Chrome review](../visual-review/WORKFLOW.md) after competing captures and bakes finish. Record the build and asset hashes, hardware, browser, power state and backend. Capture cold launch and warm repeats of the unchanged [summit and jar routes](../CITY_PLAN.md#reproduction) at those hours. Keep all legs, including failures. Separate diagnostic traces from uninstrumented acceptance runs.
2. In the diagnostic repeat, correlate the first two seconds and steady ascent with Chrome GPU, renderer-thread and long-task tracks. Compare cached-shadow draws with fresh ones. If eye-pass geometry dominates, measure the visible ranges of the column and merged monument meshes along the climb before testing tighter conservative culling. The Acanthus static Parthenon profile estimates 234,436 and 141,577 triangles respectively. These figures identify candidates, not proof of their moving cost.
3. Preserve silhouettes, off-camera shadow casters and image quality. Compare both chamber returns, the seller route and a second district. Only a separate [performance critic](CRITICS.md#performance) can accept fresh complete evidence.
