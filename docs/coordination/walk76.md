# Tripods to Agora on foot · 21 December 2026

Walk76 · slice-walk · pre-acceptance diagnostic · [Inputs](evidence/walk76-a-inputs.json) · [Motion receipt and camera poses](evidence/walk76-result.json) · [Every interval over 50 ms](evidence/walk76-hitches.csv)

**All eight attempts required restarts.** In both populations at both hours the same stock trapped the walker on departure. Returning from the Agora, an uphill link failed at a terrace and the last few metres into the stock were impassable. This identifies problems on the selected line. It leaves open whether a walker can go around them.

## What was tested

Chrome WebGL 2 on a shared M4 Max, 1024 × 576, scale 1, 56° vertical FOV. The local [runner](evidence/walk76-run.mjs) loaded the city anew per hour and population, enabled profiling, verified the hour and returned along the same controls. The two population settings had 0 and 2,493 registered citizens respectively. No frame reported a hidden page, and the four page reports recorded no errors, warnings or failed resources. The sole motion booking 473c0cce-63af-4d91-a44e-ceb54768924b was released after closing the tab and removing the temporary server copy.

The outward controls in world (x,z) metres follow Tripods from (225,55) via (245,−85), (165,−215), (20,−295) to (−185,−335). A **hypothetical straight link** reaches (−255,−320). The Panathenaic Way continues through (−310,−405), (−319,−418), (−326,−430), (−331,−444), (−334,−460) and (−336,−473). The [master plan](../../src/city/athens_master_plan.js) does not establish the intervening link as a public street.

The walker held W with normal updates near starts and controls. Over longer stretches the runner added up to 17 collision-aware 65 ms steps per rendered frame. People and lighting advance at render cadence. After six unsuccessful advances it also tried eight-step lateral detours. After sixteen it logged the stop and restarted at the target. Travel distances exclude these jumps. The return covered the long southern section skipped on departure. These measurements cannot certify real-time traversal or performance.

## Ten most visible issues

Each linked JPEG is an original scene capture. The pose is walker x, feet y, z in metres followed by yaw and pitch in radians. The receipt includes full world camera positions and quaternions. p0 means quiet, p1 inhabited, h900 means 09:00 and h1775 means 17:45. File references under src are candidates for investigation.

| Rank | Leg and frame | Pose | Observation and suspected source |
|---|---|---|---|
| 1 | [p0h900-out-0](visuals/walk76-stock.jpg) | 225.385, 94.903, 55.374, -0.142, -0.115 | [Stock at the bend](walk76-stock.md) holds the walker in place for all 13 ordinary W samples and the sidesteps. The reset skips 141.74 m. Return stops 2.29 m short. Check living/market-stock.js and the control in city/athens_master_plan.js. |
| 2 | [p0h900-back-135](visuals/walk76-p0h900-back-135.jpg) | -231.908, 64.699, -328.051, -2.719, -0.115 | Masonry fills the view 47.39 m before the uphill target. Frame 133 registers terrace-ledge. Trace the existing stairs around the ledge before changing core/walker_controller.js or city/hillside-terraces.js. |
| 3 | [p0h1775-back-108](visuals/walk76-p0h1775-back-108.jpg) | -231.983, 64.607, -329.302, -0.160, -0.115 | The exposed stair edges resemble unsupported blades above the slope. Check risers, backfaces and terrain overlap in city/stair-bedding.js and city/terrace-masonry.js from the side to measure any gap. |
| 4 | [p0h1775-back-192](visuals/walk76-p0h1775-back-192.jpg) | 19.636, 75.634, -295.071, -1.763, -0.115 | A pointed green wedge breaks the pale road surface at the stall junction. The adjacent diagonal edge is unnaturally straight. Check junction overlap in city/athens_roads.js. |
| 5 | [p1h900-back-62](visuals/walk76-p1h900-back-62.jpg) | -285.412, 57.706, -367.000, -2.567, -0.115 | The blue-clad staff bearer appears suspended over his shadow. Compare planted foot height, staff tip and contact shadow across a stride in living/gl-citizen-motion.js and living/crowds.js. |
| 6 | [p1h900-out-272](visuals/walk76-p1h900-out-272.jpg) | -330.772, 55.659, -443.372, 0.348, -0.115 | A sharp skin-coloured triangle breaks the white striped hem at lower left. Check whether the garment slit or thigh deformation produces that outline in living/drape.js and living/gl-citizen-motion.js. |
| 7 | [p1h900-back-380](visuals/walk76-p1h900-back-380.jpg) | 223.255, 95.226, 54.567, -3.081, -0.115 | The gold jug appears separated from the supporting hand at right and barely touches the upper fingertips. Verify grip alignment during the gesture in living/acting.js and living/gl-citizen-motion.js. |
| 8 | [p0h900-out-215](visuals/walk76-p0h900-out-215.jpg) | -221.341, 67.201, -327.516, 1.782, -0.115 | Against the connector wall the enlarged masonry texture breaks at a seam beside the much sharper opening. Check camera clearance and texture scale in city/house.js and city/terrace-masonry.js. |
| 9 | [p1h900-out-127](visuals/walk76-p1h900-out-127.jpg) | -24.041, 72.889, -303.538, 1.378, -0.115 | Repeated bronze silhouettes, white plinths and dark wreaths create a conspicuous rhythm along both curbs. Check placement and model reuse in city/athens_roads.js around line 3088. This is a visual repetition finding only. |
| 10 | [p0h900-out-184](visuals/walk76-p0h900-out-184.jpg) | -184.707, 69.199, -334.943, 1.378, -0.115 | The tree by the junction has a dense blurred crown at left and sharply cut leaf clusters at right. Inspect the crown geometry and texture filtering in vegetation/trees.js and flora/foliage.js before changing species. |

## Motion log

| Leg | Travel m | Frames | Over 50 ms | Ordinary W | W over 50 ms | p95 ms | Max ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| p0h900-out | 782.9 | 311 | 179 | 73 | 34 | 116.0 | 200.0 |
| p0h900-back | 902.2 | 384 | 217 | 80 | 44 | 116.6 | 316.7 |
| p0h1775-out | 782.7 | 301 | 192 | 63 | 39 | 150.0 | 2051.0 |
| p0h1775-back | 906.6 | 381 | 224 | 80 | 49 | 116.7 | 199.9 |
| p1h900-out | 783.0 | 290 | 223 | 53 | 42 | 233.2 | 483.8 |
| p1h900-back | 904.6 | 383 | 301 | 78 | 59 | 200.1 | 583.8 |
| p1h1775-out | 783.1 | 297 | 225 | 58 | 44 | 216.7 | 466.7 |
| p1h1775-back | 913.1 | 387 | 297 | 73 | 61 | 150.1 | 550.7 |

The [interval ledger](evidence/walk76-hitches.csv) contains 1,858 of 2,734 animation-frame intervals above 50 ms using unrounded timestamps. Ordinary W samples alone account for 372 of 558. [The reducer](evidence/walk76-summary.mjs) records the action, control index in travel order, contacts, changes of target, shadow refresh, previous readback and largest measured stage. The busiest stage flag starts at 25 ms. These are coincident events. A stage measured in the current frame can follow a stall in the previous frame. Capture readback immediately preceded 157 long intervals and 21 had no specific flagged event. The archive under out/walk76-a retains every sampled frame, including shorter ones, plus the source images and reports.

The longest interval, quiet 17:45 outward frame 281, lasted 2,051 ms during an ordinary approach to (−331,−444). Shadow refresh coincided with 107.9 ms of city work. At frame 239 an accelerated approach to (−310,−405) took 1,516.7 ms with only 12.5 ms of city work and another shadow refresh. Neither stage measurement explains the full delay. Repeat without readback and inspect a browser performance trace for scheduling and GPU waits before assigning causes.

## Remaining proof

The snapshot includes the unaccepted lighting candidate (gl-irradiance.js b8eccee8c956 and agora-bounce.bin da03ffca5b0f). No accepted after-build was available. After slice-light lands, reserve a fresh channel and repeat the controls, both directions, populations and hours on the new SHA. Separately test a clear departure and a traced uphill public route at normal speed without resets. Submit the matched pair and unresolved timing evidence to an independent experience critic. No scene files were changed.
