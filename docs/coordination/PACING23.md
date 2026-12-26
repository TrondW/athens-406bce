# West climb • prioritise the forecourt

19 December 2026 Pacific · lane23 for topography · working tree over 30a1684 · archive-only analysis

**Test sustained city submission in the opening 15 m first.** Of 28 frame intervals over 100 ms, 26 were in the forecourt. Acanthus accounts for 21 of those 26. Its consecutive 1,300 and 1,050 ms intervals span 0.88–1.57 m from the start. No single point stalls in all runs. Even assigning zero time to all over-100 ms frames and keeping their count leaves every climb below 30 fps.

![Long intervals along the archived climb](visuals/pacing23.png)

## Same route, different bottlenecks

The six quiet, visible WebGL 2 rounds from 18 December UTC at 09:00 used 1440 × 810 with dynamic resolution. See [PACING](PACING.md) for pose matching and capture limitations. [Market walk](../../tools/market-walk.js) begins at station −64 and changes labels at −49 and −35. The [reader](evidence/pacing23.mjs) projects each timestamped position onto the [temple axis](../../src/world/parthenon-axis.js) and assigns the complete interval to its midpoint. Using either endpoint yields the same forecourt stall count. Timed distance is 36.477–36.522 m. The subsequent 0.271 m coast during settling is excluded.

The last three columns show a sensitivity test. Only intervals above 100 ms are replaced by the 33⅓ ms budget, with original positions held fixed. These are calculated rates, not new runs.

| Attica round | Actual fps | Stalls | Forecourt fps | Stairs fps | Portico fps |
|---|---:|---:|---:|---:|---:|
| High | 21.62 | 0 | 19.78 | 22.46 | 23.82 |
| Ridge | 26.38 | 4 | 24.57 | 31.97 | 30.23 |
| Pediment | 28.78 | 1 | 27.79 | 28.21 | 32.98 |
| Portico | 26.58 | 0 | 24.54 | 26.42 | 31.16 |
| Flutes | 24.87 | 1 | 21.45 | 26.42 | 31.39 |
| Acanthus | 17.49 | 22 | 24.53 | 26.31 | 29.05 |

The first phase remains slowest in all six. Its net excess over budget after replacement is 5.232 seconds across 596 intervals, against 2.450 seconds on the stairs and 0.101 in the portico. This simple calculation does not replay input, simulation or resolution decisions.

## Next controlled fix

Instrument the [city draw](../../src/core/gl-optics.js) at renderer.render(scene,camera) with the existing [cached-shadow profile](../../tools/city-profile.js). Capture position, visible batches, scale, CPU and GPU times together through stations −64 to −49. If excess geometry is confirmed, test conservative eye-only culling on the largest partially visible monument batches. Keep all shadow casters and quality settings. Retain the water shader and startup compilation checks. Archived climb-wide summaries cannot identify per-frame causes, GPU cost or current hardware behaviour.

Retain the summer 406 BCE default and the unresolved [period findings](ATHENA-PERIOD.md). No historical inference follows from camera distances. D09 live matched 1:1 cold and warm walks with exclusive foreground access, both chamber returns, 17:45 market approach, turn and retreat, separate inhabited checks, error log and independent performance review remain open. No live capture or scene change.

Run `node --test docs/coordination/evidence/pacing23.test.mjs test/city-gate.test.mjs` at the repository root. Eleven checks passed. [Results and archive hashes](evidence/pacing23.json) include every stall and 4 m bins. The final bin includes the remainder.
