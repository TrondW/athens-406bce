// The boats that lie on the water by the shore and move with it, the few that
// are rowed about the harbours, and who is aboard of them and of the ships.
// The hulls are those of port-harbour.js; here is where each of them is at this
// moment, and the place on its deck of every man (living/folk-life.js draws
// them, living/boat-acts.js has what they do). Everything here is OURS: who sat
// in which boat nobody wrote down.
import {CatmullRomCurve3,DynamicDrawUsage,InstancedMesh,Matrix4,Euler,Vector3,Quaternion} from 'three/webgpu';
import {hullPlan} from '../city/ships.js';
import {portFleet} from '../geo/port-fleet.js';
import {coastDistance} from '../geo/attic-coast.js';
import {HAND,LOOM,OAR,SEAT,TILLER} from '../living/boat-acts.js';

const TAU=Math.PI*2,hash=(a,b=0)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)},mix=(a,b,k)=>a+(b-a)*k;
/** The seed a hull is built from. */
export const hullSeed=sail=>sail==='set'?.7:.3;
/** Ways of the rowed boats: closed, over water that is deep and free (test/boats-afloat.test.mjs). start: how far along, 0 to 1. */
export const ROUNDS=[
  {at:[[-6693,3848],[-6688.5,3824],[-6690,3797],[-6698,3776],[-6714,3769],[-6731,3774],[-6739,3790],[-6742,3810],[-6738,3828],[-6716,3833]],pace:1.12,start:.80}, // past the beach of Zea
  {round:[-6790,3822.5,40,16,2.85],pace:1.05,start:.1},
  {round:[-5898.97,3771.17,35.6,28.5,2.18],pace:1.1,start:.3},
  {round:[-7717.82,2924.02,66.8,25.5,2.42],pace:1.15,start:.2},{round:[-7788.23,2862.84,63.6,25,1.81],pace:1.08,start:.6},
  {round:[-3448.62,4114.61,52.9,29,1.62],pace:1.12,start:.4}];

// ---- who is aboard ----
const wool=[0x8d7a5a,0x6e543a,0x9a8f78,0x7a4a34,0x54616c,0xa69378,0x5d4a38,0x8f7a58,0x68705a,0x7b5a48];
const sailor=(n,more={})=>{const h=k=>hash(n,k);return {seed:2300+n*7.31,sex:'men',age:h(1)<.12?'elder':h(1)<.26?'youth':'adult',dress:'tunic',cloth:wool[Math.floor(h(2)*wool.length)],border:0x3d2f22,pattern:0,bare:h(3)<.45,shod:false,wears:h(4)<.30?['pilos']:[],...more}};
/** Whoever holds an oar, a loom or a line has the measures it was made for. */
const fitted=(n,more={})=>sailor(n,{tall:HAND,...more});
const man=(act,x,z,yaw,who,things=[],more={})=>({act,x,z,yaw,who,things,sit:/^(sit|row|mend|helmSit)/.test(act),...more});
const steersman=(plan,n,sit=false,side=-1)=>{ // where his hand comes to the loom
  const [hx,hy,hz]=sit?LOOM.sit:LOOM.stand,[lx,ly,lz]=plan.loom,[fx,fy,fz]=plan.foot,z0=lz-.1,deck=plan.deck(z0).y,k=Math.max(0,Math.min(1,(deck+(hy+TILLER[1])*HAND-ly)/(fy-ly)));
  return man(sit?'helmSit':'helm',side*(mix(lx,fx,k)+(hx+TILLER[0])*HAND),mix(lz,fz,k)-(hz+TILLER[2])*HAND,0,fitted(n,{age:'adult'}),sit?['tiller','crate']:['tiller'],{loom:true});
};
const hauler=(plan,z,side,n)=>man('haul',side*(plan.deck(z).w-.40),z,side*Math.PI/2,fitted(n),['handline','coil'],{rail:true});
/** On the roof of the deck house of a merchantman, the legs over its edge. */
const roof=(plan,side,z,act,n)=>man(act,side*(plan.B*.22+.02),-plan.L*.3+z,side*Math.PI/2,sailor(n),[],{up:plan.deck(-plan.L*.3).y+.9-plan.deck(-plan.L*.3+z).y-SEAT[act]*.97,over:true});

/** Who is in a boat that lies at anchor. n: a number of its own. */
export function boatCrew(plan,sail,n){
  const h=hash(n,17),s=hash(n,18)<.5?-1:1;
  if(sail==='set')return h<.25?[]:h<.7?[steersman(plan,n),hauler(plan,-.75,s,n+400)]:[man('sit',s*.22,-1.0,-s*1.35,sailor(n),['crateTall'])];
  if(h<.34)return [];
  if(h<.56)return [man('mend',-s*.34,.25,s*Math.PI/2,sailor(n),['lapnet','crate','needle','basket'])];
  if(h<.68)return [man('mend',0,.75,Math.PI,sailor(n),['lapnet','crate','needle']),man('sitLean',.08,-1.05,0,sailor(n+400,{age:'elder'}),['crateTall'])];
  if(h<.82)return [hauler(plan,.65,s,n),...(hash(n,19)<.5?[man('sitLean',-.05*s,-1.25,.25*s,sailor(n+400,{age:'youth'}),['crateTall'])]:[])];
  if(h<.93)return [man('sitTalk',.05,.80,Math.PI,sailor(n),['crateTall']),man('sit',-.05,-.52,0,sailor(n+400),['crateTall'])];
  return [man('sleep',.12*s,-.1,0,sailor(n,{wears:[]}))];
}
export function merchantCrew(plan,n){
  const h=k=>hash(n,k),s=h(18)<.5?-1:1,out=[];
  if(h(20)<.75)out.push(hauler(plan,plan.zMax-1.5,s,n));
  if(h(21)<.55)out.push(roof(plan,-s,.5,h(22)<.5?'sit':'sitClasp',n+400));
  if(h(23)<.5)out.push(man('sweep',s*(plan.deck(-1).w-1.05),-1.6,0,sailor(n+800),['broom']));
  if(h(24)<.6||!out.length)out.push(man(h(25)<.5?'folded':'standR',-s*(plan.deck(2).w-.75),2.2,-s*(1.2+.5*h(26)),sailor(n+1200,{bare:false})));
  return out;
}
export function triremeCrew(plan,n){
  const h=k=>hash(n,k),s=h(18)<.5?-1:1,out=[man('lean',.3*s,plan.zMin+1.2,s*(.6+h(21)),sailor(n,{age:'elder',dress:'himation',bare:false,wears:[]}),['staff'])];
  if(h(22)<.6)out.push(man('sweep',.35,-3.6,0,sailor(n+400),['broom']));
  if(h(23)<.55)out.push(man('groundTalk',-.45,4.2,Math.PI*.9,sailor(n+800)),man('groundKnees',.35,2.75,.1,sailor(n+1200)));
  return out;
}
/** A warship under oars that has been to Arginousai: the men who are not below. */
export function warCrew(plan,n){
  const rest=['groundHug','groundKnees','groundFold','groundChin','groundLean','groundKnees','groundHug'],out=[steersman(plan,n)];
  out.push(man('folded',.55,plan.zMin+2.0,.1,sailor(n+800,{age:'adult',dress:'himation',bare:false,wears:[],cloth:0x5b2333,shod:true})));
  out.push(man('pipes',0,-6.6,Math.PI,sailor(n+1200,{age:'youth',bare:false,wears:[]}),['pipes']));
  out.push(man('point',.2,plan.zMax-1.0,.05,sailor(n+1600,{age:'adult',bare:false})));
  rest.forEach((act,i)=>out.push(man(act,(i%2?-1:1)*(.62+.3*hash(n+i,3)),-4.2+1.75*i+.5*hash(n+i,4),(i%2?1:-1)*(.3+1.1*hash(n+i,5)),sailor(n+2000+i*31))));
  return out;
}

// ---- where each of them is ----
const E=new Euler(0,0,0,'YXZ'),Q=new Quaternion(),P=new Vector3(),ONE=new Vector3(1,1,1);
/** Puts the men of a hull where its deck is: p {x,y,z,yaw,pitch,roll}. They stand upright, the deck tips under them. */
export function carry(p,seats){
  const cr=Math.cos(p.roll),sr=Math.sin(p.roll),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch),cy=Math.cos(p.yaw),sy=Math.sin(p.yaw);
  for(const s of seats){
    const {x,y,z}=s.on,a=x*cr-y*sr,b=x*sr+y*cr,c=b*cp-z*sp,d=b*sp+z*cp;s.x=p.x+a*cy+d*sy;s.y=p.y+c;s.z=p.z-a*sy+d*cy;s.yaw=p.yaw+s.on.yaw;
  }
}
const seatsOf=(plan,crew)=>crew.map(m=>({x:0,y:0,z:0,yaw:0,man:m,on:{x:m.x,y:plan.deck(m.z).y+(m.up??0),z:m.z,yaw:m.yaw}}));
const plans=new Map(),planOf=(type,seed)=>{const k=type+seed;if(!plans.has(k))plans.set(k,hullPlan(type,seed));return plans.get(k)};

/** A closed way in equal steps: [x, z, yaw] every metre or so. */
function way({at,round}){
  const pts=at??Array.from({length:14},(_,i)=>{const [cx,cz,a,b,r]=round,t=TAU*i/14,u=a*Math.cos(t),v=b*Math.sin(t);return [cx+u*Math.cos(r)+v*Math.sin(r),cz-u*Math.sin(r)+v*Math.cos(r)]});
  const c=new CatmullRomCurve3(pts.map(([x,z])=>new Vector3(x,0,z)),true,'centripetal');c.arcLengthDivisions=600;const long=c.getLength(),n=Math.round(long),X=new Float64Array(n+1),Z=new Float64Array(n+1),A=new Float64Array(n+1);
  for(let i=0;i<=n;i++){c.getPointAt((i%n)/n,P);X[i]=P.x;Z[i]=P.z}
  // Nine metres of boat do not take a corner: every place is the middle of fifteen metres of the way, twice.
  for(let k=0;k<2;k++)for(const V of [X,Z]){const old=V.slice();for(let i=0;i<=n;i++){let s=0;for(let j=-7;j<=7;j++)s+=old[((i+j)%n+n)%n];V[i]=s/15}}
  for(let i=0;i<=n;i++){const p=((i-1)%n+n)%n,q=(i+1)%n;let a=Math.atan2(X[q]-X[p],Z[q]-Z[p]);if(i)a=A[i-1]+Math.atan2(Math.sin(a-A[i-1]),Math.cos(a-A[i-1]));A[i]=a}
  return {long,at(s,o){s=((s/long)%1+1)%1*n;const i=Math.min(n-1,Math.floor(s)),k=s-i;o.x=mix(X[i],X[i+1],k);o.z=mix(Z[i],Z[i+1],k);o.yaw=mix(A[i],A[i+1],k);return o}};
}

/** Ships that port-model.js built by itself: {type,x,z,yaw,L,B}. They have to be here before anybody asks for the people. */
export const berths=[];

export class Afloat{
  constructor(){
    this.t=0;this.last=null;this.boats=[];this.still=[];this.hulls=[];this.meshes=[];this.hidden=false;this.swimmer=null;this.moored=0;let n=0;
    for(const [i,v] of portFleet().entries()){
      const sail=v.sail,seed=hullSeed(sail),out=-coastDistance(...v.at),plan=planOf(v.type,seed);n=i+1;
      if(v.type==='boat'){this.boats.push({key:'boat-'+sail,sail,home:v.at,yaw:v.yaw,i,seats:out<150?seatsOf(plan,boatCrew(plan,sail,n)):[],pose:{x:v.at[0],y:0,z:v.at[1],yaw:v.yaw,pitch:0,roll:0},plan});continue}
      this.hulls.push({pose:stillAt(v,i),box:box(plan)});
      // Of the big ships only those that somebody ashore can see into.
      if(out>(v.type==='merchant'?95:75)||hash(n,40)<.35)continue;
      const seats=seatsOf(plan,(v.type==='merchant'?merchantCrew:triremeCrew)(plan,n));carry(stillAt(v,i),seats);this.still.push(...seats);
    }
    const plan=planOf('boat',.3);
    this.rowed=ROUNDS.map((r,i)=>{const w=way(r),b={key:'boat-none',sail:'none',i:500+i,way:w,s:r.start*w.long,pace:r.pace,go:1,u:i*.37%1,pose:{x:0,y:0,z:0,yaw:0,pitch:0,roll:0},plan,seats:seatsOf(plan,[man('row',0,ROWER,Math.PI,fitted(3000+i*13,{age:'adult',wears:i%3===1?['pilos']:[]}),['oarR','oarL','thwart']),steersman(plan,3300+i*13,true)])};b.seats[0].time=0;return b});
    this.boats.push(...this.rowed);for(const b of this.boats){b.box=box(b.plan);this.hulls.push(b);this._place(b,0)}
  }
  _moor(){
    for(const v of berths.splice(0)){const i=this.moored++;
      const plan=hullPlan(v.type,0,{L:v.L,B:v.B});this.hulls.push({pose:{x:v.x,z:v.z,yaw:v.yaw},box:box(plan)});
      const seats=seatsOf(plan,(v.type==='merchant'?merchantCrew:triremeCrew)(plan,700+i));carry({x:v.x,y:0,z:v.z,yaw:v.yaw,pitch:0,roll:0},seats);this.still.push(...seats);
    }
  }
  /** Everybody aboard, for folk-life.js: {from, act, who, things ...}. */
  get people(){this._moor();return [...this.boats.flatMap(b=>b.seats),...this.still].map(s=>residentOf(s,this))}
  /** The hulls that move, drawn together. make(sail): parts of the hull from port-kit.js. */
  draw(make,colours){
    for(const sail of ['none','set']){
      const list=this.boats.filter(b=>b.sail===sail);
      for(const p of make(sail)){
        const m=new InstancedMesh(p.geometry,p.material,list.length);m.name=`port:boat-${sail}:${p.key}`;m.instanceMatrix.setUsage(DynamicDrawUsage);m.frustumCulled=false;m.castShadow=m.userData.castShadow=false;m.receiveShadow=true;m.userData.boats=list;
        list.forEach((b,i)=>m.setColorAt(i,colours[(b.i*7)%colours.length]));m.userData.hues=m.instanceColor.array.slice();this.meshes.push(m);
      }
    }
    return this.meshes;
  }
  _place(b,dt){
    const t=this.t,i=b.i,p=b.pose,eye=this.swimmer;
    if(b.way){
      // Somebody in the water before his bows: he rests on his oars until there is room.
      let room=1;if(eye){const s=Math.sin(p.yaw),c=Math.cos(p.yaw),dx=eye.x-p.x,dz=eye.z-p.z,on=dx*s+dz*c,off=Math.abs(dx*c-dz*s);if(on>-4.5&&on<11&&off<4.6)room=0}
      b.go+=(room-b.go)*(1-Math.exp(-(room?.7:1.5)*dt));if(!room&&b.go<.02)b.go=0;
      const out=b.u>.52&&b.u<.94;b.u=(b.u+dt/OAR.seconds*(!room&&b.go<.35?out?0:.45:Math.max(.45,b.go)))%1;
      b.s+=b.pace*b.go*(1+.20*Math.sin(TAU*(b.u-.14)))*dt;b.way.at(b.s,p);b.seats[0].time=b.u*OAR.seconds;
      p.y=.012*Math.sin(.83*t+1.7*i);p.roll=.010*Math.sin(.97*t+2.3*i);p.pitch=.007*b.go*Math.sin(TAU*(b.u-.1))+.004*Math.sin(.71*t);
    }else{
      p.yaw=b.yaw+.022*Math.sin(.19*t+1.3*i);p.x=b.home[0]+.09*Math.sin(.23*t+i);p.z=b.home[1]+.09*Math.sin(.21*t+2*i);
      p.y=.016*Math.sin(.83*t+1.7*i)+.008*Math.sin(1.37*t+i);p.roll=.020*Math.sin(.97*t+2.3*i)+.007*Math.sin(1.9*t+i);p.pitch=.007*Math.sin(.71*t+i);
    }
    carry(p,b.seats);
  }
  /** Once a frame, before the people are drawn. eye: the visitor, in the city's own coordinates. */
  update(time,eye,reach=700){
    const dt=this.last===null?0:Math.min(.1,Math.max(0,time-this.last));this.last=time;this.t+=dt;
    this.hidden=!!this.meshes.length&&this.meshes[0].layers.mask===0;
    for(const m of this.meshes)m.userData.n=0;
    for(const b of this.boats){
      const d=Math.hypot(b.pose.x-eye.x,b.pose.z-eye.z);b.near=d<reach;
      if(b.way||d<260)this._place(b,dt);
      if(!b.near)continue;const p=b.pose;let made=false;
      for(const m of this.meshes)if(m.userData.boats[0]?.sail===b.sail){
        if(!made){M.compose(P.set(p.x,p.y,p.z),Q.setFromEuler(E.set(p.pitch,p.yaw,p.roll)),ONE);made=true}
        const n=m.userData.n++,j=b.slot??=m.userData.boats.indexOf(b);m.setMatrixAt(n,M);const c=m.instanceColor.array,h=m.userData.hues;c[3*n]=h[3*j];c[3*n+1]=h[3*j+1];c[3*n+2]=h[3*j+2];
      }
    }
    for(const m of this.meshes){m.count=m.userData.n;m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;if(m.userData.was!==m.count){m.userData.was=m.count;m.instanceColor.needsUpdate=true}}
  }
  /** Hulls are solid for a swimmer, the rowed ones too. eye: where he is; whoever is ashore or on a deck is nobody's concern. */
  solid(eye){
    const out=this._solid??=[];if(this._asked===this.t&&this.swimmer)return out;
    this._asked=this.t;this.swimmer=eye&&eye.y<1.9?eye:null;out.length=0;if(!this.swimmer)return out;
    for(const h of this.hulls){
      const p=h.pose,far=Math.abs(p.x-eye.x)+Math.abs(p.z-eye.z);if(far>40)continue;
      const o=h.box;o.cx=p.x;o.cz=p.z;o.cosR=Math.cos(p.yaw);o.sinR=Math.sin(p.yaw);out.push(o);
    }
    return out;
  }
}
const box=({L,B,D,T})=>({kind:'obb',cx:0,cz:0,cosR:1,sinR:0,halfW:B*.49,halfD:L*.46,minY:-3,maxY:Math.min(2,D-T+.3),tag:'port:boat',name:null,isPassable:null,blocksCamera:false,_stamp:0});
const M=new Matrix4();
/** Metres before the middle of the boat where the rower sits. */
export const ROWER=.55;
/**
 * The men of a warship that somebody else moves: go(pose, time) puts them on it, board(life) lets the town draw them.
 * While they are in the town its hull is solid for a swimmer. free(eye): nobody is in the water before its ram or under its oars.
 */
export function aboard(type,seed,n){
  const plan=planOf(type,seed),seats=seatsOf(plan,warCrew(plan,n)),fleet={t:0,hidden:false},list=seats.map(s=>residentOf(s,fleet)),hull={pose:{x:0,z:0,yaw:0},box:box(plan)},p=hull.pose;let life=null;
  return {seats,hull,go(pose,t){fleet.t=t;p.x=pose.x;p.z=pose.z;p.yaw=pose.yaw;carry(pose,seats)},
    free(eye){const s=Math.sin(p.yaw),c=Math.cos(p.yaw),dx=eye.x-p.x,dz=eye.z-p.z,on=dx*s+dz*c;return !(eye.y<1.2&&on>-plan.L*.46&&on<plan.L*.5+12&&Math.abs(dx*c-dz*s)<plan.B/2+3)},
    board(town){if(!life&&town?.board){(life=town).board(list);afloat().hulls.push(hull)}},
    leave(){if(!life)return;life.leave(list);life=null;const h=afloat().hulls,i=h.indexOf(hull);if(i>=0)h.splice(i,1)}};
}
/** How a hull of the standing fleet lies: port-harbour.js puts it there. */
export const stillAt=({at:[x,z],yaw},i)=>({x,y:.02*Math.sin(i),z,yaw,pitch:0,roll:.012*Math.sin(i*3)});
/** One of them as folk-life.js wants him. fleet {t, hidden}: whose clock he keeps. */
export const residentOf=(s,fleet)=>({x:s.x,y:s.y,z:s.z,yaw:s.yaw,from:s,act:s.man.act,sit:s.man.sit,far:330,who:s.man.who,things:s.man.things,fleet});

let fleet=null;
export const afloat=()=>fleet??=new Afloat();
