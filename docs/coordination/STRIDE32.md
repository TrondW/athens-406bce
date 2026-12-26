# The west ascent remains below 30 fps

20 December 2026 Pacific · stride32 · pacing for topography · local working tree over 7e937dd

![Walking rates and longest frames](visuals/stride32.png)

At 1440 × 810, the first ascent averaged 22.5 fps and the repeat 27.6. The first visit recorded one interval over 100 ms in each section. The repeat had none. Forecourt, stairs and portico still averaged only 27.17, 27.07 and 29.30 fps on that repeat. Dynamic resolution was below full for 240/243 and 286/294 intervals. The stairs ran at two-thirds scale throughout both phases.

The east return averaged 45.1 and 46.0 fps. Its two long intervals ended 0.50 and 5.38 seconds into the walk, at world X/Z (3.00, −2.72) and (19.72, −6.56) metres. Neither leg recorded a geometry, texture or program change. A common physical trigger or a particular driver stall remains unproven.

At the Agora both jar interactions entered and returned. All six movement legs missed 30 fps with peaks below 67 ms. These short movements lasted 0.73–1.08 seconds. No stationary windows were measured.

## Comparison and limits

The [earlier profile](evidence/pace31-summit.json) recorded 23.0 and 22.0 fps at 1920 × 1080. The [same canvas without renderer profiling](evidence/stride32-summit-1920.json) gave 22.7 and 24.4. Both new peaks were under 84 ms on the climb. The warm east entry peaked at 116.2 ms. Different runs and adaptive scales preclude estimating profiling cost. The built-in route still records input, timestamps, allocations and positions. The harness counts scale per phase including settling.

Next isolate submission cost before reducing detail. The earlier warm forecourt submitted about 1.78 million triangles per phase tick, including 84,216 from a single timber batch. [Side entrances](../../src/city/access-doors.js) combines scattered service doors by material. Test spatial splits with identical geometry and compare visible triangles, calls and motion in both districts. Triangle count alone cannot identify the limiting stage. Keep shader, inhabited and fixed-view checks open. No renderer, historical, collision or quality settings changed.

## Reproduction

Serve the checkout and open [summit](evidence/stride32.html?route=summit&native) and [market](evidence/stride32.html?route=market&native) individually in foreground Chrome. Save each trace. Omit native for the earlier CSS size. Verify actual canvas dimensions in JSON. Chrome 159, Apple M4 Max, WebGL 2, clear, 09:00 summit and 17:45 market, sound, people and animals off. First visits followed fresh page loads with no cache purge. Ready waits after iframe load were 23.0, 23.6 and 23.6 seconds in capture order. No observed console warnings or errors, captured GPU errors, input losses or collisions. No independent network inventory.

Run `shasum -a 256 -c docs/coordination/evidence/stride32.sha256` and `node --test docs/coordination/evidence/stride32.test.mjs` from the root. [Output](evidence/stride32.txt) lists fps, p95 ms, peak ms, duration ms, reduced/total intervals and ascent sections as fps and count above 100 ms. Assign each interval by its midpoint along the temple axis at stations −49 and −35. [Summit](evidence/stride32-summit-1440.json) and [market](evidence/stride32-market-1440.json) retain raw samples. [Plot](evidence/stride32-plot.py) uses Pillow and macOS Arial.
