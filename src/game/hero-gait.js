// Walking and running as tables over one stride. A table holds every joint, the
// pelvis and the path of one foot. Walking comes from the Rocketbox recording
// (MIT). No recording of a run is at hand, so running is drawn from joint
// curves: hip, knee and foot through the stride after the measurements in
// Novacheck, "The biomechanics of running", Gait and Posture 7 (1998), rounded
// and fitted to this body by eye. fromClip() turns a later recording into the
// same table, and nothing else has to change.
import {Quaternion,Vector3} from 'three';
import {axes} from './hero-pose.js';

export const SPEEDS={stroll:1.5,brisk:2.4,run:4.6,sprint:6.5,crouch:1.25};
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const smooth=(x,a=0,b=1)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const mix=(a,b,t)=>a+(b-a)*t;
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/** A spring that never swings over, worked out exactly: the same at any frame rate. */
export class Spring{
  constructor(x=0){this.x=x;this.v=0}
  to(goal,W,dt){const x=this.x-goal,c=this.v+W*x,e=Math.exp(-W*dt);this.x=goal+(x+c*dt)*e;this.v=(this.v-W*c*dt)*e;return this.x}
  set(x=0){this.x=x;this.v=0}
}
const line=pts=>x=>{
  if(x<=pts[0][0])return pts[0][1];
  for(let i=1;i<pts.length;i++)if(x<=pts[i][0]){const [a,p]=pts[i-1],[b,q]=pts[i];return mix(p,q,(x-a)/(b-a))}
  return pts.at(-1)[1];
};
const walkStep=line([[0,.30],[.7,.50],[1.0,.62],[1.5,.74],[2.4,.86],[3.2,.98]]),runStep=line([[2,.86],[2.6,1.02],[4.6,1.5],[6.5,1.86],[8,2]]);
/** How much of the movement is running, and how much of that is sprinting. */
export const running=v=>smooth(v,2.6,3.5);
export const sprinting=v=>smooth(v,4.4,6.4);
/** Metres from one footfall to the next, for a man of 1.8 m. */
export const stepAt=(v,crouch=0,grade=0)=>mix(mix(walkStep(v),runStep(v),running(v)),.34+.22*v,crouch)*(1-.55*Math.min(.55,Math.abs(grade)));
/** Share of his speed left on a slope or a flight of stairs. grade is rise over run in the direction of travel. */
export const uphill=(grade,v)=>{const g=Math.max(0,Math.abs(grade)-.10);return clamp(1-(grade>0?.95:.72)*g*(1+.10*Math.max(0,v-2.4)),.42,1)};
/** Share of the stride in which one foot stays on the ground. */
export const dutyAt=v=>mix(line([[1,.61],[1.6,.575],[2.4,.52]])(v),line([[2.6,.32],[4.6,.265],[6.5,.213]])(v),running(v));

// ---- the foot ----
// P is where the ankle stands over a flat foot, a the pitch (toes up is
// positive) and h the height. Toes up turns about the heel, heel up about the
// ball, so the part that touches the ground never moves.
/** Knees that give after a deep fall bow the trunk: rad, by how far his hips went down. */
export const foldOf=x=>.5*(1-(1-Math.min(1,x/.5))**2);
export const FOOT={ankle:.102,ball:.138,heel:.055,pitch:Math.atan2(-.100,.138)};
export function ankleAt(a,out=[0,0],slope=0){
  const p=a>0?-FOOT.heel:FOOT.ball,z=-p,y=FOOT.ankle,c=Math.cos(a+slope),s=Math.sin(a+slope);
  out[0]=p*Math.cos(slope)+z*c-y*s;out[1]=p*Math.sin(slope)+z*s+y*c;return out;
}

const N=48;
/** A row per phase: every joint, the pelvis and one foot {x,z,h,a}. */
class Stride{
  constructor(bones,duty,step){this.bones=bones;this.duty=duty;this.step=step;this.q=new Float32Array(N*bones*4);this.pelvis=new Float32Array(N*3);this.foot=new Float32Array(N*4)}
  put(i,pose){pose.list.forEach((b,k)=>b.q.toArray(this.q,4*(i*this.bones+k)))}
  /** Write the joints at this phase into out, an array of quaternions. */
  joints(phase,out){
    const t=(phase-Math.floor(phase))*N,i=Math.floor(t)%N,j=(i+1)%N,f=t-Math.floor(t),q=this.q,n=this.bones*4;
    for(let k=0;k<this.bones;k++){
      const a=i*n+4*k,b=j*n+4*k,s=q[a]*q[b]+q[a+1]*q[b+1]+q[a+2]*q[b+2]+q[a+3]*q[b+3]<0?-f:f,g=1-f;
      out[k].set(g*q[a]+s*q[b],g*q[a+1]+s*q[b+1],g*q[a+2]+s*q[b+2],g*q[a+3]+s*q[b+3]).normalize();
    }
  }
  read(from,size,phase,out){
    const t=(phase-Math.floor(phase))*N,i=Math.floor(t)%N,j=(i+1)%N,f=t-Math.floor(t);
    for(let k=0;k<size;k++)out[k]=mix(from[size*i+k],from[size*j+k],f);
    return out;
  }
  footAt(phase,out){return this.read(this.foot,4,phase,out)}
  pelvisAt(phase,out){return this.read(this.pelvis,3,phase,out)}
  // On the ground a foot moves back at the speed of travel and nothing else.
  // The swing before and after is bent to meet it.
  settle(){
    const f=this.foot,d=this.duty,travel=2*this.step*d,at=[],mid=this._centre;
    const z0=mid+travel/2;
    const own=(p)=>this.footAt(p,[]);
    const start=own(0),end=own(d),e1=z0-start[1],e0=z0-travel-end[1],copy=f.slice();
    for(let i=0;i<N;i++){
      const p=i/N;
      if(p<=d){f[4*i+1]=z0-2*this.step*p;f[4*i+2]=0}
      else{const u=(p-d)/(1-d);f[4*i+1]=copy[4*i+1]+e0*(1-smooth(u,0,.55))+e1*smooth(u,.45,1);f[4*i+2]=Math.max(0,copy[4*i+2]-start[2]*smooth(u,.5,1)-end[2]*(1-smooth(u,0,.5)))}
    }
    this.contact=z0;return this;
  }
}

/** Joints of a recorded clip on the pose. Names as in the glTF. */
export function sampler(pose,clip){
  const list=[];
  for(const t of clip.tracks){
    const [name,what]=t.name.split('.'),i=pose.at[name.replace(/^Bip01[_ ]?/,'').replaceAll(' ','_')||'Root'];
    if(i===undefined||(what!=='quaternion'&&!/Pelvis\.position$/.test(t.name)))continue;
    list.push([t.createInterpolant(),pose.list[i],what]);
  }
  return s=>{
    for(const [f,b,what] of list){const r=f.evaluate(s);if(what==='quaternion')b.q.fromArray(r).normalize();else b.p.fromArray(r)}
    pose.refresh();
  };
}

/** left: when the left heel lands, as a share of the clip. speed: metres a second in the recording. */
export function fromClip(pose,clip,{left,speed,duty}){
  // The recording begins with its first picture and not at 0: the time before it would stand still, once every stride.
  const from=Math.min(.05,...clip.tracks.map(t=>t.times[0])),long=clip.duration-from,lands=(left*clip.duration-from)/long;
  const step=speed*long/2,g=new Stride(pose.n,duty,step),set=sampler(pose,clip),at=[0,0];
  for(let i=0;i<N;i++){
    pose.rest();set(from+((i/N+lands)%1)*(long-1e-4));g.put(i,pose);
    const p=pose.P('Pelvis');g.pelvis.set([p.x,p.y,0],3*i);
    // Both feet, half a stride apart, are averaged so that he does not limp.
    for(const [side,s,off] of [['L',1,0],['R',-1,N/2]]){
      const A=pose.P(side+'_Foot'),B=pose.P(side+'_Toe0'),a=Math.atan2(B.y-A.y,Math.hypot(B.x-A.x,B.z-A.z))-FOOT.pitch;
      ankleAt(a,at);const k=4*((i+off)%N);
      g.foot[k]+=.5*s*A.x;g.foot[k+1]+=.5*(A.z-at[0]-p.z);g.foot[k+2]+=.5*(A.y-at[1]);g.foot[k+3]+=.5*a;
    }
  }
  // Where the end of the recording meets its beginning the hips would turn from up to down at a corner: one smooth wave, as hips go.
  wave(g.pelvis,3,5);
  g._centre=(g.foot[1]+g.footAt(duty,[])[1])/2;
  return g.settle();
}
/** The first few harmonics of a table that goes round. */
function wave(table,size,most){
  for(let k=0;k<size;k++){
    const row=Array.from({length:N},(_,i)=>table[size*i+k]);
    for(let i=0;i<N;i++){let v=0;for(let h=0;h<=most;h++){let a=0,b=0;for(let j=0;j<N;j++){const q=2*Math.PI*h*j/N;a+=row[j]*Math.cos(q);b+=row[j]*Math.sin(q)}const q=2*Math.PI*h*i/N;v+=(h?2:1)/N*(a*Math.cos(q)+b*Math.sin(q))}table[size*i+k]=v}
  }
}

// Degrees at even marks through the stride, from the landing of the foot.
const marks=[0,.08,.17,.26,.34,.44,.54,.64,.74,.84,.92];
const ring=values=>x=>{
  const n=marks.length;let i=n-1;while(i>0&&marks[i]>x)i--;
  const at=k=>marks[(k+n)%n]+Math.floor(k/n),v=k=>values[(k+n)%n],a=at(i),b=at(i+1),t=(x-a)/(b-a);
  const m0=(v(i+1)-v(i-1))/(b-at(i-1)),m1=(v(i+2)-v(i))/(at(i+2)-a),h=b-a,t2=t*t,t3=t2*t;
  return (2*t3-3*t2+1)*v(i)+(t3-2*t2+t)*h*m0+(3*t2-2*t3)*v(i+1)+(t3-t2)*h*m1;
};
export const runs={
  run:{duty:.27,step:1.5,hip:[31,25,8,-17,-22,-8,16,38,49,47,38],knee:[20,38,38,16,24,64,98,104,80,40,21],foot:[7,1,-7,-50,-76,-88,-78,-46,-14,6,11],
    height:.872,rise:.036,ahead:.075,lean:.21,tilt:.17,yaw:.13,roll:.055,arm:[-14,38],elbow:[96,14],out:13},
  sprint:{duty:.213,step:1.86,hip:[30,22,2,-22,-27,-8,22,50,63,58,42],knee:[18,34,32,13,26,74,112,122,96,46,20],foot:[2,-3,-13,-56,-82,-98,-88,-50,-12,6,8],
    height:.876,rise:.032,ahead:.085,lean:.27,tilt:.21,yaw:.17,roll:.06,arm:[-10,54],elbow:[92,24],out:11},
};
const rad=Math.PI/180,{X,Y,Z}=axes;
/** One frame of a run: the whole body at this phase. */
export function runPose(pose,k,phase){
  const TAU=2*Math.PI,s1=Math.sin(TAU*(phase-.05)),legs=[['L',1,phase],['R',-1,(phase+.5)%1]];
  pose.rest();
  // Low on the bent leg, highest between two steps.
  const y=k.height+k.rise*Math.cos(2*TAU*(phase-.385));
  pose.move('Pelvis',new Vector3(-.012*Math.cos(TAU*(phase-.12)),y,0));
  // The hip of the leg that swings forward comes with it.
  const lead=Math.cos(TAU*(phase-.88));
  pose.bend('Pelvis',X,k.tilt);pose.bend('Pelvis',Y,-k.yaw*lead);pose.bend('Pelvis',Z,-k.roll*Math.sin(TAU*(phase+.12)));
  for(const n of ['Spine','Spine1','Spine2']){pose.bend(n,X,(k.lean-k.tilt)/3);pose.bend(n,Y,k.yaw*lead*.72)}
  for(const n of ['Spine1','Spine2'])pose.bend(n,Z,k.roll*.5*Math.sin(TAU*(phase+.12)));
  pose.bend('Neck',X,-k.lean*.35);pose.bend('Head',X,-k.lean*.4);
  pose.bend('Neck',Y,-k.yaw*lead*.55);pose.bend('Head',Y,-k.yaw*lead*.55);
  const at=[],ankle=[0,0];
  for(const [side,sign,p] of legs){
    const hip=ring(k.hip)(p)*rad,knee=ring(k.knee)(p)*rad,foot=ring(k.foot)(p)*rad;
    const T=pose.P(side+'_Thigh'),dir=a=>new Vector3(sign*-.035,-Math.cos(a),Math.sin(a)).normalize();
    pose.swing(side+'_Thigh',pose.P(side+'_Calf').clone().sub(T),dir(hip));
    pose.swing(side+'_Calf',pose.P(side+'_Foot').clone().sub(pose.P(side+'_Calf')),dir(hip-knee));
    const A=pose.P(side+'_Foot');ankleAt(foot,ankle);
    if(side==='L')at.push(.052,A.z-ankle[0],A.y-ankle[1],foot);
    // Arms swing against the legs, bent at the elbow, hands loosely closed.
    const c=Math.cos(TAU*(p-.85)),swing=(k.arm[0]-k.arm[1]*c)*rad,bent=(k.elbow[0]-k.elbow[1]*c)*rad,out=k.out*rad;
    const upper=new Vector3(sign*Math.sin(out),-Math.cos(out)*Math.cos(swing),Math.cos(out)*Math.sin(swing));
    pose.bend(side+'_Clavicle',Y,-sign*.10*c);
    pose.swing(side+'_UpperArm',pose.P(side+'_Forearm').clone().sub(pose.P(side+'_UpperArm')),upper);
    // Across the chest in front, straight past the hip behind.
    const inward=.10+.30*clamp(-c),e=swing+bent;
    pose.swing(side+'_Forearm',pose.P(side+'_Hand').clone().sub(pose.P(side+'_Forearm')),new Vector3(-sign*inward,-Math.cos(e),Math.sin(e)));
  }
  return at;
}
export function fromCurves(pose,k){
  const g=new Stride(pose.n,k.duty,k.step);
  for(let i=0;i<N;i++){
    g.foot.set(runPose(pose,k,i/N),4*i);g.put(i,pose);
    const p=pose.P('Pelvis');g.pelvis.set([p.x,p.y,0],3*i);
  }
  // The whole man leans from the ankles: his feet fall behind his weight.
  g._centre=(g.foot[1]+g.footAt(k.duty,[])[1])/2-k.ahead;
  const raw=g.foot[1]-g.footAt(k.duty,[])[1];g.reach=raw/(2*k.step*k.duty);
  return g.settle();
}
/** The middle of each joint's movement, to swing more or less about. */
export function middles(g){
  return Array.from({length:g.bones},(_,k)=>{
    const s=[0,0,0,0],a=4*k;
    for(let i=0;i<N;i++){const o=4*(i*g.bones+k);let d=0;for(let c=0;c<4;c++)d+=g.q[a+c]*g.q[o+c];for(let c=0;c<4;c++)s[c]+=(d<0?-1:1)*g.q[o+c]}
    return new Quaternion(...s).normalize();
  });
}
