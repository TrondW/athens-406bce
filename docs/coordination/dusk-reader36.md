# Tripods dusk sampler · second independent review

21 December 2026 UTC · dusk-reader36 · supporting review for optics

**Retain the two-file correction. Recheck circuit.** I verified the proposed [patch](evidence/dusk36.patch) before integration and its reverse dry run on the installed sources. All 24 recorded inputs match per trial. The control differs at the two intended files. Replaying both fingerprints in the board changed only circuit from accepted to stale. Optics and pacing also depend on gl-optics.js. Keep their separate reviews open.

![GL status for every traced draw and movement mark](visuals/dusk-reader36-marks.png)

[Audit and source hashes](evidence/dusk-reader36.json) · [replay](evidence/dusk-reader36.mjs) · [owner's investigation](dusk36.md)

* Original WebGL 2, architecture, 15:00 to 19:00. Of the first twelve traced calls at 19:00, calls two and eight enter clean and leave error 1282. Both are Athens atmosphere. Both walk marks also fail. The trace drains the queue at each stage.
* Trial WebGL 2, architecture from 15:00, inhabited from 09:00 and architecture starting directly at 19:00. All 36 calls enter and leave clean at zero sun strength with the comparison attachment present. Six dusk walk marks are clear. Same Tripods pose and forward/backward commands, same hardware and tree digest. All reports have visible dusk legs and no logged resource or script errors. Dusk frame counts vary from 43 to 98. The 1692 × 1225 starting views inspected at native scale show foliage against sky and masonry without a blank draw. Frame counts and instrumented timings do not certify performance.
* In [gl-optics.js](../../src/core/gl-optics.js), retaining a comparison depth attachment at zero sun strength keeps the sampler valid while both direct-light gains go to zero. It does not create a fallback for a missing sun map. In [gl-city-shadow.js](../../src/core/gl-city-shadow.js), first-use allocation covers the separate unrendered outer cascade. There is a cold quiet trial, no recorded cold control or cold occupied walk. Do not infer independent live attribution to each hunk.
* Both new negative controls fail on the original bytes and pass on the proposed bytes. The twilight test checks binding identity, zero gains and restored daylight. The cold test checks comparison mode and positive texture version. The latter is an allocation request, with live evidence supplied separately. All 38 focused tests passed both under the candidate loader and on installed sources without a loader.

Reproduce with the director's local captures. The first command expects two failures at mode 0 and two passes at mode 1.

```sh
e=./docs/coordination/evidence
for n in 0 1; do DUSK36=$n node --import "$e/dusk36.mjs" --test --test-name-pattern 'twilight preserves|distant comparison texture requests' test/gl-{city-shadow,optics}.test.mjs; done
git apply --reverse --check "$e/dusk36.patch"
node --test test/gl-{city-shadow,optics,water}.test.mjs "$e/flora36.test.mjs"
node "$e/dusk-reader36.mjs"
python3 "$e/dusk-reader36.py"
node tools/athens.mjs check
```
