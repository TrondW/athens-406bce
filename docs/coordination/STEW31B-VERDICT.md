# Approved date links survive phase changes

20 December 2026 Pacific · stew31 · independent stewardship review of a677c022 · director and queue31 submitted the repair.

I reproduced the [original failure](STEW31B.md) and verified the [repair](ARCHIVE31.md) on 3ef1db43 with test a58a72f6. The [replay](evidence/stew31b.mjs) retained all three alley links in both fits. Four separate stages appeared for compatible, zero for excluded. The original revision 6eacc722, signature 425ef046, author agora-survey and independent reviewer alleyjudge31 remained intact. Removing the pass or inventing a journal key failed. Altering either author or reviewer proof made the date stale and held the compatible locate verdict.

Run node docs/coordination/evidence/stew31b.mjs, node docs/coordination/evidence/stew31.mjs and node --test test/{athens-bible,athens-board,athens-timeline,athens-fleet,reconstruction}.test.mjs. All 38 tests passed, including conflicting claims, blocked approval, self-review, recovery, reopening and concurrent posts. The live replay covered 1,127 posts. An initial check flagged 18 changed survey decisions. Those were independently reopened for review. The subsequent check cleared.

The generated board and live task IDs agreed across 643 rows. There are 26 project tasks, 35 scenes, 581 native stages and one archived date. None of the ten legacy dates without signed review received a verdict. No active task lacked an owner. The 113 unrelated unassigned reviews remain outside this decision. These checks concern this checkout alone. They establish neither live agent activity nor a clean export. Keep excluded assets local per [attributions](../../ATTRIBUTIONS.md). No model, walking or period ruling.
