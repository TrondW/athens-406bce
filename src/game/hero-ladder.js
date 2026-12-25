// Ladders: where they stand, and Lykos on them. A ladder is a line of rungs
// against a wall or in a tree. He goes from rung to rung, a hand and the foot
// of the other side together, and always comes to rest with both feet on wood.
//
// The order of the limbs and the distances are worked out from the ladder and
// his own measures; no recording was used.
import {Vector3,Matrix4} from 'three';
import {clamp,mix,smooth,wrap} from './hero-gait.js';
import {Keys} from './hero-climb.js';
import {Held,begins,setFoot,setHand,lend} from './hero-climb-body.js';
import {axes} from './hero-pose.js';

const {X:AX,Z:AZ}=axes;

const all=[];
/**
 * A ladder anybody may put up. x,z: its foot. yaw: the way he faces going up it.
 * base: the ground there. top: the floor or roof he steps out on. All others
 * may be left out. end: how high the ladder itself reaches (0.7 m above the
 * roof). run: how far its upper end leans in, measured at `end`. first, step: the
 * lowest rung above the base, and from rung to rung. rest: true where there is no
 * floor above, as in a tree: he goes up as far as his hands find rungs and down
 * again. Returns a function that takes it away.
 */
export function addLadder({x,z,yaw=0,base=0,top,end,run,first=.27,step=.30,rest=false}){
  end??=rest?top:top+.7;const H=end-base,l={x,z,yaw,base,top,end,rest,first,step,H,T:top-base,lean:(run??.25*H)/H,fx:Math.sin(yaw),fz:Math.cos(yaw)};
  l.last=Math.floor((H-.06-first)/step+1e-6);                                   // the highest rung
  l.rails=!rest&&l.H>l.T+.45;                                                   // something to hold on to above the roof
  // How many rungs he goes up. Where nothing stands above the roof he stays lower: his hands must find its edge.
  l.high=rest?l.last-REACH:l.rails?Math.floor((l.T-.03-first)/step+1e-6)-1:Math.floor((l.T-.48-first)/step+1e-6);
  if(!(l.high>=1))return ()=>{};
  // As climb frame: the foot of the ladder is the edge, the ground its height.
  l.frame={edge:{x,z},top:base,high:0,yaw};all.push(l);return ()=>{const i=all.indexOf(l);if(i>=0)all.splice(i,1)};
}
export const ladders=()=>all;
const REACH=4;                   // his hands are four and five rungs above his feet
const HIP=.80,OFF=.34;           // hips above the lower foot, and behind the ladder
const PACE=2.8,FAST=4.0,PUSH=11; // rungs a second, and how fast he gets there

/** The ladder he can take from (x,z), standing at height y: {l,from:'foot'|'top',d}, or null. */
export function ladderAt(x,z,y,yaw=null){
  let best=null;
  for(const l of all){
    const dx=x-l.x,dz=z-l.z;if(dx*dx+dz*dz>36)continue;
    const b=dx*l.fx+dz*l.fz,a=dx*l.fz-dz*l.fx;
    if(Math.abs(y-l.base)<.55){const d=Math.hypot(a,b+.5);if(b<.12&&d<.95&&(yaw===null||Math.abs(wrap(l.yaw-yaw))<.9)&&!(best?.d<d))best={l,from:'foot',d}}
    if(!l.rest&&Math.abs(y-l.base-l.T)<.45){const e=l.lean*l.T,d=Math.hypot(a,b-e-.4);if(b>e-.2&&d<1.15&&yaw===null&&!(best?.d<d))best={l,from:'top',d}}
  }
  return best;
}

const V=()=>new Vector3(),v=V(),to=V(),Rung=()=>[0,0,0,0,0];
/** Lykos on a ladder. hero.js steps it, draws it, and takes him off when it is done. */
export class OnLadder extends Held{
  constructor(m,l,from,speed,at){
    super(m,l.frame);this.l={...l.frame};this.of=l;this.p=0;this.v=0;this.look=0;this.wish=0;this.mode='act';
    this.odd=0;this.H=[0,0,0];this.R=[0,0,0];this.F=[Rung(),Rung()];this.G=[[0,0,0],[0,0,0]];this.K=[0,0];this.now={H:[0,0,0],F:[Rung(),Rung()],G:[[0,0,0],[0,0,0]],K:[1,1]};
    const s=begins(m,this.l,speed,this.S);
    // The foot that stands freer goes up first, and it has the even rungs.
    if(from==='foot'){this.odd=s.feet[0].swing?0:s.feet[1].swing?1:s.feet[0].b>s.feet[1].b?0:1;this.line=[this._ground(s,1)]}
    else{const n=l.high;this.p=n;this.odd=0;const roof=this._roof(-1);this.line=[this._turned(s,roof),roof]}
    this.at=this.line.shift();this.t=this.at.dir>0?0:this.at.time;this._read();
    const p=this.place(...this.H,V());this.off=[at.x-p.x,at.y-(p.y-this.S),at.z-p.z];this.time=0;this.root={x:at.x,y:at.y,z:at.z,vx:0,vy:0,vz:0};this.heard=0;this.trod=null;
  }
  // ---- the ladder ----
  rung(j){return this.of.first+this.of.step*j}
  _foot(j,s,o){const y=this.rung(j)+.02;o[0]=s*.095;o[1]=this.of.lean*y+.015;o[2]=y;o[3]=-.10;o[4]=0;return o}
  /** What a hand holds at rung j: the rung; above the last one the rail; where the ladder ends at the roof, the roof. */
  _grip(j,s,o){
    const {of:l}=this,y=this.rung(j)+.02;
    if(y<=l.H-.03){o[0]=s*.15;o[1]=l.lean*y-.005;o[2]=y;return o}
    if(l.rest||l.rails){o[0]=s*.21;o[2]=l.H-.05;o[1]=l.lean*o[2];return o}
    o[0]=s*.23;o[1]=l.lean*l.T+.16;o[2]=l.T+.035;return o;
  }
  /** Feet, hands and hips at height p, in rungs. Whole numbers are where he rests. */
  _pose(p,O){
    const a=this._a??=Rung(),b=this._b??=Rung(),d=this.of.step;let sway=0;
    for(let i=0;i<2;i++){
      const s=i?-1:1,o=i===this.odd?0:1,x=(p-o)/2+.5,k=Math.floor(x+1e-9),u=x-k,r=2*k+o,go=clamp((u-.5)*2),w=smooth(go,.10,.90),back=Math.sin(Math.PI*go)**2;
      this._foot(r,s,a);this._foot(r+2,s,b);const f=O.F[i];for(let j=0;j<5;j++)f[j]=mix(a[j],b[j],w);f[1]-=.10*back;f[2]+=.05*back;f[3]+=.38*back;f[0]+=s*.03*back;
      if(go>0)sway=-s*back; // the weight is over the other foot
      const h=1-i,t=-s,g=O.G[h];this._grip(r+REACH,t,a);this._grip(r+REACH+2,t,b);const wh=smooth(go,.04,.80),off=Math.sin(Math.PI*clamp(go/.84))**2;for(let j=0;j<3;j++)g[j]=mix(a[j],b[j],wh);g[1]-=.075*off;O.K[h]=1;
    }
    const y=this.rung(p)+HIP;O.H[0]=.035*sway;O.H[1]=this.of.lean*(y-.35)-OFF;O.H[2]=y;O.sway=sway;return O;
  }
  /** How far he leans in. Over the edge of a roof with nothing to hold above it he bends down. */
  bow(p){const l=this.of;return Math.atan(l.lean)*.75+.05+(l.rest||l.rails?0:.34*smooth(p,l.high-2,l.high))}

  // ---- on and off ----
  /** From standing in front of it onto the lowest rungs. dir -1: played backwards it is the way down. */
  _ground(s,dir){
    const P=this._pose(0,this.now),{F,G,H}=P,far=clamp((-s.hip[1]-.5)/2.6,0,.24),T=t=>t+far,i=this.odd,j=1-i,S=this.S,sg=k=>k?-1:1,near=Math.max(-.42,Math.min(-.30,H[1]-.02));
    const feet=[0,1].map(k=>{const f=s.feet[k];return [[0,f.a,f.b,Math.max(0,f.y),f.p??0,f.turn??0]]});
    // One foot is set close to the ladder, the other goes up on the first rung, then the first follows.
    if(Math.hypot(s.feet[j].a-sg(j)*.11,s.feet[j].b-near)>.05||s.feet[j].y>.01){const f=s.feet[j];feet[j].push([T(.03),f.a,f.b,Math.max(0,f.y),f.p??0,f.turn??0],[T(.17),mix(f.a,sg(j)*.11,.5),mix(f.b,near,.5),.09,.15,(f.turn??0)*.5])}
    feet[j].push([T(.32),sg(j)*.11,near,0,0,0],[T(.60),sg(j)*.11,near,0,.85,0],[T(.80),sg(j)*.12,mix(near,F[j][1],.45)-.05,F[j][2]*.62,.5,0],[T(.98),...F[j]]);
    {const f=s.feet[i];feet[i].push([T(.26),f.a,f.b,0,.35,(f.turn??0)*.4],[T(.41),sg(i)*.11,mix(f.b,F[i][1],.6)-.03,F[i][2]+.09,.25,0],[T(.55),...F[i]],[T(.98),...F[i]])}
    const hands=[0,1].map(k=>{const on=k===i?T(.40):T(.52);return {on,rise:.24,P:new Keys([[0,...G[k]],[T(.98),...G[k]]])}});
    const hips=new Keys([[0,...s.hip],[T(.32),s.hip[0]*.3+sg(j)*.02,mix(s.hip[1],H[1]-.02,.86),S-.035],[T(.55),sg(i)*.03,H[1]-.01,mix(S,H[2],.30)],[T(.98),...H]],s.speed);
    const turn=new Keys([[0,s.yaw,0,0],[T(.36),s.yaw*.08,this.bow(0)+.07,.04],[T(.98),0,this.bow(0),.0]],[s.spin??0,0,0]);
    return {name:'ground',time:T(.98),dir,hips,turn,feet:feet.map(r=>new Keys(r)),hands};
  }
  /** From the rungs below the roof out on it. dir -1: the way back onto the ladder. */
  _roof(dir){
    const {of:l,S}=this,P=this._pose(l.high,this.now),{F,G,H}=P,i=(l.high&1)===0?this.odd:1-this.odd,j=1-i,g=i?-1:1,T=l.T,e=l.lean*T+.06; // foot i is the lower one and goes first
    const {rails}=l,ae=rails?g*.56:0,y1=Math.max(H[2]+.06,T+.42),ye=Math.min(l.H-.05,T+.80),end=this.out=[ae,e+.44];
    const hips=new Keys([[0,...H],[.30,ae*.22,Math.min(H[1]+.03,e-.24),mix(H[2],y1,.55)],[.58,ae*.62,e-.03,T+.60],[.88,ae,e+.24,T+S-.09],[1.20,ae,end[1],T+S]]);
    const turn=new Keys([[0,0,this.bow(l.high),0],[.36,0,rails?.34:.55,rails?.14:.24],[.66,0,rails?.38:.52,rails?.16:.22],[1.20,0,0,0]]);
    const up=(k,rest,t,a,b)=>{const f=F[k];return new Keys([[0,...f],[rest,...f],[mix(rest,t,.52),mix(f[0],a,.55),e-.13,T+.15,.40,0],[t,a,b,T,0,0],[1.20,a,b,T,0,0]])};
    const feet=[];feet[i]=up(i,.08,.46,ae+g*.10,e+.33);feet[j]=up(j,.54,.96,ae-g*.10,e+.49);
    const hold=rails?[g*.21,l.lean*ye,ye]:null,hands=[0,1].map(k=>{const s=k?-1:1,near=k===i,a=G[k],b=rails?[s*.21,hold[1],hold[2]]:[s*.24,e+.14,T+.035],t0=rails&&!near?.16:.02;
      return {on:-1,rise:.1,off:rails?(near?.64:.40):(near?.32:.26),P:new Keys([[0,...a],[t0,...a],[t0+.10,mix(a[0],b[0],.5),Math.min(a[1],b[1])-.05,Math.max(a[2],b[2])+.03],[t0+.20,...b],[1.20,...b]])}});
    return {name:'roof',time:1.20,dir,hips,turn,feet,hands};
  }
  /** On the roof he turns his back to the way down, in three small steps. */
  _turned(s,roof){
    const T=this.of.T,{S}=this,E=[...roof.hips.at(roof.time)],end=roof.feet.map(f=>[...f.at(roof.time)]),yaw=s.yaw,way=Math.hypot(s.hip[0]-E[0],s.hip[1]-E[1]),time=.46+.27*Math.abs(yaw)+.35*way,first=yaw>0?1:0;
    const mid=[mix(s.hip[0],E[0],.5),mix(s.hip[1],E[1],.5)],half=yaw*.5,feet=[0,1].map(k=>{
      const f=s.feet[k],e=end[k],sd=k?-1:1,q=k===first?0:.24,c=Math.cos(half),n=Math.sin(half),m=[mid[0]+sd*.13*c+.10*n,mid[1]-sd*.13*n+.10*c],lift=(a,b)=>[mix(a[0],b[0],.5),mix(a[1],b[1],.5)],f0=[f.a,f.b],y=Math.max(T,f.y),e0=[e[0],e[1]],up=T+.07;
      return new Keys([[0,...f0,y,f.p??0,f.turn??0],[time*(q+.04),...f0,T,.35,f.turn??0],[time*(q+.16),...lift(f0,m),up,.25,mix(f.turn??0,half,.5)],[time*(q+.28),...m,T,0,half],[time*(q+.44),...m,T,.6,half],[time*(q+.57),...lift(m,e0),up,.25,half*.5],[time*(q+.70),...e0,T,0,0],[time,...e0,T,0,0]])});
    return {name:'turned',time,dir:1,hips:new Keys([[0,...s.hip],[time*.45,...mid,T+S-.04],[time*.68,mix(mid[0],E[0],.82),mix(mid[1],E[1],.82),T+S-.055],[time,...E]],s.speed),turn:new Keys([[0,yaw,0,0],[time*.5,half,.05,.03],[time,0,0,0]],[s.spin??0,0,0]),feet,hands:null};
  }
  // ---- time ----
  /** want: 1 up, -1 down. free(b,a,y): is there room to stand? Returns where his capsule is. */
  step(dt,want=0,fast=false,free=null){
    const r=this.root;this.time+=dt;this.look+=(clamp(want||Math.sign(this.v))-this.look)*(1-Math.exp(-4*dt));if(want)this.auto=0;else want=this.auto??0;
    let left=dt;
    for(let n=0;left>1e-7&&n<400&&!this.done;n++){
      if(this.mode==='act'){
        const {at}=this,to=at.dir>0?at.time-this.t:this.t,h=Math.min(left,to);this.t+=at.dir*h;left-=h;
        if(to-h<1e-7){
          if(this.line.length){this.at=this.line.shift();this.t=this.at.dir>0?0:this.at.time}
          else if(at.name==='roof'&&at.dir>0||at.name==='ground'&&at.dir<0)this.done=at.name;
          else{this.mode='go';this.v=0;if(at.name==='roof')this.p=this.of.high}
        }
        continue;
      }
      const h=Math.min(left,1/240),top=fast?FAST:PACE;left-=h;
      // Without a word he goes on to the next rung where both feet stand.
      let goal=want?want*top:0;const end=want>0?this.of.high:want<0?0:this.v>0?Math.ceil(this.p-1e-6):this.v<0?Math.floor(this.p+1e-6):Math.round(this.p),e=clamp(end,0,this.of.high)-this.p,most=Math.sqrt(2*PUSH*.7*Math.abs(e));
      goal=want?(Math.sign(e)===Math.sign(goal)?Math.sign(goal)*Math.min(Math.abs(goal),most):0):Math.sign(e)*Math.min(Math.max(Math.abs(this.v),.9),most);
      this.v+=clamp(goal-this.v,-PUSH*h*1.6,PUSH*h);this.p+=this.v*h;
      if(Math.abs(clamp(end,0,this.of.high)-this.p)<.004&&Math.abs(this.v)<.5){
        this.p=clamp(end,0,this.of.high);this.v=0;
        if(want<0&&this.p===0){this._pose(0,this.now);const s=this._standing();if(!free||free(0,s.hip[1],0)){this.at=this._ground(s,-1);this.t=this.at.time;this.mode='act';this.auto=0}else break}
        else if(want>0&&this.p===this.of.high&&!this.of.rest){const a=this._roof(1);if(!free||free(this.out[0],this.out[1],this.of.T)){this.at=a;this.t=0;this.mode='act';this.auto=0}else break}
        else if(!want||this.p===end)break;
      }
      this.p=clamp(this.p,0,this.of.high);
    }
    this._read();
    const p=this.place(...this.H,v),k=1-smooth(this.time,0,.34),x=p.x+this.off[0]*k,y=p.y-this.S+this.off[1]*k,z=p.z+this.off[2]*k;
    if(dt>1e-6){r.vx=(x-r.x)/dt;r.vy=(y-r.y)/dt;r.vz=(z-r.z)/dt}r.x=x;r.y=y;r.z=z;return r;
  }
  _standing(){const b=-.56;return {hip:[0,b,this.S],speed:[0,0,0],yaw:0,spin:0,feet:[0,1].map(k=>({a:(k?-1:1)*.11,b:b+.09+(k===this.odd?-.03:.03),y:0,p:0,swing:false,turn:(k?-1:1)*.0}))}}
  /** All of him at this moment. */
  _read(){
    if(this.mode==='go'){const P=this._pose(this.p,this.now);for(let j=0;j<3;j++)this.H[j]=P.H[j];this.R[0]=0;this.R[1]=this.bow(this.p);this.R[2]=0;this.sway=P.sway;for(let i=0;i<2;i++){for(let j=0;j<5;j++)this.F[i][j]=P.F[i][j];for(let j=0;j<3;j++)this.G[i][j]=P.G[i][j];this.K[i]=1}return}
    const {at,t}=this;at.hips.at(t,this.H);at.turn.at(t,this.R);this.sway=0;
    for(let i=0;i<2;i++){at.feet[i].at(t,this.F[i]);const h=at.hands?.[i];if(!h){this.K[i]=0;continue}h.P.at(t,this.G[i]);this.K[i]=(h.on<0?1:smooth(t,h.on-h.rise,h.on))*(h.off?1-smooth(t,h.off,h.off+.26):1)}
  }
  /** Is he low enough to jump off? */
  get low(){return this.mode==='go'&&this.rung(this.p)<1.0}
  draw(m,dt){
    const {pose}=m,{H,R,F,G,K}=this;this._idle(m,dt,H,R[0]);
    pose.bend('Pelvis',AX,R[1]);if(this.sway)pose.bend('Pelvis',AZ,-this.sway*.045);
    for(const n of ['Spine','Spine1','Spine2']){pose.bend(n,AX,R[2]/3);if(this.sway)pose.bend(n,AZ,this.sway*.022)}
    const hold=Math.max(K[0],K[1]),nod=-(R[1]+R[2])*.8-.22*Math.max(0,this.look)*hold+.42*Math.max(0,-this.look)*hold;pose.bend('Neck',AX,nod*.45);pose.bend('Head',AX,nod*.55);
    m.feet.forEach((f,i)=>{const o=F[i];this.place(o[0],o[1],o[2],v);m.toLocal(v,to);setFoot(m,f.side,f.sign,to.clone(),o[3],o[4]-R[0]+f.sign*(.14+.10*hold),.22+.62*hold,0,this.mode==='go'?.2:1)});
    for(let i=0;i<2;i++){this.place(G[i][0],G[i][1],G[i][2],v);m.toLocal(v,this.grasp[i]);lend(m,i?'R':'L',this.grasp[i],smooth(K[i],.55,1),this.give[i],dt)}
    for(let i=0;i<2;i++){const side=i?'R':'L';setHand(m,side,i?-1:1,this.grasp[i].clone(),K[i],-R[0],0);if(K[i]>.5)pose.clasp(side,.018);else pose.grip(side,.34)}
    pose.list.forEach((b,i)=>m.a[i].copy(b.q));m.soft.on=0;m.soft.apply(dt,m.a,m.hip);m._gaze(dt,{vault:true});
  }
  /** Off it: standing at its foot, or on the roof. */
  leave(m,ground){this._calm(m);this._stand(m,ground,this.done==='roof'?this.of.top:this.of.base,i=>this.F[i])}
}

// ---- the ladders of the city ----
const M=new Matrix4(),A=new Vector3(),B=new Vector3();
/** One that was modelled from `from` to `to` in the space of a mesh that stands at M. Its rungs lie as great-grove.js builds them. */
export function ladderFrom(M,from,to,ground=null){
  const L=Math.hypot(to[0]-from[0],to[1]-from[1],to[2]-from[2]),n=Math.floor(L/.31);A.fromArray(from).applyMatrix4(M);B.fromArray(to).applyMatrix4(M);
  if(ground){const y=ground(M.elements[12],M.elements[14]);A.y+=ground(A.x,A.z)-y;B.y+=ground(B.x,B.z)-y} // laid over the slope as it was built
  // The rails are let into the ground a hand's breadth.
  const sunk=-from[1],high=B.y-A.y,step=high/n,base=A.y+sunk,run=Math.hypot(B.x-A.x,B.z-A.z),k=sunk/high;
  return addLadder({x:A.x+(B.x-A.x)*k,z:A.z+(B.z-A.z)*k,yaw:Math.atan2(B.x-A.x,B.z-A.z),base,top:B.y,end:B.y,run:run*(1-k),first:step-sunk,step,rest:true});
}
const CITY={'great-grove:ladders':[[0,-.05,0],[-1.05,3.0,0]],'great-vineyard:ladder':[[0,-.05,0],[-.75,2.7,0]],'fruit:ladder':[[1.25,-.05,.35],[.25,2.35,.05]],'great-grove:watch-hut':[[0,-.1,2.1],[0,2.85,1.18]],'great-vineyard:watch':[[0,-.1,2.1],[0,2.85,1.18]]};
/** Takes up the ladders that stand in a finished part of the city. Returns how many. placed(mesh): the whole list of places of an instanced mesh. */
export function laddersIn(group,placed=null,ground=null){
  const n=all.length;group.updateMatrixWorld?.(true);
  group.traverse(o=>{
    const line=CITY[o.name];if(!line)return;
    if(o.isInstancedMesh){const {matrices,count}=placed?.(o)??{matrices:o.instanceMatrix.array,count:o.count};for(let i=0;i<count;i++)ladderFrom(M.fromArray(matrices,16*i),...line)}
    else{o.updateMatrix();ladderFrom(o.matrix,...line,o.name==='fruit:ladder'?ground:null)}
  });
  return all.length-n;
}
