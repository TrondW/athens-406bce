# Which trips changed at the eastern Eridanos crossing?

18 December 2026 UTC · R-0039 · hills · lanes · service graph correction by topography  
[Trip comparison](visuals/lanes-atlas-bce3226c.png) · [Input hashes](evidence/lanes-atlas-binding.json) · [Verification](evidence/lanes-atlas-binding.mjs) · [Dated lane audit](LANES-5D398484.md)

The [atlas](../Reconstruction.html) changed from **5d398484** to **bce3226c**. The same 4,482 plots have model connections to seven service selections. All 409 unresolved plots and 154 exclusions keep their IDs. The [register](evidence/lanes-5d398484.json) remains at 99bd8800, the [residential traces](../../src/city/residential-paths.js) at 3a431cc0 and the solver report at d1cfa4dc. The supplemental record binds these exact inputs to the new atlas and the earlier source hash. It never changes a signed register.

## Why a return stopped

The last point of trace 606 at X 69.5, Z −556 lies on the **side** of the eastern road ramp in plan. A downward ray meets the [ramp mesh](../../src/city/athens_roads.js) at elevation 76.806 m. Terrain there is 75.899 m. Entering from the bank requires a jump of about 0.91 m. The controller rejects the rise before the waypoint. The reported terrace ledge is a height test, despite the absence of a nearby house or wall collider. A roads-only controller check reproduced the stop near 70.10, −556.73 with ordinary speed and with slower turns.

The [service graph](../../tools/bridge-approaches.mjs) now leaves the original trace at (75, −562), bends through (63.569315, −558.595499) and meets the road below the ramp at (55.144231, −556.971154). Eastbound travellers can ascend along the road. Westbound travellers stay on the bank. The painted trace itself still leads to the high edge. Keep that visual discrepancy open. This graph revision gives no evidence for a crossing or property boundary in 406 BCE.

## All 31,374 served selections

| Service | Changed distance or provider | Straight section simplified |
|---|---:|---:|
| Water | 234 | 34 |
| Worship | 234 | 32 |
| Grain | 234 | 34 |
| Bread or produce | 234 | 7 |
| Craft | 6 | 0 |
| Bread | 234 | 10 |
| Produce | 234 | 190 |
| **Total** | **1,410** | **307** |

Exactly 1,410 selections from 240 plots used the former high point. Of these, 1,409 take the new bend. The remaining selection at [lot-917--5350](../Reconstruction.html#lot-917--5350) now reaches craft lot-2259--5153 at 138 m instead of lot-685--6187 at 126 m. At [799](../Reconstruction.html#lot-296--6945) the revised distances in metres are 331 to water, 341 to worship, 706 to grain, 329 to bread, 413 to produce and 77 to craft. Distances in the previous report belong to that atlas revision.

Another 307 selections across 200 plots lost only the intermediate point (69.134615, −554.173077) between the same two vertices on a straight road. These include 290 westbound and 17 eastbound sequences. Their provider and displayed distance are unchanged. The largest change in summed length was under a billionth of a metre. Six plots appear in both groups, giving 434 affected plots across 1,717 changed coordinate sequences.

## Reproduction and limits

Run `node docs/coordination/evidence/lanes-atlas-binding.mjs`. It checks the new atlas, signed input hashes, all service endpoints, unresolved and excluded IDs, and the complete geometry and parcel digest outside the network and service distances. It reconstructs the previous chains by reversing the local edits and checks the full original digest. For a second check when the earlier atlas is available, pass `--earlier /path/to/5d398484.html`. This run compared all restored chains with that snapshot. The former register generator should continue rejecting mismatched full-atlas hashes. Use this verification for the household-only revision. To regenerate the chart, pass `--map > /tmp/lanes-journeys.png` with librsvg installed.

The 19 checks in `node --test test/service-lanes.test.mjs test/service-paths.test.mjs test/threshold-crafts.test.mjs` passed at this revision. This verifies the comparison only. Keep the street clearance review, loaded service runs, privacy, traffic, washing and disposal checks separate. No independent verdict is recorded here.
