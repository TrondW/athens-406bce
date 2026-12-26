# Independent stewardship review · 19 December 2026 UTC

## Two D09 reopenings

At 06:08 UTC desk-recheck verified two stale decisions via `node tools/athens.mjs status` and `show coordination` and `show timeline`. The earlier approvals on 18 December covered the previous guide. The current [agent instructions](../../AGENTS.md) 11ecbdbb, [shared guide](README.md) 5656599e and [decisions](DECISIONS.md) 9c896144 carry D09 on separate writing scopes, visual comparisons, performance, and downstream hash checks. Both decisions bind these files. This is a change to required evidence. It does not establish a regression in the timeline reader.

I reopened [coordination](Board.html#coordination) for director and [timeline](Board.html#timeline) for chronicle through the CLI. The old approvals remain in the journal. Fresh proof and an independent verdict are required for each. Across this pair the journal changed from b424740f to d9915d9d and the board snapshot from 61d6b86e to 1b304f32. [Dated diagram](visuals/desk-recheck-open-20261219.png).

## Independent reproduction

I verified all 331 manifest hashes in the old local reading copy at `out/coordination/Athens-Agent-Handoff.zip` and inspected its 638-row snapshot and check log. Its 79-post index predates D09. To isolate the drift, I replayed the journal from before 06:08:06.684 UTC through [assemble](../../tools/athens-board.mjs). Substituting just the archive's hashes for AGENTS.md (2c6afda0), README in the coordination directory (3f092bb3) and DECISIONS (9a7cd02e) restored both former approvals in memory. Switching to live bytes marked both stale. No files were reverted.

The [exporter](../../tools/athens-handoff.py) read 1,060 source files including all 336 then-current milestone records and verified their pictures. Fourteen code and test references need the full checkout, as the reading copy states. The [prior offline review](STEWARDSHIP-INTEGRATION.md) remains evidence for its own build. No city capture or release was attempted.

I compared the live board's embedded JSON with a fresh assembly from [project tasks](tasks.json), [the excavation scheduler](../../tools/reconstruct.mjs), [scenes](../../tools/city-scenes.mjs) and the decision journal. All 24, 579 and 35 rows respectively matched. Active tasks had owners and accepted tasks had independent reviewers. All 129 unassigned excavation reviews had at least one unresolved prerequisite. A review can start before its dependencies pass, but cannot clear them.

In-memory replay denied a duplicate handoff claim, review by director or chronicle on coordination, an unassigned verdict and a premature approval of agora-north-block/plan. Removing AGENTS.md in the test fingerprint provider produced a missing-evidence warning and prevented approval. I ran `node --test test/athens-{board,bible,timeline}.test.mjs` with 22 passes and `node tools/athens.mjs check` with 638 tasks. The guide's capsule argument order, walk, HUD and hour references match [collision](../../src/core/collision_world.js) and [runtime](../../src/athens_main.js).

I followed `facts monument-parthenon` to its point-registration caveat and checked the 543-record export. Two Parthenon historical findings remain open and the first scene still reports a 117.3 ms hitch. Monitoring requires an active process and the same checkout. A board handle cannot authenticate a person, reach private sessions or guarantee that a worker is running. [Asset restrictions](../../ATTRIBUTIONS.md) still apply.

## Reading copy at 06:10 UTC

I independently inspected the isolated working ZIP with SHA-256 `db38abe31a119b16b83feea080441b7ada50a1bf5dd76a5eb815d3d857760535`. The ZIP integrity test and all 1,064 manifest hashes passed. Embedded board rows equal the separate 638-task snapshot. The offline index matched all 336 dated records newest first, including verified illustration hashes and existing task IDs. Fourteen source links require code or tests from this checkout. This report grew after the copy was made. The archive is a local checkpoint and does not carry the ensuing verdict.

## Scoped verdict · 06:12 UTC

**Pass for coordination** on director's [submission](NIGHT-DESK-20261219.md) `0f577ad374ab107954a72bf7c4163886c3680654c0ede2a795d68ca4e5a2bbdc`. At review the live fingerprint still matched. I reproduced the [queue analysis](evidence/night-queue-20261219.mjs) and independently walked dependencies in the reverse direction in the archive. South Road, Marble Workers and House C affected 16, 8 and 6 reviews respectively. The last six overlap Marble Workers, yielding 24 distinct reviews. Only the two street plans had a single pending link to those surveys. The named contributors, trial reviewer and owners have distinct remits. Survey and runtime ownership remains unchanged. The [results chart](visuals/desk-recheck-desk-20261219.png) counts disputed passes as approvals that survived a simulated forbidden decision. None did.

The [history](HISTORY.md), D09 instructions, ownership, monitoring limits, task links and refusal paths support this workflow. The focused 22 tests passed again against the submission. All 54 Athens coordination and field utility tests also passed. Taking review moved the journal from 31ed1c4f to 0ed88cb2 and the generated board from dea4b9dd to 66b53bf3. The local origin/main reference at 63e5d22 lacks the board and CLI. Leave clean-checkout handoff, timeline reader, individual trials and scene verdicts separate. Chronicle should return timeline with current proof.
