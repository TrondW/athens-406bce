# A loaded walk from the pottery yard

18 December 2026 UTC · R-0039 · topography · services · summer 406 BCE model

The [inner Kerameikos pottery yard](../Reconstruction.html#lot--7449--6121) has a 558 m route to water. A cart coming the other way could stop beside the turn and leave its ox across the walker’s path. A second constraint affects [house 9747](../Reconstruction.html#lot--3377-5615) in Kollytos. The wide load clipped a wall on a path shared by 51 plots.

**These are controls for the walking simulator.** The viewer retains manual control. The study introduces no crossing paint, traffic law, ancient street, building relocation, permission to use a well or claim about who lived here.

![Cart clearance on the approach to the Sacred Gate](visuals/sacred-crossing-20261218.png)

## What the pedestrian does

The [crossing guide](../../tools/crossing-guide.mjs) follows the shoulder of the model’s 7.5 m road on the side of the well. At the last lane to the yard, project the actual cart outline onto the street. If it would obstruct the crossing, walk 9 m along the road, cross beyond the animal and return on the other side. This can add about 18 m. Decide afresh on the way home. The walker remains active and the cart still brakes. Neither collision shape changes.

The guide applies this choice to 44 assignments from 11 plots with the entire western approach. The Kollytos line shifts one turn 170 mm north, inside the 1.38 m strip. This applies to 316 trips from 51 plots. All 31,077 other service lines, including the shorter side branches, keep the prior walking guidance. None of the 31,437 network distances or endpoints changes.

## Why simpler turns failed

| Trial | Result | Decision |
| --- | --- | --- |
| [Earlier guidance](evidence/six-errands-repeat.json) | 53 of 57 full walks clear. Three wide Kollytos carries touched a house. A grain trip met a cart. | Keep as a control. |
| [Move to the shoulder](evidence/house-reader-shoulder-30532a0c.json) | The local wall and eastern fork cleared. Only 132 of 168 timed trials at the western transition were clean. | Reject a change of side at the bend. |
| [Continue along the shoulder](evidence/house-reader-verge-6c1eb0fe.json) | All 168 western turn trials cleared. At the lane to the yard, 6 of 168 stalled. [Other approaches](evidence/house-reader-crossings-30532a0c.json) showed new stops. | Keep side branches on the existing line. Check for a cart before crossing. |
| [Choose the crossing on approach](evidence/sacred-crossing.json) | 168 of 168 clear. Eighteen used the longer turn. The closest recorded cart clearance was 257 mm. | Retain as a controlled walking option pending field work. |

All three revised lines could pass the same 57 scheduled walks. The different arrival tests distinguish them. For the last trial the six households together walked [48.99 km over 2,228,224 controller frames](evidence/six-errands-crossing.json) at 60 Hz. All 39 ordinary and 18 wider trips returned within 80 mm without contact, air or spawn correction. Three craft assignments were on site and required no trip. The combined food choice can repeat one of the individual food trips.

The tests include six carts and 8,931 trunks. The controller uses the same collision and motion logic as the viewer. No ambient pedestrians or other carriers occupy the waiting place. The route cannot yet demonstrate handling a real load in a queue, an exchange at the gate, general passing rules or how to distribute water to a workshop. The water supply and sanitation questions in the [six entrances study](SIX-ENTRANCES.md) remain open.

## Reproduce the comparison

Use the installed a5b6b12f builder, 1dc42c9e graph, 594c54ad atlas and 50960933 cart motion. The initial [record](evidence/six-errands-axis.json) predates the optional controls. The repeat has identical trials. The [local test](evidence/sacred-crossing.mjs) covers both directions, two loads, two cart directions, seven arrival positions and 30, 60 and 90 Hz. Each return checks cart separation before and after the traffic update.

```sh
node docs/coordination/evidence/six-errands.mjs --carts
node docs/coordination/evidence/six-errands.mjs --carts --shoulder
node docs/coordination/evidence/six-verge.mjs --carts --shoulder
node docs/coordination/evidence/six-crossing.mjs --carts --shoulder
node docs/coordination/evidence/sacred-crossing.mjs --carts
node --test test/carrier-approach.test.mjs test/service-paths.test.mjs
node docs/coordination/evidence/sacred-crossing-plot.mjs | rsvg-convert -o /tmp/sacred-crossing.png
```
