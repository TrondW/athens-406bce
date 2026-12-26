# Independent Kantharos geometry challenge · 21 Dec 2026

The current fdf52d3 harbour exceeded its unchanged 180,000-triangle ceiling. The candidate from [port57-source](port57-source.mjs) puts it 524 triangles below that threshold. The underlying shoreline, plan and vessel records are outside the change. No source change or Chrome capture was made by this reviewer.

Run `node docs/coordination/evidence/bank57.mjs` from the repository root and compare with [the recorded result](bank57.json). The [independent check](bank57.mjs) executes the original and candidate text through separate in-memory ES modules against loaded terrain. It compares final indexed geometry with material names and computed bounds in each harbour group, independently of the author's cap counter.

* Source 1de62a687c75 produces 180,684 triangles in 34 meshes with 15 vessels. The original test/attic-coast.test.mjs fails its compound budget assertion at line 134. Source 0e97f33b1739 produces 179,476 triangles in the same meshes with identical vessel metadata. All five coast tests pass against this isolated candidate. The wider original 36-test selection had just this one failure.
* Only four Kantharos meshes change. There are 45 poros, 52 timber, 203 fittings and 304 linen caps. The 34 squares, 172 hexagons and 398 octagons each lose two triangles and two stored vertices. Every retained ring position, colour, normal and UV matches exactly. Every other indexed triangle retains its vertex data after renumbering. A full walk of the candidate fan checks every successive rim edge and requires positive signed area.
* The largest difference in projected area per cap is 1.12 × 10⁻¹⁶ m² or less. Quantized world coordinates put some rim vertices up to 0.466 mm off the original centre plane. This result cannot guarantee pixel equivalence under lighting, depth and shadow tests. Require matched renders before a visual conclusion. The calculation says nothing about frame pacing, historical authenticity or navigation.
* The field evidence in water40 spans two earlier source states. Neither records this candidate. Prior Middle route stops, study mode, tide seams and contact checks remain separate.

The candidate restores the geometry budget under the existing test. Retest after installation and keep the wider water-port task open.

A new unreviewed seawall edit at 5fd0eecbf3b8 superseded this baseline before installation. It changes the random sequence. Treat the above result as an archived trial only and regenerate both sides for the new source.
