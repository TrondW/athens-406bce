import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DirectionalLight,InstancedMesh,Matrix4,MeshStandardMaterial,PerspectiveCamera,Scene,Triangle,Vector3} from 'three';
import {buildHephaisteion,hephaisteionLevel} from '../src/arch/hephaisteion.js';
import {columnGeometry} from '../src/arch/orders.js';
import {zeusBase,zeusSection} from '../src/arch/zeus-roof.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {createBatchPass,prepareGLBatch} from '../src/core/gl-batches.js';
import {profileFrame} from '../tools/city-profile.js';
import {SHOTS} from '../tools/city-views.mjs';
import {parthenon,plan} from '../src/arch/parthenon.js';
import {peripteralTemple} from '../src/arch/temple.js';
import {templeDistance} from '../src/arch/temple-distance.js';

const site=MONUMENTS_406BCE.hephaisteion;
const {geometry,matrices}=buildHephaisteion().inst.get('columns');
const fullPeristyle=46*8084; // Full Parthenon shafts with plain Doric capitals.
before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch;}
});

function fixture({geometry:original=geometry,matrices:poses=matrices,temple=site,
  name='Hephaisteion:columns',level=hephaisteionLevel(heightAt)}={}){
  const mesh=new InstancedMesh(original,new MeshStandardMaterial(),poses.length);
  mesh.name=name;
  for(const [i,m] of poses.entries())mesh.setMatrixAt(i,m);
  mesh.position.set(temple.enu[0],level,temple.enu[1]);
  mesh.rotation.y=bearingToRotY(temple.bearingDeg);
  mesh.castShadow=true;
  const camera=new PerspectiveCamera(55,16/9,.12,20000),sun=new DirectionalLight();
  const worldRoot=new Scene(),batchPass=createBatchPass(sun,camera);
  const renderer={shadowMap:{enabled:false,needsUpdate:false},getRenderTarget:()=>({height:810})};
  worldRoot.add(camera,sun,sun.target,mesh);
  prepareGLBatch(mesh);
  batchPass.batches.push(mesh);
  function shot(id){
    const {posXZ:[x,z],dy,targetXZ:[u,v],tdy,fov}=SHOTS.find(s=>s.id===id);
    camera.position.set(x,heightAt(x,z)+dy,z);
    camera.lookAt(u,heightAt(u,v)+tdy,v);
    camera.fov=fov;
    camera.updateProjectionMatrix();
  }
  function draw(eye=camera){
    const previous=mesh.geometry;
    worldRoot.updateMatrixWorld(true);
    eye.updateMatrixWorld();
    batchPass.projection.copy(camera.projectionMatrix);
    batchPass.beforeRender(renderer,worldRoot,eye);
    const used=mesh.geometry;
    batchPass.restore();
    assert.equal(mesh.geometry,previous);
    return used;
  }
  return {mesh,renderer,camera,sun,worldRoot,batchPass,shot,draw};
}

function stoa(){
  const temple=MONUMENTS_406BCE.stoa_zeus,p=zeusSection(temple);
  const {geometry}=columnGeometry({order:'doric',height:p.doric,detail:.6,circularFlutes:true,...p.order.exterior});
  const matrices=p.order.columns.map(([x,z])=>new Matrix4().makeTranslation(x,p.step,z));
  return {geometry,matrices,temple,name:temple.name+':exterior-columns',level:zeusBase(temple,p,heightAt)};
}

test('across the Agora all 25 Zeus shafts keep their flutes, grooves and capital within 5 mm',()=>{
  const data=stoa(),f=fixture(data),near=data.geometry;
  f.shot(29);
  const far=f.draw();
  assert.equal(f.mesh.count,25);
  assert.equal(profileFrame(f).eyeTriangles,81500);
  assert.ok(far.boundingBox.equals(near.boundingBox));
  assert.deepEqual(Object.keys(far.attributes),Object.keys(near.attributes));
  // Check both directions against triangles, including the mouldings.
  // At the return threshold 5 mm projects to under .07 pixel on axis.
  const v=new Vector3(),hit=new Vector3(),tri=new Triangle();
  for(const [source,target] of [[near,far],[far,near]]){
    const p=source.attributes.position,q=target.attributes.position,idx=target.index.array;
    const foot=new Set(),grooves=new Set();
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);
      if(!v.y&&source.attributes.aux.getY(i)>.6)foot.add(Math.round(Math.atan2(v.x,v.z)*24/(2*Math.PI)));
      if(source.attributes.aux.getX(i)>.89)grooves.add(v.y);
      let d=Infinity;
      for(let j=0;j<idx.length;j+=3){
        const a=idx[j],b=idx[j+1],c=idx[j+2];
        if(v.y<Math.min(q.getY(a),q.getY(b),q.getY(c))||v.y>Math.max(q.getY(a),q.getY(b),q.getY(c)))continue;
        tri.setFromAttributeAndIndices(q,a,b,c).closestPointToPoint(v,hit);
        d=Math.min(d,v.distanceToSquared(hit));
        if(d<.005**2)break;
      }
      assert.ok(d<.005**2);
    }
    assert.equal(foot.size,24);
    assert.equal(grooves.size,3);
  }
});

test('Zeus returns to the complete order at the trader, on zoom, and for shadows and reflections',()=>{
  const data=stoa(),f=fixture(data),{camera,mesh,renderer,sun,draw}=f;
  const near=data.geometry;
  f.shot(29);
  const far=draw();
  assert.notEqual(far,near);
  assert.equal(draw(camera.clone()),near);
  camera.zoom=1.16;camera.updateProjectionMatrix();
  assert.equal(draw(),far);
  camera.zoom=1.3;camera.updateProjectionMatrix();
  assert.equal(draw(),near);
  camera.zoom=1.16;camera.updateProjectionMatrix();
  assert.equal(draw(),near);
  camera.zoom=1;camera.updateProjectionMatrix();
  assert.equal(draw(),far);
  sun.position.copy(mesh.position).add(new Vector3(0,25,6));
  sun.target.position.copy(mesh.position);
  sun.castShadow=renderer.shadowMap.enabled=renderer.shadowMap.needsUpdate=true;
  assert.equal(draw(),near);
  renderer.shadowMap.needsUpdate=false;
  assert.equal(draw(),near);
  renderer.shadowMap.enabled=false;
  assert.equal(draw(),far);
  Object.assign(sun.shadow.camera,{left:-51,right:51,top:51,bottom:-51,near:1,far:440});
  sun.shadow.camera.updateProjectionMatrix();
  function streetShadow(direction){
    sun.target.position.copy(camera.position);
    sun.position.copy(camera.position).addScaledVector(direction,202);
    renderer.shadowMap.enabled=renderer.shadowMap.needsUpdate=true;
    return draw();
  }
  for(const id of [29,82]){
    f.shot(id);
    assert.equal(streetShadow(new Vector3(-.82862,.55232,.09129)),far);
    assert.equal(profileFrame(f).eyeTriangles,81500);
  }
  renderer.shadowMap.enabled=false;
  camera.position.set(-355.8,56.87254,-466.4);
  camera.quaternion.set(-.03128729,.35674902,.01195556,.93359965).normalize();
  camera.fov=56;camera.updateProjectionMatrix();
  assert.equal(draw(),near);
  // A fresh street shadow also includes the four out-of-frame columns.
  assert.equal(streetShadow(new Vector3(-.71683,.67231,.18480)),near);
  assert.equal(profileFrame(f).eyeTriangles,179950);
  const copy=fixture({...data,geometry:near.clone()});
  copy.shot(29);
  assert.equal(copy.draw(),copy.mesh.geometry);
});

test('the distant Parthenon retains all 46 inclinations and both bearing planes',()=>{
  const data=peripteralTemple({...parthenon,stylobateDepth:parthenon.W-2*plan.ax}).inst.get('columns');
  const f=fixture({...data,name:'Parthenon:columns',temple:MONUMENTS_406BCE.parthenon,level:156});
  const {mesh,camera,sun,renderer,draw}=f;
  camera.position.copy(mesh.position).add(new Vector3(0,4,750));
  camera.lookAt(mesh.position);
  const far=draw();
  assert.equal(far.index.count/3,252);
  assert.equal(mesh.count,46);
  assert.equal(profileFrame(f).eyeTriangles,11592);
  assert.ok(far.boundingBox.equals(data.geometry.boundingBox));
  assert.deepEqual(Object.keys(far.attributes),Object.keys(data.geometry.attributes));
  assert.equal(draw(camera.clone()),data.geometry);
  sun.position.copy(mesh.position).add(new Vector3(0,15,6));
  sun.target.position.copy(mesh.position);
  sun.castShadow=renderer.shadowMap.enabled=renderer.shadowMap.needsUpdate=true;
  assert.equal(draw(),data.geometry);
  renderer.shadowMap.needsUpdate=false;
  assert.equal(draw(),data.geometry);
  renderer.shadowMap.enabled=false;
  assert.equal(draw(),far);
  camera.position.z-=660;
  assert.equal(draw(),data.geometry);
  assert.equal(profileFrame(f).eyeTriangles,fullPeristyle);
});

test('the Dipylon approach crosses both shaft ranges and returns to the complete study',()=>{
  const data=peripteralTemple({...parthenon,stylobateDepth:parthenon.W-2*plan.ax}).inst.get('columns');
  const f=fixture({...data,name:'Parthenon:columns',temple:MONUMENTS_406BCE.parthenon,level:155.31});
  const {mesh,camera,sun,renderer,draw}=f;
  const update=templeDistance(key=>key==='columns'?mesh:null,plan);
  function approach(distance){
    camera.position.copy(mesh.position).add(new Vector3(0,4,distance));
    camera.lookAt(mesh.position);
    camera.fov=55;
    camera.updateProjectionMatrix();
    update(0,4,distance,405*camera.projectionMatrix.elements[5]);
    return draw();
  }
  assert.equal(approach(100),data.geometry);
  const middle=approach(330);
  assert.notEqual(middle,data.geometry);
  assert.equal(middle.index.count/3,2924);
  f.shot(45);
  update(0,4,camera.position.distanceTo(mesh.position),405*camera.projectionMatrix.elements[5]);
  const distant=draw();
  assert.equal(distant.index.count/3,252);
  assert.equal(profileFrame(f).eyeTriangles,11592);
  assert.equal(mesh.geometry,middle);
  assert.equal(draw(camera.clone()),middle,'the reflection keeps the active source');
  sun.position.copy(mesh.position).add(new Vector3(0,12,8));
  sun.target.position.copy(mesh.position);
  sun.castShadow=renderer.shadowMap.enabled=renderer.shadowMap.needsUpdate=true;
  assert.equal(draw(),middle);
  renderer.shadowMap.enabled=false;
  const other=middle.clone();
  mesh.geometry=other;
  assert.equal(draw(),other,'a replacement geometry is never overridden');
  mesh.geometry=middle;
  assert.equal(draw(),distant);
  assert.equal(approach(330),middle);
  assert.equal(approach(100),data.geometry);
  assert.equal(profileFrame(f).eyeTriangles,fullPeristyle);
  assert.equal(approach(750),distant);
  assert.equal(approach(100),data.geometry);
});

test('the seven northwest views retain all shafts and capital bounds while rendering 8,568 triangles',()=>{
  for(const id of [45,47,49,50,55,59,98]){
    const f=fixture();
    f.shot(id);
    const low=f.draw(),{mesh,camera}=f;
    assert.equal(low.index.count/3,252,'view '+id);
    assert.equal(mesh.count,34);
    assert.ok(low.boundingBox.equals(geometry.boundingBox));
    assert.deepEqual(Object.keys(low.attributes),Object.keys(geometry.attributes));
    for(const attr of Object.values(low.attributes))assert.ok(attr.array.every(Number.isFinite));
    const p=profileFrame(f);
    assert.equal(p.eyeTriangles,8568);
    assert.deepEqual(p.largest,[[mesh.name,p.eyeTriangles]]);
    for(const m of matrices){
      const pixels=y=>new Vector3(0,y,0).applyMatrix4(m).applyMatrix4(mesh.matrixWorld).project(camera).y*405;
      assert.ok(Math.abs(pixels(site.colH)-pixels(0))<18);
    }
    f.worldRoot.position.set(512,-128,-512);
    assert.equal(f.draw(),low);
    assert.equal(profileFrame(f).eyeTriangles,8568);
  }
});

test('distant limestone follows the original entasis and square abacus at the same bearings',()=>{
  const {draw,shot}=fixture();
  shot(49);
  const g=draw(),h=geometry.attributes.position,l=g.attributes.position;
  // Compare support radii at every original shaft level, excluding
  // the three shallow neck grooves and the decorated capital.
  const rings=new Map();
  for(let i=0;i<h.count;i++){
    const y=h.getY(i);
    if(y>5.1)continue;
    rings.set(y,Math.max(rings.get(y)??0,Math.hypot(h.getX(i),h.getZ(i))));
  }
  const profile=[];
  for(let i=0;i<l.count;i++)if(g.attributes.aux.getW(i)>=1&&l.getX(i)===0)
    profile.push([l.getY(i),l.getZ(i)]);
  assert.equal(profile.length,4);
  for(const [y,r] of rings){
    const j=profile.findIndex(p=>p[0]>=y);
    const [a,x]=profile[Math.max(0,j-1)],[b,z]=profile[j];
    const radius=a===b?x:x+(z-x)*(y-a)/(b-a);
    assert.ok(Math.abs(radius-r)<.004);
  }
  const {min,max}=g.boundingBox;
  for(const x of [min.x,max.x])for(const z of [min.z,max.z]){
    let corner=false;
    for(let i=0;i<l.count;i++)if(l.getX(i)===x&&l.getY(i)===max.y&&l.getZ(i)===z)corner=true;
    assert.ok(corner);
  }
});

test('projected height follows optical zoom and actual target size with a one-pixel hysteresis band',()=>{
  const f=fixture();
  f.shot(36);
  assert.equal(f.draw(),geometry);
  assert.equal(profileFrame(f).triangles,282744);
  f.shot(45);
  const low=f.draw();
  assert.notEqual(low,geometry);
  const {camera,mesh,renderer}=f;
  const b=mesh.boundingSphere.clone().applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
  const pixels=405*camera.projectionMatrix.elements[5]*site.colH/(-b.center.z-b.radius);
  function at(n){
    camera.zoom=n/pixels;
    camera.updateProjectionMatrix();
    return f.draw();
  }
  assert.equal(at(17.5),low);
  assert.equal(at(18.1),geometry);
  assert.equal(at(17.5),geometry);
  assert.equal(at(16.9),low);
  renderer.getRenderTarget=()=>({height:1620});
  assert.equal(f.draw(),geometry);
  renderer.getRenderTarget=()=>null;
  renderer.domElement={height:810};
  assert.equal(f.draw(),low);
});

test('reflections and both fresh and cached shadow maps preserve the full silhouette',()=>{
  const f=fixture(),{renderer,camera,sun,mesh}=f;
  f.shot(45);
  const low=f.draw();
  assert.equal(f.draw(camera.clone()),geometry);
  assert.equal(f.draw(),low);
  sun.position.copy(mesh.position).add(new Vector3(0,25,6));
  sun.target.position.copy(mesh.position);
  sun.castShadow=true;
  renderer.shadowMap.enabled=renderer.shadowMap.needsUpdate=true;
  assert.equal(f.draw(),geometry);
  renderer.shadowMap.needsUpdate=false;
  assert.equal(f.draw(),geometry);
  sun.position.x+=150;
  sun.target.position.x+=150;
  renderer.shadowMap.needsUpdate=true;
  assert.equal(f.draw(),low);
  let released=false;
  low.addEventListener('dispose',()=>{released=true;});
  mesh.dispose();
  assert.ok(released);
});
