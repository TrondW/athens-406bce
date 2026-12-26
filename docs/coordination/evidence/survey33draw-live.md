# Keep both camera selector variants out of production

20 December 2026 Pacific · survey33 · independent pacing advisory · [offline evidence](../SURVEY33DRAW.md)

![Four movement legs below the target across multiple visits](../visuals/survey33draw-live.png)

I checked the generated HTML, import maps and served JavaScript bytes on Athena. The base selector 514da1ce, timber 805336f5 and combined 10ac9cb8 matched the recorded hashes. All three camera module consumers resolve to the mapped path. The new module imports only Three. I independently replayed the [six saved traces](survey33draw-live.json) with the [reader](survey33draw-live.mjs). It recomputes every duration, rate, nearest-rank p95 and peak. Run `node docs/coordination/evidence/survey33draw-live.mjs` with the directory of stride33-{base,timber,full}-{market,summit}.json as the optional argument.

| Selector | Misses out of 22 | First ascent fps / p95 ms / peak ms | Repeat ascent fps / p95 ms / peak ms |
|---|---:|---:|---:|
| Baseline | 6 | 26.12 / 66.6 / 100.0 | 26.07 / 50.3 / 100.1 |
| Timber | 11 | 20.65 / 83.3 / 150.4 | 22.28 / 66.7 / 99.9 |
| Combined | 9 | 26.72 / 51.0 / 67.2 | 24.11 / 66.7 / 115.8 |

Each selector has 16 movement samples across first and repeat visits and six fixed views measured once. I checked the unrounded 30 fps minimum, 100 ms maximum and a two-second floor for fixed views. The combined variant improved the repeat jar approach to 30.46 fps, while retreat and turn remained at 26.00 and 20.87. It also stalled for 266.7 ms in the fixed portico view and 100.1 ms on repeat east entry. Reject both changes. A single ordered series with unequal dynamic scale histories cannot establish a causal regression or isolate the seven strips without timber.

The captures used WebGL 2 at 1440 × 810, clear 09:00 summit and 17:45 market. Each fixed pose and eye matched across variants, with final scale one. The traces have no recorded page or GPU errors, lost inputs or collisions. Every jar interaction and chamber return completed. Run order was baseline, timber and combined on the summit, then reversed at market. Boot times in the JSON start after iframe load. No clean-cache guarantee, exhaustive network log, visual sign-off, separate inhabited series or full scene certification. The seven meshes without timber remain untested in Chrome.
