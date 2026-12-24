// The light's map follows the walker. The batches gather its casters before it
// moves, a quarter at a time. Neither the eye nor the light may miss anything.
import test from 'node:test';import assert from 'node:assert/strict';
import * as T from 'three';
import {createBatchPass} from '../src/core/gl-batches.js';
import {filterStaticInstances} from '../src/world/tree-batches.js';
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function town(scene){
  const list=[],o=new T.Object3D(),add=(at,cast,prefix)=>{
    const m=new T.InstancedMesh(new T.BoxGeometry(1,2,1),new T.MeshStandardMaterial(),at.length);m.castShadow=cast;
    at.forEach(([x,z],i)=>{o.position.set(x,1,z);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.computeBoundingSphere();scene.add(m);
    filterStaticInstances(m,.1,cast,Infinity,prefix);list.push({m,at});
  };
  for(let k=0;k<48;k++){const x=(k%8)*30-120,z=Math.floor(k/8)*30-90;add(Array.from({length:50},()=>[x+rnd()*30,z+rnd()*30]),k%3!==0,k%3===1?'eye':true)}
  return list;
}
function rig(){
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(50,16/9,.1,600),sun=new T.DirectionalLight();
  sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-35,right:35,top:35,bottom:-35,near:1,far:400});sun.shadow.camera.updateProjectionMatrix();scene.add(sun,sun.target,eye);
  const list=town(scene),pass=createBatchPass(sun,eye);for(const {m} of list)pass.batches.push(m);
  const renderer={isWebGLRenderer:true,shadowMap:{enabled:true,autoUpdate:false,needsUpdate:false}},from=new T.Vector3(-60,90,40),anchor=new T.Vector3(1e9,0,0),p=new T.Vector3(),q=new T.Vector3(),frustum=new T.Frustum(),clip=new T.Matrix4(),b=new T.Sphere(undefined,1.0);
  const stats={maps:0,mapWork:[],work:[],eye:0,sun:0,drawn:0};
  const has=(m,x,z)=>{for(let i=0;i<m.count;i++)if(Math.abs(m.instanceMatrix.array[16*i+12]-x)<1e-3&&Math.abs(m.instanceMatrix.array[16*i+14]-z)<1e-3)return true;return false};
  // What _updateShadow of gl-engine.js does.
  function light(cadence){
    p.copy(eye.position);const d=p.distanceToSquared(anchor);let go=cadence;
    if(d>16&&d<400&&pass.firm&&pass.steady){
      if(!pass.aimed)pass.aim(q.copy(p).add(from),p);
      if(!pass.aimed?.ready)return false;
      sun.position.copy(pass.aimed.position);sun.target.position.copy(pass.aimed.target);anchor.copy(pass.aimed.target);go=true;
    }else if(d>16){sun.position.copy(p).add(from);sun.target.position.copy(p);anchor.copy(p);go=true}
    return go;
  }
  function frame([x,z,yaw],{cadence=false,mirror=false,force=false}={}){
    eye.position.set(x,1.7,z);eye.rotation.y=yaw;eye.updateMatrixWorld();scene.updateMatrixWorld();
    if(mirror){const c=eye.clone();c.position.y=-1.7;c.updateMatrixWorld();pass.beforeRender(renderer,scene,c);pass.restore()}
    renderer.shadowMap.needsUpdate=light(cadence)||force;scene.updateMatrixWorld();
    pass.projection.copy(eye.projectionMatrix);const c0=pass.calm.stats.chosen,k0=pass.calm.stats.kept;
    pass.beforeRender(renderer,scene,eye);
    const c=pass.calm.stats.chosen-c0,k=pass.calm.stats.kept-k0;stats.work.push(c/Math.max(1,c+k));
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
    for(const {m,at} of list)for(const [X,Z] of at){b.center.set(X,1,Z);if(!frustum.intersectsSphere(b))continue;stats.eye++;assert.ok(m.visible&&has(m,X,Z),`the eye misses ${X.toFixed(1)},${Z.toFixed(1)}`)}
    if(renderer.shadowMap.needsUpdate){
      stats.maps++;stats.mapWork.push(c/Math.max(1,c+k));sun.shadow.updateMatrices(sun);const f=sun.shadow.getFrustum();
      for(const {m,at} of list)if(m.castShadow)for(const [X,Z] of at){b.center.set(X,1,Z);if(!f.intersectsSphere(b))continue;stats.sun++;assert.ok(m.visible&&has(m,X,Z),`the light misses ${X.toFixed(1)},${Z.toFixed(1)}`)}
      renderer.shadowMap.needsUpdate=false;
    }
    stats.drawn+=list.filter(o=>o.m.visible&&o.m.count).length;
    for(const {m} of list)m.onBeforeRender(renderer,scene,eye),m.onAfterRender(renderer,scene,eye);
    pass.restore();
  }
  return {frame,stats,pass,list};
}
const mean=l=>l.reduce((s,x)=>s+x,0)/l.length,high=l=>[...l].sort((a,b)=>a-b)[Math.floor(l.length*.95)];
test('a walk with a map that follows: nobody misses anything, and no frame chooses for all',()=>{
  const {frame,stats}=rig();
  for(let f=0;f<400;f++)frame([-90+f*.1,0,-1.4+.3*Math.sin(f/50)],{cadence:f%9===0,mirror:f%5===0});
  assert.ok(stats.maps>45&&stats.eye>5e4&&stats.sun>1e4,JSON.stringify([stats.maps,stats.eye,stats.sun]));
  if(process.env.TELL)console.log("maps",mean(stats.mapWork.slice(3)),"all",mean(stats.work.slice(20)),"worst",high(stats.work.slice(20)));
  const map=stats.mapWork.slice(3),all=stats.work.slice(20);
  assert.ok(mean(map)<.45,'frames with a new map choose '+mean(map));assert.ok(high(all)<.75,'the worst choose '+high(all));assert.ok(mean(all)<.4,'on average '+mean(all));
});
test('running, turning, jumps and sudden new maps leave nothing out',()=>{
  const {frame,pass}=rig();
  for(let f=0;f<300;f++)frame([f%90===89?80:-90+f*.3,10*Math.sin(f/30),f*.05],{cadence:f%5===0,mirror:f%3===0,force:f%37===0});
  // The held view is given up in between, as at a door.
  for(let f=0;f<80;f++){pass.steady=f%20<14;frame([-50+f*.25,5,f*.02],{cadence:f%6===0})}
  pass.steady=true;for(let f=0;f<60;f++)frame([-20+f*.2,5,1],{cadence:f%6===0});
});
