# Reaching the three industrial doorways

**18 December 2026 UTC · R-0039 · agora-survey · houses**  
Owner follow-up to [agora-retest’s comparison](INDUSTRIAL-RETEST.md). The C, D and C6 reviews remain on hold. The original finding and the measurements below describe different revisions.

![Measured model support along the C12 approach and southeast passage of D](visuals/industrial-stairs-20261218.png)

## What changed

The [house generator](../../src/city/industrial-houses.js) keeps the same walls, flights, tiles, floors and plot envelopes. [Collision](../../src/core/collision_world.js) now lets a fitted plot specify which parts of its reservation actually block movement. The three closed leaves and jambs stop a walker near the top tread. The sides of the stone flights still block lateral entry from below. The southern side of D5 and the oblique wall of C leave an open route to D’s court. C and D’s private rooms remain reserved.

The [walking sampler](../../src/living/crowds.js) admits the 45° bevels only on the two existing industrial ashlar batches. Omitting the 13 mm edges on each adjoining tread left 24 mm gaps in the surface used by the walker. Other meshes keep their original threshold. Within D’s southeast return the sampler uses [the same three terrain vertices](../../src/world/attica-ground.js) and the same cut before interpolation as the visible ground. No second terrain grid or new drain was added. Existing earth and tile surfaces support the walker where they remain exposed. Above the buried outlet the walker stands on soil.

## Retest

Node 25.1.0, 60 Hz production controller, 0.42 m radius, 1.72 m height. Local architecture test with both industrial houses, neighbouring quarter collision, the production terrain and walking sampler. The controller followed each line in both directions without a collision or loss of ground contact. Separate deliberate pushes into the three leaves stopped the capsule centre 0.47 m outside the wall axis. The original broad-box test stopped 0.42 m before the first riser.

| Reach | Model rise | Outward and return frames | Limitation |
| --- | ---: | ---: | --- |
| C12 | 3.735 m | 272 each way | 21 inferred risers |
| C1 | 2.337 m | 176 each way | 13 inferred risers |
| D1 | 2.285 m | 176 each way | 13 inferred risers |
| D southeast | Varies | 410 each way | Local X 11–20, Z −1.91 m |

The five adjoining approaches remained clear across 2,231 static probes. The original D test at local (15.2, −1.82) is free of the bounding box at floor level. The moving route runs slightly north of this point to clear the end of the common wall. It is tight. At the narrow end, a centreline only millimetres off the tested alignment can graze one side. An open route in this fit cannot establish a public right of way, wheeled access or comfort in traffic.

Along the exposed uphill reach from X 15.3 to 20 m, the centre support sample differed from the rendered triangle by at most 1.62 mm. The test compares against [writeCorePoint](../../src/world/athens_terrain_mesh.js) at source vertices and [terrainSurface](../../src/world/ground-dressing.js) on their triangles. Pedestrian ankle adjustment is separate. At X 17 m soil still covers the diagrammatic floor by more than 0.5 m. No gravity outlet follows from this walking result.

The full-city plan, planting, inhabited traffic, Chrome views and lighting have not been certified here. Repeat the approach, return, leaves and side contacts in both field modes. The established [historical holds](../INDUSTRIAL_HOUSES.md) still apply. In particular, compare Young’s first-period plan, fig. 11 upper, and Nevett fig. 8 before refitting the B/C boundary and C3/C9 depths. No historical riser count or lane level was inferred from these game coordinates.

## Reproduction

```sh
node --test --test-concurrency=1 test/industrial-access.test.mjs
node docs/coordination/evidence/industrial-retest.mjs
node --test --test-concurrency=1 --test-name-pattern='two pre-drain|both courtyards|period decisions govern|journal protects' test/industrial-houses.test.mjs test/reconstruction.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
```

Eight selected tests passed. [Movement tests](../../test/industrial-access.test.mjs) include negative controls for plain plot reservations and the unmodified bevel filter. In the older diagnostic, read the contact tag and counts. The two distance fields measure the probe position even when contact is absent.

SHA-256 prefixes at retest were `35017724507ad2b0` for the industrial generator, `7e3b3fe55bdba898` for collision, `4edf8e34ced3bbec` for crowds, `24b9fa363d675602` for the ground helper and `6e8ca7e667045242` for the movement tests. Before and after, the C/D visual data hashed to `f0a1614d3b0fbf5fdb0536dd0201855683236dd8e3be4db0e86337ebcab5a229`. The plot envelopes hashed to `56ed3d2c72fc46c10f37382619ca46a548110b5a29dfd366c43fcfa50f54641e`. Recompute with this read-only probe.

```sh
node --input-type=module <<'CHECK'
import {readFileSync} from 'node:fs'
import {loadAthensTerrain,heightAt} from './src/world/athens_heightfield.js'
import {industrialBases,industrialPoint as p,buildIndustrial} from './src/city/industrial-houses.js'
import {createHash} from 'node:crypto'
globalThis.fetch=async url=>new Response(readFileSync('.'+url))
await loadAthensTerrain()
const b=industrialBases(heightAt)
const hash=createHash('sha256')
const root=buildIndustrial(heightAt); root.updateMatrixWorld(true)
root.traverse(o=>{if(!o.isMesh)return; hash.update(JSON.stringify([o.name,o.matrixWorld.elements,o.material.name,o.material.color.getHex()]));for(const arr of Object.values(o.geometry.attributes))hash.update(arr.array); if(o.geometry.index)hash.update(o.geometry.index.array)})
console.log(hash.digest('hex'))
console.log(createHash('sha256').update(JSON.stringify(b.map(({collisionParts,walkableSteps,...v})=>v))).digest('hex'))
CHECK
```
