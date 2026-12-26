# F085 · South Road plan review

18 December 2026 UTC · city-life · independent [construction review](CRITICS.md#construction) of roads-survey’s `roads-f085/plan` · revision `a382f7e62df3c369258322e07ae7a5c415c3caf655387962602331adcbab45b3`

**Pass the street plan for summer 406 BCE. Hold the built eastern shoulder for correction or an explicit local section.** The shop frontage takes the proposed 6 m road, both uphill lanes meet it and the western end avoids a fictitious crossing. The Mint corner occupies part of the nominal eastern margin beyond that frontage. A six-metre average permits local narrowing. A claim of a continuously usable six-metre strip would fail here.

[Measured plan at the Mint](visuals/south-road-plan-mint-20261218.png) · [prior location decision](SOUTH-ROAD-R0039.md) · [street controls](../../data/survey/roads.json) · [Agora controls](../../data/survey/agora.json) · [street evidence](../ROAD_EVIDENCE.md)

## What the evidence supports

- **Surviving relationships.** [Ficuciello §2.59, pp. 187–190, figs. 57–59, n. 953](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=189) supports 6–7 m by the workshops and private blocks uphill south of the civic edge. [Thompson 1959, pp. 98–102, pls. 16–17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10) describes the flanking lanes and four-house block. Side access suits the block. Door-by-door operation in 406 remains uncertain.
- **Section and phase.** [Thompson 1968, pp. 44–46, 56–58](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=22) records variable gravel sections roughly 5–10 m across, averaging 6 m. Keep local clay and gravel, allowing for limited raised edges in the west. No continuous paved footway, later regularization, poros side channel, stair flights or late encroachment. [Young, pp. 150–151](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=16) discusses the wider route. The later bridge width does not establish a crossing in 406.
- **Restored alignment.** [Shear, fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3) is a restored plan around 400 BCE. The nine matching controls of `roads-f085` and `agora-south-road` are fitted, with 14 m estimated uncertainty. The [model](../../src/city/district-streets.js) runs from X/Z −388, −284 to −221.8, −258. Keep the western gap to Piraeus Street and treat the eastern continuation, turns, exact gravel limits and 3.25 m western track as estimates. The latter marks a track within a possible passage, without resolving its architectural width.

## Contact, access and grade

In the stoa frame the axis follows v = 13, leaving 2.555 m from the stoa body to the northern nominal margin. The [house block](../../src/city/areopagus-block.js) begins at v = 17, 1 m beyond the southern margin. Two 3 m lanes join at u = −22.5 and +2.5. At the four closed entrances the floors stand 0.646, 0.429, 0.873 and 0.403 m above their adjacent lane axes in NW, NE, SW and SE order. These are model height differences. Verify the actual steps and landings separately before accepting any doorway.

Across 3,400 samples the 169.745 m road rises overall from 62.269 to 72.343 m with a low control of 62.029 m near the western return. Peak longitudinal grades were 16.88% on South Road, 7.05% on the return, 32.50% east and 35.35% west on the two steep domestic lanes. These describe the model terrain. Runoff can descend the side lanes toward the road, then toward the low western turn. The return falls to 58.653 m. An exact fifth-century outfall remains unknown. No channel or connection to the Great Drain is warranted. Nearest axis separation from the drain is 9.756 m. The current wear mask was zero at both earlier contacts and all 32,760 coping samples.

**Build handoff.** The [Mint](../../src/data/monuments_406bce.js) has uncertain dating around 406–400. On the fitted segment from (−253, −263) to (−236, −258.5) the closest Mint collider corner (−246.504, −264.191) is 2.813528 m from the axis. A walker of radius 0.38 m at 2.60 m on the north side contacts `monument:mint` over approximately 1.198 m. A 2.40 m offset clears this corner. All four axes and the other margins sampled clear both ways. Align the actual local wear limit and walkable edge with the [terrace](../../src/arch/south-agora-terrace.js) or refit the bend in agreement with survey. Preserve the capsule radius, uncertainty and both frontage lanes. Recheck both sides on foot in motion, including the terrace, slope breaks, closed thresholds and drain. This static plan review grants no build, occupancy or visual acceptance.

## Reproduction

SHA-256 prefixes were `da086c589e9d08d9` for district streets, `9cdc8373519c6304` for 5,292 residential traces, `80fa055a13ae18c4` for monuments and `6e183f58a1c31555` for the block. Both register checks succeeded. The six test files passed all 46 tests. Run from the checkout root. The second block samples static capsule responses in both directions at 5 cm intervals, then measures the Mint boundary every millimetre along the bend.

```sh
node tools/athens.mjs check
node tools/reconstruct.mjs check
node --test --test-concurrency=2 --test-reporter=dot test/agora-drain-approaches.test.mjs test/agora-drain.test.mjs test/agora-quarters.test.mjs test/south-stoa.test.mjs test/reconstruction.test.mjs test/peiraic-street.test.mjs
```

```sh
node --input-type=module <<'JS'
import {prepareWorld} from './tools/city-geometry.mjs';
import {districtStreets} from './src/city/district-streets.js';
import {northBases,northHouses,housePoint} from './src/city/areopagus-block.js';
import {quarterApproaches} from './src/city/agora-layout.js';
import {densifyPolyline} from './src/city/road-sections.js';
import {residentialPaths} from './src/city/residential-paths.js';
import {atticaGround} from './src/world/attica-ground.js';
import {drawApproaches,planSpan,originX,originZ} from './src/city/house-approaches.js';
import {distToPolylineWithTangent} from './src/city/athens_master_plan.js';
import {openDrain} from './src/world/agora-drain.js';
const {world}=await prepareWorld();
const ground=(x,z)=>atticaGround(x,z);
for(const {id,width,pts} of districtStreets.slice(0,4)){
 const p=densifyPolyline(pts,.05), heights=pts.map(([x,z])=>ground(x,z));
 const [mx,L]=p.reduce(([m,l],[x,z],i)=>{if(!i)return [m,l];const [a,b]=p[i-1],d=Math.hypot(a-x,b-z);return [Math.max(m,d>1e-8?Math.abs(ground(a,b)-ground(x,z))/d:0),l+d]},[0,0]);
 console.log(id,width,'pts',p.length,'length',L,'peak',mx,'y',heights.map(h=>h.toFixed(3)),'drain',Math.min(...p.map(([x,z])=>distToPolylineWithTangent(x,z,openDrain.pts).dist)));
 for(const d of [0,-width*.5+.4,width*.5-.4]){const contacts={};for(const seq of [p,p.toReversed()])for(let j=1;j<seq.length;j++){
 const [x,z]=seq[j],[a,b]=seq[j-1],l=Math.hypot(x-a,z-b);if(!l)continue;
 const u=x-(z-b)*d/l,v=z+(x-a)*d/l;
 const hit=world.resolveCapsule(u,v,ground(u,v),.38,1.72);
 if(hit.hitCount){contacts[hit.hitTag]??={coord:[u,v],count:0};contacts[hit.hitTag].count++}
 }console.log('offset',d,JSON.stringify(contacts).slice(0,550))}
}
for(const [i,{id,floorY,west}] of northBases(ground).entries()){
const {door}=northHouses[i];const [x,z]=housePoint(west?0:22,door),[u,v]=housePoint(west?-1.5:23.5,door);
console.log(id,x,z,'floor above edge',floorY-ground(x,z),'lane below',floorY-ground(u,v));}
const n=3072,b=new Uint8Array(n*n*2);drawApproaches(b,n,planSpan,originX,originZ,[],[],[],[...districtStreets,...quarterApproaches,...residentialPaths]);const wear=(x,z)=>b[(Math.floor((x-originX)*n/planSpan)+n*Math.floor((z-originZ)*n/planSpan))*2+1];
let samples=0,wet=0;for(let z=-296;z<=-270;z+=.05)for(let d=-1.56;d<=1.56;d+=.05){samples++;if(wear(-395+(z+260)*10/85+d,z)>0)wet++}
console.log({paths:residentialPaths.length,samples,wet,former:[wear(-398.555,-290.220),wear(-397.901,-284.659)]});
const south=districtStreets.find(s=>s.id==='south_road');
const mint=[...new Set([...world.grid.values()].flat())].filter(b=>b.tag==='monument:mint');
const [x,z]=south.pts[6],[u,v]=south.pts[7],L=Math.hypot(u-x,v-z),c=(u-x)/L,s=(v-z)/L;
function gap(p,q){return Math.min(...mint.map(b=>Math.hypot(Math.max(0,Math.abs(b.cosR*(p-b.cx)-b.sinR*(q-b.cz))-b.halfW),Math.max(0,Math.abs(b.sinR*(p-b.cx)+b.cosR*(q-b.cz))-b.halfD))))}
let min={gap:Infinity};
const count=[2.4,2.6].map(offset=>({offset,hits:0}));
for(let i=0;i<=Math.floor(L*1000);i++){
const p=x+i*.001*c,q=z+i*.001*s;
if(gap(p,q)<min.gap)min={p,q,gap:gap(p,q)};
for(const row of count){
const a=p+s*row.offset,b=q-c*row.offset;
if(gap(a,b)<.38){row.hits++;row.start??=[a,b];row.end=[a,b]}
}}
console.log('min',min,count);
JS
```
