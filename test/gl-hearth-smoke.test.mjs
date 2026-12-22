import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {MeshBasicNodeMaterial,MeshStandardNodeMaterial} from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {addStreetHearths} from '../src/city/bread-oven.js';
import {hearthSmokeFinish} from '../src/materials/gl-hearth-smoke.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

const transparent={transparent:true,depthWrite:false,side:T.DoubleSide};
const incense=()=>new MeshBasicNodeMaterial({...transparent,name:'athens-thymiaterion-incense-smoke-tsl'});
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,`${a} != ${b}`);

test('all six rotating oven flues emit on axis from inside the lip',()=>{
  const group=new T.Group(),mat=new T.MeshBasicMaterial(),smoke=incense();
  addStreetHearths(group,()=>0,{stone:mat,water:mat,smokeMaterial:smoke});
  const oven=group.getObjectByName('street-oven-smoke');
  const g=oven.geometry,pos=g.attributes.position.array.slice();
  assert.equal(hearthSmokeFinish(smoke,oven),'hearthSmokeOven');
  assert.deepEqual(g.attributes.position.array,pos);
  const flow=g.attributes.smokeFlow;
  assert.equal(oven.count,6);
  const seat=new T.Vector3(),frame=new T.Matrix4();
  for(let j=0;j<oven.count;j++){
    oven.getMatrixAt(j,frame);
    const lip=new T.Vector3(0,2.307,-.08).applyMatrix4(frame);
    for(let i=0;i<flow.count;i++){
      seat.fromBufferAttribute(flow,i).applyMatrix4(frame);
      near(seat.x,lip.x);
      near(seat.z,lip.z);
      if(g.attributes.uv.getY(i)===0)near(lip.y-seat.y,.053);
    }
  }
  hearthSmokeFinish(smoke,oven);
  assert.equal(g.attributes.smokeFlow,flow,'the second conversion reuses the chart');
});

test('incense, pedestal pan, sanctuary blaze and Peripatos coals keep separate flow rates and seats',()=>{
  const source=incense(),rates=new Set();
  const clock={value:2},night={value:.5},origin={value:new T.Vector3(3,4,5)};
  const gl=createGLFinishes({clock,night,origin});
  for(const [kind,height,centre,z,root] of [
    ['Incense',2.65,2.8,0,1.475],['Coal',1.8,2.08,0,1.18],
    ['Brazier',2.5,3.05,0,1.56],['Altar',2.8,2.275,1.421,.823],
  ]){
    const g=mergeGeometries([.3,.3+Math.PI/2].map(a=>
      new T.PlaneGeometry(.7,height,2,10).rotateY(a).translate(0,centre,z).toNonIndexed()));
    const mesh=kind==='Brazier'?new T.Mesh(g,source):new T.InstancedMesh(g,source,2);
    if(kind==='Altar')mesh.name='peripatos:smoke';
    const data=hearthSmokeFinish(source,mesh);
    assert.equal(data,'hearthSmoke'+kind);
    const flow=g.attributes.smokeFlow;
    for(let i=0;i<flow.count;i++){
      near(flow.getZ(i),z);
      if(g.attributes.uv.getY(i)===0)near(flow.getY(i),root);
    }
    const target=gl.convert(source,mesh),shader={...T.ShaderLib.basic,uniforms:{}};
    target.onBeforeCompile(shader);
    rates.add(shader.uniforms.ashVent.value[3]);
    assert.equal(shader.uniforms.afTime,clock);
    assert.equal(shader.uniforms.afNight,night);
    assert.equal(shader.uniforms.afOrigin,origin);
    assert.ok(target.forceSinglePass&&target.transparent&&!target.depthWrite);
    assert.match(shader.vertexShader,/attribute vec4 smokeFlow/);
    assert.match(shader.fragmentShader,/1\.-exp\(-density/);
  }
  assert.equal(rates.size,4);
  gl.dispose();
});

test('each Great Altar wisp starts above its own fire in site coordinates',()=>{
  const group=new T.Group(),source=new MeshBasicNodeMaterial(transparent);
  const seats=[[0,-1.6],[.4,.2],[-.35,1.8]];
  const planes=(w,h,x,y,z)=>[0,1.04,2.08].map(a=>
    new T.PlaneGeometry(w,h).rotateY(a).translate(x,y,z).toNonIndexed());
  const fire=new T.Mesh(mergeGeometries(seats.flatMap(([x,z])=>planes(.73,1.18,x,3.03,z))));
  const wisp=new T.Mesh(mergeGeometries(planes(3.2,6.4,0,6,0)),source);
  fire.name='GreatAltar:flames';
  wisp.name='GreatAltar:smoke';
  group.add(fire,wisp);
  assert.equal(hearthSmokeFinish(source,wisp),'hearthSmokeGreat');
  const flow=wisp.geometry.attributes.smokeFlow;
  for(let i=0;i<flow.count;i++){
    const [x,z]=seats[Math.floor(i/6)];
    near(flow.getX(i),x);
    near(flow.getZ(i),z);
  }
});

test('eight puff pairs become a continuous rising column across both depth layers',()=>{
  const source=new MeshStandardNodeMaterial({...transparent,name:'athens-aerial-hearth-kiln-smoke-tsl'});
  const parts=[];
  for(let p=0;p<8;p++){
    const h=(p+.35)/8;
    for(const yaw of [-.32,.42]){
      const g=new T.PlaneGeometry(2+11*h,2+13*h).rotateZ(.3*p).rotateY(yaw)
        .translate(15*h**1.24,28*h,-1.5*h**1.24).toNonIndexed();
      g.setAttribute('color',new T.Float32BufferAttribute(Array(6).fill([h,.3,.5]).flat(),3));
      parts.push(g);
    }
  }
  const g=mergeGeometries(parts),mesh=new T.Mesh(g,source);
  const gl=createGLFinishes(),target=gl.convert(source,mesh);
  assert.ok(target.isMeshStandardMaterial&&target.forceSinglePass&&!target.vertexColors);
  const shader={...T.ShaderLib.standard,uniforms:{}};
  target.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/attribute vec4 smokeFlow/);
  assert.match(shader.fragmentShader,/ashNoise/);
  const {smokeFlow:flow,uv}=g.attributes;
  const layers=[new Set(),new Set()];
  for(let i=0;i<flow.count;i++){
    const h=(Math.floor(i/12)+uv.getY(i))/8;
    near(flow.getX(i),15*h**1.24);
    near(flow.getY(i),28*h);
    near(flow.getZ(i),-1.5*h**1.24);
    near(Math.abs(flow.getW(i)),1+h);
    layers[Number(flow.getW(i)>0)].add(flow.getY(i));
  }
  assert.equal(layers[0].size,9);
  assert.deepEqual(layers[0],layers[1]);
  assert.equal(hearthSmokeFinish(source,new T.Mesh(new T.PlaneGeometry())), '');
  assert.equal(hearthSmokeFinish(new T.MeshBasicMaterial({name:'water-mist'}),mesh),'');
  gl.dispose();
});
