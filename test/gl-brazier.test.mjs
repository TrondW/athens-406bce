import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AdditiveBlending,BoxGeometry,DoubleSide,Mesh,InstancedMesh,Group,Matrix4,NormalBlending,PlaneGeometry,ShaderLib,SphereGeometry,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MeshBasicNodeMaterial,MeshStandardNodeMaterial} from 'three/webgpu';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildAcropolisBraziers} from '../src/world/athens_sculptures.js';
import {getTempleFlameMaterial,makeTempleFlameVanes} from '../src/arch/temple-fire.js';
import {eachFire,isFire} from '../src/materials/fire-kit.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

function compile(material){
  const shader={...ShaderLib.basic,uniforms:{}};
  material.onBeforeCompile(shader);
  return shader;
}
const source=name=>new MeshBasicNodeMaterial({name,side:DoubleSide,transparent:true,
  blending:AdditiveBlending,depthWrite:false});
function vanes(w,h,segments,count,x=0){
  return mergeGeometries(Array.from({length:count},(_,i)=>new PlaneGeometry(w,h,segments,6)
    .translate(0,h/2,0).rotateY(i*1.12).translate(x,0,0).toNonIndexed()));
}

test('summit and theatre ask the fire kit, one fire to a bowl, and share its material',()=>{
  const group=offlineMonument(buildAcropolisBraziers);
  const summit=group.getObjectByName('acropolis:brazier-flames');
  const pair=group.getObjectByName('acropolis:brazier-flames-theatre');
  assert.equal(pair.material,summit.material);assert.ok(isFire(pair)&&isFire(summit));
  assert.equal(pair.count,2);
  for(const mesh of [summit,pair]){
    const found=[],m=new Matrix4(),size=new Vector3();
    eachFire(mesh,(kind,foot,h,bowl)=>found.push([kind,h,bowl]));
    assert.equal(found.length,mesh.count);
    mesh.getMatrixAt(0,m);size.setFromMatrixScale(m);
    // The bed lies inside the rim, which is one unit across.
    for(const [kind,,bowl] of found){assert.equal(kind,'brazier');assert.ok(bowl>.3*size.x&&bowl<.5*size.x)}
  }
});

test('separate fuel beds retain their seats even when merged or converted in the other order',()=>{
  const gl=createGLFinishes({pbr:null});
  const m=source('monument:brazier-flame-tsl');
  const g=mergeGeometries([-1.5,.3,1.95].map(x=>vanes(.72,1.18,3,3,x)));
  const altar=new Mesh(g,m);
  altar.name='GreatAltar:flames';
  const fire=gl.convert(m,altar);
  const seat=g.attributes.fireSeat;
  assert.deepEqual([0,324,648].map(i=>+seat.getX(i).toFixed(2)),[-1.5,.3,1.95]);
  const bed=new MeshStandardNodeMaterial({name:'monument:altar-embers-tsl'});
  const grill=new Mesh(new BoxGeometry(4,.16,5),bed);
  const group=new Group();
  group.add(altar,grill);
  function coals(mesh){
    const shader={...ShaderLib.standard,uniforms:{}};
    gl.convert(mesh.material,mesh).onBeforeCompile(shader);
    return shader.uniforms.vents?.value;
  }
  assert.equal(coals(new Mesh(new SphereGeometry(.28),bed)),undefined);
  assert.deepEqual(coals(grill).map(v=>+v.x.toFixed(2)),[-1.5,.3,1.95]);
  assert.equal(compile(fire).uniforms.fireGrill.value,1);
  const small=source('sanctuary-brazier-flame');
  const a=vanes(.54,.72,2,2);
  const pan=gl.convert(small,new Mesh(a,small));
  assert.equal(pan.transparent,true);
  assert.equal(pan.blending,NormalBlending);
  assert.equal(pan.map,null);
  assert.equal(compile(fire).uniforms.fireHeat.value,compile(pan).uniforms.fireHeat.value);
  for(const material of [m,small,source('Parthenon:oil-lamp')]){
    const plane=new PlaneGeometry(.54,.72,2,6);
    assert.equal(compile(gl.convert(material,new Mesh(plane,material))).uniforms.fireHeat,undefined);
  }
  a.deleteAttribute('uv');
  assert.equal(compile(gl.convert(small,new Mesh(a,small))).uniforms.fireHeat,undefined);
  gl.dispose();
});

test('wall torch and kettle share a material while only the kettle has a 62 cm floor',()=>{
  const gl=createGLFinishes({pbr:null});
  const m=source('refugee-campfire-flame-tsl');
  const gate=new Mesh(vanes(.58,.88,3,3),m);
  const camp=new InstancedMesh(vanes(.72,1.08,3,3),m,48);
  gl.convert(m,gate); gl.convert(m,camp);
  const a=camp.geometry.attributes.fireSeat;
  assert.ok(a.getY(0)<.15&&a.getW(0)+a.getY(0)<.62);
  assert.ok(gate.geometry.attributes.fireSeat.getW(0)>.9);
  const parent=new Group(), disk=new MeshBasicNodeMaterial({color:0xff5a14});
  parent.name='long-walls-refugee-shelters';
  const bed=new InstancedMesh(new PlaneGeometry(),disk,48);
  parent.add(bed);
  assert.match(compile(gl.convert(disk,bed)).fragmentShader,/float charcoal/);
  assert.doesNotMatch(compile(gl.convert(disk,new Mesh(bed.geometry,disk))).fragmentShader,/float charcoal/);
  gl.dispose();
});

test('OpenEmber R8 bricks animate without a wrap jump or an empty frame',()=>{
  const data=readFileSync(new URL('../data/openember-hearth.bin',import.meta.url));
  const start=i=>i%4*20+Math.floor(i/4)%5*28*80+Math.floor(i/20)*20*80*140;
  const deltas=[];
  for(let i=0;i<80;i++){
    let change=0,max=0;
    for(let z=0;z<20;z++)for(let y=0;y<28;y++)for(let x=0;x<20;x++){
      const index=x+80*(y+140*z),v=data[index+start(i)];
      change+=Math.abs(v-data[index+start((i+1)%80)]);
      max=Math.max(max,v);
    }
    assert.ok(max>130);
    deltas.push(change);
  }
  const wrap=deltas.pop();
  assert.ok(Math.min(...deltas)>0&&wrap>=Math.min(...deltas)&&wrap<=Math.max(...deltas));
});

test('camp receivers do not paint the whole stand as pottery',async()=>{
  const {buildAthensFortifications}=await import('../src/city/themistoclean_wall.js');
  const camp=offlineMonument(buildAthensFortifications).getObjectByName('long-walls-refugee-shelters');
  const gl=createGLFinishes({pbr:null});
  const [stand]=camp.children.filter(m=>m.material?.name==='themistoclean-wall-timber-pbr');
  for(const mesh of [stand,camp.children.find(m=>m.material?.name==='themistoclean-wall-socle-pbr')]){
    const target=gl.convert(mesh.material,mesh);
    const shader={...ShaderLib.standard,uniforms:{}};
    target.onBeforeCompile(shader);
    assert.match(shader.fragmentShader,/outgoingLight\+=vec3\(.25/);
    if(mesh!==stand)continue;
    assert.match(shader.vertexShader,/gl_VertexID>=108 && gl_VertexID<486/);
    assert.equal(mesh.geometry.index,null);
    const p=mesh.geometry.attributes.position;
    for(let i=108;i<486;i++){
      assert.ok(Math.hypot(p.getX(i),p.getZ(i))<.261&&p.getY(i)>.619&&p.getY(i)<1.011);
    }
  }
  gl.dispose();
});

test('a temple flame is a fire of the kit, whatever its name',()=>{
  const flame=getTempleFlameMaterial(),g=mergeGeometries([-3,5].flatMap(x=>makeTempleFlameVanes(.2,.4,x,2,0))),at=[];
  const mesh=new Mesh(g,flame);mesh.name='renamed';
  assert.ok(isFire(mesh));
  eachFire(mesh,(kind,foot,h)=>at.push([Math.round(foot.x),+h.toFixed(2)]));
  assert.deepEqual(at,[[-3,.58],[5,.58]]);
});
