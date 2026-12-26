// The mantle of Lykos: three ways of wearing it and laid off, over the cream tunic. It follows what he does, never tears,
// never bares him, and rests when he rests.
import {readFileSync} from 'node:fs';import {test} from 'node:test';import assert from 'node:assert/strict';import {statSync} from 'node:fs';
import {R,T,dressed} from './support/hero-rig.mjs';import {through} from './support/hero-through.mjs';import {windAt} from '../src/game/hero-parts.js';
const {body,motion}=await dressed();await body.dress({tunic:'t-cream',belt:'b-woven',mantle:'m-madder'});
const {chiton,mantle}=body.parts;let z=0;motion.place(0,0,0,0,()=>0);body.reset();
/** So many pictures at this pace, then where every point of the mantle is, seen from him. */
function go(n,v=0,wraps=null,each){
  for(let i=0;i<n;i++){z+=v/60;motion.update(1/60,{x:0,y:0,z,vx:0,vz:v,vy:0,grounded:true,ground:()=>0,look:[0,0],grade:0});motion.wraps=wraps;body.follow(1/60,motion);body.pose.write();each?.(i)}
}
const points=m=>{const p=m.userData.points(),o=[];for(let i=0;i<p.length;i+=3)o.push([p[i],p[i+1],p[i+2]]);return o};
const whole=(m,why)=>{for(const p of points(m))assert(p.every(Number.isFinite),why+': no point is lost')};
const box=m=>{const p=points(m);return {low:Math.min(...p.map(q=>q[1])),high:Math.max(...p.map(q=>q[1]))}};

test('a garment stays small: under a megabyte for a tunic, two and a fifth for the mantle with its three ways',()=>{
  for(const [f,most] of [['sack',1],['cream',1],['madder',2.2]])assert(statSync(R+`assets/dress/hero-${f}.bin`).size<most*1e6,f);
});
test('standing it hangs over the left shoulder and clear of the ground',()=>{
  go(150);const b=box(mantle);whole(mantle,'standing');assert(b.high>1.4,'over the shoulder: '+b.high);assert(b.low>.30&&b.low<.60,'lowest corner '+b.low);
  const p=points(mantle),left=p.filter(q=>q[1]>1.35&&q[0]>.03).length,right=p.filter(q=>q[1]>1.35&&q[0]<-.08).length;assert(left>400&&right<left*.02,`the right shoulder is free: ${left} ${right}`);
});
test('it follows what he does: gathered for running, let down again, girt for work, off for the water',()=>{
  const low={};go(120,1.5);low.walk=box(mantle).low;go(150,4.6);whole(mantle,'running');low.run=box(mantle).low;assert(low.run>low.walk+.05,`lifted for running: ${low.walk.toFixed(2)} ${low.run.toFixed(2)}`);
  go(200);assert(box(mantle).high>1.4&&box(mantle).low<.6,'let down');
  go(130,0,'girt');whole(mantle,'girt');assert(box(mantle).high<1.2,'round the hips: '+box(mantle).high);
  go(60,0,'off');assert(!mantle.visible,'laid off');go(140);assert(mantle.visible&&box(mantle).high>1.4,'taken again');
});
test('from one way to the next it is carried, not flung: 99 of 100 points at no more than the pace of a hand (four metres a second), none over eight',()=>{
  for(const w of ['girt',null]){let last=points(mantle);go(100,0,w,i=>{
    const p=points(mantle),v=[];for(let i=0;i<p.length;i+=7)v.push(60*Math.hypot(p[i][0]-last[i][0],p[i][1]-last[i][1],p[i][2]-last[i][2]));last=p;v.sort((a,b)=>a-b);const most=v.at(-1),near=v[Math.floor(v.length*.99)];
    assert(near<4&&most<8,`${w}, picture ${i}: ${near.toFixed(1)} and ${most.toFixed(1)} m/s`)})}
});
test('the tunic under it covers him in every way of wearing it',()=>{
  // The lowest cloth in front of and behind each thigh must reach below its middle, whichever way he goes.
  const hem=()=>{const p=[...points(chiton),...(mantle.visible?points(mantle):[])],r=[];for(const s of ['L','R']){const h=body.pose.P(s+'_Thigh'),k=body.pose.P(s+'_Calf');for(const f of [1,-1]){let low=9;for(const q of p)if(Math.abs(q[0]-h.x)<.09&&(q[2]-(h.z-z*0))*f>-.02)low=Math.min(low,q[1]);r.push((h.y-low)/(h.y-k.y))}}return Math.min(...r)};
  for(const [v,w] of [[0,null],[1.5,null],[4.6,null],[0,'girt'],[0,'off']]){let worst=9;go(150,v,w);go(40,v,w,i=>{if(i%5===0)worst=Math.min(worst,hem())});assert(worst>.35,`at ${v} m/s, ${w}: the hem reaches ${worst.toFixed(2)} of the thigh`)}
});

test('on a stair his skirt hangs from his hips, whatever his place does under him',async()=>{
  // His place springs 17 cm in one picture there; that once threw the skirt up: going down, half of the hem was .33 to .43 m over the higher
  // knee at worst and .13 to .19 at most times. Now .13 at worst and .01 at most times; the limits lie between.
  for(const wear of [{tunic:'t-cream',belt:'b-woven',mantle:'m-madder'},{tunic:'t-sack',belt:'b-cord',mantle:null}]){
    await body.dress(wear);const c=body.parts.chiton;motion.place(0,0,0,0,()=>0);body.reset();z=0;go(60);
    const p=points(c),low=Math.min(...p.map(q=>q[1])),hem=[];p.forEach((q,i)=>{if(q[1]<low+.06)hem.push(i)});assert(hem.length>100);
    for(const way of [1,-1]){
      const g=z=>way*.17*Math.floor(z/.34),over=[];motion.place(0,0,0,0,(x,z)=>g(z));body.reset();z=0;
      for(let i=0;i<150;i++){z+=1.6/60;motion.update(1/60,{x:0,y:g(z),z,vx:0,vz:1.6,vy:0,grounded:true,ground:(x,z)=>g(z),look:[0,0],grade:0});body.follow(1/60,motion);body.pose.write();
        if(i>20&&i%4===0){const q=points(c),knee=Math.max(body.pose.P('L_Calf').y,body.pose.P('R_Calf').y),h=hem.map(i=>q[i][1]-knee).sort((a,b)=>a-b);over.push(h[h.length>>1])}}
      over.sort((a,b)=>a-b);const mid=over[over.length>>1],most=over.at(-1);assert(mid<.08&&most<.25,`${wear.tunic}, ${way>0?'up':'down'}: half of the hem ${mid.toFixed(2)} over his knee, at worst ${most.toFixed(2)}`)}
  }
});
// The knee of the leg that swings forward once stood 35 mm out of the skirt in a run and 12 in a walk.
test('his thighs stay behind the skirt: not at all through it at a walk, five millimetres at most in a run',async()=>{
  for(const [wear,run] of [[{tunic:'t-sack',belt:'b-cord',mantle:null},5],[{tunic:'t-cream',belt:'b-woven',mantle:null},5]]){
    await body.dress(wear);const deep=through(body);for(const [v,most] of [[1.5,0],[2.9,1],[4.6,run]]){motion.place(0,0,0,0,()=>0);motion.wraps=null;body.reset();z=0;let worst=0;go(90,v);go(66,v,null,i=>{if(i%3===0)worst=Math.max(worst,deep())});assert(worst<=most+.05,`${wear.tunic} at ${v} m/s: ${worst.toFixed(1)} mm through`)}
  }
});
test('with both hands full it is rolled round his hips by itself; sitting down he keeps it on',async()=>{
  await body.dress({tunic:'t-cream',belt:'b-woven',mantle:'m-madder'});const m=body.parts.mantle,P=body.pose,hold=(n,up,horse)=>{
    for(let i=0;i<n;i++){motion.update(1/60,{x:0,y:0,z:0,vx:0,vz:0,vy:0,grounded:true,ground:()=>0,look:[0,0],grade:0});motion.wraps=null;motion.moving=false;motion.speed=0;motion.riding=horse?{u:1}:null;
      if(up)for(const s of ['L','R'])P.reach(s,new T.Vector3(s==='L'?.2:-.2,1.75,.3),{});if(horse)for(const s of ['L','R'])P.bend(s+'_Thigh',new T.Vector3(1,0,0),-1.0);P.refresh?.();body.follow(1/60,motion);P.write()}return Math.max(...points(m).map(q=>q[1]))};
  motion.place(0,0,0,0,()=>0);body.reset();assert(hold(60)>1.4,'on the shoulder');assert(hold(110,true)<1.25,'his hands over his head on a wall');assert(hold(200)>1.4,'and up again');assert(hold(110,false,true)<1.25,'on a horse');motion.riding=null;assert(hold(200)>1.4);
});
// A wind of two or three metres a second opened its folds within a second: the lower edge sank from 59 to 42 cm and stayed there.
// Since round 3 it hangs as in the owner's six views, to the middle of his calves: at rest the lowest corner is at 44 cm, no longer at 58. The room
// allowed about that is as narrow as before.
test('in an ordinary wind it stays in its folds while he stands, and finds them again after a run',async()=>{
  await body.dress({tunic:'t-cream',belt:'b-woven',mantle:'m-madder'});const m=body.parts.mantle,low=()=>box(m).low;let t=0;
  const wind=(n,yaw,u)=>{for(let i=0;i<n;i++){t+=1/60;windAt(motion.wind,t,1);z+=u/60;motion.update(1/60,{x:0,y:0,z,vx:0,vz:u,vy:0,grounded:true,face:yaw,ground:()=>0,look:[yaw,0],grade:0});motion.wraps=null;body.follow(1/60,motion);body.pose.write()}};
  motion.wind={x:0,z:0};for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){motion.place(0,0,0,yaw,()=>0);body.reset();z=0;t=0;wind(300,yaw,0);assert(low()>.39&&low()<.49,`facing ${yaw.toFixed(1)}: lowest edge ${low().toFixed(2)}`)}
  motion.place(0,0,0,0,()=>0);body.reset();z=0;wind(200,0,4.6);wind(270,0,0);assert(low()>.39,`after a run: ${low().toFixed(2)}`);motion.wind={x:0,z:0};
});
// Seen from three metres or more nothing looked it up again, and the tunic kept a hole in the chest where the mantle had lain.
// Now no thread is left out any more (up to round 2 a number over 1.5 meant: not drawn); what lies under the mantle is only laid deeper.
test('taken off, the mantle leaves the tunic whole, near and far',async()=>{
  await body.dress({tunic:'t-cream',belt:'b-woven',mantle:'m-madder'});const net=body.parts.chiton.userData.net,hidden=()=>{let k=0;for(let i=0;i<net.length;i+=4)if(net[i+3]>.2&&net[i+1]>1.1)k++;return k};
  for(const far of [1,5,12]){body.see(far,56,1);motion.place(0,0,0,0,()=>0);motion.wraps=null;body.reset();z=0;go(120);const under=hidden();go(150,0,'girt');const left=hidden();assert(under>20&&left===0,`from ${far} m: ${under} places under it, then ${left}`)}
  body.see(1,56,1);for(const f of ['weave','loom'])assert(!/\bdiscard\b/.test(readFileSync(new URL(`../src/game/hero-${f}.js`,import.meta.url),'utf8')),f+': no triangle is dropped');
});
test('two cloths on him do not share what they know of his limbs',()=>{
  const limbs=[],seen=new Set();
  // The mantle moves first: did it use up the way of a leg, the tunic would see every leg stand still, and be struck through.
  return dressed().then(async({body:b,motion:m})=>{const {ClothSolver}=await import('../src/game/hero-cloth-solver.js'),step=ClothSolver.prototype.step;
    ClothSolver.prototype.step=function(...a){seen.add(this);return step.apply(this,a)};try{await b.dress({tunic:'t-cream',belt:'b-woven',mantle:'m-madder'});m.place(0,0,0,0,()=>0);b.reset();seen.clear();m.update(1/60,{x:0,y:0,z:0,vx:0,vz:0,vy:0,grounded:true,ground:()=>0,look:[0,0],grade:0});b.follow(1/60,m)}finally{ClothSolver.prototype.step=step}
    for(const s of seen)limbs.push(...s.limbs);assert(seen.size===2,'tunic and mantle');assert.equal(new Set(limbs.map(l=>l.old)).size,limbs.length)});
});
// Before there was a loss for what flies high, a hard start and three steps down stood the end of it 43 cm above his neck; now it stays 19 cm under it.
test('at a hard start and down a stair the ends of the mantle fly behind him, never over his shoulder',()=>{
  const G=down=>(x,q)=>down&&q>2.2?-.17*Math.floor((q-2.2)/.34+1):0;
  for(const down of [false,true]){
    const g=G(down);let q=0,v=0;motion.place(0,0,0,0,g);motion.wraps=null;body.reset();
    const step=()=>{motion.update(1/60,{x:0,y:g(0,q),z:q,vx:0,vz:v,vy:0,grounded:true,ground:g,look:[0,0],grade:0});body.follow(1/60,motion);body.pose.write()};
    for(let i=0;i<40;i++)step();
    for(let i=0;i<130;i++){
      v=Math.min(2.9,v+2.9/12);q+=v/60;step();if(i%8)continue;const neck=body.pose.P('Neck').y,hip=body.pose.P('Pelvis').z;let top=-9;for(const p of points(mantle))if(hip-p[2]>.32)top=Math.max(top,p[1]-neck);
      assert(top<-.05,`${down?'stair':'level'}, picture ${i}: ${top.toFixed(2)} m from his neck`);
    }
  }
});
