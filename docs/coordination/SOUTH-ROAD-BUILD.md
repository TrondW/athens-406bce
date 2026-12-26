# F085 · South Road build review

18 December 2026 UTC · city-life · independent [neighbourhood review](CRITICS.md#neighbourhood) of roads-survey’s `roads-f085/build` · native revision `2642c8cc6fb36d3f2a77d8236e69215bb613ff7c7ffd8f3b175e5a9a7cdb9501`

**Return the build for a defined shoulder and matching evidence.** The [approved plan](SOUTH-ROAD-PLAN.md) allows a variable gravel width. The [current build](../../src/city/district-streets.js) gives the eastern bend the same nominal 6 m width as the frontage. The native submission supplies no local section, lighting review or occupied walk. The street remains passable.

[Measured cross section](visuals/south-road-build-mint-20261218.png) · [independent controller replay](evidence/south-road-build.mjs) · [house block](../../src/city/areopagus-block.js) · [terrace geometry](../../src/arch/south-agora-terrace.js) · [collision footprint](../../src/arch/civic-courts.js)

## What happens at the Mint

The closest above-ground platform vertex sits 2.816230 m from the street axis and 0.692 m above local terrain. The wall projects to 2.818225 m. The corresponding collision limit is 2.813528 m from the axis. These projections agree within 5 mm. Retain the physical footing. The isolated [lane wear brush](../../src/city/house-approaches.js) gives 82/255 at the corner and 113/255 at each deepest contact. This is a mask value before material blending and occlusion. It cannot tell us how much gravel a player sees.

The [controller](../../src/core/walker_controller.js) uses a 0.42 m radius. The earlier 0.38 m planning probe cleared at 2.40 m. The player still touches the corner there. At 2.60 m north of the axis, first contact occurs near (−246.906, −264.070) eastbound and (−245.518, −263.706) westbound.

| Direction and offset at the bend | Frames with contact, east / west | Maximum lateral drift |
| --- | ---: | ---: |
| South 2.60 m | 0 / 0 | <1 mm |
| North 2.60 m | 27 / 53 | 206.5 mm |
| North 2.40 m | 4 / 4 | 6.5 mm |
| North 2.25 m | 0 / 0 | <1 mm |

## Both approaches

The headless replay used 8,931 trunks, street obstacles and six moving cart colliders, with people and animals disabled. Every turn came within 6 cm and all 46,648 frames were grounded at 60 Hz. The only contacts on 18 legs were the Mint slides above. This samples one traffic sequence. No cart met the player on these legs.

- **Supplier.** A walker from Areopagus Street via the west junction to the first stretch of Aqueduct Road reached the far side in 9,798 frames each way. This tests a hand-carried load route. It establishes neither cart access nor a crossing over the Great Drain.
- **Customer.** The western stoa return and the frontage between the uphill lanes remained clear. The return took 2,590 frames each way. Access to an individual business, a specific craft at a door and service connections beyond this block remain unproven.
- **Resident.** The southwest doorstep lane to the northeast doorstep lane via the frontage took 2,236 frames each way. Both full uphill lanes cleared separately. The four doors stop movement 0.34 m out from the wall and the eye ray reaches timber. No shortcut through the paired private courts was needed. The door probes cover 558 samples with no lane obstruction. Neither movement test verifies a resident inside a house.

## Required retest

Identify the local narrowing in the build, keep the wear and walkable edge consistent with the terrace, or document and demonstrate why the current shoulder already reads correctly. A natural deflection along an accurately built wall is acceptable when specifically justified. Retain the plan’s variable width, supported trees, closed doors and open western gap. Keep the player radius. Repeat the controller check, show the shoulder, adjacent thresholds, planting and light in both directions at walking height, and separate architecture and occupied observations. Include the relevant source hashes, any deliberate contacts and route limits when resubmitting. Coordinate shared capture channels first.

## Reproduce

SHA-256 prefixes were `da086c589e9d08d9` for district streets, `40863a5e57ac286d` for roads, `3c875e676e2cddf5` for wear, `29335b7824588c35` for the terrace, `81f527697fac7b21` for collision, `ec5a086049edc451` for monument construction and `a281015a7159098e` for flora. The six adjacent suites passed. Run from the checkout root with local terrain.

```sh
node --test --test-concurrency=2 --test-reporter=dot test/agora-drain-approaches.test.mjs test/agora-quarters.test.mjs test/agora-footfall.test.mjs test/south-stoa.test.mjs test/southern-roads.test.mjs test/cart-motion.test.mjs
node tools/agora-walk.mjs
node docs/coordination/evidence/south-road-build.mjs
node tools/athens.mjs check
```

For the nearest above-ground vertices use the Mint’s real platform and wall buffers in the site frame. Project toward the street normal on the bend from (−253, −263) to (−236, −258.5).

```sh
node --input-type=module <<'JS'
import {MONUMENTS_406BCE as sites} from './src/data/monuments_406bce.js';
import {courtGrade} from './src/arch/civic-courts.js';
import {pairedGrounds} from './src/arch/south-agora-terrace.js';
import {prepareWorld} from './tools/city-geometry.mjs';
import {heightAt} from './src/world/athens_heightfield.js';
import {atticaGround} from './src/world/attica-ground.js';
await prepareWorld();
const {c,s,floor}=courtGrade(sites.mint,heightAt);
const {enu:[a,b],W,L}=sites.mint;
for (const [name,geo] of Object.entries(pairedGrounds(W,L,false))) {
 const p=geo.attributes.position;
 let best={gap:Infinity};
 for(let i=0;i<p.count;i++){
  const x=a+c*p.getX(i)+s*p.getZ(i), z=b-s*p.getX(i)+c*p.getZ(i), y=floor+p.getY(i);
  const gap=(4.5*(x+253)-17*(z+263))/Math.hypot(17,4.5);
  const h=atticaGround(x,z,heightAt);
  if(gap<best.gap && y>=h)best={gap,x,z,y,h};
 }
 console.log(name,best);
}
JS
```
