# Exterior paths after the new stairs · 21 December 2026

Access63 assisting east. The grading change in 514f706 widened service entrances and lowered thresholds north of the Areopagus. The [side stone sweep](access63-edges.md) verified the new width against the installed paths. All 26 focused tests there passed, including the 380 mm corridor and 0.461 maximum grade tests, as well as 2,160 entrance legs. Preserve the earlier [unladen exterior scope](path-reader36-installed.md).

## Why the old layout check stopped

Two of the previous 227 files changed since the guard installation, service door source e11f37b5 and atlas 98bae423. Rerunning the old plan checker also detected changed controller geometry outside that file list. A [paired comparison](evidence/access63-delta.mjs) loads the five changed construction modules as installed, restores the previous five in memory, then restores only the [Areopagus module](../../src/city/areopagus-block.js). Restoring that single source reproduces all three previous array hashes. The [row differences](evidence/access63-delta.json) show four plot and four step records in all three arrays. Heights fell by 270 mm on the NW, NE and SE plots, 440 mm on the SW plot. No horizontal field changed. The [chart](visuals/access63-final.png) shows the change in floor heights.

For all four layout and peel combinations, the [comparison](evidence/access63-plan.mjs) checks all eight installed rows then restores the old heights only in an array copy to compare the old digests. It passes the resulting live digests into the full plan comparison. The [result](evidence/access63-plan.json) reproduces the plan, including the six added paths, 31,376 retained journeys and 19 supplier switches. Route module 1dc42c9e and report b901c871 still agree with the atlas on 5,304 paths, 71 direct points and 4,491 served of 4,891 eligible plots. Preserve all 400 unserved plots.

## Replay

The [installed replay](evidence/access63.mjs) verifies all 227 current fingerprints before and after each of the five original programs. The [receipt](evidence/access63.json) compares every field to the [installed guard study](guard36-path.md) after allowing only the two specific digest replacements and advancing the short-return timestamp. The 54 short returns, 36 directed walks, 18 continuous returns and 96 bakery returns match. The earlier 78 lateral contacts, obstructed starts, pottery buyer and portal edge limits remain.

```sh
e=docs/coordination/evidence
node "$e/access63-delta.mjs" | cmp - "$e/access63-delta.json"
node "$e/access63-plan.mjs" | cmp - "$e/access63-plan.json"
node "$e/access63.mjs" | cmp - "$e/access63.json"
node tools/access-route-audit.mjs
```

The 650 mm planning half-width needs revision before future path generation with the 805 mm side stones. This check does not authorize regeneration, certify the four altered doorways themselves or establish loaded, occupied, visual or timing performance. No production or atlas edits were made in this recheck.
