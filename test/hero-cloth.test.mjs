// The thigh must stay under the cloth: from the bone outwards, no point of the
// leg between belt and hem may lie beyond the chiton.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {T,dressed} from './support/hero-rig.mjs';
const {body,motion}=await dressed(),{body:B,chiton:C}=body.parts,rest=B.geometry.userData.rest,cp=C.geometry.attributes.position,ci=C.geometry.index,use=[],tris=[];
for(let i=0;i<rest.length/3;i++)if(rest[3*i+1]>.66&&rest[3*i+1]<.93&&Math.abs(rest[3*i])<.24)use.push(i);
// His body has dense rings of points above the knee and wide ones at the hip. Each square centimetre counts once, so that the share is one of skin and not of points.
const cells=new Set(),every=use.splice(0);for(const i of every){const k=[0,1,2].map(k=>Math.floor(rest[3*i+k]/.014)).join();if(!cells.has(k)){cells.add(k);use.push(i)}}
for(let i=0;i<ci.count;i+=3){const t=[ci.getX(i),ci.getX(i+1),ci.getX(i+2)];if(cp.getY(t[0])<1)tris.push(t)}
const ray=new T.Ray(),hit=new T.Vector3(),v=new T.Vector3();
function bare(){
  body.pose.write();body.root.updateMatrixWorld(true);B.skeleton.update();
  // The cloth has no bones of its own any more: its points hang on the net of hero-loom.js, reckoned as the shader does.
  const M=body.root.matrixWorld.clone().invert().multiply(B.matrixWorld),memo=[],at=i=>memo[i]??=C.getVertexPosition(i,new T.Vector3()),boxes=tris.map(t=>{const p=t.map(at);return [p,new T.Box3().setFromPoints(p)]});let bad=0;
  for(const i of use){
    B.getVertexPosition(i,v).applyMatrix4(M);const s=rest[3*i]>0?'L':'R',h=body.pose.P(s+'_Thigh'),d=body.pose.P(s+'_Calf').clone().sub(h),o=h.clone().addScaledVector(d,T.MathUtils.clamp(v.clone().sub(h).dot(d)/d.lengthSq(),0,1)),e=v.clone().sub(o),len=e.length();
    ray.set(o,e.divideScalar(len));const box=new T.Box3().setFromPoints([o,v]);
    if(boxes.some(([p,b])=>b.intersectsBox(box)&&ray.intersectTriangle(...p,false,hit)&&hit.distanceTo(o)<len-.001))bad++;
  }
  return bad/use.length;
}
const cases={walk:{v:1.5},run:{v:4.6},sprint:{v:6.5},crouch:{v:1.2,crouch:true},stairs:{v:2.2,ground:z=>.17*Math.floor(z/.34)},turn:{turn:true},climb:{climb:true}};
for(const [name,s] of Object.entries(cases))test('no bare thigh: '+name,()=>{
  const g=s.ground??(()=>0);motion.place(0,g(0),0,0,(x,z)=>g(z));body.reset();let z=0;
  for(let i=0;i<120;i++){
    z+=(s.v??0)/60;const vault=s.climb&&i<60?{over:false,u:i/60,edge:{x:0,y:.9,z:.4},yaw:0,top:.9}:null;
    motion.update(1/60,{x:0,y:s.climb?.9*Math.min(1,i/45):g(z),z,vx:0,vz:s.v??0,vy:0,grounded:true,crouch:!!s.crouch,vault,face:s.turn?Math.min(Math.PI,i/30*Math.PI):undefined,ground:(x,z)=>g(z),look:[0,0],grade:0});body.follow(1/60,motion);
    if(i%7===6&&(i>60||s.climb||s.turn)){const b=bare();assert.ok(b<.045,`${(100*b).toFixed(1)}% bare in frame ${i}`)}
  }
});
