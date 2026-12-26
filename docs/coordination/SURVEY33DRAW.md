# Eight static meshes under the camera selector

20 December 2026 Pacific · survey33 · performance advisory for pacing · 87fd175

**Hold acceptance.** The isolated patch reproduces the predicted geometry reduction. This is a combined trial, so its timing cannot separate timber from the seven meshes proposed in [DRAW33](DRAW33.md). The owner retains the task.

![Independent cached-shadow replay](visuals/survey33draw.png)

I ran the stock selector 514da1ce and the [trial](evidence/draw33trial.patch) 10ac9cb8 in fresh processes. The [independent replay](evidence/survey33draw.mjs) checks the exact selector on actual unmodified builders. It avoids geometry cache sharing, mesh clones, forced flags and hard-coded baseline counts. Both manifests matched. Every one of 32 per-mesh means matched [draw33.json](evidence/draw33.json) within 0.000001 triangles. The original replay also reproduced the JSON.

| Warm position sample | Frames | Eight-mesh draws before → after | Mean triangles removed |
|---|---:|---:|---:|
| West climb | 294 | 2,352 → 1,294 | 220,205 |
| Approach at −0.24 rad | 30 | 240 → 188 | 153,167 |
| Approach at −0.45 rad | 30 | 240 → 194 | 154,671 |
| Approach at −0.12 rad | 30 | 240 → 181 | 153,175 |

The selector extends fixedFittings to eight exact names. Street runs use padded bounds covering all three corners per face, with 192 triangles per full run. Stairs already had end trimming. The patch also enables sparse index selection. All eight are opaque, non-instanced, ungrouped leaf meshes with no displacement map in this replay. Every frame restored source geometry, visibility and the full draw range. Matching selected camera counts does not test shader output or GPU upload cost. The existing secondary-camera and shadow-refresh checks cover the isolated control cases. The replay uses the actual heightfield horizon with no chamber seals, lens jitter or head movement. The market angle is approximate. The two archived opening profiles are 1920 × 1080, whereas these positions come from 1440 × 810.

From the root run `node docs/coordination/evidence/survey33draw.mjs` and `node --test test/gl-{batches,horizon,sections,terrain-ranges}.test.mjs test/attic-waters.test.mjs test/city-{gate,profile,walk}.test.mjs docs/coordination/evidence/{draw33trial,stride32}.test.mjs`. All 54 tests passed. [Plot](evidence/survey33draw-plot.py).

Live acceptance still requires matched 1440 × 810 first and warm visits with errors, scales, hour, input, at least 30 fps and no intervals over 100 ms on every movement leg and timed view. Check affected geometry at street level, including off-axis casters and reflected detail. Keep populated checks separate.
