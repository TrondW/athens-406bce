import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Vector3,Raycaster} from 'three';
import {buildPnyxPhase1} from '../src/world/athens_monuments.js';
import {buildPnyx,pnyxPlan} from '../src/arch/pnyx.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {districtFinish} from '../pipeline/district-views.mjs';
import {selectLocation} from '../tools/city-scenes.mjs';

let assembly,walk,ground,p;
const world=new AthensCollisionWorld();
const at=(x,z)=>assembly.localToWorld(new Vector3(x,0,z));
const level=(x,z)=>{
  const q=at(x,z);
  return walk(q.x,q.z)-q.y;
};
const hit=(x,z,y)=>{
  const q=at(x,z);
  return world.resolveCapsule(q.x,q.z,q.y+y).hitTag;
};

before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    p=pnyxPlan(heightAt);
    assembly=offlineMonument(buildPnyxPhase1);
    assembly.updateMatrixWorld(true);
    world.populateMonumentsAndProps();
    walk=buildAthensCrowds(null,{monuments:assembly},{people:false}).walkableHeightAt;
    ground=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  }finally{
    if(fetch===undefined)delete globalThis.fetch;
    else globalThis.fetch=fetch;
  }
});

test('first assembly has a straight central wall and two 11 m returns bending uphill',()=>{
  assert.deepEqual(p.runs.map(r=>r.length),[11,56,11]);
  for(const [i,run] of p.runs.entries()){
    const angle=run.yaw*180/Math.PI;
    assert.ok(Math.abs(angle-(i-1)*60)<.001);
    for(const sign of [-1,1]){
      const [x,z]=p.point(run,sign*run.length/2);
      assert.ok(Math.abs(z-p.edge(x))<.001);
    }
  }
  assert.ok(!assembly.getObjectByName('pnyx:rock-cut-bema'));
  assert.ok(!assembly.getObjectByName('pnyx:bema-tripods'));
  assert.ok(assembly.getObjectByName('pnyx:analemma'));
  assert.equal(hit(0,p.wall,p.ground(0,p.wall)),'monument:pnyx-wall');
});

test('the speaker can approach the low platform from the wings or cross it without a drop',()=>{
  for(const x of [-1.96,-.87,0,.87,1.96]){
    let prev=level(x,5);
    for(let z=5;z<=21.5;z+=.046){
      const y=level(x,z);
      assert.ok(Math.abs(y-prev)<.183,'height change '+(y-prev)+' at '+x+', '+z);
      assert.equal(hit(x,z,y),null);
      prev=y;
    }
  }
  let last=level(-28,17.4);
  for(let x=-28;x<=28;x+=.049){
    const y=level(x,17.4);
    assert.ok(Math.abs(y-last)<.183,'height change at '+x);
    assert.equal(hit(x,17.4,y),null);
    last=y;
  }
  assert.ok(Math.abs(level(0,18.7)-p.floor-2*p.bema.step)<.001);
});

test('wing approaches stay open and audience ground stays free of seating',()=>{
  for(const x of [-31,-28,-15,-9,9,15,28,31]){
    let prev=level(x,3);
    for(let z=3;z<=p.edge(x)-.62;z+=.1){
      const y=level(x,z),q=at(x,z);
      assert.ok(Math.abs(y-prev)<.09);
      assert.equal(hit(x,z,y),null);
      assert.ok(y+q.y-ground(q.x,q.z)>-.016);
      prev=y;
    }
  }
  for(const b of p.benches){
    assert.equal(hit(b.x,b.z,p.floor),'monument:pnyx-bench');
    assert.ok(Math.abs(p.soil(b.x,b.z)-p.floor)<.002);
  }
});

test('trampled fill shares smooth normals without changing the grade, diagonals or retaining edge',()=>{
  const earth=assembly.getObjectByName('pnyx:earth').geometry;
  const {position,normal}=earth.attributes;
  const grid=new Map(),lip=new Set();
  const key=(x,z)=>x+','+z;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),y=position.getY(i);
    const n=new Vector3().fromBufferAttribute(normal,i);
    assert.ok(Math.abs(n.length()-1)<1e-5);
    if(Math.abs(n.y)<1e-6){
      assert.ok(Math.abs(z-p.edge(x))<1e-5);
      if(Math.abs(y-p.soil(x,z))<1e-5)lip.add(key(x,z));
      continue;
    }
    assert.ok(n.y>0);
    assert.ok(Math.abs(y-p.soil(x,z))<1e-5);
    assert.ok(!grid.has(key(x,z)),'split earth normal at '+key(x,z));
    grid.set(key(x,z),i);
  }
  assert.ok(lip.size>100);
  for(const point of lip)assert.ok(grid.has(point),'missing top at '+point);
  // Keep the (0,0) to (1,1) diagonal used to seat the chips.
  const index=earth.index.array;
  let cells=0;
  for(let k=0;k<index.length;k+=6){
    const [a,b,c,d,e,f]=index.subarray(k,k+6);
    if(normal.getY(a)<1e-6)continue;
    assert.equal(a,d);
    assert.equal(c,e);
    assert.equal(position.getX(a),position.getX(b));
    assert.equal(position.getX(c),position.getX(f));
    assert.ok(position.getX(c)>position.getX(a));
    assert.ok(position.getZ(b)>position.getZ(a)&&position.getZ(c)>position.getZ(f));
    cells++;
  }
  assert.ok(cells>4000);
});

test('limestone chips along the central approach are embedded in the fill and leave a clear path',()=>{
  const earth=assembly.getObjectByName('pnyx:earth');
  const chips=assembly.getObjectByName('pnyx:verge-rock').geometry;
  const pos=chips.attributes.position,down=new Vector3(0,-1,0);
  let embedded=0,raised=0;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);
    if(Math.abs(x)>2.2||z<11||z>15.8)continue;
    assert.ok(Math.abs(x)>.86);
    const q=at(x,z);
    q.y+=pos.getY(i)+.08;
    const hit=new Raycaster(q,down,0,.12).intersectObject(earth)[0];
    assert.ok(hit);
    const relief=hit.distance-.08;
    assert.ok(relief>-.016&&relief<.027,'fragment at '+x+', '+z+' is '+relief+' m above the fill');
    if(relief<0)embedded++;
    else raised++;
  }
  assert.ok(embedded>10&&raised>10);
});

test('the light bake and runtime share the same local meshes and the jug stands on the bench',()=>{
  const {mb}=buildPnyx(heightAt);
  for(const [key,batch] of Object.entries(mb)){
    const name={limestone:'analemma',rock:'verge-rock',clay:'pottery',wax:'black-gloss-and-wax'}[key]??key;
    const mesh=assembly.getObjectByName('pnyx:'+name);
    const {position}=mesh.geometry.attributes;
    assert.deepEqual(position.array,batch.P.array,key);
    assert.deepEqual(mesh.geometry.attributes.normal.array,batch.N.array,key);
    assert.ok(position.array.every(Number.isFinite),key);
  }
  const jug=assembly.getObjectByName('pnyx:pottery');
  jug.geometry.computeBoundingBox();
  const bottom=jug.geometry.boundingBox.min.y;
  assert.ok(Math.abs(bottom-p.floor-.469)<.001);
});

test('timber grain follows each of the eleven deck boards and both turned seats',()=>{
  const planks=new Set(),seats=new Set();
  for(const part of ['cedar','worn']){
    const mesh=assembly.getObjectByName('pnyx:'+part);
    assert.ok(mesh.userData.cutBoards);
    assert.equal(mesh.userData.rainFrame,undefined);
    const {attributes:{position:v,normal:n,uv},index}=mesh.geometry;
    for(let j=0;j<index.count;j+=3){
      const a=index.getX(j),b=index.getX(j+1),c=index.getX(j+2);
      if(uv.getX(a)>=-2){
        assert.equal(part,'worn');
        assert.ok(v.getY(a)>p.floor+.46); // writing tablet only
        continue;
      }
      const du=i=>uv.getX(i)-uv.getX(a),dv=i=>uv.getY(i)-uv.getY(a);
      assert.ok(uv.getX(b)<-2&&uv.getX(c)<-2);
      assert.ok(Math.abs(du(b)*dv(c)-du(c)*dv(b))>1e-8,'collapsed grain projection');
      if(n.getY(a)<.999)continue;
      for(const i of [b,c]){
        const dx=v.getX(i)-v.getX(a),dz=v.getZ(i)-v.getZ(a);
        const y=v.getY(a)-p.floor;
        if(Math.abs(y-2*p.bema.step)<.0001&&Math.abs(dx)>4.3&&Math.abs(dz)<.0001){
          assert.ok(Math.abs(du(i))<1e-5);
          assert.ok(Math.abs(dv(i)-.43*dx)<1e-5);
          planks.add(uv.getX(a));
        }
        if(Math.abs(y-.469)<.0001&&Math.abs(dx)>2.7&&Math.abs(du(i))<1e-5){
          const bench=p.benches.find(s=>v.getX(a)*s.x>0);
          assert.ok(Math.abs(dz+dx*Math.tan(bench.yaw))<1e-5);
          seats.add(bench);
        }
      }
    }
  }
  assert.equal(planks.size,11);
  assert.equal(seats.size,2);
});

test('the uphill face of the uppermost stones closes the gap above the earth fill',()=>{
  const wall=assembly.getObjectByName('pnyx:analemma');
  const direction=at(0,1).sub(at(0,0)).normalize();
  let hits=0;
  for(let i=-50;i<=50;i++){
    const x=i*.105;
    const origin=at(x,p.wall-1);
    origin.y+=p.floor+.05;
    const ray=new Raycaster(origin,direction,0,.85);
    if(ray.intersectObject(wall).length)hits++;
  }
  // A few of the rays fall into the narrow joints between blocks.
  assert.ok(hits>93,'only '+hits+' of 101 rays met a stone back');
});

test('the pad rests on the seat and its woven edge clears both the jug and the bench lip',()=>{
  const b=p.benches[1],center=at(b.x,b.z);
  const jug=assembly.getObjectByName('pnyx:pottery');
  jug.geometry.computeBoundingBox();
  let contacts=0;
  for(const [name,finish] of [['cloth','madderCloth'],['linen','linenSack']]){
    const mesh=assembly.getObjectByName('pnyx:'+name);
    assert.equal(districtFinish(mesh),finish);
    const {position,normal,uv}=mesh.geometry.attributes;
    assert.ok(uv.array.every(Number.isFinite));
    assert.ok(normal.array.every(Number.isFinite));
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),z=position.getZ(i),y=position.getY(i)-p.floor;
      const depth=(x-b.x)*Math.sin(b.yaw)+(z-b.z)*Math.cos(b.yaw);
      assert.ok(Math.abs(depth)<.228 && x>jug.geometry.boundingBox.max.x);
      assert.ok(y>.4689 && y<.57);
      if(y<.4691)contacts++;
    }
  }
  assert.ok(contacts>75);
  assert.equal(world.resolveCapsule(center.x,center.z,center.y+p.floor).hitTag,'monument:pnyx-bench');
});

test('the eastern approach looks across the dais without obstructions',()=>{
  const [x,z,yaw,pitch]=selectLocation('pnyx').views.find(v=>v.id==='pnyx').walk;
  const eye=new Vector3(x,walk(x,z)+1.68,z);
  const aim=at(0,p.bema.z);
  aim.y+=p.floor+2*p.bema.step+.02;
  const ray=aim.clone().sub(eye);
  const direction=new Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  assert.ok(ray.angleTo(direction)<.08);
  const sight=new Raycaster(eye,ray.clone().normalize(),0,ray.length());
  assert.equal(sight.intersectObject(assembly,true).length,0);
});

test('the pale uphill dust follows the buried edge of the terrace and darkens at the step',()=>{
  const earth=assembly.getObjectByName('pnyx:earth');
  const {position,normal,color}=earth.geometry.attributes;
  assert.ok(earth.material.vertexColors);
  let joins=0,treads=0,deep=0;
  for(let i=0;i<position.count;i++){
    if(normal.getY(i)<.7)continue;
    const x=position.getX(i),z=position.getZ(i),y=position.getY(i);
    const d=y-p.ground(x,z),v=color.getX(i);
    if(d<.03){
      assert.ok(v>1.15&&color.getY(i)>v);
      joins++;
    }
    if(Math.abs(x)<1.2&&Math.abs(z-16.25)<.12){
      assert.ok(v<.83);
      treads++;
    }
    if(Math.abs(x)>12&&d>.53){assert.ok(v<1.07);deep++;}
  }
  assert.ok(joins>140&&treads>2&&deep>250);
});

test('the eight bench feet and the lowest tread meet their contact patches on the terrace',()=>{
  const earth=assembly.getObjectByName('pnyx:earth');
  const finishes=createGLFinishes({pbr:null});
  const material=finishes.convert(earth.material,earth);
  assert.equal(material.userData.glFinish,'earth');
  assert.equal(material.aoMap,material.roughnessMap);
  const {image:{width,height,data},channel}=material.aoMap;
  const {position,uv1}=earth.geometry.attributes;
  assert.equal(channel,1);
  assert.equal(uv1.count,position.count);
  for(let i=0;i<position.count;i++){
    assert.ok(Math.abs(uv1.getX(i)*18-9-position.getX(i))<1e-5);
    assert.ok(Math.abs(uv1.getY(i)*12+10-position.getZ(i))<1e-5);
  }
  const sample=(x,z,c=0)=>data[4*(Math.floor((x+9)*width/18)+Math.floor((z-10)*height/12)*width)+c];
  for(const bench of p.benches){
    for(const sign of [-1,1])for(const depth of [-.147,.147]){
      const foot=p.point(bench,sign*(bench.width/2-.255),depth);
      assert.ok(sample(...foot)<30);
    }
    assert.ok(sample(bench.x,bench.z)>100&&sample(bench.x,bench.z)<175);
  }
  const front=p.bema.z-p.bema.depth*.5-.416;
  assert.ok(sample(0,front)<65&&sample(0,front-.4)>150);
  let marks=0;
  for(let z=12;z<front-.3;z+=.035)for(let x=-1.4;x<1.4;x+=.035){
    if(sample(x,z,1)<245)marks++;
  }
  assert.ok(marks>120&&marks<2000);
  assert.equal(sample(8,12,1),255);
  finishes.dispose();
});

test('the water jug has a deep opening and one fired wall across the slip band',()=>{
  const b=p.benches[1],x=b.x-.994,z=b.z-.103;
  const pieces=['pottery','black-gloss-and-wax'].map(key=>assembly.getObjectByName('pnyx:'+key));
  const centre=at(x,z);
  centre.y+=p.floor+.469;
  const bottom=new Raycaster(centre.clone().setY(centre.y+.6),new Vector3(0,-1,0))
    .intersectObjects(pieces)[0].point;
  assert.ok(bottom.y-centre.y<.09&&bottom.y-centre.y>.07);
  for(let k=0;k<32;k++){
    const a=(k+.5)*Math.PI/16;
    const dir=new Vector3(Math.sin(a),0,Math.cos(a));
    for(const seam of [.197*1.22,.215*1.22]){
      const [below,above]=[-.0001,.0001].map(offset=>{
        const start=centre.clone().addScaledVector(dir,-.20);
        start.y+=seam+offset;
        const faces=new Raycaster(start,dir,0,.09).intersectObjects(pieces);
        assert.equal(faces.length,1,'the slip and clay occupy the same shell');
        return faces[0];
      });
      assert.notEqual(below.object,above.object);
      assert.ok(Math.abs(above.distance-below.distance)<.0001,'continuous thrown profile');
    }
  }
});

test('the writing leaves have raised frames, recessed wax and a stylus in contact',()=>{
  const b=p.benches[0],top=p.floor+.469;
  const wax=assembly.getObjectByName('pnyx:black-gloss-and-wax');
  const wood=assembly.getObjectByName('pnyx:worn');
  const pins=assembly.getObjectByName('pnyx:pins');
  const originX=b.x+.86*Math.cos(b.yaw)-.013*Math.sin(b.yaw);
  const originZ=b.z-.86*Math.sin(b.yaw)-.013*Math.cos(b.yaw);
  const c=Math.cos(b.yaw+.14),s=Math.sin(b.yaw+.14);
  const onBench=(x,z,h=0)=>{
    const q=at(originX+x*c+z*s,originZ-x*s+z*c);
    q.y+=top+h;
    return q;
  };
  const find=(x,z,object)=>.1-new Raycaster(onBench(x,z,.1),new Vector3(0,-1,0))
    .intersectObject(object)[0].distance;
  for(const leaf of [-.097,.097]){
    const floor=find(leaf,0,wax),frame=find(leaf,.124,wood);
    assert.ok(frame-floor>.003&&frame-floor<.006);
  }
  const contact=find(-.104,.01,wax);
  const point=onBench(-.104,.01);
  const underside=new Raycaster(point,new Vector3(0,1,0)).intersectObject(pins)[0];
  assert.ok(Math.abs(underside.distance-contact)<.0002);
});

test('Pnyx fill shares both world-space soil cuts and relief with Attica and keeps its contact chart',async()=>{
  const {landscape,terraceSurface}=await import('../src/core/gl-engine.js');
  const {Texture}=await import('three');
  const earth=assembly.getObjectByName('pnyx:earth');
  const base=landscape({stone:new Texture(),earth:new Texture(),footfall:new Texture(),ground:new Texture(),relief:new Texture()},
    {value:new Vector3()},{map:new Texture(),armMap:new Texture()},new Texture());
  const m=terraceSurface(base.onBeforeCompile,earth.material.aoMap);
  assert.ok(m.vertexColors&&m.defines.ATTIC_TERRACE);
  assert.equal(base.defines.ATTIC_TERRACE,undefined);
  assert.equal(m.aoMap,earth.material.aoMap);
  assert.equal(m.aoMap.channel,1);
  const assemble=material=>{
    // The hill's own footing now reaches the ground through the vertex shader too, as three hands it over.
    const shader={vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <normal_fragment_maps>',uniforms:{}};
    material.onBeforeCompile(shader);
    return shader;
  };
  const a=assemble(base),b=assemble(m);
  for(const key of ['arRoot','arGravel','arGround','arRelief','arFootfall','arPlan'])
    assert.equal(a.uniforms[key].value,b.uniforms[key].value);
  assert.match(b.fragmentShader,/aoMap,vAoMapUv/);
  assert.match(b.fragmentShader,/approachWeight\*wingFade/);
  assert.match(b.fragmentShader,/packedSoil.*vColor\.rgb/);
  // Both variants must link on 16-unit GPUs. Reserve two samplers
  // each for irradiance and sunlight plus the environment and DFG LUT.
  const lighting=2+2+1+1;
  const units=src=>[...src.matchAll(/uniform\s+(?:\w+p\s+)?sampler\w+\s+([^;]+);/g)]
    .reduce((n,[,names])=>n+names.split(',').length,0);
  const hill=b.fragmentShader.replace(/#ifndef ATTIC_TERRACE\b[\s\S]*?#endif/g,'');
  assert.doesNotMatch(hill,/\bar(?:Fields|Camp|CampBounds)\b/);
  assert.ok(units(a.fragmentShader)+lighting<=16,'landscape sampler budget');
  assert.ok(units(hill)+lighting+1<=16,'terrace sampler budget with contact chart');
  base.dispose();m.dispose();
});
