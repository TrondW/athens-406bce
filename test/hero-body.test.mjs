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
test('no part of the stride stands still: every mark of the walk differs from the one before it',async()=>{
  const {buildRider}=await import('./support/city-rig.mjs'),{AthensCollisionWorld}=await import('../src/core/collision_world.js');
  const g=(await buildRider({world:new AthensCollisionWorld(),floor:()=>0})).hero.motion.walk,B=g.bones,N=g.pelvis.length/3,all=[];
  for(let i=0;i<N;i++){let s=0;for(let b=0;b<B;b++){let q=0;for(let j=0;j<4;j++)q+=g.q[4*(i*B+b)+j]*g.q[4*((i+1)%N*B+b)+j];s+=2*Math.acos(Math.min(1,Math.abs(q)))}all.push(s)}
  assert.ok(Math.min(...all)>.2,'a frozen mark: '+all.map(v=>v.toFixed(2)).join(' '));
});
