import test from 'node:test';
import assert from 'node:assert/strict';
import {DoubleSide,Group,Mesh,MeshBasicMaterial,PointLight,PlaneGeometry,Raycaster,Vector3} from 'three';
import {MeshBasicNodeMaterial} from 'three/webgpu';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {SKY_UNIFORMS} from '../src/core/webgpu_sky.js';
import {WEATHER_UNIFORMS} from '../src/core/weather_system.js';
import {daylightSurfaces,setDaylight,windowDaylight,roomLightWeight} from '../src/streaming/room-light.js';
import {doorway} from '../src/streaming/workshop-layout.js';
import {AthensInteriorStreamer,HERO_ENTERABLE_BUILDINGS,buildEnterableShell} from '../src/streaming/interior_streamer.js';

test('the open threshold, landing and far corners all retain the window light',()=>{
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const h=spec.d/2;
    const weight=(x,z,open=1)=>roomLightWeight(spec,x,z,Math.hypot(x,z-h),open);
    for(const x of [-1,1])for(const z of [-1,1])
      assert.equal(weight(x*(spec.w/2-.48),z*(h-.48)),1);
    for(let z=-h+.5;z<h+1.77;z+=.05)assert.equal(weight(0,z),1);
    assert.equal(weight(0,h+1.63,0),0);
    assert.equal(weight(0,h+6.1),0);
    for(let z=h;z<h+6.1;z+=.02){
      const gain=weight(0,z)-weight(0,z+.02);
      assert.ok(gain>=0&&gain<.008);
    }
  }
});

test('daylight resets after rain or darkness, including rooms mounted after WebGL conversion',()=>{
  const source=new MeshBasicNodeMaterial({transparent:true,opacity:.38});
  const heater=new MeshBasicNodeMaterial({transparent:true,opacity:.56});
  const mats={windowFloorSunPatch:source,ovenFireBounce:heater};
  const room=()=>{
    const g=new Group().add(new Mesh(new PlaneGeometry(),source),new Mesh(new PlaneGeometry(),heater));
    return daylightSurfaces(g,mats);
  };
  const a=room();
  assert.equal(a.length,1);
  setDaylight(a,windowDaylight(0,0));
  assert.equal(source.opacity,0);
  const b=room();
  const engine=createGLFinishes({pbr:null});
  b[0].mesh.material=engine.convert(source,b[0].mesh,'interior');
  assert.notEqual(source,b[0].mesh.material);
  for(const list of [a,b]){
    for(let i=0;i<3;i++)setDaylight(list,windowDaylight(1,1));
    assert.ok(Math.abs(list[0].mesh.material.opacity-.038)<1e-7);
    setDaylight(list,windowDaylight(1,0));
    assert.equal(list[0].mesh.material.opacity,.38);
    assert.equal(heater.opacity,.56);
  }
  engine.dispose();
});

test('walking into the bakery keeps the two allocated lights and leaves the oven alight at night',t=>{
  const spec=HERO_ENTERABLE_BUILDINGS.find(s=>s.archetype==='bakery');
  const {dayFactor}=SKY_UNIFORMS,{rainIntensity}=WEATHER_UNIFORMS;
  const saved=[dayFactor.value,rainIntensity.value];
  t.after(()=>{[dayFactor.value,rainIntensity.value]=saved});
  dayFactor.value=1;rainIntensity.value=0;
  const root=new Group(),lightPool=[new PointLight(),new PointLight()];
  const fixture={group:new Group(),mounted:true,hearthWorld:new Vector3(1,2,3),
    hearthIntensity:4.8,sunPatchWorld:new Vector3(4,3,2),sunPatchIntensity:8.2};
  const s=Math.sin(spec.rotY),c=Math.cos(spec.rotY),h=spec.d/2;
  const door={spec,doorWorldX:spec.x+s*h,doorWorldZ:spec.z+c*h,
    doorOpenT:1,forceOpen:true,shell:{leftDoor:new Group(),rightDoor:new Group()}};
  const streamer=Object.assign(Object.create(AthensInteriorStreamer.prototype),
    {root,lightPool,stats:{},cache:new Map([[spec.id,fixture]]),_tick:0,entries:[door]});
  const approach=z=>streamer.update({x:spec.x+s*z,z:spec.z+c*z},new Vector3(),new Vector3(),.43,.016);
  let previous=0;
  for(let z=h+6;z>=-h+.5;z-=.04){
    approach(z);
    const next=lightPool[1].intensity;
    assert.ok(next>=previous&&next-previous<.14);
    previous=next;
  }
  assert.equal(previous,8.2);
  const intensity=lightPool[0].intensity;
  dayFactor.value=0;
  approach(0);
  assert.equal(lightPool[1].intensity,0);
  assert.equal(lightPool[0].intensity,intensity);
  assert.equal(lightPool.length,2);
});

test('actual moving cedar leaves and the timber lattices block the direct sun without sealing the openings',()=>{
  const mats=new Proxy({},{get:(m,name)=>m[name]??=new MeshBasicMaterial({name,side:DoubleSide})});
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const {group,leftDoor,rightDoor,openings}=buildEnterableShell(spec,mats,{geometryOnly:true});
    group.position.set(0,0,0);
    group.rotation.set(0,0,0);
    group.updateMatrixWorld(true);
    const casters=[];
    group.traverse(mesh=>{if(mesh.isMesh&&mesh.castShadow)casters.push(mesh)});
    const hd=spec.d/2;
    const blocked=(x,y,z)=>new Raycaster(new Vector3(x,y,hd+z),new Vector3(0,0,-1),0,z+.55)
      .intersectObjects(casters,false).length>0;
    for(const x of [-.51,.41]){
      assert.ok(blocked(x,.85,1),spec.id+' panel');
      assert.ok(blocked(x,1.23,1),spec.id+' centre rail');
    }
    leftDoor.rotation.y=doorway.left;
    rightDoor.rotation.y=doorway.right;
    group.updateMatrixWorld(true);
    for(const x of [-.51,.41])assert.ok(!blocked(x,.85,1),spec.id+' open door');
    for(const {x,sill,h} of openings.front.slice(1)){
      const y=sill+h*.5+.14;
      assert.ok(blocked(x,y,.6),spec.id+' lattice');
      assert.ok(!blocked(x+.13,y,.6),spec.id+' window gap');
    }
  }
});
