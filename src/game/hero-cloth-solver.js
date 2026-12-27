// The cloth on him, moved: position based dynamics in small steps on a coarse net of threads (one to two thousand
// points; what is finer hangs on it, hero-loom.js). The inner loops are C (pipeline/cloth/hero-solver.c, 13 kB of
// WebAssembly); here is who carries what, which limb a point can meet, how he goes from one way of wearing to the next.
// No three.js, and nothing is allocated in step().
//
//   await solverCode()          before the first cloth
//   const s=new ClothSolver(garment, limbs, {bend, …}, plates)   garment: hero-loom.js; limbs: limbTables(); plates: plates()
//   s.step(dt, motion, pose)    dt: the time of this picture, 0 to .1; cut into steps of 1/420 s, longer ones far off (coarse)
//   s.P                         the points in the space of root, four numbers each;   s.picture(): the net with its edges
//   s.under(other, on)          another cloth lies over this one and holds it in, in every way of wearing and between them
//
// All in his own space (root): metres of the body of height 1, so that a walk at even speed is only wind. What he gives
// to the cloth is his acceleration, his turning, the air, his weight, his limbs and the skin of his trunk.
//
// Kinds of point (rules() in pipeline/cloth/hero_fit.py): stray 0 goes with the skin (under the belt, beside the neck);
// a small stray may lag and slide so far (chest, sleeve); 1000 is free and only the threads hold it (skirt, mantle).
import {at as addressOf} from '../core/address.js';
/** Radius of a limb round its axis, by height and side, measured on the body that he has. */
export class Limb{
  constructor(name,O,E,{from=-.1,to=1.1,rows=14}={}){
    const d=[E[0]-O[0],E[1]-O[1],E[2]-O[2]],L=Math.hypot(...d);this.name=name;this.L=L;this.O0=O;this.A0=d.map(v=>v/L);this.from=from;this.span=to-from;this.rows=rows;
    // Two directions across: forward and to the left as far as the axis allows.
    const a=this.A0,k=a[2],f=[-k*a[0],-k*a[1],1-k*a[2]],n=Math.hypot(...f);this.F0=f.map(v=>v/n);const F=this.F0;this.S0=[F[1]*a[2]-F[2]*a[1],F[2]*a[0]-F[0]*a[2],F[0]*a[1]-F[1]*a[0]];
    this.table=new Float64Array(rows*17);this.top=0;this.now=new Float64Array(12);this.old=new Float64Array(12);this.at=new Float64Array(12);this.fresh=true;
  }
  add(x,y,z){
    const o=this.O0,a=this.A0,f=this.F0,s=this.S0,dx=x-o[0],dy=y-o[1],dz=z-o[2],t=((dx*a[0]+dy*a[1]+dz*a[2])/this.L-this.from)/this.span*(this.rows-1),u=dx*f[0]+dy*f[1]+dz*f[2],v=dx*s[0]+dy*s[1]+dz*s[2],r=Math.hypot(u,v);
    if(t<-.5||t>this.rows-.5||r<1e-4)return;const g=side(u,v),i0=Math.max(0,Math.floor(t)),j0=Math.floor(g);
    for(const i of [i0,Math.min(this.rows-1,i0+1)])for(const j of [j0,(j0+1)%16])this.table[i*17+j]=Math.max(this.table[i*17+j],r);
  }
  close(){
    const T=this.table,n=this.rows,lie=/Thigh/.test(this.name);
    for(let pass=0;pass<40;pass++){let holes=0;for(let i=0;i<n;i++)for(let j=0;j<16;j++)if(!T[i*17+j]){let s=0,k=0;for(const [a,b] of [[i,(j+1)%16],[i,(j+15)%16],[i-1,j],[i+1,j]])if(a>=0&&a<n&&T[a*17+b]>0){s+=T[a*17+b];k++}if(k)T[i*17+j]=-s/k;else holes++}for(let q=0;q<T.length;q++)T[q]=Math.abs(T[q]);if(!holes)break}
    // The ends run out, so that a thread which comes in over the end of a limb is not struck.
    for(const [i,k] of this.ends??[])for(let j=0;j<16;j++)T[i*17+j]*=i<3&&lie&&j>4&&j<12?1-(1-k)*.1:k;
    this.top=0;for(let i=0;i<n;i++){T[i*17+16]=T[i*17];for(let j=0;j<17;j++)this.top=Math.max(this.top,T[i*17+j])}
  }
  /** Frame now: origin, axis, forward, side, from the turning q (x,y,z,w) of the joint since rest and its place p. */
  set(m,px,py,pz,ox,oy,oz){ // m: nine numbers, row by row
    const w=this.now;if(!this.fresh)this.old.set(w);const o=this.O0,dx=o[0]-ox,dy=o[1]-oy,dz=o[2]-oz;
    w[0]=m[0]*dx+m[1]*dy+m[2]*dz+px;w[1]=m[3]*dx+m[4]*dy+m[5]*dz+py;w[2]=m[6]*dx+m[7]*dy+m[8]*dz+pz;turn(m,this.A0,w,3);turn(m,this.F0,w,6);turn(m,this.S0,w,9);
    if(this.fresh){this.old.set(w);this.fresh=false}
  }
  blend(k){const a=this.old,b=this.now,w=this.at;for(let i=0;i<12;i++)w[i]=a[i]+(b[i]-a[i])*k}
  /** How far (x,y,z) is outside the skin, in the frame `at`; 9 beyond its ends. */
  gap(x,y,z){
    const w=this.at,dx=x-w[0],dy=y-w[1],dz=z-w[2],h=dx*w[3]+dy*w[4]+dz*w[5],t=(h/this.L-this.from)/this.span*(this.rows-1);if(t<0||t>=this.rows-1)return 9;
    const u=dx*w[6]+dy*w[7]+dz*w[8],v=dx*w[9]+dy*w[10]+dz*w[11],r=Math.sqrt(u*u+v*v);return r-this.radius(t,side(u,v));
  }
  radius(t,g){const i=t|0,j=g|0,a=t-i,b=g-j,T=this.table,k=i*17+j;return (T[k]*(1-b)+T[k+1]*b)*(1-a)+(T[k+17]*(1-b)+T[k+18]*b)*a}
}
// Side of a limb as a number 0..16 without a circle: 0 front, 4 left.
function side(u,v){const s=Math.abs(u)+Math.abs(v);if(s<1e-9)return 0;const q=v/s;return 4*(u>=0?(v>=0?q:4+q):2-q)%16}
function turn(m,a,out,at){out[at]=m[0]*a[0]+m[1]*a[1]+m[2]*a[2];out[at+1]=m[3]*a[0]+m[4]*a[1]+m[5]*a[2];out[at+2]=m[6]*a[0]+m[7]*a[1]+m[8]*a[2]}

/** Something made in steps, in one go. */
export function atOnce(steps){for(;;){const r=steps.next();if(r.done)return r.value}}
/** The limbs that cloth may lie on. position/joint/weight: the skin at rest with four joints each; names[j], place(name). In small steps, for whoever makes him while the game runs. */
export function* limbTables(position,joint,weight,full,names,place){
  const P=n=>place(n),mid=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),pel=P('Pelvis'),sp=P('Spine2');
  const list=[new Limb('Pelvis',[pel[0],pel[1]+.22,pel[2]],[pel[0],pel[1]-.14,pel[2]],{from:0,to:1,rows:12})];list[0].ends=[[11,.45],[10,.75]];list[0].of=/^(Pelvis|Spine)$/;list[0].least=.45;
  for(const s of ['L','R']){
    const hip=P(s+'_Thigh'),knee=P(s+'_Calf'),foot=P(s+'_Foot'),arm=P(s+'_UpperArm'),elbow=P(s+'_Forearm'),hand=P(s+'_Hand');
    list.push(Object.assign(new Limb(s+'_Thigh',hip,knee,{from:-.02,to:1.15}),{of:RegExp(`^${s}_(Thigh|hip|knee)$`),least:.5,ends:[[0,.55],[1,.85],[2,1],[12,.95],[13,.55]]}),Object.assign(new Limb(s+'_Calf',knee,foot,{from:-.10,to:1.0,rows:10}),{of:RegExp(`^${s}_(Calf|knee|ankle)$`),least:.5,ends:[[0,.85]]}));
    list.push(Object.assign(new Limb(s+'_UpperArm',arm,elbow,{from:0,to:1.10,rows:8}),{of:RegExp(`^${s}_(UpperArm|up0|up1|elbow)$`),least:.5}),Object.assign(new Limb(s+'_Forearm',elbow,mid(elbow,hand,1.35),{from:-.10,to:1.05,rows:8}),{of:RegExp(`^${s}_(Forearm|turn0|turn1|wrist|elbow|Hand)$`),least:.5,ends:[[7,.4]]}));
  }
  for(const l of list){
    const mine=names.map(n=>l.of.test(n)),lie=/^(L|R)_(Thigh|Calf)$/.test(l.name);
    for(let i=0,n=position.length/3;i<n;i++){let w=0;for(let c=0;c<4;c++)if(mine[joint[4*i+c]])w+=weight[4*i+c]/full;if(w>=l.least)l.add(position[3*i],position[3*i+1],position[3*i+2])}
    l.close();yield;
  }
  return list;
}

/** From point i of the drape to the axis of a limb, as it stands in the drape. */
function far(l,c,i){const w=l.at,dx=c[3*i]-w[0],dy=c[3*i+1]-w[1],dz=c[3*i+2]-w[2],t=Math.max(0,Math.min(l.L,dx*w[3]+dy*w[4]+dz*w[5]));return Math.hypot(dx-t*w[3],dy-t*w[4],dz-t*w[5])-.08}

/** How much of a cloth lies near a place, 0 to 1: whole within 5 cm, nothing from 10 on. What counts as covered lies closer to his skin and is drawn farther in. The map that says what lies over a thread is seen from his middle; on a
 *  seat it takes a mantle that hangs beside him or lies rolled at his hips for one on his thigh. P: its threads; k: how much it counts. */
const NEAR=.10,cells=new Map();
function close(P,k){
  const at=(x,y,z)=>((Math.floor(x/NEAR)+64)*128+Math.floor(y/NEAR)+64)*128+Math.floor(z/NEAR)+64;for(const l of cells.values())l.length=0;
  for(let i=0;i<P.length;i+=4){const q=at(P[i],P[i+1],P[i+2]);let l=cells.get(q);if(!l)cells.set(q,l=[]);l.push(i)}
  return (Q,o)=>{let d=NEAR*NEAR;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){const l=cells.get(at(Q[o]+a*NEAR,Q[o+1]+b*NEAR,Q[o+2]+c*NEAR));if(l)for(const i of l)d=Math.min(d,(P[i]-Q[o])**2+(P[i+1]-Q[o+1])**2+(P[i+2]-Q[o+2])**2)}return 1-k*(1-ease((NEAR-Math.sqrt(d))/.05))};
}

// ---- the skin of the trunk ----
/** Joints as four columns each (from rest to now), for the C part. names: of a mesh or a cloth; helpers (hero-hands.js) are bones of root. */
export function columns(names,used,pose,root){
  const a=pose.list[pose.at.L_UpperArm],e=pose.list[pose.at.L_Forearm],k=Math.hypot(e.P0.x-a.P0.x,e.P0.y-a.P0.y,e.P0.z-a.P0.z)/Math.hypot(e.p0.x,e.p0.y,e.p0.z); // the kit's own measure to metres
  const find=n=>{let b=null;root?.traverse(o=>{if(o.isBone&&o.name===n)b=o});return b},list=used.map(j=>{
    const own=pose.list[pose.at[names[j]]];if(own)return {j,b:own};const o=find(names[j]),up=o?.parent&&pose.list[pose.at[o.parent.name.replace(/^Bip01_/,'')]];if(!o||!up)throw Error('No joint '+names[j]);
    const p=turnBy(up.Q0,k*o.position.x,k*o.position.y,k*o.position.z);return {j,b:{Q:{},Q0:up.Q0,P:{},P0:{x:up.P0.x+p[0],y:up.P0.y+p[1],z:up.P0.z+p[2]}},o,up}});
  return out=>{for(const {j,b,o,up} of list){if(o){times(up.Q,o.quaternion,b.Q);const p=turnBy(up.Q,k*o.position.x,k*o.position.y,k*o.position.z);b.P.x=up.P.x+p[0];b.P.y=up.P.y+p[1];b.P.z=up.P.z+p[2]}since(b,out,16*j)}return out};
}
const V3=[0,0,0];
function turnBy(q,x,y,z){const tx=2*(q.y*z-q.z*y),ty=2*(q.z*x-q.x*z),tz=2*(q.x*y-q.y*x);V3[0]=x+q.w*tx+q.y*tz-q.z*ty;V3[1]=y+q.w*ty+q.z*tx-q.x*tz;V3[2]=z+q.w*tz+q.x*ty-q.y*tx;return V3}
function times(a,b,o){o.x=a.w*b.x+a.x*b.w+a.y*b.z-a.z*b.y;o.y=a.w*b.y-a.x*b.z+a.y*b.w+a.z*b.x;o.z=a.w*b.z+a.x*b.y-a.y*b.x+a.z*b.w;o.w=a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z}
// Turning since rest, Q·Q0⁻¹, and the way: p ↦ R(p−P0)+P, by columns.
function since(b,out,o){
  const a=b.Q,c=b.Q0,cx=-c.x,cy=-c.y,cz=-c.z,cw=c.w,x=a.w*cx+a.x*cw+a.y*cz-a.z*cy,y=a.w*cy-a.x*cz+a.y*cw+a.z*cx,z=a.w*cz+a.x*cy-a.y*cx+a.z*cw,w=a.w*cw-a.x*cx-a.y*cy-a.z*cz;
  const xx=2*x*x,yy=2*y*y,zz=2*z*z,xy=2*x*y,xz=2*x*z,yz=2*y*z,wx=2*w*x,wy=2*w*y,wz=2*w*z,p=b.P0,q=b.P;
  out[o]=1-yy-zz;out[o+1]=xy+wz;out[o+2]=xz-wy;out[o+4]=xy-wz;out[o+5]=1-xx-zz;out[o+6]=yz+wx;out[o+8]=xz+wy;out[o+9]=yz-wx;out[o+10]=1-xx-yy;
  for(let r=0;r<3;r++)out[o+12+r]=(r===0?q.x:r===1?q.y:q.z)-out[o+r]*p.x-out[o+4+r]*p.y-out[o+8+r]*p.z;
}
/** Twelve numbers by rows, as the drapes keep a stance, to columns. */
export const byColumns=(rows,out,o)=>{for(let r=0;r<3;r++)for(let k=0;k<4;k++)out[o+4*k+r]=rows[4*r+k]};

/** Small plates over trunk, shoulders and the upper half of the upper arms, so many centimetres apart, with their neighbours. Over
 *  the shoulders, where the skin is round and moves most, they lie closer. ids: the points of the skin that they are. In small steps as well. */
export function* plates(position,normal,joint,weight,full,names,wide=.036){
  const far=wide,at=[],ids=[],cell=new Map(),key=(x,y,z)=>Math.floor(x/far)+','+Math.floor(y/far)+','+Math.floor(z/far),skip=/Head|Neck|Finger|Hand|Forearm|Calf|Foot|Toe|turn|wrist|elbow|knee|ankle|bend|ball|Thigh/,seat=/Head|Neck|Finger|Hand|Forearm|Calf|Foot|Toe|knee|ankle|ball/;
  for(let i=0,n=position.length/3;i<n;i++){
    if(i%4096===4095)yield;const x=position[3*i],y=position[3*i+1],z=position[3*i+2];
    // His seat is part of the trunk, though it goes half with the thighs: bent, it stands out where neither the hips nor a thigh know of it.
    const behind=z<-.02&&y<.97;if(y<(behind?.78:.90)||y>1.56)continue;let off=0;for(let c=0;c<4;c++)if((behind?seat:skip).test(names[joint[4*i+c]]))off+=weight[4*i+c]/full;if(off>(y>1.44?.75:.35))continue;const own=behind?.024:y>1.24&&Math.abs(x)>.05||y>1.14&&Math.abs(x)>.19?.024:far,least=own*own;
    let near=false;for(let a=-1;a<2&&!near;a++)for(let b=-1;b<2&&!near;b++)for(let c=-1;c<2&&!near;c++)for(const k of cell.get((Math.floor(x/far)+a)+','+(Math.floor(y/far)+b)+','+(Math.floor(z/far)+c))??[]){if((at[3*k]-x)**2+(at[3*k+1]-y)**2+(at[3*k+2]-z)**2<least){near=true;break}}
    if(near)continue;const k=ids.length,q=key(x,y,z);ids.push(i);at.push(x,y,z);if(!cell.has(q))cell.set(q,[]);cell.get(q).push(k);
  }
  const n=ids.length,next=new Uint16Array(8*n),used=new Set(),J=new Uint8Array(4*n),W=new Float32Array(4*n),P=new Float32Array(4*n),N=new Float32Array(4*n);
  for(let k=0;k<n;k++){
    if(k%64===63)yield;const i=ids[k];for(let c=0;c<3;c++){P[4*k+c]=position[3*i+c];N[4*k+c]=normal[3*i+c]}let s=0;for(let c=0;c<4;c++)s+=weight[4*i+c];for(let c=0;c<4;c++){const w=weight[4*i+c]/s;W[4*k+c]=w;J[4*k+c]=joint[4*i+c];if(w)used.add(joint[4*i+c])}
    const d=[];for(let j=0;j<n;j++)if(j!==k&&normal[3*i]*normal[3*ids[j]]+normal[3*i+1]*normal[3*ids[j]+1]+normal[3*i+2]*normal[3*ids[j]+2]>-.3)d.push([(at[3*j]-at[3*k])**2+(at[3*j+1]-at[3*k+1])**2+(at[3*j+2]-at[3*k+2])**2,j]);d.sort((a,b)=>a[0]-b[0]);for(let c=0;c<8;c++)next[8*k+c]=d[c]?.[1]??k;
  }
  return {n,ids,at:P,out:N,joints:J,weights:W,next,names,used:[...used]};
}

// After he has lain: so long, in seconds, is the skirt led, and so much of its way it goes in a second (e⁻ˣ is left).
const LED=1.1,LEADS=4;
const STEP=[1/420,1/300,1/170],ease=k=>{const t=k<0?0:k>1?1:k;return t*t*(3-2*t)};
/** How far each control is moved in from where it hung, below 0 out: never thinner than the breath in his chest. */
export function standoff(g){return Float64Array.from(g.gap,(d,i)=>{const x=Math.abs(g.rest[3*i]),y=g.rest[3*i+1];return y>1.06&&x<.30?-Math.max(0,.012-d):0})}

// The parts of struct Cloth in hero-solver.c, in its order: p a place in memory, i a whole number, f a number, 4 four numbers, v four at a round place.
const FIELDS='n i,P p,Q p,V p,A p,T p,O p,N p,lift p,stray p,calm p,length p,weight p,live i,near i,free i,fixed i,liveIds p,nearIds p,freeIds p,fixedIds p,firm i,links i,link p,tethers i,tether p,line p,lineWas p,slack f,limbs i,limb p,around p,part p,front p,loose p,plates i,plateAt p,plateOut p,plateWas p,plateNext p,touching i,touchIds p,plateOf p,room p,planeAt p,planeOut p,planeGo p,mapRows i,mapSides i,map p,press p,cover p,under i,underIds p,mapLow f,mapStep f,mapRoom f,onTop f,tied i,tiedIds p,tiedAt p,tiedOut p,pelvis 4,neck 4,armL i,armR i,lefts i,rights i,leftIds p,rightIds p,held p,risen p,kept p,damp f,bend f,memory f,tipped f,keep f,reach f,floor f,drag f,settling f,cap f,belt f,time f,bear f,spring f,shear f,squash f,home f,rise f,seat f,sag f,lap f,even i,pull v,air v,wind v'.split(',').map(s=>s.split(' '));
const SLOT={};let WORDS=0;for(const [k,t] of FIELDS){if(t==='v')WORDS=Math.ceil(WORDS/4)*4;SLOT[k]=WORDS;WORDS+=t==='4'||t==='v'?4:1}WORDS=Math.ceil(WORDS/4)*4;
const LIMB=64,ROWS=32,SIDES=48,LOW=.25,HIGH=.04;
let code=null;
/** The part in C (pipeline/cloth/hero-solver.c), fetched and made ready once. Every garment has a small memory of its own. */
export const solverCode=()=>code??=fetch(addressOf('/assets/dress/hero-solver.wasm')).then(r=>{if(!r.ok)throw Error('hero-solver.wasm '+r.status);return r.arrayBuffer()}).then(b=>WebAssembly.compile(b)).then(m=>ready=m).catch(e=>{code=null;throw e});
let ready=null;

export class ClothSolver{
  /** skin: plates() of the body, or null. */
  constructor(g,limbs,{bend=14,drag=.38,memory=2.2,damp=1.1,room=.012,top=0,settling=20,cap=.60,haste=7,give=.6,spring=20,keep=1800,shear=60,squash=80,home=0,slack=0,bounce=1,rise=.18}={},skin=null){
    const n=this.n=g.controls,ways=1+Object.keys(g.ways??{}).length;this.g=g;this.skin=skin;this.room=room;this.top=top;this.haste=haste;this.give=give;this.free0=0;
    const pages=Math.ceil((2.2e5+n*420+(skin?.n??0)*200+ways*(n*340+g.link.length*9+2e4))/65536);this.memory_=new WebAssembly.Memory({initial:pages});
    this.C=new WebAssembly.Instance(ready,{env:{__linear_memory:this.memory_,__stack_pointer:new WebAssembly.Global({value:'i32',mutable:true},32768),__indirect_function_table:new WebAssembly.Table({initial:1,element:'anyfunc'})}}).exports;
    this.at=32768;this.me=this.room4(WORDS);this.I=new Int32Array(this.memory_.buffer,this.me,WORDS);this.F=new Float32Array(this.memory_.buffer,this.me,WORDS);if(this.C.size()!==WORDS||this.C.limb()!==LIMB)throw Error(`hero-solver.c and its list here differ: ${this.C.size()} ${WORDS} ${this.C.limb()}`);
    const v=k=>this[k]=this.keepAs(k,new Float32Array(4*n));for(const k of ['P','Q','V','A','T','O','N'])v(k);for(const k of ['calm','press','cover','held','risen','kept','loose'])this[k]=this.keepAs(k,new Float32Array(n));this.B=this.put(new Float32Array(4*n));
    this.keepAs('around',Uint16Array.from(g.around));this.M=this.put(new Float32Array(16*g.bones.length));
    this.netOut=this.put(new Float32Array(4*g.wide*g.high));this.direct=this.put(Uint16Array.from(g.direct));this.ghost=this.put(Uint16Array.from(g.ghost));
    if(skin){this.SM=this.put(new Float32Array(16*skin.names.length));this.sAt=this.put(skin.at);this.sOut=this.put(skin.out);this.sJ=this.put(skin.joints);this.sW=this.put(skin.weights);this.keepAs('plateAt',new Float32Array(4*skin.n));this.keepAs('plateWas',new Float32Array(4*skin.n));this.keepAs('plateOut',new Float32Array(4*skin.n));this.keepAs('plateNext',skin.next);this.set('plates',skin.n)}
    // The tables are one for all he wears; where a limb was a moment ago every cloth knows for itself.
    this.limbs=limbs.map(l=>Object.assign(Object.create(Object.getPrototypeOf(l)),l,{now:f12(),old:f12(),at:f12(),fresh:true}));this.LB=this.put(new Float32Array(LIMB*limbs.length));this.LI=new Int32Array(this.memory_.buffer,this.LB.byteOffset,this.LB.length);this.set('limb',this.LB.byteOffset);this.set('limbs',limbs.length);
    this.limbs.forEach((l,k)=>{const o=LIMB*k;this.LI[o+48]=this.put(Float32Array.from(l.table)).byteOffset;this.LI[o+49]=l.rows;this.LB[o+51]=l.L;this.LB[o+52]=l.from;this.LB[o+53]=(l.rows-1)/l.span;this.LB[o+54]=l.top;this.LB[o+55]=/Thigh|Calf/.test(l.name)?(l.name[0]==='L'?-1:1):0;this.LB[o+56]=/Arm|Forearm/i.test(l.name)?.25:.10});
    this.mine=this.put(new Float32Array(ROWS*SIDES));this.theirs=this.put(new Float32Array(ROWS*SIDES).fill(9));
    Object.entries({n,damp,bend,memory,keep,drag:drag/g.weight,settling,cap,slack,rise,spring,shear,squash,floor:1,mapRows:ROWS,mapSides:SIDES,mapLow:LOW,mapStep:HIGH,mapRoom:.012,onTop:0,bear:1,armL:limbs.findIndex(l=>l.name==='L_UpperArm'),armR:limbs.findIndex(l=>l.name==='R_UpperArm')}).forEach(([k,x])=>this.set(k,x));
    this.home=home;this.bounce=bounce;this.gate=standoff(g);this.fresh=true;this.time=0;this.quiet=0;this.speed=0;this.asleep=false;this.root=new Float64Array(8);this.rootOk=false;this.air=new Float64Array(3);this.wind=new Float64Array(3);this.pull=[0,0,0];this.work={steps:0};
    this.tipped=0;this.coarse=0;this.over=null;this.gone=1;this.wearing=null;this.use(this.way(g));this.wearing=this.way(g);
  }
  // ---- memory ----
  room4(words){const o=this.at;this.at=Math.ceil((this.at+4*words)/16)*16;if(this.at>this.memory_.buffer.byteLength)throw Error('hero-cloth-solver: too little memory for '+this.g.name);return o}
  put(a){const o=this.room4(Math.ceil(a.byteLength/4)),b=new a.constructor(this.memory_.buffer,o,a.length);b.set(a);return b}
  set(k,v){(FIELD[k]==='f'?this.F:this.I)[SLOT[k]]=v}
  get(k){return (FIELD[k]==='f'?this.F:this.I)[SLOT[k]]}
  keepAs(k,a){const b=this.put(a);this.I[SLOT[k]]=b.byteOffset;return b}
  four(k,x,y,z){const o=SLOT[k];this.F[o]=x;this.F[o+1]=y;this.F[o+2]=z}
  /** What a way of wearing the cloth needs, worked out once. */
  way(st){
    // Each solver has a memory of its own, so this is worked out for each: the second time he puts the same garment on as well.
    const made=(this.ways??=new Map()).get(st);if(made)return made;const g=this.g,n=this.n,w={st,rest:st.rest,stance:st.stance??g.stance,length:st.length,stray:Float32Array.from(st.stray),part:Uint8Array.from(st.part)},four=(a,off=null)=>{const o=new Float32Array(4*n);for(let i=0;i<n;i++)for(let c=0;c<3;c++)o[4*i+c]=a[3*i+c]-(off?st.skin[3*i+c]*off[i]:0);return this.put(o)};
    // A sleeve slides on the arm by a hand's breadth, it does not turn inside out over the shoulder.
    for(let i=0;i<n;i++){const y=st.rest[3*i+1];if(w.part[i]===1||w.part[i]===2)w.stray[i]=Math.min(w.stray[i],.016+.040*ease((1.40-y)/.17));
      // Over the shoulders and the shoulder blades it lies on him and goes with him; lower down it bags and swings.
      else if(w.part[i]===0&&g.gap)w.stray[i]=Math.min(w.stray[i],.016+.224*ease((1.41-y)/.26))}w.weight=Float32Array.from(st.stray,s=>s>0?1:0);w.bind=four(st.bind,g.gap?this.gate:null);w.skin=four(st.skin);w.joints=this.put(Uint8Array.from(st.joints));w.share=this.put(Float32Array.from(st.weights));w.lift=four(st.lift??new Float32Array(3*n));w.front=this.put(Float32Array.from({length:n},(_,i)=>{const x=Math.abs(st.rest[3*i]),z=st.rest[3*i+2];return x>.13&&Math.abs(z)<.75*x?0:z<0?-1:1}));
    w.press=Float32Array.from({length:n},(_,i)=>st.stray[i]<100&&st.stray[i]>0?Math.max(0,Math.min(.045,(st.gap??g.gap)[i]-.014)):0);
    this.lists(w);this.links(w);this.lengths(w);this.margins(w);w.strayAt=this.put(w.stray);w.weightAt=this.put(w.weight);w.partAt=this.put(w.part);this.ways.set(st,w);return w;
  }
  lists(w){
    const free=[],near=[],fixed=[];for(let i=0;i<this.n;i++)(w.weight[i]?w.stray[i]>100?free:near:fixed).push(i);const u=a=>this.put(Uint16Array.from(a));
    w.free=u(free);w.near=u(near);w.fixed=u(fixed);w.live=u([...free,...near]);
    // What the cloth over it can press on: skirt and trunk, not the right sleeve nor the top of the shoulder.
    // What goes round an arm: never past it (sleeve() in the C part). The wool of the trunk beside an armpit neither, and it finds its way back (back()).
    const pit=(i,from=.10)=>{const x=w.rest[3*i],y=w.rest[3*i+1];return w.part[i]===0&&Math.abs(x)>from&&y>1.14&&y<1.40};
    w.sleeves=[1,2].map(p=>u(near.filter(i=>w.part[i]===p&&w.stray[i]>.03||pit(i)&&(w.rest[3*i]>0)===(p===1))));w.pits=near.filter(i=>pit(i,this.home?.10:.07));
    w.under=u([...free,...near].filter(i=>w.part[i]!==2&&w.rest[3*i+1]<1.34));
  }
  /** Threads in the order in which they are pulled tight; rest lengths from the drape. */
  links(w){
    const g=this.g,m=g.link.length/2,keep=[],W=w.weight;for(let i=0;i<m;i++)if(W[g.link[2*i]]||W[g.link[2*i+1]])keep.push(i);
    // Along the threads from the belt outwards: the weight below hangs on what is above it.
    const c=g.rest,key=i=>Math.min(c[3*g.link[2*i]+1],c[3*g.link[2*i+1]+1]),kind=i=>g.kind[i]<2?0:1;keep.sort((a,b)=>kind(a)-kind(b)||key(b)-key(a));
    const L=keep.length,F=new Float32Array(4*L),U=new Uint16Array(F.buffer);let firm=0;
    keep.forEach((i,q)=>{const a=g.link[2*i],b=g.link[2*i+1],k=g.kind[i],own=k<2;if(own)firm++;U[8*q]=a;U[8*q+1]=b;const l=w.length[i]**2;F[4*q+1]=k===2?-l:l;F[4*q+2]=W[a]/(own?W[a]+W[b]:1);F[4*q+3]=W[b]/(own?W[a]+W[b]:1)});
    w.link=this.put(F);w.links=L;w.firm=firm;w.own=keep;
  }
  /** How long the thread is from the belt down to each point of the skirt: no point hangs farther from it, or flies higher than it can. */
  lengths(w){
    const n=this.n,A=this.g.around,way=w.wayDown=new Float32Array(n),T=[],from=new Int32Array(n).fill(-1),R=w.rest,line=[];w.belt=0;let many=0;
    for(let i=0;i<n;i++)if(w.part[i]===3)for(const j of [A[4*i+3]])if(w.weight[j]===0&&from[j]<0){from[j]=j;line.push(j);w.belt+=R[3*j+1];many++}
    if(many)w.belt/=many;
    while(line.length){const i=line.shift(),j=A[4*i+2];if(j===i||w.part[j]!==3||from[j]>=0)continue;from[j]=from[i];way[j]=way[i]+Math.hypot(R[3*i]-R[3*j],R[3*i+1]-R[3*j+1],R[3*i+2]-R[3*j+2]);line.push(j);T.push([j,from[j],way[j]*1.015])}
    const F=new Float32Array(2*T.length),U=new Uint16Array(F.buffer);T.forEach(([i,j,l],q)=>{U[4*q]=i;U[4*q+1]=j;F[2*q+1]=l});w.tether=this.put(F);w.tethers=T.length;w.lengthAt=this.put(way);w.line=this.put(new Float32Array(4*T.length+4));w.lineWas=this.put(new Float32Array(4*T.length+4));
  }
  /** Which limb each point can meet, and how far from it the cloth lies in the drape: never pushed farther than that. */
  margins(w){
    const g=this.g,c=w.rest,part=w.part,m9=new Float64Array(9),live=[...w.live],n=this.n;w.touch=[];
    for(const l of this.limbs){
      const j=g.bones.indexOf(l.name),s=w.stance[j];for(let r=0;r<3;r++)for(let k=0;k<3;k++)m9[3*r+k]=s[4*r+k];l.fresh=true;l.set(m9,s[3],s[7],s[11],0,0,0);l.blend(1);l.fresh=true;(w.frames??={})[l.name]=l.at.slice();
      const arm=/Arm|Forearm/i.test(l.name),upper=/Upper/.test(l.name),low=/Thigh|Calf|Pelvis/.test(l.name),left=l.name[0]==='L'?1:-1,ids=[],gap=[];
      for(const i of live){
        const x=c[3*i],p=part[i];if(low&&p!==3&&!(p===4))continue;if(arm&&(x*left<.05||p===3&&upper))continue;
        const d=Math.min(l.gap(x,c[3*i+1],c[3*i+2]),9),thigh=low&&l.name!=='Pelvis',want=arm?.008:thigh?.020:this.room;if(d<-.03||arm&&d<(upper?-.012:.002)||arm&&p===(left>0?2:1))continue;
        // What hangs a forearm's length away from a limb never gets to it.
        if(d>(arm?.20:.26)&&(d<9||far(l,c,i)>.26))continue;ids.push(i);gap.push(upper?Math.min(.014,Math.max(p===(left>0?1:2)?.0080:.0055,d-.0015)):Math.min(want,thigh?Math.max(.008,d-.001):d-.001));
      }
      // The front of the skirt over each thigh, down to the knee: it is never found under that thigh.
      const L=l.at,calf=/Calf/.test(l.name),over=!this.home&&(calf||/Thigh/.test(l.name))?ids.flatMap(i=>{if(part[i]!==3)return [0,0,0];const X=c[3*i]-L[0],Y=c[3*i+1]-L[1],Z=c[3*i+2]-L[2],on=(X*L[3]+Y*L[4]+Z*L[5])/l.L,ahead=X*L[6]+Y*L[7]+Z*L[8],aside=X*L[9]+Y*L[10]+Z*L[11],S=(a,b,v)=>ease((v-a)/(b-a));return [S(.02,.06,ahead)*(1-S(.11,.16,Math.abs(aside)))*(calf?S(-.38,-.28,on):1-S(1.0,1.15,on)),aside,ahead]}):null;
      w.touch.push({count:ids.length,ids:this.put(Uint16Array.from(ids)),gap:this.put(Float32Array.from(gap)),over:over&&this.put(Float32Array.from(over))});
    }
    this.led(w);
    // And the skin of the trunk: how far off it hangs there, at most as far as the cloth is thick with what lies under it.
    w.touching=0;if(!this.skin)return;const near=[...w.near,...w.free].filter(i=>(w.part[i]!==3||w.rest[3*i+2]<0&&w.rest[3*i+1]>.64)&&(w.st.gap??g.gap)[i]<.30);
    w.touchIds=this.put(Uint16Array.from(near));w.plateOf=this.put(new Uint16Array(near.length));w.roomAt=this.put(new Float32Array(near.length));w.touching=near.length;w.fitted=false;
  }
  /** What his thighs take with them: the skirt, and what is slung round his hips (guide() in the C part). The ends of a mantle hang free. */
  led(w){
    const c=w.rest,F=w.frames,S=(a,b,v)=>ease((v-a)/(b-a)),ids=[],how=[],at=[[],[]],hip=(F.L_Thigh[2]+F.R_Thigh[2])/2;
    for(let i=0;i<this.n;i++){
      const p=w.part[i],y=c[3*i+1];if(!(p===3||p===4&&w.stray[i]<100)||y>.985)continue;const x=c[3*i],z=c[3*i+2],k=S(.985,.80,y);if(k<=0)continue;ids.push(i);
      how.push(S(-.08,.08,x),Math.max(-1,Math.min(1,(z-hip)/.09)),k,(1-S(.06,.17,Math.abs(x)))*Math.max(0,Math.min(1,(z-hip)/.07))*k);['L_Thigh','R_Thigh'].forEach((n,s)=>{const f=F[n],a=x-f[0],b=y-f[1],d=z-f[2];at[s].push(a*f[3]+b*f[4]+d*f[5],a*f[6]+b*f[7]+d*f[8],a*f[9]+b*f[10]+d*f[11],0)});
    }
    const f=a=>this.put(Float32Array.from(a.length?a:[0,0,0,0]));w.leads=ids.length;w.ledIds=this.put(Uint16Array.from(ids.length?ids:[0,0]));w.ledHow=f(how);w.ledL=f(at[0]);w.ledR=f(at[1]);w.ledAt=this.put(new Uint8Array(this.n));for(const i of ids)w.ledAt[i]=1;
  }
  guide(w,T,O){if(!w.leads)return 0;const p=a=>a.byteOffset,k=this.legs??=['L_Thigh','R_Thigh','Pelvis'].map(n=>this.limbs.findIndex(l=>l.name===n));return this.C.guide(this.me,w.leads,p(w.ledIds),p(w.ledL),p(w.ledR),p(w.ledHow),...k,p(T),O?p(O):0)}
  /** The plates as they stand in the drape, once: which one each point lies over, and how near. */
  fit(w){
    const {skin:S,C,n}=this,M=this.SM;for(const j of S.used)byColumns(w.stanceOf?.(j)??w.stance[this.g.bones.indexOf(S.names[j])]??ONE,M,16*j);
    this.bare(false);this.hold(M);const P=this.P;for(let i=0;i<n;i++)for(let c=0;c<3;c++)P[4*i+c]=w.rest[3*i+c];C.plates(this.me,1);const out=this.gaps??=this.put(new Float32Array(n));C.gaps(this.me,out.byteOffset);
    for(let q=0;q<w.touching;q++){const d=out[q];const i=w.touchIds[q];
      // Over the round of the shoulders the cloth between its points runs nearer to him than they lie.
      if(!this.home&&w.part[i]<3&&w.rest[3*i+1]>1.24&&d<8){const arm=w.part[i]?.004:0;w.roomAt[q]=Math.max(.007+arm,Math.min(.014+arm,d+.003+arm));continue}
      w.roomAt[q]=d>8?.006:Math.max(this.home?-.02:.006,Math.min(this.room+this.top*ease((w.rest[3*w.touchIds[q]+1]-1.32)/.08),d-.0015))}w.fitted=true;
  }
  /** The skin as it is at this moment, before the joints carry it: what the flesh does and how a shoulder is drawn even (hero-relax.js)
   *  is written into the points of the mesh, up to 16 mm from where they lie at rest. live false: at rest, as in the drape. */
  bare(live){
    const S=this.skin,A=this.sAt,B=this.sOut,now=live?S.live?.():null;if(!now){if(this.lively!==false){A.set(S.at);B.set(S.out);this.lively=false}return}this.lively=true;
    const {ids}=S,[p,q]=now;for(let k=0,o=0;k<ids.length;k++,o+=4){const i=3*ids[k];A[o]=p[i];A[o+1]=p[i+1];A[o+2]=p[i+2];B[o]=q[i];B[o+1]=q[i+1];B[o+2]=q[i+2]}
  }
  hold(M){const S=this.skin,I=this.I;this.C.place(S.n,M.byteOffset,this.sAt.byteOffset,this.sOut.byteOffset,this.sJ.byteOffset,this.sW.byteOffset,I[SLOT.plateAt],I[SLOT.plateWas],I[SLOT.plateOut])}
  /** From now on the arrays of this way are the ones that move. */
  use(w){
    const p=(k,a)=>this.set(k,a.byteOffset);for(const [k,a] of [['lift',w.lift],['stray',w.strayAt],['weight',w.weightAt],['length',w.lengthAt],['liveIds',w.live],['nearIds',w.near],['freeIds',w.free],['fixedIds',w.fixed],['link',w.link],['tether',w.tether],['line',w.line??w.tether],['lineWas',w.lineWas??w.tether],['part',w.partAt],['front',w.front],['underIds',w.under]])p(k,a);
    for(const [k,v] of [['live',w.live.length],['near',w.near.length],['free',w.free.length],['fixed',w.fixed.length],['firm',w.firm],['links',w.links],['tethers',w.tethers],['under',w.under.length],['lefts',w.sleeves?.[0].length??0],['rights',w.sleeves?.[1].length??0],['belt',w.belt],['touching',w.touching??0]])this.set(k,v);
    if(w.sleeves){p('leftIds',w.sleeves[0]);p('rightIds',w.sleeves[1])}this.press.set(w.press);w.touch.forEach((t,k)=>{const o=LIMB*k;this.LI[o+50]=t.count;this.LI[o+57]=t.ids.byteOffset;this.LI[o+58]=t.gap.byteOffset;this.LI[o+60]=t.over?.byteOffset??0});if(w.touching){p('touchIds',w.touchIds);p('plateOf',w.plateOf);p('room',w.roomAt);this.planes??=[0,1,2].map(()=>this.put(new Float32Array(4*this.n)));p('planeAt',this.planes[0]);p('planeOut',this.planes[1]);p('planeGo',this.planes[2])}
    this.now=w;this.places=w.near;
  }
  /** Worn another way from now on: over `time` seconds every thread finds its new place. part way: this.gone, 0 to 1. */
  change(st,time=.9){
    const to=this.way(st);if(to===this.wearing)return;this.was=this.wearing;this.wearing=to;this.gone=time>0?0:1;this.takes=time;
    if(this.gone<1){this.loosen();this.turns()}else this.use(to);
  }
  // From the one way to the other each thread goes round him, never through him, and its neighbours go the same way round:
  // how far, as an angle about him.
  turns(){
    const n=this.n,A=this.g.around,all=w=>w.angles??=(()=>{
      const c=w.rest,a=new Float64Array(n).fill(NaN),raw=i=>Math.atan2(c[3*i+2],c[3*i]),line=[];
      for(let s=0;s<n;s++){if(!Number.isNaN(a[s]))continue;a[s]=raw(s);line.push(s);while(line.length){const i=line.shift();for(let k=0;k<4;k++){const j=A[4*i+k];if(!Number.isNaN(a[j]))continue;a[j]=a[i]+Math.atan2(Math.sin(raw(j)-a[i]),Math.cos(raw(j)-a[i]));line.push(j)}}}
      return a})(),from=all(this.was),to=all(this.wearing);
    this.round??=new Float64Array(n);let mean=0;for(let i=0;i<n;i++)mean+=(this.round[i]=to[i]-from[i])/n;const k=2*Math.PI*Math.round(mean/(2*Math.PI));for(let i=0;i<n;i++)this.round[i]-=k;
    // What hangs lowest comes last.
    this.late=Float64Array.from({length:n},(_,i)=>Math.max(0,Math.min(1,1.4-this.was.rest[3*i+1])));
  }
  // Between two ways nothing hangs free: hands have it. The threads are drawn from the one length to the other.
  loosen(){
    const n=this.n,a=this.was,b=this.wearing;let w=this.between;
    if(!w){const all=this.put(Uint16Array.from({length:n},(_,i)=>i)),none=this.put(new Uint16Array(2));w=this.between={live:all,near:all,free:none.subarray(0,0),fixed:none.subarray(0,0),under:none.subarray(0,0),tether:none,tethers:0,strayAt:this.put(new Float32Array(n).fill(.09)),weightAt:this.put(new Float32Array(n).fill(1)),lengthAt:this.put(new Float32Array(n)),link:this.put(new Float32Array(4*(this.g.link.length/2))),lift:this.put(new Float32Array(4*n)),partAt:this.put(new Uint8Array(n).fill(4)),touch:this.limbs.map(()=>({count:n,ids:all,gap:this.put(new Float32Array(n))})),roomAt:this.put(new Float32Array(n)),plateOf:this.put(new Uint16Array(n)),touchIds:all,touching:this.skin?n:0,press:new Float32Array(n)}}
    // Hands take hold of it where it hangs: how far each thread may be from its place starts at how far it is, and closes to what it has in the end.
    w.far??=new Float32Array(n);for(let i=0;i<n;i++){const o=4*i,d=Math.hypot(this.P[o]-this.T[o],this.P[o+1]-this.T[o+1],this.P[o+2]-this.T[o+2]);w.far[i]=d<.6?Math.max(.09,d+.004):.09;w.strayAt[i]=w.far[i]}
    w.firm=a.firm;w.links=Math.min(a.links,b.links);w.link.set(b.link.subarray(0,4*w.links));for(let q=0;q<w.links;q++){w.link[4*q+2]=w.link[4*q+3]=q<w.firm?.5:1}w.front=b.front;w.belt=b.belt;w.whole=a.links===b.links;w.lift.fill(0);
    // How near the skin each point may come, in the one way and in the other; what is rolled up lies inside.
    const dense=(v,list,ids,gap,count,none)=>{v.fill(none);for(let q=0;q<count;q++)v[ids[q]]=gap[q];return v};w.gaps=[a,b].map(s=>[...s.touch.map(t=>dense(new Float32Array(n),null,t.ids,t.gap,t.count,-.05)),dense(new Float32Array(n),null,s.touchIds??[],s.roomAt??[],s.touching??0,-.05)]);
    this.use(w);if(w.touching)this.I[SLOT.touching]=n,this.seek=true;
  }
  drawn(k){
    const w=this.between,open=Math.max(0,1-1.6*k),shut=Math.max(0,Math.min(1,2.5*k-1.5)),to=this.wearing.stray;for(let i=0;i<this.n;i++)w.strayAt[i]=.09+(w.far[i]-.09)*open+(Math.max(.003,Math.min(.09,to[i]))-.09)*shut;const [a,b]=w.gaps;if(w.whole)for(let q=0,A=this.was.link,B=this.wearing.link;q<w.links;q++)w.link[4*q+1]=A[4*q+1]+(B[4*q+1]-A[4*q+1])*k;
    w.touch.forEach((t,l)=>{for(let i=0;i<this.n;i++)t.gap[i]=a[l][i]+(b[l][i]-a[l][i])*k});const L=w.touch.length;for(let i=0;i<this.n;i++)w.roomAt[i]=a[L][i]+(b[L][i]-a[L][i])*k;
  }
  /** Skin carries: T and N from the joints now, the limbs, the plates of the trunk. → how far the farthest place moved. */
  place(pose,ascending=false){
    this.carriedBy=pose;const {g,n,C,T,O,N}=this,M=g.matrices(pose,this.M),w=this.gone<1?this.wearing:this.now,p=a=>a.byteOffset;this.joints?.(M);
    if(pose?.P){const a=pose.P('Pelvis'),b=pose.P('Neck');this.four('pelvis',a.x,a.y,a.z);this.four('neck',b.x,b.y,b.z)}
    this.limbs.forEach((l,k)=>{g.limb(l,pose);this.LB.set(l.now,LIMB*k);for(let q=3;q>=0;q--)for(let c=0;c<3;c++){this.LB[LIMB*k+4*q+c]=l.now[3*q+c];this.LB[LIMB*k+16+4*q+c]=l.old[3*q+c]}for(const q of [3,7,11,15,19,23,27,31])this.LB[LIMB*k+q]=0});
    this.knees??=['L','R'].map(s=>[s+'_Thigh',s+'_Calf'].map(n=>this.limbs.findIndex(l=>l.name===n)));
    for(let leg=0;leg<2;leg++){
      const [a,b]=this.knees[leg];
      const u=this.limbs[a].now,shin=this.limbs[b],v=shin.now;
      const bent=ease((.92-u[3]*v[3]-u[4]*v[4]-u[5]*v[5])/.9);
      // When the forward knee is high on a step, the overlying wrap
      // holds back the skirt on the following leg. Sweep the fabric
      // ahead of that kneecap as it leaves the ground, even while the
      // leg itself is still nearly straight.
      let lead=0;
      if(pose.wrapped&&!this.home&&v[2]-shin.old[2]>.030&&!this.fresh){
        const other=this.limbs[this.knees[1-leg][1]].now;
        lead=.020*ease((other[1]-v[1]-.12)/.09)*ease((v[2]-shin.old[2]-.030)/.016);
      }
      // Allow for the second layer over a rising knee. The hem can
      // otherwise slip inside the mantle on the next step.
      const wrap=ascending&&pose.wrapped?.008:0;
      this.LB[LIMB*a+59]=this.LB[LIMB*b+59]=.018*bent+lead+wrap;
    }
    let far=Math.max(C.place(n,p(M),p(w.bind),p(w.skin),p(w.joints),p(w.share),p(T),p(O),p(N),p(w.ledAt)),this.guide(w,T,O));
    if(this.gone<1){
      const a=this.was,B=this.B,cx=this.F[SLOT.pelvis],cz=this.F[SLOT.pelvis+2],{round,late}=this;C.place(n,p(M),p(a.bind),p(a.skin),p(a.joints),p(a.share),p(B),0,0,0);this.guide(a,B,null);far=0;
      for(let i=0;i<4*n;i+=4){
        const h=ease(this.gone*1.35-.35*late[i>>2]),x=B[i]-cx,z=B[i+2]-cz,e=T[i]-cx,f=T[i+2]-cz,q0=Math.atan2(z,x),D=round[i>>2],d=Math.atan2(f,e)-q0-D,q=q0+h*(D+d-2*Math.PI*Math.round(d/(2*Math.PI))),R=Math.sqrt(x*x+z*z)*(1-h)+Math.sqrt(e*e+f*f)*h;
        T[i]=cx+R*Math.cos(q);T[i+2]=cz+R*Math.sin(q);T[i+1]=B[i+1]+(T[i+1]-B[i+1])*h;const m=Math.abs(T[i]-O[i])+Math.abs(T[i+1]-O[i+1])+Math.abs(T[i+2]-O[i+2]);if(m>far)far=m;
      }
    }else if(this.get('onTop')>0){
      C.lay(this.me);
      // On the shoulder, where the map from the middle does not reach, the folds that would stand through the other cloth are pressed down.
      if(this.shed){const k=.012*this.get('onTop');for(let i=0;i<this.n;i++){const h=this.shed[i];if(!h)continue;const d=Math.min(k,Math.max(0,this.g.gap[i]-.009))*h,o=4*i;T[o]-=N[o]*d;T[o+1]-=N[o+1]*d;T[o+2]-=N[o+2]*d}}
    }
    if(this.skin&&this.now.touching){this.bare(!this.stands);this.stands?.(this.SM)??(this.fill??=columns(this.skin.names,this.skin.used,pose,this.g.root))(this.SM);this.hold(this.SM)}
    if(this.now.tethers&&this.now.line)C.lines(this.me,this.gone<1?1:0);
    return far;
  }
  /** As the skin carries it, without speed. */
  reset(pose){
    if(this.gone<1){this.gone=1;this.use(this.wearing)}for(const w of [this.now])if(w.touching&&!w.fitted)this.fit(w);if(pose)this.place(pose);const {P,Q,V,T,O}=this;
    P.set(T);Q.set(T);O.set(T);V.fill(0);if(this.now.tethers&&this.now.line)this.C.lines(this.me,1);if(this.skin){const a=this.I[SLOT.plateAt],b=this.I[SLOT.plateWas],m=4*this.skin.n;new Float32Array(this.memory_.buffer,b,m).set(new Float32Array(this.memory_.buffer,a,m))}
    this.limbs.forEach((l,k)=>{l.old.set(l.now);this.LB.copyWithin(LIMB*k+16,LIMB*k,LIMB*k+16)});this.rootOk=false;this.fresh=false;this.asleep=false;this.quiet=0;this.seek=true;
  }
  /** The strap of his bag holds down what runs under it (hero-strap.js): n points, for each a place and the way out of him; no point
   *  stands farther out than its place. It holds for a few pictures and goes with the skin. */
  tie(n){
    const t=this.ties??=(()=>{const o={ids:this.put(new Uint16Array(this.n)),at:this.put(new Float32Array(4*this.n)),out:this.put(new Float32Array(4*this.n)),age:0,n:0};this.keepOff('tiedIds',o.ids);this.keepOff('tiedAt',o.at);this.keepOff('tiedOut',o.out);return o})();
    if(n!==undefined){t.n=n;t.age=0;this.set('tied',n)}return t;
  }
  keepOff(k,a){this.I[SLOT[k]]=a.byteOffset}
  /** Everything that is not cloth, in his space: his speed, his pull, the air. → turned by, radians */
  carry(dt,motion){
    const r=this.root,s=1/(motion?.scale||1),x=(motion?.x??0)*s,y=(motion?.y??0)*s,z=(motion?.z??0)*s,yaw=motion?.yaw??0;let turned=0;
    if(!this.rootOk){r[0]=x;r[1]=y;r[2]=z;r[3]=yaw;r[4]=r[5]=r[6]=0;this.rootOk=true;this.pull=[0,0,0];const P=this.carriedBy?.P?.('Pelvis'),c=Math.cos(yaw),q=Math.sin(yaw);this.hips=[x+(P?P.x*c+P.z*q:0),y+(P?P.y:0),z+(P?P.z*c-P.x*q:0)];return 0}
    turned=yaw-r[3];turned-=Math.round(turned/(2*Math.PI))*2*Math.PI;let vx=(x-r[0])/dt,vy=(y-r[1])/dt,vz=(z-r[2])/dt;
    // Set down somewhere else, or only his place moved under him, as at the end of a leap over a wall? His hips tell.
    const H=this.hips,P=this.carriedBy?.P?.('Pelvis'),cy=Math.cos(yaw),sy=Math.sin(yaw),hx=x+(P?P.x*cy+P.z*sy:0),hy=y+(P?P.y:0),hz=z+(P?P.z*cy-P.x*sy:0),jump=Math.hypot(hx-H[0],hy-H[1],hz-H[2])>.6;H[0]=hx;H[1]=hy;H[2]=hz;if(jump){vx=r[4];vy=r[5];vz=r[6];turned=0}
    const cap=(v,m)=>v>m?m:v<-m?-m:v,c=Math.cos(yaw),q=Math.sin(yaw),ax=cap((vx-r[4])/dt,28),ay=cap((vy-r[5])/dt,22),az=cap((vz-r[6])/dt,28),p=this.pull;
    // Wool is heavy and hangs on threads that give: a hard start or stop swings it, it does not throw it over his back.
    const tame=1/(1+Math.hypot(ax,ay,az)/this.haste);
    // World to his space: x' = x cos − z sin, z' = x sin + z cos (yaw 0 looks along +z).
    p[0]=-(ax*c-az*q)*tame;p[1]=-ay*tame*this.bounce;p[2]=-(ax*q+az*c)*tame;r[0]=x;r[1]=y;r[2]=z;r[3]=yaw;
    // What the pull leaves out of the way he went, the cloth stays behind in the world: on a stair his place springs a step in one picture
    // while his hips rise evenly, and the skirt must hang from the hips, not spring along.
    if(jump){r[4]=vx;r[5]=vy;r[6]=vz}else{r[4]+=ax*dt;r[5]+=ay*dt;r[6]+=az*dt;const mx=(r[4]-vx)*dt,my=(r[5]-vy)*dt,mz=(r[6]-vz)*dt;if(Math.abs(mx)+Math.abs(my)+Math.abs(mz)>1e-5)this.shift(mx*c-mz*q,my,mx*q+mz*c)}
    // The wind is told as it blows overhead; by his knees it is a third of that.
    const w=motion?.wind,A=this.air,W=this.wind,k=1-Math.exp(-14*dt);
    // Air is not there at once: a step of a stair, taken in one picture, is no storm from above.
    A[0]+=(-(r[4]*c-r[6]*q)-A[0])*k;A[1]+=(-r[5]-A[1])*k*.6;A[2]+=(-(r[4]*q+r[6]*c)-A[2])*k;const blows=Math.hypot(w?.x??0,w?.z??0),gale=.95+.10*Math.max(0,Math.min(4,blows-3.8)),wx=(w?.x??0)*s*gale,wz=(w?.z??0)*s*gale;W[0]=wx*c-wz*q;W[2]=wx*q+wz*c;return turned;
  }
  /** The cloth that lies over this one, moved before it; on: 0 to 1, how much it counts; rolled: how much of it is a roll about his hips. */
  under(over,on=1,rolled=0){this.rolled=rolled;this.over=over;this.set('onTop',over?on:0);this.set('map',over?this.theirs.byteOffset:0)}
  step(dt,motion,pose){
    if(this.gone<1){this.gone=Math.min(1,this.gone+dt/this.takes);if(this.gone>=1){this.use(this.wearing);if(this.now.touching&&!this.now.fitted){const P=this.P.slice();this.fit(this.now);this.P.set(P)}this.seek=true}else this.drawn(ease(this.gone))}
    if(this.fresh){this.reset(pose);this.carry(1/60,motion);this.cloak(1);return true}
    const far=this.place(pose,motion?.flight?.rise>0);if(far>1.2){this.reset();this.carry(1/60,motion);this.cloak(1);return true}
    if(!(dt>0))return false;
    if(pose?.P){const a=pose.P('Neck'),b=pose.P('Pelvis'),X=a.x-b.x,Y=a.y-b.y,Z=a.z-b.z,t=(.5-Y/(Math.sqrt(X*X+Y*Y+Z*Z)+1e-6))/.35;this.set('tipped',t<0?0:t>1?1:t)}
    this.situp(dt);
    const turned=this.carry(dt,motion),A=this.air,W=this.wind,air=Math.hypot(A[0]+W[0],A[1],A[2]+W[2]),stir=this.over&&!this.over.asleep;
    // Asleep: he stands, no air to speak of, and nothing has moved for a while.
    // A slow lean adds up as well: asleep, no thread would keep out of the skin that comes towards it.
    this.drift=(this.drift??0)*.97+far;
    if(far<4e-4&&this.drift<.005&&!stir&&this.gone>=1&&air<.35&&Math.abs(turned)<1e-3&&Math.abs(this.pull[0])+Math.abs(this.pull[1])+Math.abs(this.pull[2])<.5){this.quiet+=dt;if(this.asleep||this.quiet>1.2&&this.speed<.012){this.asleep=true;this.work.steps=0;return this.settle(far)}}else{this.quiet=0;this.asleep=false}
    this.time+=dt;this.set('time',this.time%60);this.set('bear',this.gone<1?0:1);
    // How much its folds call it back: all while he stands, a sixth when he walks, and not before it is drawn into its place.
    if(this.home){const own=Math.min(1,Math.hypot(A[0],A[2])/1.3);this.calls=this.gone<1?0:Math.min(1-.85*own,(this.calls??1)+1.6*dt);this.set('home',this.home*this.calls)}
    this.four('pull',this.pull[0],this.pull[1],this.pull[2]);this.four('air',A[0],A[1],A[2]);this.four('wind',W[0],0,W[2]);const C=this.C,me=this.me;
    // His hips turn at once, the cloth on them a little later.
    if(turned)C.turn(me,Math.cos(turned*this.give),-Math.sin(turned*this.give));
    if(this.now.touching){C.plates(me,this.seek?1:0);this.seek=false}this.cloak(1-Math.exp(-10*dt),motion?.flight?.rise>0);C.blow(me);this.back(dt);
    const n=Math.max(1,Math.min(12,Math.round(dt/STEP[this.coarse])));this.work.steps=n;
    // Seated with the mantle rolled about his hips, or lying, it does not hold the skirt in: pressed towards his middle, it would ride up to his lap.
this.set('lap',Math.max((this.rolled??0)*ease(this.get('seat')*1.6-.2),ease(this.get('tipped')*1.6-.2)));this.speed=C.run(me,n,dt);
    // Drawn from one way of wearing to the next while he runs, the edge that swings out is kept by him: a fold, and no hoop round his hip.
    if(this.gone<1&&this.home){
      const {P,Q,T}=this,x=this.F[SLOT.pelvis],z=this.F[SLOT.pelvis+2],k=1-Math.exp(-22*dt);
      for(let i=0;i<4*this.n;i+=4){if(T[i+1]>1.15)continue;const X=P[i]-x,Z=P[i+2]-z,r=Math.hypot(X,Z),far=r-Math.min(.34,Math.hypot(T[i]-x,T[i+2]-z)+.015);if(far<=0||r<.2)continue;const g=k*far/r;P[i]-=X*g;P[i+2]-=Z*g;Q[i]-=X*g;Q[i+2]-=Z*g}
    }
    // Whatever went wrong, he never stands there without it: laid on him anew.
    // The C part is built for speed and calls a net full of NaN slow, so the places themselves are asked; and what else remembers the bad number forgets it.
    let sum=0;for(let i=0,P=this.P;i<P.length;i+=4)sum+=P[i]+P[i+1]+P[i+2];
    if(!(this.speed<1e3&&Math.abs(sum)<1e6)){this.now.strayAt?.set(this.now.stray);this.astray?.fill(0);A.fill(0);W.fill(0);this.drift=0;this.reset(pose);this.speed=0;this.broke=(this.broke??0)+1;return true}
    const t=this.ties;if(t?.n){if(++t.age>7)this.tie(0);else{const {T,O}=this;for(let q=0;q<t.n;q++){const i=4*t.ids[q];for(let c=0;c<3;c++)t.at[4*q+c]+=T[i+c]-O[i+c]}}}return true;
  }
  /** What an arm has carried off beside his armpits comes back when it has been more than two fingers' breadth (the mantle: three) from its place for a tenth of a
   *  second: it may be less and less far from there, until it is, whatever lies between. */
  back(dt){
    const w=this.now,ids=w.pits;if(!ids?.length||this.gone<1)return;const {P,T}=this,a=this.astray??=new Float32Array(this.n),far=w.strayAt,own=w.stray,[from,till,least]=this.home?[.05,.035,.045]:[.035,.025,.030];
    for(const i of ids){
      const o=4*i,d=Math.hypot(T[o]-P[o],T[o+1]-P[o+1],T[o+2]-P[o+2]);
      if(d>from)a[i]=Math.min(.6,a[i]+dt);else if(d<till)a[i]=Math.max(0,a[i]-dt);
      far[i]=a[i]>.1?Math.max(Math.min(own[i],least),Math.min(far[i],d)-.34*dt):Math.min(own[i],far[i]+.5*dt)}
  }
  /** Where the other cloth is now, and what of this one lies under it. k: how fast that may change. */
  cloak(k,up=false){
    const o=this.over;if(!o&&!this.veiled)return;const once=k>=1,odd=this.odd=!this.odd;
    // On a rising tread the following knee can advance 48 mm in
    // one tick. Measure the mantle and solve coverage on that same
    // tick, with one tick of easing. Leave the alternating cadence
    // intact for sitting, level travel and ordinary changes of pose.
    // What lies under it changes slowly: looked up in every second picture; farther off the other cloth is measured only in the pictures between.
    if(o&&(up||once||!this.coarse||!odd)){o.C.chart(o.me,o.mine.byteOffset);this.theirs.set(o.mine)}
    if(up||once||odd){
      this.veiled=this.C.covered(this.me,up?k:once?1:1-(1-k)*(1-k))>1e-5||!!o;const sits=ease((this.lapped()-.35)*5),{cover:c,P}=this,{part}=this.now;
      if(o&&sits>0&&part){const near=close(o.P,sits);for(let i=0;i<this.n;i++)if(part[i]===3&&c[i]>.02)c[i]*=near(P,4*i)}
    }
  }
  // What sleeps still goes with his breath.
  settle(far){if(far<2e-5)return false;const {P,T,O}=this;for(let i=0;i<P.length;i++)P[i]+=T[i]-O[i];return true}
  /** All that was, moved over: cloth, the places it hung from and the limbs it lay on. */
  shift(X,Y,Z){
    const {P,O,T}=this;
    // Down a step the cloth stays up in the world a moment; what already flies high goes down with him.
    for(let i=0;i<P.length;i+=4){let up=Y;if(Y>0){const high=(P[i+1]+Y-T[i+1]-.18)*6;if(high>0)up=high<1?Y*(1-high):0}P[i]+=X;P[i+1]+=up;P[i+2]+=Z;O[i]+=X;O[i+1]+=Y;O[i+2]+=Z}
    this.limbs.forEach((l,k)=>{l.old[0]+=X;l.old[1]+=Y;l.old[2]+=Z;const o=LIMB*k+16;this.LB[o]+=X;this.LB[o+1]+=Y;this.LB[o+2]+=Z});
    if(this.skin){const w=new Float32Array(this.memory_.buffer,this.I[SLOT.plateWas],4*this.skin.n);for(let i=0;i<w.length;i+=4){w[i]+=X;w[i+1]+=Y;w[i+2]+=Z}}
  }
  /** How far the lower of his two thighs is lifted: 0 hanging, 1 level. Up a flight .3 at most, on a seat .7. */
  lapped(){const l=this.thighs??=this.limbs.filter(l=>/_Thigh$/.test(l.name));return l.length?1+Math.min(...l.map(l=>l.now[4])):0}
  /** He swings up from lying to sitting in half a second. The skirt stayed behind and slid off both knees: for a second it is led to where his thighs carry it. */
  situp(dt){
    const tip=this.get('tipped'),{part}=this.now;if(this.home>0||!part||!(this.get('seat')>.45)){this.lain=0;return}if(tip>.4){this.lain=LED;return}if(!(this.lain>0))return;
    this.lain-=dt;const {P,Q,T}=this,k=1-Math.exp(-LEADS*ease(this.lain/.4)*dt);for(let i=0;i<this.n;i++)if(part[i]===3)for(let o=4*i,e=o+3;o<e;o++){const d=(T[o]-P[o])*k;P[o]+=d;Q[o]+=d}
  }
  /** His hands lie on his lap: the cloth that has come up between his fingers goes down under them. hands: x, y, z of each palm, and whether
   *  it counts; under: how far below the middle of the palm, but never into the thigh: there his skin came through the wool beside the hand. */
  laid(hands,under){
    if(!(this.get('seat')>.45)||this.asleep)return;const {P}=this,{part}=this.now,sits=this.lapped()>.35;
    for(let s=0;s<2;s++){
      const o=4*s,L=this.limbs.find(l=>l.name===(s?'R':'L')+'_Thigh');if(!hands[o+3]||!L)continue;L.blend(1);const a=L.now,hx=hands[o]-a[0],hy=hands[o+1]-a[1],hz=hands[o+2]-a[2],t=hx*a[3]+hy*a[4]+hz*a[5];if(t<-.05||t>.60)continue;
      let nx=hx-t*a[3],ny=hy-t*a[4],nz=hz-t*a[5];const l=Math.hypot(nx,ny,nz);if(l>.16||l<.075||ny<0)continue;nx/=l;ny/=l;nz/=l;
      for(let i=0;i<this.n;i++){if(part&&part[i]<3)continue;const x=P[4*i]-hands[o],y=P[4*i+1]-hands[o+1],z=P[4*i+2]-hands[o+2],h=x*nx+y*ny+z*nz;if(h<-under||h>.06)continue;const d=Math.sqrt(Math.max(0,x*x+y*y+z*z-h*h));if(d>.13)continue;const k=Math.min(ease((.13-d)/.05)*(h+under),sits?L.gap(P[4*i],P[4*i+1],P[4*i+2])-.006:9);if(sits&&!(k>0))continue;P[4*i]-=nx*k;P[4*i+1]-=ny*k;P[4*i+2]-=nz*k}
    }
  }
  /** The picture of the net for the graphics card. veil: what stands in its fourth number, if not how much of it is covered. */
  picture(){
    // On the shoulder it is covered as the drape says. About the neck, where it lies on the bare skin, the skin would come through if it were drawn farther in.
    // Drawn a finger's breadth nearer than it lies, where nothing lies on it: the breast, back and sleeves, for the collarbone and the flesh of the
    // shoulder come up under the wool when he leans, and the seat of the skirt while a thigh is lifted. The strap of his bag is drawn
    // nearer still (hero-strap.js).
    const seat=this.get('seat'),none=this.home>0;if(!this.asleep&&!none){
      const v=this.veil??=this.veils??=this.put(new Float32Array(this.n)),c=this.cover,h=this.shed,k=this.get('onTop'),{part,rest:R,front:F}=this.now,far=h?.12:.5,near=h?.45:.75;
      for(let i=0;i<v.length;i++){
        let a=c[i];const s=h?h[i]*k:0,p=part[i],y=R?R[3*i+1]:0;if(s>a)a=s;
        if(p===3){if(seat>.05){if(a<far&&F&&F[i]<0)a-=near*seat*(1-a/far)}}
        else if(p<3){if(a>.3&&(y>1.28||p===1))a=.3;if(s<.6&&!(p===1&&h)&&(c[i]<.1||y>1.28&&R[3*i+2]>0)&&y>1.02)a=-.32}
        v[i]=a}
    }
    this.C.net(this.P.byteOffset,(this.veil??this.cover).byteOffset,this.netOut.byteOffset,this.direct.byteOffset,this.direct.length/2,this.ghost.byteOffset,this.ghost.length/3);return this.netOut;
  }
  /** What lies under a cloth that itself lies close, as on the shoulder, where no map from the middle reaches: found once for
   *  each way of wearing it, in the two drapes. over: another ClothSolver, or null. */
  shelter(over){
    if(!over){this.shed=this.veil=null;return}const w=over.wearing,all=this.sheds??=new Map();let to=all.get(w.st);
    if(!to){
      const A=this.now.rest,B=w.rest,N=this.now.st.skin,m=B.length;all.set(w.st,to=new Float32Array(this.n));
      for(let i=0;i<this.n;i++){
        const x=A[3*i],y=A[3*i+1],z=A[3*i+2];if(y<1.26||this.now.part[i]===1&&this.now.stray[i]>.03)continue;const nx=N[3*i],ny=N[3*i+1],nz=N[3*i+2];let sides=0;
        for(let c=0;c<m;c+=3){const dx=B[c]-x,dy=B[c+1]-y,dz=B[c+2]-z;if(dx>.12||dx<-.12||dy>.12||dy<-.12||dz>.12||dz<-.12)continue;const d=dx*nx+dy*ny+dz*nz;if(d<-.03)continue;const a=dx-d*nx,b=dy-d*ny,e=dz-d*nz,r=a*a+b*b+e*e;if(r>.0072)continue;sides|=r<.0004?255:1<<(a>0?1:0)+(b>0?2:0)+(e>0?4:0)}
        let k=0;for(let q=sides;q;q>>=1)k+=q&1;to[i]=k>=5?1:k===4?.5:0;
      }
    }
    this.shed=to;
  }
  /** For each control the nearest one of another garment, both as they hang at rest. Takes a while the first time. */
  nearest(b){
    const near=this.maps??=new WeakMap(),had=near.get(b);if(had)return had;const a=this.wearing.rest,n=b.length/3,to=new Uint16Array(this.n),up=Uint16Array.from({length:n},(_,j)=>j).sort((p,q)=>b[3*p+1]-b[3*q+1]);
    for(let i=0;i<this.n;i++){
      // Up and down from the point of the old cloth at its height, until none can be nearer.
      const X=a[3*i],Y=a[3*i+1],Z=a[3*i+2];let lo=0,hi=n;while(lo<hi){const m=lo+hi>>1;if(b[3*up[m]+1]<Y)lo=m+1;else hi=m}
      let best=9;for(let u=lo,d=lo-1;u<n||d>=0;){
        if(u<n){const j=3*up[u++],y=b[j+1]-Y;if(y*y>best)u=n;else{const e=y*y+(b[j]-X)*(b[j]-X)+(b[j+2]-Z)*(b[j+2]-Z);if(e<best){best=e;to[i]=j/3}}}
        if(d>=0){const j=3*up[d--],y=b[j+1]-Y;if(y*y>best)d=-1;else{const e=y*y+(b[j]-X)*(b[j]-X)+(b[j+2]-Z)*(b[j+2]-Z);if(e<best){best=e;to[i]=j/3}}}
      }
    }
    near.set(b,to);return to;
  }
  /** Another cloth goes on where this one hung: it is as far from its own drape as the old one was from its, at the nearest place. */
  take(o){
    if(!o||o.fresh)return false;const same=o.n===this.n&&o.g===this.g,pose=this.carriedBy=o.carriedBy;for(const w of [this.now])if(w.touching&&!w.fitted)this.fit(w);if(!same&&pose)this.place(pose);
    const to=same?null:this.nearest(o.wearing.rest),W=this.wearing.weight;
    for(let i=0;i<this.n;i++){const k=same?i:to[i];for(let c=0;c<3;c++){const a=4*i+c,b=4*k+c;this.P[a]=this.Q[a]=same?o.P[b]:this.T[a]+(W[i]?o.P[b]-o.T[b]:0);this.V[a]=o.V[b];if(same){this.T[a]=o.T[b];this.O[a]=o.O[b]}}this.cover[i]=o.cover[k]}
    this.root.set(o.root);this.rootOk=o.rootOk;this.hips=o.hips?[...o.hips]:[0,0,0];this.pull=[...o.pull];this.time=o.time;this.fresh=false;this.seek=true;this.limbs.forEach((l,i)=>{const q=o.limbs[i];l.now.set(q.now);l.old.set(q.old);l.fresh=q.fresh});return true;
  }
}
const FIELD=Object.fromEntries(FIELDS),ONE=[1,0,0,0,0,1,0,0,0,0,1,0],f12=()=>new Float64Array(12);
