// The view in small rooms and in talks: into his eyes at the door and out
// again, aside so that both faces are seen and back again. Never a jump, never
// through a wall.
import test from 'node:test';
import assert from 'node:assert/strict';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {ballCast,inStone} from '../src/game/hero-camera.js';
import {inPicture} from '../src/game/hero-talk.js';
import {buildRider} from './support/city-rig.mjs';

const world=new AthensCollisionWorld(),X=-1500,Z=-1900,rig=await buildRider({world,floor:()=>0}),{walker:w,hero,engine}=rig,cam=hero.camera;engine.camera.aspect=16/9;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),wall=(cx,cz,halfW,halfD,maxY=2.92)=>world.addOBB({cx,cz,halfW,halfD,rotY:0,minY:-1,maxY,tag:'house'});
/** Four walls with a door of 1.1 m towards +z. */
const room=(cx,cz,h,half=2.2)=>{for(const s of [-1,1]){wall(cx+s*(half+.12),cz,.12,half+.24,h);wall(cx+s*(half/2+.40),cz+half+.12,half/2-.15,.12,h)}wall(cx,cz-half-.12,half,.12,h)};
room(X,Z,2.92);room(X+60,Z,2.12);room(X+120,Z,2.92,4.4);
const CLOCKS={60:[1/60],30:[1/30],uneven:[1/60,1/60,1/40,1/60,1/120,1/30],120:[1/120]};
const lens=()=>{const c=engine.camera.position,[x,z]=engine.floatingOrigin.worldToLocalXZ(0,0);return [c.x-x,c.y,c.z-z]};
/** Runs for some seconds and keeps the lens. each(t,dt): what the player does. */
function film(rows,time,clock,each){
  let t=0,k=rows.length,T=rows.at(-1)?.t??0;
  while(t<time){const dt=clock[k++%clock.length];each?.(t,dt);w.update(dt);t+=dt;const q=lens(),L=w.lookDir;rows.push({t:T+t,q,e:cam.eyes.x,dist:cam.dist,stone:inStone(world,q,.06),keep:hero.body.keep.value,L:[L.x,L.y,L.z],fov:engine.camera.fov,yaw:hero.motion.yaw,look:hero.motion.look[0]})}
  return rows;
}
const thrown=(rows,from=.2)=>{let most=0,at=0;for(let i=2;i<rows.length;i++){const [a,b,c]=[rows[i-2],rows[i-1],rows[i]],h=b.t-a.t,g=c.t-b.t;if(a.t<from)continue;const v=Math.hypot(...c.q.map((x,k)=>(x-b.q[k])/g-(b.q[k]-a.q[k])/h))/((g+h)/2);if(v>most){most=v;at=c.t}}return {most,at}};
const stand=(x,z,yaw)=>{for(const c of ['KeyW','ShiftLeft'])rig.up(c);w.enterAt(x,z,yaw,-.1);w.setThirdPerson(true);hero.looked=9;for(let i=0;i<60;i++)w.update(1/60)};
function visit(clock,x=X){
  stand(x,Z+7.5,0);const rows=[];rig.down('KeyW');film(rows,3.6,clock);rig.up('KeyW');film(rows,.8,clock);const inside=rows.at(-1),there=w.worldPos.z;
  film(rows,1.4,clock,(t,dt)=>{w.yaw+=Math.PI*(t<1.4?1/1.4:0)*dt*Math.min(1,1)});rig.down('KeyW');film(rows,3.2,clock);rig.up('KeyW');film(rows,.8,clock);return {rows,inside,there};
}
for(const [name,clock] of Object.entries(CLOCKS))test(`at the door of a small room the view goes into his eyes and comes out again softly (${name})`,()=>{
  const {rows,inside,there}=visit(clock);assert(there<Z+1,'he went in');assert(rows[0].e<.01&&rows[0].dist>2.5);
  assert(inside.e>.999,'not in his eyes');assert(inside.keep<.02,'he is drawn into his own eyes');const end=rows.at(-1);assert(end.e<.01&&end.dist>2.2&&end.keep>.99,'behind him again '+end.dist);
  const {most,at}=thrown(rows);assert(most<45,`the lens is thrown: ${most.toFixed(0)} m/s2 at ${at.toFixed(2)}`);
  assert(!rows.some(r=>r.stone),'the lens is in the wall');let near=0;for(let i=1;i<rows.length;i++)if(rows[i].e<.02&&rows[i].dist<1)near+=rows[i].t-rows[i-1].t;assert(near<.4,'at his neck for '+near.toFixed(2)+' s');
});
test('set down in the room he sees with his eyes at once; in a yard, a large room and the open he is seen',()=>{
  for(const yaw of [0,1.3,2.6,-1.3]){w.enterAt(X+.5,Z-.4,yaw,-.1);w.update(1/60);assert.equal(cam.eyes.x,1)}
  for(const [x,z] of [[X+60.4,Z-.3],[X+120,Z],[X-30,Z]]){w.enterAt(x,z,.4,-.1);w.setThirdPerson(true);for(let i=0;i<90;i++)w.update(1/60);assert.equal(cam.eyes.x,0,x-X);assert(cam.dist>1.3,x-X+': '+cam.dist)}
});
test('V shows him in the room and gives his eyes back; the next room begins with his eyes again',()=>{
  stand(X+.5,Z-.4,.3);assert.equal(cam.eyes.x,1);const settle=()=>{for(let i=0;i<120;i++)w.update(1/60)};
  w.toggleThirdPerson();settle();assert.equal(cam.eyes.x,0);assert(w.thirdPerson&&hero.body.root.visible);w.toggleThirdPerson();settle();assert.equal(cam.eyes.x,1);assert(w.thirdPerson);
  w.toggleThirdPerson();settle();w.enterAt(X-30,Z,0,-.1);settle();w.enterAt(X+.5,Z-.4,.3,-.1);w.update(1/60);assert.equal(cam.eyes.x,1);
  // Outside V is what it was.
  w.enterAt(X-30,Z,0,-.1);settle();w.toggleThirdPerson();assert(!w.thirdPerson);w.toggleThirdPerson();assert(w.thirdPerson);
});
test('in the room the view is the hand of the player alone',()=>{
  stand(X+.5,Z-.4,.3);const y=w.yaw;for(let i=0;i<240;i++)w.update(1/60);assert.equal(w.yaw,y);for(let i=0;i<60;i++){w.yaw+=.03;w.update(1/60);assert(Math.abs(wrap(Math.atan2(-w.lookDir.x,-w.lookDir.z)-w.yaw))<1e-6)}
});

// ---- talks ----
const somebody=(x,z)=>({x,y:0,z,sit:0,look:{tall:1}});
const heads=p=>[[w.worldPos.x,w._feetY+1.6*hero.body.height,w.worldPos.z],[p.x,1.64,p.z]];
function talk(x,z,yaw,p,clock=CLOCKS[60]){
  stand(x,z,yaw);for(let i=0;i<60;i++)w.update(1/60);const rows=[],before=lens(),y=w.yaw,two=hero.converse(null,p);film(rows,3,clock);const mid=rows.at(-1),o={x:mid.q[0],y:mid.q[1],z:mid.q[2],dx:mid.L[0],dy:mid.L[1],dz:mid.L[2],fov:mid.fov};
  const at=heads(p),faces=at.map(h=>inPicture(o,h,16/9)),free=at.every(h=>ballCast(world,h,mid.q,.05)===1);two.end();film(rows,2.6,clock);const after=lens();
  return {rows,mid,faces,free,shot:two.shot,back:Math.hypot(...after.map((v,i)=>v-before[i])),turned:Math.abs(wrap(w.yaw-y)),left:hero.talks.length};
}
const good=(r,say='')=>{assert(r.shot,'no shot '+say);assert(r.free,'a face is hidden '+say);for(const [u,v,far] of r.faces)assert(far>0&&Math.abs(u)<.85&&Math.abs(v)<.8,`a face is out of the picture ${u.toFixed(2)} ${v.toFixed(2)} ${say}`);assert(!r.rows.some(q=>q.stone),'in the wall '+say);assert(r.back<.03,'it is not back '+r.back.toFixed(3)+' '+say);assert.equal(r.left,0)};
for(const [name,clock] of Object.entries(CLOCKS))test(`in a talk both faces are seen, from wherever he comes, and the view comes back (${name})`,()=>{
  for(let k=0;k<6;k++){const a=k*1.05,d=1.1+.3*k,x=X-60,r=talk(x,Z,.4,somebody(x+Math.sin(a)*d,Z+Math.cos(a)*d),clock),{most,at}=thrown(r.rows,0);good(r,k);assert(r.turned<1e-6,'the view was turned');assert(most<17,`the lens is thrown: ${most.toFixed(1)} m/s2 at ${at.toFixed(2)}, ${k}`)}
});
test('the feet turn first, then the head, and both end at the other',()=>{
  const p=somebody(X-58.6,Z-.2),r=talk(X-60,Z,.2,p),to=Math.atan2(p.x-X+60,p.z-Z),first=r.rows.find(q=>Math.abs(wrap(q.yaw-r.rows[0].yaw))>.05).t,look=r.rows.find((q,i)=>i>1&&Math.abs(q.look-r.rows[1].look)>.12)?.t??9;
  assert(first<look,`body ${first} head ${look}`);assert(Math.abs(wrap(r.mid.yaw+r.mid.look-to))<.15,'he does not look at the other: '+wrap(r.mid.yaw+r.mid.look-to).toFixed(2));assert(Math.abs(wrap(r.mid.yaw-to))<.35,'his feet: '+wrap(r.mid.yaw-to).toFixed(2));
});
test('beside a wall it goes to the free side; past somebody else it does not look; where there is no place it stays',()=>{
  wall(X-120,Z+.9,8,.2);good(talk(X-120,Z,.3,somebody(X-118.6,Z)),'wall');good(talk(X-120,Z,2.8,somebody(X-118.6,Z)),'wall, other way');
  const x=X-160,free=talk(x,Z,0,somebody(x+1.4,Z)).shot,o={kind:'cyl',cx:x+.7+Math.sin(free.a)*free.r*.6,cz:Z+Math.cos(free.a)*free.r*.6,radius:.24,minY:0,maxY:1.7,tag:'person',blocksCamera:false};world.addCylinder(o);
  const r=talk(x,Z,0,somebody(x+1.4,Z));good(r,'somebody');assert(Math.abs(wrap(r.shot.a-free.a))>.1||Math.abs(r.shot.r-free.r)>.3,'it looks through somebody');
  for(const s of [-1,1])wall(X-200,Z+s*.75,8,.15);const q=talk(X-200,Z,Math.PI/2,somebody(X-201.4,Z));assert.equal(q.shot,null);assert(Math.max(...q.rows.map(c=>Math.hypot(...c.q.map((v,i)=>v-q.rows[0].q[i]))))<.25,'it moves');assert(Math.abs(wrap(q.mid.yaw+Math.PI/2))<.35);
});
test('from his eyes in a small room the lens steps out to both and goes back into his eyes; in first person only the view turns',()=>{
  const r=talk(X+.6,Z-.6,.3,somebody(X-.5,Z+.4));good(r,'room');assert.equal(cam.eyes.x,1);assert(thrown(r.rows,0).most<20,JSON.stringify(thrown(r.rows,0)));
  stand(X-60,Z,.4);w.setThirdPerson(false);w.update(1/60);const p=somebody(X-58.7,Z+.5),two=hero.converse(null,p);let last=w.yaw,most=0;for(let i=0;i<120;i++){w.update(1/60);most=Math.max(most,Math.abs(w.yaw-last)*60);last=w.yaw}
  assert(Math.abs(wrap(w.yaw-Math.atan2(X-60-p.x,Z-p.z)))<.02);assert(most<6,'it whips round '+most);two.end();w.update(1/60);assert.equal(hero.talks.length,0);w.setThirdPerson(true);
});
test('a second talk before the lens is back goes on from where it is',()=>{
  const x=X-60;stand(x,Z,.4);const rows=[],a=hero.converse(null,somebody(x+1.3,Z));film(rows,1.2,CLOCKS[60]);a.end();film(rows,.4,CLOCKS[60]);const b=hero.converse(null,somebody(x-.2,Z-1.4));film(rows,2.5,CLOCKS[60]);b.end();film(rows,2.5,CLOCKS[60]);
  const {most,at}=thrown(rows,0);assert(most<30,`${most.toFixed(1)} at ${at.toFixed(2)}`);assert.equal(hero.talks.length,0);
});
test('one of the cast turns to him softly, looks at him, and turns back when it is over; who walks or sits is left as he is',async()=>{
  const {Cast}=await import('../src/living/cast.js');const x=X-240;
  const people=new Map(),looks=[],cast={people,has:id=>people.has(id),head:id=>{const s=people.get(id);return {x:s.x,y:1.69,z:s.z,yaw:s.yaw}},turn:Cast.prototype.turn,look:(id,who)=>looks.push([id,who])};
  people.set('barber',{x:x+1.5,z:Z,yaw:2.1,turnTo:null,want:'idle'});people.set('sits',{x:x+1.5,z:Z,yaw:.3,turnTo:null,want:'sit'});
  stand(x,Z,.4);const two=hero.converse({cast},'barber'),s=people.get('barber');assert(two,'nobody to talk with');assert(Math.abs(wrap(s.turnTo+Math.PI/2))<.05,'he does not turn to him: '+s.turnTo);assert.equal(s.yaw,2.1,'he is set round at once');assert.deepEqual(looks,[['barber','player']]);
  film([],2,CLOCKS[60]);assert(two.shot);two.end();assert.equal(s.turnTo,2.1,'he does not turn back');film([],2.5,CLOCKS[60]);
  const other=hero.converse({cast},'sits');assert.equal(people.get('sits').turnTo,null);other.end();assert.equal(hero.converse({cast},'nobody'),null);film([],2.5,CLOCKS[60]);assert.equal(hero.talks.length,0);
});
