# Planting while crossing the Agora and Acropolis · 21 December 2026

The planting layer vanished in both areas after about 80 m. Its visibility check updated the last camera position every 0.8 m. Its request for new tiles needed 4 m from that same position. Normal footsteps could therefore never reach the trigger.

[The fix](../../src/world/civic-growth.js) tracks the signed tile coordinates independently. Only a change of tile rebuilds the queue. The 16 m tile, 58 m reach, 2 ms planning budget, species, surface model, paving exclusions and placement choices remain the auditor's. The planning test compares all 81 destination tiles with a fresh start, in both directions, after 320 half-metre steps per leg. Both locations [failed before](evidence/stream78-regression.txt) and [pass after](evidence/stream78-tests.txt), along with the ground, meadow and drain tests. The [travel test](../../test/civic-travel.test.mjs) uses level terrain to isolate streaming.

The [Chrome harness](evidence/stream78.mjs) moves the walk camera in 100 increments of 1.6 m per render, then lets the queue settle and moves forward using walking input and a turn for 42 frames. This accelerated approach tests continuity independently of obstacle clearance. Fixed starting images are matched. Walk endpoints vary with frame cadence. The two [original](evidence/stream78-original.json) and [fixed](evidence/stream78-fixed.json) source inventories differ only in civic-growth.js, from 5e179f207175 to 28219afa999a. Shared assets were read in place.

| Architecture | Original | Revised | Drawn civic instances at arrival |
| --- | --- | --- | --- |
| Agora 09:00 | [Cart](evidence/stream78-original-p0-agora.png) | [Cart](evidence/stream78-fixed-p0-agora.png) | 0 → 4,332 |
| Summit 17:45 | [Bare slope](visuals/stream78-original.png) | [Grass and herbs](visuals/stream78-fixed.png) | 0 → 6,932 |

The figures count instances sent for drawing, including those behind objects. The cart obscures much of the Agora view, but dry grass returns at either side. Paving and the sharp summit shoulder need separate review. See [original motion](evidence/stream78-original-p0-report.json) and [revised motion](evidence/stream78-fixed-p0-report.json). This is a local streaming check, with no historical or performance verdict.

## Inhabited comparison

The [original](evidence/stream78-original-p1-report.json) and [revised](evidence/stream78-fixed-p1-report.json) occupied runs reproduced the same arrival counts as the architecture runs. None of the 44 sampled points on the four revised approaches had zero civic plants. [Check script](evidence/stream78-check.mjs) and [results](evidence/stream78-results.json) cover native size, matching starting coordinates, the single source change, all frame intervals and errors. No missing resources, console errors or tab hiding were recorded. Compare [Agora before](evidence/stream78-original-p1-agora.png) and [after](evidence/stream78-fixed-p1-agora.png), [summit before](evidence/stream78-original-p1-summit.png) and [after](evidence/stream78-fixed-p1-summit.png).

Motion remains slow. The median occupied Agora interval went from 100 to 125 ms and the summit from 51 to 67 ms when rendering the restored plants. The empty original is cheaper. These short shared-host runs cannot isolate the full cost. Keep performance open for the parent review.
