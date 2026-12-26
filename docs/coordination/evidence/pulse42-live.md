# Summit pacing diagnostic • 21 December 2026

Both ascents below the Parthenon's west porch still fall short. Focus the next trial on city submission, including traversal, renderer sorting, buffer preparation and driver backpressure. Smaller city targets were already active for 289 of 292 first-climb frames and 278 of 281 repeat frames. A smaller pixel budget alone has weak support here. The GPU queries cover the city draw only. Other GPU passes, queue waits and query overhead remain possible contributors.

## Bounded field record

Delegated topography booking 575325d0-ab95-462c-8f15-a68191bbff33. Chrome 159 on Apple M4 Max via ANGLE Metal. WebGL 2 with optics on, 720 × 405 CSS at device ratio 2, clear 09:00 local solar time, people and animals off. One summit timer page opened at 18:57:22 UTC. The iframe ran two consecutive traversals and three stationary views. Maximum 210 s page duration with 3 s animation timeout, 240 s server timeout. No game clock, quality, production or saved scene changes. The tab closed after the save and disappeared from Chrome's inventory. The server exited with status zero. The slot was released at 18:59:31 UTC.

[Archive summary and raw trace digest](pulse42-live.json) • [selected stable inputs](pulse42.sha256) • [preflight](pulse42.md) • [trace reader](pulse42-read.mjs) • [chart](pulse42-live.py)

Raw local evidence is in out/pulse42-summit-a/trace.json. All 20 recorded runtime and harness input hashes matched at both boundaries. The separate manifest including the reader and tests also matched. No page, logged Chrome warning or error, GPU validation, failed resource, hidden interval, contact, lost input or probe fault surfaced. Inspection covered the tab log available after opening. Boundary checks cannot establish exact runtime bytes, complete system idleness or driver state. Teammates were asked to pause heavy jobs. This single instrumented sample has neither an uninstrumented control nor a market or inhabited counterpart. It cannot certify pacing or speedup.

## Timing screen

| Measure | First | Repeat |
| --- | ---: | ---: |
| Full ascent fps | 27.37 | 26.38 |
| Raw frame p95 / worst ms | 66.5 / 83.3 | 64.8 / 81.8 |
| Cached city draws with valid GPU pairs | 279 | 268 |
| CPU wall median / p95 ms | 32.90 / 48.00 | 35.60 / 48.60 |
| GPU elapsed median / p95 ms | 2.44 / 4.10 | 2.45 / 4.30 |
| Median draw calls | 278 | 269 |
| Median triangles | 1,600,036 | 1,594,028 |
| Frames with recorded program or resource changes | 13 | 0 |

Each ascent covered the forecourt, stairs and portico by held W. Both rose 7.59 m with 32 recorded footsteps. Across the entire trace, 3,135 valid cached city pairs survived, with 187 other draws excluded from GPU timing. No disjoint, invalid or timed-out pair entered the summary. The paired frame counts on each ascent match the independent cached counts from the existing profiler. Its cached city wall medians were 33.0 and 35.7 ms. This is a cross-check within the same run. CPU wall time can include stalls. GPU time can include gaps. The intervals can overlap.

All eight chamber entry and exit legs cleared the frame screen, at 40.80–48.48 fps. Three fixed views cleared it at 46.15, 52.37 and 53.32 fps. The longest raw interval across all 13 windows was 83.4 ms. The two ascent averages still miss the 30 fps floor. The repeat miss persists without recorded resource changes. Neither the climb bottleneck nor the first-minute market hitches are resolved.

Reproduce the summary and chart from the repository root. The additional reducer test brings the affected suite to 40 passing tests.

```sh
node docs/coordination/evidence/pulse42-read.mjs out/pulse42-summit-a/trace.json | cmp - docs/coordination/evidence/pulse42-live.json
python3 docs/coordination/evidence/pulse42-live.py
node --test docs/coordination/evidence/pulse42.test.mjs test/city-profile.test.mjs test/gl-optics.test.mjs test/city-gate.test.mjs
```
