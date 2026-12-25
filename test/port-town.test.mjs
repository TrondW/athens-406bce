import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {basinSurface} from '../src/world/athens_terrain_mesh.js';
import {coastDistance,ATTIC_CHANNELS} from '../src/geo/attic-coast.js';
import {PORT_FEATURES,portSurface,portObstacles} from '../src/geo/port-layout.js';
import {portTown,townObstacles,townRuns,toGrid,PORT_CIRCUIT} from '../src/geo/port-town.js';
import {quayPlan} from '../src/geo/port-quay.js';
import {portFleet,fleetObstacles} from '../src/geo/port-fleet.js';
import {portPeople,PORT_DISTRICTS} from '../src/geo/port-people.js';
import {circuitPlan,doorGoods} from '../src/world/port-town-model.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {portBeasts} from '../src/world/port-animals.js';
import {porterPosts,portStreets} from '../src/living/folk-stages.js';
import {quayObstacles} from '../src/geo/port-quay.js';
import {createTownLife,streetNet} from '../src/living/folk-life.js';

const {fetch}=globalThis;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=fetch}
const world=new AthensCollisionWorld();
portObstacles(world);townObstacles(world);fleetObstacles(world);
const floor=(x,z)=>portSurface(x,z,basinSurface)??basinSurface(x,z);

test('the grid of Hippodamos has dry plots on one bearing, and nothing stands in its streets',()=>{
  const {plots,streets}=portTown();
  assert.ok(plots.length>2500&&plots.length<4000);
  for(const p of plots){
    assert.ok(coastDistance(...p.at)>30&&basinSurface(...p.at)>1);
    assert.ok(p.width>7.5&&p.width<13.7);
    const [i]=toGrid(...p.at);
    assert.ok(Math.abs(i-p.street)>5&&Math.abs(i-p.street)<9);
  }
  let steps=0;
  for(const s of townRuns())for(let t=2;t<s.length;t+=6)for(const side of [0,s.width/2-.6,.6-s.width/2]){
    const x=s.origin[0]+s.u[0]*t-s.u[1]*side,z=s.origin[1]+s.u[1]*t+s.u[0]*side,y=floor(x,z);
    const hit=world.resolveCapsule(x,z,y,.4);
    assert.equal(hit.hitTag,null,`${s.id} ${x},${z}`);
    steps++;
  }
  assert.ok(steps>10000&&streets.length>500);
});

test('no jar or bench by a harbour door stands in the steps up to it',()=>{
  const goods=doorGoods(basinSurface),kinds=new Set(goods.map(g=>g.kind));
  assert.ok(goods.length>600&&kinds.size>=14,`${goods.length} sets of ${kinds.size} kinds`);
  for(const g of goods)for(const [a,b] of g.flights)assert.ok(g.u+g.half<=a||g.u-g.half>=b,`${g.kind} at ${g.x.toFixed(1)}, ${g.z.toFixed(1)}`);
});
test('ship-sheds number over two hundred and their ships ride clear of the fairways',()=>{
  const slips=port=>PORT_FEATURES.filter(f=>f.kind==='shipsheds'&&f.port===port).reduce((n,f)=>n+f.count,0);
  // No more than the dockyard lists of the following century.
  assert.ok(slips('zea')>100&&slips('zea')<=196);
  assert.ok(slips('mounichia')>40&&slips('mounichia')<=82);
  assert.ok(slips('kantharos')>30&&slips('kantharos')<=94);
  for(const f of PORT_FEATURES)if(f.kind==='shipsheds')assert.equal(f.count%2,0);
  const draft={trireme:1,merchant:1.4,boat:.45},half={trireme:17.7,merchant:9.7,boat:4};
  for(const {type,at:[x,z],yaw} of portFleet()){
    for(const k of [-1,0,1])assert.ok(basinSurface(x+k*half[type]*Math.sin(yaw),z+k*half[type]*Math.cos(yaw))<-draft[type],type+' aground at '+[x,z]);
    for(const pts of Object.values(ATTIC_CHANNELS))for(const p of pts)assert.ok(Math.hypot(p[0]-x,p[1]-z)>22);
  }
});

test('people stand on open ground, and the circuit joins the gates to the moles on land',()=>{
  const people=portPeople();
  let blocked=0;
  for(const p of people){
    if(p.kind==='walker'){
      // A clear path from end to end, over dry land or a jetty.
      const {pts}=p.pre.road;
      for(let i=1;i<pts.length;i++)for(let k=0;k<=20;k++){
        const x=pts[i-1][0]+(pts[i][0]-pts[i-1][0])*k/20,z=pts[i-1][1]+(pts[i][1]-pts[i-1][1])*k/20;
        const hit=world.resolveCapsule(x,z,floor(x,z),.2).hitTag;
        assert.equal(hit,null,p.pre.road.id+' '+[x,z]);
        assert.ok(floor(x,z)>1.4,p.pre.road.id);
      }
      continue;
    }
    assert.ok(PORT_DISTRICTS.includes(p.explicitDistrict));
    assert.ok(coastDistance(p.x,p.z)>-13);
    const hit=world.resolveCapsule(p.x,p.z,floor(p.x,p.z),.2).hitTag;
    if(hit)blocked++;
  }
  assert.equal(blocked,0);
  assert.ok(people.length>300&&people.length<1000);
  assert.ok(quayPlan().every(g=>g.y===1.6));
  const {walls,towers}=circuitPlan(basinSurface);
  assert.ok(towers.length>70&&walls.length>800);
  for(const c of PORT_CIRCUIT)for(const p of c.pts)assert.ok(coastDistance(...p)>=-3,c.id+' '+p);
});

const quays=new AthensCollisionWorld();portObstacles(quays);townObstacles(quays);fleetObstacles(quays);quayObstacles(quays);
test('the porters of the Emporion have their loads on their own shoulders, and nobody sees one come or go',()=>{
  const clip=(seconds,loop=false)=>({seconds,loop,frames:30,row:0}),clips={walk:clip(1.2,true),shoulder:clip(1.2,true),hip:clip(8),restLoad:clip(6),idle:clip(9),stand:clip(9)};
  const folk={kin:{index:{},people:[]},report:{man_a:{skin:[.6,.3,.2]},woman_a:{skin:[.5,.25,.12]}},sexes:{men:{clips,speed:1.01},women:{clips,speed:1.21}},part:n=>({n}),thing:n=>({n})};
  const posts=porterPosts();assert.ok(posts.length>=14,posts.length);
  for(const f of PORT_FEATURES.filter(f=>f.kind==='quay')){
    const eye={x:f.shore[0],y:3.2,z:f.shore[1]},look={x:-1,z:0};
    const life=createTownLife(folk,{net:streetNet([{id:'far',width:4,pts:[[5000,0],[5020,0]]}]),posts,collision:quays,ground:floor,hour:()=>10,player:()=>eye,camera:()=>look});
    life.update(1/60);assert.ok(life.people.length>=4,f.id+' '+life.people.length);
    const load=p=>p.things.map(t=>t.n).find(n=>/^(sack|amphora)$/.test(n))??null,was=new Map(),met=new Set();let laden=0,free=0,changed=0;
    for(let i=0;i<60*150;i++){
      if(i%1800===900)look.x=-look.x;
      const before=life.people.map(p=>[p,p.x,p.z]);life.update(1/60);
      for(const [p,x,z] of before){
        assert.ok(Math.hypot(p.x-x,p.z-z)<.06,'no jump');
        const l=load(p);if(was.has(p)&&was.get(p)!==l){changed++;p.changed=i;const dx=p.x-eye.x,dz=p.z-eye.z,d=Math.hypot(dx,dz);assert.ok(d>40||d>5&&(dx*look.x+dz*look.z)/d<=.42,'changed in sight')}was.set(p,l);
        // Out of sight he may still be lowering his arms.
        if(i-(p.changed??0)>180&&p.mix===0&&!p.next&&!p.act.startsWith('stand'))assert.equal(/shoulder|restLoad/.test(p.act),!!l,p.act+' '+l);
        if(p.speed>.3)l?laden++:free++;
        if(i%15===0){assert.equal(quays.resolveCapsule(p.x,p.z,p.y,.2).hitTag,null,f.id+' '+[p.x,p.z]);assert.ok(Math.abs(p.y-1.6)<.06,'on the boards');for(const o of life.people)if(o!==p)assert.ok(Math.hypot(o.x-p.x,o.z-p.z)>.5,'two in one place');met.add(p)}
      }
    }
    assert.ok(laden>2000&&free>300&&changed>2,`${f.id} ${laden} ${free} ${changed}`);
  }
});
test('the animals of Piraeus have room, a floor under them and stay off the porters’ way',()=>{
  const all=portBeasts(),ok=all.filter(([,x,z])=>!quays.resolveCapsule(x,z,floor(x,z),.6,1.2).hitCount),n={};
  for(const [id] of ok)n[id]=(n[id]??0)+1;
  assert.ok(ok.length>all.length*.96);for(const k of ['dog_standing','dog_resting','donkey_laden','cat_resting','pigeon_perched'])assert.ok(n[k]>=3,k+' '+n[k]);
  for(const [id,x,z] of all)assert.ok(floor(x,z)>1.2,id+' '+[x,z]);
});
