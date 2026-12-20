import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,Raycaster,ShaderLib,Texture,Vector3} from 'three';
import {readFileSync} from 'node:fs';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {buildPropylaea} from '../src/world/athens_monuments.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {treadDepth,stairSurface} from '../src/world/gateway.js';
import {gatewayPlan,gatewayCrosswall,gatewayCeiling,gatewayWings,nikeRail} from '../src/arch/propylaea.js';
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
  const track=site.getObjectByName('monument:approach-stairs-propylaea-chariot-track');
  const {upper,lower,foot,landing}=site.userData.gatewayStairs;
  const steps=site.getObjectByName('monument:approach-stairs-propylaea-sacred-ramp');
  // Both cuts must retain their measured distance from each lip after
  // the builders shear the lower flight and concatenate the backing stones.
  const finish=createGLFinishes({textures:{marble:new Texture()}});
  for(const mesh of [steps,track]){
    const {position:p,stepProfile:chart}=mesh.geometry.attributes;
    const rows=new Set(),depths=new Set();
    assert.equal(chart.count,p.count);
    assert.ok(chart.array.every(Number.isFinite));
    let neutral=0;
    for(let i=0;i<chart.count;i++){
      if(!chart.getZ(i)){neutral++;continue}
      if(Math.abs(chart.getX(i))>.021||Math.abs(chart.getY(i))>.021)continue;
      assert.ok(Math.abs(chart.getW(i)-p.getX(i))<.00001);
      rows.add((p.getY(i)+chart.getY(i)).toFixed(3));
      depths.add(chart.getZ(i).toFixed(3));
    }
    assert.equal(rows.size,upper.rows.length+lower.rows.length+foot.rows.length);
    assert.deepEqual([...depths],[upper,lower,foot].map(f=>f.depth.toFixed(3)));
    assert.equal(neutral>0,mesh===steps);
    const shader={...ShaderLib.standard,uniforms:{}};
    finish.convert(mesh.material,mesh).onBeforeCompile(shader);
    assert.match(shader.vertexShader,/position.y\+stepProfile.y/);
    assert.match(shader.fragmentShader,/#define AF_TREAD/);
    assert.match(shader.fragmentShader,/float afPores\(vec2 q\)/);
  }
  finish.dispose();
  function stoneAt(x,y,z){
    ray.set(new Vector3(x,y,z).applyMatrix4(site.matrixWorld),new Vector3(0,-1,0));
    const [hit]=ray.intersectObject(steps);
    assert.ok(hit,'open paving at '+[x,z]);
    return hit.point.y-site.position.y;
  }
  // Check the former 5–14 cm gaps between and beyond the stones, and
  // the recessed bed of the new joints, against the actual walking plane.
  for(const z of [28.86,29.6,30.336,30.4,31.2,31.94,31.998]){
    for(const x of [-7.01,-5.15,-3.1,-1.05,0,1,3.025,5.05,7.01]){
      const h=stoneAt(x,landing+.21,z);
      assert.ok(Math.abs(h-landing)<.009,'crest joint at '+[x,z,h]);
    }
  }
  for(const x of [0,upper.width/7]){
    const h=[29.6,31.2].map(z=>stoneAt(x,landing+.21,z)-landing);
    assert.ok(x===0?h[0]-h[1]>.007:h[1]-h[0]>.007,'staggered joints');
  }
  const wall=site.getObjectByName('propylaea:sacred-ramp-analemma');
  for(const x of [-4,0,1,4]){
    ray.set(new Vector3(x,landing+.2,lower.from+.04).applyMatrix4(site.matrixWorld),new Vector3(0,-1,0));
    const [hit]=ray.intersectObjects([steps,track,wall]);
    assert.equal(hit.object===wall,false,'foundation clear of first tread');
  }
  const bronzes=site.children.filter(m=>Math.abs(m.position.x)===7.6&&m.position.z===31.4);
  assert.equal(bronzes.length,2);
  for(const bronze of bronzes){
    const p=bronze.geometry.attributes.position;
    const {x:cx,z:cz}=bronze.position;
    const crown=landing+.92+1.78;
    // The new bearing is recessed on all four sides, with the full
    // outline of each bronze at least 10 cm inside its edges.
    for(const side of [-1,1]){
      for(const [dx,dz] of [[side*.61,0],[0,side*.54]])
        assert.ok(Math.abs(stoneAt(cx+dx,crown+.1,cz+dz)-(crown-.136))<.001);
    }
    let contacts=0;
    for(let i=0;i<p.count;i++){
      const point=new Vector3().fromBufferAttribute(p,i).applyMatrix4(bronze.matrix);
      if(point.y>crown+.007)continue;
      assert.ok(Math.abs(point.x-cx)<.475&&Math.abs(point.z-cz)<.38);
      assert.ok(Math.abs(stoneAt(point.x,crown+.1,point.z)-crown)<.001);
      contacts++;
    }
    assert.ok(contacts>=2);
    for(const side of [-1,1]){
      let sole=new Vector3(0,Infinity,0);
      for(let i=0;i<p.count;i++){
        const x=p.getX(i)*side;
        if(x>.05&&x<.28&&p.getY(i)<sole.y)sole.fromBufferAttribute(p,i);
      }
      sole.applyMatrix4(bronze.matrix);
      const inset=stoneAt(sole.x,sole.y+.1,sole.z)-sole.y;
      assert.ok(inset>=0&&inset<.014,'bronze sits on crown '+[side,inset]);
    }
  }
  for(const flight of [upper,lower,foot]){
    const {track:half,rows,from}=flight;
    for(const [i,y] of rows.entries()){
      if(i>0)assert.ok(rows[i-1]-y<=.19001&&rows[i-1]>y,'rise at '+[i,from]);
      for(const x of [-.82,0,.79]){
        const z=from+(i+.5)*treadDepth(flight,x*half);
        ray.set(new Vector3(x*half,y+.1,z).applyMatrix4(site.matrixWorld),new Vector3(0,-1,0));
        const [hit]=ray.intersectObject(track);
        assert.ok(Math.abs(hit.point.y-site.position.y-y-.01)<1e-5,'clear centre tread at '+[i,x]);
      }
    }
  }
  // Sample the actual terrain triangles, including the lateral grade
  // across the path. The old flight ended above a metre of open air.
  const core=buildAtticaCoreGeometry();
  const ground=terrainSurface(core.attributes.position,heightAt);
  const last=foot.rows.at(-1);
  assert.ok(Math.abs(lower.rows.at(-1)-foot.rows[0])<=.19001);
  for(let j=-12;j<=12;j++){
    const x=j*.5,d=treadDepth(foot,x),z=foot.from+d*foot.rows.length;
    const mat=Math.abs(x)<foot.track?track:steps;
    const crown=last+(mat===track?.01:0);
    assert.ok(d>=.27&&d<=.34);
    for(let i=0;i<foot.rows.length;i++){
      const pt=new Vector3(x,0,foot.from+d*(i+.5)).applyMatrix4(site.matrixWorld);
      const h=stairSurface(site.userData.gatewayStairs,pt.x,pt.z);
      const physical=ground(pt.x,pt.z);
      assert.ok(physical<h,'clear of earth at '+[i,x,physical,h]);
      assert.ok(Math.abs(floor(pt.x,pt.z)-h)<.001,'contact at '+[i,x,h,floor(pt.x,pt.z)]);
    }
    const pt=new Vector3(x,last+.3,z-d*.5).applyMatrix4(site.matrixWorld);
    ray.set(pt,new Vector3(0,-1,0));
    const [hit]=ray.intersectObject(mat);
    assert.ok(Math.abs(hit.point.y-site.position.y-crown)<.01,'last stone at '+[x,z]);
    const edge=new Vector3(x,0,z+.04).applyMatrix4(site.matrixWorld);
    const drop=hit.point.y-ground(edge.x,edge.z);
    assert.ok(drop>=0&&drop<=.191,'final rise at '+[x,z,drop]);
  }
  core.dispose();
  for(const z of p.ionic)for(const x of [-p.axis,p.axis])for(const v of [-.68,.68]){
    ray.set(new Vector3(x,3,z+v).applyMatrix4(site.matrixWorld),new Vector3(0,-1,0));
    const [hit]=ray.intersectObject(pavement);
    assert.ok(Math.abs(hit.point.y-site.position.y)<.01,'stairs clear Ionic bases');
  }
});

test('the Way and the ring cross the gateway on stone treads with the parapets solid either side',async()=>{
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
  const junctions=site.getObjectByName('monument:approach-stairs-propylaea-junctions');
  const coping=site.getObjectByName('propylaea:western-parapets');
  assert.equal(coping.userData.walkable,false);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,60);
  for(const id of ['panathenaic_way','peripatos']){
    const road=ANCIENT_ROADS.find(r=>r.id===id);
    const [[a,b],[u,v]]=road.pts.slice(-2);
    const len=Math.hypot(u-a,v-b),dx=(u-a)/len,dz=(v-b)/len;
    let contacts=0;
    for(const offset of [-.9,-.45,0,.45,.9]){
      let last;
      for(let s=.01;s<len;s+=.04){
        const x=a+s*dx-offset*dz,z=b+s*dz+offset*dx,y=floor(x,z);
        const touched=world.resolveCapsule(x,z,y,.42,1.78);
        assert.equal(touched.hitCount,0,id+' blocked by '+touched.hitTag+' at '+[x,z]);
        if(last!==undefined)assert.ok(Math.abs(y-last)<.215,id+' jump at '+[x,z,last,y]);
        last=y;
        if(offset||y-heightAt(x,z)<.35)continue;
        ray.ray.origin.set(x,160,z);
        const [hit]=ray.intersectObject(junctions,false);
        if(!hit||hit.point.y<heightAt(x,z)+.32)continue;
        assert.ok(Math.abs(hit.point.y-y)<.018,'unseated tread at '+[x,z,y,hit.point.y]);
        contacts++;
      }
    }
    assert.ok(contacts>50,id+' uses the junction');
  }
  // The original inward and outward lanes still have masonry between
  // the openings. Standing on the backing must not bypass that barrier.
  for(const [u,v] of [[-6.62,39],[-6.62,54],[6.62,61]]){
    const {x,z}=new Vector3(u,0,v).applyMatrix4(site.matrixWorld);
    const y=floor(x,z);
    ray.ray.origin.set(x,160,z);
    const [hit]=ray.intersectObject(coping,false);
    assert.ok(hit.point.y>y+.35);
    assert.equal(world.resolveCapsule(x,z,y,.25,1.78).hitTag,'propylaea:parapet');
  }
});
