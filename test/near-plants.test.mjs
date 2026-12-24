import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {filterStaticInstances,selectForGL} from '../src/world/tree-batches.js';
import {at,scatter} from '../src/world/port-kit.js';
import {sanctuaryGarden} from '../src/living/festival.js';

// The nearest a coarse form of a plant may ever stand to the eye.
const NEAR=4;
const seats=[];for(let i=0;i<400;i++)seats.push({x:(i%20)*2.3-20,y:0,z:Math.floor(i/20)*2.3-20,yaw:i});
const cube=()=>new T.BoxGeometry(.4,1,.4).translate(0,.5,0);

function shown(mesh,eye){
  const camera=new T.PerspectiveCamera(70,16/9,.1,3000);camera.position.copy(eye);camera.lookAt(eye.x+3,eye.y-.4,eye.z+2);camera.updateMatrixWorld();
  mesh.updateMatrixWorld();selectForGL(mesh,camera,null);
  const out=[];for(let i=0;i<mesh.count;i++){const a=mesh.instanceMatrix.array;out.push(Math.hypot(a[16*i+12]-eye.x,a[16*i+14]-eye.z))}return out;
}

test('a coarse form never stands within four metres, even on the frame after a jump',()=>{
  const material=new T.MeshStandardMaterial();
  const pair=['near','far'].map(tier=>{
    const m=new T.InstancedMesh(cube(),material,seats.length),d=new T.Object3D();
    seats.forEach((s,i)=>{d.position.set(s.x,s.y,s.z);d.updateMatrix();m.setMatrixAt(i,d.matrix)});
    m.userData.treeTier=tier;filterStaticInstances(m);return m;
  });
  const least=scatter('test:far',cube(),material,seats.map(s=>at(s.x,s.y,s.z)),{tier:'far',reach:4.4,spread:0});
  // No walking up to it: each eye is somewhere else entirely.
  for(let k=0;k<40;k++){
    const eye=new T.Vector3((k*37%41)-20,1.65,(k*23%43)-21),[near,far]=pair.map(m=>shown(m,eye));
    assert.ok(far.every(d=>d>NEAR));
    assert.ok(shown(least,eye).every(d=>d>NEAR));
    assert.ok(near.length>0);
  }
});

test('no plant asks for its coarse form nearer than that',()=>{
  const files=['world/vintage.js','world/great-grove.js','world/small-herbs.js','world/academy-grove.js','world/shade-planting.js','world/city-gardens.js','city/house-ivy.js','city/court-green.js'];
  for(const f of files){
    const s=readFileSync(new URL('../src/'+f,import.meta.url),'utf8');
    for(const m of s.matchAll(/(?:tier:'far',reach:|detailReach:|\bCLOSE=)([\d.]+)/g))assert.ok(+m[1]>NEAR,`${f}: ${m[0]}`);
  }
});

test('the leaves of a cut bunch keep their living size in any jar',()=>{
  const mesh=sanctuaryGarden(0,0),p=mesh.geometry.attributes.position,c=mesh.geometry.attributes.color,a=new T.Vector3(),b=new T.Vector3();
  let green=0,longest=0;
  for(let i=0;i<p.count;i+=3){
    if(!(c.getY(i)>c.getX(i)*.93&&c.getY(i)>c.getZ(i)*1.6))continue;
    green++;
    for(let k=0;k<3;k++){a.fromBufferAttribute(p,i+k);b.fromBufferAttribute(p,i+(k+1)%3);longest=Math.max(longest,a.distanceTo(b))}
  }
  assert.ok(green>4000);
  assert.ok(longest<.2,'a leaf or stem piece of '+longest.toFixed(2)+' m');
  assert.ok(p.count/3<125000,p.count/3+' triangles');
});
