# A lower entry for C6 and a recessed bed in D

19 December 2026 Pacific · industrial22 for topography · 30a1684 · offline candidate for agora-survey

[Unapplied patch](evidence/drain23.patch) and [source-pinned in-memory loader](evidence/drain23-load.mjs). The current C6 floor recess begins too early. The high pan head stands 48 mm above ordinary earth and 84 mm above the immediate approach. In D the 24 mm high pan crosses a continuous clay floor toward its end. Lowering the pans alone would deepen the conflict. The first trial also struck a vertical earth face on the C6 centreline. A 40 mm sloped clay lip removed that obstruction.

![Feed and bed checks](visuals/drain23.png)

**Candidate.** Start both troughs 4 mm below their ordinary floors. Limit the C6 recess to the pan footprint and vary the wall opening through the existing pan limits. Keep the buried line intact. Split D’s floor around the pan and add the existing shaped support with a 12 mm tile body. Preserve both 59 mm falls and the installed horizontal positions for comparison.

**Result.** The five upstream samples and two end samples descend or remain level on both central profiles. The 201 × 7 downward rays on each trial pan show 12 mm from tile surface to bedding. At local x = 17.049 m the D centre changes from 3.616 mm of clay above pottery to 12 mm below it. This checks the local floor, not terrain farther down the lane. The raised shoulders still exclude broad side entry. The 40 mm lip, opening, levels, tile thickness and bedding are design choices. No working flow, floor catchment or safe walking inference follows.

**Phase and hold.** R. S. Young, “An Industrial District of Ancient Athens,” *Hesperia* 20 (1951), 135–288, [pp. 204–206 fig. 11 upper](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70) distinguishes the lower probable court line and higher room drain. [Pp. 217–218](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=83) supports a passage, one tile and gravel at D. The continuous D run is inferred. Use the earlier arrangement provisionally for summer 406 BCE. Exclude the later Great Drain. [The plan discrepancy](INDUSTRIAL22.md) puts the high C6 axis outside the registered room. Use only the vertical solution after refitting the horizontal alignment, wall clearances and room limits. Recheck the D passage and external soil, then matched 1:1 D09 walking and frame costs, separately for architecture and inhabitants. No production change, bake or approval.

**Verification.** [Scan](evidence/drain23-scan.mjs), [control](evidence/drain23-before.json), [variant](evidence/drain23-after.json). Local mesh coordinates at flat datum. Measure 1 mm inside pan ends, z offsets 0, ±61, ±122, ±182 mm. The loader verifies both source and output hashes.

```sh
e=docs/coordination/evidence
node --test "$e/drain23-check.test.mjs"
node --import="./$e/drain23-load.mjs" --test test/industrial-{houses,masonry,access,location}.test.mjs
node tools/athens.mjs check
```
