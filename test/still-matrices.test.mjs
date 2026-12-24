import test from 'node:test';
import assert from 'node:assert/strict';
import {BufferGeometry,Group,Matrix4,MeshBasicMaterial,Object3D,PerspectiveCamera,Skeleton,SkinnedMesh} from 'three';
import {install,placeSteps,placeVisible,uninstall} from '../src/core/still-matrices.js';

function story(){
  let q=11;const rnd=()=>(q=q*16807%2147483647)/2147483647,all=[new Group()],seen=[];
  for(let i=0;i<300;i++){
    const o=i%41?new Object3D():new PerspectiveCamera();
    o.position.set(rnd()*9,rnd(),rnd()*9);o.rotation.y=rnd()*6;if(i%17===0)o.matrixAutoUpdate=false;
    all[Math.floor(rnd()*all.length)].add(o);all.push(o);
  }
  const pick=()=>all[1+Math.floor(rnd()*300)],root=all[0];
  for(let f=0;f<400;f++){
    const o=pick(),n=f%10;
    if(n===0)o.position.x+=1;
    else if(n===1)o.scale.setScalar(1+rnd());
    else if(n===2)o.quaternion.set(0,Math.sin(f),0,Math.cos(f));
    else if(n===3){o.position.z-=2;o.updateWorldMatrix(true,false)}
    else if(n===4){let into=pick();for(let a=into;a;a=a.parent)if(a===o)into=root;into.add(o)}
    else if(n===5)root.position.x=f;
    else if(n===6)o.updateMatrix();
    else if(n===7){o.position.y+=.5;o.getWorldPosition(root.position.clone())}
    else if(n===8)root.updateMatrixWorld(true);
    root.updateMatrixWorld();
    for(const a of all)seen.push(...a.matrixWorld.elements);
  }
  return seen;
}
test('world matrices are the same as without the shortcut',()=>{
  const quick=story();uninstall();
  const plain=story();install();
  assert.deepEqual(Float64Array.from(quick),Float64Array.from(plain));
});

test('one walk places all that is to be seen, and what is hidden as soon as it shows',()=>{
  let q=23;const rnd=()=>(q=q*16807%2147483647)/2147483647,all=[new Group()],root=all[0];
  for(let i=0;i<300;i++){
    const o=i%29===0?new SkinnedMesh(new BufferGeometry(),new MeshBasicMaterial()):i%41?new Object3D():new PerspectiveCamera();
    if(o.isSkinnedMesh)o.bind(new Skeleton([]),new Matrix4());
    o.position.set(rnd()*9,rnd(),rnd()*9);o.rotation.y=rnd()*6;o.visible=rnd()>.12;all[Math.floor(rnd()*all.length)].add(o);all.push(o);
  }
  const shown=o=>{for(let a=o;a;a=a.parent)if(!a.visible)return false;return true},want=new Map();
  const truth=(o,m)=>{o.updateMatrix();const w=m?new Matrix4().multiplyMatrices(m,o.matrix):o.matrix.clone();want.set(o,w);for(const c of o.children)truth(c,w)};
  placeVisible(root,()=>{});truth(root,null);
  for(const o of all)assert.ok(o.matrixWorld.elements.every((v,i)=>Math.abs(v-want.get(o).elements[i])<1e-9),'new ones are placed, hidden or not');
  for(let f=0;f<300;f++){
    for(let k=0;k<4;k++){const o=all[1+Math.floor(rnd()*300)],n=(f+k)%5;if(n===0)o.position.x+=1;else if(n===1)o.visible=!o.visible;else if(n===2)o.quaternion.set(0,Math.sin(f),0,Math.cos(f));else if(n===3)o.scale.setScalar(1+rnd());else root.position.z=f}
    // What has stood for long may turn or grow up to three pictures late.
    for(let k=0;k<3;k++)placeVisible(root,()=>{});
    const got=[];placeVisible(root,o=>got.push(o));want.clear();truth(root,null);
    assert.deepEqual(new Set(got),new Set(all.filter(shown)));
    for(const o of got){
      assert.ok(o.matrixWorld.elements.every((v,i)=>Math.abs(v-want.get(o).elements[i])<1e-6),'frame '+f);
      if(o.isSkinnedMesh){const e=new Matrix4().multiplyMatrices(o.matrixWorld,o.bindMatrixInverse).elements;assert.ok(Math.abs(e[0]-1)<1e-5&&Math.abs(e[12])<1e-3)}
    }
  }
});

test('in pieces the walk places the same things in the same order',()=>{
  let q=7,t=0;const rnd=()=>(q=q*16807%2147483647)/2147483647,all=[new Group()],root=all[0];
  for(let i=0;i<900;i++){const o=i%41?new Object3D():new PerspectiveCamera();o.position.set(rnd()*9,rnd(),rnd()*9);o.visible=rnd()>.05;all[Math.floor(rnd()*rnd()*Math.min(all.length,60))].add(o);all.push(o)}
  const whole=[];placeVisible(root,o=>whole.push(o));const at=whole.map(o=>o.matrixWorld.toArray());
  for(const o of all.slice(1))o.position.y+=1;
  const parts=[],steps=placeSteps(root,o=>parts.push(o),()=>t+=.1);let n=0;while(!steps.next().done)n++;
  assert.deepEqual(parts,whole);assert.ok(n>20,n+' pieces');
  const made=parts.map(o=>o.matrixWorld.toArray());for(const o of all)o.position.y+=0;placeVisible(root,()=>{});
  parts.forEach((o,i)=>assert.deepEqual(o.matrixWorld.toArray(),made[i]));assert.notDeepEqual(made,at);
});

test('the sphere of a standing thing is carried into the world once, and again when anything changes',async()=>{
  const T=await import('three');const {sphereInWorld}=await import('../src/core/still-matrices.js');
  const root=new T.Group(),m=new T.Mesh(new T.BoxGeometry(1,2,3));root.add(m);m.position.set(3,4,5);m.scale.set(2,1,1);root.position.x=-512;root.updateMatrixWorld();
  const check=()=>{const w=sphereInWorld(m),s=(m.boundingSphere??m.geometry.boundingSphere).clone().applyMatrix4(m.matrixWorld);assert.ok(w.center.distanceTo(s.center)<1e-9&&Math.abs(w.radius-s.radius)<1e-9);return w.radius};
  const r=check();check();m.position.x=9;root.updateMatrixWorld();check();root.position.z=100;root.updateMatrixWorld();check();
  m.scale.set(1,1,1);root.updateMatrixWorld();assert.ok(check()<r);m.geometry.boundingSphere.radius=7;assert.equal(check(),7);
  m.matrixWorld.makeTranslation(1,2,3);check();m.boundingSphere=new T.Sphere(new T.Vector3(1,1,1),2);check();
  const f=new T.Frustum(),c=new T.PerspectiveCamera(50,1,.1,50);c.updateMatrixWorld();f.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
  for(const z of [-5,5,-60])for(const x of [0,30]){m.boundingSphere=undefined;delete m.boundingSphere;m.geometry.boundingSphere.radius=1;m.matrixWorld.makeTranslation(x,0,z);assert.equal(f.intersectsObject(m),f.intersectsSphere(new T.Sphere(new T.Vector3(x,0,z),1)),x+' '+z)}
});
test('after a long rest a step is seen at once and a turn on the spot within four pictures',async()=>{
  const {REST}=await import('../src/core/still-matrices.js');
  const root=new Group(),kids=Array.from({length:8},()=>{const o=new Group(),leaf=new Object3D();leaf.position.x=1;o.add(leaf);root.add(o);return o}),look=()=>placeVisible(root,()=>{});
  const right=o=>{const w=o.matrixWorld.clone(),l=o.children[0].matrixWorld.clone();o.updateMatrix();const m=new Matrix4().multiplyMatrices(root.matrixWorld,o.matrix),n=new Matrix4().multiplyMatrices(m,o.children[0].matrix);return w.equals(m)&&l.equals(n)};
  look();for(const o of kids)o.rotation.y=.4;look();assert.ok(kids.every(right),'who has only just come is seen turning at once');
  for(let i=0;i<=REST;i++)look();
  for(const o of kids)o.position.z=3;look();assert.ok(kids.every(right),'a step');
  for(let i=0;i<=REST;i++)look();
  for(const o of kids){o.position.x=2;o.rotation.y=1}look();assert.ok(kids.every(right),'a step with a turn');
  for(const o of kids)o.rotation.y=1.2;look();assert.ok(kids.every(right),'then every turn');
  for(let i=0;i<=REST;i++)look();
  for(const o of kids)o.rotation.y=2;let n=0;const late=()=>kids.filter(o=>{const e=o.matrixWorld.elements;return Math.abs(e[0]-Math.cos(2))>1e-6}).length;
  while(late()){look();n++;assert.ok(n<=4,'a turn on the spot')}
  for(const o of kids)o.rotation.y=2.1;root.updateMatrixWorld();assert.ok(kids.every(right),'whoever asks for the places himself gets them all at once');
});
