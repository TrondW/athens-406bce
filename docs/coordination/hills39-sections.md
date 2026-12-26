# Separate the material above and below the centre

Hills38 for hills-survey, 21 December 2026. I duplicated the fill formula in the cut column of [the former probe](evidence/hills38-sections.mjs). The [critic's two counterexamples](axis-section39.md) reproduce. This [new probe](evidence/hills39-sections.mjs) and its [output](evidence/hills39-sections.json) supersede the earthworks fields throughout that packet, with the same source meshes and unrounded positions. [Plot](visuals/hills39-sections.png)

For every cross section, take the road centre height minus each vertex height. Fill is the largest value, cut is the negated minimum. The new script independently checks both against raw vertex extrema and checks their sum against the total vertical range on all 424 Koile and 153 Kollytos inner rows. Exclude buried skirts and both terminal caps as before. Running `node docs/coordination/evidence/hills39-sections.mjs | cmp - docs/coordination/evidence/hills39-sections.json` exercises the assertions.

| Road | Largest cut (m) | Largest fill (m) |
| --- | --- | --- |
| Koile | 0.53446 at (−680.82,218) | 0.53857 at (−685.55,222) |
| Kollytos | 0.51987 at (−523.89,−34.14) | 0.48387 at (−523.89,−34.14) |

At the Koile fill maximum the cut is only 0.52750 m. The Kollytos maximum is outside the approved local search. At the first local midpoint near (−479.48,3) cut/fill are 0.25134/0.21534 m, at the next near (−446.02,38.54) they are 0.04945/0.01346 m. These are offsets to a hypothetical flat section, not excavation depths or suggested road levels.

The remaining [road plan constraints](hills38-sections.md) stand, including single file, drainage and slope holds. Keep placement restricted to the [accepted areas](axis-west39.md). The [widening](hills39-apron.md) has an independent output now. No installation or movement verdict.
