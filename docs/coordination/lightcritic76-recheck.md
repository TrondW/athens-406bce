# Second rendering review for auditor

21 December 2026 · lightcritic76 · slice-light 6a6a03f0364d · second return under D10

**Spacing and timing resolved.** The surrounding city input check still fails. The revised 09:00 pair still needs to be archived. The owner decides the disposition after this return under D10.

![Timing deltas for the second submission](visuals/lightcritic76-recheck.png)

## What passed

The new [receipt](../../src/data/irradiance/agora-bounce.json) matches input b9d30de889cf and asset e2ac047a482c. Decoding the actual grid gives 111 × 9 × 141 probes spaced 2 × 1.8 × 2 m, with 768 samples and five bounces. The [test](../../test/irradiance.test.mjs) now checks all axes. Reproduced with `node pipeline/bake-agora-light.mjs --check-inputs` and 50 passing tests from gl-sky, gl-water, gl-optics, irradiance, render and garden-sun.

The [isolated runner](../visual-review/slice-20261221/measure-isolated.mjs) substitutes only gl-irradiance. In [the recorded runs](../visual-review/slice-20261221/isolated.json), A1 and A2 use 1f6390c4e691 and B1 and B2 use b8eccee8c956. Both B runs fetched the 5 MB field. All seven stops per run show WebGL 2.0, native scale 1 and requested hours. Recorded error and failed-request arrays were empty. I independently subtracted the mean of the A medians from the mean of the B medians for each action. Results span −0.35 to +0.65 ms. All four edge walks crossed X −276, from −264 to −303.8 m. The mean of walking medians changed from 10.70 to 11.25 ms with no frame above 33 ms. A 61.9 ms turn remains in the first B run. The Tripods triangle count differs by 15,038 between versions. Treat this as a noisy estimate.

## Low sun

All four pairs inspected at 1440 × 810. The [evening sky before](../visual-review/slice-20261221/evening-parthenon-before.jpg) and [after](../visual-review/slice-20261221/evening-parthenon-after.jpg) show less violet above the warmer columns. At the same sky rectangle x 24–179, y 92–191, measured mean JPEG RGB changed from (83.8, 83.7, 116.8) to (71.4, 77.3, 110.3). The [morning C2](../visual-review/slice-20261221/morning-c2-after.jpg) red channel fell from 113.1 to 103.2 there. The [C6](../visual-review/slice-20261221/morning-c6-after.jpg) sun still washes out a narrow gap in the trees. [S4](../visual-review/slice-20261221/morning-s4-after.jpg) has more blue sky above the hill. No clear visual regression in these stills. The new glow falls off with altitude in gl-sky 563aae1e2c26 and the shared sun ramp reaches full weight at 9 degrees in webgpu_sky d239bc9d0692. The [report](../visual-review/slice-20261221/REPORT.md) discloses no old-sky timing control. The ABBA timing evaluates indirect light only. No claim about WebGPU performance or HDR.

## Required evidence

1. The [read-only city recheck](evidence/lightcritic76.mjs) still fails. Run `node docs/coordination/evidence/lightcritic76.mjs`. Current input b7edb97c787d differs from archived 496010f269a4. The city field contributes in the four-metre blend. After the terrain handoff, regenerate the affected field and verify both receipts. No need to disturb another owner's ongoing work.
2. The [revised montage](../visual-review/slice-20261221/isolated-light-old-new.jpg) contains only the stoa, afternoon Agora and Hephaisteion at 720 × 405 per panel. The earlier 09:00 images date to 13:31 local, before the new binary at 14:01. The [low-sun shots](../visual-review/slice-20261221/light-stops.json) also predate that bake. Archive or point to the original 1440 × 810 A/B images of the Agora at both recorded hours, including the 09:00 stop. Check the lighter stoa patch in motion. No additional Chrome session was opened for this evidence review.

The desk check remains nonzero for stale coordination, civic, timeline and fire-smoke entries. No reserved files changed. The [first review](lightcritic76.md) covers the prior version.
