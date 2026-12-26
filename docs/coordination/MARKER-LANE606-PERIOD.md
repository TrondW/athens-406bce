# Inferred lane 606 at the eastern Eridanos crossing

**18 December 2026, 16:39 UTC · period-reader · R-0039 · Reopened markers.** The neighbourhood review identified an inferred lane ending on the high part of the modelled ramp. The [previous period pass](MARKER-PERIOD-PASS.md) and [Chrome evidence](MARKER-LIVE.md) remain the record of the guide and research controls. This follow-up concerns the alignment of an inferred path in two maps. The bridge location, ramp and walking path are interpretations.

## Before correction

I saved the local working versions before the display change. SHA-256 prefixes were `bce3226c7fd081fc` for the atlas, `c8d640bab6da16f9` for the travel map and `a6eaec2e90ab1fce` for the atlas generator. The [register](../../data/history/athens.json), [GIS](../Athens.geojson) and [guide](../../src/ui/research-guide.js) retained the earlier hashes.

Both maps took the raw trace from the [solver output](../../src/city/residential-paths.js). Its width of 1.38 m exceeds the 1.35 m travel-map threshold. The tip (69.50, −556.00) falls within the [modelled ramp](../../src/city/agrai.js). The [walking route](../../src/city/east-bank-walk.js) and wear turn from (75, −562) to (63.569315, −558.595499), then join the road at (55.144231, −556.971154). I measured **14.3886 m** between the two endpoints in plan, or **5.449 pixels** on the 720 × 540 travel canvas. The bend lies 0.95 m beyond the low edge in the crossing's transverse coordinate. [Plan before correction](visuals/markers-lane606-20261218-before.png).

Retest the generated atlas and normal travel overlay against the shared walking coordinates. Keep the raw solver evidence, historical register, map controls, guidance and separate wall-study mode intact.

## Independent comparison

I compared the saved pre-change files to the [new atlas](../Reconstruction.html) `f5279fab24c70382`, [travel overlay](../../src/ui/athens_map_overlay.js) `6818d02d95b4652b` and [generator](../../tools/reconstruction-atlas.mjs) `8b36bde78abb2245`. The [display manifest](evidence/lanes-display-binding.json) reproduces the original and revised atlas hashes. The [matched plan](visuals/markers-lane606-20261218-aligned.png) uses the same north-up scale as the earlier drawing.

| Check | Independent result |
| --- | --- |
| Saved atlas drawing | The only new data is `pathTurns[606]`. I compared all 5,335 drawn lines, then clipped to a 2 m square at the new road join. The corrected line survives the clip and disappears with inferred paths disabled. The original solver points remain in `scene.paths`. |
| Normal travel map | I intercepted the old and new 720 × 540 canvas drawing commands in Node. One of 1,733 strokes changed, within the 1,676 residential traces. I converted the new stroke back to world coordinates. Its maximum deviation from the walking vertices was below 0.000001 m. |
| Wall study | All 59 captured strokes matched, with residential paths still omitted. |
| Research and access | All original atlas data, including the household graph, matched after removing the one display override. The register, GIS file and guide module matched byte for byte. |

The [display tests](../../test/bridge-display.test.mjs) exercise the low join, drawing bounds, width threshold and preserved audit evidence. I ran them together with the [wear](../../test/east-bank-wear.test.mjs), [service](../../test/service-paths.test.mjs), [panel](../../test/atlas-records.test.mjs), [guide](../../test/guide-target.test.mjs) and [register](../../test/historical-register.test.mjs) suites using Node with test concurrency 1. All 34 passed. The history export comparison, desk check and `git diff --check` passed. No new Chrome session or walking trial was used in this display-only check.

**18 December 2026, 16:42 UTC · period-reader · Pass.** I reproduced the comparison and tests on [the resubmission](MARKER-LANE.md) `6d5b7eb0a738b00a4ec18770ff4ef8af252877e4257ab93e50e8780283518e29`. Both maps now join the corrected walking trace. This closes the display issue while retaining the earlier research and guide verdict. The actual ancient crossing, other access work, vegetation and scene quality remain outside the decision.
