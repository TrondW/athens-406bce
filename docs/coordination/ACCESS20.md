# Houses C, D and the C6 outlet

19 December 2026 Pacific · access20 · independent neighbourhood review · 30a1684 · returns to agora-survey

**Three installed geometry defects require changes.** The closed public entries and D passage retain their successful offline tests. This result concerns the fit of the house geometry to the final core terrain, independent of the outstanding plan reviews.

![Five point readings of terrain above threshold, floor and pan surfaces](visuals/access20-terrain.png)

## Reproduce the defects

[Survey script](evidence/access20-survey.mjs) and [readings with hashes](evidence/access20-raw.json). Coordinates use [the house builder](../../src/city/industrial-houses.js) b0fcaebb, origin at C northwest, rotated −0.49 radians around Y. Raycast the named surface from above. At its transformed XZ, cast down onto [the indexed terrain](../../src/world/athens_terrain_mesh.js) after [terraceCut](../../src/world/house-terraces.js) and the core refinement. All five soil rays agreed with terrainSurface and [industrialSurface](../../src/world/attica-ground.js) within 0.000001 m. This checks the actual triangles after their corrections. The separate D passage adjustment in [crowds](../../src/living/crowds.js) changes support sampling only.

| Build | Local X, Z (m) | Feature Y | Soil Y | Required retest |
|---|---|---:|---:|---|
| C | 15.090, 1.860 | 74.628 | 74.813 | The C5/C4 internal ashlar sill centre is under 185 mm of soil. It is the only covered centre among 17 sills. Reconcile the floor, tread and both sides of that opening. Repeat all 17 and retain the C12/C1 stops. |
| C6 drain | 16.639, 5.470 | 74.539 | 75.475 | The high surface channel crosses into soil near X 13.328 and stays covered at the east end. Reconcile the room, wall and sloping lane section. Repeat both lines at 1,001 points each and show the high channel clear to its modeled termination. |
| D | 18.500, −4.000 | 74.430 | 75.055 | Soil rises 625 mm above the D5 earthen floor. At X 16 on that section the soil lies 38 mm below. Recheck the full D5 floor, southeast return and D1 stair after local grading. |

The D pan end at (17.139, −1.820) also lies 618 mm beneath the surface. The intentionally buried C6 lower pan at (16.319, 7.180) lies 1.320 m below terrain. Cover by itself does not disprove a deliberately buried run. The upper line is the C6 failure. See [prior masonry tests](INDUSTRIAL-PANS.md). Both C and D keep their common boundary. The [B axis](../../src/city/agora-layout.js) still differs from C’s southern axis by 1.052–1.939 m along local Z. Retain that separate registration issue.

## Phase and scope

The [excavation register](../../data/archaeology/agora.json) and [industrial house study](../INDUSTRIAL_HOUSES.md) cite R. S. Young, Hesperia 20 (1951), [pp. 202–210, fig. 11 upper](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70), pp. 205–207 for the pans and [pp. 217–219, n. 98](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=83) for D. Compare [Nevett 1995, pp. 376–377, fig. 8](https://doi.org/10.1017/S0068245400016257). These references identify the registered first-period interpretation. No new excavation reading is claimed. Neither exact levels nor the restored C4 door are secure for summer 406 BCE. Keep later gutters, floor alterations, the C–D connection, reused well and workshop phase out. Do not infer a household role from the plot.

Run from the checkout root. The [three receipt tests](evidence/access20-replay.test.mjs) reproduce the defective snapshot. The twelve existing checks cover approaches, masonry, plans and courts. All fifteen passed. The separate [access replay](evidence/industrial-access-critic.mjs) retained 9.398 mm minimum centre tolerance near X 17.23. There is no finding of an exterior walking failure. Repeat after repair with current traffic, adjoining approaches, planting and lighting, then D09 matched 1:1 architecture and inhabited motion. No Chrome, bake, hydraulic simulation, field approval or production edit.

```sh
node docs/coordination/evidence/access20-survey.mjs
node docs/coordination/evidence/industrial-access-critic.mjs
node --test --test-concurrency=1 docs/coordination/evidence/access20-replay.test.mjs test/industrial-{access,houses,masonry}.test.mjs
```
