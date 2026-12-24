// The people of the town in Node, without pictures: skeleton, movement tables,
// planted feet and the solved pose, exactly as the page has them.
import {readFileSync} from 'node:fs';
import {glb,R,T} from './hero-rig.mjs';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {Rig,bake} from '../../src/living/folk-clips.js';
import {soles,stepFeet} from '../../src/living/folk-feet.js';
import {bodyOf} from '../../src/living/folk-pose.js';
import {mannerOf,tread,climb} from '../../src/living/folk-gait.js';
export {T};
const known={};
/** One body with everything folk.js keeps for it. */
export const sexOf=sex=>known[sex]??=(async()=>{
  const g=await glb((sex==='men'?'man_a':'woman_a')+'.glb'),scene=clone(g.scene),clips={};let skin;scene.traverse(o=>{if(o.isSkinnedMesh)skin??=o});
  const rig=new Rig(scene,skin);rig.woman=sex==='women';
  for(const f of ['walk','stand'])for(const c of (await glb(`${sex}-${f}.glb`)).animations){const q=c.clone();q.tracks=q.tracks.filter(t=>t.name.endsWith('.quaternion')||/Pelvis\.position$/.test(t.name));clips[c.name]=q}
  const S={rig,...await bake(rig,clips,async()=>{}),speed:JSON.parse(readFileSync(R+'external_assets/people-web/people.json'))[`${sex}/walk`].speed};
  S.feet=soles(rig,S,S.speed);S.body=bodyOf(rig,S);return S;
})();
export const person=(look={},more={})=>{
  const p={id:7,look:{sex:'men',age:'adult',dress:'tunic',tall:1,broad:1,stoop:0,shod:true,...look},x:0,y:0,z:0,yaw:0,act:'walk',was:'walk',time:0,wasTime:0,mix:0,walk:1,phase:0,pitch:0,lean:0,twist:0,gaze:0,planted:true,...more};
  p.manner=mannerOf(p.look,{seed:p.id,...more.habit});return p;
};
/** Joints of a solved pose, in the body's own space (metres of the 1.8 m body). */
export function reader(S){
  const out=new Float32Array(S.body.columns*12),ix=S.rig.index,rest=k=>{const e=S.rig.rest[ix[k]].elements;return [e[12],e[13],e[14]]};
  const to=(o,p)=>[0,1,2].map(i=>out[o+4*i]*p[0]+out[o+4*i+1]*p[1]+out[o+4*i+2]*p[2]+out[o+4*i+3]);
  const from=(o,q)=>{const d=[0,1,2].map(i=>q[i]-out[o+4*i+3]);return [0,1,2].map(j=>out[o+j]*d[0]+out[o+4+j]*d[1]+out[o+8+j]*d[2])};
  const A=rest('L_Foot'),B=rest('L_Toe0');
  return {out,rest,sole:Math.atan2(B[1]-A[1],B[2]-A[2])*180/Math.PI,solve:p=>S.body.solve(p,out,0),joint:(k,p=rest(k))=>to(12*ix[k],p),
    dir:(k,v)=>[0,1,2].map(i=>out[12*ix[k]+4*i]*v[0]+out[12*ix[k]+4*i+1]*v[1]+out[12*ix[k]+4*i+2]*v[2]),
    /** A point as thing b, a bone or a number from 0 to 2 for a tool, sees it. */
    on:(b,q)=>from(12*(typeof b==='number'?S.rig.list.length+b:ix[b]),q),tool:(i,q=[0,0,0])=>to(12*(S.rig.list.length+i),q)};
}
const len=a=>Math.hypot(...a),less=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],deg=180/Math.PI;
const between=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b)/len(a)/len(b))))*deg;
/** Angles of the joints in degrees seen from the side (ankle: 0 is a foot flat under an upright shin, toes up is more), and the lengths of the bones. */
export function angles(r){
  const a={};
  for(const s of ['L','R']){
    const [H,K,A,B,U,E,W]=['_Thigh','_Calf','_Foot','_Toe0','_UpperArm','_Forearm','_Hand'].map(k=>r.joint(s+k));
    a[s+'hip']=Math.atan2(K[2]-H[2],H[1]-K[1])*deg;a[s+'knee']=between(less(K,H),less(A,K));a[s+'ankle']=Math.atan2(K[2]-A[2],K[1]-A[1])*deg+Math.atan2(B[1]-A[1],B[2]-A[2])*deg-r.sole;a[s+'elbow']=between(less(E,U),less(W,E));
    // The shin never swings before the thigh: a knee does not bend forward.
    a[s+'bend']=(Math.atan2(K[2]-H[2],H[1]-K[1])-Math.atan2(A[2]-K[2],K[1]-A[1]))*deg;
    a[s+'thigh']=len(less(K,H));a[s+'shin']=len(less(A,K));a[s+'arm']=len(less(E,U));a[s+'fore']=len(less(W,E));
  }
  const yaw=k=>{const f=r.dir(k,[0,0,1]);return Math.atan2(f[0],f[2])*deg};a.chest=yaw('Spine2');a.head=yaw('Head');return a;
}
/** Walk for some seconds. each(p,reader,i,t) sees every solved picture. */
export function stroll(S,p,{speed=1.05,seconds=8,turn=()=>0,ground=()=>0,dt=1/60},each){
  const r=reader(S);let v=speed,t=0;p.y=ground(p.x,p.z);
  for(let i=0;t<seconds;i++,t+=dt){
    const {grade=0,fore=0}=p.move??{},want=speed*climb(Math.abs(fore)>Math.abs(grade)?fore:grade);v+=Math.max(-1.6*dt,Math.min(1.2*dt,want-v));
    p.yaw+=turn(t)*dt;p.x+=Math.sin(p.yaw)*v*dt;p.z+=Math.cos(p.yaw)*v*dt;p.y+=Math.max(-1.4*dt,Math.min(1.4*dt,(ground(p.x,p.z)-p.y)*Math.min(1,dt*9)));
    tread(p,v*dt,dt,S);p.phase=p.time/S.clips.walk.seconds;stepFeet(p,dt,S,ground);r.solve(p);each(p,r,i,t);
  }
  return p;
}
/** The point of the sole that bears, in the world: heel or ball, whichever is lower. */
export function bearing(S,p,r,i){
  const s=i?'R':'L',w=p.look.tall*p.look.broad,sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),a=r.rest(s+'_Foot'),t=S.feet.toe[i];
  const h=r.joint(s+'_Foot',[a[0]-Math.sin(t)*.055,0,a[2]-Math.cos(t)*.055]),b=r.joint(s+'_Toe0',[r.rest(s+'_Toe0')[0],0,r.rest(s+'_Toe0')[2]]),q=h[1]<b[1]-.002?h:b;
  return {on:q===h?'heel':'ball',at:[p.x+(q[0]*cs+q[2]*sn)*w,p.y+q[1]*p.look.tall,p.z+(q[2]*cs-q[0]*sn)*w]};
}
