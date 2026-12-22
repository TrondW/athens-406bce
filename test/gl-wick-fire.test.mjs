import test from 'node:test';
import assert from 'node:assert/strict';
import {CanvasTexture,Group,Mesh,PlaneGeometry,ShaderLib,SphereGeometry,Vector3} from 'three';
import {MeshBasicNodeMaterial,MeshStandardNodeMaterial} from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {attachBouncedLight} from '../src/core/gl-irradiance.js';
import {createDaylight} from '../src/core/gl-daylight.js';
import {buildParthenon,chamberLamps} from '../src/arch/parthenon.js';
import {oilLamp} from '../src/streaming/attic-ware.js';
import {hangingLamp} from '../src/streaming/door-fittings.js';
import {cinderMaps,openHearth} from '../src/streaming/hearth-masonry.js';

function shader(material){
  const lib=material.isMeshStandardMaterial?ShaderLib.standard:ShaderLib.basic;
  const result={...lib,uniforms:{}};
  material.onBeforeCompile(result);
  return result;
}

function lamp(target,clock,origin){
  assert.equal(target.userData.glFinish,'wick');
  assert.equal(target.isMeshBasicMaterial,true);
  assert.equal(target.depthWrite,false);
  assert.equal(target.depthTest,true);
  assert.equal(target.transparent,true);
  const s=shader(target);
  assert.equal(s.uniforms.afOrigin,origin);
  assert.equal(s.uniforms.afTime,clock);
  assert.match(s.vertexShader,/modelMatrix\[3\].xz-afOrigin.xz/);
  assert.match(s.vertexShader,/float lift=span\*h\*h/);
  assert.match(s.fragmentShader,/vec3 wickHeat/);
  assert.match(s.fragmentShader,/exp\(-2.5\*chord\)/);
  assert.doesNotMatch(s.fragmentShader,/sampler2D/);
  return s;
}

test('all twelve temple tips move independently without detaching from the three bronze nozzles per bowl',()=>{
  const geometry=buildParthenon({flights:[]}).mb.wick.geometry();
  const source=new MeshBasicNodeMaterial({name:'Parthenon:oil-lamp'});
  const mesh=new Mesh(geometry,source);
  mesh.name='Parthenon:wick';
  const clock={value:7},origin={value:new Vector3()},gl=createGLFinishes({clock,origin});
  const p=geometry.attributes.position;
  assert.equal(p.count,3*chamberLamps.length*77);
  assert.equal(geometry.index.count,3*chamberLamps.length*360);
  // A phase boundary must never cut a triangle. There is no UV channel.
  for(let i=0;i<geometry.index.count;i++)
    assert.equal(Math.floor(geometry.index.getX(i)/77),Math.floor(i/360));
  for(let i=0;i<p.count;i+=77){
    for(let j=0;j<7;j++){
      const a=i+j*11,b=a+10;
      assert.ok(new Vector3().fromBufferAttribute(p,a).distanceTo(new Vector3().fromBufferAttribute(p,b))<1e-5);
      if(j)assert.ok(p.getY(a)>p.getY(a-11));
    }
  }
  const target=gl.convert(source,mesh);
  const s=lamp(target,clock,origin);
  assert.match(s.vertexShader,/float\(gl_VertexID\/77\)/);
  // Bound the tip travel within roomVisibility's 8 cm clearance.
  assert.ok(.15*Math.hypot(.133+.054,.073+.042,.073+.049)<.08);
  assert.equal(source.transparent,false);
  assert.equal(p.version,0);
  assert.equal(geometry.attributes.uv,undefined);
  assert.equal(shader(gl.convert(source,new Mesh(new PlaneGeometry(),source))).uniforms.wickPower,undefined);
  gl.dispose();
});

test('the same lamp batch material supports individually turned spouts in the room and hanging lamps at the threshold',()=>{
  const clock={value:3},origin={value:new Vector3()},gl=createGLFinishes({clock,origin});
  const source=new MeshStandardNodeMaterial({color:0xd65e12,emissive:0xff620a,emissiveIntensity:1.65});
  const flames=hangingLamp(2.58,4.6).flames;
  flames.push(oilLamp().flame.scale(1.15,1.15,1.15).rotateY(.35).translate(.18,1.08,-2.04));
  const mesh=new Mesh(mergeGeometries(flames.map(g=>g.toNonIndexed())),source);
  const group=new Group();
  group.add(mesh);
  const ordinary=gl.convert(source,mesh);
  group.name='enterable-shell-tripods-kapeleion';
  const wick=gl.convert(source,mesh);
  assert.notEqual(ordinary,wick);
  assert.equal(ordinary.isMeshStandardMaterial,true);
  const s=lamp(wick,clock,origin);
  assert.match(s.vertexShader,/float\(gl_VertexID\/300\)/);
  const {uv,position}=mesh.geometry.attributes;
  assert.equal(position.count,3*300);
  for(let i=0;i<position.count;i+=300){
    assert.equal(uv.getY(i),0);
    assert.equal(uv.getY(i+27),1);
  }
  group.name='streamed-interior:tripods-kapeleion';
  assert.equal(gl.convert(source,mesh),wick);
  assert.equal(source.emissiveIntensity,1.65);
  assert.equal(source.depthWrite,true);
  const other=new Mesh(new PlaneGeometry(),source);
  group.add(other);
  assert.equal(gl.convert(source,other),ordinary);
  gl.dispose();
});

test('only the bronze suspension pair reshapes its glowing spheres, leaving the bracket untouched',()=>{
  const clock={value:4},origin={value:new Vector3()},gl=createGLFinishes({clock,origin});
  const source=new MeshBasicNodeMaterial({color:0xffba5a});
  const mesh=new Mesh(new SphereGeometry(.02,6,5),source);
  const original=mesh.geometry.attributes.position.array.slice();
  mesh.name='r33:lamp-bracket-3';
  const bracket=gl.convert(source,mesh);
  mesh.name='r33:lamp-wick-3-0';
  const tip=gl.convert(source,mesh);
  mesh.name='r33:lamp-wick-3-1';
  assert.equal(gl.convert(source,mesh),tip);
  assert.notEqual(tip,bracket);
  assert.match(lamp(tip,clock,origin).vertexShader,/transformed.y=-.010\+span\*h/);
  assert.deepEqual(mesh.geometry.attributes.position.array,original);
  gl.dispose();
});

test('banked cinders and charred wood keep the original masks, GI and directional lighting',()=>{
  const origin={value:new Vector3()},clock={value:7},gl=createGLFinishes({clock,origin});
  const room=new Group(),fire=openHearth(true);
  const canvas=()=>new CanvasTexture({width:256,height:256});
  const inputs=[
    [fire.embers[0],{emissive:0xff8a36,emissiveMap:cinderMaps().glow,emissiveIntensity:4.4}],
    [fire.fuel[0],{emissive:0xffca89,map:canvas(),emissiveMap:canvas(),bumpMap:canvas(),emissiveIntensity:3.8}],
  ];
  for(const [g,props] of inputs){
    const source=new MeshStandardNodeMaterial(props);
    const mesh=new Mesh(g.index?g.toNonIndexed():g,source);
    const ordinary=gl.convert(source,mesh);
    room.name='streamed-interior:tripods-kapeleion';
    room.add(mesh);
    const hot=gl.convert(source,mesh);
    assert.notEqual(ordinary,hot);
    assert.equal(hot.emissiveMap,source.emissiveMap);
    assert.equal(hot.bumpMap,source.bumpMap);
    assert.equal(hot.depthWrite,true);
    attachBouncedLight(hot,{});
    createDaylight(origin).attach(hot);
    const s=shader(hot);
    assert.equal(s.uniforms.afTime,clock);
    assert.equal(s.uniforms.afOrigin,origin);
    assert.match(s.fragmentShader,/float vein=emissiveColor.r/);
    assert.match(s.fragmentShader,/distance\(pointLight.position,geometryPosition\)/);
    assert.match(s.fragmentShader,/agBounce\(enu,N\)/);
    assert.match(s.fragmentShader,/directLight.color\*=acTransmission/);
    assert.doesNotMatch(shader(ordinary).fragmentShader,/wickHeat/);
  }
  gl.dispose();
});
