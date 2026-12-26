# Survey dependencies after the Hephaisteion label correction

18 December 2026 UTC · R-0039 · Independent survey critic `survey-check` · [Read-only replay](evidence/survey-label-recheck.mjs) · [Review brief](CRITICS.md#survey)

![Matched South Stoa I residuals and unchanged surveyed controls](visuals/survey-label-recheck-20261218.png)

## What changed

At 09:42 UTC I reopened the terrain audit and South Road location. East corrected [the date in the walking label](../../src/data/monuments_406bce.js). Both reviews had included the entire file. Replacing only the new label with the prior date and removing the two adjacent explanatory comments **in memory** restores the previous SHA-256 and both approval signatures. The corrected date remains in the checkout. See the [period review](CIVIC-RECHECK.md) for the distinction between the temple and its cult images.

| Record | Previous SHA-256 prefix | Current prefix at reopening | Action |
| --- | --- | --- | --- |
| Monument file | 80fa055a13ae18c4 | 65006a8f47a26b4f | Preserve the correction |
| [Terrain audit](RELIEF-REVIEW.md) | 6fe01b510b048d96 | db8c16deba768fb6 | Reopen for datum |
| [South Road location](SOUTH-ROAD-R0039.md) | e0bb5130bc6fec10 | bb1daa7c8ec4a0c7 | Reopen for roads-survey |
| [South Road plan](SOUTH-ROAD-PLAN.md) | 65a81b238a049b24 | 65a81b238a049b24 | Prior proof intact, waiting on location |

## Independent comparison

The [horizontal audit](../../tools/relief-audit.mjs) exactly reproduced all 31 monument entries, 17 locality ties, 34 controls, two Agora registrations and the western hills fit from [the archived evidence](evidence/relief-audit.json) after excluding the extra 3D build results. Twelve of thirteen input hashes were identical. The changed file places the temple at X −464.66 m, Z −455.53 m with a modeled bearing of 100.62°. The gazetteer comparison is still 1.125 m away. A locality tie does not measure temple corners, floor elevation or a geodetic control point. Datum should rerun the built audit with a fresh receipt and keep the archived one intact. Model assembly, ancient heights and LiDAR remain outside this check.

The South Stoa I centre errors remain 2.620 m and 3.787 m. The Shear and Gadbery held-out RMS values remain 5.528 m and 5.146 m. Retain the fitted 14 m uncertainty on [South Road](../Reconstruction.html#roads-f085). The current wear raster, including all 5,292 residential traces, has zero signal at both former crossings and across 32,760 coping samples. This is a rendered ground-wear check. The earlier crossing and the eastern shoulder at the Mint remain unresolved. A new location digest changes the prerequisite for the plan, which requires a separate construction decision.

## Repeat

The read-only replay reconstructs the journal immediately before the two reopenings and uses the live checkout. It will flag later changes to the same evidence. The 21 focused checks passed on this revision. No source files, grade fields, survey records or previous reviews were edited.

```sh
node docs/coordination/evidence/survey-label-recheck.mjs
node --test --test-concurrency=1 test/relief-audit.test.mjs test/terrain-provenance.test.mjs test/historical-register.test.mjs test/agora-drain-approaches.test.mjs
```
