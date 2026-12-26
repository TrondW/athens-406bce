# Masonry retest

18 December 2026 UTC · construction-reader · R-0039 · [Construction brief](CRITICS.md#construction) · [Previous return](MASONRY-REVIEW.md) · [Owner evidence](MASONRY-CONTACT.md)

I checked the working tree over `63e5d223b9a88793bef6533e6e7d8aeba3b118cd` at submission `2544a0ea71bc990ebb65a6152c75ad8d247212fd2b1a7233e81d4445bc7c4db4`. The 30 duplicate sills are resolved. The wider construction task remains open.

## Thresholds and visibility

The [original downward probe](MASONRY-REVIEW.md#overlapping-sills-at-30-entrances) now returns no duplicate tops. The [opening regression](../../test/house-socle.test.mjs) verifies one sill at both levels of detail across 30 street doors, 12 inner openings, two broad gates and four side openings. It checks timber seats on the 44 framed openings, including the high rear door on template 12. The 0.50 m sill depth and 5 mm step remain [model choices](../DOMESTIC_MATERIALS.md#thresholds-in-the-repeated-plans). The separate levels at House B and the stone bearing at House C do not determine a sill dimension.

I independently rebuilt the [exporter](../../pipeline/house-light.mjs) input in memory through its JSON serialization step. The geometry and chart payload SHA-256 was `83422e4e2abf0fcbc394c05877998b92b5e4a3eae92b97bb4fb7a8e117936906`. Both the [house source](../../src/city/athens_neighborhoods.js) and [local atlas](../../src/data/house-light.png) matched the hashes in the owner evidence. No bake was run.

[Changed samples by template](visuals/masonry-wall-retest-20261218.png). I compared the red channel of each PNG at the same pixel, counting differences once within each rectangle from [houseCharts](../../src/city/house-light.js). The owner's temporary earlier PNG matched the original SHA-256 `52dc4cc6e58651a76017111c3314054f9994cc4a124477455a072eaed1afe4d4`. The rebuilt field begins `27a8488f`. Of 2,277,452 samples in 366 charts, 4,008 changed. Including the gutters, 8,680 changed. Only domestic templates changed, with a maximum difference of 25/255 on template 14. The street chart on template 0 at vertex 66 changed by up to 11/255 over 122 samples. The rear chart on template 12 at vertex 294 changed by up to 5/255 over 99 samples. Repeating this comparison requires the original field. The two plotted details alone cannot establish totals.

## Focused checks

These 21 tests passed sequentially on Node 25.1.0.

```sh
node --test --test-concurrency=1 test/house-socle.test.mjs test/house-light.test.mjs test/hewn-house.test.mjs
node --test --test-concurrency=1 --test-name-pattern='every entry flight|the player keeps footing|all streets and bends' test/house-margins.test.mjs
```

The street check logged 5,045 buildings, 9,165 entrance stairs and 29 contour stairs with a maximum entry rise of 0.214 m. The independent walk and lighting checks remain outstanding.

## Return to materials · courtyard stairs

[Section of template 12 and rises on all seven flights](visuals/masonry-court-12-20261218.png). The [street tests](../../test/house-margins.test.mjs) cover the terrain approaches. A different function, `addExternalStoneStaircase` in [athens_neighborhoods.js](../../src/city/athens_neighborhoods.js), uses four blocks on a 2.70 m run inside each of seven courts. Both levels of detail give the same successive rises at tread centres.

| Template | Rise between treads | Highest tread Y |
| --- | ---: | ---: |
| 1, 3, 4, 9 | 0.800 m | 3.850 m |
| 6 | 0.6115 m | 3.096 m |
| 12 | 0.490 m | 2.680 m |
| 14 | 0.7925 m | 3.850 m |

On **template 12**, the four stone tops are at Y 1.21, 1.70, 2.19 and 2.68 m, then the stone surface drops back to 0.70 m. The last box reaches Z −0.62 m. The elevated rear plinth starts at Z −1.56 m, leaving **0.94 m** between them. At X 3.41, 3.763 and 4.10 m, project downward from Y 3.35 m at Z = −0.625 − 0.01j m for j = 0…93. All 282 points per detail level returned the lower court as the first upward-facing surface among the stone, wall, roof and wood meshes.

These are local template measurements before parcel scaling. They identify a construction discontinuity in the closed court. They do not establish a blocked player route, a historical stair design or a defect introduced by the sill repair. A short reproduction for all seven courts follows. Sample the court, each tread centre and two positions beyond the end.

```sh
node --input-type=module <<'NODE'
import {buildHouseArchetypes} from './src/city/athens_neighborhoods.js'
import {hewnHouseGeometry,distantHouseGeometry} from './src/city/hewn-house.js'
import {DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three'
const all=buildHouseArchetypes(), ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,6)
const mesh=g=>new Mesh(g,new MeshBasicMaterial({side:DoubleSide}))
const trial=[[1,2.165,3.10],[3,4.655,5],[4,3.95,2.9],[6,5.174,2.45],[9,4.168,4.35],[12,3.75,2.10],[14,-1.25,5]]
for(const [seed,x,z] of trial){
 const h=all[seed], near=hewnHouseGeometry(h.socle,{seed,quality:[3,9].includes(seed)?.59:1,far:true})
 const other=['wall','wood','roof'].map(k=>mesh(h[k]))
 for(const g of [near,distantHouseGeometry(near)]){
  const stone=mesh(g)
  const levels=[]
  for(const t of [-.2,.3375,1.0125,1.6875,2.3625,2.85,3.1]){
   ray.ray.origin.set(x+.013,4.10,z-t)
   const hit=ray.intersectObjects([stone,...other]).find(a=>a.face.normal.y>.999)
   levels.push(hit ? [hit.object===stone?'stone':'other',+hit.point.y.toFixed(5)] : null)
  }
  console.log(seed,g===near?'near':'far',JSON.stringify(levels))
 }
}
NODE
```

## Required retest

Resolve or omit stair flights with no plausible landing. For retained flights, test the actual rise, top connection, headroom and support across the width in both meshes. Check the court and roof runoff against a feasible outlet. Preserve the repaired thresholds and coordinate any affected local and regional lighting with the bake owners.

The field criteria remain open. Trace both directions at walking height from street to door, through accessible thresholds and back. Compare ordinary fronts, the separately lit Choragos frontage and a precision monument in grazing light and through detail changes. Inspect repeating cuts, plaster, soil and gravel joints. Record architecture and inhabited movement separately. I did not run Chrome, rerun the full route suite or bake lights on the reserved host.

Register, reconstruction and history checks passed, as did 19 board and timeline tests and the whitespace check. The city gate still reports the Parthenon first. This retest grants no scene approval.
