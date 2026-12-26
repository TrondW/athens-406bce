# Independent review of civic planting on foot · 22 December 2026

The [submitted comparison](stream78.md) supports the queue correction at 28219afa999a. Running `node docs/coordination/evidence/stream78-check.mjs` reproduced the saved results exactly. I inspected all four native arrival pairs. At 09:00, dry grass appears beside the Agora cart and beyond the curb. At 17:45, grass and herbs fill the summit foreground. The distant sharp shoulder remains. The logs show no warnings or errors. All 44 fixed samples have plants drawn, with up to 219 cached tiles observed. A tile crossing replaces the pending list with at most 81 jobs, continuing one active job. The two millisecond budget is checked between batches.

Both `node --test test/civic-travel.test.mjs` cases passed. I additionally checked the 3 by 3 window centered on the camera after every half-metre update on the same level-ground paths, following 240 initial updates. Across 640 steps per site, zero nearby tiles were missing and the cache peaked at 171 in each run. This supplements the settled cold comparisons. It does not establish continuous visibility of every plant in Chrome.

The occupied Agora logged 30 of 42 intervals above 100 ms and the summit 5 of 42. Keep performance and scene acceptance open. The harness accelerates travel and its subsequent walk endpoints differ. No new capture was run.

Formal acceptance is withheld. The desk check exited 1 on a changed [people milestone](milestones/20261221T224951539Z-slice-people.json). Have its owner reconcile the visual, rerun `node tools/athens.mjs check` and resubmit with the same proof if unchanged. No change to the planting code is requested.
