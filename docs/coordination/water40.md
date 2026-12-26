# Kantharos gate to quay walks · 21 December 2026 UTC

Flora continuation by water40. [Start inputs](evidence/water40.sha256), [later seawall](evidence/water40-seawall.sha256), [route controls and failures](evidence/water40-controls.jsonl), [mode summaries](evidence/water40-summary.jsonl). Raw local archive on Athena in `out/water40`. The [original survey return](WATER-RETEST.md) stays open. These are model access checks along inferred streets.

## How the walk was recorded

[Recorder](evidence/water40.mjs) uses the [existing walker](evidence/water36.mjs) with [whole street controls](evidence/water36-routes.mjs). One walk entry per gate, forward input through each segment, short release and turn at each control for capture. The quay return starts where the outward walk settles, without repositioning. Each moving frame adds W state and the animation timestamp. Independent 100 m records on the long links match the positions in the frame logs. [Validation](evidence/water40-check.mjs) checks controls, continuity, timestamps, forward input, grounding, collision and visibility. Each segment array contains target index, moving frames, initial distance, arrival and rest gaps in metres, and station distances. The return skips the initial target when already there.

Use one fresh output directory and a new server per mode to prevent a stale manifest if the shared checkout changes. Run `node docs/coordination/evidence/water40.mjs --serve --only=asty,middle --modes=0 --out=out/water40-fresh` in the reserved slot. Modes 1 and 2 are inhabited and empty survey. Analyze with `node docs/coordination/evidence/water40-check.mjs out/water40-fresh` and `node docs/coordination/evidence/water38-summary.mjs out/water40-fresh`. Preserve incomplete records. Review faults even if the analysis script exits successfully.

## Evidence by build

The quiet city began on 872c9b7 with port-model db24f5b39726. At 18:35 UTC the working file changed to 1de62a687c75, committed as fdf52d3. The change affected the seawall and random draws in the exchange. The inhabited city loaded at 18:39 UTC from the no-store server after that change. Its embedded startup manifest predates the edit. The later sidecar records the observed source on disk, with no independent byte attestation from Chrome. Do not pool the two as an unchanged model or a matched visual comparison. Both cities used M4 Max Chrome at 1692 × 1225, 15:15 clear, Phaleron enabled, 8,931 trunks with matching hashes.

| Mode and route | Outward moving frames | Return moving frames | Return rest gap |
| --- | ---: | ---: | ---: |
| Quiet Asty | 12,878 | 6,413 | 0.213 m |
| Quiet Middle | 15,380 | stopped | — |
| Inhabited Asty | 12,557 | 6,198 | 0.276 m |
| Inhabited Middle | stopped | unrecorded | — |

All five finished legs met the controls. No sampled contact, hidden frame, loss of footing or GPU mark error. The [Asty threshold](visuals/water40-asty.jpg) opens onto angular junctions and sparse ground. The avenue descends toward ship masts. Pale grain crossed the tread near the cross street during live movement. The [central wharf](visuals/water40-asty-quay.jpg) has cargo to one side with open water beyond. The [inhabited turn](visuals/water40-inhabited.jpg) also allowed return. Population enabled does not establish a traffic encounter. Vertical changes over 5 cm include the descent and control boundaries with unrecorded settling motion. The largest recorded difference on a complete leg was 7.91 cm. Quiet Asty return peaked at 648.8 ms. No cadence acceptance.

The [quiet return](visuals/water40-suspension.jpg) lost W at frame index 1073 near (−7255.3, 3087.1) after 316.803 seconds between frames. The inhabited outward walk lost W at frame index 10980 near (−7150.4, 3034.7) after 317.396 seconds. Both showed the page visible on resumption and no collider. The tool session was also interrupted. The cause during the unsampled interval is unknown. The second run was closed after the stop was archived, with no completed mode report or survey. The next pass needs a stable foreground session for Middle in both city modes and both routes in survey. Recheck on a fixed seawall revision. The covered channel and wider route checks in [water38](water38-retest.md) remain outstanding.

## Field defects and handback

[Streamed field probe](evidence/water40-fields.mjs) found [grain and stone roots](evidence/water40-fields.jsonl) inside the Asty, Middle and Eleonas road footprints. It counts per street, so intersections can overlap. Field stubble cannot generate this far west. The barley and stones use a separate layer in basin-fields.js. The [isolated proposal](evidence/water40-fields.patch) is uninstalled and unverified. Revalidate first with a seeded control and matched 1:1 views, preserving growth on the verges. No production file was changed in this round.

The two water36 tests and eight hydrology suites passed 38 checks before seawall drift. A fresh run is required on any subsequent build. Slot dc0ab589-b4d0-4e98-895a-3309edaafb0a was released as aborted. The Chrome tab was closed and verified gone, the server exited cleanly and no temporary runner or verification directory remained. Hills notified. Independent survey review remains necessary.
