// Vines and awnings part between the camera and Lykos, softly, and only for
// his own camera.
import test from 'node:test';import assert from 'node:assert/strict';
import {BufferAttribute,BufferGeometry,Group,Mesh,MeshStandardMaterial,PerspectiveCamera,Vector3} from 'three';
import {fillOf,leafCentres,lens,lensEye,lookAway,lookFrom,partBefore,veilAt} from '../src/game/hero-fade.js';

const eye={x:0,y:1.9,z:3},d={x:0,y:-.08,z:-.997},man={x:0,y:0,z:0},at=(x,y,z,on)=>veilAt({x,y,z},eye,d,man,on);
test('what hides him opens, what stands beside or behind him stays',()=>{
  assert(at(0,1.3,1.4)<.01);assert(at(.1,1.6,2)<.01);
  assert.equal(at(2.2,1.3,0),1);assert.equal(at(0,1.3,-1),1);assert.equal(at(0,1,-.1),1);
  assert.equal(at(0,1.3,1.4,0),1,'nothing changes in first person');
  assert(at(.3,1.9,2.8)<.01,'a leaf at the lens');
});
test('leaves thin gradually across the picture and along the line',()=>{
  for(const [step,path] of [[.01,i=>at(-3+i*.01,1.2,1.4)],[.01,i=>at(0,1.2,-2+i*.01)]]){let last=path(0);
    for(let i=1;i<600;i++){const k=path(i);assert(Math.abs(k-last)<.08,'a jump of '+(k-last)+' at '+i*step);last=k}}
});
test('the opening takes a quarter of a second, and pictures close it',()=>{
  const e=new Vector3(0,1.9,3);lookAway();const seen=[];
  for(let i=0;i<20;i++){lookFrom(e,0,0,0,1/60);seen.push(lens.lensOn.value.w)}
  assert(seen[0]<.1&&seen[8]<.7&&seen[19]===1);assert(lensEye.value.equals(e));
  lookAway();assert.equal(lens.lensOn.value.w,0);
  lookAway(true);for(let i=0;i<30;i++)lookFrom(e,0,0,0,1/60);assert.equal(lens.lensOn.value.w,0,'as long as the picture is being made');
  lookAway();lookFrom(e,0,0,0,1/60);assert(lens.lensOn.value.w>0);
});
test('the finished material keeps its own program and gains the opening',()=>{
  const m=new MeshStandardMaterial();m.customProgramCacheKey=()=>'vine';m.onBeforeCompile=s=>{s.fragmentShader+='// own'};partBefore(m);
  const s={uniforms:{},vertexShader:'',fragmentShader:'varying vec3 vViewPosition;\nvoid main() {\n}'};m.onBeforeCompile(s);
  assert.equal(m.customProgramCacheKey(),'vine/veil');assert.equal(s.uniforms.lensOn,lens.lensOn);assert.match(s.fragmentShader,/void main\(\) \{\npartVeil\(\);/);assert.match(s.fragmentShader,/own/);
});
const plant=(leaves,stem=true)=>{ // leaves [x,y,z] of 8 cm, and one stem of 3 m
  const p=[];for(const [x,y,z] of leaves)p.push(x-.04,y-.04,z,x+.04,y-.04,z,x,y+.04,z, x-.04,y-.04,z,x+.04,y-.04,z,x,y-.02,z+.03);if(stem)p.push(0,0,0,.01,0,0,0,3,0);
  return new BufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array(p),3));
};
test('every leaf knows its own middle, and a stem is no leaf',()=>{
  const g=leafCentres(plant([[1,1,0],[-1,1.5,.2]])),a=g.attributes.leafAt;assert.equal(a.count,15);
  for(let i=0;i<6;i++){assert.equal(a.getW(i),0);assert(Math.abs(a.getX(i)-1)<1e-6);assert(Math.abs(a.getY(i)-1)<1e-6)}
  for(let i=12;i<15;i++)assert.equal(a.getW(i),1);assert.equal(g.userData.leaves.length,2);
});
test('plants that fill the picture are noticed, a sprig is not, and then those beside him part',()=>{
  const cam=new PerspectiveCamera(56,16/9);cam.position.set(0,1.6,0);cam.updateMatrixWorld();const make=(n,w)=>{const l=[];for(let i=0;i<n;i++)l.push([w+((i*.618)%1-.5)*1.4,.9+((i*.414)%1)*1.4,-1.4]);const m=new Mesh(leafCentres(plant(l,false)));new Group().add(m);m.updateMatrixWorld();return m};
  assert(fillOf(cam,[make(240,0)])>.5);assert(fillOf(cam,[make(6,1)])<.1);
  assert.equal(at(1.7,1.4,1.4),1);assert(veilAt({x:1.2,y:1.6,z:1.6},eye,d,man,1,1)<.6);
});
