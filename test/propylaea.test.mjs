import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,Raycaster,ShaderLib,Texture,Vector3} from 'three';
import {readFileSync} from 'node:fs';
import {forecourt,rampPoint} from '../src/world/way-grading.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {buildPropylaea} from '../src/world/athens_monuments.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {treadDepth,stairSurface} from '../src/world/gateway.js';
import {gatewayPlan,gatewayCrosswall,gatewayCeiling,gatewayOrder,gatewayWings,nikeRail} from '../src/arch/propylaea.js';
import {gatewayCoffers} from '../src/arch/monument-bands.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

const p=gatewayPlan();
test('the gateway has a higher central opening and three Ionic pairs in the deeper western hall',()=>{
  assert.equal(p.openings.length,5);
  assert.equal(p.facades.length,6);
  assert.equal(p.ionic.length,3);
  assert.ok(p.z<0&&p.ionic.every(z=>z>p.z+p.depth/2+1&&z<8));
  const wall=new Mesh(gatewayCrosswall(p));
  const blocked=(x,y)=>new Raycaster(new Vector3(x,y,0),new Vector3(0,0,-1),0,6).intersectObject(wall).length>0;
  for(const {x,w,h} of p.openings){
    assert.equal(blocked(x,1.68),false);
    assert.equal(blocked(x,h-.1),false);
    assert.equal(blocked(x,h+.1),true);
    for(const s of [-1,1]){
      assert.equal(blocked(x+s*(w/2-.05),1.68),false);
      assert.equal(blocked(x+s*(w/2+.05),1.68),true);
    }
  }
  for(const {x,h,w} of p.openings)if(x!==0){
    assert.ok(h<p.openings[2].h&&w<p.openings[2].w);
  }
});

test('the five door axes are walkable across both porticoes and each pier blocks passage',()=>{
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  const spec=MONUMENTS_406BCE.propylaea,a=bearingToRotY(spec.bearingDeg);
  const cs=[...new Set([...world.grid.values()].flat())].filter(c=>c.tag==='monument:propylaea-pier');
  assert.equal(cs.length,6);
  const contact=(x,z)=>world.resolveCapsule(spec.enu[0]+Math.cos(a)*x+Math.sin(a)*z,
    spec.enu[1]-Math.sin(a)*x+Math.cos(a)*z,cs[0].minY+3).hitTag;
  for(const {x} of p.openings){
    for(let z=-9.5;z<=9.5;z+=.1)assert.equal(contact(x,z),null,'axis '+[x,z]);
  }
  for(const {x} of p.piers)assert.equal(contact(x,p.z),'monument:propylaea-pier');
  for(const z of p.ionic)for(const x of [-p.axis,p.axis])assert.equal(contact(x,z),'monument:propylaea-column');
});

test('the Nike parapet rail seats on three slab runs and leaves the stair side open',()=>{
  const rail=new Mesh(nikeRail()),bounds=rail.geometry.boundingBox;
  assert.ok(Math.abs(bounds.min.y-.325)<1e-5);
  const down=(x,z)=>new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0));
  for(const side of [-1,1])assert.ok(down(side*5.6,0).intersectObject(rail).length);
  assert.ok(down(0,-6.5).intersectObject(rail).length);
  assert.equal(down(0,6.5).intersectObject(rail).length,0);
});

test('star lids lie deep in their coffers between 21 west and 10 east marble beams',()=>{
  const ceiling=gatewayCeiling(p),{m,beams,panels}=ceiling;
  assert.deepEqual([0,1,2,3].map(i=>beams.filter(b=>b.aisle===i).length),[7,7,7,10]);
  for(const b of beams)assert.ok(Math.abs(b.length-[6.45,5.47,6.45,7.80][b.aisle])<1e-6);
  // The slabs that close the attic lie above them.
  const stone=Object.values({...m,...gatewayOrder(p).m}).map(v=>new Mesh(v.geometry()));
  for(const view of ['near','far']){
    const carved=gatewayCoffers(ceiling,view);
    // Every aisle and both ends of the gate, without walking through all of them.
    for(const panel of panels.filter((_,i)=>i%29===0)){
      const up=new Raycaster(new Vector3(panel.x+.009,8.2,panel.z+.002),new Vector3(0,1,0));
      const [lid]=up.intersectObjects([carved,...stone]);
      assert.ok(lid?.object===carved,'lid at '+[panel.x,panel.z]);
      assert.ok(lid.point.y>panel.y+(view==='far'?-1e-6:.1)&&lid.point.y<panel.y+.2);
    }
  }
});

test('a full chamber, two real windows and an off-axis door belong to the north porch alone',()=>{
  const w=p.wing,{m,roofPlans}=gatewayWings(p);
  const wall=[m.wall,m.stone].map(k=>new Mesh(k.geometry()));
  const blocked=(z,y)=>new Raycaster(new Vector3(-11,y,z),new Vector3(-1,0,0),0,8).intersectObjects(wall).length>0;
  assert.ok(Math.abs(w.end-w.start-2*w.t-10.73)<1e-6);
  assert.ok(Math.abs(w.far-w.partition-1.5*w.t-9.4)<1e-6);
  assert.ok(roofPlans[0].width>2*roofPlans[1].width);
  assert.notEqual(w.portals[1].z,w.mid);
  for(const a of w.portals){
    assert.equal(blocked(a.z,.8),a.sill>0);
    assert.equal(blocked(a.z,2),false);
    assert.equal(blocked(a.z,a.sill+a.h+.4),true);
    for(const side of [-1,1])assert.equal(blocked(a.z+side*(a.w/2+.1),2),true);
  }
  const route=new Raycaster(new Vector3(12,1.6,w.mid),new Vector3(0,0,1));
  assert.equal(route.intersectObjects(wall).length,0);
});

test('live column seats, ascent to all five doors and approaches to both wings have continuous walking surfaces',async()=>{
  const saved=globalThis.fetch;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=saved}
  const site=offlineMonument(buildPropylaea);
  site.updateMatrixWorld(true);
  const floor=buildAthensCrowds(null,{monuments:site},{people:false}).walkableHeightAt;
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  function sample(x,z){
    const pt=new Vector3(x,0,z).applyMatrix4(site.matrixWorld);
    const y=floor(pt.x,pt.z);
    assert.equal(world.resolveCapsule(pt.x,pt.z,y+1.68).hitTag,null,'collision at '+[x,z]);
    return y-site.position.y;
  }
  for(const {x} of p.openings){
    let y=sample(x,10.6);
    for(let k=211;k>=-316;k--){
      const z=k/20,h=sample(x,z);
      assert.ok(Math.abs(y-h)<.30,'step at '+[x,z,y,h]);
      if(z===p.z)assert.ok(Math.abs(h-p.rise)<.01);
      y=h;
    }
  }
  const checkSegment=(x0,z0,x1,z1)=>{
    let y=sample(x0,z0);
    for(let j=1;j<=100;j++){
      const x=x0+(x1-x0)*j/100,z=z0+(z1-z0)*j/100,h=sample(x,z);
      assert.ok(Math.abs(y-h)<.252,'wing step at '+[x,z,y,h]);
      y=h;
    }
  };
  for(const s of [-1,1])checkSegment(s*6.8,12.89,s*12.35,12.89);
  checkSegment(-12.35,12.89,-12.35,14.91);
  checkSegment(-12.35,14.91,-23,14.91);
  checkSegment(12.35,12.89,12.35,22.1);
  const ionic=site.getObjectByName('propylaea:ionic-aisles');
  assert.equal(ionic.count,6);
  const beams=site.getObjectByName('propylaea:marble-beams').geometry.boundingBox;
  assert.ok(Math.abs(ionic.boundingBox.max.y-beams.min.y)<.001,'capitals meet beams');
  const pavement=site.getObjectByName('propylaea:five-bay-pavement');
  pavement.updateMatrixWorld();
  const ray=new Raycaster();
  // The ramp of 437-432 BCE: one broad even road, without a stair.
  const road=site.getObjectByName('monument:approach-ramp-road'),{ramp}=site.userData.gatewayStairs;
  assert.ok(road.userData.walkable&&road.userData.conjectural);
  assert.ok(ramp.edges[1]-ramp.edges[0]>21,'broader than 21 m (Hollinshead 2015, p. 47)');
  const core=buildAtticaCoreGeometry();
  const ground=terrainSurface(core.attributes.position,heightAt);
  let before;
  for(let v=ramp.from+.3;v<ramp.to-.2;v+=.31){
    const wide=v>ramp.wide,[a,b]=wide?ramp.edges:[-ramp.narrow,ramp.narrow];
    for(const t of [.03,.2,.41,.5,.63,.8,.97]){
      const u=a+(b-a)*t,p=new Vector3(u,0,v).applyMatrix4(site.matrixWorld),h=ramp.height(v);
      ray.set(new Vector3(p.x,h+1,p.z),new Vector3(0,-1,0));
      const [hit]=ray.intersectObject(road);
      assert.ok(Math.abs(hit.point.y-h)<.04,'stone under foot at '+[u,v,hit.point.y,h]);
      assert.ok(Math.abs(floor(p.x,p.z)-h)<.001,'contact at '+[u,v,floor(p.x,p.z),h]);
      if(v>24&&v<82)assert.ok(!(ground(p.x,p.z)>h-.02),'clear of earth at '+[u,v]);
    }
    const h=ramp.height(v);
    if(before)assert.ok(before>h&&before-h<.31*.36,'an even fall at '+v);
    before=h;
  }
  assert.ok(Math.abs(ramp.height(ramp.to)-forecourt.level-.13)<.06,'meets the paving');
  core.dispose();
  for(const z of p.ionic)for(const x of [-p.axis,p.axis])for(const v of [-.68,.68]){
    ray.set(new Vector3(x,3,z+v).applyMatrix4(site.matrixWorld),new Vector3(0,-1,0));
    const [hit]=ray.intersectObject(pavement);
    assert.ok(Math.abs(hit.point.y-site.position.y)<.01,'stairs clear Ionic bases');
  }
});

test('the Way and the ring road meet on one level court at the foot of the ramp',async()=>{
  const saved=globalThis.fetch;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=saved}
  const site=offlineMonument(buildPropylaea);
  const roads=offlineMonument(buildAthensRoadsAndWaterworks);
  const {walkableHeightAt:floor,group}=buildAthensCrowds(null,{roads,monuments:site},{people:false,animals:false});
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps({animals:false});
  world.populateStreetObstacles(group.userData.streetObstacleColliders);
  assert.ok(site.getObjectByName('monument:approach-forecourt').userData.walkable);
  const pts=id=>ANCIENT_ROADS.find(r=>r.id===id).pts,ring=pts('peripatos');
  const {level,u:[a,b],v:[,d]}=forecourt;
  // The paving is level and lies on the ground everywhere.
  for(let u=a+1;u<b-.4;u+=.8)for(let v=85;v<d;v+=.8){
    const [x,z]=rampPoint(u,v);
    assert.ok(Math.abs(floor(x,z)-level-.13)<.02,'uneven court at '+[u,v,floor(x,z)]);
    assert.ok(Math.abs(heightAt(x,z)-level)<.06);
  }
  // Walk every arm on to the court, then up the ramp. Nothing blocks the
  // way, no riser is too tall and no stretch climbs more than three in ten.
  const arms={
    way:[...pts('panathenaic_way').slice(-3),rampPoint(0,88),rampPoint(0,50)],
    south:[...ring.slice(-7,-3),rampPoint(0,88),rampPoint(0,50)],
    north:[ring[1],...ring.slice(-3).reverse(),rampPoint(-14,88),rampPoint(0,88),rampPoint(0,50)],
  };
  for(const [id,line] of Object.entries(arms))for(const offset of id==='way'?[0,1.6]:[-.9,0,.9]){
    let last;
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[p,q]=line[i],l=Math.hypot(p-x,q-z),dx=(p-x)/l,dz=(q-z)/l;
      for(let s=2;s<l;s+=.08){
        const X=x+s*dx-offset*dz,Z=z+s*dz+offset*dx,y=floor(X,Z);
        const touched=world.resolveCapsule(X,Z,y,.42,1.78);
        assert.equal(touched.hitCount,0,id+' blocked by '+touched.hitTag+' at '+[X,Z]);
        if(last!==undefined&&s>2)assert.ok(Math.abs(y-last)<.215,id+' jump at '+[X,Z,last,y]);
        last=y;
        if(i>line.length-3||s+8>l)continue;
        const [e,f]=[heightAt(X,Z),heightAt(X+8*dx,Z+8*dz)];
        assert.ok(Math.abs(f-e)<2.4,id+' too steep at '+[X,Z,f-e]);
        const w=id==='way'?4:1.9,side=heightAt(X-w*dz,Z+w*dx)-heightAt(X+w*dz,Z-w*dx);
        if(s>10&&s+10<l)assert.ok(Math.abs(side)<.3*w,id+' tilts at '+[X,Z,side]);
      }
    }
  }
  // Solid side walls the whole way down.
  const coping=site.getObjectByName('propylaea:western-parapets');
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,60);
  for(const [u,v] of [[-12.36,39],[-12.36,54],[-12.36,66],[9.56,61],[9.56,72]]){
    const {x,z}=new Vector3(u,0,v).applyMatrix4(site.matrixWorld);
    ray.ray.origin.set(x,170,z);
    const [hit]=ray.intersectObject(coping,false);
    assert.ok(hit.point.y>heightAt(x,z)+.35);
    assert.equal(world.resolveCapsule(x,z,floor(x,z),.25,1.78).hitTag,'propylaea:parapet');
  }
});
