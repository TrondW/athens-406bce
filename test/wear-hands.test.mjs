// What he does with a cloth in his hands (src/life/wear/hold.js, girding.js), who makes room for him (room.js) and where he
// goes afterwards (leave.js): on the real body, picture by picture, without a screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import {wrap} from '../src/game/hero-gait.js';
import {Vector3} from 'three';
import {dressed} from './support/hero-rig.mjs';
import {smooth} from '../src/game/hero-gait.js';
import {lifeHost} from './support/life-host.mjs';
import {handsOf,tick,aside,whole} from '../src/life/wear/hold.js';
import {Held,pattern,NAME} from '../src/life/wear/held.js';
import {Outline,clothOf} from '../src/life/wear/worn.js';
import {Mirror} from '../src/life/wear/mirror.js';
import {Glide} from '../src/game/hero-around.js';
import {Room,NEAR,LINE} from '../src/life/wear/room.js';
import {stands,wayOut,place,gone,SHOWN} from '../src/life/wear/leave.js';
import wear from '../src/life/wear/index.js';
import market from '../src/life/market/index.js';

const {body,motion}=await dressed(),hero={body,motion,gesture:null,talks:[]},ground={x:0,y:0,z:0,vx:0,vz:0,vy:0,grounded:true,ground:()=>0,look:[0,0]};
// The cloth builder yields after 3 ms (hero-parts.js, breather). Let the same simulated
// frame finish building on a busy Mac as on a quiet one. The clock advances at 30 Hz
// and setImmediate still gives the wardrobe its turn between frames.
test.beforeEach(t=>{t.mock.method(performance,'now',()=>motion.time*1000)});
const soon=()=>new Promise(r=>setImmediate(r));
// As in the game his face knows whose it is (hero-jolt.js): it leads his hands again after it has turned his head (hero-acting.js).
const face=motion.jolt={hero,draw(){}};
const {host,life}=lifeHost({plugins:[wear,market]});host.hero=hero;host.still=()=>false;const W=life.wear,k=handsOf(hero);for(const id of ['t-sack','t-cream','m-madder'])await pattern(id);
/** He stands there in these and nothing else, before the lens, and nothing is being done. */
async function stand(on){for(const id of Object.values(on))if(id&&!W.owns(id))W.get(id,'x');k.stop();W.trying=null;W.put({mantle:null,belt:'b-cord',...on},{late:true});assert(await W.show());hero.gesture=null;k.open(life,{over:false,shot:null,square:false});await run(.8)}
const tries=(what,o)=>{W.try(what,{late:true});k.put(o)};
async function run(sec,each){
  for(let t=0;t<sec;t+=1/30){
    const g=hero.gesture;if(g){g.t+=1/30;g.w=smooth(g.t,0,.28)*(1-smooth(g.t,g.time-.35,g.time));motion.gesture=p=>g.draw(p,g.t/g.time,g.w,motion);if(g.t>=g.time)hero.gesture=motion.gesture=null}
    // In the order of the game: he is drawn whole (hero.js, frame), and then the life goes on (story-mode.js, update).
    motion.update(1/30,ground);body.follow(1/30,motion);tick(1/30);await soon();each?.();
  }
}
const p=new Vector3(),e=new Vector3(),h=new Vector3(),round=new Outline();
/** How deep the worse hand or forearm is in the cloth that he wears, before him: metres, 0 if it is outside. */
function deep(){
  round.feel(body);let d=0;for(const s of ['L','R']){e.copy(body.pose.P(s+'_Forearm'));h.copy(body.pose.P(s+'_Hand'));for(const u of [.5,.75,1]){p.copy(e).lerp(h,u);if(p.z<.02||p.y>1.40)continue;d=Math.max(d,round.far(p.x,p.y,p.z)-Math.hypot(p.x,p.z))}}return d;
}
const TUNICS=['t-sack','t-work','t-cream','t-sea','t-fine'];
// Without his face, for here the arm that hangs by itself counts as well, and with it he looks about: the last test has the face, and only the arms that are led.
for(const t of TUNICS)test('no hand and no forearm goes into the cloth: '+t,x=>fitting(x,t));
async function fitting(x,t){
  delete motion.jolt;x.after(()=>{motion.jolt=face});
  await stand({tunic:t,hand:null});let worst=0,at='';const other=t==='t-cream'?'t-sack':'t-cream',see=what=>()=>{const d=deep();if(d>worst){worst=d;at=what+' '+k.phase+' '+k.t.toFixed(2)}};
  k.hold(other);await run(2.2,see('held up'));tries({tunic:other},{on:other});await run(7,see('put on'));assert.equal(body.wardrobe.on.tunic,other);
  tries(null,{off:other,fold:true});await run(6,see('taken off'));assert.equal(body.wardrobe.on.tunic,t);k.answer('tunic');await run(2.8,see('answers'));k.close();await run(1);assert.equal(hero.gesture,null);
  // The hand lies on the cloth where it ties the belt: the middle of a palm may come as near as the cloth is thick.
  if(process.env.SAY)console.log(t,'worst overlap (mm)',(worst*1000).toFixed(2),at);
  assert(worst<.035,`${(worst*100).toFixed(1)} cm deep, ${at}`);
}
test('his staff is on his back while he needs both hands for his clothes, in his left hand on the way there and back, and does not stand by itself but for a moment as a step begins',async()=>{
  for(const mantle of [null,'m-madder']){
    await stand({tunic:'t-sack',hand:'s-staff',mantle});const drawn=()=>{motion.hands(1/30);body.pose.write()};await run(1.5,drawn); // the end of a picture as in the game: nobody asks for a hand any more
    const staff=body.parts.staff.userData.staff,g=new Vector3(),n={alone:0,far:0,at:''};assert.equal(staff.mode,'walk');
    const see=()=>{const {mode,home}=staff;if(mode==='lean'&&k.phase&&k.t>.1)n.alone++; /* before and after the throw of the mantle it still does, a quarter of a second each time */ if(home>.10&&home<.90){const d=body.pose.hold('L',h).distanceTo(staff.at(staff.grip,g));if(d>n.far){n.far=d;n.at=`${k.phase} ${k.t.toFixed(2)}, ${home.toFixed(2)} of the way`}}drawn()};
    k.hold('t-cream');await run(2.2,see);assert.equal(staff.home,1);tries({tunic:'t-cream'},{on:'t-cream'});await run(3.2,see);if(k.phase==='pulls')assert.equal(staff.home,1);await run(3.8,see);assert.equal(staff.mode,'walk');assert.equal(staff.home,0,'again in his hand');
    tries(null,{off:'t-cream',fold:true});await run(6,see);k.close();await run(1.5,see);assert.equal(staff.mode,'walk');
    assert.equal(n.alone,0,`${(n.alone/30).toFixed(1)} s by itself`);assert(n.far<.06,`${(100*n.far).toFixed(0)} cm from his hand: ${n.at}`);
  }
});
/** How fast the tunic goes on him, metres a second: the middle of all its points. */
const speed=()=>{const {solver:s}=clothOf(body).tunic,now=s.P.slice();return ()=>{let d=0,n=0;const q=clothOf(body).tunic.solver;if(q!==s)return 99;for(let i=0;i<s.n;i+=3){d+=Math.hypot(q.P[4*i]-now[4*i],q.P[4*i+1]-now[4*i+1],q.P[4*i+2]-now[4*i+2]);n++}return d/n*30}};
test('what changes on him changes behind the cloth that goes past the lens, and hangs still when it has gone',async()=>{
  for(const [from,to] of [['t-sack','t-cream'],['t-cream','t-sack']]){
    await stand({tunic:from});k.hold(to);await run(2.4);let on=body.wardrobe.on,bad=0,seen=0,last=null,fast=0;
    const see=()=>{if(body.wardrobe.on!==on){on=body.wardrobe.on;seen++;if(!k.sweep.full)bad++}if(k.sweep.state==='out'){if(last)fast=Math.max(fast,last());last=speed()}else last=null;assert(!(k.held&&body.wardrobe.on.tunic===k.held.id&&!k.sweep.full),'the same tunic twice')};
    tries({tunic:to},{on:to});await run(3,see);last=null;tries(null,{off:to,fold:true});await run(3,see);assert.equal(seen,2);assert.equal(bad,0,'it was seen');// While he ties the cord afterwards it goes at a fifth of a metre a second by itself; new from the loom it falls at more than one.
  assert(fast<.2,`it still falls when it is seen: ${fast.toFixed(3)} m/s`);assert.equal(body.wardrobe.on.tunic,from);
  }
});
test('nothing lets go of the cloth in the air: asked at once, he lets it fall open first; ended at any moment, it goes away',async()=>{
  for(const [when,over] of [[.1,true],[.6,true],[.1,false],[1.1,false],[2.4,false]]){
    await stand({tunic:'t-sack'});k.hold('t-cream');await run(when);assert(k.held);let gone=false;
    if(over){let early=0;tries({tunic:'t-cream'},{on:'t-cream'});k.rest().then(()=>{gone=true});await run(1.6-when,()=>{if(k.phase!=='hold'||k.sweep.on)early++});assert.equal(early,0);await run(5);assert.equal(body.wardrobe.on.tunic,'t-cream')}else{k.nothing();k.rest().then(()=>{gone=true});await run(1.4)}
    assert(gone&&!k.held,`${over?'over':'end'} at ${when}: still in his hands`);assert.equal(body.root.children.filter(m=>m.name===NAME).length,0);
  }
});
test('the held cloth throws the shadow that it has now, and has no other form for far away',async()=>{
  const c=new Held('m-madder',{},await pattern('m-madder'),body.keep);assert.equal(c.mesh.userData.livingShadow,true);assert.equal(c.mesh.userData.roleKeys?.whole??c.mesh.userData.whole??c.mesh.userData.role?.whole??true,true);assert.equal(c.mesh.frustumCulled,false);c.dispose();
});
test('what he holds is that garment: the same wool, weave, band and wear as when it is on him',async()=>{
  const state={dust:.4,wear:.3,salt:.2,mends:2,colour:0x35506a};
  for(const [id,s] of [['t-sack',{}],['t-cream',{}],['t-work',state],['t-sea',state],['m-madder',{}],['m-madder',state],['m-old',{}]]){
    const place=id[0]==='t'?'tunic':'mantle';if(!W.owns(id))W.get(id,'x');Object.assign(W.piece(id),{colour:undefined},s);await stand({tunic:'t-sack',[place]:id});assert(await body.dress({state:W.states}));
    const c=new Held(id,W.states[id],await pattern(id),body.keep),worn=clothOf(body)[place].numbers,held=c.numbers;for(const key of Object.keys(held))if(worn[key]&&!SHAPE.includes(key))assert.deepEqual(plain(held[key].value),plain(worn[key].value),id+' '+key);c.dispose();
  }
});
/** What is of the way it hangs and not of the cloth. */
const SHAPE=['cNet','cSize','cGrid','cThrough','cPins','cWarm'],plain=v=>v?.isTexture?'picture':v?.toArray?v.toArray():v;
test('a new mantle comes out from behind the cloth already on its way over his shoulder, never as a ring round his hips',async()=>{
  await stand({tunic:'t-sack'});k.hold('m-madder');await run(2.2);tries({mantle:'m-madder'},{on:'m-madder'});let ring=0,came=false,least=9,early=0;
  await run(6,()=>{const m=clothOf(body).mantle;if(!m||k.sweep.full||!m.mesh.visible||m.gone>=1)return;came=true;const {gone}=m.h.solver;least=Math.min(least,gone);if(m.laid==='girt'||m.last==='girt'&&gone<.4)ring++;if(gone<.6)early++});
  assert(came);assert.equal(ring,0,'least '+least);assert(early>2,'the throw itself is seen');assert.equal(clothOf(body).mantle.laid,'picture');assert(!aside(hero));
});
test('the mantle that he wears goes on to the counter before he holds up a tunic, and comes back afterwards',async()=>{
  await stand({tunic:'t-sack',mantle:'m-madder'});k.hold('t-cream');await run(5);const m=clothOf(body).mantle;assert(aside(hero));assert.equal(m.mesh.visible,false);k.nothing();k.mantle(true);await run(4);assert.equal(m.mesh.visible,true);assert.equal(m.laid,'picture');assert(!aside(hero));
});
/** The lowest folds of the blouse before him: the middle of the eight lowest points, for one of them may lie under his thumb. */
const fold=()=>{const {solver:s,g}=clothOf(body).tunic,y=[];for(let i=0;i<s.n;i++)if(s.wearing.part[i]!==3&&g.stray[i]!==0&&Math.abs(g.rest[3*i])<.12&&g.rest[3*i+2]>.14&&s.P[4*i+2]>.12)y.push(s.P[4*i+1]);return y.sort((a,b)=>a-b).slice(0,8)[4]};
// BELT=40 looks forty times in each tunic. Every time he begins otherwise: just dressed, out of another tunic, turned, or in the middle of letting it down.
test('a belt is seen: the blouse hangs above it, he lifts it to look, and a rope stays where a rope belongs',async()=>{
  for(const t of ['t-sack','t-work','t-cream'])for(let r=0;r<+(process.env.BELT??4);r++){
    if(r%4===3)await stand({tunic:t==='t-cream'?'t-sack':'t-cream'});await stand({tunic:t});if(r%3===1){ground.yaw=(r%2?1:-1)*.6;await run(.5)}await run(2+.17*(r%7));const rope=fold();await stand({tunic:t,belt:'b-leather'});await run(2+.11*(r%11));const worn=fold();
    if(r%5===2){k.belt();await run(.9);k.nothing();await run(.3)}k.belt();await run(1.8);const up=fold();k.nothing();await run(1.8);const down=fold();
    assert(worn>rope+.025,`${t}, ${r}: over the rope ${rope.toFixed(3)}, over the belt ${worn.toFixed(3)}`);// Wool never falls twice alike: how much of the hand's breadth the lowest fold takes with it goes from one centimetre to five.
    assert(up>worn+.004&&up>rope+.038,`${t}, ${r}: lifted to ${up.toFixed(3)} from ${worn.toFixed(3)}`);assert(Math.abs(down-worn)<.05);assert.equal(hero.gesture,null);
  }
  ground.yaw=0;
});
test('the lens is covered for a quarter of a second, and what he took off sags on his hands until he lays it down',async()=>{
  for(const to of ['t-cream','m-madder']){
    const place=to[0]==='t'?'tunic':'mantle';let sec=0,flat=9,seen=0;const see=()=>{if(k.sweep.covers)sec+=1/30;if(k.phase==='folded'&&k.held&&k.sweep.state!=='full'&&k.t<1.5){const {p:P,n}=k.held.sheet;let low=9,high=-9;for(let i=0;i<n;i++){low=Math.min(low,P[3*i+1]);high=Math.max(high,P[3*i+1])}seen++;flat=Math.min(flat,high-low)}};
    await stand({tunic:'t-sack'});k.hold(to);await run(2.4);tries({[place]:to},{on:to});await run(3,see);assert(sec>.15&&sec<.25+2/30,`${to} on: ${sec.toFixed(2)} s`);
    sec=0;tries(null,{off:to,fold:true});await run(3,see);assert(sec>.15&&sec<=.35,`${to} off: ${sec.toFixed(2)} s`);assert(seen>20&&flat>.075,`${to}: from its lowest to its highest thread ${flat.toFixed(3)}`);
  }
});

// ---- the street ----
const world={_collect:()=>[]},flat={_feetY:0,_groundYAt:()=>0,worldPos:new Vector3()};
const man=(x,z,o={})=>({x,z,y:0,shown:true,look:{},base:'stand',struck:{homeX:x,homeZ:z},...o});
test('who stands where he wants to be looked at goes aside, on to a free place, looks on, and goes home',()=>{
  const folk=[man(.7,.9),man(-.3,2.2),man(1.2,1.6,{base:'squat'}),man(-3,-2.5),man(.5,-1.1)],life={host:{hero:{walker:flat,world:null},folk}},room=new Room(life),M=[0,.9,0],E=[0,1.1,3.6];
  const sec=room.clear(M,E);assert(sec>0&&sec<4,sec);for(let t=0;t<sec+2.5;t+=1/30)room.update(1/30);
  for(const f of folk)if(f.base!=='squat')assert(!Room.blocks(f.x,f.z,M,E,NEAR-.05,LINE-.05),`${f.x.toFixed(2)} ${f.z.toFixed(2)} still in the way`);
  assert.deepEqual([folk[2].x,folk[2].z,folk[3].x,folk[3].z],[1.2,1.6,-3,-2.5]);for(let i=0;i<folk.length;i++)for(let j=0;j<i;j++)assert(Math.hypot(folk[i].x-folk[j].x,folk[i].z-folk[j].z)>.5);
  assert(folk[0].heed>0&&folk[0].watching==='visitor');room.end();assert.deepEqual([folk[0].struck.homeX,folk[0].struck.homeZ],[.7,.9]);assert.equal(room.out.size,0);
});
test('who comes later does not stand in the picture either: one stops before it, one is asked aside',()=>{
  const folk=[man(-2.6,1.8,{walker:true,yaw:Math.PI/2,base:'walk'})],life={host:{hero:{walker:flat,world:null},folk}},room=new Room(life),M=[0,.9,0],E=[0,1.1,3.6];room.clear(M,E);
  const w=folk[0],go=sec=>{for(let t=0;t<sec;t+=1/30){room.update(1/30);if(w.heed>0)w.heed-=1/30;else w.x+=1.2/30}};go(6);assert(w.x<-LINE+.05,'he walked through: '+w.x);
  const late=man(.3,1.2);folk.push(late);go(4);assert(!Room.blocks(late.x,late.z,M,E,NEAR-.2,LINE-.15),'he still stands there');
  // But the street is not closed for the whole morning.
  go(20);assert(w.x>1,'he waits for ever');room.end();
});
test('he comes to stand on level ground with both feet: on no lid, no step and no edge',()=>{
  const pot={_groundYAt:(x,z)=>Math.hypot(x-2,z)<.14?.31:0},step={_groundYAt:x=>x>2.1?.16:0};assert(stands(pot,3,0,1,0));assert(!stands(pot,2,0,1,0));assert(!stands(pot,2.2,.05,1,0));assert(!stands(step,2,0,1,0));assert(stands(step,1.6,0,1,0));assert(stands(step,2.5,0,1,0));
});

test('the way out ends where nobody is within a metre, on level ground, and not under the lens',()=>{
  // A flat street with a step to one side, and people here and there.
  const walker={_feetY:0,yaw:0,worldPos:new Vector3(),_groundYAt:x=>x>3?.3:0},h={walker,world};let n=0;
  for(let k=0;k<40;k++){
    const folk=Array.from({length:14},(_,i)=>{const a=(k*1.7+i*2.399)%6.283,r=1.4+((k*7+i*5)%11)*.55;return {x:Math.sin(a)*r,z:Math.cos(a)*r}}),lens=[0,1.1,3.4],g=wayOut(h,folk,lens);if(!g)continue;n++;
    const X=g.x*g.far,Z=g.z*g.far;assert(folk.every(f=>Math.hypot(f.x-X,f.z-Z)>=1),'somebody stands there');assert(stands(walker,X,Z,g.x,g.z));for(let s=0;s<=g.far;s+=.2)assert(folk.every(f=>Math.hypot(f.x-g.x*s,f.z-g.z*s)>.6||s<.1),'through somebody');
  }
  assert(n>20,n+' of 40 found a way');
});

test('for four seconds after a purchase he is seen from the front, whole, and nobody is between him and the lens',()=>{
  const walker={_feetY:0,yaw:0,worldPos:new Vector3(),_groundYAt:x=>x>5?.7:0},h={walker,world},o=[0,0];let n=0,near=9;
  for(let k=0;k<60;k++){
    // The lens stood here or there, people beside its line as the street is when a page closes, and more of them farther off.
    const b=k*.7,lens=[Math.sin(b)*3.4,1.1,Math.cos(b)*3.4],folk=Array.from({length:9},(_,i)=>{const a=b+(i%2?1:-1)*(.95+((k*3+i*5)%7)*.2),r=2.3+((k+i*3)%9)*.5;return {x:Math.sin(a)*r,z:Math.cos(a)*r}}),g=wayOut(h,folk,lens);if(!g)continue;n++;
    assert(g.lead,'a way without a place for the lens');const from={b:Math.atan2(lens[0],lens[2]),r:3.4};
    for(let t=0;t<=SHOWN;t+=.1){
      const d=gone(t,g.far);place(g,from,t,o);const X=g.x*d,Z=g.z*d,off=Math.abs(wrap(Math.atan2(o[0],o[1])-Math.atan2(g.x,g.z))),r=Math.hypot(...o);near=Math.min(near,r);assert(off<1.25,'seen from the side: '+off.toFixed(2));assert(r>2.8,'too near');
      if(t>.4)for(const f of folk){const u=f.x-X,v=f.z-Z,on=(u*o[0]+v*o[1])/r/r;if(on>.12&&on<1)assert(Math.hypot(u-o[0]*on,v-o[1]*on)>.45,'somebody is between')}
    }
  }
  assert(n>40,n+' of 60 found a way');
});
test('on his way out no jar stands before his feet that one sees and cannot run into, and who is only left out of the picture is not walked through',async()=>{
  const T=await import('three'),{Sight}=await import('../src/life/wear/sight.js'),{leave}=await import('../src/life/wear/leave.js');
  const worldRoot=new T.Group(),jar=new T.Mesh(new T.CylinderGeometry(.24,.24,.9,14,6),new T.MeshStandardMaterial());worldRoot.add(jar);
  const walker={_feetY:0,yaw:0,worldPos:new Vector3(),_groundYAt:()=>0,engine:{worldRoot,floatingOrigin:{worldToLocalXZ:(x,z)=>[x,z]}}},h={walker,world,body:{height:.955,root:new T.Group()}},lens=[0,1.1,3.4],from={b:0,r:3.4},o=[0,0];let before=0,after=0,n=0;
  for(let k=0;k<24;k++){
    const b=-.9+k*.078;jar.position.set(Math.sin(b)*6.2,.45,Math.cos(b)*6.2);worldRoot.updateMatrixWorld(true);const sight=new Sight(walker.engine,[0,0,0],{reach:8.5});while(!sight.work(50));
    const shut=g=>{if(!g)return 0;for(let t=1.2;t<SHOWN;t+=.1){const d=gone(t,g.far),M=[g.x*d,0,g.z*d];place(g,from,t,o);const E=[M[0]+o[0],1.15,M[2]+o[1]];if(sight.hidden(E,'feet',.955,M))return 1}return 0};
    const g=wayOut(h,[],lens,sight);n+=!!g;before+=shut(wayOut(h,[],lens));after+=shut(g);
  }
  if(process.env.SAY)console.log({before,after,n});assert.equal(n,24,'he goes all the same');assert(before>0,'without looking a jar is before him now and then');assert.equal(after,0);
  // One stands behind the picture's edge, left out of it: he does not go there.
  const g=wayOut(h,[],lens),hid={x:g.x*1.5,z:g.z*1.5,shown:false,look:{}},W={},life={wear:W,host:{hero:h,folk:[hid]}};
  h.motion={yaw:0};h.talks=[{E:lens,room:{hid:new Map([[hid,1]])}}];const way=leave(life);assert(!way.lead||Math.abs(hid.x*way.z-hid.z*way.x)>.6,'through somebody who is there');
});
test('the lens stays with him as long as it has said, though it is at rest: only behind him again it is gone',()=>{
  const m=Object.assign(Object.create(Mirror.prototype),{over:true,stays:SHOWN,k:new Glide(1),first:false});assert.equal(m.done,false);m.stays=0;assert.equal(m.done,true);m.over=false;assert.equal(m.done,false);
});

test('nothing is linked while a picture of the city is half drawn',async()=>{
  // The city as it draws: a picture in slices, and what is linked in the middle of one spoils its list of lights.
  let open=true;const seen=[],link=async l=>{seen.push([open,l])},hero={body:{link},walker:{engine:{between:{finish(){open=false}}}}};
  whole(hero);await hero.body.link(['a']);assert.deepEqual(seen,[[false,['a']]]);
  const once=hero.body.link;whole(hero);assert.equal(hero.body.link,once,'wrapped twice');
  // The studio draws whole pictures, and before the body has come there is nothing to do.
  const plain={body:{link},walker:{engine:{}}};whole(plain);await plain.body.link([]);whole(null);whole({});
});
test('what he has tried on stays on him when he pays: nothing goes past the lens again, no mantle is thrown a second time',async()=>{
  let covers=0;const cover=k._cover;k._cover=function(...x){covers++;return cover.apply(this,x)};
  try{for(const [place,id] of [['mantle','m-madder'],['tunic','t-cream'],['belt','b-woven'],['feet','f-laced']]){
    await stand({tunic:'t-sack'});W.lose(id);assert(!W.owns(id));if(place==='mantle'||place==='tunic'){k.hold(id);await run(2.4)}tries({[place]:id},{on:id});await run(3.2);assert.equal(body.wardrobe.on[place],id);assert(covers>0,id+' came on him behind the cloth');
    // As fitting.js pays, and then as the moment asks him for an answer.
    covers=0;const m=clothOf(body).mantle;W.trying=null;W.get(id,'from somebody');W.put(id,{late:true});k.put({on:id});assert.equal(k.busy,false,id);k.answer(place);let thrown=1;await run(3,()=>{if(place==='mantle')thrown=Math.min(thrown,m.h.solver.gone);assert(!k.sweep.on)});
    assert.equal(covers,0,id+' went past the lens '+covers+' times');assert.equal(thrown,1,'the mantle is thrown anew');assert.equal(body.wardrobe.on[place],id);
  }}finally{delete k._cover;k.stop()}
});
test('he looks to one side and to the other, as in the game, and his hands stay on the cloth and outside of him',async()=>{
  // His face knows whose it is (hero-jolt.js), and somebody stands beside him: hero-acting.js turns his neck after his arms are led.
  let x=0,calls=0,miss=0,free=0,when='',far=0,worst=0,at='',turned=0;const V=[new Vector3(),new Vector3()],led=[0,0],draw=k._draw,hands=k._hands,beat=k.tick;let late=0;
  k.tick=function(dt){if(this.now)late++;beat.call(this,dt)};
  k._draw=function(o){draw.call(this,o);const A=this.now?.A;['L','R'].forEach((s,i)=>{V[i].copy(o.hold(s));led[i]=A&&this.phase!=='let'?A[s][1]*this.now.w:0})};
  k._hands=function(o){calls++;hands.call(this,o);['L','R'].forEach((s,i)=>{if(led[i]<=.99||this.t<=.3)return;const d=V[i].distanceTo(o.hold(s));if(this.held){if(d>miss){miss=d;when=this.phase+' '+this.t.toFixed(2)+' '+s}}else free=Math.max(free,d)})};
  const see=()=>{
    const f=new Vector3(0,0,1).applyQuaternion(body.pose.Q('Head').clone().multiply(body.pose.list[body.pose.at.Head].Q0.clone().invert()));turned=Math.max(turned,Math.abs(Math.atan2(f.x,f.z)));
    round.feel(body);['L','R'].forEach((s,i)=>{if(led[i]<.99)return;h.copy(body.pose.P(s+'_Hand'));if(k.held&&k.phase==='hold'&&k.t>2){const S=k.held.sheet,c=body.pose.hold(s);let d=9;for(let n=0;n<S.n;n++)d=Math.min(d,Math.hypot(S.p[3*n]-c.x,S.p[3*n+1]-c.y,S.p[3*n+2]-c.z));far=Math.max(far,d)}
      const d=round.far(h.x,h.y,h.z)-Math.hypot(h.x,h.z);if(h.z>.02&&h.y<1.40&&d>worst){worst=d;at=k.phase+' '+k.t.toFixed(2)}});
  };
  try{
    await stand({tunic:'t-sack'});hero.talks=[{over:false,other:{at:()=>({x,y:1.6,z:1.2})}}];
    for(const s of [2.4,-2.4]){x=s;k.hold('t-cream');await run(4.5,see);tries({tunic:'t-cream'},{on:'t-cream'});await run(6,see);tries(null,{off:'t-cream',fold:true});await run(5,see)}
  }finally{delete k._draw;delete k._hands;delete k.tick;hero.talks=[];k.close();await run(1);k.stop()}
  if(process.env.SAY)console.log({turned,calls,miss,when,free,far,worst,at});assert(turned>.5,'he has turned his head by '+turned.toFixed(2));assert(calls>400);assert.equal(late,0,'hero-acting.js leads his hands before he is drawn, not the wardrobe afterwards');
  assert(miss<.004,`a hand has gone ${(miss*1000).toFixed(1)} mm away from the cloth in it`);
  // At the hem of his skirt his arm is stretched as far as it goes, and his shoulder turns away with him.
  assert(free<.030,`${(free*1000).toFixed(1)} mm`);assert(far<.030,`${(far*100).toFixed(1)} cm from the cloth that he holds`);assert(worst<.012,`${(worst*100).toFixed(1)} cm deep, ${at}`);
});
test('what the story gave him to carry is not in his hands while he tries on clothes, and is there again afterwards',async()=>{
  // The story asks what is in his hands only as long as no page is open: so it is asked when his hands are taken over.
  {const at=[],life={host:{hero,story:{_inHand(){at.push(hero.dresses)}}}};hero.dresses=false;k.open(life,null);assert.deepEqual(at,[true]);k.stop()}
  const {Story}=await import('../src/game/story-mode.js'),got=[],o={body,horse:null,held:{id:'lump'},hold(id){got.push(id);this.held=id?{id}:null}},story={hero:o,state:{items:[]},quests:{step:q=>q==='cloaks'?{id:'two'}:null},near:()=>true},in_=()=>Story.prototype._inHand.call(story);
  await stand({tunic:'t-sack'});assert.equal(hero.dresses,true);o.dresses=hero.dresses;in_();await soon();assert.deepEqual(got,[null]);
  k.mirror={over:true};k.stop();assert.equal(hero.dresses,false);o.dresses=hero.dresses;in_();await soon();assert.deepEqual(got,[null,'lump']);
});

test('the sack still clears the forearm when preparing the new clothes takes another half second',async t=>{
  // Exercise a slow build too, measured in frames instead of wall time.
  const ahead=W.ahead.bind(W);
  const delayed=t.mock.method(W,'ahead',async(...args)=>{
    for(let i=0;i<15;i++)await soon();
    return ahead(...args);
  });
  await fitting(t,'t-sack');
  assert.ok(delayed.mock.callCount()>0);
});
