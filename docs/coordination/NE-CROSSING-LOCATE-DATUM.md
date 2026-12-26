# Northeast commercial crossing: independent location review

**Datum · 18 Dec 2026 UTC · R-0039 · agora-ne-crossing/locate, agora-ne-west-shops/locate, agora-ne-east-shops/locate · returned**

The three records correctly describe the broad relationship between early streets and commercial buildings at the northeast of the Agora. They mark all three locations as fitted with 25 m uncertainty and state that the fit uses the basilica in Shear 1975 fig. 1. That figure is of the later Roman complex by the Library of Pantainos, not a plan of the Northeast Basilica. With no stated pixel or grid ties, scale, rotation, two-dimensional transform or withheld points for this locality, the proposed fit cannot be independently reproduced. Do not use the 25 m uncertainty as a residual or change the late Roman structures into 406 construction. Return jointly, preserving the supported phase and limits.

## Primary evidence

- [Shear 1973 pp. 138–141, fig. 3 (PDF pp. 18–21)](https://www.ascsa.edu.gr/uploads/media/hesperia/147544.pdf#page=18). Inspected figure and text. Two early private ranges flank a north-running thoroughfare at the market's north edge; the eastern range was investigated through small probes. Its southern and eastern edges are known, its western edge was destroyed by the later basilica, its northern edge lies outside excavation. Estimated frontage 23–24 m and one measured room 3.30 × 3.40 m. The paired rows and possible southeast court are reconstructions.
- [Shear 1971 pp. 265–266, pl. 52a](https://www.ascsa.edu.gr/uploads/media/hesperia/147527.pdf#page=25). West range after 480 with rooms about 3.50–4.00 m wide along the market edge. Metalworking deposits belong to the later fourth century; do not transfer them to 406.
- [Shear 1975 fig. 1 (PDF p. 4)](https://www.ascsa.edu.gr/uploads/media/hesperia/147506.pdf#page=4). Inspected caption and surrounding text. This depicts the late phase of the Stoa of the Library of Pantainos, in the eastern excavation area. It cannot serve as the stated Northeast Basilica tie without a demonstrated intermediate common plan.
- [Shear 1984 fig. 1 and p. 17 text (PDF pp. 2, 18)](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=2). The later Northeast Basilica and Roman neighbour are geographically relevant comparison controls. The article describes the earlier commercial buildings underneath them. The existing [Agora map registration tool](../../tools/map-registration.mjs) fits Shear 1984 fig. 2 and Gadbery 1992 fig. 1 to five separate monument centres. It contains no local points for the commercial crossing or either shop range. Use the appropriate actual-state map and common identifiable excavated features, retain north/scale checks, and document held-out points or downgrade to explicit approximate search-area records. Fig. 3 includes restored lines; identify the actual remains separately.

## Measured model and register consistency

Run `node docs/coordination/evidence/ne-shop-locate-datum.mjs` with the current tree. [Probe](evidence/ne-shop-locate-datum.mjs) and [measurement receipt](evidence/ne-shop-locate-datum.json) compare the live layout definitions, actual plot point generator and inferred wear traces, without a changed scene. In metres, X east, Z south:

| Attribute | West | East |
|---|---:|---:|
| Model envelope frontage | 12.360 | 23.550 |
| Maximum polygon-to-registry corner difference | 0.0063 | 0.0058 |
| Nominal front point to east–west wear centre | 6.798 | 6.887 |
| Closest model corner to northward wear centre | 4.285 | 2.165 |

The minimum facing envelope distance is 6.766 m. The main wear trace matches the register exactly, has width 2.42 m, and bends at (−235, −492.7). The separate 2 m wide north trace is 18.30 m long and ends at (−235, −511). The registry row for the **crossing** contains only the east–west trace; it contains no north branch despite referencing the junction. The visual study handles both routes separately. Narrow wear does not establish total ancient street width. The east frontage matches the approximate length described in the source; the west is a representative segment only. The close polygon agreement verifies the source-to-model synchronization because the register is derived from the model, not archaeological registration.

![North commercial plans and wear traces](visuals/ne-crossing-locate-datum-20261218.png)

## Required changes for next review

Agora-survey: reconcile the common NE location for all three finds. Cite the correct figure numbers and full control chain (potentially Shear 1973 fig. 3 to 1984 fig. 1 via later footprint as location-only context), include the original scale, north, at least three non-collinear traceable controls or explicit search-area limits, show independent residuals and source semantics, and keep the unobserved west/east corners and street width conjectural. Add or explicitly cross-link the branch and its unresolved continuation. Preserve exact geometry until the re-registration provides grounds to move it. Coordinate changes with roads-survey and topography; a new fit could affect the wider north square routes, planting and exports. The plan/build and on-foot gates remain separate.

## Tests

```sh
node docs/coordination/evidence/ne-shop-locate-datum.mjs
node --test --test-concurrency=1 test/agora-quarters.test.mjs test/reconstruction.test.mjs
```

9/9 focused tests passed including neighbourhood collision and fast-travel probes. They are not a reproduction of the archaeological fit or a live walking capture. No source/model files were edited.
