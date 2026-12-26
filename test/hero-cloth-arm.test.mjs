// The wool beside his armpits stays on its own side of the arm: after ten greetings, ten hands laid on the other shoulder and ten
// mantles thrown and laid off, it lies where it hung before, and no skin has come out at either shoulder.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {T,dressed} from './support/hero-rig.mjs';import {gestures} from '../src/game/hero-gestures.js';
const {body,motion}=await dressed();
/** So many pictures on the spot. */
const go=(n,each)=>{for(let i=0;i<n;i++){motion.update(1/60,{x:0,y:0,z:0,vx:0,vz:0,vy:0,grounded:true,ground:()=>0,look:[0,0],grade:0});each?.(i);body.follow(1/60,motion)}};
const soft=(t,a,b)=>{const k=Math.max(0,Math.min(1,(t-a)/(b-a)));return k*k*(3-2*k)};
const act=name=>{const g=gestures[name];go(Math.round(g.time*60),i=>{const t=i/60;motion.gesture=pose=>g.draw(pose,t/g.time,soft(t,0,.28)*(1-soft(t,g.time-.35,g.time)),motion)});motion.gesture=null};
/** The skin before and behind both shoulders, a point every two centimetres, and which of it has no wool over it. */
function shoulders(){
  const B=body.parts.body,G=B.geometry,rest=G.userData.rest,J=G.attributes.skinIndex.array,W=G.attributes.skinWeight.array,full=W instanceof Uint16Array?65535:255,names=B.skeleton.bones.map(b=>b.name),use=[],seen=new Set();
  for(let i=0;i<rest.length/3;i++){const [x,y,z]=rest.subarray(3*i,3*i+3);if(y<1.12||y>1.40||Math.abs(x)<.08||Math.abs(x)>.20||Math.abs(z+.01)<.05)continue;let trunk=0;for(let c=0;c<4;c++)if(/Spine|Clavicle|Neck/.test(names[J[4*i+c]]))trunk+=W[4*i+c]/full;const k=[x,y,z].map(v=>Math.floor(v/.02)).join();if(trunk>.6&&!seen.has(k)){seen.add(k);use.push(i)}}
  const v=new T.Vector3(),n=new T.Vector3(),o=new T.Vector3(),e=new T.Vector3(),m=new T.Matrix4(),ray=new T.Ray(),hit=new T.Vector3(),q=[0,1,2].map(()=>new T.Vector3()),box=new T.Box3(),line=new T.Box3();
  return ()=>{
    body.pose.write();body.root.updateMatrixWorld(true);B.skeleton.update();const inv=body.root.matrixWorld.clone().invert(),C=body.parts.chiton,p=C.userData.points(),ix=C.geometry.index,g=C.geometry.groups[0]??{start:0,count:ix.count},tri=[],bare=new Set();
    for(let i=g.start;i<g.start+g.count;i+=3){const t=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)];if(p[3*t[0]+1]>1.02)tri.push(t)}
    for(const i of use){
      B.getVertexPosition(i,v).applyMatrix4(B.matrixWorld).applyMatrix4(inv);n.fromBufferAttribute(G.attributes.normal,i);o.set(0,0,0);
      for(let k=0;k<4;k++){const w=W[4*i+k]/full,j=J[4*i+k];if(w)o.addScaledVector(e.copy(n).transformDirection(m.multiplyMatrices(B.skeleton.bones[j].matrixWorld,B.skeleton.boneInverses[j])),w)}
      o.normalize();v.addScaledVector(o,-.008);ray.set(v,o);line.makeEmpty().expandByPoint(v).expandByPoint(e.copy(v).addScaledVector(o,.30));
      if(!tri.some(t=>{t.forEach((j,k)=>q[k].fromArray(p,3*j));return box.setFromPoints(q).intersectsBox(line)&&ray.intersectTriangle(...q,false,hit)&&hit.distanceTo(v)<.30}))bare.add(i);
    }
    return bare};
}
/** How far the wool beside the armpits is from where it hangs, its worst twentieth: metres. */
const astray=()=>{const s=body.parts.chiton.userData.solver,{rest:R,part}=s.now,pits=[...part.keys()].filter(i=>part[i]===0&&Math.abs(R[3*i])>.10&&R[3*i+1]>1.14&&R[3*i+1]<1.40),d=pits.map(i=>Math.hypot(s.P[4*i]-s.T[4*i],s.P[4*i+1]-s.T[4*i+1],s.P[4*i+2]-s.T[4*i+2])).sort((a,b)=>a-b);assert(d.length>40,'points beside the armpits: '+d.length);return d[Math.floor(d.length*.95)]};

for(const [name,wear] of [['the cream tunic',{tunic:'t-cream',belt:'b-woven',mantle:'m-madder'}],['the sack',{tunic:'t-sack',belt:'b-cord',mantle:null}]])
  test(`ten greetings, crossed arms and throws of the mantle leave ${name} where it was`,async()=>{
    await body.dress(wear);motion.place(0,0,0,0,()=>0);body.reset();motion.wraps='off';go(200);const look=shoulders(),before=look(),was=astray(),of=body.parts.body.geometry.userData.rest;
    for(let i=0;i<10;i++){act('greet');act('mantle');if(wear.mantle){motion.wraps=null;go(110);motion.wraps='off';go(110)}}
    go(30);const now=astray(),out=[...look()].filter(i=>!before.has(i));
    assert(now<.055,`half a second later the wool is ${(100*now).toFixed(1)} cm from its place (${(100*was).toFixed(1)} before)`);
    assert(out.length<=2,`${out.length} places at the shoulders bare that were covered: `+out.slice(0,4).map(i=>[...of.subarray(3*i,3*i+3)].map(v=>v.toFixed(2)).join(' ')).join('; '));
  });
