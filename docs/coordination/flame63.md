# Four moving fire comparisons · 21 December 2026 UTC

**Submitted to an independent rendering critic for the WebGL 2 effects alone.** Keep the terrace approach, pacing, baked receivers, historical access and scene approval open. No renderer or placement was changed in this study. The [previous decision](FIRE406-CRITIC.md) defines the historical and performance limits. The [nine-view run](flame61.md) and [failed follow-up](flame61b-recovery.md) remain in the record.

## What the player sees

At 19.25 the [reference bowl](visuals/flame63-20261221-before.jpg) has a broad, almost featureless fork. In the [current frame](visuals/flame63-20261221-quiet.jpg) the rim cuts across the base. Small pieces detach above the folding centre. The left background flame bends differently, with a pale wisp above it. The centre is still very bright. In the native dusk clips the moving rim keeps the bright base inside the bowl. In both cooking-pot clips the tips touch the underside intermittently while the opening stays dark and the foreground tripod leg occludes the coals. Fine horizontal fragments near a tip warrant scrutiny. No claim of flawless motion, exposure or frame delivery.

## What was measured

The [launcher](evidence/flame63.py) froze all source and data on Athena under [683 recorded hashes](evidence/flame63-20261221.sha256), using the [four-route adapter](evidence/flame61b.mjs) with the same poses and warm passes. Three modes used the same terrain d6192e19 from b8b1299. That file changed in the live checkout while the private copy stayed fixed. External resources remained local and were not repackaged. Only the archived gl-brazier and gl-finish pair differed for the older reference. The earlier intermediate shader was unavailable. The reference tests the effect as a whole, not a single shader revision.

The [receipt](evidence/flame63-20261221.json) covers summit at 15, blue at 19.25, terrace at 17.8 and pot at 18.9. Eye coordinates match exactly across all three modes at each start. No visibility transitions, failed resources, reported GPU errors, lost contexts or drift at receipt. Each view used a 1440 × 810 WebGL 2 drawing buffer. Internal rendering scale varied. All eight current probes found 40 hearth, one altar and one pot material loaded with the exact 896,000-byte 32f635f1 temperature field. This measures material uniforms through the compile hook. It does not read GPU memory. All recorded walking samples were grounded.

**Exclude the terrace approach from movement parity.** The Great Altar registered on 56/66 quiet and 30/39 populated approach samples, versus 0/57 in the earlier reference. The legs covered 0.82, 0.81 and 0.94 m respectively. Holds and returns showed no contacts. Check the lateral path, collision bounds and frame-dependent stride before using this turn as access evidence. No conclusion that a shader caused the contact.

**Exclude all timings from acceptance.** This was a motion slot. Of twelve approach, hold and return windows per mode, only 2 reference, 5 quiet and 3 populated met both 30 fps and a peak of at most 100 ms. The quiet 42-batch mask was stable in both controls. Blue off/on was 16.81/21.41 fps with 300/100 ms peaks. Pot off/on was 28.46/24.91 fps with 133.5/583.3 ms peaks. One paired observation under concurrent work cannot attribute a stall or a speedup. Repeat on an idle machine with fixed scale and recorded load.

## Reproduction

Run `node docs/coordination/evidence/flame63-check.mjs out/flame61b-1797886047211` from the checkout and compare stdout to the receipt. The [checker](evidence/flame63-check.mjs) verifies digests, poses, controls, GL status, temperature bindings and six decoded clips in the local archive. [Summary and image export](evidence/flame63-summary.py) uses the original dimensions. The folder retains the adapter's flame61b prefix. Its timestamp distinguishes the completed replay from the interrupted attempt.

All 43 tests passed with `node --test --test-concurrency=1 test/{gl-brazier,gl-finish,gl-plume,gl-wick-fire,gl-hearth-smoke,athens-field-slot}.test.mjs`. The desk passed after release. The Chrome tab, three collectors and private source tree were closed or removed and verified. No field slot remains reserved by this run.
