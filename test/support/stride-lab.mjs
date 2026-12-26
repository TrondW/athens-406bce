// The way Lykos moves, as numbers. Input scripts go through the real walker with
// even or uneven frames; the drawn skeleton is measured in the city's own
// coordinates: soles, hips, head, and how fast each joint changes its speed.
import {Vector3,Quaternion} from 'three';
import {feelRig} from './feel.mjs';

export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const D=180/Math.PI,KEYS=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','AltLeft'],JOINTS=['Pelvis','Spine2','Head','L_Foot','R_Foot','L_Hand','R_Hand','L_Calf','R_Calf'],len=(a,b=[0,0,0])=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export const PACE={stroll:['AltLeft'],jog:[],run:['ShiftLeft']};
const WAY={45:['KeyW','KeyA'],90:['KeyA'],135:['KeyS','KeyA'],180:['KeyS']};
/** Straight on, then at 2.9 s another way. */
export const turn=(deg,pace)=>({time:5,mark:2.9,from:2.8,events:[[1,{keys:['KeyW',...PACE[pace]]}],[2.9,{keys:[...WAY[deg],...PACE[pace]]}]]});
export const straight=pace=>({time:5,mark:1,from:3,events:[[1,{keys:['KeyW',...PACE[pace]]}]]});
export const letGo=pace=>({time:5,mark:3.12,from:2.8,events:[[1,{keys:['KeyW',...PACE[pace]]}],[2.9,{keys:['KeyA',...PACE[pace]]}],[3.12,{keys:[]}]]});
export const spot=a=>({time:3,mark:1,from:.9,events:[[1,{face:a}]]});
/** The stick drawn round a figure of eight, or thrown from side to side. */
export const eight=(run,push=1)=>({time:11,from:2,events:[[1,{stick:[0,-push],run}],...Array.from({length:180},(_,i)=>{const a=2.97*Math.sin(i*.05*.72);return [2+i*.05,{stick:[Math.sin(a)*push,-Math.cos(a)*push],run}]})]});
export const zigzag=run=>({time:7,from:2,events:[[1,{stick:[0,-1],run}],...Array.from({length:9},(_,i)=>[2+i*.55,{stick:[(i%2?1:-1)*Math.sin(.7),-Math.cos(.7)],run}])]});

/** Frame times as a machine gives them: a little uneven, now and then a long one. Always the same. */
function clock(fps,time,uneven){
  let s=12345,t=0;const out=[],r=()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff;
  while(t<time-1e-6){let d=1/fps;if(uneven){d*=1+.22*(r()-.5);if(r()<.05)d*=1.7}out.push(d);t+=d}
  return out;
}
export async function strideLab(){
  const rig=await feelRig(),{walker:w,hero,engine}=rig,m=hero.motion,{pose}=hero.body,q=new Quaternion(),d=new Vector3(),bones=pose.list.slice(1);
  const faces=n=>{d.set(0,0,1).applyQuaternion(q.copy(pose.list[pose.at[n]].Q0).invert()).applyQuaternion(pose.Q(n));return m.yaw+Math.atan2(d.x,d.z)};
  /** until: the script is not followed beyond this moment. */
  return function run(script,{fps=60,uneven=true,until=99}={}){
    rig.land(()=>0);for(const c of KEYS)rig.up(c);w.touchMove=null;hero.horse.state='none';hero.breath=1;hero.winded=false;hero.gesture=m.gesture=null;hero.face=null;hero.waits=99;m.time=0;m.phase=.61;
    w.enterAt(-1500,-1900,0,-.1);w.setThirdPerson(true);hero.camera.reset();w._shiftAt=w._altAt=-1e9;w.velocity.set(0,0,0);
    const todo=script.events.filter(e=>e[0]<until),held=new Set(),rows=[];let t=0;
    for(const dt of clock(fps,script.time,uneven)){
      while(todo.length&&todo[0][0]<=t+1e-9){
        const e=todo.shift()[1];
        if(e.keys){for(const k of [...held])if(!e.keys.includes(k)){rig.up(k);held.delete(k)}for(const k of e.keys)if(!held.has(k)){rig.down(k);held.add(k)}}
        if(e.stick)w.touchMove={x:e.stick[0],y:e.stick[1],run:!!e.run};if(e.face!==undefined)hero.face=m.yaw+e.face;
      }
      hero.looked=0;w.update(dt);t+=dt;
      const c=Math.cos(m.yaw),s=Math.sin(m.yaw),k=m.scale,S=rig.soles(),cam=engine.camera.position,[lx,lz]=engine.floatingOrigin.worldToLocalXZ(0,0);
      rows.push({t,dt,x:m.x,z:m.z,yaw:m.yaw,v:Math.hypot(w.velocity.x,w.velocity.z),pel:faces('Pelvis'),chest:faces('Spine2'),head:faces('Head'),
        P:JOINTS.map(n=>{const p=pose.P(n);return [m.x+k*(p.x*c+p.z*s),m.y+k*p.y,m.z+k*(p.z*c-p.x*s)]}),Q:bones.map(b=>b.q.clone()),
        feet:m.feet.map((f,i)=>({down:f.mode==='lock'&&!(m.air>.02),yaw:f.yaw,pitch:f.pitch??0,ball:S[i].ball.toArray(),heel:S[i].heel.toArray(),tip:S[i].tip.toArray()})),
        behind:Math.hypot(m.x-cam.x+lx,m.z-cam.z+lz)});
    }
    for(const c of KEYS)rig.up(c);w.touchMove=null;hero.face=null;return rows;
  };
}
const spinOf=(a,b,dt)=>{const x=b.clone().multiply(a.clone().invert());if(x.w<0)x.set(-x.x,-x.y,-x.z,-x.w);const n=Math.hypot(x.x,x.y,x.z);return n<1e-9?[0,0,0]:[x.x,x.y,x.z].map(e=>e*2*Math.atan2(n,x.w)/n/dt)};
/**
 * slip, under: cm. twist: a standing foot against the hips, degrees. hips, head:
 * m/s2, whole vectors. trunk: rad/s by which a joint above the legs changes its
 * turning from one frame to the next. spin: rad/s of the hips. apart: cm
 * between the lines of the two soles. camera: m/s2 by which its distance from him changes its pace.
 */
export function worst(rows,{from=0,to=99,names}={}){
  const o={slip:0,under:0,twist:0,hips:0,head:0,trunk:0,spin:0,apart:99,camera:0},held=[null,null],F=[];let was=null;
  for(let i=2;i<rows.length;i++){
    const r=rows[i],q=rows[i-1],p=rows[i-2],on=r.t>=from&&r.t<to,h=(r.dt+q.dt)/2;
    r.feet.forEach((f,n)=>{
      // Before round 10 he left the ground from the ball of the foot. Now he goes on over the tips of his toes: they stand, and the
      // ball comes up and forward round them, in the air. What must stand is what bears on the ground, so once the ball is
      // two millimetres up it is the drawn tips of the toes that are held to the same centimetre, on the floor at 0.
      const k=f.pitch<=.002?f.ball[1]>.002?'tip':'ball':'heel',s=f[k];if(!f.down)held[n]=null;else if(held[n]?.k!==k)held[n]={k,s};
      else if(on){o.slip=Math.max(o.slip,100*Math.hypot(s[0]-held[n].s[0],s[2]-held[n].s[2]));o.twist=Math.max(o.twist,Math.abs(wrap(f.yaw-r.pel))*D)}
      if(on)o.under=Math.max(o.under,-100*Math.min(f.ball[1],f.heel[1]));
    });
    const w=r.Q.map((x,j)=>spinOf(q.Q[j],x,r.dt)),acc=j=>Math.hypot(...[0,1,2].map(c=>((r.P[j][c]-q.P[j][c])/r.dt-(q.P[j][c]-p.P[j][c])/q.dt)/h));
    if(on&&was){
      o.hips=Math.max(o.hips,acc(0));o.head=Math.max(o.head,acc(2));o.spin=Math.max(o.spin,Math.abs(wrap(r.pel-q.pel))/r.dt);o.camera=Math.max(o.camera,Math.abs((r.behind-q.behind)/r.dt-(q.behind-p.behind)/q.dt)/h);
      w.forEach((x,j)=>{if(/Pelvis|Spine|Neck|Head/.test(names[j]))o.trunk=Math.max(o.trunk,len(x,was[j]))});
      const [a,b]=r.feet;if(Math.abs(a.ball[1]-b.ball[1])<.1)for(let i=0;i<=6;i++)for(let j=0;j<=6;j++)o.apart=Math.min(o.apart,100*Math.hypot(...[0,2].map(c=>a.ball[c]+(a.heel[c]-a.ball[c])*i/6-b.ball[c]-(b.heel[c]-b.ball[c])*j/6)));
    }
    was=w;
  }
  return o;
}
/** Seconds from the change of input until a part of him is 1.5 cm from where it would have been. */
export function answers(run,script,o){
  const a=run(script,o),b=run(script,{...o,until:script.mark}),i=a.findIndex((r,i)=>r.t>=script.mark&&Math.max(...r.P.map((p,j)=>len(p,b[i].P[j])))>.015);
  return i<0?9:a[i].t-script.mark;
}
/** When head, chest and hips have made so much of the turn. */
export function lead(rows,mark,share){
  const a=rows.find(r=>r.t>=mark),z=rows.at(-1);
  return ['head','chest','pel'].map(k=>{let s=0,last=a[k];const all=wrap(z.yaw-a.yaw),all_=Math.abs(all)>3?Math.PI:Math.abs(all);for(const r of rows){if(r.t<mark)continue;s+=wrap(r[k]-last);last=r[k];if(Math.abs(s)>=share*all_)return r.t-mark}return 9});
}
/** The least room between two stretches in space, metres. */
export function between(p1,q1,p2,q2){
  const s=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],on=x=>Math.min(1,Math.max(0,x));
  const d1=s(q1,p1),d2=s(q2,p2),r=s(p1,p2),a=dot(d1,d1),e=dot(d2,d2),f=dot(d2,r),c=dot(d1,r),b=dot(d1,d2),n=a*e-b*b;
  let S=n>1e-9?on((b*f-c*e)/n):0,T=(b*S+f)/e;if(T<0){T=0;S=on(-c/a)}else if(T>1){T=1;S=on((b-c)/a)}
  return Math.hypot(...[0,1,2].map(i=>p1[i]+d1[i]*S-p2[i]-d2[i]*T));
}
/** Between the middles of the two shins, knee to ankle. */
export const shins=r=>between(r.P[7],r.P[3],r.P[8],r.P[4]);
