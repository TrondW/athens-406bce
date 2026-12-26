# Variable road widths · 21 December 2026

Roads for roads-survey. [Section drawing](visuals/pinch40.png) · [all measurements](evidence/pinch40.json) · [replay](evidence/pinch40.mjs) · [research windows](cuts39.md). Construction constraints only. Retain the original meshes until the limited locations, surroundings and actual approaches are independently cleared.

## F038 · Limestone cutting

[Ficuciello §2.25](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=100) supports variable rock-cut widths, a northern drain and wheel channels. The [old study](ridge-dec20.md) never falls below 5.55 m. Test the 3.50 m pinch at every station of the short terrain window without assigning the pinch to a particular point. Leave the 8.50 m widening out until tied to a junction. Exclude the later gate and any assumed western portal.

Reserve 1.75 m each side of the tangent, marking wheel axes ±0.70 m on the bed only where grooves survive. A 1.90 m test cart centred on those axes leaves 0.80 m per side. Single file only. No assumed rut depth, repeated paving or steps. Beneath the northern flank test a 0.15 m shoulder and a 0.45 m strip for a cut. Both are design allowances. Depth and discharge point are unknown.

The eight transverse measurements run south to north. At X −540 to −580 the north lip stands 3–27 mm higher, so water need not cross into the northern cutting. Farther west it stands 27–314 mm lower. At the last station this is nearly 9% fall. Keep a discontinuous northern drain. The inner test line rises from 102.12 to 102.45 m at X −560, then declines to 88.64 m. Water can depart either side of the high point. Do not trench across the eastern reversal or force a western connection at the gully. The [separate hill checks](hills38.md) cover the continuing ravine. Ground samples are modern model elevations.

## F073 · Taper between shops

[Shear 1973 p. 138, fig. 3](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=19) and [Ficuciello §2.48](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=167) support commercial frontages beside an early exit. Test a 7 m mouth at the east–west street, narrowing to 5.10 m across 12.30 m before continuing north. Linear taper and length are conjecture. Use a compacted earth test surface, with no later paving, industrial floors or basilica closure. The old study's full span of 4.75–5.25 m only suits the narrower continuation.

The 7 m mouth sits south of the 6.76 m gap. At 126 stations, the nearest trial edges lie 0.36 and 0.41 m from the fixed west and east polygons. Retain these clear of posts, steps and wares. Nine modeled door centres project to the south. Even after allowing half a doorway, each misses the trial by at least 1.72 m. Over a 1.20 m apron the greatest measured terrain rise away from an opening is 16 mm. Keep the [two shop leads](../../src/city/agora-layout.js) independent of the through road. Check actual threshold stones and eaves at walking height before building.

The mouth centre is 0.12 m below the north end. The west edge lies 0.20–0.26 m below the east edge. Reserve the lower western corner for runoff toward the east–west street without claiming a gutter, receiver or fall to the Eridanos. Two separate 10 m diagnostic extensions north and northwest maintain 3.90 and 3.76 m to the western polygon, leaving 1.35 and 1.21 m after a 2.55 m half-width. Their ends remain 17.03 and 19.74 m from the river axis. Neither line locates a branch or fixes any water crossing. Stop at the taper.

## Reproduce

Run `node docs/coordination/evidence/pinch40.mjs | cmp - docs/coordination/evidence/pinch40.json`. Terrain via atticaGround, coordinates east, south, height in metres. The 16 tests in koile-load, hill-sites, agora-quarters, survey-corridors and attic-waters passed. The F027 supplementary height test drops 0.22 m eastward between endpoints. The house extremities and discharge point are still missing. Keep F027 open. No mesh alteration, field or occupied acceptance.
