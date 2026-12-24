import test from 'node:test';
import assert from 'node:assert/strict';
import {T,dressed,saddled} from './support/hero-rig.mjs';
import {ride} from './support/ride.mjs';
import * as G from '../src/game/horse-gait.js';
import {HeroMotion} from '../src/game/hero-motion.js';
import {Dust} from '../src/game/horse-dust.js';

// What keeps him from being a stiff figure on moving legs: neck and head, tail and mane, the man's seat, the dust.
const horse=await saddled(),{body}=await dressed(),bones=horse.root.getObjectByName('horse-body').skeleton.bones,V=(...a)=>new T.Vector3(...a),DEG=180/Math.PI;
const least=(rows,k)=>Math.min(...rows.map(r=>r[k])),most=(rows,k)=>Math.max(...rows.map(r=>r[k])),mean=(rows,k)=>rows.reduce((a,r)=>a+r[k],0)/rows.length,swing=(rows,k)=>most(rows,k)-least(rows,k);
/** Rides a plan and keeps, from a given second on, what look() says of every step. */
const watch=(plan,from,look,spin=0)=>{let t=0;const rows=[];ride(G,{plan,spin,each(g){horse.pose(g,1/60);t+=1/60;const r=look(g);if(t>=from)rows.push(r)}});return rows};
const steady={walk:[[9,'walk']],trot:[[9,'trot']],canter:[[12,'canter']],gallop:[[15,'gallop']]},last=n=>steady[n][0][0]-3;

test('the neck works with the legs: a nod at every step of a walk, long and low at a gallop, up when he is pulled up',()=>{
  const neck=g=>{const s=Math.sin(g.yaw),c=Math.cos(g.yaw),w=horse.root.localToWorld(horse.withers.clone()),at=k=>{const p=V().applyMatrix4(bones[k].matrixWorld).sub(w);return [p.y,p.x*s+p.z*c]},poll=at(4),base=at(2);return {y:poll[0],z:poll[1],over:Math.atan2(poll[0]-base[0],poll[1]-base[1])*DEG}};
  const r=Object.fromEntries(Object.keys(steady).map(n=>[n,watch(steady[n],last(n),neck)])),cm=n=>swing(r[n],'y')*100;
  assert(cm('walk')>4&&cm('walk')<9,'walk '+cm('walk'));assert(cm('trot')<2.5,'a trotting horse carries his head still: '+cm('trot'));
  assert(cm('canter')>5&&cm('canter')<13,'canter '+cm('canter'));assert(cm('gallop')>9&&cm('gallop')<19,'gallop '+cm('gallop'));
  assert(mean(r.gallop,'over')<mean(r.walk,'over')-8,`gallop ${mean(r.gallop,'over')}, walk ${mean(r.walk,'over')}`);
  const held=watch([[14,'gallop'],[3,'halt',{hard:1}]],14,neck);assert(most(held,'over')>mean(r.gallop,'over')+15,'pulled up '+most(held,'over'));
});
test('the tail hangs when he stands, streams when he gallops, and neither tail nor mane turns over or stands out',()=>{
  const R=[[.98,-.69],[.76,-.775],[.50,-.80],[.03,-.775]].map(p=>V(0,...p));
  const look=()=>{const p=R.map((r,i)=>{const k=Math.min(i,2),b=bones[5+k];return r.clone().sub(R[k]).applyQuaternion(b.quaternion).add(b.position)}),a=i=>Math.atan2(p[i].z-p[i+1].z,p[i].y-p[i+1].y)*DEG,s=horse.sway;return {dock:a(0),mid:a(1),end:a(2),side:Math.abs(p[3].x),mane:Math.hypot(s.x,s.y,s.z)}};
  const still=watch([[9,'halt']],2,look),fast=watch(steady.gallop,last('gallop'),look);
  assert(mean(still,'mid')<25&&mean(still,'end')<20,JSON.stringify(still.at(-1)));assert(mean(fast,'dock')>50&&mean(fast,'mid')>35,JSON.stringify(fast.at(-1)));
  for(const [plan,spin] of [[steady.walk,0],[steady.canter,t=>t<5?0:.7*Math.sin((t-5)*1.4)],[steady.gallop,0],[[[14,'gallop'],[6,'halt',{hard:1}]],0]]){const r=watch(plan,1,look,spin);
    for(const k of ['dock','mid','end'])assert(least(r,k)>-35&&most(r,k)<105,`${k} ${least(r,k)}..${most(r,k)}`);assert(most(r,'side')<.62,'tip to the side '+most(r,'side'));assert(most(r,'mane')<.17,'mane '+most(r,'mane'))}
});
test('the man goes with him: forward over the withers at a gallop with his knees bent, his hips swing at a canter, back when he is pulled up',()=>{
  const sit=(plan,from)=>{
    const m=new HeroMotion(body.pose,body.clips,{scale:body.height}),k={body:horse,u:1,side:1,gait:null},P=m.pose,pitch=b=>{const o=P.list[P.at[b]],u=V(0,1,0).applyQuaternion(o.Q.clone().multiply(o.Q0.clone().invert()));return Math.atan2(u.z,u.y)*DEG};
    return watch(plan,from,g=>{k.gait=g;m.ride(1/60,k,[g.yaw,-.05]);const p=b=>P.P(b).clone(),knee=p('L_Calf');return {hips:pitch('Pelvis'),chest:pitch('Spine2'),knee:p('L_Thigh').sub(knee).angleTo(p('L_Foot').sub(knee))*DEG,off:(p('Pelvis').y*m.scale-horse.seat.y*G.SIZE)*100}});
  };
  const walk=sit(steady.walk,last('walk')),canter=sit(steady.canter,last('canter')),gallop=sit(steady.gallop,last('gallop')),stop=sit([[14,'gallop'],[2.4,'halt',{hard:1}]],14);
  assert(Math.abs(mean(walk,'chest'))<9,'walk, chest '+mean(walk,'chest'));
  assert(least(gallop,'chest')>19&&most(gallop,'chest')<40,`gallop, chest ${least(gallop,'chest')}..${most(gallop,'chest')}`);
  assert(mean(gallop,'knee')<mean(walk,'knee')-8,`knee ${mean(gallop,'knee')}, at a walk ${mean(walk,'knee')}`);
  assert(swing(canter,'hips')>12&&swing(canter,'hips')<27,'canter, hips swing '+swing(canter,'hips'));
  assert(least(stop,'chest')<-6,'pulled up, chest '+least(stop,'chest'));
  // Bareback: he never leaves the horse, he only takes his weight off its back.
  for(const r of [walk,canter,gallop,stop])assert(swing(r,'off')<9,'hips over the back '+least(r,'off')+'..'+most(r,'off'));
});
test('dust: none in the wet, little at a walk, a trail at a gallop, and it is gone again',()=>{
  const run=(v,ground,wet=0)=>{const d=new Dust();d.wet=wet;let n=0;for(let i=0;i<16;i++)n+=d.kick({x:i,y:0,z:0,v,ground,off:i%2>0});return [n,d]};
  const [walk]=run(1.6,'dirt'),[fast,d]=run(9.5,'dirt');assert(walk>0&&walk<9&&fast>2*walk,walk+' and '+fast);
  assert.equal(run(9.5,'dirt',1)[0],0);assert.equal(run(9.5,'water')[0],0);assert.equal(d.mesh.visible,true);for(let i=0;i<270;i++)d.step(1/60);assert.equal(d.mesh.visible,false);
});
