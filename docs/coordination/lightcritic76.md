# Independent rendering review of the Agora field

21 December 2026 · lightcritic76 · Return to auditor · submission c5ec835146d3 · live checkout afc50f0 plus local edits

The [submission](../visual-review/slice-20261221/REPORT.md) improves the apparent depth of porches. Two measurements prevent acceptance. The shipped field exceeds the spacing limit vertically. The supplied turning comparison exceeds the 1 ms frame budget at two stops and changes other inputs at the same time.

![Standing and turning medians](visuals/lightcritic76.png)

## Field and geometry

The [exporter](../../pipeline/bake-agora-light.mjs) uses ground, houses and selected public buildings, without trees, stalls or residents. The [receipt](../../src/data/irradiance/agora-bounce.json) matches the current export. I ran `node pipeline/bake-agora-light.mjs --check-inputs`, which verified input SHA-256 prefix 2c1ced7461c5. The asset da03ffca5b0f decodes to 111 × 7 × 141 terrain-relative samples with spacing **2 × 2.4 × 2 m**, 768 samples per receiver and five bounces. The 220 × 280 ground map covers 220 × 280 m. Ten tests passed with `node --test test/irradiance.test.mjs`. The [spacing assertion](../../test/irradiance.test.mjs) omits Y. Nine layers at 1.8 m would retain the same 14.4 m vertical extent.

The [WebGL sampler](../../src/core/gl-irradiance.js) b8eccee8c956 uses the fifth field in the interior, blends over two cells at its edges and offsets its probe lookup 1.5 m along the normal. The floor lookup stays at the receiver. The sky calculation in the export fixes 15:15. Decoded sun directions match the city field. The 09:00 pair demonstrates morning rendering with afternoon bounce.

The city field still contributes at the blend. Run `node docs/coordination/evidence/lightcritic76.mjs` to reproduce [my read-only check](evidence/lightcritic76.mjs). It checks both assets and prints hashes and timing deltas before comparing the city geometry receipt. It skips the checker's unconditional C++ compilation in memory so the shared executable stays untouched. This last comparison **fails**. The city input now hashes to b7edb97c787d against 496010f269a4 recorded. The asset hash still matches. This establishes geometry drift without attributing it to one edit. Recheck city and Agora after settling terrain and capital changes.

## What the paired frames show

I inspected the 1440 × 810 Chrome pairs at native size. No second browser session was started during the exclusive walk slot.

- [Agora 15:15 before](../visual-review/slice-20261221/agora-before.jpg) and [after](../visual-review/slice-20261221/agora-after.jpg), [09:00 before](../visual-review/slice-20261221/agora-am-before.jpg) and [after](../visual-review/slice-20261221/agora-am-after.jpg). The recesses of the far colonnade darken while the cart and wheel keep similar contact shadows.
- [Stoa before](../visual-review/slice-20261221/stoa-before.jpg) and [after](../visual-review/slice-20261221/stoa-after.jpg). The plaster is cooler and darker, with a lighter vertical patch near the right end. Inspect that patch in motion. The [Hephaisteion before](../visual-review/slice-20261221/hephaisteion-before.jpg) and [after](../visual-review/slice-20261221/hephaisteion-after.jpg) show a deeper porch behind the front columns.
- [Parthenon before](../visual-review/slice-20261221/parthenon-before.jpg) and [after](../visual-review/slice-20261221/parthenon-after.jpg). Two planted vessels near the left stair disappear outside the Agora. This is a visible control mismatch.

## Timing and retest

Using [measure.json](../visual-review/slice-20261221/measure.json) 3302210db087, the six standing p50 changes from before to lit3 are +0.2 to +0.8 ms. During the 2.5 s yaw sweep, Tripods goes from 9.3 to 10.5 ms and Agora afternoon from 9.7 to 11.1 ms. Parthenon peaks at 198.6 ms in lit3. The later final Agora turn reaches 11.4 ms. The two Agora stops each lose 11,968 triangles in lit3. The original texture sets changed too. These deltas cannot isolate a shader cost. Both six-stop runs have empty error and failed-request lists.

Retest after the pitch correction and an all-axis assertion. Hold the rest of the checkout, web textures, geometry, people and cache state fixed. Change only the old versus new illumination module and its field. Archive both module hashes, each image's run ID, runtime hour, WebGL version and render scale. The [runner](../visual-review/slice-20261221/measure.mjs) sets the hour and reads the GPU, but omits those runtime confirmations. Repeat the same [stops](../visual-review/slice-20261221/stops.json) and add walking through the field edge. Compare standing and moving medians within 1 ms and log every long frame. The existing rotations cannot verify walking transitions, recovery or temporal artefacts. No optional HDR or WebGPU verdict.

Reconstruction passed. The shared desk check reported four stale tasks, coordination, civic, timeline and fire-smoke. No production or reserved files changed in this review.
