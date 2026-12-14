import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import * as THREE from 'three/webgpu';
import {attribute,float} from 'three/tsl';
import {perform} from '../src/living/acting.js';
import {cycles,encodeStep,gaitTexture,legPose,planted,soleOffset} from '../src/living/gait.js';
import {streetStep} from '../src/living/crowds.js';

const decoded=value=>{
  const x=Math.fround(value);
  const code=Math.floor(x)-2;
  return {phase:x-Math.floor(x),row:Math.floor(code/128),gain:(code%128)/127};
};
const track=(speed,closed=false,dir=1)=>({
  u:.21,dir,speed:speed/10,pre:{road:{pts:[[0,0],[0,10]]},cum:[0,10],total:10,closed}
});

test('path distance is independent of tick rate, reversals and closed-road wraps',()=>{
  for(const dir of [-1,1])for(const closed of [true,false]){
    const a=track(1,closed,dir);
    let prev=streetStep(a,0);
    for(let i=1;i<=2400;i++){
      const p=streetStep(a,i/60);
      assert.ok(p.metres>=prev.metres-1e-8);
      const distance=closed?1/60:Math.abs(p.z-prev.z);
      assert.ok(Math.abs(p.metres-prev.metres-distance)<1e-8);
      prev=p;
    }
  }
});

test('both feet have ground contact, swing clearance and periodic knee motion',()=>{
  for(const d of cycles)for(let i=0;i<1000;i++){
    const p=i/1000,a=legPose(p,d),b=legPose(p+.5,d);
    assert.ok(a.y>=0&&a.y<.1&&Math.min(a.y,b.y)===0);
    assert.ok(Math.abs(a.drop-b.drop)<1e-8);
    if(p<=planted)assert.equal(a.y,0);
    if(p>.74&&p<.80)assert.ok(a.y>.08);
    const hip=.82+a.drop,knee=.41+a.kneeY,kneeZ=a.kneeZ+.081;
    assert.ok(Math.abs(Math.hypot(hip-knee,kneeZ)-.425)<1e-7);
    assert.ok(Math.abs(Math.hypot(knee-a.y,kneeZ-a.z)-.425)<1e-7);
    const next=legPose(p+.001,d);
    assert.ok(Math.abs(next.kneeZ-a.kneeZ)<.006);
  }
});

test('the packed, filtered WebGPU lookup holds a planted foot within one millimetre on straight flat pavement',t=>{
  const tex=gaitTexture(),{data,width}=tex.image;
  const z=(row,k)=>THREE.DataUtils.fromHalfFloat(data[4*(row*width+k%width)]);
  const point=(row,phase)=>{
    const s=phase*width,i=Math.floor(s);
    return z(row,i)*(1-s+i)+z(row,i+1)*(s-i);
  };
  let error=0;
  const rows=new Set();
  for(const hz of [24,30,60])for(const speed of [.91,1.08,1.25])for(const seed of [.2,.46,.57]){
    const a=track(speed);
    for(let k=0;k<4*hz;k++){
      const p=streetStep(a,k/hz),q=decoded(encodeStep(seed,p.metres,p.stride));
      rows.add(q.row);
      assert.equal(q.gain,1);
      for(const side of [0,.5]){
        const phase=(q.phase+side)%1;
        if(phase>=planted)continue;
        const d=cycles[q.row],offset=(seed/(2*Math.PI)+side)*d;
        const plant=Math.floor((p.metres+offset)/d)*d+d*planted/2-offset;
        error=Math.max(error,Math.abs(p.z+point(q.row,phase)-plant));
      }
    }
  }
  t.diagnostic('Maximum stance error from texture sampling '+(error*1000).toFixed(3)+' mm');
  assert.equal(rows.size,cycles.length);
  assert.ok(error<.001);
});

test('stance fit accounts for existing half-metre foot stagger in the actual draped models',t=>{
  const folder=new URL('../external_assets/scans/citizens/',import.meta.url);
  if(!existsSync(folder))return t.skip('Local character GLBs have not been built');
  for(const id of ['hero_woman_veil','citizen_woman_cloak','hero_demosthenes']){
    const b=readFileSync(new URL(id+'.glb',folder));
    const n=b.readUInt32LE(12),model=JSON.parse(b.subarray(20,20+n));
    const p=model.meshes.flatMap(m=>m.primitives).find(p=>model.materials[p.material].name==='mat_leather');
    const a=model.accessors[p.attributes.POSITION],buffer=model.bufferViews[a.bufferView];
    assert.equal(a.componentType,5126);
    const start=b.byteOffset+28+n+(buffer.byteOffset||0)+(a.byteOffset||0);
    const attr=new THREE.BufferAttribute(new Float32Array(b.buffer,start,a.count*3),3);
    const center=(a.min[0]+a.max[0])/2;
    for(let i=0;i<a.count;i++)attr.setX(i,attr.getX(i)-center);
    const correction=soleOffset(attr);
    if(id==='hero_demosthenes')assert.ok(Math.abs(correction)<.03);
    else assert.ok(correction>.24&&correction<.28);
  }
});

test('the trial generates WGSL for each body part and leaves the player independent',async()=>{
  // Generate shader source without creating a GPU device or requiring a browser.
  const renderer=new THREE.WebGPURenderer({canvas:{width:1440,height:810,style:{},addEventListener(){}}});
  renderer.backend.device={limits:{maxUniformBufferBindingSize:65536}};
  renderer.hasFeature=()=>false;
  const rig={eye:[.03,1.58,.071],lip:-.061,spacing:.032,side:[1,0,0],front:[0,0,1],
    up:[0,1,0],hero:true,longDrape:true,stagger:.26};
  const g=new THREE.BoxGeometry();
  g.setAttribute('aCitMotion',new THREE.InstancedBufferAttribute(new Float32Array(4),4));
  function build(slot,enabled,playerPhase=null){
    const m=new THREE.MeshBasicNodeMaterial();
    m.positionNode=perform(rig,slot,attribute('aCitMotion','vec4'),playerPhase,null,enabled);
    const b=new THREE.WGSLNodeBuilder(new THREE.InstancedMesh(g,m,1),renderer);
    b.camera=new THREE.PerspectiveCamera();
    b.scene=new THREE.Scene();
    b.build();
    return (b.vertexShader.match(/textureSampleLevel/g)||[]).length;
  }
  for(const slot of ['mat_skin','mat_chiton','mat_hair','mat_leather','mat_eyes']){
    assert.equal(build(slot,true),2);
    assert.equal(build(slot,false),0);
  }
  assert.equal(build('mat_skin',true,float(.2)),0);
});
