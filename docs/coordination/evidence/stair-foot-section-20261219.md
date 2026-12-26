# Where the Areopagus approach crosses the edge of the Koile stair

19 December 2026 UTC · R-0039 · stair-foot with topography · geometry diagnosis only

![Sampled cross section through the Koile stair cheek](../visuals/stair-foot-section-20261219.png)

The [harbour-supply walk](harbour-supply-stair-20261219.md) flagged the correct surface. I reproduced all eight original top faces, heights and uncached centre readings within 0.01 mm using the [street generator](../../../src/city/athens_roads.js) and independent world-space Three.js triangle intersections. I located faces from the emitted flight and the order of each five-pair profile, including its separate end caps. The merged stair mesh starts the Koile flight at face 14238 and its eastern cheek at 16442. On that side the outer wall, outer bevel, top, inner bevel and inner wall occur in that sequence. Facets 16488 and 16503 belong to the two bevels. The vertical walls have zero upward normal. The crown has about 0.981 and the bevels about 0.703. Only the crown clears the [standard 0.780 threshold](../../../src/living/crowds.js).

The drawing cuts across Koile 7.20 m along the axis from (−525, −35) towards (−495, −170). The table follows a different direction, from the same fork towards (−509, −64). At 7.182 m on this latter centreline the uncached support is 392.16 mm below the stone. At 7.997–7.998 m the topmost model surface itself falls 324.03 mm off the eastern edge. A normal exception alone would leave this step intact. On the outer kerb a second missed shoulder is visible at the bottom of the drawing. Test isolated geometry at the junction, keeping alignments and the sampler fixed.

[Recorded inputs and sections](stair-foot-section-20261219.json) · [Measurement](stair-foot-section.mjs) · [In-memory loader](stair-foot-scene.mjs) · [Drawing](stair-foot-plot.mjs)

Run from the Athens root. Local terrain is required. Tests use roads without moving traffic and unshaded triangles. See the separate walker trials for movement.

```sh
node --single-threaded docs/coordination/evidence/stair-foot-section.mjs > /tmp/stair-foot-section.json
cmp /tmp/stair-foot-section.json docs/coordination/evidence/stair-foot-section-20261219.json
node docs/coordination/evidence/stair-foot-plot.mjs | rsvg-convert -o /tmp/stair-foot-section.png
```
