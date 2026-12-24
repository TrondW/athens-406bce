import test from 'node:test';import assert from 'node:assert/strict';
import * as T from 'three';
import {rememberLights,lampReaches} from '../src/core/light-memory.js';
// A program as three.js keeps it: values by name, a list of lamps with parts.
const values=()=>class{constructor(seq){this.seq=seq}static upload(){throw new Error('not replaced')}};
const part=(id,log)=>({id,setValue(gl,v){log.push(id+'='+(v?.join?.(',')??JSON.stringify(v)))}});
const lamp=(id,log)=>({id,seq:[],setValue(gl,l){log.push(id+' at '+l.position+' '+l.color.r)}});
function setup(){
  const Uniforms=values(),log=[],programs=[0,1].map(()=>new Uniforms([part('diffuse',log),part('ambientLightColor',log),{id:'pointLights',seq:[lamp(0,log),lamp(1,log)],setValue(){throw new Error('lamps go one by one')}}]));
  const renderer={info:{programs:programs.map(u=>({getUniforms:()=>u}))},render(scene){scene.draw()}};
  const at=z=>Object.assign(new T.Vector3(0,0,-z),{toString(){return String(-this.z)}});
  const state={ambient:[1,1,1],point:[{position:at(3),color:{r:0,g:0,b:0},distance:10},{position:at(4),color:{r:0,g:0,b:0},distance:10}]};
  const eye=new T.PerspectiveCamera(50,1.6,.1,100);
  const send=(k,colour,s=state)=>Uniforms.upload(null,programs[k].seq,{diffuse:{value:[colour]},ambientLightColor:{value:s.ambient},pointLights:{value:s.point}},null);
  return {log,renderer:{render:s=>renderer.render(s,eye)},at,state,send,stats:rememberLights(renderer),take:()=>log.splice(0)};
}
test('each program hears of the lights once a picture, and of its own values always',()=>{
  const {renderer,send,take,state,at}=setup();
  const picture=()=>renderer.render({draw(){send(0,5);send(1,6);send(0,7);send(1,6)}});
  picture();
  assert.deepEqual(take(),['diffuse=5','ambientLightColor=1,1,1','0 at 3 0','1 at 4 0','diffuse=6','ambientLightColor=1,1,1','0 at 3 0','1 at 4 0','diffuse=7','diffuse=6']);
  // Lamps that are out are not told again, wherever they are.
  state.point[0].position=at(9);picture();
  assert.deepEqual(take(),['diffuse=5','ambientLightColor=1,1,1','diffuse=6','ambientLightColor=1,1,1','diffuse=7','diffuse=6']);
  // Lit: told in every picture. Out again: once more.
  state.point[0].color.r=2;picture();assert.equal(take().filter(l=>l==='0 at 9 2').length,2);
  state.point[0].position=at(10);picture();assert.equal(take().filter(l=>l==='0 at 10 2').length,2);
  state.point[0].color.r=0;picture();assert.equal(take().filter(l=>l==='0 at 10 0').length,2);picture();assert.equal(take().filter(l=>l.startsWith('0 at')).length,0);
});
test('a lamp whose light falls on nothing in the picture counts as out',()=>{
  const {renderer,send,take,state,at}=setup(),picture=()=>{renderer.render({draw(){send(0,5)}});return take().filter(l=>l.startsWith('0 at'))};
  state.point[0].color.r=2;assert.deepEqual(picture(),['0 at 3 2']);
  state.point[0].position=at(-50);assert.deepEqual(picture(),['0 at -50 0']);assert.deepEqual(picture(),[]);
  state.point[0].position=at(-5);assert.deepEqual(picture(),['0 at -5 2']);
  const planes=new T.Frustum().setFromProjectionMatrix(new T.PerspectiveCamera(50,1.6,.1,100).projectionMatrix).planes,l={position:new T.Vector3(),color:{r:1,g:1,b:1},distance:8};
  // Wherever a lamp counts as out, no point within its reach is in the picture (or it is a speck).
  const eye=new T.PerspectiveCamera(50,1.6,.1,100),p=new T.Vector3();let out=0;
  for(let i=0;i<4000;i++){
    l.position.set(Math.sin(i*12.9)*60,Math.sin(i*7.3)*40,Math.sin(i*3.7)*90);if(lampReaches(l,planes))continue;out++;
    p.set(Math.sin(i*5.1),Math.sin(i*8.7),Math.sin(i*2.3)).setLength(7.9).add(l.position);if(p.z>-.1)continue;
    p.applyMatrix4(eye.projectionMatrix);assert.ok(Math.abs(p.x)>1||Math.abs(p.y)>1,'dark in sight '+i);
  }
  assert.ok(out>500);
  l.distance=0;l.position.set(0,0,500);assert.ok(lampReaches(l,planes),'a lamp without an end reaches everywhere');
});
test('a list that counts its changes is not even looked at',()=>{
  const {renderer}=setup();let n=0;const U=class{static upload(){}},list=new Float32Array(8);list.stamp=1;
  const p=new U(),r={info:{programs:[{getUniforms:()=>p}]},render(s){s.draw()}};rememberLights(r);
  const seq=[{id:'plPlace',setValue(){n++}}],go=()=>r.render({draw(){for(let i=0;i<5;i++)U.upload(null,seq,{plPlace:{value:list}},null)}},{});
  go();go();assert.equal(n,1);list.stamp=2;go();assert.equal(n,2);
});
test('a picture drawn within another does not leave its lights behind',()=>{
  const {renderer,send,take,state}=setup(),other={ambient:[2,2,2],point:state.point};
  renderer.render({draw(){send(0,1);renderer.render({draw(){send(0,1,other)}});send(0,1)}});
  assert.deepEqual(take().filter(l=>l.startsWith('amb')),['ambientLightColor=1,1,1','ambientLightColor=2,2,2','ambientLightColor=1,1,1']);
});
test('it fits the renderer that is installed',async()=>{
  const {readFileSync}=await import('node:fs');const t=readFileSync(new URL('../node_modules/three/build/three.module.js',import.meta.url),'utf8');
  assert.match(t,/WebGLUniforms\.upload\( _gl, getUniformList\( materialProperties \), m_uniforms, textures \)/);
  assert.match(t,/this\.render = function \( scene, camera \)/);assert.match(t,/static upload\( gl, seq, values, textures \)/);
  assert.match(t,/this\.getUniforms = function/);
});
