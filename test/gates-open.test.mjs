// The game's own walker goes out and in through every gate: the thirteen of the
// city and the two of the Piraeus, from 25 m outside to 25 m inside and back,
// first at a man's width, then at that of the horse led through (.40 m to each
// side, src/game/horse.js). A hand's breadth of play is added to the horse.
import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {StreetWalkerController} from '../src/core/walker_controller.js';
import {ANCIENT_ROADS,HISTORIC_GATES,THEMISTOCLEAN_WALL_RING,dipylonLane,gateOutward,roadTrace} from '../src/city/athens_master_plan.js';
import {gateLife,outworkClearance,outworksPlan} from '../src/city/outworks.js';
import {kerameikosLife} from '../src/city/kerameikos-life.js';
import {gateYard,shelterObstacles} from '../src/city/gate-shelter.js';
import {festivalSolids} from '../src/world/athena-festival.js';
import {PORT_FEATURES} from '../src/geo/port-layout.js';
import {corridors} from '../src/geo/port-roads.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {prepareWorld} from '../tools/city-geometry.mjs';

const REACH=25,ground=(x,z)=>atticaGround(x,z,heightAt);
class Walker extends StreetWalkerController{_bindEvents(){}}
let world;
before(async()=>{
  ({world}=await prepareWorld());
  // What the browser adds after the city: work and trade at the gates.
  const free=outworkClearance(world,ground);kerameikosLife(world,ground,free);
  for(const o of outworksPlan(free)){const y=ground(o.x,o.z);world.addOBB({cx:o.x,cz:o.z,halfW:o.w-.12,halfD:o.d-.12,rotY:o.yaw,minY:y-.6,maxY:y+Math.max(.3,o.h),tag:'outwork:'+o.kind})}
  for(const o of festivalSolids()){const y=ground(o.x,o.z);world.addCylinder({cx:o.x,cz:o.z,radius:o.r,minY:y-.4,maxY:y+o.h,tag:'prop:hanging-pole'})}
});

// The road from the gate, REACH metres one way.
function arm(pts,[x,z],out,sign){
  let best=null;
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[c,d]=pts[i],l=Math.hypot(c-a,d-b),t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/(l*l))),p=[a+(c-a)*t,b+(d-b)*t],q=Math.hypot(p[0]-x,p[1]-z);
    if(!best||q<best.q)best={q,p,i};
  }
  if(best.q>4)return null;
  for(const back of [false,true]){
    const list=back?pts.slice(0,best.i).reverse():pts.slice(best.i),way=[best.p];let left=REACH;
    for(const p of list){const o=way.at(-1),l=Math.hypot(p[0]-o[0],p[1]-o[1]);if(l<.01)continue;const k=Math.min(1,left/l);way.push([o[0]+(p[0]-o[0])*k,o[1]+(p[1]-o[1])*k]);left-=l*k;if(left<.01)break}
    const e=way.at(-1);if(left<.5&&((e[0]-x)*out[0]+(e[1]-z)*out[1])*sign>4)return way;
  }
  return null;
}
function ways(){
  const list=HISTORIC_GATES.map(g=>{
    const at=THEMISTOCLEAN_WALL_RING[g.idx],out=gateOutward(g.id),own=gateLife[g.id].road;
    const roads=[...ANCIENT_ROADS].sort((a,b)=>(b.id===own)-(a.id===own)).map(roadTrace),find=s=>roads.map(p=>arm(p,at,out,s)).find(Boolean);
    // Outside the Koile Gate the street hands over to the road between the Long Walls.
    if(g.id==='koile')roads.push([at,...ANCIENT_ROADS.find(r=>r.id==='piraeus_highway').pts]);
    const outside=find(1),inside=find(-1);assert.ok(outside,g.id+' has no road outside');assert.ok(inside,g.id+' has no road inside');
    return {id:g.id,pts:[...outside.slice().reverse(),...inside.slice(1)]};
  });
  for(const f of PORT_FEATURES)if(f.kind==='gate'){
    const c=Math.cos(f.yaw),s=Math.sin(f.yaw),[x,z]=f.shore,road=corridors[f.id==='asty-gate'?'external':'protected'];
    list.push({id:f.id,pts:[...arm(road,f.shore,[-s,-c],1).reverse(),[x+s*REACH,z+c*REACH]]});
  }
  return list;
}
function stations(pts){
  const out=[];let s=0;
  for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i],l=Math.hypot(c-a,d-b);for(let u=0;u<l;u+=.5)out.push({x:a+(c-a)*u/l,z:b+(d-b)*u/l,tx:(c-a)/l,tz:(d-b)/l,s:s+u});s+=l}
  return out;
}
// Follow the line as a player would, looking a little ahead.
function walk(line,radius){
  const engine={camera:new PerspectiveCamera(),floatingOrigin:{worldToLocalXZ:(x,z)=>[x,z]},setViewMode(){}},a=line[0],e=line.at(-1);
  const man=new Walker(engine,{target:new Vector3()},{collisionWorld:world,getWalkableY:ground,showAvatar:false});
  if(radius)man.playerRadius=radius;man.enterAt(a.x,a.z,Math.atan2(a.x-line[4].x,a.z-line[4].z));man.keys.add('w');
  const hits=new Map();let i=0,stuck=0;
  for(let n=0;n<60*70;n++){
    const p=man.worldPos;while(i<line.length-1&&Math.hypot(line[i].x-p.x,line[i].z-p.z)<1.6)i++;
    if(Math.hypot(e.x-p.x,e.z-p.z)<.8)return null;
    const x=p.x,z=p.z;man._recenterTargetYaw=null;man.yaw=Math.atan2(p.x-line[i].x,p.z-line[i].z);man.update(1/60);
    const c=man.lastCollision;if(c?.hitCount)hits.set(c.hitTag,(hits.get(c.hitTag)??0)+1);
    stuck=Math.hypot(man.worldPos.x-x,man.worldPos.z-z)<.004?stuck+1:0;if(stuck>90)break;
  }
  const p=man.worldPos;return `${p.x.toFixed(1)},${p.z.toFixed(1)}, ${Math.hypot(e.x-p.x,e.z-p.z).toFixed(1)} m short; ${[...hits].map(h=>h.join(' x')).join(', ')||'no solid touched'}`;
}
for(const [who,radius] of [['a man',null],['a led horse',.5]])test(`${who} gets through all fifteen gates, out and in`,()=>{
  const list=ways(),blocked=[];assert.equal(list.length,15);
  for(const {id,pts} of list){
    let line=stations(pts);
    // At the Dipylon one keeps to a side of the pier between the doors.
    if(id==='dipylon'){const mid=THEMISTOCLEAN_WALL_RING[HISTORIC_GATES.find(g=>g.id===id).idx];
      line=line.map((p,i)=>{const from=line.findIndex(q=>Math.hypot(q.x-mid[0],q.z-mid[1])<.3),d=(i-from)*.5,o=dipylonLane(Math.max(0,d),2);return {...p,x:p.x-p.tz*o,z:p.z+p.tx*o}})}
    for(const [way,l] of [['in',line],['out',line.slice().reverse()]]){const why=walk(l,radius);if(why)blocked.push(`${id} ${way}: stops at ${why}`)}
  }
  assert.deepEqual(blocked,[]);
});
