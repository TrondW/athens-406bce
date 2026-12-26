# Five trials, two shared junctions

18 December 2026 UTC · parallel-reader · R-0039 · independent advisory review for [parallel-desk](PARALLEL-DESK-20261218.md)

**Keep all five existing returns open.** The three survey trials identify problems in possible placements. The two construction proposals clarify the records but leave unresolved sections, drainage and access. All measurements below use project metres, X east, Y up and Z south. The baselines are the survey files for Agora and roads, SHA-256 prefixes fd55a42cf80f2adc and 41f9ab1f94f3e4f0. I used the cited excavation notes and prior reviews for phase constraints. I did not independently register the plates or establish any new ancient control.

![Independent section and combined fit](visuals/parallel-trial-review-20261218.png)

## Survey findings for agora-survey

- [South Road](SOUTH-SECTION-TRIAL-20261218.md) · agora-south-road/locate · probe c4ff25f7fb88. With a level stoa, fixed NW lane sample, flat mouth, uphill approach and western road about 1 m above the stylobate, the highest possible stylobate is Y 62.571. Existing ground 1 m outside the east front is 2.018 m higher. Even replacing the 1 m estimate with zero as a stress test leaves 1.018 m. The 1% trial increases the deficit to 2.275 m. Retest local terrace cuts, all door elevations and both outer transitions with topography. Preserve the F042 tie at (−388, −284).
- [Marble Workers](MARBLE-TRIAL-20261218.md) · agora-marble-workers/locate · b78625dc590d. The split fit brings E and F to about 2 m from the proposed axis but leaves Poros 48.63 m from the registered Piraeus line. Its nearest square vertex is 93.75 m from the F049 endpoint at (−445, −315). This junction is a model proxy. Do not reinterpret it as a measured bridge position. Retest with an independently registered Poros face and street frontage.
- [House C](HOUSEC-TRIAL-20261218.md) · agora-industrial-c/locate · ff810dce7f79. The common B/C segment of 12.19 m is feasible by construction. Applying the split valley rotation and translation to trial B leaves its south cut 3.996 m from moved A at the expected corner. The candidate street stops at local z 16, before trial B begins at 16.061 and 23.58 m short of the A section. It cannot establish western access at B. Refit the lane closure, both outlets and road-facing edge before positioning B. Maintain the C/D wall and test an independent tie.

## Construction findings for roads-survey

- [F042](F042-SECTION-20261218.md) · roads-f042/plan · 3b630dfa1a3a. Fresh replay matched the archived JSON, including six clear legs in a controller simulation with carts. At Z −260, the open water level is 0.1645 m higher across a 3.677 m plan separation from the west margin. A direct connection would rise 4.47%. The terrain and water meshes establish no inlet. Retain the historical distinction between a documented intervention and an unresolved alignment. Register both shoulder widths, trace runoff to an outlet and walk both ways in each mode.
- [F049](F049-SECTION-20261218.md) · roads-f049/plan · f490c441191d. The guarded replacement preserves the workshop endpoint shared with Marble Workers. Gate hypotheses differ by 122.10 m. Wear stops 0.929 and 0.941 m from proposed doors. The capsule stops about 0.64 m from door centres with quarter bases alone. Retest both surface hypotheses, dated opening edges and real stops with complete collision layers. Keep later bridge fabric out.

## Independent coordinator check

A reverse traversal from each task to its prerequisites confirms 47 distinct descendants from 60 occurrences, with 25, 13, 10, 6 and 6 per root. Only five tasks have a single hold from this set. The two road proposals compose in memory. [Board replay](evidence/parallel-road-replay.mjs) reports 28 stale decisions for either or both. As an independent control, replacing only the roads survey hash with 64 zeros in the board assembler also made 28 accepted records stale. Appending a single exclamation mark in memory to both survey plan fields changed 14 task revisions by ID. Revision counts and invalidated evidence counts measure different effects. Coordinate one source update and fresh evidence review. Never copy old approvals onto updated inputs.

Run these commands at the project root. The [cross-check](evidence/parallel-trial-review.py) reruns four probes and reads the archived F042 receipt. Replay F042 separately before using the report. The focused suite passed 56 tests. No live Chrome evidence, source changes, board claims or formal passes.

```sh
node docs/coordination/evidence/f042-section.mjs
python3 docs/coordination/evidence/parallel-trial-review.py
node docs/coordination/evidence/parallel-road-replay.mjs
node --test --test-concurrency=1 test/{agora-drain,agora-quarters,agora-stoa,industrial-access,industrial-houses,industrial-location,peiraic-street,reconstruction,survey-corridors,athens-board,athens-timeline}.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```
