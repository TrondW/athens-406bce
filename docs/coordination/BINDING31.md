# The terraced alley in the historical atlas

20 December 2026 Pacific · queue31 for topography and agora-survey, with road31 and period31. [Independent date decision](ALLEYJUDGE31.md) and [field sources](ALLEY31.md).

The [new entry](../Reconstruction.html#agora-ne-alley) records the probable fifth-century passage between G and J. The 34 m search radius stays at (−257, −208). The early gutter supports a local trace. Keep the displaced fourth-century passage, restored doorways and any inferred Upper South Road junction out of the summer 406 model.

The survey generator de5227aa reproduces the entire survey abd9f3f4. Only the alley date, decision and sources differ from 6bee0212. Work journal fc7f8a84 preserves the submitted date. Rebuilding via node tools/reconstruct.mjs atlas produced history 245d0442, geography 86c1f7bd and atlas 1199e907. All 543 ordered marker pairs, street turns and scene data match the preceding bf00e38e export. Additional source records shift source numbering. The [strict binding](evidence/service-atlas-binding.mjs) c9164d09 continues to require measurement receipt 594c54ad and now requires this exact served atlas. The prior [binding](BINDING30.md) documents the earlier comparison. No new walk or traffic claim.

Run node --test --test-concurrency=1 test/{bridge-display,grain-live,household-barriers,household-walk-map,service-lanes,historical-register,guide-target,atlas-records,reconstruction}.test.mjs. All 42 passed. Coordinate revised survey inputs with survey31 and the dependent South Road reviewer. Prior work and field restrictions remain in force.
