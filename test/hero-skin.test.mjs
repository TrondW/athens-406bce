// His body below the neck (src/game/hero-skin.js, hero-hands.js; pipeline/build_hero_body.py).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {T,dressed} from './support/hero-rig.mjs';
import {readHeroBody} from '../src/game/hero-skin.js';

const R=new URL('../',import.meta.url),raw=readFileSync(new URL('generated/people/hero-body.bin',R)),H=readHeroBody(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
const {body,motion}=await dressed(),{pose,parts,root}=body,mesh=parts.body,at=n=>pose.list[pose.at[n]],v=new T.Vector3(),w=new T.Vector3(),turned=q=>2*Math.acos(Math.min(1,Math.abs(q.w))),X=new T.Vector3(1,0,0);
const bone=n=>mesh.skeleton.bones[H.joints.indexOf(n)];

test('three meshes on one list of points, light to carry',()=>{
  assert.deepEqual(H.tiers.map(t=>t.name),['near','walk','far']);assert.ok(H.tier.near.triangles>35000&&H.tier.near.triangles<50000);assert.ok(H.tier.walk.triangles<16000&&H.tier.far.triangles<4500);
  for(const t of H.tiers){let most=0;for(let i=t.start;i<t.start+t.count;i++)most=Math.max(most,H.a.index[i]);assert.ok(most<t.points,t.name)}
  const all=['hero-body.bin','hero-body.jpg','hero-body-form.jpg'].reduce((s,n)=>s+statSync(new URL('generated/people/'+n,R)).size,0);assert.ok(all<3.5e6,all+' bytes');
  for(let i=0;i<H.points;i++){let s=0;for(let k=0;k<4;k++){s+=H.a.skinWeight[4*i+k];assert.ok(H.a.skinIndex[4*i+k]<H.joints.length)}assert.equal(s,255)}
});
test('head and body end in one line, in every pose',()=>{
  // At the mesh for near by, where both draw every point of the line. (The lighter heads leave points of it out; those lie still while the skin round a lifted arm is drawn even, and are not seen.)
  const head=parts.head;for(let i=0;i<4;i++)body.see(1,45,1);head.skeleton.update();
  const gap=()=>{pose.write();root.updateMatrixWorld(true);mesh.skeleton.update();head.skeleton.update();const h=[];for(let i=0;i<head.geometry.attributes.position.count;i++){if(head.geometry.attributes.position.getY(i)<1.56)h.push(head.getVertexPosition(i,new T.Vector3()))}
    let most=0;for(const i of H.rim){mesh.getVertexPosition(i,v);let d=1;for(const q of h)d=Math.min(d,q.distanceToSquared(v));most=Math.max(most,Math.sqrt(d))}return most};
  pose.rest();assert.ok(gap()<.0006,'at rest '+gap());
  pose.bend('Neck',X,.4);pose.bend('L_UpperArm',new T.Vector3(0,0,1),1.2);pose.bend('L_Clavicle',new T.Vector3(0,0,1),.3);assert.ok(gap()<.0012,'bent '+gap());
});
test('the joints between go half the way, and the arm turns bit by bit',()=>{
  const follow=()=>{pose.write();body.root.updateMatrixWorld(true)};
  motion.place(0,0,0,0,()=>0);body.reset();for(let i=0;i<30;i++){motion.update(1/60,{x:0,y:0,z:0,vx:0,vz:0,vy:0,grounded:true,ground:()=>0,look:[0,0]});body.follow(1/60,motion)}follow();
  for(const h of H.helpers.filter(h=>h.kind==='half')){const j=at(h.at),full=turned(j.q.clone().multiply(j.q0.clone().invert()));assert.ok(Math.abs(turned(bone(h.name).quaternion)-full/2)<.02,h.name)}
  assert.equal(pose.long.length,2);assert.ok(pose.long.every(l=>l.bones.length===2));
});
test('a bent elbow and knee keep their flesh',()=>{
  // The limb seen across: how thick it is just at the joint, bent, against how thick it was straight.
  const p=mesh.geometry.userData.rest,near=(n,r)=>{const c=at(n).P0,l=[];for(let i=0;i<p.length/3;i++)if(v.fromArray(p,3*i).distanceTo(c)<r)l.push(i);return l};
  const size=(l,a)=>{root.updateMatrixWorld(true);mesh.skeleton.update();const q=l.map(i=>mesh.getVertexPosition(i,new T.Vector3())),c=q.reduce((s,x)=>s.add(x),new T.Vector3()).divideScalar(q.length),d=q.map(x=>Math.abs(x.sub(c).dot(a))).sort((x,y)=>x-y);return d[Math.floor(d.length*.95)]};
  for(const [n,axis,r] of [['L_Calf',X,.065],['L_Forearm',at('L_Hand').P0.clone().sub(at('L_Forearm').P0).cross(at('L_Forearm').P0.clone().sub(at('L_UpperArm').P0)).normalize(),.045]]){
    const tip=n==='L_Calf'?'L_Foot':'L_Hand',way=n==='L_Calf'?-1:1,l=near(n,r),go=a=>{pose.rest();pose.bend(n,axis,a);const z=pose.P(tip).z;body.follow(0,motion);return [size(l,axis),z*way]},[straight]=go(0),[bent]=[go(1.8),go(-1.8)].sort((a,b)=>b[1]-a[1])[0];assert.ok(bent>.90*straight,`${n}: ${(1e3*straight).toFixed(0)} and ${(1e3*bent).toFixed(0)} mm`);
  }
});
test('muscles: none tears the skin, and those that work are the ones that carry',()=>{
  const {pullId}=H.a,names=H.muscles;assert.equal(names.length,18);let most=0;for(const i of pullId)most=Math.max(most,i);assert.ok(most<=names.length);
  // Points that lie in one place (the flat layout is cut there) move alike.
  const seen=new Map(),{pullA,pullB,position}=H.a;for(let i=0;i<H.points;i++){const k=position.slice(3*i,3*i+3).join(),s=[pullId[2*i],pullA[4*i+3],pullId[2*i+1],pullB[4*i+3]].join();if(seen.has(k))assert.equal(seen.get(k),s);else seen.set(k,s)}
});
test('the far one is a real one',()=>{
  const g=mesh.geometry;for(const [metres,name] of [[1,'near'],[20,'far']]){for(let i=0;i<4;i++)body.see(metres,45,1);assert.equal(g.drawRange.count,H.tier[name].count);assert.equal(g.drawRange.start,H.tier[name].start)}
});
// ---- what a player saw go wrong in the first round
const Z=new T.Vector3(0,0,1),Y=new T.Vector3(0,1,0),throwArm=(s,x,z,y)=>{pose.bend(s+'_UpperArm',X,x);pose.bend(s+'_UpperArm',Z,z);pose.bend(s+'_UpperArm',Y,y)};
test('no joint between springs: it never moves more in a picture than its own joint and five degrees',()=>{
  // A limb thrown about as nobody would: every picture somewhere else, past every angle at which a turn could come round the other way.
  const own=h=>/shoulder|elbow|wrist|up\d|turn\d/.test(h.name)?['UpperArm','Forearm','Hand','Clavicle']:['Thigh','Calf','Foot','Toe0'],list=H.helpers.filter(h=>h.kind!=='finger');let was=null,joints=null,worst=0,name='';
  let seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647;let k=[0,0,0,0,0,0];
  for(let i=0;i<400;i++){
    k=k.map(v=>v+(random()-.5)*(i%40<4?2.4:.35));pose.rest();for(const s of ['L','R']){throwArm(s,k[0],k[1]*.8,k[2]);pose.bend(s+'_Forearm',X,-1.3+1.3*Math.sin(k[3]));pose.bend(s+'_Hand',Y,1.2*Math.sin(k[4]));pose.bend(s+'_Calf',X,1.4+1.3*Math.sin(k[5]))}
    pose.write();const q=list.map(h=>bone(h.name).quaternion.clone()),j=new Map(pose.list.map((o,n)=>[n,o.q.clone()]));
    if(was)list.forEach((h,n)=>{const s=h.name.slice(0,2);let may=0;for(const o of own(h)){const a=pose.at[s+o];may=Math.max(may,j.get(a).angleTo(joints.get(a)))}const over=(q[n].angleTo(was[n])-may)*180/Math.PI;if(over>worst){worst=over;name=h.name}});
    was=q;joints=j;
  }
  assert.ok(worst<5,name+' '+worst.toFixed(1));
});
test('the armpit opens as a fold does: no edge is drawn out, the arm may go where it likes',()=>{
  const rest=mesh.geometry.userData.rest,I=H.a.index,t0=H.tier.near,edges=new Map(),c=at('L_UpperArm').P0,p=(i,o)=>o.fromArray(rest,3*i);
  for(let t=t0.start;t<t0.start+t0.count;t+=3)for(const [a,b] of [[0,1],[1,2],[2,0]]){const i=I[t+a],j=I[t+b];if(i<j&&p(i,v).distanceTo(c)<.15&&p(i,v).distanceTo(p(j,w))>.003)edges.set(i+'-'+j,[i,j,p(i,v).distanceTo(p(j,w))])}
  // The strip that lies hidden beneath the skin of the neck is not looked at: it sinks under the edge when the arm goes up.
  {const under=new Set(H.lip);for(const [k,e] of edges)if(under.has(e[0])||under.has(e[1]))edges.delete(k)}
  assert.ok(edges.size>1200);for(let i=0;i<4;i++)body.see(1,45,1);
  const long=()=>{pose.write();root.updateMatrixWorld(true);mesh.skeleton.update();const k=root.scale.x,l=[...edges.values()].map(([i,j,d])=>mesh.getVertexPosition(i,v).distanceTo(mesh.getVertexPosition(j,w))/d);void k;return l.sort((x,y)=>y-x)};
  const lip=new Set(H.lip),faces=[];for(let t=t0.start;t<t0.start+t0.count;t+=3){const f=[I[t],I[t+1],I[t+2]];if(!f.some(i=>lip.has(i))&&f.every(i=>p(i,v).distanceTo(c)<.17))faces.push(f)}assert.ok(faces.length>1200);
  const P=[0,1,2].map(()=>new T.Vector3()),N=new T.Vector3(),turned=()=>{let n=0;for(const f of faces){f.forEach((i,k)=>mesh.getVertexPosition(i,P[k]));P[1].sub(P[0]);P[2].sub(P[0]);P[1].cross(P[2]);if(P[1].length()<1e-7)continue;N.set(0,0,0);for(const i of f){v.fromBufferAttribute(mesh.geometry.attributes.normal,i);v.toArray(M4);mesh.applyBoneTransform(i,w.fromBufferAttribute(mesh.geometry.attributes.position,i));const a=w.clone();mesh.applyBoneTransform(i,w.fromBufferAttribute(mesh.geometry.attributes.position,i).add(v.multiplyScalar(1e-3)));N.add(w.sub(a).normalize())}if(P[1].normalize().dot(N.normalize())<-.1)n++}return n},M4=[];
  // Which way the arm points: hanging, forward, over the eyes, to the side, up, across, behind.
  for(const [n,way] of Object.entries({hang:[.12,-.98,-.05],forward:[.1,-.1,1],brow:[.04,.53,.85],eyes:[.39,.67,.63],side:[.95,.11,.28],up:[.05,.99,.1],across:[-.35,-.2,.9],swim:[.5,.6,.6],back:[.3,-.6,-.7]})){
    pose.rest();const arm=at('L_UpperArm'),from=at('L_Forearm').P.clone().sub(arm.P).normalize(),q=new T.Quaternion().setFromUnitVectors(from,new T.Vector3(...way).normalize());pose.setQ('L_UpperArm',q.multiply(arm.Q));
    const l=long();assert.ok(l[0]<2.5,`${n}: ${l.slice(0,6).map(x=>x.toFixed(2))}`);
    // And hardly a face of the shoulder looks inwards: one that does is a dark speck.
    const n0=turned();assert.ok(n0<=12,`${n}: ${n0} faces turned`);
  }
  pose.rest();pose.write();
});
test('what he carries lies in his hand: no finger deeper than two millimetres, three fingers and the palm on it',async()=>{
  const {check}=await import('../pipeline/fit_hero_grips.mjs'),l=check();for(const id of ['bucket','basket','olives','wood','jug','billet','leeks','coals','lump','oil','pot'])assert.ok(Object.keys(l).some(k=>k.startsWith(id+' ')),id);
  for(const [k,m] of Object.entries(l)){assert.ok(m.deep<2.05,`${k}: ${m.deep.toFixed(1)} mm under the surface`);assert.ok(m.palm<3,`${k}: palm ${m.palm.toFixed(1)}`);assert.ok(m.near.filter(d=>d<3).length>=3,`${k}: ${m.near.map(d=>d.toFixed(1))}`)}
});
test('the first picture has the shapes of the flesh too, also when nothing moves after it',()=>{
  // Once the skin was laid back to rest when the mesh was put to its distance, after the last movement: lumps on a still man.
  pose.rest();pose.bend('L_UpperArm',X,-1.4);pose.write();const g=mesh.geometry.attributes.position,a=g.array.slice();for(const d of [20,1])for(let i=0;i<4;i++)body.see(d,45,1);let far=0;for(let i=0;i<3*H.tier.near.points;i++)far=Math.max(far,Math.abs(a[i]-g.array[i]));assert.ok(far<1e-5,far+'');
  pose.rest();pose.write();
});
test('the neck keeps its breadth while his face moves',()=>{
  // hero-head.js writes the points of an expression over the neck that hero-skin.js has given him.
  const p=parts.head.geometry.attributes.position,step=()=>{pose.rest();body.follow(1/60,motion);pose.write()},all=v=>Object.fromEntries(body.face.names.map(n=>[n,v]));body.face.hold=all(0);step();
  const was=p.array.slice(),back=[];for(let i=0;i<p.count;i++){const y=was[3*i+1];if(y>1.505&&y<1.58&&was[3*i+2]<-.03)back.push(i)}assert.ok(back.length>60);
  body.face.hold={...all(0),jawOpen:1};step();let most=0;for(const i of back)for(let k=0;k<3;k++)most=Math.max(most,Math.abs(p.array[3*i+k]-was[3*i+k]));assert.ok(most<.003,'the nape '+(1e3*most).toFixed(1)+' mm');
  // Also in the very picture in which he comes nearer: the face writes its points for the finer mesh then, and nothing else moves.
  for(let i=0;i<4;i++)body.see(1,45,1);step();const kept=p.array.slice();for(const d of [6,1])for(let i=0;i<4;i++)body.see(d,45,1);let off=0;for(let i=0;i<p.count;i++)if(kept[3*i+1]<1.62)for(let k=0;k<3;k++)off=Math.max(off,Math.abs(p.array[3*i+k]-kept[3*i+k]));assert.ok(off<1e-5,`the neck when he comes near: ${(1e3*off).toFixed(1)} mm`);
  body.face.hold=all(0);step();
  // Neck and face come back to the very number. Below them, on the shoulders, the head's skin lies in the net that hero-relax.js
  // draws even, and that breathes with him: with a face that never moved it wanders by .03 mm in thirty pictures. This test
  // took that for the face; there the limit is a twentieth of a millimetre, and on the neck it is a hundred times finer than it was.
  let far=0,shoulder=0;for(let i=0;i<was.length;i++){const e=Math.abs(p.array[i]-was[i]);if(was[i-i%3+1]>1.49)far=Math.max(far,e);else shoulder=Math.max(shoulder,e)}
  assert.ok(far<1e-7,'back at rest '+far);assert.ok(shoulder<5e-5,'the shoulders '+shoulder);body.face.hold=null;
});

test('barefoot he stands on heel, ball and every toe, flat on the ground',async()=>{
  // hero.js sets him 9.5 mm up, as high as his sandals are thick.
  await body.dress({feet:'f-bare'});for(let i=0;i<4;i++)body.see(1,45,1);const step={x:0,y:0,z:0,vx:0,vz:0,vy:0,grounded:true,ground:()=>0,look:[0,0]};motion.place(0,0,0,0,()=>0);body.reset();
  for(let i=0;i<60;i++){motion.update(1/60,step);body.follow(1/60,motion);pose.write()}root.updateMatrixWorld(true);mesh.skeleton.update();
  const rest=mesh.geometry.userData.rest,low={},flat={};for(let i=0;i<H.points;i++){
    const x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2];if(y>.03||x<0)continue;const k=z<-.03?'heel':z>.06&&z<.11?'ball':z>.125?'toe'+Math.min(4,Math.max(0,Math.floor((x-.105)/.02))):null;if(!k)continue;
    const h=(mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).y+.0095*root.scale.y)*1e3;low[k]=Math.min(low[k]??99,h);if(h<1)flat[k]=(flat[k]??0)+1}
  assert.ok(Object.keys(low).length>=6,Object.keys(low).join());for(const [k,h] of Object.entries(low)){assert.ok(h>-1&&h<1,`${k} ${h.toFixed(1)} mm over the ground`);assert.ok(flat[k]>=3,`${k} rests on ${flat[k]} points`)}
  await body.dress({feet:'f-plain'});
});
test('his neck is upright under the hair and turns out into the shoulder in one curve',()=>{
  const p=parts.head.geometry.attributes.position,I=parts.head.geometry.index,half=y=>{let m=0;for(let t=0;t<H.tier.near.count&&t<I.count;t++){const i=I.getX(t);if(Math.abs(p.getY(i)-y)<.0045&&p.getZ(i)<.01)m=Math.max(m,Math.abs(p.getX(i)))}return m*1e3};
  for(let i=0;i<4;i++)body.see(1,45,1);const w=[1.595,1.58,1.565,1.55,1.535,1.52].map(half),say=w.map(x=>x.toFixed(0)).join(' ');
  assert.ok(w[2]-w[0]<8,'upright above: '+say);assert.ok(w[5]-w[4]>w[3]-w[2]&&w[4]-w[3]>w[2]-w[1]-1,'wider and wider below: '+say);for(let k=1;k<6;k++)assert.ok(w[k]>=w[k-1]-1.5,'no step: '+say);
});
