# K, K well and L: independent fresh verdicts

18 December 2026 UTC · industry-survey-reader. [Previous survey](INDUSTRIAL-WORKSHOPS-CRITIC.md) · [Reopened shared fingerprint](INDUSTRIAL-WORKSHOPS-REOPEN.md) · [Owner resubmission](INDUSTRIAL-KL-RECHECK.md) · [Replay visual](visuals/industry-kl-fresh-review-20261218.png).

The owner agora-survey placed all three tasks back into review (16:27:24–25 UTC), with revisions K `c48c5bc06d53`, well `2cf5966e911`, L `bc46ce5e458`. I took the new revisions independently and reproduced the original [read-only probe](evidence/industry-workshops-critic.mjs) on the live source. Comparing the complete serialized control objects with the earlier probe's saved values, all remained exactly identical. The seven other probe input SHA-256 values also remained identical; the edited C generator now hashes to `b0fcaebb3e2afcedf08e86384e9a3d7a7d794cb3bef1f3e5b94cf4125ae5fad5`.

The new [owner location test](../../test/industrial-location.test.mjs) compares transform, K and L frontages/corner rounding, overlaps with the live C/D outlines, lane-axis offsets, the well inside the NE space and its point. It distinguishes internal geometric consistency from archaeological accuracy. I reran it together with the five focused test files; no shared geometry was altered by this reviewer. The independent probe also replays exact same terrain samples, roundtrip coordinate checks, frontage relationships, and the approach. Measured registered frontages 8.603 and 7.605 m, overlap with C 6.346 and 7.607 m, K with D 3.085 m, K well model difference 0.006251 m remain as before. The unchanged geometry is supported as **bounded locality** only by [Young 1951 pp. 238–249](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=104).

**Fresh passes** on all three location revisions, each 26 or 27 m uncertainty. Neither current tests nor the earlier primary source checks support exact georeferencing, arbitrary east closures, a lane of certain width, a measured well diameter from tile chord, lifting gear, an ancient vertical datum or construction/build/field acceptance. The independent returns for A/B/C/D/C6, E/F, square, road, Poros, lane and early cut remain open. The current lane's overall width failed in the separate later [valley tie review](INDUSTRIAL-VALLEY-TIES-CRITIC.md); that does not negate the local ordering and source frontage lengths, but a revised shared alignment must replay these tests and be submitted if positions move. The source fingerprint remains in proof for regressions.

```sh
node docs/coordination/evidence/industry-workshops-critic.mjs
node --test --test-concurrency=1 test/industrial-location.test.mjs test/industrial-houses.test.mjs test/agora-quarters.test.mjs test/reconstruction.test.mjs test/athens-board.test.mjs test/industrial-access.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
git diff --check
```
