# What was baked for summer 406 BCE

18 December 2026 · [Lighting exporter](../../pipeline/bake-irradiance.mjs) · [Radiance model](../../pipeline/radiance/README.md) · [Verification](../../test/irradiance.test.mjs)

![Three regional light fields and the input digest of each](visuals/topography-light-20261218.png)

## Reproduce the comparison

Run `npm run bake:gi -- --check-inputs` on the installed terrain and geometry. This regenerates the geometry, lighting parameters, texel positions and normals and the terrain-relative probe data before hashing the byte stream sent to the tracer. Each region also records the SHA-256 of the tracer, exporter, gap correction, encoding implementation and encoded result. Changing a triangle or a receiving point can invalidate the evidence without changing the counts. A matching hash verifies the export for this model revision. It cannot verify an archaeological premise.

Use `npm run bake:gi -- --region=tripods` or substitute the affected region name. Coordinate the shared baker and asset files first. A draft has a different sample count and cannot replace these receipts. Recheck the complete set after the last region. The executor used 768 samples and up to five diffuse bounces per receiver. The three metadata files include the full input and output hashes.

| Region | Triangles | Texels | Probes | SHA-256 input prefix |
| --- | ---: | ---: | ---: | --- |
| [Summit](../../src/data/irradiance/summit.json) | 1,873,891 | 28,512 | 29,565 | 6a56fdf0b0db322d |
| [Tripods](../../src/data/irradiance/tripods.json) | 694,932 | 39,744 | 46,200 | 1d1589d3082c6313 |
| [City](../../src/data/irradiance/city.json) | 5,257,540 | 53,900 | 36,450 | e3c7112b2b494bac |

## Changes and limits

The city export includes site-specific courts and openings, the revised Dionysus sanctuary and wall openings. A previous wall pass changed the city mesh by twelve triangles. The input check detected the difference. The subsequent changes to threshold geometry, roads and placements changed Tripods and city inputs again. The summit input matched. Tripods and city were regenerated and all three passed the final verification. The coarse city pass filled 2,559 isolated unlit probes from their neighbours. Those values are interpolation. Fine contacts are separate, including the domestic sheet revised with the single-sill repair. The market contact patch covers X −404 to −316 and Z −516 to −420. The moved stall near (−286.8, −315.45) falls outside it.

Seven synthetic tracer checks and nine runtime irradiance checks passed on this round. The city field spans X −1,050 to 910 and Z −1,020 to 740. It cannot light the whole harbour corridor at street detail. The ground receivers sample the model height field, with local summit floors. They do not include every final road camber, threshold or surface adjustment. Indirect sunlight uses the 15.25 solar-hour direction. A dawn sun in the renderer does not retrace that indirect component.

For the remaining field review, compare the same trajectory and exposure across the western and southern Tripods boundaries and the summit approach at dawn, afternoon and dusk. Cross a doorway both ways. Check wet contacts, stair shadows and pop at the transition in motion, then repeat with occupants. Record the URL, camera settings, timings and matched views. These are pending checks. The shared host timed out during Chrome work, so no appearance or rendering approval is claimed.
