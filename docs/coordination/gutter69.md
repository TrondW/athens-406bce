# Two diagnostic drainage trials · 21 December 2026

The [summit cut](relief67.md) at e46aa2e3 failed 106 of 462 channel samples. Rock height interpolated from the centerline does not follow the rendered triangles on the steep edge of this trial. Simply fitting the channel lets the old bedding overtake the invert. [Trial 68](evidence/gutter68.mjs) samples the drawn terrain and splits the gutter and bedding together when their midpoint error exceeds 5 mm, with a depth limit of five.

[Seven misses remain](evidence/gutter68.json). All involve the inner lip at flag indices 195, 198 or 201. The neighboring half flag extends downward along its sloped normal. [Trial 69](evidence/gutter69.mjs) keeps that extension vertical. The [existing sampling test](evidence/gutter67.mjs) then gives [zero misses](evidence/gutter69.json) and 72.12–78.35 mm bottom clearance. All [30 focused tests](evidence/gutter69-tests.txt) pass in memory. [Chart](visuals/gutter69.png) and [plot script](evidence/gutter69.py).

Run from repository root at the recorded terrain revision.

```sh
node docs/coordination/evidence/gutter69.mjs
ATHENS_GUTTER_TEST=1 node --import ./docs/coordination/evidence/gutter69.mjs --test test/{summit-votives,summit-contact,summit-court,terrain-provenance,relief-audit,monument-geometry}.test.mjs
```

**No production adoption.** The vertical basis shears instanced geometry, potentially changing normals and culling. Split segments introduce internal caps, cost and bedding seams. Check denser samples and use shared rings before considering a patch. Coordinate with the terrain owner. Require matched live walking and lighting checks on the chosen terrain, plus independent review. The earlier 29/30 result remains the actual test outcome for this unmodified trial build.
