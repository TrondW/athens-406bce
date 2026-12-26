# Eight camera clipping checks against an isolated renderer patch

20 December 2026 Pacific · draw33 · pacing investigation under topography · working tree over 87fd175 · athena.local

![Mean triangles submitted in eight selected meshes](visuals/draw33trial.png)

The [candidate patch](evidence/draw33trial.patch) adds exactly eight opaque mesh names to fixedFittings. The [test loader](evidence/draw33trial-overlay.mjs) accepts the original gl-sections.js at 514da1ce306f and verifies the candidate at 10ac9cb86b01. This is a fresh-process ES module substitution. No production code was edited.

The [regression suite](evidence/draw33trial.test.mjs) reproduced the [prior predictions](DRAW33.md) for every named surface, now using the actual selector without assigning metadata. The seven gravel, road and bridge meshes plus the timber entries reduced their combined mean from 242,288 to 22,083 submitted triangles over 294 positions on the west ascent. At the market, 30 positions went from 207,536 to 54,369. Those totals cover only the eight selected meshes with cached shadows. Stock uses full visible counts except for the already trimmed stairs, averaging 38,400 and 3,648 respectively in the stock replay. Results exclude GPU time, room occlusion, camera bobbing, index uploads and shadow refresh cost. The 56° camera follows the summit pitch curve and uses a fixed −0.24 rad market pitch. The replay uses [summit](evidence/stride32-summit-1440.json) and [market](evidence/stride32-market-1440.json) positions from the warm architecture walks.

Each label also faced a synthetic strip of 96 runs with a triangle crossing the frustum despite every corner falling outside. The candidate retained this run in the correct winding and sequence, together with both visible ends. It recovered from interrupted submission, preserved walkability metadata, handled a rebased origin and jitter, returned the original geometry for a reflected camera and a shadow refresh, and fell back after attribute invalidation. Exclusions cover displacement, transparency, grouping, morphs, skinning, multiple materials, and nearby labels. Dense visibility checks do not guarantee visual parity in motion.

## Reproduction

From the checkout root with Node 25.1.0, 10 trial checks and 44 existing checks passed. The stock replay also matched the prior JSON byte for byte.

```sh
shasum -a 256 -c docs/coordination/evidence/draw33.sha256
shasum -a 256 -c docs/coordination/evidence/draw33trial.sha256
git apply --check docs/coordination/evidence/draw33trial.patch
node docs/coordination/evidence/draw33.mjs | cmp docs/coordination/evidence/draw33.json -
node --test docs/coordination/evidence/draw33trial.test.mjs
node --import ./docs/coordination/evidence/draw33trial-overlay.mjs --test test/gl-{sections,horizon,batches,terrain-ranges}.test.mjs test/city-{gate,profile,walk}.test.mjs test/attic-waters.test.mjs docs/coordination/evidence/stride32.test.mjs
```

[Plot source](evidence/draw33trial-plot.py) reads the verified arm differences. Hold for the director’s isolated Chrome comparison and independent performance review of both districts. Require matched 1:1 images, cold and warm movement, shadows, reflection, clean errors, frame rate and peak checks and separate inhabited evidence. A lower triangle count cannot certify a speedup.
