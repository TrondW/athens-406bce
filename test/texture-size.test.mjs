import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Mesh,MeshStandardMaterial,ShaderLib,Texture} from 'three';
import {mapSize,mapUrls,getPbrSet,getNodePbrSet,PBR_ASSET_NAMES,preloadCitySurfaces} from '../src/materials/pbr_textures.js';
import {createGLFinishes,glSurfaceSets} from '../src/materials/gl-finish.js';

test('core surface maps keep aspect, never upscale, and use full size on ultra',()=>{
  assert.deepEqual(mapSize(4096,2048,'nor',false),[2048,1024]);
  assert.deepEqual(mapSize(2048,4096,'diff',false),[1024,2048]);
  assert.deepEqual(mapSize(2048,2048,'arm',false),[1024,1024]);
  assert.deepEqual(mapSize(256,512,'diff',false),[256,512]);
  for (const kind of ['nor','diff','arm'])assert.deepEqual(mapSize(4096,4096,kind,true),[4096,4096]);
});

test('ordinary quality fetches maps at the sampled size and ultra keeps the originals',()=>{
  const original='/external_assets/pbr/marble_01/diff.jpg';
  assert.deepEqual(mapUrls('marble_01','diff',false),['/external_assets/pbr-web/marble_01/diff.webp',original]);
  assert.deepEqual(mapUrls('marble_01','diff',true),[original]);
  assert.deepEqual(mapUrls('not-built','arm',false),['/external_assets/pbr/not-built/arm.jpg']);
});

test('a missing web copy falls back to the original without losing its slot',async t=>{
  const {getPbrSet}=await import('../src/materials/pbr_textures.js?fallback');
  const {document,Image}=globalThis,urls=[];
  t.after(()=>{
    for(const [k,v] of Object.entries({document,Image}))if(v)globalThis[k]=v;else delete globalThis[k];
  });
  globalThis.document={createElement:()=>({getContext:()=>null})};
  globalThis.Image=class {
    width=64;height=64;
    set src(url){urls.push(url);queueMicrotask(()=>url.includes('pbr-web')?this.onerror(Error('missing')):this.onload())}
  };
  const set=await getPbrSet('marble_01').ready;
  assert.equal(set.map.image.width,64);
  assert.equal(set.normalMap.image.width,64);
  assert.equal(urls.length,6);
  assert.equal(urls.filter(url=>url.startsWith('/external_assets/pbr/')).length,3);
});

test('the walk decodes its actual surfaces, repeated timber shares pixels and WebGPU loads every graph',async()=>{
  const urls=[],{document,Image}=globalThis;
  globalThis.document={createElement:()=>({getContext:()=>null})};
  globalThis.Image=class {
    width=64;height=64;
    set src(url){urls.push(url);queueMicrotask(()=>this.onload())}
  };
  try{
    const pending=preloadCitySurfaces(false,glSurfaceSets);
    const oak=getPbrSet('rough_wood',2);
    const dormant=getNodePbrSet('sandstone_blocks_04');
    assert.equal(dormant.normalMap.image.width,4);
    const deferred=['marble_cliff_01','clay_roof_tiles_03','cobblestone_floor_03'];
    for(const name of deferred)assert.equal(getNodePbrSet(name).normalMap.image.width,4);
    const surfaces=await pending;
    const adapter=createGLFinishes({textures:{earth:new Texture(),plaster:new Texture()}});
    for(const [name,asset] of [['athens-corrugated-terracotta-pbr',deferred[1]],['athens-road-cobbles-pbr',deferred[2]]]){
      const material=new MeshStandardMaterial({name});
      const finish=adapter.convert(material,new Mesh(new BoxGeometry(),material));
      const shader={...ShaderLib.standard,uniforms:{}};
      finish.onBeforeCompile(shader);
      const surface=surfaces.find(set=>set.name===asset);
      assert.equal(shader.uniforms.afDetailColor.value,surface.map);
      assert.equal(shader.uniforms.afMask.value,surface.armMap);
      assert.equal(shader.uniforms.afScanNormal,undefined);
    }
    adapter.dispose();
    const timber=getPbrSet('rough_wood');
    assert.equal(urls.length,glSurfaceSets.length*3-deferred.length);
    assert.ok(urls.every(url=>glSurfaceSets.includes(url.split('/').at(-2))));
    assert.equal(oak.map.source,timber.map.source);
    assert.equal(oak.map.image.width,64);
    assert.equal(oak.map.repeat.x,2);
    assert.equal(timber.map.repeat.x,1);
    for(const name of glSurfaceSets){
      const surface=getPbrSet(name);
      if(!deferred.includes(name))assert.equal(getNodePbrSet(name),surface);
      assert.equal(surface.map.image.width,64);
      assert.equal(surface.armMap.image.width,64);
      assert.equal(urls.includes('/external_assets/pbr-web/'+name+'/nor_gl.jpg'),!deferred.includes(name));
    }
    const cliff=getPbrSet(deferred[0]),normal=cliff.normalMap;
    assert.equal(normal.image.width,4);
    assert.equal(cliff.normalMap,normal);
    assert.equal(cliff.ready,cliff.ready);
    assert.equal(await cliff.ready,cliff);
    assert.equal(normal.image.width,64);
    const roof=getPbrSet(deferred[1],3);
    assert.equal(await roof.ready,roof);
    assert.equal(roof.normalMap.source,getPbrSet(deferred[1]).normalMap.source);
    assert.equal(roof.normalMap.image.width,64);
    assert.equal(roof.normalMap.repeat.x,3);
    assert.equal(urls.length,glSurfaceSets.length*3-1);
    const full=await preloadCitySurfaces(true);
    assert.equal(full.length,PBR_ASSET_NAMES.length);
    assert.equal(urls.length,3*PBR_ASSET_NAMES.length);
    assert.equal(new Set(urls).size,urls.length);
    for(const name of deferred){
      assert.equal(getNodePbrSet(name),getPbrSet(name));
      assert.equal(getPbrSet(name).normalMap.image.width,64);
    }
    assert.equal(getNodePbrSet('sandstone_blocks_04').map.image.width,64);
  }finally{
    if(document)globalThis.document=document;else delete globalThis.document;
    if(Image)globalThis.Image=Image;else delete globalThis.Image;
  }
});

test('preload and late requests share four slots through decoding, resizing and failures',async t=>{
  const {getPbrSet,preloadCitySurfaces}=await import('../src/materials/pbr_textures.js?queued');
  const original=['document','Image','createImageBitmap'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]);
  t.after(()=>{
    for(const [key,descriptor] of original){
      if(descriptor)Object.defineProperty(globalThis,key,descriptor);
      else delete globalThis[key];
    }
  });
  const started=[],warnings=[];
  const pending=new Map();
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  t.mock.method(console,'warn',message=>warnings.push(message));
  globalThis.document={createElement:()=>({getContext:()=>null})};
  globalThis.Image=class {
    set src(url){
      this.id=url.split('/').slice(-2).join('/');
      this.width=this.height=/^(b|c)\//.test(this.id)?4096:1024;
      started.push(this.id);
      queueMicrotask(()=>{
        if(this.id==='c/nor_gl.jpg')this.onerror(Error('missing'));
        else this.onload();
      });
    }
    decode(){
      return new Promise((resolve,reject)=>{
        pending.set(this.id,()=>this.id==='a/arm.jpg'?reject(Error('bad pixels')):resolve());
      });
    }
  };
  globalThis.createImageBitmap=async (image,options)=>{
    if(image.id==='b/arm.jpg')throw Error('unsupported resize');
    await new Promise(resolve=>pending.set(image.id,resolve));
    return {width:options.resizeWidth,height:options.resizeHeight};
  };
  let ready=false;
  const surfaces=preloadCitySurfaces(false,['a','b','c']).then(sets=>{ready=true;return sets});
  const repeat=getPbrSet('d',3),last=getPbrSet('d');
  assert.equal(repeat.map.image.width,4);
  assert.equal(last.map.source,repeat.map.source);
  await tick();
  assert.equal(started.length,4);
  assert.equal(pending.size,4);
  async function finish(id){
    const resolve=pending.get(id);
    pending.delete(id);
    resolve();
    await tick();
    assert.ok(pending.size<=4);
  }
  await finish('b/diff.jpg');
  assert.equal(started.length,5);
  assert.equal(started[4],'b/nor_gl.jpg');
  assert.equal(ready,false);
  while(pending.size)await finish(pending.keys().next().value);
  const [a,b,c]=await surfaces;
  assert.equal(await repeat.ready,repeat);
  assert.equal(new Set(started).size,12);
  assert.equal(started.length,12);
  assert.equal(a.armMap.image.width,4);
  assert.equal(c.normalMap.image.width,4);
  assert.equal(warnings.length,2);
  assert.equal(b.map.image.width,2048);
  assert.equal(b.map.flipY,false);
  assert.equal(b.armMap.image.width,4096);
  assert.equal(b.armMap.flipY,true);
  assert.equal(c.armMap.image.width,1024);
  assert.equal(repeat.map.image,last.map.image);
  assert.equal(repeat.map.image.width,1024);
  assert.equal(repeat.map.repeat.x,3);
});

test('a picture that never arrives is asked for once more, and does not hold the city up',async t=>{
  const {patient}=await import('../src/materials/pbr_textures.js');
  let asked=[];
  // The first request hangs for ever, the second is answered.
  assert.equal(await patient(again=>{asked.push(again);return again?Promise.resolve('second'):new Promise(()=>{})},10),'second');
  assert.deepEqual(asked,[false,true]);
  // A quick answer is not asked for twice, and a quick refusal is passed on.
  asked=[];assert.equal(await patient(again=>{asked.push(again);return Promise.resolve('first')},10),'first');
  await new Promise(r=>setTimeout(r,30));assert.deepEqual(asked,[false]);
  await assert.rejects(patient(()=>Promise.reject(Error('gone')),10),/gone/);
  // The first may still win after the second was sent.
  assert.equal(await patient(again=>new Promise(r=>{if(!again)setTimeout(r,25,'late')}),10),'late');

  const {getPbrSet}=await import('../src/materials/pbr_textures.js?hangs');
  const {document,Image}=globalThis,held=[];
  t.mock.timers.enable({apis:['setTimeout']});
  t.after(()=>{for(const [k,v] of Object.entries({document,Image}))if(v)globalThis[k]=v;else delete globalThis[k]});
  globalThis.document={createElement:()=>({getContext:()=>null})};
  globalThis.Image=class{width=64;height=64;set src(url){if(url.includes('nor_gl'))held.push(this);else queueMicrotask(()=>this.onload())}};
  const set=getPbrSet('marble_01'),twice=getPbrSet('marble_01',2);let ready=false;set.ready.then(()=>{ready=true});
  const rest=async()=>{for(let i=0;i<40;i++)await Promise.resolve()};
  await rest();assert.equal(ready,false);
  t.mock.timers.tick(24000);await rest();
  assert.equal(ready,true,'the city goes on with the stand-in');assert.equal(set.normalMap.image.width,4);
  let thrown=0;set.normalMap.addEventListener('dispose',()=>thrown++);
  held[0].onload();await rest();
  assert.equal(set.normalMap.image.width,64,'and the picture takes its place when it comes');assert.equal(twice.normalMap.image.width,64);
  assert.equal(thrown,1,'the storage of the stand-in is given back, it has its size');
});
