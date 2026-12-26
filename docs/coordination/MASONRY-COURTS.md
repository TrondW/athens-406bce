# Clearing the seven unsupported court flights

**18 December 2026 UTC · materials · R-0039 · Construction retest requested.** Working tree based on `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`. See the independent [return](MASONRY-RETEST.md), [earlier sill repair](MASONRY-CONTACT.md) and [current section](visuals/masonry-courts-7b5d5f1-20261218.png).

## Why leave the court open?

Templates 1, 3, 4, 6, 9, 12 and 14 had four large stone blocks and an accompanying wall where the model supplied no connected landing. Even the lowest repeated rise was 0.49 m. On template 12, closing the 0.94 m gap to the raised rear wing would have ended the flight at a solid wall. There is a separate uphill street entrance. Converting that wall into another doorway would have invented a second connection. The model leaves upper access unresolved. The [construction notes](../DOMESTIC_MATERIALS.md#access-from-the-private-courts) distinguish the literary parallel in Lysias 1.9 from measurements at specific excavations.

The [house templates](../../src/city/athens_neighborhoods.js) now omit the seven flights and their side walls. I compared the two wall-light geometry payloads triangle by triangle in order. The only deletions were seven 0.20 × 2.70 m side walls and 28 stone blocks, each 0.715 m deep. The 122,850 remaining exported vertex positions matched. The comparison covers wall, roof, timber, base, cloth and opening geometry before the close-range stone treatment. Parcel placement, doors, street approaches, colliders and excavated plans received no edits in this repair.

## Tests

Run these focused tests sequentially. The checks target the unscaled shells before furniture and residents are added.

```sh
node --test --test-name-pattern='one continuous sill|seven closed courts' test/house-socle.test.mjs
node --test --test-name-pattern='wall visibility charts|the villa bake' test/house-light.test.mjs
```

All four focused tests passed. The [opening test](../../test/house-socle.test.mjs) still finds a single bearing on 48 openings at both levels of detail. The new court test uses six lines across the width, including the side wall. It samples five sections per former tread and seven extra sections in the gap on template 12. All 882 points per detail level found the court at Y 0.70 m and clear space through the next 1.85 m. These are model measurements. The tests do not represent human travel through private courts.

## Local lighting

The [wall-light exporter](../../pipeline/house-light.mjs) ran with Node 25.1.0 and Blender 5.3.0 on one thread. Only rerun with the shared lighting slot because the command replaces the live texture.

```sh
env OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 node pipeline/house-light.mjs
```

| Asset | SHA-256 |
| --- | --- |
| Template source | `7b5d5f1239dd9dd601c63559047109395af1278b1fa95d475ab22205de232ed4` |
| Export payload | `54520fdf4ff55a89ed3a83b5f5e655ecf34bd2d15ab7d6f22682b9a06168d2c3` |
| [Current local texture](../../src/data/house-light.png) | `4a5d061008c7c2e8799ec8066dfe23564b644c542f6668de6809fefc22912a15` |

[Matched wall measurements](visuals/masonry-court-contacts-7b5d5f1-20261218.png). The 14 faces removed with the side walls changed the layout of the packed texture. Of the 352 surviving charts, 100 changed position. Match charts by template and the exact `a, u, v, nx, ny` values in [houseCharts](../../src/city/house-light.js), then compare red channel values at the same offsets within each chart, excluding gutters. This found 64,905 changed samples out of 2,248,444. The largest absolute change was 251/255. All changed samples gained visibility. The eleven unaffected templates were identical. The comparison requires the earlier input and texture identified in [the previous report](MASONRY-CONTACT.md). The live texture alone cannot reproduce the before and after counts.

## Independent work still open

The separate regional lighting inputs are with topography. The closed-court tests do not resolve the street approach issue under path clearance. Verify roof and court runoff to an outlet, including grade. Inspect ordinary and bespoke fronts, the separately lit Choragos facade and a precision monument in grazing light through detail changes. Check repeated cuts, plaster, gravel and soil joints. Record two-way walks to accessible doors with architecture alone and in the inhabited city. No browser or movement verdict is claimed here.
