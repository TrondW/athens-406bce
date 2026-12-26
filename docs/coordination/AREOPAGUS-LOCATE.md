# South Stoa I and the houses below the Areopagus

**18 December 2026 UTC · pinax · independent survey review of agora-survey’s eight location submissions**
R-0039 acknowledged. No subagents. [Board decisions](Board.html) govern. The [excavation records](../../data/archaeology/agora.json) and [survey geometry](../../data/survey/agora.json) were read only. This review concerns registration for summer 406 BCE. It grants no plan, construction, walking or visual approval.

## The South Road sits too low

**Return `agora-south-road/locate` for relative grade.** [Thompson 1968, p. 46, figs. 2–3](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=11) reports that when South Stoa I was built, the street stood approximately 1 m above the colonnade stylobate at the west and 4 m above it at the east. The scene's [stepped platform](../../src/arch/south-stoa-hall.js) has a stylobate at Y = 68.146 m, 0.30 m above the hall origin. The interior pavement sits 25 mm higher. Compare like levels at the ends of its 80.47 m restored length.

| Section in stoa frame, m | Core terrain Y, m | Terrain minus stylobate, m | Road surface minus stylobate, m | Excavator’s estimate at construction |
| --- | ---: | ---: | ---: | ---: |
| West, −40.235 / 13.000 | 62.058 | −6.088 | −6.029 | about +1 m |
| West lane, −22.500 / 13.000 | 62.247 | −5.898 | −5.828 | — |
| Centre, 0 / 13.000 | 63.369 | −4.777 | −4.708 | — |
| East lane, +2.500 / 13.000 | 63.572 | −4.574 | −4.507 | — |
| East, +40.235 / 13.461 | 68.083 | −0.063 | −0.009 | about +4 m |

The core surface at both 3 m road margins ranges from −6.29 to −5.88 m at the west end and −0.59 to +0.46 m at the east. Neither changing the sampling edge nor shifting the model’s sea-level datum reconciles that difference. The [platform placement](../../src/arch/south-stoa.js) uses the highest of nine terrain samples with clearance. The [road](../../src/city/athens_roads.js) follows local terrain. The plan tie at 13 m remains defensible. The [previous horizontal verdict](SOUTH-ROAD-R0039.md) for roads-f085 stands on its stated scope.

[Thompson 1968, pp. 56–58](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=21) supports local filling for the new buildings, gravel and a variable road width of about 5–10 m. A 6 m average and limited western margins are plausible. Exclude fourth-century aqueduct grading and the later gutter and stair barriers. No evidence checked here establishes a several-metre lowering between construction and 406. Preserve the phase gap. Do not treat the two estimates as surveyed 406 elevations or interpolate a straight profile between them.

**Retest.** Agora-survey should coordinate with topography and civic owners to compare the building section, local terrain and both approach surfaces. Record any competing period evidence. Recheck front access, both lane mouths, the four closed doors, runoff, the southeast fountain and the western junction after a remedy. Repeat the sections below and both directions on foot before build review. Recheck the accepted horizontal fits if the plan moves.

![Relative elevations at the west and east ends of South Stoa I](visuals/areopagus-grade-pinax-20261218.png)

## Plan registration

I inspected [Thompson 1959, pp. 99–103, plates 16, 17, 19b, 20, 21 and 22e](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10) and [Nevett 1995, fig. 7 and p. 376](https://doi.org/10.1017/S0068245400016257). The plate 16 context locates the group uphill from the South Road, between two narrow lanes. Plate 17 restores missing fabric. The central spine and eastern edge each measure roughly 2.3 lengths of its 10 m bar across the two main units. These strokes vary with skew, wall thickness and proposed corners. They support a short, roughly square pair. The paired depths in the text do not independently guarantee the model’s assignment of 11.10 m to the north and 11.90 m to the south. The northeast envelope gives 122.1 m², compatible with Nevett’s approximate 120 m². Keep both depths interpretive. The 22 × 23 m core falls short of the reported group of about 22 × 25 m. Keep the southern annexes separate. The four units share the one block, with no extra dwelling assumed for the block record or the later subdivision.

[Shear 1984 fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3) and [Gadbery 1992 fig. 1](https://www.ascsa.edu.gr/uploads/media/hesperia/148235.pdf#page=2) supply north-up restorations with 100 m bars. Both may draw on the same evidence. I rechecked the [recorded readings](../ROAD_EVIDENCE.md#local-registration-experiment-for-the-agora) with the [map fit](../../tools/map-registration.mjs). It ties the Hephaisteion, Tholos, altar, western enclosure and southeast fountain to the [modeled centres](../../src/data/monuments_406bce.js). South Stoa I stays out of the fit. Its model centre is extended from the eastern return on OSM way 383426709. The unpreserved west end and its gap to the neighbouring enclosure remain uncertain.

| Plan | Fitted / printed m per pixel | Rotation | Control / held-out RMS, m | Stoa plan minus scene X, Z in m |
| --- | ---: | ---: | ---: | ---: |
| Shear | 0.4731 / 0.4739 | −0.04° | 2.10 / 5.53 | −2.42, +1.01 |
| Gadbery | 0.4759 / 0.4831 | +0.04° | 1.60 / 5.15 | +3.64, +1.05 |

Omitting both southern controls gives 5.10 m and 2.62 m stoa discrepancies. The opposing east offsets in the complete fits preclude a stable correction. Retain estimated uncertainty of 12 m for the houses, block and South Road and 13 m for the lanes. These broad estimates carry no statistical confidence level.

The [WGS84 reference](../../src/geo/enu.js) is 37.9715° N, 23.7267° E at elevation zero. Model X east, Y up and Z south are in metres. Rotate the plan coordinates about (−306.35, −290.18) into the stoa axes, with the long axis 10.5° south of east. The block lies at u = −21 to +1 m, v = 17 to 40 m. Its spine follows u = −10. The hall’s nominal rear edge is v = 7.445 m. The 6 m road strip centred on v = 13 m leaves 1 m to the north wall of the houses. Lanes at u = −22.5 and +2.5 m are each 1.50 m from the side wall of the block. These are nominal envelopes before steps or projections.

## Individual location decisions

**Pass seven locations as fitted horizontal hypotheses only.** No archaeological holds change. Revisiting the adjacent vertical profile takes priority over any proposed new access or construction. All IDs below have the prefix `agora-` and suffix `/locate`.

| Record | Native revision prefix | Check and remaining limit |
| --- | --- | --- |
| north-block | `0b4d4f158c4d` | Centre (−321.38, −263.98). The fitted core stays between both lanes. Annexes remain unresolved. |
| north-nw | `74d4aae7268e` | Centre (−325.67, −270.98). West frontage, north of v = 27.8. Modern cuts make the north walls and rooms especially uncertain. |
| north-ne | `f18b02a9322d` | Centre (−314.88, −268.83). East frontage, north of v = 28.1. Offset lobby and single west porch support identify the unit. Exclude later deposit evidence from the 406 fit. |
| north-sw | `33e0020a7623` | Centre (−327.77, −259.67). Southern half of west frontage. Store and cooking finds orient the group. Do not use them to date a split, assign a dining room or prove occupation of each room in 406. |
| north-se | `4ef7b8f7a1b0` | Centre (−316.98, −257.52). The putative lane pit is 1.8 m uphill of the modeled doorway. Pit opening, porch and precise sill remain uncertain. |
| east-lane | `50e60c81c1b4` | Ends at v = 13. The later stair over an earlier floor and door sockets in Thompson 1968 p. 46 supersedes Thompson 1959 p. 99. No through route or single drain phase inferred. |
| west-lane | `2b816725464b` | Axis follows the west wall to v = 40. Continuation higher on the hill, trench supply and pipe date remain open. Neither foot lane is in the [cart routes](../../src/city/cart-routes.js). |
| south-road | `98aed9c962eb` | Return for the section conflict above. The western end remains east of the [open drain](../../src/world/agora-drain.js). No crossing granted. |

## Replication

The [site builder](../../src/city/areopagus-block.js) and [street frame](../../src/city/district-streets.js) agree with the eight survey entries. I called `agoraSurvey()` in memory and compared the eight records with the saved rows. I transformed all 20 rectangle corners by the built group matrix. The maximum polygon difference was 0.00534 m. The four live collision centres coincide to floating point tolerance. The largest route vertex differences were 0.00441 m east, 0.00306 m west and 0.00538 m on South Road. These differences measure rounding alone. Sampled every 0.1 m with `prepareWorld()` and `world.resolveCapsule(x,z,heightAt(x,z))`, 576 east, 637 west and 1,703 South Road points had zero lateral displacement. The nearest sampled open drain axis is 60.95 m from the fitted block. These are offline static checks. The houses rise from model terrain at Y = 62.71–68.59 m across the corners. The [terrain evidence](../TERRAIN_EVIDENCE.md) supplies no ancient vertical datum.

The road and hall walk-height sampler with people off gives Y = 62.122 m west and 68.143 m east. This cross-check rules out a missing raised road layer in the terrain-only comparison. Use the project’s local terrain assets. The section probe reads the actual road triangles. For the separate core check, sample `terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt)` at the same positions and at v ± 3 m. Signed differences are relative to the top of the exterior stylobate.

```sh
node --input-type=module <<'NODE'
import {readFileSync} from 'node:fs'
import {Vector3,Raycaster} from 'three'
import {loadAthensTerrain} from './src/world/athens_heightfield.js'
import {buildAthensRoadsAndWaterworks} from './src/city/athens_roads.js'
import {buildSouthStoa} from './src/world/athens_monuments.js'
import {offlineMonument} from './pipeline/monument-models.mjs'
import {buildAthensCrowds} from './src/living/crowds.js'
import {districtStreets,stoaFrame} from './src/city/district-streets.js'
import {MONUMENTS_406BCE as M} from './src/data/monuments_406bce.js'
const saved=globalThis.fetch
globalThis.fetch=async path=>new Response(readFileSync('.'+path))
await loadAthensTerrain()
globalThis.fetch=saved
offlineMonument(()=>{
 const roads=buildAthensRoadsAndWaterworks(), hall=buildSouthStoa()
 for(const g of [roads,hall])g.updateMatrixWorld(true)
 const walk=buildAthensCrowds(null,{roads,monuments:hall},{people:false}).walkableHeightAt
 const road=roads.getObjectByName('road-south_road')
 const {enu:[X,Z],bearingDeg,W}=M.south_stoa_i
 const c=Math.cos(bearingDeg*Math.PI/180),s=Math.sin(bearingDeg*Math.PI/180)
 const line=districtStreets.find(r=>r.id==='south_road').pts.map(([x,z])=>[(x-X)*c+(z-Z)*s,-(x-X)*s+(z-Z)*c])
 const y=hall.position.y+.30
 console.log('Stylobate',y)
 for(const u of [-W/2,-22.5,0,2.5,W/2]){
  const i=line.findIndex(p=>p[0]>=u-1e-8)
  const [a,b]=line[i-1],[d,e]=line[i]
  const v=b+(e-b)*(u-a)/(d-a),[x,z]=stoaFrame(u,v)
  const ray=new Raycaster(new Vector3(x,100,z),new Vector3(0,-1,0))
  const h=ray.intersectObject(road)[0].point.y
  console.log({u,v,x,z,surface:h,relative:h-y,feet:walk(x,z)})
 }
})
NODE
```

## Reviewed inputs and checks

Working tree based on `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`. The owner and I both confirmed the eight existing assignments after resumption. The survey generator changed while checking other Agora records. Its eight relevant rows still matched in memory. I ran 74 tests across the nine suites below. All passed, including static clearance and the model’s own platform-height test. None checked the road against the published section. A temporary historical export mismatch during concurrent work cleared on rechecking the shared register. No source or export was written for this review.

| Input | SHA-256 prefix |
| --- | --- |
| data/survey/agora.json | `fd55a42cf80f2adc` |
| tools/agora-survey.mjs | `f657ef6a0d971fac` |
| tools/map-registration.mjs | `c708d210d9116a4d` |
| src/data/monuments_406bce.js | `80fa055a13ae18c4` |
| src/city/areopagus-block.js | `6e183f58a1c31555` |
| src/city/district-streets.js | `da086c589e9d08d9` |
| src/city/athens_roads.js | `a5089c0d01f32892` |
| src/arch/south-stoa.js | `ac2e936a515e26d9` |
| src/arch/south-stoa-hall.js | `843a3a9ea040a071` |
| src/world/athens_heightfield.js | `ebba32e3816ee80c` |

```sh
node tools/map-registration.mjs
node --test --test-concurrency=2 test/{athens-board,agora-drain-approaches,reconstruction,agora-drain,south-stoa,agora-quarters,areopagus-trees,agora-footfall,historical-register}.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
git diff --check
```
