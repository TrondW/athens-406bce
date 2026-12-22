# River motion return · 21 December 2026

[Original review](riverreview-20261222.md) · [Repeat harness](evidence/bank79-repeat.mjs) · [Source inventory](evidence/bank79-repeat.json) · [Architecture log](evidence/bank79-repeat-p0-report.json) · [Inhabited log](evidence/bank79-repeat-p1-report.json)

Released motion slot c98d11c7-f156-4326-8c6c-431112a681fc. Chrome, 1024 × 576, M4 Max. Each population mode reused one scene and the same 50 batches. The harness loaded the original fan generator from 6d03eaa. It swapped only herb geometry and material in old, new, new, old order at each start. Each pass settled for 22 frames. The walker then moved forward and turned for 24 frames. Positions vary with frame timing. Capture happened separately. This isolates the model change within a renderer. It cannot certify machine idleness.

| Route | Original median / p95 / max ms | Revised median / p95 / max ms |
|---|---|---|
| Four river starts, architecture | 66.3 / 100.0 / 150.9 | 50.1 / 100.0 / 316.7 |
| Shade and lane, architecture | 33.7 / 66.7 / 83.1 | 49.9 / 83.3 / 116.6 |
| Four river starts, inhabited | 66.8 / 134.2 / 416.7 | 66.7 / 100.8 / 150.0 |
| Shade and lane, inhabited | 50.1 / 83.3 / 116.7 | 50.0 / 83.3 / 116.7 |

Nearest rank over 192 river intervals and 96 controls per mode and model. The previous p95 regression did not repeat at the rivers. Long individual frames occurred with either model. No errors, hidden events or failed requests. Both warning buffers filled with the same Three.js warning about already non-indexed geometry. Neither bank builder calls toNonIndexed. Further host profiling is needed to attribute the stalls.

The 32 consecutive native retreat frames use suffixes a through h at the [bridge](evidence/bank79-repeat-p0-banka.png) and [bend](evidence/bank79-repeat-p0-benda.png) in architecture, then the [bridge](evidence/bank79-repeat-p1-banka.png) and [bend](evidence/bank79-repeat-p1-benda.png) inhabited. Near flowering stems remain attached. Fine tips still break into pixels against gravel by the [eighth frame](evidence/bank79-repeat-p1-bankh.png). Do not treat this as full temporal acceptance. The shared timeline check also remains open.
