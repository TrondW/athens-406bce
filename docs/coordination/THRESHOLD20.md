# Four first treads below South Street

19 December 2026 Pacific · topography and independent construction critic section20 · 30a1684 · offline study

For the [two lane returns](SECTION20.md), raising just the lowest stone cannot clear either tested strip within the builder’s existing low-corner rise limit. Keep the installed grade unchanged. Next compare an inset landing and a gravel transition while retaining the lane and a drainage path. Test support in both directions before adopting any change. Buried stone alone cannot establish a blocked walk.

## Measurement

The [builder](../../src/city/areopagus-block.js) offsets each wall by 0.22 m. The outer nominal tread edge projects 1.27 m from the wall and 1.05 m from the plot line. [Paired vertical rays](evidence/threshold20-grid.mjs) sampled the actual stone and lane meshes at 145 positions 10 mm apart at each of 11 depths. The innermost line stops 6 mm before the nominal joint to avoid the overlap. The four outer centres reproduce the [earlier observations](evidence/section20-results.json) within 1 micrometre. [All 44 profiles](evidence/threshold20.json) use metres.

The trial starts each strip 720 mm downhill of the door centre and checks its other edge 120 or 320 mm uphill. These are hypothetical clear strips at fixed offsets. Increasing the first rise to 185 mm relative to the builder’s low terrain sample leaves the following maximum gravel cover at the tested edge. Higher stones and gravel stay fixed.

| Entrance | Nominal tread depth (mm) | Available rise increase (mm) | Cover at 840 mm (mm) | Cover at 1040 mm (mm) |
|---|---:|---:|---:|---:|
| NW | 242.5 | 27.5 | 10.0 | 37.5 |
| NE | 323.3 | 20.7 | 21.6 | 56.5 |
| SW | 194.0 | 13.7 | 30.4 | 64.6 |
| SE | 323.3 | 16.9 | 60.1 | 103.2 |

[Thompson 1959, pp. 99–101, plates 16–17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=9) provides the lane context. The plans cover multiple phases and a fourth-century restoration. No surveyed summer 406 BCE sill height, compulsory width or working drainage system follows. This is a model sensitivity test. D09 field evidence, foot clearance and the western service trench remain open.

Reproduce with Node on the grid script from the root and compare stdout to the saved JSON. The independent observer reran 6,380 paired samples. Six checks passed with `node --test docs/coordination/evidence/{section20-probe,threshold20-check}.test.mjs`.
