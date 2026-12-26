// What hero-lift.js promises: a load belongs to the ground or to his hands and to nobody in between. It is never out of the
// picture, never leaps, stands still until he has it, and keeps clear of his legs; and no key waits for it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
/** How far his face looks up, degrees. */
const faces=()=>{const b=p.list[p.at.Head];return Math.asin(new Vector3(0,0,1).applyQuaternion(b.Q.clone().multiply(b.Q0.clone().invert())).y)*180/Math.PI};
import {climbLab} from './support/climb-lab.mjs';
const lab=await climbLab(),{rig,w,hero,build,place}=lab,m=hero.motion,p=m.pose,KEYS=['KeyW','KeyS','ShiftLeft','AltLeft'],up=()=>KEYS.forEach(k=>rig.up(k)),IDS=['oil','hydria','pot','lump','coals','wood','jug'];
const run=(n,each)=>{for(let i=0;i<n;i++){w.update(1/60);each?.(i)}},fresh=async()=>{up();build([]);if(hero.held)hero.hold(null);run(150);place();run(150);for(const l of m.jolt.lift.left.splice(0))l.mesh.removeFromParent()};
const root=hero.body.root,world=(o,to)=>{if(o.parent!==root)return to.copy(o.position);const q=o.position;m.toWorld(q.x,q.z,to);to.y=m.y+(q.y+.0095)*m.scale;return to};
/** Follows one thing: the farthest it goes from one picture to the next, in the city or in his arms, whichever is less. */
const follow=mesh=>{let a=null,b=null;const r={far:0,gone:0,at:0,n:0};return Object.assign(()=>{r.n++;if(!mesh.visible||!mesh.parent){r.gone++;a=b=null;return}const c=world(mesh,new Vector3()),d=m.toLocal(c,new Vector3());if(a){// From standing still to his own speed it has to come: half of that is not a leap.
    const s=Math.min(c.distanceTo(a),d.distanceTo(b))-(m.speed>.3?m.speed/120:0);if(s>r.far){r.far=s;r.at=r.n}}a=c;b=d},{r})};

test('lifted, carried and set down: always in the picture, never more than 6 cm from one picture to the next',async()=>{
  for(const id of IDS){
    await fresh();await hero.hold(id);const mesh=hero.held.mesh,see=follow(mesh);run(170,see);assert.equal(mesh.parent,root);const high=mesh.position.y;hero.hold(null);assert.equal(hero.held,null);run(170,see);
    assert.equal(see.r.gone,0,`${id} is not to be seen in ${see.r.gone} pictures`);assert.ok(see.r.far<.06,`${id} leaps ${(100*see.r.far).toFixed(1)} cm, picture ${see.r.at}`);assert.ok(high>.55&&mesh.parent!==root,`${id} does not stand there afterwards`);
    const at=world(mesh,new Vector3()).clone();run(30);assert.ok(world(mesh,new Vector3()).distanceTo(at)<1e-6);
  }
});
test('it stands still until his hands have it, and the hands are on it when it goes',async()=>{
  for(const id of ['oil','hydria','pot','wood']){
    await fresh();await hero.hold(id);const o=m.jolt.lift.now,mesh=o.mesh;run(1);const at=world(mesh,new Vector3()).clone();let moved=0,off=9;
    run(170,()=>{if(o.r<=0)moved=Math.max(moved,world(mesh,new Vector3()).distanceTo(at));else if(off===9){off=0;for(const s of o.two?['L','R']:['R']){const h=p.hold(s).sub(mesh.position).applyQuaternion(mesh.quaternion.clone().invert());off=Math.max(off,mesh.geometry.boundingBox.distanceToPoint(h))}}});
    assert.ok(moved<.002,`${id} goes ${(100*moved).toFixed(1)} cm by itself`);assert.ok(off<.05,`${id}: a hand is ${(100*off).toFixed(1)} cm from where it holds it`);
  }
});
test('told to go at any moment of it he goes at once, and it goes along without a leap',async()=>{
  for(const id of ['oil','wood'])for(const [key,more] of [['KeyW'],['KeyW','ShiftLeft'],['KeyS']])for(const n of [4,14,30,44,60,95]){
    await fresh();await hero.hold(id);const mesh=hero.held.mesh,see=follow(mesh);run(n,see);if(more)rig.down(more);rig.down(key);let off=0;run(60,i=>{see();if(!off&&m.speed>.3)off=i+1});up();run(60,see);
    const say=`${id} ${key} ${more??''} after ${n}`;assert.equal(see.r.gone,0,say+' it is gone');assert.ok(see.r.far<.065,`${say}: it leaps ${(100*see.r.far).toFixed(1)} cm, picture ${see.r.at}`);assert.ok(off>0&&off<=14,`${say}: he goes after ${off} pictures`);assert.equal(hero.held.mesh,mesh);
  }
});
test('set down while he goes it comes to the ground beside his way and stays there',async()=>{
  for(const id of ['oil','wood'])for(const more of [null,'AltLeft','ShiftLeft']){
    await fresh();await hero.hold(id);run(170);if(more)rig.down(more);rig.down('KeyW');run(80);const mesh=hero.held.mesh,see=follow(mesh);see();hero.hold(null);let least=9;run(70,()=>{see();least=Math.min(least,m.speed)});up();run(20,see);
    const y=world(mesh,new Vector3()).y,box=mesh.geometry.boundingBox,say=`${id} ${more??''}`;assert.equal(see.r.gone,0,say);assert.ok(see.r.far<.065,`${say}: it leaps ${(100*see.r.far).toFixed(1)} cm, picture ${see.r.at}`);assert.ok(Math.abs(y+box.min.y*m.scale)<.01,`${say}: its foot is ${(100*(y+box.min.y*m.scale)).toFixed(1)} cm over the ground`);assert.notEqual(mesh.parent,root);assert.ok(least>.5,say+': he is held up');
  }
});
test('in passing he goes down and comes up softly, his right hand keeps to the thing until it stands, and neither hand is flung afterwards',async()=>{
  for(const id of ['hydria','oil','wood','basket'])for(const how of ['AltLeft',null]){
    await fresh();await hero.hold(id);run(170);if(how)rig.down(how);rig.down('KeyW');run(80);const at=()=>['L_Hand','R_Hand','Pelvis'].map(n=>p.P(n).clone()),O=[at(),at()],g=new Vector3(),say=`${id} ${how?'at a walk':'at a jog'}`;
    const fast=m.speed;hero.hold(null);let hips=0,hand=0,off=0,slow=0,seen=0,sky=-90;
    run(90,()=>{
      const A=at(),[B,C]=O,o=m.jolt.lift.off;if(O.n>1)hips=Math.max(hips,Math.abs(A[2].y-2*B[2].y+C[2].y)*3600);if(O.n>1)for(const i of [0,1])hand=Math.max(hand,A[i].distanceTo(B[i])*60);O.n=(O.n??0)+1;O.unshift(A);O.length=2;
      if(o&&o.a>=1){seen++;off=Math.max(off,g.copy(o.rel.R.P).applyQuaternion(o.mesh.quaternion).add(o.mesh.position).distanceTo(p.P('R_Hand')))}if(m.speed<.8*fast)slow++;sky=Math.max(sky,faces());
    });up();
    assert.ok(sky<6,`${say}: coming up he looks ${sky.toFixed(0)} degrees up`);assert.ok(hips<21,`${say}: hips ${hips.toFixed(0)} m/s2`);assert.ok(hand<4,`${say}: a hand goes at ${hand.toFixed(1)} m/s`);assert.ok(seen>30&&off<.03,`${say}: his hand is ${(100*off).toFixed(1)} cm off its place on it`);assert.ok(slow<=18,`${say}: he goes slower for ${slow} pictures`);
  }
});
test('what stands low goes to the ground in his fist too: it does not slide out of it, and wood and leeks lie down',async()=>{
  const g=new Vector3(),h=new Vector3(),d=new Vector3(),bad=[];
  for(const id of ['jug','billet','leeks','coals','lump','pot'])for(const how of ['AltLeft',null])for(const ph of [0,14]){
    await fresh();await hero.hold(id);run(170);if(how)rig.down(how);rig.down('KeyW');run(100+ph);const {mesh}=hero.held,say=`${id} ${how?'at a walk':'at a jog'}`;
    // Where the middle of his fist is on it as he carries it: there it is to stay until his hand opens.
    const own=p.hold('R',h).clone().sub(mesh.position).applyQuaternion(mesh.quaternion.clone().invert());let off=0,hand=0,seen=0;const O={};
    hero.hold(null);run(90,()=>{for(const s of ['L','R']){const P=p.P(s+'_Hand').clone();if(O[s])hand=Math.max(hand,P.distanceTo(O[s])*60);O[s]=P}
      const o=m.jolt.lift.off;if(o&&o.a>=1){seen++;off=Math.max(off,g.copy(own).applyQuaternion(o.mesh.quaternion).add(o.mesh.position).distanceTo(p.hold('R',h)))}});up();
    const left=m.jolt.lift.left.at(-1)?.mesh??mesh;if(/billet|leeks/.test(id)){left.geometry.computeBoundingBox();const b=left.geometry.boundingBox,s=['x','y','z'].sort((a,c)=>(b.max[c]-b.min[c])-(b.max[a]-b.min[a]))[0];d.set(+(s==='x'),+(s==='y'),+(s==='z')).applyQuaternion(left.quaternion);if(Math.abs(d.y)>.2)bad.push(`${say}: stands on its end (${d.y.toFixed(2)})`)}
    if(seen<30||off>.04)bad.push(`${say}: ${(100*off).toFixed(1)} cm out of his fist (${seen})`);if(hand>4.5)bad.push(`${say}: a hand goes at ${hand.toFixed(1)} m/s`);
  }
  assert.equal(bad.length,0,bad.join(', '));
});
test('it keeps clear of shins and feet while it comes up and while he walks with it',async()=>{
  const box=new Box3(),v=new Vector3(),c=new Vector3();
  for(const id of ['wood','hydria','oil','pot']){
    await fresh();await hero.hold(id);const {mesh}=hero.held,worst={d:9};
    const see=i=>{box.copy(mesh.geometry.boundingBox);const inv=mesh.quaternion.clone().invert();for(const s of ['L','R'])for(const [a,b,r] of [['_Calf','_Foot',.045],['_Foot','_Toe0',.035]])for(let j=0;j<=8;j++){v.copy(p.P(s+a)).lerp(p.P(s+b),j/8).sub(mesh.position).applyQuaternion(inv);
      // A jar is round, its handles do not count; a bundle is as wide as its box.
      box.getCenter(c);const round=id!=='wood',w=Math.min(box.max.x-box.min.x,box.max.z-box.min.z)/2-(id==='hydria'?.015:0),d=(round?Math.hypot(Math.max(0,Math.hypot(v.x-c.x,v.z-c.z)-w),Math.max(0,v.y-box.max.y,box.min.y-v.y)):box.clampPoint(v,c).distanceTo(v))-r;if(d<worst.d)Object.assign(worst,{d,i,s,a})}};
    run(170,see);const lift={...worst};worst.d=9;rig.down('AltLeft');rig.down('KeyW');run(150,see);up();
    assert.ok(lift.d>0,`${id}: ${(100*lift.d).toFixed(1)} cm into ${lift.s}${lift.a} at picture ${lift.i} of the lift`);assert.ok(worst.d>0,`${id}: ${(100*worst.d).toFixed(1)} cm into ${worst.s}${worst.a} as he walks`);
  }
});
test('snatched up in passing: his hips and his hands go to it softly, and neither hand leaps when he has it',async()=>{
  const tick=()=>new Promise(r=>setImmediate(r));
  for(const id of ['hydria','oil','wood','basket','coals'])for(const how of ['walk','jog']){
    await fresh();if(how==='walk')rig.down('AltLeft');rig.down('KeyW');run(90);await hero.hold(id);let was=null,hand=0,at=0,hips=0,slow=9;const H=[];
    for(let i=0;i<110;i++){
      w.update(1/60);await tick();const now=['L_Hand','R_Hand'].map(n=>p.P(n).clone());H.unshift(p.P('Pelvis').y);if(H.length>2)hips=Math.max(hips,Math.abs(H[0]-2*H[1]+H[2])*3600);
      if(was)now.forEach((a,k)=>{const v=a.distanceTo(was[k])*60;if(v>hand){hand=v;at=i}});was=now;slow=Math.min(slow,m.speed);
    }
    up();assert.ok(hand>1.5&&hand<5.5,`${id} at a ${how}: a hand goes at ${hand.toFixed(1)} m/s at picture ${at}`);assert.ok(hips<40,`${id} at a ${how}: hips ${hips.toFixed(0)} m/s2`);assert.ok(slow>1.2,`${id} at a ${how}: he slows to ${slow.toFixed(2)} m/s`);
  }
});
