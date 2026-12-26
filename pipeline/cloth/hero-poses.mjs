// Lykos for the loom: his body at rest and the stances his clothes are draped in, as the game moves him.
//   node pipeline/cloth/hero-poses.mjs OUT.pose        read by hero_drape.py (class Body of garments.py)
// Metres in his own space (scale 1), feet at 0, facing +z. For each stance and joint twelve numbers: from rest to there.
import {writeFileSync} from 'node:fs';
import {T,dressed} from '../../test/support/hero-rig.mjs';
import {carryArm,ARMS} from '../../src/game/hero-carry-arm.js';
const {body,motion}=await dressed(),{pose,root,parts}=body,V=(...a)=>new T.Vector3(...a);
pose.write();root.updateMatrixWorld(true);
const inv=()=>root.matrixWorld.clone().invert(),skins=[...new Set([parts.body,parts.hands,parts.head].filter(Boolean)),...(()=>{const l=[];root.traverse(o=>{if(o.name==='hero-chest')l.push(o)});return l})()];
const bones=[],index=new Map();for(const m of skins)for(const b of m.skeleton.bones)if(!index.has(b)){index.set(b,bones.length);bones.push(b)}
const I0=inv(),rest=bones.map(b=>I0.clone().multiply(b.matrixWorld).invert());
const P=[],BI=[],BW=[],IX=[],part=[];
skins.forEach((m,k)=>{
  const g=m.geometry,off=P.length/3,v=V(),own=g.userData.rest,keep=g.attributes.position.array;if(own){const all=keep.slice();all.set(own.subarray(0,Math.min(own.length,all.length)));g.attributes.position.array=all}
  for(let i=0;i<g.attributes.position.count;i++){
    m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld).applyMatrix4(I0);P.push(v.x,v.y,v.z);part.push(k);let sum=0;for(let c=0;c<4;c++)sum+=g.attributes.skinWeight.getComponent(i,c);
    for(let c=0;c<4;c++){BI.push(index.get(m.skeleton.bones[g.attributes.skinIndex.getComponent(i,c)])??0);BW.push(g.attributes.skinWeight.getComponent(i,c)/(sum||1))}
  }
  if(own)g.attributes.position.array=keep;
  const ix=g.index?g.index.array:Array.from({length:g.attributes.position.count},(_,i)=>i);for(const i of ix)IX.push(i+off);
});
const frames=[],poses={};
const take=()=>{pose.write();root.updateMatrixWorld(true);const I=inv(),out=new Float32Array(12*bones.length),M=new T.Matrix4();bones.forEach((b,i)=>{M.copy(I).multiply(b.matrixWorld).multiply(rest[i]);const e=M.elements;out.set([e[0],e[4],e[8],e[12],e[1],e[5],e[9],e[13],e[2],e[6],e[10],e[14]],12*i)});return out};
const keep=(id,rows,seconds=0,loop=false)=>{poses[id]={row:frames.length,frames:rows.length,seconds,loop};frames.push(...rows)};
const local=()=>({l:pose.list.map(b=>[b.p.clone(),b.q.clone()]),f:pose.fingers.map(f=>f.q.clone())}),set=s=>{pose.list.forEach((b,i)=>{b.p.copy(s.l[i][0]);b.q.copy(s.l[i][1])});pose.fingers.forEach((f,i)=>f.q.copy(s.f[i]));pose.refresh()};
const mix=(a,b,t)=>set({l:a.l.map(([p,q],i)=>[p.clone().lerp(b.l[i][0],t),q.clone().slerp(b.l[i][1],t)]),f:a.f.map((q,i)=>q.clone().slerp(b.f[i],t))});
const ease=t=>t*t*(3-2*t),way=(id,a,b,n,A=a,B=b)=>{const rows=[];for(let k=0;k<=n;k++){mix(a,b,ease(k/n));rows.push(take())}keep(id,rows)};
pose.rest();keep('rest',[take()]);
const stand=(n=240)=>{motion.place(0,0,0,0,()=>0);body.reset();for(let i=0;i<n;i++)motion.update(1/60,{x:0,y:0,z:0,vx:0,vz:0,vy:0,grounded:true,ground:()=>0,look:[0,0],grade:0})};
stand();const idle=local();keep('idle',[take()]);
// Arms out to the sides, so that a tunic can be pulled over them.
for(const [s,x] of [['L',1],['R',-1]]){const d=V(x,.08,0);pose.swing(s+'_UpperArm',pose.P(s+'_Forearm').clone().sub(pose.P(s+'_UpperArm')),d);pose.swing(s+'_Forearm',pose.P(s+'_Hand').clone().sub(pose.P(s+'_Forearm')),d)}
const spread=local();keep('spread',[take()]);way('lower',spread,idle,40);
// The left forearm carries the mantle (hero-mantle.js).
set(idle);carryArm(pose,1);const carry=local();keep('carry',[take()]);way('toCarry',idle,carry,30);
// Running: the hand with the front of it at the breastbone.
set(idle);carryArm(pose,1,ARMS.gathered);const gather=local();keep('gather',[take()]);way('toGather',carry,gather,40);
// Ready to be wrapped: the right arm is held away while the cloth passes under it.
set(carry);{const d=V(-1,-.12,.05);pose.swing('R_UpperArm',pose.P('R_Forearm').clone().sub(pose.P('R_UpperArm')),d);pose.swing('R_Forearm',pose.P('R_Hand').clone().sub(pose.P('R_Forearm')),d)}const wrap=local();keep('wrap',[take()]);way('unwrap',wrap,carry,40);
// The same with the front already gathered in his left hand: that arm lies under the cloth from the start.
set(gather);{const d=V(-1,-.12,.05);pose.swing('R_UpperArm',pose.P('R_Forearm').clone().sub(pose.P('R_UpperArm')),d);pose.swing('R_Forearm',pose.P('R_Hand').clone().sub(pose.P('R_Forearm')),d)}const wrapG=local();keep('wrapGathered',[take()]);way('unwrapGathered',wrapG,gather,40);
// Both arms down but the right one held away, then the left forearm comes up under the cloth.
set(idle);{const d=V(-1,-.12,.05);pose.swing('R_UpperArm',pose.P('R_Forearm').clone().sub(pose.P('R_UpperArm')),d);pose.swing('R_Forearm',pose.P('R_Hand').clone().sub(pose.P('R_Forearm')),d)}const open=local();keep('open',[take()]);way('lift',open,wrap,40);
for(const [id,v] of [['walk',1.5],['run',4.6]]){
  motion.place(0,0,0,0,()=>0);body.reset();let z=0,last=null,on=false;const rows=[];
  for(let i=0;i<900;i++){z+=v/60;motion.update(1/60,{x:0,y:0,z,vx:0,vz:v,vy:0,grounded:true,ground:()=>0,look:[0,0],grade:0});const p=motion.phase;if(i>240&&last!==null&&p<last-.5){if(on)break;on=true}if(on)rows.push(take());last=p}
  keep(id,rows,rows.length/60,true);
}
const arrays={position:Float32Array.from(P),bw:Float32Array.from(BW),bi:Uint32Array.from(BI),index:Uint32Array.from(IX),part:Uint32Array.from(part),pose:Float32Array.from(frames.flatMap(f=>[...f]))};
const joints=rest.map(m=>{const e=m.clone().invert().elements;return [e[12],e[13],e[14]]}),head={sex:'hero',bones:bones.map(b=>b.name.replace(/^Bip01_/,'')),joints,poses,arrays:{}};let at=0;
for(const [k,a] of Object.entries(arrays)){head.arrays[k]=[at,a.length,a instanceof Uint32Array?'u4':'f4'];at+=a.byteLength}
let j=Buffer.from(JSON.stringify(head));j=Buffer.concat([j,Buffer.alloc(-j.length&3,32)]);const n=Buffer.alloc(4);n.writeUInt32LE(j.length);
writeFileSync(process.argv[2],Buffer.concat([n,j,...Object.values(arrays).map(a=>Buffer.from(a.buffer))]));
console.log(P.length/3,'points',IX.length/3,'triangles',bones.length,'joints',JSON.stringify(poses));
