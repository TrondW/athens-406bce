# Independent review of the west ascent probe

21 December 2026 UTC · pulse61-reader · performance · pacing

**Exclude this run in full.** Chrome hid the page for 8.1 ms. After aligning host and game clocks the event spans 91,335.3–91,343.4 ms on the second control’s west forecourt. All instrumented draws preceded it. The recorded background error disqualifies the session regardless of when the tab recovered. The [receipt](evidence/pulse61-aborted.json) identifies the archived trace. Its SHA-256 matched. No GPU error, failed resource or source drift was recorded. The trace cannot certify a clean console.

The clear 09:00 scene used Chrome 159, WebGL 2 on Apple M4 Max via ANGLE Metal, 1440 × 810 output at 720 × 405 CSS pixels, without people or animals. Boot took 18.452 s. The four visits shared a page and reference camera. Only the first followed load. There was no fresh cold repeat. Dynamic resolution produced 272 primary detail ascent draws at 960 × 540, 14 at 1138 × 640 and three at full size.

## Reconstructed movement intervals

Each cell gives frames per second, p95 and peak in milliseconds. I differenced elapsed path times for each movement leg and used nearest ranks. All 12 legs ran for at least two seconds without reported lost input or collision. Every ascent falls below 30 fps. Both control ascents exceed 100 ms. The split ascent peaks at exactly 100 ms. None qualifies for acceptance.

| Visit | West climb | Chamber inward | West return |
|---|---|---|---|
| First control | 27.81 / 66.6 / 150 | 46.87 / 34 / 50.9 | 47.68 / 34.2 / 66.6 |
| Split | 28.41 / 50.3 / 100 | 46.67 / 49.9 / 66.7 | 46.07 / 49.9 / 83.3 |
| Detail | 27.09 / 66.6 / 83.4 | 47.68 / 49.6 / 66.6 | 46.46 / 33.7 / 50 |
| Second control | 26.37 / 66.6 / 150.1 | 39.91 / 50 / 66.7 | 44.73 / 50 / 50.5 |

## Next measurement

![Paired callback times for the rejected west ascent](visuals/pulse61-reader.png)

The [split observer](evidence/pulse61.mjs) clocks the primary instance count assignment in [the batch callback](../../src/core/gl-batches.js). I independently reproduced the sample counts and batch and total timing quantiles for all eight [excluded groups](evidence/pulse61-excluded.json). In the detail ascent the interval before that assignment exceeds the remainder in 288 of 289 renders across all sizes. It accounts for 79.86% of cumulative callback time. Even among the 26 slowest cached 960 × 540 renders the earlier part dominates 25. These samples overlap.

Prioritise a visible isolated repeat with controls and separate measurements of terrain setup, batch selection and geometry switching. All occur before the counter. The split alone cannot assign cost to one of them, measure GPU time or predict savings. The later interval includes wrapper overhead. Keep fixed views, east chamber, market jar approach, turn and retreat, inhabited runs and district repeats open.

Run the [independent script](evidence/pulse61-reader.py) from the repository root against the archived trace, then the [plot](evidence/pulse61-reader-plot.py) against the [saved measurements](evidence/pulse61-reader.json). Each leg stores visit, direction, sample count, elapsed milliseconds, fps, p95 and peak. Split arrays store count, earlier interval wins, cumulative earlier fraction and median milliseconds before, after and across the primary render.

```sh
python3 -B docs/coordination/evidence/pulse61-reader.py
python3 -B docs/coordination/evidence/pulse61-reader-plot.py
node --test --test-concurrency=1 docs/coordination/evidence/pulse6{0,1}.test.mjs test/city-gate.test.mjs
```
