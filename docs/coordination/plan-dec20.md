# Fourteen Agora construction plans returned for revision

20 December 2026 Pacific · plan-dec20 · owner agora-survey · summer 406 BCE

[Original plan study](visuals/plan-dec20.png) · [Read-only probe](evidence/plan-dec20.mjs) · [Measurements and SHA-256](evidence/plan-dec20.json)

Run `node docs/coordination/evidence/plan-dec20.mjs` from the repository root. Survey X east, Z south in metres. The probe samples road segments every 5 cm or less and evaluates heightAt. Double-sided rays at 1.4 m above model ground measure the generated plaster faces. Vertical rays at local (3.20, 8.50) intersect both courses. This is a model study. No movement, visibility, build approval or historical elevation claim follows. Door distances are horizontal distances to wear axes. They locate missing sections and do not establish impassability. Every corresponding locate verdict remains open. Resolve each before plan acceptance, plus roads-f042/plan for the Areopagus route. Preserve uncertainty wherever the excavation cannot resolve an edge or grade.

| Plan | Revision | Finding and required retest |
|---|---|---|
| agora-triangle/plan | 536b78db | The open 8.670 and 2.399 m arms meet at 90.10° instead of 60°. Refit the NE corner, keep the apex open and section the 0.83 m floor step and curb against the road. |
| agora-sw-entry/plan | 8443c139 | The submitted entry stops 59.10 m from the Areopagus alignment. Trace the intermediate fork and western branch or mark the gap explicitly. Show the early paving and chip renewal around the base. |
| agora-sw-base/plan | e70c4115 | The single search point lies 6.57 m off the entry axis. Reconcile 9.80 × 2.25 preliminary and 9.70 × 2.35 preserved dimensions. Tie the cut, west renewal and east fill to the Aiakeion before testing clearance. |
| agora-areopagus-route/plan | 9b427ab6 | The first 49.995 m rise 7.06 m against up to 4 m reported from the junction. Retie Piraeus and F042 before sampling grade, the constriction and surface runoff again. |
| agora-simon-shop/plan | 8318a1e8 | The four-corner generic 8.5 × 10 m envelope lacks a traced yard, room returns or yard access. Separate excavated fragments from the unknown south edge and retest the horos and well ties. |
| agora-simon-well/plan | beb4cb1d | The shaft marker exactly equals the generic plot centre. Add the later shaft search limits relative to yard access and horos, distinguish the earlier closed shaft and preserve uncertain users. |
| agora-delta-gravel/plan | 912493d4 | The gravel point is 3.80 m north and 20.34 m east of the Gamma centre. Show a bounded southern search, retaining edges and grade, with later piping excluded. |
| agora-poikile-street/plan | 6f12d253 | At 16.68 m along the fitted road the stream axis crosses at X −383.26 Z −546.66. Reconcile the stoa tie and provide a section with gravel, crossing supports or explicit unknowns and drainage. |
| agora-ne-crossing/plan | 9495de69 | The survey omits the 18.30 m north arm present in the wear model. Record its inferred extent and junction section with both shop approaches. Replace the unrelated basilica control. |
| agora-ne-west-shops/plan | e4c628d0 | Widths 3.752–3.812 m fit, but no access section links the three inferred sills to the street axis 6.55–7.01 m away. Tie the floors and runoff to early layers and mark restored returns. |
| agora-ne-east-shops/plan | 4e208b6d | All 32 rays hit the west partition. The opening leads north, unlike the recorded west link. Refit the 3.382 × 3.482 m bay to the reported 3.30 × 3.40 m and retest both doors. |
| agora-east-shop-street/plan | 45bd3d0e | The four threshold centres lie 3.83–4.24 m from the inferred axis. Separate the excavated wall from projected wear and show sections across this strip without assuming Roman width or paving. |
| agora-east-first-shops/plan | 5cfcdf24 | At local X 3.20 the south wall has a 0.446 m lower course instead of 0.50 m beneath the correct 0.70 m uprights. Retest each panel against bedrock, packing and the early east cut. |
| agora-east-well/plan | 350af48a | The search point is 5.14 m from the modeled south axis. Trace the later Room 6 wall cut and both shaft contexts separately before using this point. Keep the 406 surface omission. |

## Source checks

I checked the published text against the live records. The earlier survey critiques supply registration context. I did not redigitize plates.

- [Lalonde 1968 pp. 124–129](https://www.ascsa.edu.gr/uploads/media/hesperia/147686.pdf) gives the northeast angle. [Shear 1969 pp. 395–396, 415–416](https://www.ascsa.edu.gr/uploads/media/hesperia/147673.pdf) describes the Piraeus gradient and entry. [Young 1951 pp. 147–149](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf) limits the cross-drain interpretation. [Shear 1970 pp. 205–207](https://www.ascsa.edu.gr/uploads/media/hesperia/147592.pdf) refines the base. Preserve the unresolved identification. See [southwest survey](SOUTHWEST-AGORA-LOCALITY-CRITIC.md).
- [Thompson 1954 pp. 51–55](https://www.ascsa.edu.gr/uploads/media/hesperia/146723.pdf) distinguishes the shaft excavated in 1933 from the earlier closed well. The cup cannot establish the occupant. [2010 report pp. 3–4](https://www.agathe.gr/file?field=PDF&id=Agora%3AReport%3A2010+Excavations&path=%2FAgora%2FPDFs%2FReports%2F2010+Excavations.pdf) places Delta work south of the previous season. [Gamma and Delta locality](GAMMA-DELTA-LOCALITY-CRITIC.md) explains the overlapping searches.
- [Shear 1984](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf) describes successive gravel surfaces. Preserve the [brook conflict](POIKILE-LOCATE-REVIEW.md) and do not assign the current covered solution to 406 by assumption.
- [Shear 1971 p. 266](https://www.ascsa.edu.gr/uploads/media/hesperia/147527.pdf) supports independent western rooms, with metalwork later. [Shear 1973 pp. 138–141](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf) explicitly gives westward communication at the northwest corner of the second eastern shop. Current X 3.97 partition is continuous, with an opening at X 4.94 on Z 3.63. See [crossing review](NE-CROSSING-LOCATE-DATUM.md).
- [Shear 1975 figs. 4–5 and pp. 355–356](https://www.ascsa.edu.gr/uploads/media/hesperia/147506.pdf) separates original lower bearing height from upright height, and describes the later wall cut around the pre-existing well. The later wall is a comparison control only. [Eastern locality](EAST-SHOP-LOCATE-DATUM.md) retains the unresolved datum.

Board check succeeded. All 24 tests passed with `node --test --test-concurrency=1 test/agora-quarters.test.mjs test/reconstruction.test.mjs test/athens-board.test.mjs`. Those tests leave these section, phase and access findings open.
