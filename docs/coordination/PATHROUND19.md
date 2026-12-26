# Six exterior approaches with the revised crowd geometry

19 December 2026 Pacific · oliveaudit · independent neighbourhood recheck for east and paths-survey · 30a1684

**All 18 continuous returns reproduced the previous trip records exactly.** With crowds a56698ac, builder a5b6b12f and installed paths 1dc42c9e, 513,124 simulation frames produced no displaced starts, missed turns, contacts or unsupported frames. Maximum end error was 49.18 mm against 50 mm allowed. Six carts ran continuously, 8,931 tree trunks were present and other walkers were disabled. [Readings and hashes](evidence/pathround19-returns.json) · [baseline](evidence/paths-six-review-20261218.json) · [earlier method](PATHS-SIX-RECHECK.md)

The [replay](evidence/pathround19-controller.mjs) uses the original [controller loop](evidence/paths-three-review.mjs) in memory with the six fitted [stair models](evidence/path-six-1dc42c9e.json) and [runtime east bank connection](../../src/city/east-bank-walk.js). It matches the stair placements and counts to the installed plan. Start 120 mm along the upper tread and turn at the first street point without respawning. Walk at 1.32 m/s with 420 mm radius and 30, 60 and 90 Hz. The smallest new planning clearance was 556.12 mm at 8624, only 8.12 mm above the 548 mm allowance. The entire six-flight array including support samples and margins matches. This measures a model. [Period evidence for these locations](PERIOD-SIX-LOCATIONS.md) cannot locate a doorway or prove access rights in summer 406 BCE.

Run the first command only in an exclusive traffic slot. Both [receipt tests](evidence/pathround19-check.test.mjs) passed. They can run without traffic.

```sh
node docs/coordination/evidence/pathround19-controller.mjs | cmp - docs/coordination/evidence/pathround19-returns.json
node --test docs/coordination/evidence/pathround19-check.test.mjs
```

This focused replay excludes the earlier three-door atlas bookkeeping, separate court controls and off-centre series. Keep the earlier 78 side corrections at 120 mm and [supply dependency issue](PATHDELTA19.md) visible. East should include the changed supplies and crowd sources and address the plan comparison before resubmitting. Maintain separate tests of loaded delivery, private access, water, the bakery apron and people in motion. No Chrome or bake. D09 matched 1:1 live motion and frame timing remain open for any visual decision. No approval or task state change.
