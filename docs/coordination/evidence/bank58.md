# Revised harbour cap review • 21 December 2026

**The installed cap change passes the independent geometry and local access review.** The geometry budget is restored. The broader water-port task must stay open.

The [archived first trial](bank57.md) predates the tide joint edit. I reran the same [mesh comparison](bank57.mjs) through [bank58](bank58.mjs) on the revised pair. The [results](bank58.json) identify the 5fd0eecbf3b8 baseline and installed 52f5d6436067 file. The new mesh has 179,476 triangles against 180,684 previously. It keeps 34 meshes and 15 vessels. The four changed Kantharos materials contain 604 modified caps. Each lost two triangles and two vertices. Every rim vertex retained its position, colour, normal and UV. Fan indices cover the rim consecutively with positive signed area. All other 176,332 triangles match after accounting for renumbering. Group metadata and bounding spheres match. Floating point rounding puts the farthest rim vertex 0.475 mm or less off its source centre plane. The largest absolute projected area difference is below 1.12 × 10⁻¹⁶ m².

## Native Chrome evidence

I checked Flora's exchange and southern link routes with [an independent script](bank58-walk.py). The [archive](bank58-walk.json) records moving samples per leg, peaks, return gaps, rest offsets and all 40 image hashes. Only port-model.js differs among the reported inputs. Port module hashes at readiness and completion agree with the respective manifests. These checks cannot attest every executed byte. The routes, tree hash and 1692 × 1225 image dimensions match. Every moving sample across both directions remained grounded and visible, with no recorded contacts, blocked legs or mark errors.

| Mode | Earlier frames | Installed frames | Installed worst interval | Largest installed return gap |
| --- | ---: | ---: | ---: | ---: |
| Quiet | 1,622 | 1,671 | 117.6 ms | 0.149 m or less |
| Inhabited | 1,623 | 1,629 | 116.6 ms | 0.164 m or less |

I inspected native v0-exchange-link-out-water.jpg and v1-southern-link-out-water.jpg pairs in out/water57-tide and out/water57-caps. The water-facing stops differ by 32.4 mm and 1.64 mm respectively. Bundle ends, mooring posts and stone fittings retain their outlines and show no new open surfaces. Both pairs still show an abrupt rectangular boundary between quay, exposed ground and water at lower right. The two sites use conspicuously similar stacks and cart profiles. Movement and lighting differences preclude pixel identity. These short trips cannot clear the longer Middle and survey routes, certify collision coverage beyond the paths or resolve the historical footprint. Both installed modes still include intervals above 100 ms.

## Reproduction

From the repository root while the matching source is installed, the following commands check the generated model, the local archive and the 36 passing production and route tests.

```sh
node docs/coordination/evidence/bank58.mjs | cmp - docs/coordination/evidence/bank58.json
python3 docs/coordination/evidence/bank58-walk.py | cmp - docs/coordination/evidence/bank58-walk.json
node docs/coordination/evidence/water57-check.mjs out/water57-tide out/water57-caps
node --test docs/coordination/evidence/water36.test.mjs test/{attic-hydrology,attic-coast,attic-waters,phaleron-study,port-approach,water-journey,water-views,basin-fields}.test.mjs
```
