# Olive model · shader change and twelve moved route IDs

19 December 2026 Pacific · oliveaudit for olea and flora · 30a1684 · offline diagnostic only

[Current SHA-256 manifest, probes and route coordinates](evidence/olivedelta19-results.json) · [reproduction script](evidence/olivedelta19-audit.mjs) · [previous independent review](OLIVE-FORM-REVIEW.md)

## Why the desk flags the model

The [desk fingerprint](../../tools/athens-board.mjs) covers 46 unique inputs and proof files, the botany charter and task metadata. Using all current values gives 64df8d2c3be93d7f. Replacing just the [finish shader](../../src/materials/gl-finish-shader.js) hash 8f1df7f062906357 in memory with 1f5805d73cb555f3 from the [lighting lock](evidence/provision-light-lock-20261219.json) reproduces the recorded pass digest 3a8587a1a81f7da7 in full. No checkout file was reverted. The earlier submission digest dbd48bb6 excludes the later review proof.

## Offline measurements

The prior critic’s focused command passed 94/94 on this tree. The [130 mm turn](evidence/olivedelta19-default.txt) and [70 mm turn](evidence/olivedelta19-tight.txt) returned grounded at 60 Hz with 94 and 63 mm finish errors. Each recorded one Erechtheion masonry contact. Minimum sampled vertex margins beyond a 420 mm body were 1.450 and 1.418 m over 4,261 points, with no triangle or moving foliage guarantee. [Wood](evidence/olivedelta19-wood.txt) and [dense foliage](evidence/olivedelta19-leaves.txt) scans each sampled 970 candidates among 5,983 planted olives and found zero incursions.

Independent of the desk fingerprint, [the path export](../../src/city/residential-paths.js) changed from 3a431cc073724707 to 1dc42c9e1be69f0e. It now has 5,304 traces, up nine, with 71 direct entrances. Each original projected point from the archived critic logs matched exactly one current path within 0.000001 m. This is model precision. It cannot verify the rest of each path.

| Sample | Earlier reviewed IDs | Current zero-based IDs in the same order |
| --- | --- | --- |
| Wood | 1226, 3896, 4680, 3265, 3892, 3953 | 1229, 3901, 4688, 3268, 3897, 3958 |
| Leaves | 4755, 5202, 2733, 1813, 830, 4925 | 4763, 5211, 2736, 1816, 832, 4934 |

## Owner and independent botany retest

1. Freeze the final export with east and flora. Recompute these IDs on drift. Repeat all twelve controller returns at 60 Hz and 110 mm tolerance, checking the prior house brush now near 1229 and both court contacts. Preserve the earlier scripts and capture to fresh paths.
2. With a reserved D09 slot repeat the [15:00 west, side, gate and Tripods controls](OLIVE-FORM-REVIEW.md) at 1:1, before and after the shader change on matched geometry. Check joins, bark edges, wind and twig shimmer. Record motion, frame peaks and console. Repeat inhabited morning separately. Follow [botany](CRITICS.md#botany) on grove, planted edge, dry lane, shade and stream crossing at different hours, including roots and LOD transitions.
3. Olea should provide the new hashes and dated evidence for independent review. No live capture, traffic replay, bake, planting decision or approval here. [OLEA-01](../OLIVE_EVIDENCE.md) supports the sanctuary tradition through Herodotus 8.55. Pausanias 1.27.2 is later. Tree age, cultivar, exact position, dimensions and these inferred routes remain uncertain for summer 406 BCE.

## Reproduce from checkout root

The last two scans and original anchor logs require the private archive. Compare stdout with the linked measurements. The audit reads the archived probe outputs and checks the live fingerprints and route matches.

```sh
node --test --test-concurrency=2 test/*olive*.test.mjs test/street-flora.test.mjs test/erechtheion*.test.mjs test/attica-groves.test.mjs test/grove.test.mjs test/gymnasium-groves.test.mjs test/tree-coverage.test.mjs test/athens-board.test.mjs test/athens-timeline.test.mjs
node tools/olive-walk.mjs --probe
node tools/olive-walk.mjs --probe .07
node out/olea-critic/all.mjs
node out/olea-critic/leaves.mjs
node docs/coordination/evidence/olivedelta19-audit.mjs
```
