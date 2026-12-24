import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createNightLights,doorSills,modelledFires,sillLamps,litWindows,LAMPS} from '../src/core/night-lights.js';
import {createPuddles} from '../src/core/gl-puddles.js';
import {buildWatchFires} from '../src/world/watch-fires.js';

function city(){
  const root=new T.Group(),houses=new T.Group();root.position.set(-512,0,40);root.add(houses);
  houses.userData.sills=[];
  for(let i=0;i<400;i++)houses.userData.sills.push([(i%20)*9,100,Math.floor(i/20)*9,i]);
  // One bowl of fire, already charted, drawn twice.
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
  g.setAttribute('fireSeat',new T.Float32BufferAttribute([0,1,0,.8,0,1,0,.8,0,1,0,.8],4));
  const fire=new T.InstancedMesh(g,new T.MeshBasicMaterial(),2);
  fire.setMatrixAt(0,new T.Matrix4().makeTranslation(30,100,30));fire.setMatrixAt(1,new T.Matrix4().makeTranslation(60,100,30));
  root.add(fire);root.updateMatrixWorld(true);
  return root;
}

test('fires keep Athens coordinates after an origin shift, and lamps stand beside the door',()=>{
  const root=city(),fires=modelledFires(root);
  assert.deepEqual(fires.map(f=>f.x),[30,60]);
  assert.ok(fires.every(f=>f.y>101&&f.y<102));
  const sills=doorSills(root),lamps=sillLamps(sills);
  assert.ok(lamps.length>sills.length*.4&&lamps.length<sills.length*.8);
  assert.deepEqual(lamps,sillLamps(sills));
  for(const l of lamps){
    const [x,y,z]=sills.find(s=>Math.hypot(s[0]-l.x,s[2]-l.z)<1);
    const across=(l.x-x)*l.nz-(l.z-z)*l.nx;
    assert.ok(Math.abs(Math.abs(across)-.6)<1e-6);
    // Before the wall face and on the level part of the landing.
    const out=(l.bx-x)*l.nx+(l.bz-z)*l.nz;
    assert.ok(out>.1&&out+.09<.3);
    assert.ok(l.y>y+.3&&l.y<y+.45);
  }
});

test('only the nearest lamps are lit, none by day or inside a room',()=>{
  const root=city(),night=createNightLights({root,sills:doorSills(root)}),u=night.uniforms;
  const eye=new T.PerspectiveCamera(60,16/9,.1,9000);
  eye.position.set(80-512,101.6,80+40);eye.lookAt(80-512,101.6,-100);eye.updateMatrixWorld();
  const shade=new T.Color(.05,.08,.15);
  night.update(eye,1,0,shade,1080);assert.equal(u.lampCount.value,0);assert.equal(night.group.visible,false);
  night.update(eye,1,1,shade,1080,true);assert.equal(u.lampCount.value,0);
  night.update(eye,1,1,shade,1080);
  assert.equal(u.lampCount.value,LAMPS);
  for(const p of u.lampAt.value)assert.ok(p.w>=0&&p.w<3&&Number.isFinite(p.x+p.y+p.z));
  // The last place is dark, so a change of rank is never seen.
  assert.ok(u.lampAt.value.at(-1).w<.2);
  night.dispose();
});

test('puddles go only on opaque streets and ground, and compile after the last normal',()=>{
  const puddles=createPuddles({level:{value:1},rain:{value:1},clock:{value:0}});
  const street=new T.MeshStandardMaterial();street.userData.glFinish='road';
  const wall=new T.MeshStandardMaterial();wall.userData.glFinish='marble';
  assert.equal(puddles.attach(wall),false);
  assert.equal(puddles.attach(street),true);
  const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader};
  street.onBeforeCompile(shader);
  const s=shader.fragmentShader;
  assert.ok(s.indexOf('float apPool=')>s.indexOf('#include <normal_fragment_maps>'));
  assert.ok(s.indexOf('float apPool=')<s.indexOf('#include <lights_physical_fragment>'));
});

test('only windows that glow light the street, and they light it outward',()=>{
  // Two windows on one wall: number 1 (phase .618) is dark, 3 (.854) is lit.
  const panes=[1,3].map((n,i)=>{const g=new T.PlaneGeometry(1,1).translate(4*i,2,0);
    for(let v=0;v<4;v++)g.attributes.uv.setX(v,g.attributes.uv.getX(v)*.98+.01+2*n);return g});
  const root=new T.Group();root.position.set(-512,0,40);
  for(const g of panes){const m=new T.MeshBasicMaterial();m.name='athens-warm-recess-tsl';root.add(new T.Mesh(g,m))}
  root.updateMatrixWorld(true);
  const found=litWindows(root);
  assert.equal(found.length,1);
  assert.ok(Math.abs(found[0].x-4)<1e-6&&Math.abs(found[0].z-.3)<1e-6);
  assert.deepEqual([found[0].nx,found[0].nz],[0,1]);
  // Merged houses use the same numbers again. Each window keeps its place.
  const pair=mergeGeometries([panes[1],panes[1].clone().translate(40,3,0)]);
  const m=new T.MeshBasicMaterial();m.name='athens-warm-recess-tsl';
  const town=new T.Group();town.add(new T.Mesh(pair,m));town.updateMatrixWorld(true);
  assert.deepEqual(litWindows(town).map(w=>[Math.round(w.x),Math.round(w.y)]),[[4,2],[44,5]]);
});

test('every fire in a basket on the squares is known as one, so that its bowl throws a shade',()=>{
  const {group}=buildWatchFires(()=>40);group.updateMatrixWorld(true);const found=modelledFires(group);
  assert.ok(found.length>5&&found.every(f=>f.basket),found.filter(f=>f.basket).length+' of '+found.length);
});
