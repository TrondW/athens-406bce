# August planting across Athens

21 December 2026 · Working tree b8b1299 · Summer 406 BCE · Planting remains open

![Seeded shoulder planting in six districts](visuals/botanical75.png)

The [independent inventory](botanical75-reader.md) found the improved olive sprays, summer meadow tufts and capers in all six inner districts before this edit. Riverside Vitex stays near its water habitat. The street worker still painted every grass patch green and grew violet, yellow and white spring cups. Five climbing grape curtains bypassed the leaf shader. Ivy already used that shader but its hanging geometry put almost all vertices below the wind's starting height.

## What changed

- [Verge grass and rosettes](../../src/world/street-herbs.js) and [small kerb tufts](../../src/world/ground-dressing-plan.js) now use the existing [garden pigments](../../src/world/garden-season.js) in linear light. The worker makes no hand-watering assumption. Only wall-seeded grass within the wall span, less than 1.6 m from its face and facing north within 60 degrees can take shelter colours. The other grasses use the straw-to-olive range. Rosettes have spent triangular seed heads and dry outer blades. The worker consumes the same seeded draws.
- [Material selection](../../src/materials/gl-finish.js) sends the grape atlas through leaf shading. Both grape and ivy [curtains](../../src/materials/gl-finish-shader.js) bend from the top, anchored at local y = 0.08 m. Standing foliage retains upward weighting. Atlas cells and transparency thresholds are unchanged.
- These are visual choices under the [urban flora](../URBAN_FLORA.md) and [seasonal garden](../GARDEN_DRYNESS.md) hypotheses. The [catalogue](BOTANICAL-LIBRARY.md) still flags the residential broadleaf proxy and flowering lavender. Neither is evidence for a specific fruit tree or August bloom.

## Verification

Run `node docs/coordination/evidence/botanical75-verges.mjs` for the [worker sample](evidence/botanical75-verges.mjs). Each window covers nine 20 m tiles containing and surrounding the named anchor. Counts include only candidates in the anchor district, with no houses and before terrain, collision or distance culling. The first exploratory samples away from road centres at (−565, −487) and (−500, 42) produced no road candidates. The chart samples the Panathenaic Way and Koile road instead. Unbuilt or reserved ground need not have road planting.

[Street tests](../../test/street-herbs.test.mjs) cover projected shade, clearance, contact, wind and disposal. All 102 affected tests passed across street, ground, garden, olive, meadow, river, ivy, tree and GL finish suites. The independent footing sweep kept all 48,648 root transforms identical. The edit leaves tree cylinders, water eligibility, monuments, baked lighting and excavated footprints unchanged.

| File | Before SHA-256 prefix | After |
| --- | --- | --- |
| street-herbs.js | b189e370147f | 520c04e3f49c |
| ground-dressing-plan.js | 892958d109b3 | ff0ec6298a85 |
| gl-finish.js including existing hearth work | a134cf30ccf9 | 4c144f7ac59a |
| gl-finish-shader.js | 9325564a03a8 | c4ccf7d88ed0 |
| street-herbs.test.mjs | 5091b0e97075 | c6a500ffe82f |

## On foot, 21 December 2026

The first [Melite walk](botanical75-field.md) showed that the dry leaves looked like folded paper at walking height. The second pass supersedes only the street-herbs.js row above with SHA-256 `6c8105d5185214cb1a2f0951205b3fcab873757ffbdf06d8fef914294c7ecde1`. Six triangles per blade instead of four allow the rolled margins to bend down toward the gravel. Narrower stems and darker bases leave soil visible through each rosette. The tips still look angular at close range.

| Street of the Tripods, 15:00, quiet | Same start, final revision |
| --- | --- |
| ![Green beside the plinth](visuals/botanical75-tripods-before.jpg) | ![Dry panicles beside the plinth](visuals/botanical75-tripods-leaves.jpg) |

The three-by-three tile test in [ground-dressing-edges.test.mjs](../../test/ground-dressing-edges.test.mjs) counts the entire residential shoulder including gravel. The final Melite sample had 13,917 triangles, the eastern sample 7,635 and the northern sample 7,530. Each remains within the 20,000 triangle test budget. This measures geometry only. The full city walks still have frame-time spikes.

Run `node docs/coordination/evidence/botanical75-check.mjs` for the [independent district and leaf check](evidence/botanical75-check.mjs), and `node docs/coordination/evidence/botanical75-verges.mjs` for the street samples. Both scripts operate on the local checkout. No production deployment or historical identification follows from these checks.
