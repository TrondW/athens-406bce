# Four doors off the South Road

18 December 2026 UTC · R-0039 · court-recheck · [Independent construction review](CRITICS.md#construction) of `roads-f085/plan`

**Pass the fitted street plan and its phase limits. Keep the built section open.** I reopened the stale decision after the Hephaisteion label correction. The [new location verdict](SOUTH-ROAD-LABEL-FIT.md) has digest `bcf0f6c4`. Roads-survey submitted `a4ec8d9a559fe7752dc1ff54bb7128dacb04fcc611d7d9c1bb0f57e2a9821c38` with the same native plan, the separate grade conflict and the Mint return. This decision preserves the [earlier horizontal plan](SOUTH-ROAD-PLAN.md) and its 14 m estimated uncertainty. It grants no terrain, build, visual or occupied approval.

[Frontage plan and section limits](visuals/south-plan-lanes-20261218.png) · [Read-only measurements](evidence/south-plan-section.mjs) · [Street record](../Reconstruction.html#roads-f085)

## What survives and what is proposed

I checked [Ficuciello §2.59, pp. 188–189](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=189) against [Thompson 1968, pp. 46 and 57](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=22). Allow approximately 6–7 m opposite the residential and commercial frontage. The wider excavation describes a variable gravel street, 5–10 m across, averaging about 6 m. Clay and gravel fills adjusted levels locally. Evidence for raised edges is limited to the west and spans phases. Keep the later aqueduct grading, poros gutter, stair barriers and late encroachment out of this plan. The Classical road surface does not justify uniform heavy wheel marks across its length.

[Young 1951, pp. 150–151](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=17) describes an existing Piraeus Street and assigns the south drain branch and bridge to the early fourth century. The reported 8.60 m applies to that crossing. Retain the gap in the fitted 406 route. A specific earlier crossing, type of structure or outlet remains unverified. A gap between model routes cannot establish a historical break in traffic. The [survey review](SOUTH-ROAD-LABEL-FIT.md) explains the restored Shear and Gadbery controls.

## Frontage and grade

The [street controls](../../src/city/district-streets.js) give 169.745 m and match all nine paired survey vertices within 0.0054 m. This measures rounding. At the central frontage the 6 m band leaves 2.555 m to the stoa body and 1.000 m to the [model block](../../src/city/areopagus-block.js). Each proposed lane is 3 m wide. Both join the street at local V 13. The four closed doorway centres sit 1.50 m from their lane axes at V 23.95 and 30.05 in the west and 20.10 and 33.20 in the east. They can face the lanes without a route through a second household. [Thompson 1959, pp. 99–101](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10) supports a grouped block. These exact doors and lane dimensions remain restorations.

I sampled the core height field before the road surface. At the two ends of the 80.47 m hall it lies **6.089 m below** and **0.070 m below** the modeled stylobate, west and east respectively. The [road mesh check](AREOPAGUS-LOCATE.md) gives −6.029 and −0.009 m. Thompson's construction estimates are about **1 and 4 m above**. Preserve these as dated constraints. Neither the present terrain nor an interpolation between those earlier estimates fixes a 406 elevation. A common vertical shift cannot correct the difference. Reconcile the section, flanking slopes, runoff and door approaches before accepting any built grade. No specific early outfall follows from local terrain.

The nearest modeled Mint collision corner projects 2.813528 m from the axis of the eastern bend. Its encroachment on a nominal 3 m half-width is 0.186472 m. With a 0.42 m walker, a tangent centreline at that corner would be just 2.393528 m from the road axis. Keep the [build return](SOUTH-ROAD-BUILD.md), including shoulder, moving and occupied checks. No claim of a fully clear 6 m road at every point follows from the plan.

## Repeat

The two targeted tests passed. The section probe uses local terrain, with no world assembly or moving trial. It checks both survey rows, the fitted lanes and doors, and the current Mint collision rectangles. Input SHA-256 prefixes are `da086c58` for the streets, `6e183f58` for the block, `ac2e936a` for stoa placement, `30a4bb6a` for court obstacles and `65006a8f` for the corrected monument file.

```sh
node docs/coordination/evidence/south-plan-section.mjs
node --test --test-concurrency=1 --test-name-pattern='Piraeus access stays|production wear brush' test/agora-drain-approaches.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```
