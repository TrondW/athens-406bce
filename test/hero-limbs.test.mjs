// A knee and an elbow bend one way, and only so far; the plane of a knee does not leap. In everything he does, and on a flight of stairs
// at every gait from twelve places before the first step. Round 3 of the movement: running up a flight his knee used to fold to 177 degrees.
import test from 'node:test';
import assert from 'node:assert/strict';
import {flightLab,limbs,gait,median} from './support/flight-lab.mjs';
import {climbLab} from './support/climb-lab.mjs';

const {rig,run,m}=await flightLab(),GAITS=['walk','jog','run','sprint'],lane=[30,0],twelve=Array.from({length:12},(_,i)=>i*.13);
const KNEE=135.5,PLANE=25,ELBOW=145,WRONG=4;
function sound(o,name){
  assert.ok(o.knee<=KNEE,`${name}: knee bent by ${o.knee.toFixed(0)} degrees at ${o.at.knee?.toFixed(2)} s`);assert.ok(o.elbow<=ELBOW,`${name}: elbow bent by ${o.elbow.toFixed(0)} degrees`);assert.ok(o.wrong<=WRONG,`${name}: elbow bent ${o.wrong.toFixed(0)} degrees the wrong way at ${o.at.wrong?.toFixed(2)} s`);
}
const even=(o,name)=>{sound(o,name);assert.ok(o.plane<=PLANE,`${name}: the plane of a knee turns ${o.plane.toFixed(0)} degrees in one picture at ${o.at.plane?.toFixed(2)} s`)};
const mod={walk:' AltLeft',jog:'',run:' ShiftLeft',sprint:' ShiftLeft'};

test('knees and elbows in everything he does on level ground',()=>{
  for(const g of GAITS){
    even(run({at:lane,keys:gait(g),time:3.6}),g);even(run({at:lane,keys:[...gait(g),[3.1,'']],time:5}),`${g}, stop`);
    for(const [deg,way] of [[45,'KeyW KeyD'],[90,'KeyD'],[180,'KeyS']])for(const at of [3.1,3.22])even(run({at:lane,keys:[...gait(g),[at,way+mod[g]]],time:4.8}),`${g}, turned by ${deg}`);
  }
  for(const s of ['',' ShiftLeft'])even(run({at:lane,keys:[[.5,'KeyW'+s],[2,'KeyD'+s],[2.25,'KeyA'+s],[2.5,'KeyD'+s],[2.75,'KeyA'+s],[3,'KeyS'+s],[3.25,'KeyW'+s],[3.5,'KeyS'+s],[3.75,'']],time:4.8}),'thrown from side to side'+s);
  even(run({at:lane,keys:[[.5,w=>{w.isCrouching=true}],[1.3,'KeyW'],[3.4,''],[4,w=>{w.isCrouching=false}]],time:5}),'crouched');
  for(const a of [Math.PI/2,Math.PI*.98])even(run({at:lane,keys:[[.5,(w,h)=>{h.face=m.yaw+a}]],time:2}),'turned on the spot');
  for(const carry of ['none','forearm'])sound(run({at:lane,keys:[[0,()=>{m.carry=carry;m.load=1}],[.5,'KeyW AltLeft'],[1.8,'KeyW'],[3,'KeyW ShiftLeft'],[4.2,'']],time:5}),`laden, ${carry}`);
  sound(run({at:lane,keys:[[.4,(w,h)=>{h.breath=.02}],...gait('sprint'),[2.6,'']],time:6}),'out of breath');
});
test('and on a flight of stairs, up and down at every gait, from twelve places',()=>{
  for(const g of GAITS)for(const [way,z] of [['up',{walk:-5,jog:-4,run:-3,sprint:-1.6}[g]],['down',{walk:-12,jog:-11.4,run:-10,sprint:-8.6}[g]]]){
    const r=twelve.map(d=>{const o=run({at:[5.5,z-d],keys:gait(g),time:3.6});even(o,`${way} at a ${g} from ${d.toFixed(2)} m farther`);return o});
    assert.ok(Math.max(...r.map(o=>o.deep))<2.2,`${way}, ${g}: a sole ${Math.max(...r.map(o=>o.deep)).toFixed(1)} cm in the stone`);
    // Up at a run, one start in twelve asks up to 49: there his last foot before the flight stands right below its first tread, and at 4.6 m/s he has one contact
    // of a tenth of a second to be sent upwards. (46 before, measured while a run still began with what was left of the run before it.)
    const most={up:{walk:20,jog:24,run:50,sprint:52},down:{walk:22,jog:26,run:44,sprint:62}}[way][g],mid={up:{walk:15,jog:22,run:34,sprint:42},down:{walk:16,jog:21,run:32,sprint:43}}[way][g],hips=r.map(o=>o.hips);
    assert.ok(Math.max(...hips)<most&&median(hips)<mid,`${way}, ${g}: hips ${hips.map(x=>x.toFixed(0)).join(' ')} m/s2`);
  }
});
test('from a stand on the flight his hips are not thrown, whichever step he stands on',()=>{
  for(const [way,z] of [['up',-6.9],['down',-13.4]])for(const [g,most] of [['walk',26],['jog',25],['run',31]]){
    const hips=twelve.map((_,i)=>{const o=run({at:[5.5,z-i*.68/12],keys:gait(g,1.2),time:3,from:1.1});sound(o,`${way}, ${g}`);assert.ok(o.deep<2.2,`${way}, ${g}: ${o.deep.toFixed(1)} cm in the stone`);return o.hips});
    assert.ok(Math.max(...hips)<most,`${way}, ${g}: ${hips.map(x=>x.toFixed(0)).join(' ')} m/s2`);
  }
});
test('nor does it hang on whether he is just shifting a foot when he sets off',()=>{
  // Ten draws for his standing, the first steps down at a jog: 1 start in 120 came to 25.4 m/s2, with a foot on its way at the key. Before and after the shared breath alike.
  const all=[];for(let dice=2;dice<12;dice++)for(let i=0;i<12;i+=2)all.push(run({at:[5.5,-13.4-i*.68/12],keys:gait('jog',1.2),time:2.2,from:1.1,dice:dice*977}).hips);
  assert.ok(Math.max(...all)<26&&median(all)<18,`${Math.max(...all).toFixed(1)}, in the middle ${median(all).toFixed(1)} m/s2`);
});
test('set off while a foot is being shifted on the spot, he still steps up the way he goes',()=>{
  // The foot that shifts had the landing height of some flight before: then the other one went .77 m behind him and two treads down, and his hips with it.
  const shift=()=>{const f=m.feet[0];m._stand(f);f.goal.x-=.04;m._pick(f);f.took=.45;f.lift=.012};
  for(const g of ['walk','jog','run']){
    run({at:[5.5,-6.2],keys:gait('walk'),time:1.4});
    const hips=twelve.map((_,i)=>{for(const f of m.feet)f.lands=.17;const o=run({at:[5.5,-6.9-i*.68/12],keys:[[.95,()=>{m.feet[0].lands=.17;shift()}],...gait(g,1.2)],time:2.6,from:1.1});return o.hips});
    assert.ok(Math.max(...hips)<34,`${g}: ${hips.map(x=>x.toFixed(0)).join(' ')} m/s2`);
  }
});
test('down a flight whose treads are not alike, his hips do not jump at a footfall',()=>{
  // As the flights of the city are, two or three narrow treads and then a broad one: at every footfall he measured the flight anew and stood up to 4 cm higher in one picture (87 m/s2 at a walk, 159 at a run).
  const rises=[.19,.17,.20,.175,.195,.165,.19,.18],deep=[.36,.40,.98,.37,.36,1.02,.38,.40];
  const ground=(x,z)=>{let y=rises.reduce((p,q)=>p+q),d=-(z+1900)-6;for(let i=0;i<8&&d>0;i++){y-=rises[i];d-=deep[i]}return Math.max(0,y)};
  for(const [g,most] of [['walk',30],['jog',34],['run',50]]){
    const hips=twelve.map(d=>run({at:[0,-4.2+d],keys:gait(g),time:3,ground}).hips);assert.ok(Math.max(...hips)<most,`${g}: ${hips.map(x=>x.toFixed(0)).join(' ')} m/s2`);
  }
});
test('whenever he lets the sprint go, no foot leaps to where the recorded stop has it',()=>{
  // In two or three of the eighteen pictures of a stride his rear foot was half a metre behind the recorded one: it was there in the next picture (35 m/s) and drew the hips down (241 m/s2).
  for(const g of ['run','sprint']){
    const l=Array.from({length:20},(_,i)=>run({at:[0,0],keys:[...gait(g),[1.8+i/60,'']],time:2.9+i/60,ground:()=>0})),hips=l.map(o=>o.hips),foot=l.map(o=>o.jump);
    assert.ok(Math.max(...hips)<32,`${g}: hips ${hips.map(x=>x.toFixed(0)).join(' ')} m/s2`);assert.ok(Math.max(...foot)<18,`${g}: a foot ${foot.map(x=>x.toFixed(0)).join(' ')} m/s`);
  }
});
test('out of the air he goes on from the feet he has, whether the key is still held or not',()=>{
  // Off a ledge or out of a leap a foot was thrown forward half a metre in a picture; and whoever had let go in the air landed with one foot at the height of his hips (1.3 m), where it had left the ground.
  const p=rig.hero.body.pose,m=rig.hero.motion,w=rig.walker,went=w.update;let was=0,since=9,high=0,fast=0,last=null;
  w.update=function(dt){
    went.call(this,dt);const now=['L_Foot','R_Foot'].map(n=>p.P(n).clone());if(was>.5&&!(m.air>.5))since=0;else since+=dt;was=m.air;
    if(since<.3)now.forEach((q,i)=>{high=Math.max(high,q.y);if(last)fast=Math.max(fast,q.distanceTo(last[i])/dt)});last=now;
  };
  try{
    for(const [g,z] of [['jog',-5.6],['run',-3.2],['sprint',-1]])for(const held of [true,false])for(let i=0;i<8;i++){
      was=high=fast=0;since=9;last=null;run({at:[0,z-i*.07],keys:[...gait(g),[held?9:1.9+i*.045,'']],time:3.2,ground:(x,z)=>z+1900>-9?1.3:0});
      const how=`${g}, ${held?'held':'let go'}, ${i}`;assert.ok(fast<20,`${how}: a foot goes ${fast.toFixed(0)} m/s past his hips`);assert.ok(high<.62,`${how}: an ankle ${(high*100).toFixed(0)} cm high`);
    }
  }finally{w.update=went}
});
test('off a ledge higher than a step one foot goes down after him, he does not leave both on the edge',()=>{
  // Both feet were sent back to the edge, and he ran .5 to .7 m ahead of them.
  const {walker:w,hero}=rig,p=hero.body.pose,go=w.update;let most=0,on=false;
  w.update=function(dt){go.call(w,dt);const vx=w.velocity.x,vz=w.velocity.z,v=Math.hypot(vx,vz);if(!on||v<.8||m.air>.01||hero.vault)return;const c=Math.cos(m.yaw),s=Math.sin(m.yaw);
    most=Math.max(most,Math.min(...['L_Foot','R_Foot'].map(n=>{const q=p.P(n);return -m.scale*((q.x*c+q.z*s)*vx+(q.z*c-q.x*s)*vz)/v})))};
  try{for(const drop of [.5,.6])for(const g of ['jog','run'])for(const far of [.1,.4,.7,1,1.5,2,3,4]){
    most=0;on=false;run({at:[0,-6+far],keys:[[.4,()=>{on=true}],...gait(g)],time:2.4,ground:(x,z)=>z+1900<-6?0:drop});assert.ok(most<.38,`${drop} m, ${g} from ${far} m: both feet ${(100*most).toFixed(0)} cm behind him`);
  }}finally{w.update=go}
});
test('stopped or turned about on the flight, at any moment, no foot stands in the stone',()=>{
  for(let i=0;i<12;i++){
    const t=1.55+i*.07;
    for(const [name,at,keys] of [['up, stop',[5.5,-4],[...gait('jog'),[t+.3,'']]],['up at a run, stop',[5.5,-3],[...gait('run'),[t,'']]],['down, stop',[5.5,-11.4],[...gait('jog'),[t,'']]],['down at a run, stop',[5.5,-10],[...gait('run'),[t,'']]],
      ['up and about',[5.5,-4],[...gait('jog'),[1.7+i*.06,'KeyS']]],['down and about',[5.5,-11.6],[...gait('jog'),[1.7+i*.06,'KeyS']]],['aslant, straight, about',[4.4,-5],[[.5,'KeyW KeyD'],[1.5+i*.05,'KeyW'],[2.2,'KeyS'],[3.2,'']]]]){
      const o=run({at,keys,time:t+1.6});sound(o,name);assert.ok(o.deep<3.6,`${name} ${i}: ${o.deep.toFixed(1)} cm in the stone at ${o.deepAt?.toFixed(2)} s`);assert.ok(o.hips<46,`${name} ${i}: hips ${o.hips.toFixed(0)} m/s2 at ${o.hipsAt?.toFixed(2)} s`);
    }
  }
});
test('down into the crouch and up again without a jerk; a stop at any moment of the stride throws no foot',()=>{
  const c=run({at:lane,keys:[[.6,w=>{w.isCrouching=true}],[1.8,w=>{w.isCrouching=false}]],time:3});assert.ok(c.hips<32,`${c.hips.toFixed(0)} m/s2`);
  const go=run({at:lane,keys:gait('run'),time:3.4,from:2.6}).jump;
  for(let i=0;i<12;i++){const o=run({at:lane,keys:[...gait('run'),[2.5+i*.05,'']],time:4.2,from:2.45});// the catching step is quicker than one of the run; it used to be 22 m/s
    assert.ok(o.jump<1.3*go,`stop ${i}: a foot goes ${o.jump.toFixed(1)} m/s, in the run ${go.toFixed(1)}`)}
});
test('up a wall and over it he folds deeper, on his haunches and with his hands at his shoulders: but no farther than flesh lets him',async()=>{
  const lab=await climbLab(),watch=limbs(lab.rig);
  // The elbow may close to 162: at 157 the hand left the edge by up to 12 cm (see FOLDS_ARM), and a hand in the air is seen before five degrees of an elbow.
  for(const how of ['stand','walk','run'])for(const h of [1.08,1.7,2.14])for(const deep of [.3,3]){watch.clear();lab.wall(h,deep);lab.go({how});const o=watch.seen;assert.ok(o.knee<=158,`${how} ${h}: knee ${o.knee.toFixed(0)}`);assert.ok(o.elbow<=162.5,`${how} ${h}: elbow ${o.elbow.toFixed(0)}`)}
});
test('in water he lifts his knees and his arms, a hanging load draws him over, and he looks about him on an easy jog',()=>{
  const {pose}=rig.hero.body,w=rig.walker,seen=(sea,held,g,time=4)=>{
    const o={knee:0,hands:9,speed:0,lean:0,glance:0,n:0},u=w.update;w.seaLevel=sea;const plain=m.update;m.update=(dt,s)=>plain.call(m,dt,{...s,held:held??false}); // hero.js says what he holds
   
    w.update=dt=>{u(dt);if(m.time<2)return;o.n++;o.knee=Math.max(o.knee,pose.P('L_Calf').y,pose.P('R_Calf').y);o.hands=Math.min(o.hands,pose.P('L_Hand').y,pose.P('R_Hand').y);o.speed+=m.speed;o.lean+=pose.P('Neck').x-pose.P('Pelvis').x;o.glance=Math.max(o.glance,Math.abs(m.glance??0))};
    try{run({at:lane,keys:[[0,()=>{w.seaLevel=sea}],...gait(g)],time})}finally{w.update=u;w.seaLevel=-1e9;delete m.update}o.speed/=o.n;o.lean/=o.n;return o};
  const dry=seen(-1e9,null,'jog',12),wet=seen(.5,null,'jog');
  assert.ok(wet.knee>dry.knee+.04&&wet.hands>dry.hands+.05&&wet.speed<.8*dry.speed,JSON.stringify({dry,wet}));
  assert.ok(dry.glance>.1&&dry.glance<.5,`${dry.glance}`);
  const free=seen(-1e9,null,'walk'),load=seen(-1e9,'bucket','walk');assert.ok(load.lean>free.lean+.012,`${load.lean} against ${free.lean}`);
});
test('taken off a flight and put down elsewhere he brings nothing of it along',()=>{
  for(const [at,g] of [[[5.5,-4],'jog'],[[5.5,-3],'run'],[[5.5,-10],'run']]){
    run({at,keys:gait(g),time:2});let low=9,high=0;const u=rig.walker.update;rig.walker.update=dt=>{u(dt);const y=rig.hero.body.pose.P('Pelvis').y;low=Math.min(low,y);high=Math.max(high,y)};
    try{run({at:lane,keys:[],time:.7,from:0})}finally{rig.walker.update=u}assert.ok(low>.85&&high<.93,`${g}: hips from ${low.toFixed(2)} to ${high.toFixed(2)} m`);
  }
});
