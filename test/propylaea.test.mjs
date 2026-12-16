import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,Raycaster,Vector3} from 'three';
import {readFileSync} from 'node:fs';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {buildPropylaea} from '../src/world/athens_monuments.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {gatewayPlan,gatewayCrosswall,gatewayCeiling,gatewayWings,nikeRail} from '../src/arch/propylaea.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';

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

test('recessed star lids are seen from below between 21 west and 10 east marble beams',()=>{
  const {m,beams,panels}=gatewayCeiling(p);
  assert.deepEqual([0,1,2,3].map(i=>beams.filter(b=>b.aisle===i).length),[7,7,7,10]);
  for(const b of beams)assert.ok(Math.abs(b.length-(b.aisle===1?5.47:6.45))<1e-6);
  const ceiling=Object.fromEntries(Object.entries(m).map(([k,v])=>[k,new Mesh(v.geometry())]));
  for(const east of [true,false]){
    const panel=panels.find(t=>(t.z<p.z)===east&&Math.abs(t.x)<1);
    const up=new Raycaster(new Vector3(panel.x+.009,2,panel.z+.002),new Vector3(0,1,0));
    const [star,field]=up.intersectObjects(Object.values(ceiling));
    assert.equal(star.object,ceiling.stars);
    assert.equal(field.object,ceiling.blue);
    assert.ok(star.point.y>panel.y+.1&&field.point.y>star.point.y);
  }
});

test('a full chamber, two real windows and an off-axis door belong to the north porch alone',()=>{
  const w=p.wing,{m,roofPlans}=gatewayWings(p);
  const wall=new Mesh(m.stone.geometry());
  const blocked=(z,y)=>new Raycaster(new Vector3(-11,y,z),new Vector3(-1,0,0),0,8).intersectObject(wall).length>0;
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
  assert.equal(route.intersectObject(wall).length,0);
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
      assert.ok(Math.abs(y-h)<.24,'wing step at '+[x,z,y,h]);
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
  for(const z of p.ionic)for(const x of [-p.axis,p.axis])for(const v of [-.68,.68]){
    ray.set(new Vector3(x,3,z+v).applyMatrix4(site.matrixWorld),new Vector3(0,-1,0));
    const [hit]=ray.intersectObject(pavement);
    assert.ok(Math.abs(hit.point.y-site.position.y)<.01,'stairs clear Ionic bases');
  }
});
