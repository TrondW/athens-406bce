# Summit and market • measured frame costs

19 December 2026 Pacific · topography after render · working tree over 30a1684 · [hashes](evidence/pace23.sha256)

**Keep pacing blocked.** At 30 fps the whole frame has 33.3 ms. Even on frames that reuse the sun map the city draw alone exceeds that budget on both approaches. Use visible batch and triangle counts to isolate expensive groups in the forecourt and during the market turn. Recheck the same scene and views with full detail. The data cannot isolate a single offending asset or establish GPU execution time.

![First and warm draw costs](visuals/pace23.png)

| Segment | First fps | Warm fps | Warm p95 / worst ms | Warm cached median triangles / calls |
|---|---:|---:|---:|---:|
| Summit climb | 22.46 | 24.80 | 66.7 / 133.4 | 1,610,934 / 293 |
| West chamber in | 41.62 | 43.90 | 50.0 / 67.2 | 290,765 / 73 |
| East chamber in | 38.97 | 33.80 | 50.1 / 133.4 | 593,415 / 83 |
| Market approach | 21.80 | 25.85 | 50.1 / 66.7 | 2,411,243 / 511 |
| Market retreat | 27.54 | 26.44 | 66.7 / 67.5 | 2,239,028 / 503 |
| Market turn | 30.00 | 20.93 | 66.6 / 66.6 | 3,103,287 / 564 |

The warm turn samples just 12 cached draws. Cached median water submission was 0.1 ms on the warm approaches. This does not rule out isolated water shader stalls. [Summit](evidence/pace23-summit.json) and [market](evidence/pace23-market.json) preserve raw movement, both returns, scale reductions and fresh versus cached shadow profiles. No sampled hits or recorded GPU errors. See [the archive comparison](PACING23.md) and [separate Athena occupied walk](ATHENA23.md).

Chrome WebGL 2, ANGLE Metal on Apple M4 Max, 1440 × 810 CSS and 1920 × 1080 drawing buffer. Dynamic resolution enabled. First route after page load and warm repeat share a browser cache. No fully cold cache claim. The project walker uses normal key flags and simulated conversation. No ambient people or animals in the timing comparison. No change to the summer 406 BCE model, no historical inference and no performance approval.

After reserving exclusive foreground timing, open [summit](http://127.0.0.1:8080/docs/coordination/evidence/pace23.html?route=summit) and [market](http://127.0.0.1:8080/docs/coordination/evidence/pace23.html?route=market) separately. Save each trace to a new archive. Run `node --test docs/coordination/evidence/{pace23,pacing23}.test.mjs test/city-gate.test.mjs`. Require matched live D09 and a separate performance verdict after any fix.
