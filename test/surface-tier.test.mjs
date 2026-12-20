import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {buildFestival} from '../src/living/festival.js';
import {fitCut,readCut} from '../src/living/copyist.js';
import {tailor} from '../src/living/drape.js';
import {portraitDetail} from '../src/living/seated-detail.js';
import {reducedSheet} from '../src/living/surface-tier.js';
import {prepareGLBatch,createBatchPass} from '../src/core/gl-batches.js';

test('distant cuts retain the cap, every strand end and the woven band',()=>{
  for(const id of ['copyist','myrto']){
    const b=readFileSync(new URL('../src/data/'+id+'.bin',import.meta.url));
    const cut=readCut(Uint8Array.from(b).buffer,b.readUInt32LE(4));
    const cap=new T.BoxGeometry();
    const full=fitCut(cap,{eye:[0,1.62,.024]},cut),far=reducedSheet(full);
    assert.ok(far.index.count<full.index.count*.52);
    assert.deepEqual(far.index.array.slice(0,cap.index.count),cap.index.array);
    const used=new Set(far.index.array),{uv}=full.attributes;
    for(let i=cap.attributes.position.count;i<uv.count;i++){
      if(uv.getY(i)===0||uv.getY(i)===1||i>=cap.attributes.position.count+cut.band)
        assert.ok(used.has(i),'missing endpoint '+i);
    }
    assert.equal(far.attributes.color,full.attributes.color);
    assert.equal(reducedSheet(full).index,far.index);
  }
});

test('named costumes respect the nearest instance, zoom, resolution and their motion buffers',()=>{
  const full=tailor('hero_demosthenes');
  full.setAttribute('aCitMotion',new T.InstancedBufferAttribute(new Float32Array(8),4));
  const actor=new T.InstancedMesh(full,new T.MeshBasicMaterial(),2);
  const camera=new T.PerspectiveCamera(56,16/9);
  const choose=portraitDetail(actor),place=(z,h=810)=>choose(0,0,z,camera,h);
  const set=z=>actor.setMatrixAt(1,new T.Matrix4().makeTranslation(0,0,z));
  set(12);place(14);
  assert.equal(actor.geometry,full);
  set(0);place(14);
  const far=actor.geometry;
  assert.ok(far.index.count<full.index.count*.56);
  for(const [key,value] of Object.entries(full.attributes))assert.equal(far.attributes[key],value);
  const {color,uv}=full.attributes,kept=new Set(far.index.array);
  // Across a fold, all columns remain. Along it, a row can only be
  // skipped if the neighbouring rows have the same embroidered stripe.
  for(let i=0;i<full.index.count;i+=3){
    const tri=full.index.array.subarray(i,i+3);
    for(const a of tri)for(const b of tri){
      if(uv.getX(a)===uv.getX(b)&&color.getZ(a)!==color.getZ(b))assert.ok(kept.has(a)&&kept.has(b));
    }
  }
  place(11);assert.equal(actor.geometry,far);
  place(10);
  const middle=actor.geometry;
  assert.ok(middle.index.count<full.index.count*.8&&middle.index.count>far.index.count);
  for(const [key,value] of Object.entries(full.attributes))assert.equal(middle.attributes[key],value);
  const keptMiddle=new Set(middle.index.array);
  for(let i=0;i<full.index.count;i+=3){
    const tri=full.index.array.subarray(i,i+3);
    for(const a of tri)for(const b of tri){
      if(uv.getX(a)===uv.getX(b)&&color.getZ(a)!==color.getZ(b))assert.ok(keptMiddle.has(a)&&keptMiddle.has(b));
    }
  }
  place(11);assert.equal(actor.geometry,middle);
  place(6.45);assert.equal(actor.geometry,middle);
  place(6);assert.equal(actor.geometry,full);
  place(6.45);assert.equal(actor.geometry,full);
  place(7);assert.equal(actor.geometry,middle);
  place(14);place(14,1620);assert.equal(actor.geometry,middle);
  place(14,3240);assert.equal(actor.geometry,full);
  place(14);camera.zoom=2;camera.updateProjectionMatrix();place(14);
  assert.equal(actor.geometry,middle);
  camera.zoom=4;camera.updateProjectionMatrix();place(14);
  assert.equal(actor.geometry,full);
});

test('a listener across the alley keeps the entire hair cap, every tip and the lip seam',()=>{
  const data=readFileSync(new URL('../src/data/copyist.bin',import.meta.url));
  const cut=readCut(Uint8Array.from(data).buffer,data.readUInt32LE(4));
  const cap=new T.BoxGeometry();
  function make(slotName){
    const mesh=new T.InstancedMesh(fitCut(cap,{eye:[0,1.62,.024]},cut),new T.MeshBasicMaterial(),1);
    mesh.material.userData.citizen={slotName};
    return mesh;
  }
  const hair=make('mat_hair'),beard=make('mat_beard');
  hair.userData._pbrSiblings=[beard];
  const original=hair.geometry,mouth=beard.geometry;
  const camera=new T.PerspectiveCamera(56,16/9);
  const choose=portraitDetail(hair);
  choose(0,0,8,camera,810);
  assert.equal(beard.geometry,mouth);
  const mid=hair.geometry;
  assert.ok(mid.index.count<original.index.count*.8);
  assert.deepEqual(mid.index.array.subarray(0,cap.index.count),cap.index.array);
  const used=new Set(mid.index.array),uv=original.attributes.uv;
  for(let i=cap.attributes.position.count;i<uv.count;i++){
    if(uv.getY(i)===0||uv.getY(i)===1||i>=cap.attributes.position.count+cut.band){
      assert.ok(used.has(i),'missing hair endpoint '+i);
    }
  }
  choose(0,0,14,camera,810);
  assert.ok(hair.geometry.index.count<mid.index.count);
  assert.ok(beard.geometry.index.count<mouth.index.count);
  choose(0,0,5,camera,810);
  assert.equal(hair.geometry,original);
  assert.equal(beard.geometry,mouth);
});

test('flower details keep their wind attributes, draw bounds and original inspection mesh',()=>{
  const eye=new T.PerspectiveCamera(56,16/9,.1,200);
  const light=new T.DirectionalLight();
  light.castShadow=true;
  const pass=createBatchPass(light,eye);
  const renderer={domElement:{height:810},shadowMap:{enabled:true}};
  const {group}=buildFestival(()=>0,{addCylinder(){},addOBB(){}});
  for(const name of ['Tripods:market-garden','Tripods:votive-cuttings','Agora:garland-stall']){
    const m=group.getObjectByName(name),full=m.geometry;
    prepareGLBatch(m);
    m.position.copy(full.boundingSphere.center).negate();
    m.updateMatrixWorld();
    pass.solids.length=0;
    pass.solids.push(m);
    const submit=(z,camera=eye)=>{
      camera.position.z=z;
      camera.updateMatrixWorld();
      pass.beforeRender(renderer,null,camera);
      const g=m.geometry;
      pass.restore();
      assert.equal(m.geometry,full);
      assert.ok(m.visible&&m.castShadow);
      return g;
    };
    const distant=submit(32);
    assert.ok(distant.index.count<full.index.count*.82,name);
    assert.equal(distant.boundingSphere,full.boundingSphere);
    for(const [key,a] of Object.entries(full.attributes))assert.equal(distant.attributes[key],a);
    assert.equal(submit(32,eye.clone()),full);
    assert.equal(submit(4),full);
    light.shadow.mapSize.setScalar(4096);
    assert.equal(submit(32),full);
    light.shadow.mapSize.setScalar(512);
  }
});
