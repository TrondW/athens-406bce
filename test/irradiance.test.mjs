import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DataUtils,InstancedMesh,BoxGeometry,MeshStandardMaterial,PerspectiveCamera,DirectionalLight} from 'three';
import {decodeRegion} from '../src/core/irradiance-data.js';
import {packFields} from '../src/core/gl-irradiance.js';
import {AthensGLEngine} from '../src/core/gl-engine.js';
import {prepareInstanceStorage} from '../src/core/webgpu_engine.js';

const files=['city','summit','tripods'].map(id=>new Uint8Array(readFileSync(new URL('../src/data/irradiance/'+id+'.bin',import.meta.url))).buffer);
const regions=files.map(decodeRegion);

test('all three production bakes have valid signed directional light and terrain heights',()=>{
  let texels=0,total=0;
  for(const r of regions){
    assert.equal(r.samples,768);
    assert.equal(r.bounces,5);
    assert.ok(r.faces>100000);
    assert.ok(Math.abs(Math.hypot(...r.sun)-1)<1e-5);
    assert.deepEqual(r.sun,regions[0].sun);
    texels+=r.w*r.h;
    total+=r.nx*r.ny*r.nz;
    for(const array of [r.light,r.probes]){
      assert.ok(array.every(x=>(x&0x7c00)!==0x7c00));
      assert.ok(array.some((x,i)=>i%4===0 && DataUtils.fromHalfFloat(x)>.05));
    }
    assert.ok(r.probes.some((x,i)=>i%16>=4&&i%4!==3&&DataUtils.fromHalfFloat(x)<-.005));
  }
  assert.equal(texels,122156);
  assert.equal(total,112215);
});

test('terrain-relative probe coefficients and ground atlas occupy disjoint GPU tiles',()=>{
  const {field,surface,meta}=packFields(regions);
  const {width:X,height:Y,data}=field.image;
  const {width:W,height:H,data:floor}=surface.image;
  for(const [i,r] of regions.entries()){
    const {nx,ny,nz,w,h}=r;
    for(const [x,z] of [[0,0],[w-1,h-1],[Math.floor(w/2),Math.floor(h/2)]]){
      const a=4*(x+W*(z+i*H)),b=4*(x+z*w);
      assert.deepEqual(floor.slice(a,a+4),r.light.slice(b,b+4));
    }
    for(const [x,y,z] of [[0,0,0],[nx-1,ny-1,nz-1],[1,2,3]]){
      for(let k=0;k<4;k++){
        const a=4*(x+X*(meta[i].base+y+k*ny+Y*z)),b=16*(x+nx*(y+ny*z))+4*k;
        assert.deepEqual(data.slice(a,a+4),r.probes.slice(b,b+4));
        assert.equal(data[a+3],r.probes[16*(x+nx*ny*z)+3]);
      }
    }
  }
  field.dispose();surface.dispose();
});

test('truncated or misversioned bakes are rejected before upload',()=>{
  assert.throws(()=>decodeRegion(files[0].slice(0,75)),/Truncated/);
  assert.throws(()=>decodeRegion(files[1].slice(0,-2)),/Invalid/);
  const wrong=files[2].slice(0);
  new DataView(wrong).setUint32(28,1,true);
  assert.throws(()=>decodeRegion(wrong),/Invalid/);
});

test('ordinary steps retain exposure and temporal history until a view transition',()=>{
  let resets=0;
  const engine={sunLight:new DirectionalLight(),camera:new PerspectiveCamera(),post:{reset(){resets++}}};
  for(const mode of ['street','street','street','lookout','lookout'])AthensGLEngine.prototype.setViewMode.call(engine,mode);
  assert.equal(resets,2);
});

test('a culled instance batch exceeding the WebGPU uniform limit retains its matrix pool',()=>{
  const mesh=new InstancedMesh(new BoxGeometry(),new MeshStandardMaterial(),2600);
  mesh.count=32;
  const original=mesh.instanceMatrix;
  prepareInstanceStorage(mesh,65536);
  assert.equal(mesh.instanceMatrix.isStorageInstancedBufferAttribute,true);
  assert.equal(mesh.instanceMatrix.array,original.array);
  const prepared=mesh.instanceMatrix;
  mesh.count=1500;
  prepareInstanceStorage(mesh,65536);
  assert.equal(mesh.instanceMatrix,prepared);
});

test('Tripods field covers the full footprint and stairs of all eight enterable workshops and houses',async()=>{
  const {HERO_ENTERABLE_BUILDINGS}=await import('../src/streaming/interior_streamer.js');
  const {origin,step,nx,nz,w,h}=regions[2];
  assert.ok(Math.abs((nx-1)*step[0]/w-.5)<.0001);
  assert.ok(Math.abs((nz-1)*step[2]/h-.5)<.0001);
  for(const s of HERO_ENTERABLE_BUILDINGS){
    for(const u of [-s.w/2,s.w/2])for(const v of [-s.d/2,s.d/2+4]){
      const x=s.x+Math.cos(s.rotY)*u+Math.sin(s.rotY)*v;
      const z=s.z-Math.sin(s.rotY)*u+Math.cos(s.rotY)*v;
      assert.ok(x>origin[0]&&x<origin[0]+step[0]*(nx-1),s.id);
      assert.ok(z>origin[2]&&z<origin[2]+step[2]*(nz-1),s.id);
    }
  }
});
