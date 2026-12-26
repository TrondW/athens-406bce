# Overnight dispatch and D09 recheck

19 December 2026, 06:10 UTC · director · [Coordination](Board.html#coordination) · [Timeline](timeline.html)

The local CLI and live board cover 24 project tasks, 35 scenes and 579 excavation stages. The independent critic desk-recheck reopened coordination and timeline because the evidence changed. This submission covers the coordination workflow only. Chronicle retains the separate timeline task.

## Where work can move

![Review dependencies at 06:10 UTC](visuals/night-queue-20261219.png)

Run `node tools/athens.mjs json | node docs/coordination/evidence/night-queue-20261219.mjs` to [trace outstanding prerequisites](evidence/night-queue-20261219.mjs). At 06:10 UTC, all 129 unassigned excavation reviews had prerequisites. The three selected survey tasks occurred above 24 distinct reviews, including six shared by House C and Marble Workers. Only the two corresponding street plans have one immediate prerequisite among these three and no other pending task. Even those plans require their own reviews.

| Work | Responsible owner | Contributor and next test |
| --- | --- | --- |
| [South Road](Board.html#agora-south-road%2Flocate) | agora-survey | night-section checks the forecourt and street against the published section. |
| [Marble Workers](Board.html#agora-marble-workers%2Flocate) | agora-survey | night-valley checks the crossing, Poros and frontage against separate controls. |
| [House C](Board.html#agora-industrial-c%2Flocate) | agora-survey | night-industrial checks A through D and the two drains together. |
| [Household routes](Board.html#services) | topography | night-services tests cart crossings from both directions including short approaches. |

Night-audit is the independent trial reviewer. Each contributor owns a separate set of reports, plots and reproducible experiments. Only the original owners can incorporate changes in the shared survey or runtime. These assignments reserve no Chrome slot. Coordinate live work with the active capture team. Check [D09](DECISIONS.md#d09--18-december-2026--visual-first-tool-use-loop-and-swarm-orchestration) and the [guide](README.md) before any visual work. The first open scene is the Parthenon, with a recorded 117.3 ms hitch and two unresolved [historical findings](ATHENA-PERIOD.md). Preserve uncertainty in the [principles](../../data/history/principles.json) and [excavation register](../RECONSTRUCTION.md). Keep occupied motion, architecture, performance and historical verdicts separate.

## Verification and limits

- The changed inputs have SHA-256 prefixes 11ecbdbb for AGENTS.md, 5656599e for the guide and 9c896144 for decisions. The decision journal moved from b424740f to 7037964f and the generated board from 61d6b86e to a98b77d4 by the snapshot. The timeline index moved from 9f694ef5 to 36a45d84. Later events will change these generated records again. Reopen affected decisions before resubmitting. No shared geometry, terrain or bake changed in this dispatch.
- Run `node --test test/athens-board.test.mjs test/athens-bible.test.mjs test/athens-timeline.test.mjs`. All 22 tests passed, covering conflicting claims, missing evidence, owner and contributor self-review, blocked decisions, stale dependencies, reopening and timeline publication. The register check verified 638 tasks, 10 critic charters and 336 milestones. Reconstruction reported 308 native completions, 75 ready, 169 blocked and 27 waiting. Only 86 excavation decisions had independent acceptance. History matched 543 records and 506 positions. Run the city gate separately.
- The isolated reading copy from tools/athens-handoff.py at 06:10:25 UTC matched all 1,064 manifest hashes. Its 638 task rows and 336 timeline records are a dated snapshot. Links to tests and code require the checkout. The local origin/main tracking reference at 63e5d22 still lacks the CLI and board. The independent [clean checkout requirement](HANDOFF-AUDIT.md) is open.
- The monitor sees this checkout's files and journal. A direction records a request. Only a response or observed work verifies activity. Other private sessions, future drive availability and exclusive capture access cannot be inferred. Check evidence and owner replies before redispatching. Preserve in-progress work, use the native scheduler for excavation claims and require an independent verdict before moving a task to accepted.
