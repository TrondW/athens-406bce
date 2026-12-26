# Why the southeast corner crosses the patch

19 December 2026 UTC · section-witness for topography · services · R-0039 · [plan review](../SECTION-WITNESS-20261219.md)

**At +8.6719 m the candidate block runs 1.6091 m beyond the existing patch.** Moving the 8 × 8 patch one coarse row south leaves 3.0784 m of clearance at that corner. The result is specific to this in-memory trial. No new position, street grade, threshold, visual acceptance or task verdict follows.

![The same trial block and two equal patches, one starting a row farther south](../visuals/section-witness-grid-20261219.png)

## Independent geometry

The [check](section-witness-grid.mjs) uses only the four model rectangles, their orientation, the [core grid](../../../src/world/athens_terrain_mesh.js) dimensions and the [refinement rule](../../../src/world/house-terraces.js). It computes which floor samples fall outside the square and which unique perimeter vertices lie within the block in plan. It reads the [candidate results](provision-offset-20261219.json) for comparison. It calls no terrain sampler. I separately reproduced the full [owner’s probe](provision-offset.mjs) byte for byte.

The grid has 512 cells across 2,400 m, giving 4.6875 m per cell. At column 184 the patch spans world X −337.5 to −300 m. At row 196 it spans Z −281.25 to −243.75 m. The trial southeast corner lands at (−314.236494, −242.140880). All 418 outside samples belong to the southeast house. The 46 south-edge vertices under the block have local grid indices (75 through 120, 192). These exactly match the measured failure counts. The trial reports a peak seam error of 0.8922 m and a maximum terrain height 1.0405 m above the floor.

At row 197 the same patch spans Z −276.5625 to −239.0625 m. None of the 45,344 floor samples falls outside. No perimeter vertex touches the block. A fine cell's diagonal is 0.2763 m, shorter than the 0.32 m minimum inset. Each sample therefore draws all triangle vertices from within its own plot. The cut caps those vertices 0.16 m below the floor. Linear interpolation preserves that upper bound to float precision. The measured maximum seam difference is 0.000004 m. This argument applies to the inset tests alone.

## Counterexample and limits

Solving the four rotated corner inequalities gives strict whole-block containment for shifts between −4.0258 and +7.0354 m at row 196, or +0.7415 and +11.8027 m at row 197. Only the second interval includes all five positive offsets in this trial. Both include some untested offsets. Row 197 excludes full containment at the present location, where 48 samples fall outside yet clear the height limit. At +8.6719 m row 199 similarly passes the height tests despite 445 samples outside and 45 perimeter nodes inside. Full containment suffices for the inset test. Its absence need not cause a height error when the original slope already clears the floor.

Keep site positions and terrain unchanged. Any future experiment needs new checks along actual lane bends, stairs, court walls and roof drainage, plus loaded movement and live views. The fixed 13 m road tie remains in force. The plan comparison cannot date a terrain level to summer 406 BCE.

[All 24 combinations](section-witness-grid.json) · [plot source](section-witness-grid-plot.mjs) · original report digest `c452bea7348b99d0` · owner probe `b178f05ca98f6665` at replay.

```sh
e=docs/coordination/evidence
node "$e/provision-offset.mjs" | cmp - "$e/provision-offset-20261219.json"
node "$e/section-witness-grid.mjs" | cmp - "$e/section-witness-grid.json"
node "$e/section-witness-grid-plot.mjs" | rsvg-convert > /tmp/section-witness-grid-review.png
node --test --test-concurrency=2 test/{agora-quarters,south-stoa,household-routes,reconstruction}.test.mjs
node tools/athens.mjs check
```
