// Setting off, stopping from a run, vaults and a run recorded on Lykos' own skeleton (see
// pipeline/hero-moves.mjs and assets/vendor/stride/NOTICE). A move is a table:
// the way he takes, how he turns on it, which foot carries, and the whole body.
// hero.js chooses one and follows its way, hero-motion.js draws it. Without the
// file he starts and stops as hero-motion.js does by itself.
import {Quaternion} from 'three';

export const FPS=30,PARTS=['Pelvis','Spine','Spine1','Spine2','Neck','Head','L_Clavicle','L_UpperArm','L_Forearm','L_Hand','R_Clavicle','R_UpperArm','R_Forearm','R_Hand','L_Thigh','L_Calf','R_Thigh','R_Calf'];
export const WIDTH=18+4*PARTS.length,UNIT={way:3200,angle:8000,phase:8000,body:16000,quat:32000};
const URL_=new URL('../../assets/vendor/stride/lykos-moves.bin',import.meta.url),TAU=2*Math.PI;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,round=p=>p-Math.round(p),ramp=(x,a,b)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const X=0,Z=1,YAW=2,PHASE=3,DOWN=4,HIP=5,FEET=8,BODY=18;
const other=n=>n.replace(/^[LR]_/,m=>m==='L_'?'R_':'L_');

export const readMoves=buffer=>{
  const n=new DataView(buffer).getUint32(0,true),table=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,n))),raw=new Int16Array(buffer,4+n),{way,angle,phase,body,quat}=UNIT;
  const unit=[way,way,angle,phase,1,body,body,body,...[0,1].flatMap(()=>[body,body,body,angle,angle]),...PARTS.flatMap(()=>[quat,quat,quat,quat])],moves=[];
  for(const [name,from,length,turn,edge] of table){
    const d=new Float32Array(length*WIDTH);for(let i=0;i<d.length;i++)d[i]=raw[from*WIDTH+i]/unit[i%WIDTH];
    const [act,kind,deg]=name.split(' ');if(act==='start'||act==='stop')calm(d,length);moves.push(new Move({name,act,kind,deg:+deg,turn,edge,length,d}));
  }
  return moves;
};
/** Hips, trunk and head trembled a little in the recording. Each picture takes a share of the ones beside it; feet and hands stay as they were. */
function calm(d,length){
  const W=WIDTH,mean=c=>{let a=d[c];for(let n=1;n<length-1;n++){const k=n*W+c,b=d[k];d[k]=(a+2*b+d[k+W])/4;a=b}};
  for(let turn=0;turn<2;turn++){for(let c=HIP;c<HIP+3;c++)mean(c);for(let j=0;j<6;j++)for(let c=0;c<4;c++)mean(BODY+4*j+c)}
}
let file=null;
/** All of them, once. */
export const loadMoves=()=>file??=fetch(URL_).then(r=>{if(!r.ok)throw new Error('moves '+r.status);return r.arrayBuffer()}).then(readMoves).catch(e=>{file=null;throw e});

class Move{
  constructor(o){Object.assign(this,o);this.time=(this.length-1)/FPS;this.ends()}
  /** For each picture and foot: when it left the ground and when it will be down again. */
  ends(){
    this.lift=[[],[]];this.land=[[],[]];
    for(const i of [0,1]){
      const down=n=>this.d[n*WIDTH+DOWN]>>i&1;let last=0;for(let n=0;n<this.length;n++){if(down(n))last=n;this.lift[i][n]=last}
      last=this.length+2;for(let n=this.length-1;n>=0;n--){if(down(n))last=n;this.land[i][n]=last}
    }
  }
  /** When he is at his fastest. */
  peak(){let best=0,far=0;for(let n=2;n<this.length-1;n++){const d=(i,c)=>this.d[(n+i)*WIDTH+c],l=Math.hypot(d(1,X)-d(-1,X),d(1,Z)-d(-1,Z));if(l>far){far=l;best=n}}return best/FPS}
  value(c,t){const n=clamp(t*FPS,0,this.length-1),i=Math.min(this.length-2,Math.floor(n)),f=n-i,o=i*WIDTH+c;return this.d[o]+(this.d[o+WIDTH]-this.d[o])*f}
  /** One picture between the recorded ones, on a smooth curve through four of them. */
  read(t,out){
    const L=this.length,n=clamp(t*FPS,0,L-1),i=Math.min(L-2,Math.floor(n)),f=n-i,{d}=this,W=WIDTH;
    const f2=f*f,f3=f2*f,a=-.5*f3+f2-.5*f,b=1.5*f3-2.5*f2+1,c=-1.5*f3+2*f2+.5*f,e=.5*f3-.5*f2,p1=i*W,p2=p1+W,first=i===0,last=i===L-2;
    for(let k=0;k<W;k++){const v1=d[p1+k],v2=d[p2+k],v0=first?2*v1-v2:d[p1-W+k],v3=last?2*v2-v1:d[p2+W+k];out[k]=a*v0+b*v1+c*v2+e*v3}
    out[DOWN]=d[(f<.5?p1:p2)+DOWN];return out;
  }
  /** The same move with left and right changed over. */
  mirror(pose){
    if(this.twin)return this.twin;
    const d=this.d.slice(),W=WIDTH,at=PARTS.map(n=>pose.at[n]),Q=PARTS.map(()=>new Quaternion()),M=PARTS.map(()=>new Quaternion()),q=new Quaternion();
    const rest=at.map(i=>pose.list[i].Q0),up=at.map(i=>at.indexOf(pose.list[i].parent)),root=pose.list[pose.list[at[0]].parent].Q0;
    for(let n=0;n<this.length;n++){
      const o=n*W;d[o+X]*=-1;d[o+YAW]*=-1;d[o+PHASE]+=.5;const b=this.d[o+DOWN];d[o+DOWN]=(b&5)<<1|(b&10)>>1;d[o+HIP]*=-1;
      for(const [a,b] of [[0,1],[1,0]])for(let k=0;k<5;k++)d[o+FEET+5*a+k]=this.d[o+FEET+5*b+k]*(k===0||k===4?-1:1);
      PARTS.forEach((_,j)=>{Q[j].fromArray(this.d,o+BODY+4*j).normalize().premultiply(up[j]<0?root:Q[up[j]])});
      PARTS.forEach((name,j)=>{const s=PARTS.indexOf(other(name));q.copy(rest[s]).invert().premultiply(Q[s]);M[j].set(q.x,-q.y,-q.z,q.w).multiply(rest[j])});
      PARTS.forEach((_,j)=>{q.copy(up[j]<0?root:M[up[j]]).invert().multiply(M[j]);const k=o+BODY+4*j;if(n&&q.x*d[k-W]+q.y*d[k-W+1]+q.z*d[k-W+2]+q.w*d[k-W+3]<0)q.set(-q.x,-q.y,-q.z,-q.w);q.toArray(d,k)});
    }
    const twin=this.twin=new Move({name:this.name+' mirrored',act:this.act,kind:this.kind,deg:this.deg,edge:this.edge,turn:-this.turn,length:this.length,d});twin.twin=this;return twin;
  }
}

/** The first pictures only repeat the gait he was in. */
const SKIP={vault:0,turn:.05,start:.09,stop:.05};
/** Stops are played faster than recorded: he has to stand when the key is let go. */
const RATE={'stop walk':1.45,'stop jog':1.6,'stop run':1.1,'start walk':1.1};
/** gap: how far round he has to go. phase: where in his stride he is. */
export function choose(moves,pose,{act,kind,gap=0,phase=0,top=0}){
  const wide=Math.abs(gap),deg=act==='start'?wide<.7?0:wide<2.3?90:178:null;
  const skip=SKIP[act+' '+kind]??SKIP[act];let best=null,cost=9;
  for(const m of moves)if(m.act===act&&m.kind===kind&&(act!=='start'||m.deg===deg))for(const k of [m,m.mirror(pose)]){
    if(deg&&wide<2.75&&k.turn*gap<0)continue;
    const c=act==='start'?(deg?0:k===m?0:.1):Math.abs(round(k.value(PHASE,skip)-phase));if(c<cost){cost=c;best=k}
  }
  if(!best)return null;
  let turn=gap;if(deg&&turn*best.turn<0)turn+=Math.sign(best.turn)*TAU;
  // A brisk walk begins as a walk does, only quicker. He turns no quicker than the man who was recorded, and goes on by himself once he is under way.
  const brisk=act==='start'&&kind==='walk'?ramp(top,1.6,2.4):0,p=new Playing(best,turn,skip,deg?1+.06*brisk:(RATE[act+' '+kind]??1)*(1+.25*brisk));
  if(brisk){p.most=1.35-.25*brisk;if(deg)p.end=Math.min(best.time,best.peak()+(1-brisk)*best.time)}
  return p;
}

/**
 * Over a wall: gap how far he has to turn to face it, speed, d how far it is,
 * depth and high of the wall itself, all in metres.
 */
const WEAR=.13;
export function over(moves,pose,{gap,phase,speed,d,depth,high}){
  const kind=speed>3?'run':'walk',best=choose(moves.filter(m=>m.act==='vault'&&m.deg===(high<.63?55:high<.75?70:80)),pose,{act:'vault',kind,gap,phase});
  if(!best)return null;
  // He may come faster than the move was recorded: that is worn off in the first tenths of a second.
  const rate=clamp(speed/(kind==='run'?4:1.5),.9,1.15),more=clamp(speed-best.speed(.03)/best.rate*rate,-1,2.6);
  best.more=more;best.wall={near:d-best.move.edge-more*WEAR,deep:depth-.4,up:high-best.move.deg/100};best.rate=rate;return best;
}

/** A move under way: turned through as much as is asked for, at about his speed. */
class Playing{
  constructor(move,turn,t,rate){
    this.move=move;this.t=t;this.turn=turn;this.rate=rate;this.row=new Float32Array(WIDTH);this.now=new Float32Array(WIDTH);this.fit=1;this.act=move.act;
    this.head0=0;move.read(t,this.row);this.head0=this.act==='start'?this.row[YAW]+this.extra(this.row):0;this.v0=this.speed(t);this.v1=this.speed(move.time-.04);this.part=0;
  }
  speed(t){const h=1/FPS,a=Math.max(0,t-h),b=Math.min(this.move.time,t+h);return Math.hypot(this.move.value(X,b)-this.move.value(X,a),this.move.value(Z,b)-this.move.value(Z,a))/(b-a)*this.rate}
  /** Begin at this heading and speed. */
  /** heading: the way he really goes at this moment, which need not be the way he faces. */
  from(yaw,speed,heading=yaw){this.yaw0=yaw;this.slant=this.act==='start'?0:wrap(heading-yaw-this.course());this.s0=this.act==='start'?1:clamp(speed/Math.max(.2,this.v0),.55,1.5);this.fit=this.s0;return this}
  course(){const {move}=this,h=1/FPS;return Math.atan2(move.value(X,this.t+h)-move.value(X,this.t),move.value(Z,this.t+h)-move.value(Z,this.t))}
  /** Over one step before the end, so that the last one is a whole one. */
  get done(){return this.t+this.rate/50>=(this.end??this.move.time)}
  /** Metres still to go. */
  get reach(){const {move}=this;return Math.hypot(move.value(X,move.time)-move.value(X,this.t),move.value(Z,move.time)-move.value(Z,this.t))*Math.max(this.fit,.8)}
  extra(row){const k=this.move.turn;return Math.abs(k)>.1?row[YAW]*(this.turn/k-1):this.turn*clamp(this.t/.3)}
  /** What he had turned already in the pictures that are left out comes in little by little. */
  heading(row=this.row){return row[YAW]+this.extra(row)-(this.act==='start'?this.head0*(1-ramp(this.age??0,0,.24)):0)}
  /** Go on by dt towards a speed. Returns the velocity in the city. */
  step(dt,top,out){
    const {move}=this,a=this.move.read(this.t,this.now),x=a[X],z=a[Z];this.t=Math.min(move.time,this.t+dt*this.rate*(this.act==='start'?.55+.45*ramp((this.age??0)+dt/2,0,.09):1));const b=move.read(this.t,this.row);
    if(this.wall){this.age=(this.age??0)+dt;const v=(this.along(b[Z])-this.along(z))/Math.max(dt,1e-4)+this.more*Math.exp(-this.age/WEAR),y=this.yaw0+this.extra(b);out.x=Math.sin(y)*v;out.z=Math.cos(y)*v;return out}
    const way=move.turn?clamp(b[YAW]/move.turn):this.t/move.time,s1=this.act==='stop'?this.s0:clamp(top/Math.max(.2,this.v1),.6,this.most??1.35);
    this.fit=this.s0+(s1-this.s0)*way*way*(3-2*way);
    // The way was recorded in the city's axes at yaw 0; what he turns further turns the way too.
    const lost=clamp((this.age=(this.age??0)+dt)/.28),y=this.yaw0+this.extra(b)+this.slant*(1-lost*lost*(3-2*lost)),s=Math.sin(y),c=Math.cos(y),k=this.fit/Math.max(dt,1e-4),dx=(b[X]-x)*k,dz=(b[Z]-z)*k;
    out.x=dx*c+dz*s;out.z=dz*c-dx*s;return out;
  }
  /** The recorded way fitted to where this wall stands and how thick it is. */
  along(z){const {edge}=this.move,{near,deep}=this.wall;return z+near*ramp(z,0,edge)+deep*ramp(z,edge,edge+.5)}
  /** Metres to add over the wall, if it is higher or lower than the recorded one. */
  lift(){const {wall,move}=this;if(!wall)return 0;const z=this.row[Z];return wall.up*ramp(z,.2*move.edge,move.edge)*(1-ramp(z,move.edge+.35,move.edge+.95))}
  bears(i){return this.act==='vault'&&(this.row[DOWN]>>(2+i)&1)===1}
  phase(){const p=this.row[PHASE];return p-Math.floor(p)}
  down(i){return (this.row[DOWN]>>i&1)===1}
  /** The foot over its flat print: aside, ahead, high, pitch, heading. */
  foot(i,out,row=this.row){const o=FEET+5*i;for(let k=0;k<5;k++)out[k]=row[o+k];out[1]*=clamp(this.fit,.6,1.25);if(this.wall)out[2]+=this.wall.up*ramp(out[2]*100/this.move.deg,.25,.9);return out}
  /** Where in the air the foot is, 0 to 1, and where it will come down, seen from him now. */
  next(i,out){
    const {move}=this,n=Math.min(move.length-1,Math.round(this.t*FPS)),a=move.lift[i][n],b=move.land[i][n],last=Math.min(b,move.length-1),r=last*WIDTH,d=move.d;
    out.u=clamp((this.t*FPS-a)/Math.max(1,b-a));
    const y0=this.row[YAW],dx=(d[r+X]-this.row[X])*this.fit,dz=(d[r+Z]-this.row[Z])*this.fit,s0=Math.sin(-y0),c0=Math.cos(-y0),t=d[r+YAW]*(Math.abs(move.turn)>.1?this.turn/move.turn:1)-this.heading();
    const fx=d[r+FEET+5*i],fz=d[r+FEET+5*i+1]*clamp(this.fit,.6,1.25),s=Math.sin(t),c=Math.cos(t);
    out.x=dx*c0+dz*s0;out.z=dz*c0-dx*s0;out.fx=fx*c+fz*s;out.fz=fz*c-fx*s;return out;
  }
  joints(out,at){PARTS.forEach((_,j)=>{out[at[j]].fromArray(this.row,BODY+4*j).normalize()});return out}
  get hip(){return [this.row[HIP],this.row[HIP+1]+this.lift(),this.row[HIP+2]]}
}
/** Trunk, head and arms of the recorded run over one stride, 0 when the left foot lands. pace: metres a second. */
export class Carriage{
  constructor(moves,pose){
    this.loops=['jog','run','sprint'].map(k=>moves.find(m=>m.act==='loop'&&m.kind===k));this.at=PARTS.map(n=>pose.at[n]);
    this.row=new Float32Array(WIDTH);this.two=new Float32Array(WIDTH);
  }
  /** Blends them over the joints a, by weight. */
  over(a,phase,pace,weight){
    const p=phase-Math.floor(phase),n=pace<4.4?clamp((pace-2.6)/1.8):1+clamp((pace-4.8)/1.6),i=Math.min(1,Math.floor(n)),f=n-i,A=this.loops[i],B=this.loops[i+1];
    A.read(p*A.time,this.row);B.read(p*B.time,this.two);
    for(let j=0;j<UPPER;j++){const k=BODY+4*j;q0.fromArray(this.row,k).normalize().slerp(q1.fromArray(this.two,k).normalize(),f);a[this.at[j]].slerp(q0,weight*SHARE[j])}
  }
}
// Arms wholly, the twist of the trunk in part. Neck and head stay as they are: they are steadier.
const SHARE=PARTS.map(n=>/Neck|Head/.test(n)?0:/^[LR]_/.test(n)?1:.25),UPPER=PARTS.indexOf('L_Thigh'),q0=new Quaternion(),q1=new Quaternion();
