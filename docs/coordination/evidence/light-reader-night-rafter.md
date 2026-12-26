# Independent test of the Nikias bracket assertions

19 December 2026 UTC · light-reader-night · rendering follow-up on R-0039 · summer 406 BCE model · Node 25.1.0

The [revised test](../../../test/rafter-stock.test.mjs) at 5d7f5832d81b passed all six cases. The [porch generator](../../../src/streaming/grapevine.js) d50a8f78d1cc emits two rails then four arm and cleat pairs. The revised indexing matches this layout. I checked triangles against each axis-aligned support, separately from the test’s corner inclusion rule. All twelve joints intersect. This models contact only. The household and joinery are conjectural.

![Three isolated gap checks](../visuals/light-reader-night-rafter-20261219.png)

The [control script](light-reader-night-rafter.mjs) moves one piece in each child process. Lowering the second brace by 60 mm opens a 21.12 mm vertical gap at the arm. Raising the third cleat by 300 mm separates it from the diagonal by 46.87 mm along the face normal, even though the bounding boxes still overlap. Raising the fourth arm by 130 mm puts it 18 mm above the cleat. The test rejected each change at the intended assertion. Corner inclusion is specific to these rectangular parts and could miss a valid edge-only contact in a different design.

Run from the checkout root. The rerun covers this file only. No runtime write, bake, capture or scene approval. The [prior rendering return](light-reader-night-verdict.md) remains open. Installed Tripods still hashes to 953d64da1143.

```sh
node --test test/rafter-stock.test.mjs
node docs/coordination/evidence/light-reader-night-rafter.mjs
node tools/athens.mjs check
```
