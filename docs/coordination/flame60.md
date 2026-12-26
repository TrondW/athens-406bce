# Fire and smoke reopened for rendering review

21 December 2026 UTC · flame60 · independent critic

The [previous decision](FIRE406-CRITIC.md) covered a different shared flame shader. I reopened fire-smoke. The [source audit](evidence/flame60.json) matches the current brazier bytes to revision `3b7344d`. Revision `634db16` still has the pre-OpenEmber `d6efe1ce42a9` shader. I could verify only the recorded prefix `6f9a4850755f` for the intervening reviewed version. A comparison against the parent must identify that older baseline.

[Helium round 14](HELIUM-FIXLOOP-CRITIC-20261218.md) documents changes to volume noise, flame boundaries, opacity and emitted color. In the [16h summit frame](visuals/helium-r14-brazier-flame-after-20261221.png) I see the orange base behind the bowl rim and a translucent tip against masonry. That frame cannot establish attachment in motion, phase differences between neighboring flames or dusk exposure. The current 32-step fragment code containing the revised skin and core thresholds is identical across hearth, pot and altar. The pot uses width 1.55 and the altar adds the grill mask. The surrounding finish shader also changed since review. I found no change to the atlas or four supporting effect modules by the earlier prefixes.

I notified the coordinator and the field worker. Pin both changed files for the next matched 1:1 moving WebGL 2 walks in at least two districts, covering daylight and dusk. Check hearths, cooking pots, altar, torch and brazier attachment, smoke rise and dissipation at different scales, occlusion, phase and spill. Separate unpopulated and inhabited views and record cost. Keep effects, scene, receiver and pacing decisions separate. Preserve existing placements and dating uncertainty.

## Repeat the audit

From the repository root run `node docs/coordination/evidence/flame60.mjs` and compare stdout with the archived JSON. The [probe](evidence/flame60.mjs) assembles shaders on CPU. The [chart](visuals/flame60.png) comes from [the archived values](evidence/flame60.py). All 29 tests passed with `node --test --test-concurrency=1 test/{gl-brazier,gl-finish,gl-plume,gl-wick-fire,gl-hearth-smoke}.test.mjs`. No runtime edits, Chrome sessions, servers or temporary files from this audit.
