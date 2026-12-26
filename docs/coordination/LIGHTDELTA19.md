# Tripods lighting after the four source changes

19 December 2026 Pacific · lightlock for topography · 30a1684 · offline dependency replay

**All 11 room inputs still match the archived geometry replay.** Installed Tripods still has 2816e35f against the required 1d15bd68. Retain the independent [return](evidence/light-reader-night-retest.md). This is a model dependency check for summer 406 BCE. It establishes no ancient room identity, use, date or lighting level.

## Inputs and outputs

The [sidecar](evidence/lightdelta19-current.json) plus the [original lock](evidence/provision-light-lock-20261219.json) reconstruct the current SHA-256 inventory. Apply each change only at its recorded original digest. Hash the resulting JSON object with keys sorted in JS default order, no whitespace. The 916-file set matched before and after export, digest 064c2c48. The original archive and installed assets are unchanged by this audit. Dependency manifests leave installed package internals outside the check.

| Current file | Previous | Live | Observed during room module resolution |
|---|---|---|---|
| src/city/oven-bench.js | 0362b482 | c9b1d019 | yes |
| src/city/street-supplies.js | a8038be7 | 883e8d1e | yes |
| src/living/crowds.js | e6306cfa | a56698ac | yes |
| src/materials/gl-finish-shader.js | 1f5805d7 | 8f1df7f0 | no |

Module resolution alone cannot establish a visible effect. The [live check](evidence/lightdelta19-check.mjs) uses [furnished rooms](../../pipeline/room-study.mjs) with local terrain and props, the [stock geometry filter](../../pipeline/bake-room-contacts.mjs) and [header format](../../pipeline/contact-map.mjs). It hashes header, triangles and sample positions before tracing. All counts and digests match the [archived replay](evidence/room-delta-base-20261219.json). Stored room maps still match [the layer study](evidence/room-delta-layers-20261219.json) at f2bbe9a5 and 2afb1735. Neither embeds an input receipt. Of 51,014 changed bytes, 23,049 concern pottery. Check the ledge, jambs and press scatter in motion.

![Floor and mosaic input fingerprints and changed visibility samples](visuals/lightdelta19-rooms.png)

The [regional and market guard](evidence/light-candidate-reader-guard.mjs) reproduced its [reference](evidence/light-candidate-reader-guard-20261219.json) exactly. Summit and city match both trees, Tripods only the isolated one at 768 samples and five bounces. Agora still differs by 699 active samples. Contact maps use 768 samples and zero bounces. No tracing, installation, capture or visual decision. Coordinate with rendering before the [matched D09 walks](LIGHT-CANDIDATE-READER-20261219.md) at dawn and 15:15, wet and dry, architecture and inhabited separately. Seek independent review.

## Reproduction

Node 25.1.0 at project root with local field archive and no field or census reservation. The replay emits stdout only. All 33 focused tests and three sidecar tests passed. Desk check verified 972 prior milestones with path-clearance and olive-model still stale.

```sh
d=docs/coordination/evidence
node "$d/lightdelta19-check.mjs" | cmp - "$d/lightdelta19-current.json"
node --test "$d/lightdelta19-proof.test.mjs"
node --test --test-concurrency=1 test/{room-study,gl-room-contact,gl-room-finish,room-light,irradiance,probe-gaps,house-light}.test.mjs
node tools/athens.mjs check
```
