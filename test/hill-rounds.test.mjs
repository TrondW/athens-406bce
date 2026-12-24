// Hills hide what stands behind them, and the batches take turns. A walk over
// open country: whatever a ray from the eye reaches over the land must be drawn,
// and still no frame may have to choose for all.
import test from 'node:test';import assert from 'node:assert/strict';
import * as T from 'three';
import {createBatchPass} from '../src/core/gl-batches.js';
import {terrainHorizon} from '../src/core/gl-horizon.js';
import {filterStaticInstances} from '../src/world/tree-batches.js';
let seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const N=64,STEP=4,X0=-128,rise=(x,z)=>9*Math.sin(x/19)*Math.cos(z/23)+5*Math.sin(x/11+z/13);
const at=(i,j)=>rise(X0+i*STEP,X0+j*STEP);
// The higher of the two ways to lay triangles over a cell.
function land(x,z){
  const u=(x-X0)/STEP,v=(z-X0)/STEP,i=Math.min(N-1,Math.max(0,Math.floor(u))),j=Math.min(N-1,Math.max(0,Math.floor(v))),a=u-i,b=v-j,p=at(i,j),q=at(i+1,j),r=at(i,j+1),s=at(i+1,j+1);
  const one=a+b<1?p+(q-p)*a+(r-p)*b:s+(r-s)*(1-a)+(q-s)*(1-b),two=a>b?p+(q-p)*a+(s-q)*b:p+(s-r)*a+(r-p)*b;return Math.max(one,two);
}
const clear=(e,x,y,z)=>{const d=Math.hypot(x-e.x,z-e.z),n=Math.ceil(d/.4);for(let k=1;k<n;k++){const t=k/n;if(e.y+(y-e.y)*t<land(e.x+(x-e.x)*t,e.z+(z-e.z)*t)+.01)return false}return true};
function rig(){
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(50,16/9,.1,600),sun=new T.DirectionalLight(),o=new T.Object3D(),list=[];scene.add(sun,eye);
  for(let k=0;k<48;k++){
    const x0=(k%8)*28-112,z0=Math.floor(k/8)*36-108,places=Array.from({length:30},()=>{const x=x0+rnd()*28,z=z0+rnd()*36;return [x,Math.min(land(x,z),rise(x,z))+.9,z]});
    const m=new T.InstancedMesh(new T.BoxGeometry(1,2,1),new T.MeshStandardMaterial(),30);places.forEach(([x,y,z],i)=>{o.position.set(x,y,z);o.updateMatrix();m.setMatrixAt(i,o.matrix)});
    m.computeBoundingSphere();scene.add(m);filterStaticInstances(m,.1,false,Infinity,false);list.push({m,places});
  }
  const pass=createBatchPass(sun,eye);for(const {m} of list)pass.batches.push(m);
  const points=[];for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)points.push(X0+i*STEP,at(i,j),X0+j*STEP);
  const root=new T.Object3D(),horizon=terrainHorizon(new T.Float32BufferAttribute(points,3),root);let views=0,covered=false;
  // As gl-rooms.js wraps it.
  pass.terrain={begin(camera,hold){if(hold)return covered;views++;return covered=horizon.begin(camera)},get views(){return views},get place(){return covered?horizon.place:0},byHill:true,steady:true,hidesWholes:true,
    occluded:(b,w)=>horizon.occluded(b,w)};
  const renderer={isWebGLRenderer:true,shadowMap:{enabled:false}},view=new T.Frustum(),clip=new T.Matrix4(),p=new T.Vector3(),work=[],stats={shown:0,hidden:0,work};
  function frame([x,z,yaw],y=1.7){
    eye.position.set(x,land(x,z)+y,z);eye.rotation.y=yaw;eye.updateMatrixWorld();scene.updateMatrixWorld();pass.projection.copy(eye.projectionMatrix);
    const {chosen,kept}=pass.calm.stats;pass.beforeRender(renderer,scene,eye);const c=pass.calm.stats.chosen-chosen,k=pass.calm.stats.kept-kept;work.push(c/Math.max(1,c+k));
    view.setFromProjectionMatrix(clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
    for(const {m,places} of list){
      const have=new Set();if(m.visible)for(let i=0;i<m.count;i++)have.add(m.instanceMatrix.array[16*i+12].toFixed(2)+','+m.instanceMatrix.array[16*i+14].toFixed(2));
      for(const [X,Y,Z] of places){
        const drawn=have.has(Math.fround(X).toFixed(2)+','+Math.fround(Z).toFixed(2));if(drawn){stats.shown++;continue}
        if(!view.containsPoint(p.set(X,Y,Z)))continue;stats.hidden++;
        for(const [dx,dz] of [[0,0],[.45,.45],[-.45,.45],[.45,-.45],[-.45,-.45]])assert.ok(!(view.containsPoint(p.set(X+dx,Y+.95,Z+dz))&&clear(eye.position,X+dx,Y+.95,Z+dz)),`frame ${work.length}: ${X.toFixed(1)},${Z.toFixed(1)} is missing`);
      }
    }
    pass.restore();
  }
  return {frame,stats};
}
const mean=l=>l.reduce((s,x)=>s+x,0)/l.length,high=l=>[...l].sort((a,b)=>a-b)[Math.floor(l.length*.95)];
test('walking over the hills nobody misses what the land lets through, and the batches take turns',()=>{
  const {frame,stats}=rig();for(let f=0;f<420;f++)frame([-100+f*.06,20+6*Math.sin(f/60),-1.5+.5*Math.sin(f/70)]);
  assert.ok(stats.hidden>4000&&stats.shown>20000,JSON.stringify([stats.hidden,stats.shown]));const w=stats.work.slice(20);
  if(process.env.TELL)console.log('hidden',stats.hidden,'shown',stats.shown,'mean',mean(w),'high',high(w));
  assert.ok(mean(w)<.3&&high(w)<.55,`a frame chooses ${mean(w)}, the worst ${high(w)}`);
});
test('running, turning on the spot and jumps leave nothing out',()=>{
  const {frame}=rig();for(let f=0;f<260;f++)frame([f%90===89?60:-100+f*.2,-30+12*Math.sin(f/25),f*.04],1.7+.06*Math.sin(f/3));
  for(let f=0;f<120;f++)frame([10+.1*Math.sin(f/9),-14,f*.05]);
});
