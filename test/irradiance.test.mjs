import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DataUtils,InstancedMesh,BoxGeometry,MeshStandardMaterial,PerspectiveCamera,DirectionalLight} from 'three';
import {decodeRegion} from '../src/core/irradiance-data.js';
import {packFields,attachBouncedLight} from '../src/core/gl-irradiance.js';
import {asclepieionPlan} from '../src/arch/asclepieion.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {AthensGLEngine} from '../src/core/gl-engine.js';
import {prepareInstanceStorage} from '../src/core/webgpu_engine.js';

const files=['city','summit','tripods'].map(id=>new Uint8Array(readFileSync(new URL('../src/data/irradiance/'+id+'.bin',import.meta.url))).buffer);
const regions=files.map(decodeRegion);

// Independent CPU reference for the shader. The missing part of a
// receiver's weight is filled from directional probes, not redistributed
// to a distant corner with a tiny spatial weight.
function receivers(r,x,y,z,slope=[0,0]){
  const sx=r.step[0]*(r.nx-1)/r.w,sz=r.step[2]*(r.nz-1)/r.h;
  const u=(x-r.origin[0])/sx-.5,v=(z-r.origin[2])/sz-.5;
  const eligible=d=>{
    const t=Math.max(0,Math.min(1,(Math.abs(d)-.065)/.355));
    return 1-t*t*(3-2*t);
  };
  const clamp=(a,n)=>Math.max(0,Math.min(n-1,a));
  let mixedHeight=0,weight=0,red=0;
  for(const i of [Math.floor(u),Math.floor(u)+1])for(const j of [Math.floor(v),Math.floor(v)+1]){
    const a=clamp(i,r.w),b=clamp(j,r.h);
    const k=4*(b*r.w+a),h=DataUtils.fromHalfFloat(r.light[k+3]);
    const w=(1-Math.abs(i-u))*(1-Math.abs(j-v));
    const plane=y+(a-u)*sx*slope[0]+(b-v)*sz*slope[1];
    mixedHeight+=w*h;
    weight+=w*eligible(plane-h);
    red+=w*eligible(plane-h)*DataUtils.fromHalfFloat(r.light[k]);
  }
  return {weight,red,legacy:eligible(y-mixedHeight)};
}

test('a cliff and the terrace below cannot cast a fictitious dark band across Room II',()=>{
  const site=MONUMENTS_406BCE.asclepieion,p=asclepieionPlan();
  const theta=bearingToRotY(p.bearingDeg),u=p.rooms[1].x;
  const floor=site.westPorch.terrace+p.lift;
  let oldPeak=0;
  for(let v=-3.85;v<.71;v+=.035){
    const x=p.enu[0]+Math.cos(theta)*u+Math.sin(theta)*v;
    const z=p.enu[1]-Math.sin(theta)*u+Math.cos(theta)*v;
    const {weight,legacy}=receivers(regions[0],x,floor,z);
    oldPeak=Math.max(oldPeak,legacy);
    assert.equal(weight,0);
  }
  assert.ok(oldPeak>.99,'profile must exercise the former dark stripe');
});

test('flat and sloping receivers keep bilinear irradiance while mismatched corners defer to probes',()=>{
  const grid=(heights)=>({w:2,h:2,nx:2,nz:2,step:[16,1,16],origin:[0,0,0],
    light:heights.flatMap((y,i)=>[DataUtils.toHalfFloat(i/4),0,0,DataUtils.toHalfFloat(y)])});
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
  const flat=grid([3,3,3,3]);
  near(receivers(flat,8,3,8).red,.375);
  near(receivers(flat,15.8,3,15.7).red,.75);
  const hill=grid([3,4,5,6]);
  const sloped=receivers(hill,8,4.5,8,[1/8,2/8]);
  near(sloped.weight,1);
  near(sloped.red,.375);
  const lip=receivers(grid([15,3,3,3]),8,3,8);
  near(lip.weight,.75);
  near(lip.red,.375);
});

test('the GL receiver path samples four layer-bounded texels only for upward surfaces',()=>{
  const m=new MeshStandardMaterial(),shader={uniforms:{},fragmentShader:'#include <common>\n#include <lights_fragment_end>'};
  attachBouncedLight(m,{});
  m.onBeforeCompile(shader);
  const src=shader.fragmentShader;
  assert.equal((src.match(/agReceiver\(ivec3\(/g)??[]).length,4);
  assert.equal((src.match(/texelFetch\(agFloor,/g)??[]).length,1);
  assert.doesNotMatch(src,/textureLod\(agFloor/);
  assert.match(src,/abs\(planeY-l\.a\)/);
  assert.match(src,/min\(a\+1,ivec2\(g\.lm\.xy\)-1\)/);
  assert.ok(src.indexOf('if(n.y<=.68)return probes;')<src.indexOf('vec4 lo=mix(agReceiver'));
  m.dispose();
});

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
  assert.equal(texels,130356);
  assert.equal(total,116925);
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

test('the Agora field is fine enough to separate its porches and loads as the fifth volume',()=>{
  const agora=decodeRegion(new Uint8Array(readFileSync(new URL('../src/data/irradiance/agora-bounce.bin',import.meta.url))).buffer);
  assert.equal(agora.samples,768);
  assert.equal(agora.bounces,5);
  for(const step of agora.step)assert.ok(step<=2.001);
  assert.deepEqual(agora.sun,regions[0].sun);
  for(const site of ['hephaisteion','stoa_zeus','royal_stoa','stoa_poikile','tholos','altar_twelve_gods']){
    const [x,z]=MONUMENTS_406BCE[site].enu;
    assert.ok(x>agora.origin[0]+15&&x<agora.origin[0]+agora.step[0]*(agora.nx-1)-15,site);
    assert.ok(z>agora.origin[2]+15&&z<agora.origin[2]+agora.step[2]*(agora.nz-1)-15,site);
  }
  for(const array of [agora.light,agora.probes])assert.ok(array.every(x=>(x&0x7c00)!==0x7c00));
  const {field,surface,meta}=packFields([...regions,agora]),m=new MeshStandardMaterial();
  assert.equal(meta.at(-1).lm.z,3);
  // The offset belongs to this field alone. The older ones sample as before.
  assert.ok(meta.every(g=>g.bias===0));
  const wide=packFields([{...agora,bias:1.5}]);
  assert.equal(wide.meta[0].bias,1.5);
  wide.field.dispose();wide.surface.dispose();
  let black=0;
  for(let i=0;i<agora.nx*agora.ny*agora.nz;i++)if(DataUtils.fromHalfFloat(agora.probes[16*i+1])===0)black++;
  assert.ok(black/(agora.nx*agora.ny*agora.nz)<.005,'buried probes '+black);
  attachBouncedLight(m,{});
  const shader={uniforms:{},fragmentShader:'#include <common>\n#include <lights_fragment_end>'};
  m.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/agGrid\[5\]/);
  field.dispose();surface.dispose();m.dispose();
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
