// Starts, stops, vaults and a run for Lykos, recorded offline from
// Stride (MIT, copyright (c) 2026 jakey, see assets/vendor/stride/NOTICE)
// moving his own skeleton. The controller itself does not go into the game.
//   node pipeline/hero-moves.mjs PATH/StrideCore.js
// The file must resolve "three", so copy it beside a node_modules folder.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {Group,Quaternion,Vector3} from 'three';
import {dressed} from '../test/support/hero-rig.mjs';
import {ankleAt,FOOT,clamp,wrap} from '../src/game/hero-gait.js';
import {PARTS,FPS,WIDTH,UNIT} from '../src/game/hero-moves.js';

const PIN='269827aa587f2d50d6f8585a62344074403e94bb5921c72c1cac232e41518d8e',from=process.argv[2];
if(createHash('sha256').update(readFileSync(from)).digest('hex')!==PIN)throw new Error('not the StrideCore.js this was made with');
const core=await import(pathToFileURL(from)),{body}=await dressed(),{pose}=body,X=new Vector3(1,0,0),v=new Vector3(),q=new Quaternion(),r=new Quaternion(),Y=new Vector3(0,1,0),k=body.height;

// ---- a bare copy of his skeleton with Stride's movement on it ----
const MANNER={presentation:-.35,swagger:-.3,carriage:.35,twist:-.15};
const GAITS={walk:{stride:.75,cadence:.75,pace:0,effort:1.18},jog:{stride:-.8,cadence:-.8,pace:-1,effort:.84},run:{stride:0,cadence:0,pace:0,effort:.97},sprint:{stride:0,cadence:0,pace:-.1,effort:1}};
let land=()=>0;
pose.rest();pose.write();body.root.updateMatrixWorld(true);
const run=await core.attachStride({scene:new Group(),model:body.root.children.find(o=>o.getObjectByName('Bip01_Pelvis')),bones:{LeftToeBase:'Bip01_L_Toe0',RightToeBase:'Bip01_R_Toe0'},style:MANNER,handling:1,groundAt:(x,z)=>land(x,z),minStride:.8});
const {actor,skin}=run,skins=[];skin.model.traverse(o=>{if(o.isMesh)skins.push(o)});for(const m of skins)m.removeFromParent(); // needed only to measure his soles
run.tune({height:clamp(actor.style.height*k/(actor.scale*skin.report.unitScale),145,207)});
const by={};skin.model.traverse(o=>{by[o.name]=o});
const hipOf=by.Bip01_Pelvis,pairs=pose.list.flatMap((b,i)=>i&&b.o.name in by&&b.o!==hipOf&&b.name!=='Pelvis'?[[i,by[b.o.name]]]:[]),iHip=pose.at.Pelvis;
const input=(kind,yaw)=>{if(!kind)return {x:0,z:0};const {effort}=GAITS[kind];return {x:Math.sin(yaw),z:Math.cos(yaw),run:kind!=='walk',sprint:kind==='sprint',effort}};
const tune=kind=>{const {effort,...o}=GAITS[kind];void effort;actor.tune({...actor.targetStyle,...MANNER,...o})};

/** The body as it stands now, in our own terms. */
function look(){
  skin.sync();const p=actor.position,yaw=actor.facing,s=Math.sin(yaw),c=Math.cos(yaw);
  for(const [i,o] of pairs)pose.list[i].q.copy(o.quaternion);
  v.setFromMatrixPosition(hipOf.matrixWorld);const dx=v.x-p.x,dz=v.z-p.z;v.set((dx*c-dz*s)/k,(v.y-p.y)/k-.0095,(dx*s+dz*c)/k);
  hipOf.getWorldQuaternion(q).premultiply(r.setFromAxisAngle(Y,-yaw));
  pose.refresh();const h=pose.list[iHip];h.q.copy(pose.list[h.parent].Q).invert().multiply(q).normalize();pose.refresh();pose.move('Pelvis',v);
  const feet=['L','R'].map(side=>{
    // Heading from the foot's own side axis, so that it holds when the sole looks backwards.
    const b=pose.list[pose.at[side+'_Foot']],A=b.P,B=pose.P(side+'_Toe0'),turn=q.copy(b.Q).multiply(r.copy(b.Q0).invert()),ax=X.clone().applyQuaternion(turn);
    const psi=Math.atan2(-ax.z,ax.x),d=B.clone().sub(A);let a=Math.atan2(d.y,d.x*Math.sin(psi)+d.z*Math.cos(psi))-FOOT.pitch;if(a>1.4)a-=2*Math.PI;
    const at=ankleAt(a);return {x:A.x-Math.sin(psi)*at[0],z:A.z-Math.cos(psi)*at[0],h:A.y-at[1],a,psi};
  });
  return {x:p.x,y:p.y,z:p.z,yaw,q:pose.list.map(b=>b.q.clone()),hip:pose.P('Pelvis').clone(),feet,hands:['L','R'].map(n=>pose.hold(n).clone())};
}
const step=(kind,yaw)=>{actor.step(1/60,input(kind,yaw));return look()};
const reset=(kind,yaw=0)=>{land=()=>0;run.teleport([0,0,0],yaw);tune(kind)};
/** Which foot carries, and the phase: 0 when the left foot lands, .5 when the right one does. */
function mark(rows,h0=.013,v0=.75){
  const at=(f,i)=>{const o=f.feet[i],s=Math.sin(f.yaw),c=Math.cos(f.yaw);return [f.x+k*(o.x*c+o.z*s),f.z+k*(o.z*c-o.x*s)]};
  rows.forEach((f,n)=>{const b=rows[Math.max(0,n-1)],e=rows[Math.min(rows.length-1,n+1)],dt=(Math.min(rows.length-1,n+1)-Math.max(0,n-1))/60;f.down=[0,1].map(i=>{const A=at(b,i),B=at(e,i);return f.feet[i].h-(f.floor??0)<h0&&Math.hypot(A[0]-B[0],A[1]-B[1])/dt<v0})});
  for(const i of [0,1])for(let n=1;n<rows.length-1;n++)if(rows[n-1].down[i]===rows[n+1].down[i])rows[n].down[i]=rows[n-1].down[i];
  const lands=[];for(let n=1;n<rows.length;n++)for(const i of [0,1])if(rows[n].down[i]&&!rows[n-1].down[i])lands.push([n,i]);
  return lands;
}
function phases(rows,lands,cycle){
  // Turned over evenly from one landing to the next; before the first and after the last at the pace of the gait.
  let p=0;const ps=lands.map(([n,i],j)=>{if(j){const [m,l]=lands[j-1];p+=l===i?1:.5;void m;void n}else p=i?.5:0;return p});
  rows.forEach((f,n)=>{
    if(!lands.length){f.phase=0;return}
    let j=lands.findIndex(l=>l[0]>n);if(j<0){f.phase=ps.at(-1)+(n-lands.at(-1)[0])/cycle;return}
    f.phase=j===0?ps[0]-Math.min(.45,(lands[0][0]-n)/cycle):ps[j-1]+(ps[j]-ps[j-1])*(n-lands[j-1][0])/(lands[j][0]-lands[j-1][0]);
  });
}
const steady=kind=>{reset(kind);const pre=[];for(let i=0;i<520;i++)pre.push(step(kind,0));const left=mark(pre).filter(l=>l[1]===0).map(l=>l[0]).filter(n=>n>200);return {left,cycle:(left.at(-1)-left[0])/(left.length-1),pre}};

const takes=[];
/** Play up to a phase, then give the new order and keep what follows. */
function record(name,{kind,to=kind,turn=0,phase=0,frames,tail=0}){
  const s=steadyOf(kind??to),lead=kind?Math.round(s.left[2]+phase*s.cycle):60,cycle=to?steadyOf(to).cycle:s.cycle,rows=[];let n;
  reset(kind??to);for(n=0;n<lead;n++)rows.push(step(kind,0));const start=rows.at(-1);
  if(kind&&to&&to!==kind)tune(to);
  for(n=0;n<frames;n++)rows.push(step(to,turn));
  const lands=mark(rows);phases(rows,lands,cycle);
  const whole=Math.floor(start.phase),own=rows.slice(lead-1).map(f=>({...f,x:f.x-start.x,z:f.z-start.z,yaw:wrap(f.yaw-start.yaw),phase:f.phase-whole}));
  // The turn is counted on, never wrapped.
  for(let i=1;i<own.length;i++)own[i].yaw=own[i-1].yaw+wrap(own[i].yaw-own[i-1].yaw);
  // Over when he faces the new way, or stands, and has his speed; a little of the gait after it.
  const v=i=>Math.hypot(own[i].x-own[i-1].x,own[i].z-own[i-1].z)*60,last=own.length-1,top=v(last);let end=1;
  for(let i=1;i<=last;i++)if(Math.abs(own[i].yaw-own[last].yaw)>.03||(to?v(i)<.86*top:v(i)>.04))end=i;
  takes.push({name,rows:own.slice(0,Math.min(last,end+8)+1),angle:turn,phase,tail});return own;
}
const cache={};function steadyOf(kind){return cache[kind]??=steady(kind)}
const rad=Math.PI/180;
// Only what is better than hero-motion.js by itself. Its own turns answer sooner and its feet go more
// smoothly than recorded ones; so do its stops from a walk or a jog, and setting off straight ahead at a jog.
for(const kind of ['walk','jog','run'])for(const deg of [0,90,178])if(kind!=='jog'||deg)record(`start ${kind} ${deg} 0`,{kind:null,to:kind,turn:deg*rad,frames:kind==='walk'?54:60});
for(const kind of ['run'])for(const p of [0,.25])record(`stop ${kind} 0 ${p}`,{kind,to:null,phase:p,frames:kind==='walk'?54:72});
// One stride of the steady run, 24 pictures, from the landing of the left foot.
for(const kind of ['jog','run','sprint']){
  const s=steadyOf(kind),a=s.left[2],b=s.left[3],rows=s.pre.slice(a,b+1);takes.push({name:`loop ${kind} 0 0`,rows:rows.map(f=>({...f,x:f.x-rows[0].x,z:f.z-rows[0].z,yaw:0,phase:0})),angle:0,phase:0,loop:true});
}

// Over a low wall, at three heights, from a walk and a run. Two more bits say which hand bears him.
for(const [kind,edge,from,to] of [['walk',.75,.65,1.6],['run',1,.95,2.1]])for(const height of [.55,.7,.8]){
  reset(kind);for(let n=0;n<150;n++)step(kind,0);
  if(!actor.perform({kind:'vault',height,distance:edge,depth:.4}))throw new Error(`no vault ${kind} ${height}`);
  const s=look(),z0=s.z,rows=[s];for(let n=0;n<150&&actor.action;n++)rows.push(step(kind,0));
  mark(rows,.035);
  rows.forEach((f,n)=>{f.z-=z0;f.x=f.yaw=0;f.phase=from+(to-from)*n/(rows.length-1);f.bear=f.hands.reduce((b,h,i)=>b|(Math.abs(k*h.y-height)<.045&&f.z+k*h.z>edge&&f.z+k*h.z<edge+.4?4<<i:0),0)});
  takes.push({name:`vault ${kind} ${Math.round(height*100)}`,rows,angle:0,phase:from,edge});
}

// ---- pack: every second picture; all numbers as 16 bits ----
const table=[],data=[];
for(const t of takes){
  const rows=t.loop?Array.from({length:25},(_,i)=>{const u=i/24*(t.rows.length-1),a=Math.floor(u),b=Math.min(t.rows.length-1,a+1),f=u-a;return blend(t.rows[a],t.rows[b],f)}):t.rows.filter((_,i)=>i%(60/FPS)===0),last=[];
  const e=t.rows.at(-1),b=t.rows.at(-7);t.angle=t.loop?0:e.yaw;
  table.push([t.name,data.length/WIDTH,rows.length,+t.angle.toFixed(4),+(t.edge??0).toFixed(3)]);
  for(const f of rows){
    data.push(f.x*UNIT.way,f.z*UNIT.way,f.yaw*UNIT.angle,f.phase*UNIT.phase,f.down[0]*1+f.down[1]*2+(f.bear??0),...f.hip.toArray().map(x=>x*UNIT.body));
    for(const o of f.feet)data.push(o.x*UNIT.body,o.z*UNIT.body,o.h*UNIT.body,o.a*UNIT.angle,o.psi*UNIT.angle);
    PARTS.forEach((n,j)=>{const w=f.q[pose.at[n]].clone(),p=last[j];if(p&&p.dot(w)<0)w.set(-w.x,-w.y,-w.z,-w.w);else if(!p&&w.w<0)w.set(-w.x,-w.y,-w.z,-w.w);last[j]=w;data.push(w.x*UNIT.quat,w.y*UNIT.quat,w.z*UNIT.quat,w.w*UNIT.quat)});
  }
}
function blend(a,b,f){const m=(x,y)=>x+(y-x)*f;return {...a,x:m(a.x,b.x),z:m(a.z,b.z),hip:a.hip.clone().lerp(b.hip,f),feet:a.feet.map((o,i)=>Object.fromEntries(Object.entries(o).map(([n,x])=>[n,m(x,b.feet[i][n])]))),q:a.q.map((x,i)=>x.clone().slerp(b.q[i],f))}}
const out=Int16Array.from(data,x=>{const y=Math.round(x);if(Math.abs(y)>32767)throw new Error('too large '+x);return y});
const head=new TextEncoder().encode(JSON.stringify(table)),pad=(4-head.length%4)%4,file=new Uint8Array(4+head.length+pad+out.byteLength);
new DataView(file.buffer).setUint32(0,head.length+pad,true);file.set(head,4);file.fill(32,4+head.length,4+head.length+pad);file.set(new Uint8Array(out.buffer),4+head.length+pad);
writeFileSync(new URL('../assets/vendor/stride/lykos-moves.bin',import.meta.url),file);
console.log(takes.length,'moves',out.length/WIDTH,'pictures',file.length,'bytes');
