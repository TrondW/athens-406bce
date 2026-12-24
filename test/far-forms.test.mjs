import test from 'node:test';
import assert from 'node:assert/strict';
import {BufferAttribute,BufferGeometry,CylinderGeometry,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,DirectionalLight,PerspectiveCamera} from 'three/webgpu';
import {createFarForms,freight,pack,suits} from '../src/core/gl-far-forms.js';
import {allowed,ready,thin,unpack} from '../src/core/far-forms-worker.js';

const column=()=>new CylinderGeometry(.4,.5,6,64,24);

test('lighter forms stay within the error they state',async()=>{
  await ready;
  const g=column(),forms=thin(pack(g)),full=g.index.count;
  assert.ok(forms.length>=2);
  let last=full;
  for(const f of forms){
    assert.ok(f.index.length<last&&f.index.length%3===0);last=f.index.length;
    assert.ok(f.error<=allowed.at(-1)[1]*1.01);
    assert.ok(f.index.every(i=>i<g.attributes.position.count));
  }
});

test('a near copy keeps the full form and a far one takes a lighter one',async()=>{
  await ready;
  const mesh=new Mesh(column(),new MeshStandardMaterial()),g=mesh.geometry,far=createFarForms({start:()=>new Promise(()=>{})});
  far.accept(g,thin(pack(g)));
  const camera=new PerspectiveCamera(),look=z=>{
    camera.position.set(0,0,z);camera.updateMatrixWorld();mesh.geometry=g;
    const switched=[];far.choose([[mesh]],camera,800,null,switched);
    const count=mesh.geometry.index.count;for(const s of switched)s.mesh.geometry=s.previous;
    return count;
  };
  assert.equal(look(1),g.index.count);
  const middle=look(40),distant=look(400);
  assert.ok(middle<g.index.count&&distant<middle);
  assert.equal(look(1),g.index.count);
  assert.equal(mesh.geometry,g);
  assert.equal(mesh.geometry.attributes.position,g.attributes.position);
});

test('the nearest copy decides for a group',async()=>{
  await ready;
  const g=column(),mesh=new InstancedMesh(g,new MeshStandardMaterial(),2),far=createFarForms({start:()=>new Promise(()=>{})});
  mesh.setMatrixAt(0,new Matrix4().makeTranslation(0,0,-400));mesh.setMatrixAt(1,new Matrix4().makeTranslation(0,0,-1));
  assert.ok(suits(mesh));far.accept(g,thin(pack(g)));
  const camera=new PerspectiveCamera();camera.updateMatrixWorld();
  const switched=[];far.choose([[mesh]],camera,800,null,switched);
  assert.equal(switched.length,0);assert.equal(mesh.geometry,g);
});

test('a section of a large shared buffer sends only its own corners',async()=>{
  await ready;
  const whole=column(),g=new BufferGeometry(),n=whole.attributes.position.count,pad=5000;
  for(const [name,a] of Object.entries(whole.attributes)){
    const out=new Float32Array((n+pad)*a.itemSize);out.set(a.array,pad*a.itemSize);g.setAttribute(name,new BufferAttribute(out,a.itemSize));
  }
  g.setIndex(Array.from(whole.index.array,i=>i+pad));
  const packed=pack(g);
  assert.ok(packed.position.length<=3*n);
  for(const f of thin(packed))assert.ok(f.index.every(i=>i>=pad&&i<n+pad));
});

test('the sun may have a lighter form of a thing that the eye sees in full',async()=>{
  await ready;
  const g=column(),mesh=new Mesh(g,new MeshStandardMaterial()),far=createFarForms({start:()=>new Promise(()=>{})});
  mesh.castShadow=true;far.accept(g,thin(pack(g)));
  const sun=new DirectionalLight();sun.castShadow=true;sun.position.set(0,50,20);
  Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:200});sun.shadow.camera.updateProjectionMatrix();
  sun.updateMatrixWorld();sun.shadow.updateMatrices(sun);
  const camera=new PerspectiveCamera();camera.position.z=2;camera.updateMatrixWorld();
  far.choose([[mesh]],camera,800,sun,[],[]);
  assert.equal(mesh.geometry,g);
  const back=far.shade();
  assert.ok(mesh.geometry.index.count<g.index.count);
  back();assert.equal(mesh.geometry,g);
});

test('things below a pixel are left out, unless they glow or live',()=>{
  const far=createFarForms({start:()=>new Promise(()=>{})}),camera=new PerspectiveCamera();camera.updateMatrixWorld();
  const make=(z,change)=>{const m=new Mesh(new CylinderGeometry(.1,.1,.2),new MeshStandardMaterial());m.position.z=z;m.updateMatrixWorld();change?.(m);return m};
  const close=make(-30),small=make(-400),glow=make(-400,m=>m.material.emissive.set(0xff8800)),dove=make(-400,m=>{m.userData.role={moves:'doves'}});
  const room=make(-400,m=>{m.scale.setScalar(20);m.updateMatrixWorld();m.userData.role={indoors:240}}),hidden=[];
  far.choose([[close,small,glow,dove,room]],camera,800,null,[],hidden);
  assert.deepEqual(hidden,[small,room]);
});

test('a near copy shows at once when the copies of a hidden group change',()=>{
  const far=createFarForms({start:()=>new Promise(()=>{})}),camera=new PerspectiveCamera();camera.updateMatrixWorld();
  const mesh=new InstancedMesh(new CylinderGeometry(.1,.1,.2),new MeshStandardMaterial(),1);
  const look=()=>{mesh.visible=true;const hidden=[];far.choose([[mesh]],camera,800,null,[],hidden);return hidden.length===0};
  const put=z=>{mesh.setMatrixAt(0,new Matrix4().makeTranslation(0,0,z));mesh.instanceMatrix.needsUpdate=true};
  put(-700);assert.equal(look(),false);
  put(-12);assert.equal(look(),true);
});

test('a shape sent whole arrives as if it had been read here',()=>{
  const n=600,rnd=(l,m)=>{for(let i=0;i<l.length;i++)l[i]=m*Math.sin(i*12.9898)*43758.5453%m;return l};
  for(const [indexed,few,small] of [[false,false,false],[true,false,true],[true,true,false],[true,true,true]]){
    const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(rnd(new Float32Array(3*n),4),3));
    g.setAttribute('normal',small?new BufferAttribute(rnd(new Int8Array(4*n),127),4,true):new BufferAttribute(rnd(new Float32Array(3*n),1),3));
    g.setAttribute('color',new BufferAttribute(small?rnd(new Uint8Array(4*n),255):rnd(new Float32Array(3*n),1),small?4:3,small));g.setAttribute('uv',new BufferAttribute(rnd(new Float32Array(2*n),3),2));
    if(indexed)g.setIndex(new BufferAttribute(Uint16Array.from({length:few?900:3*n+300},(_,i)=>few?200+(i*37)%310:(i*53)%n),1));
    const a=pack(g),b=unpack(freight(g).job);
    for(const k of ['index','position','extra'])assert.deepEqual(Array.from(b[k]),Array.from(a[k]),k);
    assert.deepEqual(b.back&&Array.from(b.back),a.back&&Array.from(a.back));for(const k of ['total','stride','radius'])assert.equal(b[k],a[k]);
  }
});
