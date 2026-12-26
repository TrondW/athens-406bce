# Decisions holding up the Athens backlog

20 Dec 2026, 18:55 Pacific · draw33 · independent handoff diagnosis for director · athena.local

[Snapshot](evidence/draw34.json) from the [read-only queue reader](evidence/draw34.mjs). Of 643 rows, 95 had been accepted, leaving 548 open after one additional location acceptance. Of those, 295 have no pending prerequisite and 253 depend on other decisions. Engineering alone cannot clear the queue. The 295 include 137 blocked archaeological dates, 35 blocked scene reviews and 16 project tasks. Resolving a date can expose more work as the [register](../RECONSTRUCTION.md) changes. No date is assumed to be compatible.

![The leading decisions by downstream reach](visuals/draw34.png)

## First decisions to return to the owners

All five have been returned for changes. Counts exclude the universal city verdict, include indirect dependants, and count each descendant once per decision. There are 47 distinct descendants overall. The immediate column identifies just the tasks with this sole outstanding dependency.

| Pending decision | Owner and critic | Descendants | Immediate | Required evidence |
|---|---|---:|---|---|
| agora-south-road/locate | agora-survey · survey | 24 | South Road plan | Reconcile the South Stoa section, steps, sill clearances and lane mouths without disturbing the 13 m plan tie. [Latest section](ROUTES33.md) |
| agora-marble-workers/locate | agora-survey · survey | 12 | Marble Workers plan | Refit the workshop fork with the F047 alignment, channel and adjoining plots. Keep disputed gate alternatives. [Valley ties](INDUSTRIAL-VALLEY-TIES-CRITIC.md) |
| agora-industrial-c/locate | agora-survey · survey | 9 | None | Close B/C’s 1.05–1.94 m mismatch against an independent tie. Preserve the C/D wall. The C plan also needs Marble Workers plan. [Registration](INDUSTRIAL-REGISTRATION-CRITIC.md) |
| roads-f049/locate | roads-survey · survey | 6 | F049 plan | Recheck the eastern junction’s 56.82–63.58 m disagreement against a 42 m estimate. Retain the two western controls. [Valley audit](NIGHT-AUDIT-VALLEY-20261219.md) |
| roads-f042/plan | roads-survey · construction | 5 | F042 build | Separate measured and assumed widths, projected drainage and the unlocated Pnyx fork. Explain the uniform 4 m surface and 25.95% crossfall. [Road audit](PLAN-READER-HILL-ROADS-20261218.md) |

The 76 native-ready rows all still had pending shared prerequisites. The one review with no pending prerequisite, agora-ne-alley/plan, already had bath33 assigned to routes33’s work. The 113 native reviews without a shared digest are pending reviews. No local verdict had become stale, no signed submission reported changed evidence, and all accepted rows retained a reviewer, digest and proof. Six native active tasks under topography have no shared update timestamp. Confirm ownership directly before reassignment. Three of these builds, Early Cut, Simon Well and East Well, await plan acceptance. No timestamp alone proves abandonment.

## What a fresh checkout would lack

Local HEAD matched the tracking ref origin/checkpoint/2026-12-19 at 87fd175 and was five commits ahead of the local origin/main ref 63e5d22. Neither ref was fetched. There were 30 tracked changes, zero staged paths and 22 untracked files under src, data, tools and test. Offline npm inspection showed all four declared direct dependencies installed with no extras at depth zero.

The board CLI exists in HEAD but its imported docs/coordination/board.mjs, critic charter, tasks, events, board snapshot, timeline index and reconstruction atlas are absent. Among 395 distinct paths listed as accepted inputs or proof, 304 were absent from HEAD and 12 tracked files differed. All 95 accepted tasks touch at least one of these paths. The local approvals therefore cannot be reproduced at this revision. This comparison does not count implicit dependencies, so the actual transfer could be larger.

The changed GL finish imports four untracked material modules. The volume also refers to data/openember-hearth.bin. Those five files are listed in fire-smoke proof. The [inventory](evidence/draw34.json) flags eight other changed paths outside all explicit inputs and proof, including the Phaleron study and Museum tools. Some paths, including the native journal and history export, are managed separately. Check provenance and [licensing](../../ATTRIBUTIONS.md) before composing an isolated handoff. No staging, publication, asset copying, ownership edits or verdict changes occurred here.

## Recheck

Run `node docs/coordination/evidence/draw34.mjs docs/coordination/evidence/draw34.json` to compare the live board against this snapshot. The optional previous report enables the delta listing. The script reuses [fleet eligibility](../../tools/athens-fleet.mjs), verifies pending edges against authoritative needs, rejects cycles and tracks new owner opportunities and independent reviews separately. Review purpose distinguishes changed evidence and contributor exclusions. Check actual shared inputs and run show before any claim. A live board may change during the subsequent read-only Git inventory.

The four [reader tests](evidence/draw34.test.mjs) and 25 board and fleet checks passed with `node --test docs/coordination/evidence/draw34.test.mjs test/athens-{board,fleet}.test.mjs`. [Plot source](evidence/draw34-plot.py) reads the snapshot. Independent stewardship acceptance remains with the handoff reviewer.
