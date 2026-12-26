# Dusk graphics diagnosis · planting

20 December 2026 Pacific · dusk36 · for flora and the director · trial only

[Flora36](flora36-live.md) reported 45 GL 1282 checks at 19:00 across both populations. The [isolated trial](evidence/dusk36.patch) repairs a comparison texture binding failure at this hour. Confirmation of the actual failing draw and a clean GPU replay require the reserved live channel. No model, plant, artist shader, production file, claim or browser session changed here.

![Recorded comparison binding by model hour](visuals/dusk36.png)

## Evidence

1. At 19:00 the ephemeris gives −0.73017° solar altitude. The direct term in webgpu_sky.js reaches zero at −0.5°. The [WebGL engine](../../src/core/gl-engine.js) switches to the 0.23 moonlight only when the night fraction exceeds 0.5. The value at 19:00 is 0.1317.
2. During this interval [updateLight](../../src/core/gl-optics.js) writes null into tShadow, alongside shutting off contact shading and shafts. The [atmosphere shader](../../src/core/gl-optics-shaders.js) still has an active sampler2DShadow. The renderer validates a comparison texture even when a branch skips the read.
3. Three r185 WebGLUniforms.setValueT1 assigns the fallback DepthTexture a compare function but leaves its upload version at zero. WebGLTextures.setTexture2D skips allocation. WebGLState.bindTexture substitutes its four-channel RGBA texture for the missing handle. This is incompatible with a shadow sampler. The [probe](evidence/dusk36-probe.mjs) runs the actual Three uniform and texture code against an instrumented state object. The [original dispatch](evidence/dusk36-0.json) lacks a comparison handle at 19:00 and 19:15. The [trial dispatch](evidence/dusk36-1.json) keeps the scene's existing comparison map at all eight samples. Both gains remain zero when direct intensity is zero. The test assumes the regular scene draw has allocated the near shadow map. The legacy no-PCF branch still uses null.
4. A distinct cold start hazard affects [the outer cascade](../../src/core/gl-city-shadow.js). Zero strength can skip its first render, leaving acDistant unallocated. Explicitly requesting first-use allocation on this depth texture gives a valid handle without enabling shadows in darkness. This is a separate probe result. The original warm recordings alone do not show a cold failure.

## Reproduction

```sh
e=docs/coordination/evidence
for n in 0 1; do DUSK36=$n node $e/dusk36-probe.mjs; done
DUSK36=1 node --import ./$e/dusk36.mjs --test test/gl-{city-shadow,optics,water}.test.mjs $e/flora36.test.mjs
git apply --check $e/dusk36.patch
```

All 36 focused tests and dry patch check passed. The [runner](evidence/dusk36.mjs) uses the original Flora routes with a temporary import map. A loopback smoke test fetched both trial modules. For the director, run each capture separately with a new private output directory, close the task tab and stop the runner after each report. The trace drains the GL error queue around the first twelve render stages at 19:00. Omit it for uninstrumented performance and the full operator retest. Use the recorded base and trial SHA-256 pairs in inputs. The candidate browser copies change relative shader imports to root paths for the temporary location.

```sh
node $e/dusk36.mjs --serve --modes=1 --only=tripods,dusk-tripods --trace --base --out=out/dusk36-base
node $e/dusk36.mjs --serve --modes=1,2 --only=tripods,dusk-tripods --trace --out=out/dusk36-trial
node $e/dusk36.mjs --serve --modes=1 --only=dusk-tripods --cold --trace --out=out/dusk36-cold
```

The read-only desk hash replay newly stales no accepted rows. Circuit, pacing and optics reference affected files. Coordinate future shared edits with roads-survey, topography and roads-hills-reader. Hold for independent rendering review, native-scale walking and both botanical returns.
