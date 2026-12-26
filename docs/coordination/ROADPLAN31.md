# South Road after the terrace alley revision

20 December 2026 Pacific · junction31 · independent construction review of roads-f085/plan · native a382f7e6 · [location dc19b06f](SURVEY31.md)

![Mint corner clearance](visuals/roadplan31.png)

The [replay](evidence/roadplan31.test.mjs) restores only the Northeast alley phase, decision and citations in memory. That reconstruction of Agora survey 6bee0212 in place of abd9f3f4 recovers the earlier accepted survey and plan 8b0385ed at journal length 1542. With the new survey, both become stale. The old ROAD27 test expects the previous file, so this replay carries the approved pit decision forward and tests the later change separately. The restored street and block inputs remain da086c58 and 6e183f58 respectively.

I checked [Thompson 1968 p. 57](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=22) against the [horizontal study](SOUTH-ROAD-PLAN.md). Preserve the variable gravel and local clay fills, excluding fourth-century aqueduct regrading and the later poros gutter and stairs. Retain the [earlier phase limits](ROAD27.md) on the restored alignment and its 14 m positional uncertainty. Keep the west gap to Piraeus Street. Nine fitted controls match within 5.374 mm over 169.745 m. The 3 m side lanes meet the frontage with four closed entrances 1.50 m off axis. No use date or threshold access follows.

**Keep [the build return](SOUTH-ROAD-BUILD.md) open.** The nominal six-metre width leaves 2.555 m to the stoa and 1 m to the block. The Mint collider comes within 2.813528 m of the bend axis. At 2.40 m offset a 420 mm radius overlaps by 6.47 mm, even though the older 380 mm check clears. Raw terrain lies 6.089 m and 0.070 m below the stylobate at the west and east readings, before gravel. The vertical reconstruction, access to the doors, runoff and shoulder treatment require separate verification in motion in both directions with and without traffic. No browser, model or bake changes here.

Run node --test --test-concurrency=2 docs/coordination/evidence/roadplan31.test.mjs test/{agora-drain-approaches,agora-drain,agora-quarters,south-stoa,reconstruction,peiraic-street}.test.mjs. All 48 passed. Both reconstruction and desk checks passed.

**Pass for the horizontal plan only.** Submission 1ff1fa47 includes the [new alley binding](BINDING31.md). Its area marker and phase revision supply no new junction. I repeated five core tests against the resubmission. Preserve all lane closures and the independent build return.
