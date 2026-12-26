import {test} from 'node:test';
import assert from 'node:assert/strict';
import {T,dressed} from './support/hero-rig.mjs';

const {body,motion}=await dressed(),{gestures}=await import('../src/game/hero-gestures.js'),v=new T.Vector3();
// Every point of body, cloth, strap, bag, cap and hair, measured from the feet.
function farthest(){
  body.pose.write();body.root.updateMatrixWorld(true);let far=0,name='';
  body.root.traverse(m=>{
    if(!m.isMesh)return;m.skeleton?.update();const n=m.geometry.attributes.position.count,step=m.isSkinnedMesh?3:1;
    for(let i=0;i<n;i+=step){m.getVertexPosition(i,v);if(m.isSkinnedMesh)v.applyMatrix4(m.matrixWorld);else v.applyMatrix4(m.matrixWorld);const d=v.length();if(!(d<=far)){far=d;name=m.name}}
  });
  return [far,name];
}
const states={
  idle:{},walk:{v:1.5},brisk:{v:2.4},run:{v:4.6},sprint:{v:6.5},crouch:{v:1.2,crouch:true},rise:{v:4,grounded:false,vy:4},fall:{v:3,grounded:false,vy:-7},
  uphill:{v:2.4,ground:z=>z*.3},stairs:{v:2.4,ground:z=>.17*Math.floor(z/.34)},down:{v:2.4,ground:z=>-.17*Math.floor(z/.34)},
  vault:{v:2,vault:{u:.4,edge:{x:0,y:.9,z:.3},yaw:0}},
};
for(const [name,s] of Object.entries(states))test('nothing on him strays: '+name,()=>{
  const g=s.ground??(()=>0);motion.place(0,g(0),0,0,(x,z)=>g(z));body.reset();let z=0;
  for(let i=0;i<150;i++){
    z+=(s.v??0)/60;const y=g(z);if(s.vault)s.vault.edge={x:0,y:y+.1,z:z+.25};
    motion.update(1/60,{x:0,y,z,vx:0,vz:s.v??0,grounded:s.grounded??true,vy:s.vy??0,crouch:!!s.crouch,vault:s.vault??null,ground:(x,z)=>g(z),look:[.6,-.2],grade:0});body.follow(1/60,motion);
    if(i%25===24){const [d,n]=farthest();assert.ok(d<2.2,`${n} is ${d.toFixed(2)} m from the root in frame ${i}`)}
  }
});
test('nothing on him strays: gestures',()=>{
  motion.place(0,0,0,0,()=>0);body.reset();
  for(const [name,g] of Object.entries(gestures))for(const u of [.3,.6]){
    motion.gesture=p=>g.draw(p,u,1,motion);for(let i=0;i<20;i++){motion.update(1/60,{x:0,y:0,z:0,vx:0,vz:0,grounded:true,vy:0,ground:()=>0,look:[0,0]});body.follow(1/60,motion)}
    const [d,n]=farthest();assert.ok(d<2.2,`${name}: ${n} at ${d}`);
  }
  motion.gesture=null;
});
// Until round 10 this read the marks of the one recorded walk, legs and all. That clip is gone: trunk and arms are tables now and the legs follow
// the feet, so the same is asked, with the same limit, of what is drawn: 48 pictures of one stride, at each of his paces.
test('no part of the stride stands still: every mark of every pace differs from the one before it',async()=>{
  const {buildRider}=await import('./support/city-rig.mjs'),{AthensCollisionWorld}=await import('../src/core/collision_world.js');
  const {motion:m,body:b}=(await buildRider({world:new AthensCollisionWorld(),floor:()=>0})).hero,list=b.pose.list.slice(1);
  for(const v of [1.5,2.4,4.6,6.5]){
    m.place(0,0,0,0,()=>0);let z=0;const go=dt=>{z+=v*dt;m.update(dt,{x:0,y:0,z,vx:0,vz:v,vy:0,grounded:true,aim:0,ground:()=>0,look:[0,0]})};
    for(let i=0;i<240;i++)go(1/60);
    const dt=2*m.stride/v/48,all=[];let was=null;
    for(let i=0;i<=48;i++){go(dt);const now=list.map(b=>b.q.clone());if(was)all.push(now.reduce((s,q,k)=>s+2*Math.acos(Math.min(1,Math.abs(q.dot(was[k])))),0));was=now}
    assert.ok(Math.min(...all)>.2,`a frozen mark at ${v}: `+all.map(v=>v.toFixed(2)).join(' '));
  }
});
test('his limbs for the smoothing of the picture reach as far as he does: a glance aside turns all of his hair',()=>{
  // The ends stood in metres in a skeleton that counts in centimetres: the upper half of his head did not turn, and a line cut through his hair.
  motion.place(0,0,0,0,()=>0);body.reset();for(let i=0;i<30;i++){motion.update(1/60,{x:0,y:0,z:0,vx:0,vz:0,grounded:true,vy:0,ground:()=>0,look:[0,0]});body.follow(1/60,motion)}
  body.pose.write();body.root.updateMatrixWorld(true);const d=new T.Vector3();
  const list=body.limbs().map(({o,end,r})=>{const a=new T.Vector3().setFromMatrixPosition(o.matrixWorld),b=end.isObject3D?new T.Vector3().setFromMatrixPosition(end.matrixWorld):end.clone().applyMatrix4(o.matrixWorld);return {a,ab:b.sub(a),r}});
  for(const l of list)assert.ok(l.ab.length()>.05,'a limb of '+l.ab.length().toFixed(3)+' m');
  let hairs=0;body.root.traverse(m=>{
    if(m.name!=='hero-hair')return;const n=m.geometry.attributes.position.count;
    for(let i=0;i<n;i+=97){m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld);let best=1,of=-1;
      list.forEach(({a,ab,r},k)=>{const t=Math.min(1,Math.max(0,d.copy(v).sub(a).dot(ab)/ab.lengthSq())),far=d.addScaledVector(ab,-t).lengthSq()/r/r;if(far<best){best=far;of=k}});
      assert.equal(of,3,'hair at '+v.toArray().map(x=>x.toFixed(3)));hairs++}
  });
  assert.ok(hairs>1000);
});
