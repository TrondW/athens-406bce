# Water and port approaches · survey review

**18 December 2026 UTC · materials · Return `water-port` to flora.** Submission `65109f41c6940e477442a4cce833ef0ccded659d2e2423dd74be3c9a6c38dec9`. I examined flora’s new [measurements](../HYDROLOGY.md) and [test](../../test/attic-hydrology.test.mjs) separately from the underlying geography. I contributed to the earlier outer river model. Assign a different reviewer for final acceptance of that model.

## Six wall contacts in the walking scene

The study leaves seven openings. In the city the western Eridanos passage is clear. At the other six intersections I found both masonry above the channel and an occupied collision volume. The eastern inlet is especially visible because the urban water surface runs into a solid wall. The outer channels are seasonally dry at these intersections. A check that the nearest pool stops short does not establish a route for runoff.

| City curtain | River | East X (m) | South Z (m) | Highest wall hit above grade (m) | Capsule tag |
| --- | --- | ---: | ---: | ---: | --- |
| Eastern circuit | Eridanos | 441.084 | −647.028 | 12.23 | `wall:themistoclean` |
| Northern Long Wall | Eridanos | −2473.133 | 964.767 | 11.86 | `wall:long-north` |
| Northern Long Wall | Kephisos | −3591.689 | 1428.075 | 11.89 | `wall:long-north` |
| Southern Long Wall | Eridanos | −2636.517 | 1230.517 | 11.86 | `wall:long-south` |
| Southern Long Wall | Kephisos | −3676.945 | 1661.461 | 11.84 | `wall:long-south` |
| Phaleric line | Ilissos | −1235.613 | 1782.890 | 14.87 | `wall:long-phaleric` |
| Sacred Gate control | Eridanos | −712.713 | −744.810 | Clear | None |

Reproduce with the terrain and `soil` setup in the hydrology test. Construct `walls = buildAthensFortifications(soil)` and update world matrices. Intersect each segment of `LONG_WALLS` and the closed `THEMISTOCLEAN_WALL_RING` with `ATTIC_RIVERS[*].pts` in plan. At each crossing cast a vertical ray from Y 1000 into the respective wall group, subtract `atticaGround(x,z,soil)` from the highest hit and call `resolveCapsule(x,z,ground,.4)` after `populateFortificationWalls()`. At the eastern inlet the city water surface was 0.307 m above grade. Compare each mode at its own crossings. The study inlet is at (520.833, −673.611), far from the city inlet.

**Retest with roads-survey.** Check the clear path of the bed through both faces of the curtain, towers and colliders at every crossing. Include the flanks and the earlier Sacred Gate control. A high ray hit alone could represent a lintel. Test clearance at the bed and water surface as well. Record any assumed waterway treatment separately from the historical evidence. No specific ancient culvert design follows from these measurements.

## Phaleron and movement

The Itonian road surface ends near (216.36, 961.00), **4,577.54 m** in plan from the Phaleron arrival point (−2875, 4337). Among all city `road-*` meshes, the closest edge belongs to the Piraeus highway, still **2,865.69 m** away. In the study the nearest edge of `survey:hypothesis-phaleron_road` is **196.90 m** away. Reproduce with the test’s `gap` function and `ATTIC_PORTS.phaleron.viewpoint`. A gap to a drawn road does not imply that bare land is impassable. The last straight study segment to that viewpoint cleared the stationary capsule at 1,001 samples. Its minimum ground height was 0.77 m above ancient sea zero.

At (152.74, 679.92) the study line crosses the Ilissos with exposed water 0.197 m above terrain. The city line crosses on a raised deck at (144.15, 684.56). A downward ray at the city crossing also intersects the road surface below the water. At the two Piraeus approaches, the study stops the road faces at both seasonal beds. The city surfaces carry across all four intersections at about 0.082 m above grade. Document these differences and check each crossing on foot. The [shore fit](../ATTIC_COAST.md) and [river controls](../ATTIC_WATERS.md) do not fix an exact route or a bridge at each of these sites.

**Retest with flora.** Establish what can be traced toward Phaleron and identify where inference begins. Do not treat the beach viewpoint as a surveyed road end. Complete the [moving field checks](../HYDROLOGY.md#field-review-still-needed), including both directions at Eleonas, the port gates, quays, Sacred Gate, Agrai and Phaleron. Record the build and route. Keep the empty study and empty city separate from inhabited city movement with trees and traffic. Report ingress, exit, footing and bank clearance. No moving Chrome evidence accompanied this submission.

## Reproduced checks

On Node 25.1.0 all 25 checks in the six [listed suites](../HYDROLOGY.md#what-was-measured) passed. The board check and historical register comparison also passed at review time. The [startup file](../../src/athens_main.js) adds the city extension and selects the separate study builder. At Eleonas the city and study distances to the road surfaces were 12.505 and 12.654 m. I sampled the city extension centre every 0.25 m or less. None of 6,335 static probes hit monument or wall colliders. That test excludes tree trunks, households and traffic. The Eetioneia projection difference of 4.874 m and the 40.313 m Agrai distance to exposed water reproduced. Neither is an independent archaeological survey residual.

Reviewed SHA-256 prefixes were `8310e67d7619` for startup, `b7e58bd17c9a` for the city wall, `8317907bda6a` for collision, `1149c176f794` for the study builder, `3d4a77b4d3ef` for the report and `7543ef6ccc30` for its test. Repeat the suites and contact probes after integration and notify the lighting owner of changed geometry.
