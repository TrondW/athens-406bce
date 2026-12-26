# Load and speed check, 26 December 2026

Measured on the owner's 14-core Mac with 36 GB, in headless Chrome with an empty profile. The Mac was not always idle during the load runs, so differences of two or three seconds between them mean nothing.

## Loading from the public address

`first`: nothing in the cache. `second`: everything in the cache, a new page. The old version is `133c974` (25 December), the new one `313c4ed`. The two show what the new hero cost; the quicker start came before both of them.

| | Title shown | Control | Download | JavaScript memory |
| --- | --- | --- | --- | --- |
| Old, first | 0.5 and 0.9 s | 40.9 and 37.6 s | 105 MB | 5.0 and 5.3 GB |
| New, first | 0.3 and 0.3 s | 40.1 and 37.7 s | 111 and 109 MB | 5.5 and 4.9 GB |
| Old, second | 0.5 and 0.5 s | 31.9 and 31.3 s | 0 | 4.9 and 5.4 GB |
| New, second | 0.1 and 0.2 s | 33.1 and 34.9 s | 0 | 5.0 and 5.4 GB |

The new hero and his wardrobe cost some 5 MB. On a second visit the new version was one to three and a half seconds slower in both pairs; that is hardly more than the runs differ among themselves.

**What takes the time.** Not the network: with everything in the cache it is still more than 30 s. One processor core builds the city while the others wait. The profile is flat. Monuments take 7 to 10 s, houses 4 to 5, walls and roads 4, plants 3, townspeople 2, shaders and the first upload to the card 5 to 7. No function of our own takes more than 1.2 s.

- `src/living/folk-clips.js` `bake`: 1.2 s for the movements of the townspeople. It needs no page and could run in a worker.
- `agoraSurface` in `src/city/procession-dressing.js`: 1.2 s, nearly all for the flights of steps across steep roads. Since then its lookup has been rewritten; the heights are the same.
- The large step would be to build whole districts in workers. It has not been started.

## Walking

Fifteen routes at 1920 × 1080, `tools/speed-lab.mjs OUT --walk --size 1920x1080`: the median frame is 16.6 to 16.8 ms on every one (60 pictures a second), 95 of 100 frames stay under 19.5 ms. Changing clothes and calling in a visitor pass without a dropped picture, but for one frame of 33 ms.

Single halts remain. The places below had the long ones; elsewhere there was at most one per walk, of 52 to 64 ms. Each place was walked twice, once plainly and once with `--slow`, which records the cause.

| Where | Plain run | With `--slow` | Cause |
| --- | --- | --- | --- |
| Agora | 139, 271, 372, 52 ms | 153, 80 ms | The first is the arrival of the townspeople after the jump there. The 80 ms are spent waiting for the graphics card. The two longest did not come back in the traced run, so their cause is not known. |
| Inner fields (−1129, 102), after 3.6 s | 235 ms | 235 ms | Waiting for the graphics card, most likely something drawn for the first time. Which object is not known. |
| Street of the Tripods | 94 ms | 98, 159, 109, 70 ms | The 94 and 98 ms are `leafChart` in `src/plants/leaf-chart.js`, which draws the ivy leaf when the first ivy comes near; it could be drawn while loading. The 159 and 109 ms wait for the graphics card, the 70 ms are a shader that was still being compiled. |
| Parthenon | 66, 149 ms | 61 ms | The first is the arrival of the townspeople. The 149 ms were not traced. |

The walks jump from place to place. In the game most such jumps happen behind a black picture. Whether someone who arrives on foot meets the same halts was not measured.

## Not measured

A phone, a tablet, a gamepad, a Mac with 8 or 16 GB, Windows, Firefox and Safari. Five gigabytes of memory is too much for many of them.

## Tools

`tools/speed-lab.mjs` (`--cpu` for loading, `--walk`, `--slow`), `tools/load-lab.mjs` for two versions side by side, `tools/city-bench.mjs` for fifteen places against another copy, `tools/heap-lab.mjs` for memory.
