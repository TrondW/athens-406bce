# The last few metres to a shared lane

18 December 2026 UTC · services · topography · R-0039 · offline model study for the [lane audit](LANES.md)

![Stored support profiles, trial outcomes and next inspection points](visuals/lane-returns-20261218.png)

**Keep all 411 gaps open.** The [independent plan check](LANES-REVIEW.md) identified five particularly short gaps between isolated entrances and shared wear. The new controller replay tried those and 34 longer references, one per pocket with an eligible first line. The 152 other pockets and 77 blocked plots need a different approach. The 154 plots outside the audit are separate.

## Where an apparent connection fails

| Landing | Reference | Length | Result across three return trials | Next inspection |
| --- | --- | ---: | --- | --- |
| [9625](../Reconstruction.html#lot--303-5271) | shared 4899 | 1.54 m | Three clean returns | Only 0.179 m of outward motion. Check a side exit around the stair cheek and the turn onto wear. |
| [799](../Reconstruction.html#lot-296--6945) | shared 384 | 1.55 m | Three clean returns | Only 0.136 m outward. The centreline passes within 0.409 m of another stair reservation. Trace both neighbouring entrances. |
| [1458](../Reconstruction.html#lot--6482--6049) | shared 784 | 2.53 m | Two trials lost ground contact | The positive offset alone stayed grounded. Inspect the tread and width toward the Sacred Way. |
| [8122](../Reconstruction.html#lot-1154-2780) | shared 4033 | 3.28 m | All three lost ground contact | The negative offset also hit a terrace edge. Trace a turn away from the change in level. |
| [6978](../Reconstruction.html#lot--6642-1413) | shared 3575 | 4.99 m | All three stalled on return | The line runs back past the front. Look for an outward descent instead of climbing the ledge. |
| [9574](../Reconstruction.html#lot--800-5045) | shared 4819 | 8.75 m | Three clean returns | The line intersects the basement reservation centred on (−98.761, 520.408). Keep the footprint protected. |

The first two lines run almost sideways from the last tread. The [planner](../../pipeline/residential-paths.mjs) reserves space around the full stair. A moving player can stand on a tread where the generator will not place a dirt path. Compare the [landing rules](../../src/city/access-paths.js) and [geometry check](../../test/service-lanes.test.mjs). The stair and basement tests identify conflicts to investigate. They do not isolate a unique cause of disconnection or establish public access.

## Replay and limitations

Run `node tools/service-walk.mjs --lane-probes --carts` and compare the JSON lines with the [archive](evidence/lane-returns.json). Run `node --test test/service-lanes.test.mjs test/service-paths.test.mjs` for the register, offsets and planning rectangles. The [probe](../../tools/service-lanes.mjs) reads [the ranked references](evidence/lanes.json) and checks the atlas and route hashes. Atlas d6670938, routes ee7d6d60, side doors 6b46bf30, lane ranking 7d306a6d. Reproduce the diagram with ImageMagick on macOS using `node tools/atlas-evidence.mjs lanes /tmp/athens-lanes-repeat.png` and an unused filename.

- The walker starts at the model landing, heads towards the reference and returns on the same line. Repeat at −0.12 and +0.12 m perpendicular offsets, holding the normal stroll control. Use the 0.42 m controller radius and a target tolerance of 0.08 m. All 117 starts had zero displacement at the recorded precision. A clean trial also needs both turns completed, no contact, continuous support and lateral deviation under 0.08 m.
- Across 211,797 updates at 60 Hz, 101 trials reached the far end and 70 returned. Eleven returned cleanly. Three lines passed all three trials. Only one offset passed at each of 1458 and 7169. Contact affected 93 trials, including 90 at terrace edges, nine at trees and eight at houses. Loss of support affected 88. These counts overlap.
- Six carts move with player braking and 8,931 tree obstacles are loaded. No people or carried loads. All profiles use cached model foot support at intervals up to 0.10 m after movement. They are neither measured terrain nor controller foot trajectories. A turn may still need more space and the reference may lie on private ground. No entrance, routing decision, building, historical alignment or access count changed. Keep the [services return](TRIPODS-ERRANDS-REVIEW.md) open for deliveries, water handling, privacy, disposal, and separate architecture and inhabited field walks.
