// A change of clothes at an awkward moment: he lies with his mantle laid aside, the story puts a jar into his hands, or a number
// in his pose is none. Found by reading, not by playing: nobody sees them until they happen once.
import test from 'node:test';
import assert from 'node:assert/strict';
import {T,dressed} from './support/hero-rig.mjs';
const {body,motion}=await dressed();let z=0;
const go=(n,v=1.5)=>{for(let i=0;i<n;i++){z+=v/60;motion.update(1/60,{x:0,y:0,z,vx:0,vz:v,vy:0,grounded:true,ground:()=>0,look:[0,0],grade:0});body.follow(1/60,motion);body.pose.write()}};
const meshes=()=>{const l=[];body.root.traverse(o=>{if(o.isMesh)l.push(o)});return l},turn=()=>new Promise(r=>setImmediate(r));
motion.place(0,0,0,0,()=>0);body.reset();await body.dress({mantle:'m-madder'});go(120);

test('a mantle laid aside stays aside when he is dressed anew',async()=>{
  const mantle=()=>{const l=meshes().filter(m=>m.name==='hero-mantle');assert.equal(l.length,1);return l[0]};
  assert(mantle().visible);motion.wraps='off';go(240,0);assert(!mantle().visible,'off');
  await body.dress({tunic:'t-cream'});assert(!mantle().visible,'at once after the change');go(60,0);assert(!mantle().visible,'and a second later');
  motion.wraps=null;go(240);assert(mantle().visible,'he takes it up again');
});
test('what he is given to carry while a garment is made is seen all the time and stays his',async()=>{
  const thing=()=>{const m=new T.Mesh(new T.BoxGeometry(.2,.2,.2),new T.MeshStandardMaterial());m.name='hero-held';m.userData.load='hydria';return m};
  const h=thing(),change=body.dress({tunic:'t-sack'});await turn();body.root.add(h);go(1);assert.equal(h.layers.mask,1,'while it is made');await change;go(1);assert.equal(h.layers.mask,1);h.removeFromParent();
  // Lying ready, and then not wanted.
  let say,ready=0;const k=thing(),held=body.dress({tunic:'t-work'},{when:new Promise(r=>{say=r}),ready:()=>ready++});await turn();body.root.add(k);while(!ready){go(1);await turn()}
  assert.equal(k.layers.mask,1);say(false);await held;go(2);assert.equal(k.layers.mask,1,'after a change that did not come');assert.equal(k.parent,body.root);
  // A maker that fails takes only its own things away.
  const was=T.BufferGeometry.prototype.setIndex,bad=body.dress({feet:'f-laced'});await turn();T.BufferGeometry.prototype.setIndex=function(){throw Error('no memory')};
  try{await bad}catch{}finally{T.BufferGeometry.prototype.setIndex=was}
  assert.equal(k.parent,body.root,'still in his hands');assert.equal(k.layers.mask,1);k.removeFromParent();
});
test('one number that is none costs his clothes a picture, not the evening',()=>{
  const nets=[...new Set(meshes().map(m=>m.userData.solver).filter(s=>s?.P))];assert.equal(nets.length,2,'tunic and mantle');
  const sick=()=>nets.reduce((a,s)=>a+s.P.reduce((n,x)=>n+!(Math.abs(x)<1e3),0),0);go(30);assert.equal(sick(),0);
  nets[0].P[1200]=NaN;go(2);assert.equal(sick(),0,'a point of the net');
  motion.wind={x:NaN,z:0};go(1);motion.wind=null;go(2);assert.equal(sick(),0,'the wind');
  const bone=body.pose.list[body.pose.at.L_Thigh].Q;bone.x=NaN;go(3);assert.equal(sick(),0,'a joint');
  assert(nets.every(s=>s.broke>0));go(60);assert.equal(sick(),0);
});
