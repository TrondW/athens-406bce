import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DoubleSide,PerspectiveCamera,Raycaster,Vector3} from 'three/webgpu';
import {ShaderLib} from 'three';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildUnfinishedOlympieion} from '../src/world/athens_monuments.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {SHOTS} from '../tools/city-views.mjs';
import {olympieionFloor} from '../src/arch/olympieion-plan.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

const spec=MONUMENTS_406BCE.olympieion_unfinished;
let site,walk;
const world=new AthensCollisionWorld();
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    globalThis.document={createElement:()=>({getContext:()=>null})};
    globalThis.Image=class {};
    site=buildUnfinishedOlympieion();
    site.updateMatrixWorld(true);
    walk=buildAthensCrowds(null,{monuments:site},{people:false}).walkableHeightAt;
    world.populateMonumentsAndProps();
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});
function sample(x,z){
  const p=site.localToWorld(new Vector3(x,0,z));
  const h=walk(p.x,p.z);
  return {y:h-p.y,hit:world.resolveCapsule(p.x,p.z,h).hitTag,ground:heightAt(p.x,p.z)-p.y};
}
test('two low steps sit below the open centre of the idle precinct',()=>{
  for(const s of [-1,1]){
    const step=[20.75,20.22,19.5].map(x=>sample(s*x,1.2).y);
    assert.ok(Math.abs(step[0])<.001);
    assert.ok(Math.abs(step[1]-.19)<.015);
    assert.ok(Math.abs(step[2]-.38)<.015);
  }
  for(let z=-51;z<=51;z+=.25){
    const p=sample(0,z);
    assert.ok(Math.abs(p.y-.38)<.001);
    assert.equal(p.hit,null);
  }
});
test('the eastern stair joins both surviving courses without a drop to terrain',()=>{
  for(const x of [-3,-1,0,1,3]){
    let last=sample(x,50);
    for(let z=50.05;z<60;z+=.05){
      const p=sample(x,z);
      assert.ok(Math.abs(p.y-last.y)<.205,'rise at '+[x,z,p.y,last.y]);
      assert.equal(p.hit,null);
      last=p;
    }
    assert.ok(Math.abs(last.y-last.ground)<.019);
  }
});
test('nine separate limestone drums have irregular shoulders, a dressing band and recessed beds',()=>{
  const m=site.getObjectByName('olympieion:abandoned-drums');
  assert.equal(createGLFinishes().convert(m.material,m).shadowSide,DoubleSide);
  const height=(x,z)=>{
    const ray=new Raycaster(site.localToWorld(new Vector3(x,4,z)),new Vector3(0,-1,0));
    return ray.intersectObject(m)[0].point.y-site.position.y;
  };
  for(const [x,z,h] of spec.drums){
    const floor=sample(x,z);
    assert.equal(floor.hit,'monument:olympieion-drum');
    assert.ok(Math.abs(height(x+1,z)-floor.y-h)<.001);
    assert.ok(Math.abs(height(x+.1,z+.08)-floor.y-h+.022)<.001);
  }
});
test('drum flanks have continuous radial normals, with separate chipped edges inside collision bounds',()=>{
  const {position:p,normal:n}=site.getObjectByName('olympieion:abandoned-drums').geometry.attributes;
  const rings=spec.drums.map(()=>new Map());
  for(let i=0;i<p.count;i++){
    const index=spec.drums.findIndex(([x,z])=>Math.hypot(p.getX(i)-x,p.getZ(i)-z)<=1.211);
    assert.ok(index>=0);
    const [x,z]=spec.drums[index],u=p.getX(i)-x,v=p.getZ(i)-z;
    if(Math.abs(n.getY(i)-.016)>.00001)continue;
    const r=Math.hypot(u,v);
    assert.ok((u*n.getX(i)+v*n.getZ(i))/r>.999);
    const key=[u,p.getY(i),v].join();
    const here=rings[index],prev=here.get(key),dir=[n.getX(i),n.getY(i),n.getZ(i)];
    if(prev)assert.deepEqual(dir,prev);
    here.set(key,dir);
  }
  for(const ring of rings)assert.ok(ring.size>=64);
});
test('the sediment and terrace share a rain and fine soil finish while retaining different contact maps',()=>{
  const wetness={value:.2},adapter=createGLFinishes({wetness});
  for(const name of ['exposed-fill','drum-sediment']){
    const mesh=site.getObjectByName('olympieion:'+name);
    const mat=adapter.convert(mesh.material,mesh);
    const {vertexShader,fragmentShader}=ShaderLib.standard;
    const shader={vertexShader,fragmentShader,uniforms:{}};
    mat.onBeforeCompile(shader);
    assert.equal(shader.uniforms.afWet,wetness);
    assert.match(shader.fragmentShader,/vec2 p=vAfWorld.xz/);
    assert.match(shader.fragmentShader,/afSlope\(normal,afDelta\(lift\)/);
    assert.equal(mat.normalMap,mesh.material.normalMap);
    assert.equal(mat.aoMap,mesh.material.aoMap);
    assert.equal(Boolean(mat.aoMap),name==='exposed-fill');
  }
  adapter.dispose();
});
test('the camera clears each low drum and follows the actual stepped profile of both walls',()=>{
  const floor=olympieionFloor(spec,heightAt);
  assert.ok(Math.abs(floor-site.position.y-.38)<.001);
  function arm(x,z,h){
    const segment=[-2.5,2.5].flatMap(offset=>site.localToWorld(
      new Vector3(x+offset,.38+h,z)).toArray());
    return world.raycastCameraArm(...segment,.05);
  }
  for(const [x,z,h] of spec.drums){
    assert.ok(arm(x,z,h-.1)<1);
    assert.equal(arm(x,z,h+.08),1);
  }
  const blocks=site.getObjectByName('olympieion:incomplete-courses');
  for(const x of [-spec.courses.offset,spec.courses.offset]){
    for(const [z,h] of [[-37,1.56],[-27,1.04],[0,.52],[19,1.04],[36,1.56]]){
      // A ray can land on the chamfer of a single dressed stone.
      const top=Math.max(...[-.16,0,.16].map(d=>{
        const pos=site.localToWorld(new Vector3(x,4,z+d));
        const hit=new Raycaster(pos,new Vector3(0,-1,0)).intersectObject(blocks)[0];
        return hit?.point.y??-Infinity;
      }));
      assert.ok(Math.abs(top-floor-h)<.001);
      assert.ok(arm(x,z,h-.1)<1);
      assert.equal(arm(x,z,h+.08),1);
    }
  }
});
test('soil varies along the worn path without lifting or folding the walking surface',()=>{
  const fill=site.getObjectByName('olympieion:exposed-fill');
  assert.equal(fill.userData.castShadow,false);
  assert.ok(fill.receiveShadow);
  const {normal,position,color,uv}=fill.geometry.attributes;
  assert.ok(fill.material.map&&fill.material.normalMap&&fill.material.roughnessMap&&fill.material.vertexColors);
  assert.equal(uv.count,position.count);
  assert.equal(color.count,position.count);
  let low=Infinity,high=-Infinity;
  const warp=new Set();
  for(let i=0;i<position.count;i++){
    assert.ok(normal.getY(i)>.99);
    assert.ok(Math.abs(position.getY(i)-.38)<.0001);
    low=Math.min(low,color.getX(i));
    high=Math.max(high,color.getX(i));
    const x=position.getX(i),z=position.getZ(i);
    warp.add(Math.round(100*(uv.getX(i)-.47*x-.19*z)));
  }
  assert.ok(high-low>.42&&warp.size>12);
});

test('the retaining walls cast shadows without buried back faces below the exposed soil',()=>{
  const podium=site.getObjectByName('olympieion:archaic-foundations');
  assert.ok(podium.castShadow);
  for(const x of [-16,-8,0,8,16])for(const z of [-49,0,49]){
    const eye=site.localToWorld(new Vector3(x,.012,z));
    const ray=new Raycaster(eye,new Vector3(0,1,0),0,.4);
    assert.equal(ray.intersectObject(podium).length,0);
  }
});
test('ambient contact follows each embedded drum foot without darkening the open path',()=>{
  const fill=site.getObjectByName('olympieion:exposed-fill');
  const mat=createGLFinishes().convert(fill.material,fill);
  const atlas=mat.aoMap;
  assert.equal(atlas,fill.material.aoMap);
  assert.equal(atlas.channel,1);
  const {data,width,height}=atlas.image;
  assert.ok(data.length===width*height&&data.length<750000);
  function ambient(x,z){
    const eye=site.localToWorld(new Vector3(x,1,z));
    const [hit]=new Raycaster(eye,new Vector3(0,-1,0)).intersectObject(fill);
    const {x:u,y:v}=hit.uv1;
    return data[Math.floor(v*height)*width+Math.floor(u*width)]/255;
  }
  for(const [x,z] of spec.drums)for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;
    const read=r=>ambient(x+r*Math.cos(angle),z+r*Math.sin(angle));
    assert.ok(read(1.17)<.44);
    assert.ok(read(1.3)>.68&&read(1.3)<.89);
    assert.ok(read(1.61)>.966);
  }
  const {offset,width:w}=spec.courses;
  for(const wall of [-offset,offset])for(const side of [-1,1])for(const z of [-37,-12,3,28,38]){
    const read=d=>ambient(wall+side*(w*.5+d),z);
    assert.ok(read(.015)<.51&&read(.19)>.74&&read(.85)>.98);
  }
  for(let z=-49;z<=49;z++)assert.equal(ambient(0,z),1);
});
test('a taper of loose soil follows both sides of the unfinished walls without projecting onto the path',()=>{
  const fines=site.getObjectByName('olympieion:drum-sediment');
  const cast=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  const {offset,width,halfLength}=spec.courses;
  for(const wall of [-offset,offset])for(const face of [1,-1]){
    for(let z=2-halfLength;z<halfLength-2;z+=1.21){
      function height(d){
        const x=wall+face*(.5*width+d);
        cast.ray.origin.copy(site.localToWorld(new Vector3(x,1,z)));
        return cast.intersectObject(fines)[0]?.point.y-site.position.y;
      }
      const inside=height(.01),edge=height(.18);
      assert.ok(inside>.38&&inside>edge&&inside<.45);
      assert.ok(Number.isNaN(height(.94)));
    }
  }
});

test('broken bedding stays below one step and has contact shade without blocking the aisle',()=>{
  const fill=site.getObjectByName('olympieion:exposed-fill');
  const stone=site.getObjectByName('olympieion:incomplete-courses');
  const {width,height,data}=fill.material.aoMap.image;
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(const [x,z] of [[-6.9,-38],[6.1,-35],[-12.62,31],[-14.02,33.82]]){
    ray.ray.origin.copy(site.localToWorld(new Vector3(x,1,z-.1)));
    const [hit]=ray.intersectObject(stone);
    assert.ok(hit);
    const rise=hit.point.y-site.position.y-.38;
    assert.ok(rise>0&&rise<.19);
    const [{uv1}]=ray.intersectObject(fill);
    assert.ok(data[Math.floor(uv1.y*height)*width+Math.floor(uv1.x*width)]<164);
    assert.equal(sample(x,z).hit,null);
  }
  for(const m of [stone,site.getObjectByName('olympieion:dry-grass')]){
    const p=m.geometry.attributes.position;
    for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getX(i))>2.8);
  }
});
test('the southern view looks past an unfinished drum at standing eye height',()=>{
  const shot=SHOTS.find(v=>v.id===82);
  const [x,z]=shot.posXZ,[tx,tz]=shot.targetXZ;
  const eye=new Vector3(x,heightAt(x,z)+shot.dy,z);
  const aim=new Vector3(tx,heightAt(tx,tz)+shot.tdy,tz);
  const feet=walk(x,z),rise=eye.y-feet;
  assert.ok(rise>1.5&&rise<1.76);
  assert.equal(world.resolveCapsule(x,z,feet).hitTag,null);
  const local=site.worldToLocal(eye.clone());
  assert.ok(local.x<0&&Math.abs(local.x)<spec.W/2&&Math.abs(local.z)<spec.L/2);
  const ray=new Raycaster(eye,aim.clone().sub(eye).normalize(),0,eye.distanceTo(aim));
  assert.equal(ray.intersectObject(site,true).length,0);
  const nearest=Math.min(...spec.drums.map(([u,v])=>Math.hypot(local.x-u,local.z-v)));
  assert.ok(nearest>4&&nearest<7);
});

test('the distant fragments expose a chalky shoulder and the weeds light as clumps',()=>{
  const blocks=site.getObjectByName('olympieion:incomplete-courses');
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(const [x,z] of [[-12.28,22.35],[-13,30.94]]){
    ray.ray.origin.copy(site.localToWorld(new Vector3(x,1,z)));
    const [hit]=ray.intersectObject(blocks);
    assert.ok(hit.normal.y>.8);
    assert.ok(blocks.geometry.attributes.color.getX(hit.face.a)>.55);
  }
  const {normal,color}=site.getObjectByName('olympieion:dry-grass').geometry.attributes;
  for(let i=0;i<normal.count;i+=7){
    assert.ok(color.getX(i+6)>color.getX(i)*3);
    for(let j=0;j<7;j++)assert.ok(normal.getY(i+j)>.22);
  }
});

test('the near broken slab meets shaded grit before the sunlit fill',()=>{
  const shot=SHOTS.find(v=>v.id===82);
  const [x,z]=shot.posXZ,[tx,tz]=shot.targetXZ;
  const camera=new PerspectiveCamera(shot.fov,16/9,.1,3500);
  camera.position.set(x,heightAt(x,z)+shot.dy,z);
  camera.lookAt(tx,heightAt(tx,tz)+shot.tdy,tz);
  camera.updateMatrixWorld();
  const surfaces=['incomplete-courses','drum-sediment','exposed-fill']
    .map(name=>site.getObjectByName('olympieion:'+name));
  const ray=new Raycaster();
  for(const column of [850,920,940,965,990]){
    const layers=[];
    for(let row=679;row<=726;row++){
      ray.setFromCamera({x:(column+.5)/720-1,y:1-(row+.5)/405},camera);
      const [hit]=ray.intersectObjects(surfaces);
      const index=surfaces.indexOf(hit.object);
      if(layers.at(-1)!==index)layers.push(index);
    }
    assert.deepEqual(layers,[0,1,2]);
  }
});

test('accumulated gravel meets the stone and tapers below the flat walking surface',()=>{
  const fines=site.getObjectByName('olympieion:drum-sediment');
  assert.equal(fines.userData.walkable,undefined);
  assert.equal(fines.material.map,site.getObjectByName('olympieion:exposed-fill').material.map);
  assert.equal(fines.material.aoMap,null);
  const cast=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(const [x,z] of spec.drums)for(let j=0;j<32;j++){
    const a=j*Math.PI/16;
    function grain(r){
      cast.ray.origin.copy(site.localToWorld(new Vector3(x+r*Math.cos(a),1,z+r*Math.sin(a))));
      return cast.intersectObject(fines)[0]?.point.y-site.position.y;
    }
    const inside=grain(1.15),contact=grain(1.2),edge=grain(1.3);
    assert.ok(inside>contact&&contact>edge&&contact>.395);
    assert.ok(Number.isNaN(grain(1.7)));
  }
  const {position,normal,uv,color}=fines.geometry.attributes;
  assert.equal(position.count,uv.count);
  for(let i=0;i<position.count;i+=3){
    assert.ok(normal.getY(i)>.85&&position.getY(i+2)<.38);
    assert.ok(color.getX(i)<color.getX(i+1)&&color.getX(i+1)<color.getX(i+2));
  }
});
test('stone, weathering and grass stay batched separately from the walking surface',()=>{
  let tris=0,count=0;
  site.traverse(m=>{
    if(!m.isMesh)return;
    count++;
    tris+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
    if(m.name==='olympieion:incomplete-courses'||m.name==='olympieion:dry-grass'){
      assert.equal(m.userData.walkable,undefined);
      assert.ok(m.geometry.attributes.color);
    }
  });
  assert.ok(count<=8&&tris<30000);
});
