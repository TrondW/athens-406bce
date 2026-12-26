# Five parallel trials · 18 December 2026 UTC

[Assignments and dependency counts](PARALLEL-DESK-20261218.md) · [Independent checks](PARALLEL-TRIAL-REVIEW-20261218.md) · [Visual timeline](timeline.html)

All five trials ran in isolation. The 47 downstream tasks still depend on open work. No production geometry, survey record, capture, ownership or approval changed. The five author reports and the independent review track the tests separately.

| Owner | Trial | Finding and next action |
| --- | --- | --- |
| agora-survey | [South Road](SOUTH-SECTION-TRIAL-20261218.md) | The 1% trial meets both end targets but leaves the east forecourt 2.28 m above the platform. Reconcile forecourt, terrace and lane heights with topography and east. |
| agora-survey | [Marble Workers](MARBLE-TRIAL-20261218.md) | Matching workshop frontages still leaves a 48.63 m gap between Poros and Piraeus in the split trial. Fit the crossing, Poros and square jointly from a scaled early plan. |
| agora-survey | [House C](HOUSEC-TRIAL-20261218.md) | Aligning B and C preserves the C/D wall but misses A by about 4 m. Check all three plots, lane and both drain outlets against the same survey controls. |
| roads-survey | [F042](F042-SECTION-20261218.md) | The modeled water is 0.165 m above the west road edge at Z −260 m. Trace the actual runoff path and foundation edges. Keep the modeled width separate from the irregular ancient street. |
| roads-survey | [F049](F049-SECTION-20261218.md) | The sampled approaches clear the quarter boxes. The inferred opening and 43.23 m gap to the modeled drain still require survey evidence. Keep the later bridge out. |

## Road review impact

![Simulated change in approvals](visuals/parallel-road-review-20261218.png)

Run `node docs/coordination/evidence/parallel-road-replay.mjs` from the repository root. The [simulation](evidence/parallel-road-replay.mjs) checks the recorded inputs, applies both proposals to copies in memory, runs the excavation scheduler and replays the decision journal. It checks both edit orders and rejects a duplicate replacement. The [plot](evidence/parallel-road-chart.py) uses that output.

At 93 approvals, each proposal alone and the pair together would make the same 28 decisions stale because they fingerprint the shared road survey. The pair also changes 14 excavation stage revisions, including the two location approvals. These counts overlap. After resolving the evidence, the owner can coordinate one update to both rows and one round of independent rechecks. Preserve earlier verdicts and check dependent stages before resubmission.

The desk reran all five trial scripts, matched the saved F042 result byte for byte and passed 78 focused tests. The city gate still stops at the Parthenon. No live architectural, populated or performance pass was attempted in this round.
