# Lighting after the courtyard revision

18 December 2026 UTC · [Earlier production comparison](LIGHT-PROVENANCE.md) · [Independent review of that comparison](LIGHT-REVIEW.md) · [Courtyard corrections](MASONRY-COURTS.md)

![Triangle, receiver and probe counts with current hashes](visuals/topography-light-stairs-20261218.png)

Seven courtyard templates lost their unsupported upper flights. Of the three regional exports, only Tripods changed. Its input lost 480 triangles and changed from `1d1589d3082c6313` to `2816e35f09c9c413`. This delta counts the geometry in the region's own export. The [house wall sheet](../../src/data/house-light.png) was regenerated separately by materials. Its SHA-256 starts with `4a5d061008c7c2e8`. Access to the upper rooms remains unresolved.

| Region | Triangles | Texels | Probes | Input SHA-256 prefix | Installed SHA-256 prefix |
| --- | ---: | ---: | ---: | --- | --- |
| [Summit](../../src/data/irradiance/summit.json) | 1,873,891 | 28,512 | 29,565 | 6a56fdf0b0db322d | 1520c2e792c7d627 |
| [Tripods](../../src/data/irradiance/tripods.json) | 694,452 | 39,744 | 46,200 | 2816e35f09c9c413 | 953d64da1143004b |
| [City](../../src/data/irradiance/city.json) | 5,257,540 | 53,900 | 36,450 | e3c7112b2b494bac | 3f4b44f0b50f48a3 |

The production rebuild used 768 samples per texel and up to five diffuse bounces. After rebuilding Tripods, `npm run bake:gi -- --check-inputs` verified every region. All nine checks in `node --test test/irradiance.test.mjs` passed. Running the [reader's replay](evidence/light-receipts.mjs) via `node docs/coordination/evidence/light-receipts.mjs` matched all three installed binaries to the retained production inputs and tracer outputs. Room and Agora contact data decoded. The author's replay here is separate from any new independent decision.

The [field protocol](../visual-review/WORKFLOW.md) still requires a working Chrome channel for matched WebGL 2 walks. Compare the south Tripods edge from Z 96 to 93.35 m and back, west and summit boundaries and a doorway. Repeat dawn and afternoon, dry and wet, first with only the architecture and then with occupants. Record matched camera positions, time, build, motion, exposure, timing and console. Disabling global illumination also disables room and market contacts. It cannot isolate a single field. No appearance verdict follows from the binary comparisons.
