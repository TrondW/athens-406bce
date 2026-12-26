# Aqueduct Street station trial, independent neighbourhood check

20 December 2026 Pacific · junction-reader20 · roads-f086/build · 87fd175 with local changes

**Recommend integrating the position change only.** Preserve the neighbourhood return and pending plan. The [trial](STALL-FIX20.md) clears the counter without suppressing collision. I ran `node --test docs/coordination/evidence/stall-fix20.test.mjs` on curbside-stalls c5359a43f1a6 with [patch e184e96fa98c](evidence/stall-fix20.patch). One test passed, checking 40 legs each condition, five moved solids, 395 unchanged vendor solids, eight ground samples and stable adjacent buyer, seller, residential and Tripods timings. Preserve a baseline fixture for the comparison after integration.

## Matched Chrome evidence

I read all four original [recorder](evidence/ridge20-live.mjs) traces and viewed all four images at 1692 × 1225. The quiet rerun supersedes the discarded blank reads. The camera is matched **at the start**. The traces record motion through the final eight metres and retreat under S, without a turn to face back. Hour 16.2, WebGL 2, adaptive scale down to 2/3. All frames grounded and visible. No reported page warnings or errors and final GL code zero. Distances use the Euclidean offset from (−127, −329.3414634) for W and from the start computed by the recorder for S. Peak intervals in ms.

| Frame and trace | Stall frames W / S | Closest W, m | Last S, m | Peak W / S |
|---|---:|---:|---:|---:|
| [Quiet baseline](visuals/ridge20-r0.jpg) [bb38ac35](evidence/ridge20-r0.json) | 76 / 0 | 1.1924 | 9.8013 | 100.1 / 200.1 |
| [Quiet trial](visuals/ridge20-r1.jpg) [2b8b2158](evidence/ridge20-r1.json) | 0 / 0 | 0.0342 | 0.1194 | 82.5 / 83.4 |
| [Occupied baseline](visuals/ridge20-r2.jpg) [cfabca07](evidence/ridge20-r2.json) | 61 / 0 | 1.1926 | 8.9020 | 117.4 / 266.7 |
| [Occupied trial](visuals/ridge20-r3.jpg) [d5a9b529](evidence/ridge20-r3.json) | 0 / 0 | 0.0023 | 0.0442 | 100.1 / 83.3 |

[Measured paths](visuals/junction-reader20.png) · [Director field notes](ridge20-live.md)

Both baselines frame the board across the approach. Both trials expose the inner court approach while retaining the pottery cluster to the left. In r1 the visible left posts reach grade, but grass covers part of the legs and the east end exits the frame. A passerby further obscures r3. Require reverse-side inspection, occupied supplier and resident threshold walks and checks of planting and light at the new station. No claim about full support visibility, frame budget, eastern destination, 4.5 versus 5.2 m widths, or the early conduit. A station shift alone cannot close those questions.

## Installation verified

The director installed the single station during review. The HEAD file c5359a43f1a6 and working file 5d9620cceaa17b052cd922052110434e6080f02ff0d781b1433cb5489ec3ed16 differ by the two reviewed lines only. Git diff matches the patch after omitting the Git index headers and hunk caption. Reverse application check succeeded without modifying the file. The updated harness removes only that station for the baseline and retains the installed position for the trial. I reran the test and it passed again in 17.4 s. The Chrome evidence is from the matched in-memory trial, before installation. No task pass.
