// Walking and running as tables over one stride: what the hips do, the path of one
// foot, and the whole body above them. Hips and feet are worked out on his own leg
// lengths by pipeline/hero-gait-opt.py (hero-gait-data.js): a stride that stands on the
// ground without sliding, falls freely while both feet are off it, and lies near the
// published curves of a man of his size. Trunk, arms and head are drawn below, in
// numbers: the hips turn with the leg that goes forward and drop on the side that
// swings, the shoulders go against them, elbow and wrist follow the shoulder late,
// the head stays where it is.
import {Quaternion,Vector3,Euler} from 'three';
import {UNITS,STRIDES,ROWS} from './hero-gait-data.js';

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
const walks=STRIDES.filter(s=>!s.runs),flies=STRIDES.filter(s=>s.runs),knots=(list,k,first)=>line([...first,...list.map(s=>[s.v,s[k]])]);
const walkStep=knots(walks,'step',[[0,.28]]),runStep=knots(flies,'step',[[0,.16]]),walkDuty=knots(walks,'duty',[[0,.70]]),runDuty=knots(flies,'duty',[[0,.62],[1.2,.50]]);
/** How much of the movement is running: from about 2 m/s a man of his legs jogs, whoever asks him. And how much of that is sprinting. */
export const running=v=>smooth(v,2.06,2.36);
export const sprinting=v=>smooth(v,4.4,6.4);
/** Metres from one footfall to the next, for a man of 1.8 m. */
export const stepAt=(v,crouch=0,grade=0,run=running(v))=>mix(mix(walkStep(v),runStep(v),run),.34+.22*v,crouch)*(1-.55*Math.min(.55,Math.abs(grade)));
/** Share of his speed left on a slope or a flight of stairs. grade is rise over run in the direction of travel. */
export const uphill=(grade,v)=>{
  const a=Math.abs(grade),g=Math.max(0,a-.10);
  // Who strolls takes a flight tread by tread, and has time for it.
  return clamp((1-(grade>0?.95:.72)*g*(1+.10*Math.max(0,v-2.4)))*(1-.12*smooth(a,.22,.42)*(1-smooth(v,1.6,2))),.42,1);
};
/** Share of the stride in which one foot stays on the ground. */
export const dutyAt=(v,run=running(v))=>mix(walkDuty(v),runDuty(v),run);

// ---- the foot ----
// P is where the ankle stands over a flat foot, a the pitch (toes up is
// positive) and h the height. Toes up turns about the heel, heel up about the
// ball, so the part that touches the ground never moves.
/** Knees that give after a deep fall bow the trunk: rad, by how far his hips went down. */
export const foldOf=x=>.5*(1-(1-Math.min(1,x/.5))**2);
/** tip: from the ball to the end of the toes. */
export const FOOT={ankle:.102,ball:.138,heel:.055,tip:.068,pitch:Math.atan2(-.100,.138)};
export function ankleAt(a,out=[0,0],slope=0){
  const p=a>0?-FOOT.heel:FOOT.ball,z=-p,y=FOOT.ankle,c=Math.cos(a+slope),s=Math.sin(a+slope);
  out[0]=p*Math.cos(slope)+z*c-y*s;out[1]=p*Math.sin(slope)+z*s+y*c;return out;
}

const N=48,WIDE=6,TAU=2*Math.PI,D=Math.PI/180;
/** Where the hip line stands in the picture: the hips turn and list by these angles, each way (hero-gait-data.js). */
const raw=(()=>{const s=atob(ROWS),b=new Uint8Array(s.length);for(let i=0;i<b.length;i++)b[i]=s.charCodeAt(i);return new Int16Array(b.buffer)})();
/**
 * What the body above the hips does, by speed (metres a second of a man of 1.8 m). Degrees. tilt: of the hips, forward.
 * side: how far the weight goes over the carrying foot, cm. wide: half the distance of the feet. chest: turn of the
 * shoulders against the hips, bend: their list against the hips. arm: middle and swing of the upper arm, elbow: middle, swing
 * with the arm, and how much it opens as the hand passes the hip. out: away from the ribs, in: the forearm across the body.
 * wrist: how far the hand trails. drop: how low the shoulders hang. pron: the thumb from the front (90) up to the sky (0).
 */
const MAN=[
  {v:.52,runs:0,tilt:1,side:2.6,wide:5.6,chest:2.5,bend:1.6,arm:[-3,6],elbow:[17,3,0],out:9,in:9,wrist:4,pron:74},
  {v:.84,runs:0,tilt:1.5,side:2.3,wide:5.3,chest:3.5,bend:2,arm:[-4,10],elbow:[18,5,0],out:9,in:9,wrist:6,pron:74},
  {v:1.15,runs:0,tilt:2,side:2,wide:5,chest:4.6,bend:2.2,arm:[-5.5,14],elbow:[20,7,0],out:9,in:9,wrist:8,pron:74},
  {v:1.57,runs:0,tilt:2.5,side:1.8,wide:4.8,chest:6,bend:2.4,arm:[-7,18],elbow:[23,9,0],out:9,in:9,wrist:9,pron:72},
  {v:2.09,runs:0,tilt:4,side:1.5,wide:4.5,chest:8,bend:2.4,arm:[-7,24],elbow:[33,15,0],out:10,in:10,wrist:10,pron:66},
  {v:2.51,runs:0,tilt:5,side:1.3,wide:4.2,chest:9,bend:2.2,arm:[-7,28],elbow:[46,18,0],out:12,in:12,wrist:10,pron:58},
  // An easy trot: the arms hang loose from low shoulders. In front the elbow is bent to 115 degrees, behind him it falls open to 135; the hands go past the hip bones, below the belt.
  {v:2.09,runs:1,tilt:5,side:1.3,wide:4,chest:6.5,bend:1.8,arm:[-14,16],elbow:[48,9,2],out:17,in:12,wrist:14,pron:52,drop:4},
  {v:2.51,runs:1,tilt:6,side:1.2,wide:3.8,chest:7.5,bend:1.8,arm:[-16,19],elbow:[50,10,2],out:17,in:13,wrist:14,pron:48,drop:4},
  {v:3.35,runs:1,tilt:8,side:.8,wide:3.3,chest:9.5,bend:1.8,arm:[-17,29],elbow:[76,2,6],out:15,in:19,wrist:11,pron:33,drop:3},
  {v:4.82,runs:1,tilt:10,side:.6,wide:2.8,chest:12,bend:2,arm:[-24,40],elbow:[84,-2,9],out:14,in:20,wrist:9,pron:25,drop:2},
  {v:6.81,runs:1,tilt:15,side:.5,wide:2.5,chest:15,bend:2,arm:[-28,52],elbow:[84,-6,12],out:13,in:17,wrist:6,pron:20,drop:1.5},
];
const e=new Euler(0,0,0,'YXZ'),qa=new Quaternion(),va=new Vector3(),vb=new Vector3(),vc=new Vector3();
/** A bone turned by so much about the body's own axes from where it is at rest: round, forward, and to which side it leans (the left side up). */
const stand=(pose,name,yaw,pitch,list)=>pose.setQ(name,qa.setFromEuler(e.set(pitch,yaw,list)).multiply(pose.Q0(name)));
/** The hips, and with them the legs, which hang on the bone above them. The trunk takes it back between hips and shoulders. */
export function hips(pose,yaw,pitch,list){stand(pose,'Pelvis',yaw,pitch,list);stand(pose,'Spine',yaw,pitch,list)}
/** The upper body of one moment. s: the stride (turn, list, lean, duty), m: a row of MAN, p: 0 when the left foot lands. */
export function bear(pose,s,m,p){
  pose.rest();
  const w=x=>Math.cos(TAU*(p-x)),two=x=>Math.cos(2*TAU*(p-x)),mid=s.runs?s.duty/2:.15;
  const yaw=-s.turn*w(0),list=s.list*w(mid),tilt=m.tilt*D+(s.runs?.030*two(mid+.05):.014*two(.05));
  // The trunk nods over the leg that takes the weight, and the chest comes a little after the hips.
  const turn=m.chest*D*w(.05),lean=s.lean+(s.runs?.034*two(mid+.09):.012*two(.10)),side=-m.bend*D*w(mid+.04);
  hips(pose,yaw,tilt,list);
  for(const [n,k] of [['Spine1',.55],['Spine2',.92],['Neck',1]])stand(pose,n,mix(yaw,turn,k),mix(tilt,lean,k),mix(list,side,k));
  // The neck gives back most of it, the head the rest: the eyes stay on the way.
  const stoop=s.runs?.06:.02;stand(pose,'Neck',turn,lean*.7+stoop,side*.7);
  for(const [S,g,c0] of [['L',1,.5],['R',-1,0]]){
    // One after the other: collarbone, shoulder, elbow, wrist.
    const c=w(c0),l=w(c0+.045),pass=Math.cos(2*TAU*(p-c0-.045));
    stand(pose,S+'_Clavicle',turn-g*c*m.arm[1]*.0045,lean*.8,side*.6-g*(m.drop??0)*D+g*c*.012);
    const up=(m.arm[0]+m.arm[1]*c)*D+lean*(s.runs?.6:.3),bent=(m.elbow[0]+m.elbow[1]*l+m.elbow[2]*pass)*D,out=(m.out+(s.runs?2.5*-c:0))*D,yawed=turn*.6;
    const at=(a,o,inn,out_)=>{va.set(g*(Math.sin(o)-inn),-Math.cos(o)*Math.cos(a),Math.cos(o)*Math.sin(a));const x=va.x*Math.cos(yawed)+va.z*Math.sin(yawed),z=va.z*Math.cos(yawed)-va.x*Math.sin(yawed);return out_.set(x,va.y,z).normalize()};
    pose.swing(S+'_UpperArm',vb.copy(pose.P(S+'_Forearm')).sub(pose.P(S+'_UpperArm')),at(up,out,0,vc));
    const across=Math.sin((m.in+(s.runs?9*c:3*c))*D)*(s.runs?1:.8),f=at(up+bent,out*.35,across,vc);
    pose.swing(S+'_Forearm',vb.copy(pose.P(S+'_Hand')).sub(pose.P(S+'_Forearm')),f);
    // The hand hangs in the line of the forearm and trails behind it, the thumb in front and, bent, on top.
    const lag=m.wrist*D*Math.sin(TAU*(p-c0-.09)),fore=Math.atan2(f.z,-f.y),fingers=at(fore-lag*.9+.05,out*.3,across*1.05,vb).clone(),t=m.pron*D;
    const thumb=new Vector3(-g*(.25+.35*Math.sin(t)),Math.cos(t)*Math.sin(fore)+Math.sin(t)*.35,Math.cos(t)*-Math.cos(fore)*-1+Math.sin(t)*Math.cos(fore));
    pose.palm(S,fingers,thumb);pose.share(S);
  }
  const nod=lean*.12+(s.runs?.014*two(mid+.12):.008*two(.12));stand(pose,'Head',turn*.05,nod,side*.12);
}
/** Even in between two rows of a list by speed: which, and how far. */
const between=(list,v,out)=>{let i=0;while(i<list.length-2&&v>list[i+1].v)i++;out[0]=i;out[1]=clamp((v-list[i].v)/(list[i+1].v-list[i].v));return out};
const _w=[0,0],_r=[0,0],_a=new Float64Array(WIDE),_b=new Float64Array(WIDE);
/** Every steady gait there is. at(v, run) says how he goes now, the others read it at a place in the stride. */
export class Gaits{
  constructor(pose){
    this.bones=pose.n;this.rows=STRIDES.map((s,n)=>({...s,...MAN[n],n,v:s.v,q:new Float32Array(N*pose.n*4)}));this.pose=pose;
    for(const s of this.rows){
      for(let i=0;i<N;i++){bear(pose,s,s,i/N);const o=4*i*pose.n;pose.list.forEach((b,k)=>b.q.toArray(s.q,o+4*k))}
      this._fit(s);
    }
    this.walks=this.rows.filter(s=>!s.runs);this.runs=this.rows.filter(s=>s.runs);this.half=0;this.at(1.5,0);
    this.mean=middles(this.walks[3],pose.n);
  }
  /** On the ground a foot goes back at the speed of travel and nothing else; what the solver left over is spread over the swing. */
  _fit(s){
    const t=s.foot=new Float64Array(N*4),h=s.hip=new Float64Array(N*2),at=s.n*N*WIDE,d=s.duty,way=2*s.step*d,z=i=>raw[at+i*WIDE+2]/UNITS[2],read=p=>{const x=p*N,i=Math.floor(x)%N,f=x-Math.floor(x);return mix(z(i),z((i+1)%N),f)};
    let sum=0,n=0;for(let i=0;i<N*d;i++){sum+=z(i)+2*s.step*i/N;n++}const front=s.contact=sum/n,e1=front-read(0),e0=front-way-read(Math.min(.999,d));
    for(let i=0;i<N;i++){
      const p=i/N,u=(p-d)/(1-d);h[2*i]=raw[at+i*WIDE]/UNITS[0];h[2*i+1]=raw[at+i*WIDE+1]/UNITS[1];
      t[4*i]=p<=d?front-2*s.step*p:z(i)+e0*(1-smooth(u,0,.5))+e1*smooth(u,.5,1);for(let k=0;k<3;k++)t[4*i+1+k]=raw[at+i*WIDE+3+k]/UNITS[3+k];
    }
    let m=0;for(let i=0;i<N;i++)m+=h[2*i]/N;s.midst=m;s.landing=h[0];
  }
  /** v: his speed, run: 0 walking to 1 running. */
  at(v,run){
    between(this.walks,v,_w);between(this.runs,v,_r);this.run=run;
    const [i,f]=_w,[j,g]=_r,W=this.walks,R=this.runs,L=this.now??=[[],[],[],[]];
    L[0][0]=W[i];L[0][1]=(1-f)*(1-run);L[1][0]=W[i+1];L[1][1]=f*(1-run);L[2][0]=R[j];L[2][1]=(1-g)*run;L[3][0]=R[j+1];L[3][1]=g*run;
    for(const k of ['step','duty','contact','midst','landing','lean','wide','side','roll']){let s=0;for(const [r,w] of L)if(w)s+=w*r[k];this[k]=s}
    /** How far the foot goes back under him while it stands. */
    this.sweep=0;for(const [r,w] of L)this.sweep+=w*2*r.step*r.duty;
    // Slower than the slowest row everything gets smaller.
    this.small=run<1&&v<W[0].v?mix(clamp(.45+.55*v/W[0].v),1,run):1;return this;
  }
  /** p: this foot's place in the stride, 0 when it lands; duty: the share it stands now. out: ahead, high, pitch, tip. */
  foot(p,duty,out){
    out[0]=out[1]=out[2]=out[3]=0;
    for(const [r,w] of this.now){if(w<1e-4)continue;const d=r.duty,own=p<duty?p/duty*d:d+(p-duty)/(1-duty)*(1-d),x=own*N,i=Math.floor(x)%N,j=(i+1)%N,f=x-Math.floor(x),t=r.foot;for(let k=0;k<4;k++)out[k]+=w*mix(t[4*i+k],t[4*j+k],f)}
    if(p<duty)out[0]=this.contact-this.sweep*p/duty;return out;
  }
  /** Aside (over the foot that carries), high, ahead. */
  hips(p,out){
    out[0]=out[1]=out[2]=0;const x=(p-Math.floor(p))*N,i=Math.floor(x)%N,j=(i+1)%N,f=x-Math.floor(x);
    for(const [r,w] of this.now)if(w>1e-4){out[1]+=w*mix(r.hip[2*i],r.hip[2*j],f);out[2]+=w*mix(r.hip[2*i+1],r.hip[2*j+1],f);out[0]+=w*.01*r.side*Math.cos(TAU*(p-(r.runs?r.duty/2:.30)))}
    return out;
  }
  /** The joints at this phase as turns, written into out. run: his trunk may still be at the walk while his legs run. */
  joints(p,out,run=this.run){
    const x=(p-Math.floor(p))*N,i=Math.floor(x)%N,j=(i+1)%N,f=x-Math.floor(x),B=this.bones;
    const old=this.run,list=[];this.now.forEach(([r,w],k)=>{const share=k<2?(old<1?w/(1-old):k===0?1:0)*(1-run):(old>0?w/old:k===2?1:0)*run;if(share>1e-3)list.push(r.q,share)});
    for(let k=0;k<B;k++){
      let a=0,b=0,c=0,d=0;
      for(let n=0;n<list.length;n+=2){const q=list[n],w=list[n+1];for(let e=0;e<2;e++){const g=w*(e?f:1-f),o=4*((e?j:i)*B+k),s=a*q[o]+b*q[o+1]+c*q[o+2]+d*q[o+3]<0?-g:g;a+=s*q[o];b+=s*q[o+1];c+=s*q[o+2];d+=s*q[o+3]}}
      out[k].set(a,b,c,d).normalize();
    }
    return out;
  }
}
/** The middle of each joint's movement, to swing less about. */
function middles(s,bones){
  return Array.from({length:bones},(_,k)=>{
    const t=[0,0,0,0],a=4*k;
    for(let i=0;i<N;i++){const o=4*(i*bones+k);let d=0;for(let c=0;c<4;c++)d+=s.q[a+c]*s.q[o+c];for(let c=0;c<4;c++)t[c]+=(d<0?-1:1)*s.q[o+c]}
    return new Quaternion(...t).normalize();
  });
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
