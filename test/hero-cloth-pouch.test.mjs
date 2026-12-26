// The pouch over his belt lies double. A hand at his hip pushes the outer layer in past the inner one, and its inner side stood there
// for good, a dark hole with a ragged edge. What the eye meets first there is the outside of the wool.
import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {T,dressed} from './support/hero-rig.mjs';import {gestures} from '../src/game/hero-gestures.js';
const {body,motion}=await dressed();
// How far wool that turns its inner side to the eye gives way: the shader's own numbers.
const [,FAR,A,B]=readFileSync(new URL('../src/game/hero-weave.js',import.meta.url),'utf8').match(/cBand\.w<\.5\?([.\d]+)\*smoothstep\(([-.\d]+),([-.\d]+),dot\(normalize\(transformedNormal\)/).map(Number);
const soft=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)};
/** The share of the looks at the pouch, from in front and from both sides, a little from above, that end on its inner side. */
function inside(){
  body.pose.write();body.root.updateMatrixWorld(true);const C=body.parts.chiton,p=C.userData.points(),ix=C.geometry.index,g=C.geometry.groups[0]??{start:0,count:ix.count},belt=C.userData.solver.now.belt,mid=body.pose.P('Pelvis'),low=mid.y+belt-.955,BINS=48,bins=Array.from({length:BINS},()=>[]),bin=(x,z)=>Math.floor((Math.atan2(x,z)/(2*Math.PI)+1)*BINS)%BINS;
  for(let i=g.start;i<g.start+g.count;i+=3){const t=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)].map(k=>new T.Vector3().fromArray(p,3*k));if(t.every(v=>v.y<low-.05)||t.every(v=>v.y>low+.22))continue;const b=new Set(t.map(v=>bin(v.x-mid.x,v.z-mid.z)));for(const k of b)bins[k].push(t)}
  const ray=new T.Ray(),hit=new T.Vector3(),n=new T.Vector3(),q=new T.Vector3();let bad=0,all=0;const at=[];
  for(let a=-75;a<=75;a+=3)for(let h=.01;h<.13;h+=.012){const w=a*Math.PI/180,c=Math.cos(w),s=Math.sin(w);ray.origin.set(mid.x+1.5*s,low+h+.25,mid.z+1.5*c);ray.direction.set(mid.x-ray.origin.x,-.25,mid.z-ray.origin.z).normalize();
    let first=9,inner=false;const k=bin(s,c);for(const o of [k,(k+1)%BINS,(k+BINS-1)%BINS])for(const t of bins[o]){if(!ray.intersectTriangle(...t,false,hit))continue;n.subVectors(t[1],t[0]).cross(q.subVectors(t[2],t[0])).normalize();const to=-n.dot(ray.direction),d=hit.distanceTo(ray.origin)+FAR*soft(A,B,to);if(d<first){first=d;inner=to<0}}
    if(first<9){all++;if(inner){bad++;at.push(a+'°/'+(100*h).toFixed(0))}}}
  return {share:bad/all,all,at};
}
test('the pouch over the belt never shows its inner side: ten seconds of standing, and after each change of tunic',async()=>{
  assert(FAR>0&&A>B);for(const wear of [{tunic:'t-sack',belt:'b-cord'},{tunic:'t-plain',belt:'b-cord'},{tunic:'t-cream',belt:'b-woven'},{tunic:'t-sack',belt:'b-cord'}]){
    await body.dress({mantle:null,feet:'f-laced',hand:null,...wear});motion.place(0,0,0,0,()=>0);motion.wraps=null;body.reset();let worst={share:0},when=0;
    // What pushes the pouch in: his hand on the hip, and a look round.
    for(let i=0;i<600;i++){
      const t=i/60,[name,from]=t<4?['hip',.5]:t<8?['about',4.2]:['hip',99],G=gestures[name],k=(t-from)/G.time;motion.update(1/60,{x:0,y:0,z:0,vx:0,vz:0,vy:0,grounded:true,ground:()=>0,look:[.5*Math.sin(t),0],grade:0});
      motion.gesture=k>0&&k<1?pose=>G.draw(pose,k,soft(0,.1,k)*(1-soft(.9,1,k)),motion):null;body.follow(1/60,motion);if(i%20===19){const b=inside();assert(b.all>300,'looks that meet the wool: '+b.all);if(b.share>worst.share)worst=b,when=t}}
    motion.gesture=null;assert(worst.share<.01,`${wear.tunic}: ${(100*worst.share).toFixed(1)} % of the pouch inside out after ${when.toFixed(1)} s, ${worst.at?.slice(0,6)}`);
  }
});
