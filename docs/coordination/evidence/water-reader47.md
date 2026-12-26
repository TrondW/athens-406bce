# Kantharos independent survey challenge · 21 December 2026

Survey-reader47 for the coordinator. **Keep the water-port return open.** The [water40 record](../water40.md) supports five completed model walks. No new route, architectural approval, field capture or new reviewer claim. The task was already in changes, so the independent result is recorded here and on the timeline.

[Frame probe](water-reader47.mjs) · [Residuals](water-reader47.json) · [Source comparison](water-reader47-port.mjs) · [Pinned totals](water-reader47-port.jsonl)

## What the preserved walks establish

I matched hashes of all seven local raw legs, decoded every sampled moving frame and rebuilt the gate, mouth, avenue, link and quay controls from the [port layout](../../../src/geo/port-layout.js). X east, Y up, Z south in metres at 37.9715 N, 23.7267 E. The start is 17 m outside the model gate. Each final target is 8 m behind the quay line, at local longitudinal offsets −36 and −24 m. [Coast evidence](../../ATTIC_COAST.md) and [prior survey](../WATER-RETEST.md) retain their historical limits. Agreement against inferred layout coordinates cannot independently verify an ancient gate, navigable berth or shoreline.

| Leg | Frames | Nearest gate sample | Peak arrival gap | Peak distance from assigned segment |
|---|---:|---:|---:|---:|
| Quiet Asty out | 12,878 | 0.129 m | 0.167 m | 0.090 m |
| Quiet Asty back | 6,413 | 0.099 m | 0.157 m | 0.124 m |
| Quiet Middle out | 15,380 | 0.136 m | 0.165 m | 0.033 m |
| Inhabited Asty out | 12,557 | 0.112 m | 0.161 m | 0.108 m |
| Inhabited Asty back | 6,198 | 0.106 m | 0.167 m | 0.173 m |

The 53,426 completed-leg samples carry forward input, visible state, grounding and no collision flag. Return starts differ by at most 4.63 mm from corresponding outbound resting positions. A 0.17 m arrival check precedes settling. The two Asty returns rest 0.213 and 0.276 m from their start controls. Peak recorded within-segment change in feet height is 79.11 mm. The 31 saved hundred-metre checkpoints match individual frame positions. Reconstructing progress from the prior rest gives a maximum 0.133 m discrepancy from a nominal station crossing. Unrecorded wait and capture frames prevent checking every instant of the turn. Presence flags do not prove a traffic encounter or pacing quality.

## Two distinct Middle interruptions

Both interrupts are on opposite traversals of the 160 m southern link. On the quiet return the last tick is frame index 1,073 at (−7255.29, 3087.12). In the inhabited outward run it is 10,980 at (−7150.44, 3034.72). They are 117.22 m apart. The preceding frame at each station held W. Each terminal frame advances 0.235 m, has W up, remains grounded, visible and contact-free. The timestamps jump 316.803 and 317.396 seconds. Those intervals alone exceed the full segment budgets of approximately 307.69 and 307.73 seconds in [the recorder](water36.mjs). No retry can occur in that same loop. The quiet outward walk previously passed within 27 and 16 mm of the two positions with W down. This weakens a fixed-obstacle explanation. Browser activity and the cause of key release during the missing intervals remain unknown.

## Source epochs and decision

The two startup manifests carry the same old port hash, despite the later disk observation between the 18:20 and 18:39 UTC starts. The timestamp and [second receipt](water40-seawall.sha256) cannot attest to loaded browser bytes. File drift on the recorded manifest at inspection is confined to port-model.js. The isolated builds differ only by that file over the same terrain and shared dependencies. The 872c9b7 version gives 179,340 triangles. The fdf52d3 version gives 180,684. Both give 15 vessels and 34 meshes. The latter fails [the strict coast test](../../../test/attic-coast.test.mjs) despite the earlier visual critic's [qualitative allowance](../HELIUM-FIXLOOP-CRITIC-20261218.md). This is a separate regression from the two incomplete walks. No fix is certified here.

Retest the corrected build with a fixed source epoch and fresh manifests. Recover both Middle directions in each city mode, both survey routes in both directions and matched visual checks after source change. Preserve the unverified field-cover proposal, wider water and covered-channel holds. The [existing return](../WATER-RETEST.md) remains in force.

Run from the Athena checkout containing out/water40. The original two checks reproduced the archived output byte for byte. The affected suite found the coast failure above. No Chrome session or model changes were made.

```
node docs/coordination/evidence/water-reader47.mjs
node docs/coordination/evidence/water-reader47-port.mjs
node docs/coordination/evidence/water40-check.mjs out/water40 | cmp - docs/coordination/evidence/water40-controls.jsonl
node docs/coordination/evidence/water38-summary.mjs out/water40 | cmp - docs/coordination/evidence/water40-summary.jsonl
node --test --test-concurrency=1 docs/coordination/evidence/water36.test.mjs test/{attic-coast,attic-hydrology,attic-waters,eleonas-gravel,long-wall-channels,phaleron-study,port-approach,water-journey,water-views}.test.mjs
```
