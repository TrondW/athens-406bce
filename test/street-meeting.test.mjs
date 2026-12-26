// The last evening in the lane: everybody has a place, nobody stands in a
// bench, one can still get past, and every speaker is seen when he speaks.
import test from 'node:test';
import assert from 'node:assert/strict';
import {homeAt,homeYaw,inHome} from '../src/world/home-site.js';
import {benches,table,cast,neighbours,middle,around,key,DEEP} from '../src/life/grain/meeting.js';
import * as winter from '../src/life/grain/jar.js';
import * as queue from '../src/life/grain/queue.js';
import * as ashore from '../src/life/grain/ashore.js';
import * as barber from '../src/life/grain/shave.js';
import * as comedy from '../src/life/grain/play.js';
import {sexOf} from './support/folk-rig.mjs';
import {rounds} from '../src/life/grain/rounds.js';
import {scenes,quests,spots,cast as people} from '../src/game/pack-five.js';
import {walks,Script} from '../src/game/talk-script.js';
const round=rounds[scenes['w-meet'].round],boxes=[...benches.map(([a,b])=>({u:(a[0]+b[0])/2,v:(a[1]+b[1])/2,w:Math.abs(a[0]-b[0])/2||DEEP/2,d:Math.abs(a[1]-b[1])/2||DEEP/2})),{u:table.at[0],v:table.at[1],w:table.d/2,d:table.w/2}];
const off=(b,u,v)=>Math.hypot(Math.max(0,Math.abs(u-b.u)-b.w),Math.max(0,Math.abs(v-b.v)-b.d)),sits=c=>/^sit/.test(c);
const all=[...Object.entries(cast).filter(([id])=>!/mikon|lykos|g-moschion|g-thallos/.test(id)).map(([id,c])=>({id,uv:inHome(...c.at),yaw:c.yaw,clip:c.clip})),...neighbours().map((n,i)=>({id:'neighbour '+i,uv:inHome(n.x,n.z),yaw:n.yaw,clip:n.act}))];
test('whoever sits has a bench under him, and nobody else stands in one',()=>{
  for(const p of all){const d=Math.min(...boxes.slice(0,3).map(b=>off(b,...p.uv)));if(sits(p.clip))assert.ok(d<.01,p.id+' sits on nothing');else assert.ok(Math.min(d,off(boxes[3],...p.uv))>.22,p.id+' stands in a bench')}
  for(const [i,p] of all.entries())for(const q of all.slice(i+1))assert.ok(Math.hypot(p.uv[0]-q.uv[0],p.uv[1]-q.uv[1])>=.55,p.id+' and '+q.id);
  assert.ok(all.length>=16,'the whole street');
});
test('the lane stays open past the benches, also with the table there',()=>{
  // The walls, and the neighbour's steps from u=-.6 on. He is .42 m from his middle to his shoulder.
  const r=.42,free=(u,v)=>v>=.05+r&&v<=3.45-r&&!(u>-.6-r&&v>2.45-r)&&boxes.every(b=>off(b,u,v)>=r),key=(i,j)=>i+','+j,s=.05,seen=new Set(),todo=[[Math.round(-7/s),Math.round(1.7/s)]];
  while(todo.length){const [i,j]=todo.pop(),k=key(i,j);if(seen.has(k)||i*s<-7.5||i*s>4||!free(i*s,j*s))continue;seen.add(k);todo.push([i+1,j],[i-1,j],[i,j+1],[i,j-1])}
  const near=(u,v)=>seen.has(key(Math.round(u/s),Math.round(v/s)));assert.ok(near(3.5,1.5),'no way through');assert.ok(near(...inHome(...middle)),'the place of the talk');assert.ok(near(...inHome(...spots.door)),'his own door');
});
test('everybody is seen when he speaks, from the open lane and from nobody’s lap',()=>{
  const at=cast,up=c=>sits(c.clip)?1.18:1.6;
  const heads=[...all,{uv:inHome(...round.lykos),clip:'sit'}].map(p=>({...p,h:up(p)})),talk={game:{cast:{ground:()=>0}},_eyes:id=>at[id]?{x:at[id].at[0],y:up(at[id])+(id==='smikythion'?.45:id==='mikon'?.8:0),z:at[id].at[1],yaw:at[id].yaw}:{x:NaN}};
  const kinds=new Set(['street','faces','door','two','row','wide','over']),said=new Set();
  const read=o=>{if(Array.isArray(o)){if(typeof o[0]==='string'&&typeof o[1]==='string'){said.add(o[0]);if(o[2]?.shot)kinds.add(o[2].shot)}else o.forEach(read)}else if(o&&typeof o==='object'){if(o.shot)kinds.add(o.shot);Object.values(o).forEach(v=>typeof v==='object'&&read(v))}};read(scenes['w-meet'].beats);
  for(const k of [...said,...kinds]){
    const f=round.view(k,talk);assert.ok(f&&f.fov>=28&&f.fov<=56,k);const [u,v]=inHome(f.eye.x,f.eye.z);assert.ok(v>.4&&v<3.2,k+' looks out of a wall');
    for(const p of heads)assert.ok(Math.hypot(p.uv[0]-u,p.uv[1]-v,p.h-f.eye.y)>.55,k+' in the face of '+p.id);
    if(!at[k])continue;const e=talk._eyes(k),a=Math.atan2(f.eye.x-e.x,f.eye.z-e.z)-e.yaw,turned=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));assert.ok(turned<1.15,k+' is seen from behind: '+turned.toFixed(2));
  }
  assert.ok(said.size>=8);assert.equal(scenes['w-meet'].beats[0].shot,'street');
});
test('they come when the talk begins and sit there until he has gone in',()=>{
  const q=quests.find(q=>q.id==='w-meet'),mine=people.filter(c=>c.with?.[0]==='w-meet');
  for(const id of ['myrto','smikythion','g-ampelis','g-chrysis','g-kteson','g-moschion','g-thallos']){const c=mine.find(c=>c.id===id&&c.with[1]==='meet');assert.ok(c&&c.with[2]==='in',id);assert.equal(c.clip,round.places[id].clip,id)}
  // Her key lies between the two of them, and on the bench.
  assert.ok(off(boxes[0],...key)<.01&&key[0]<-1.45&&key[0]>-1.75);
  for(const s of q.steps.slice(0,3))assert.ok(Math.hypot(s.at[0]-around.at[0],s.at[1]-around.at[1])<1);
  // With every answer somebody has the last word, and then there is the door.
  for(const w of [...walks(scenes['w-meet'],{'g:oar':'sworn'})])assert.match(w.said.at(-1).say??'',/Nobody shuts it\.$/);
});
test('round the jar and on the two benches there is room for everybody, and for whoever goes by',()=>{
  const J={u:winter.jar.at[0],v:winter.jar.at[1],w:winter.jar.r,d:winter.jar.r},B=winter.benches.map(([a,b])=>({u:(a[0]+b[0])/2,v:(a[1]+b[1])/2,w:Math.abs(a[0]-b[0])/2,d:DEEP/2})),up=c=>sits(c.clip)?1.18:c.clip==='squat'?.95:1.6;
  for(const [name,solid] of [['looking',[J]],['eating',[J,...B]]]){
    const R=rounds[name],who=Object.entries(R.places).filter(([id])=>!/g-moschion|g-thallos/.test(id)).map(([id,c])=>({id,uv:inHome(...c.at),clip:c.clip,yaw:c.yaw})),late=Object.entries(R.later).map(([id,c])=>({id:id+' later',uv:inHome(...c.at),clip:c.clip}));
    for(const p of [...who,...late]){if(sits(p.clip))assert.ok(Math.min(...B.map(b=>off(b,...p.uv)))<.02,p.id+' sits on nothing');else for(const b of solid)assert.ok(off(b,...p.uv)>.2,name+': '+p.id+' stands in something')}
    for(const [i,p] of [...who,...late].entries())for(const q of [...who,...late].slice(i+1))if(!(p.id+' later'===q.id))assert.ok(Math.hypot(p.uv[0]-q.uv[0],p.uv[1]-q.uv[1])>=.52,name+': '+p.id+' and '+q.id);
    const most=Math.max(...who.map(p=>p.uv[1]+(sits(p.clip)?.2:.22)),...solid.map(b=>b.v+b.d));assert.ok(2.45-most>=.42*2-.02||name==='eating'&&3.45-most>=.84,name+' shuts the lane: '+most);
    const talk={game:{cast:{ground:()=>0}},_eyes:id=>R.places[id]?{x:R.places[id].at[0],y:up(R.places[id]),z:R.places[id].at[1],yaw:R.places[id].yaw}:{x:NaN}};
    const said=new Set();const read=o=>{if(Array.isArray(o)){if(typeof o[0]==='string'&&typeof o[1]==='string')said.add(o[0]);else o.forEach(read)}else if(o&&typeof o==='object')Object.values(o).forEach(v=>typeof v==='object'&&read(v))};
    const scene=Object.values(scenes).find(s=>s.round===name);read(scene.beats);
    for(const k of [...said,...Object.keys(R.wide)]){const f=R.view(k,talk),[u,v]=inHome(f.eye.x,f.eye.z);assert.ok(v>.15&&v<2.45,name+' '+k+' looks out of a wall');for(const p of who)assert.ok(Math.hypot(p.uv[0]-u,p.uv[1]-v,up(p)-f.eye.y)>.52,name+' '+k+' in the face of '+p.id);
      if(!said.has(k))continue;const e=talk._eyes(k),a=Math.atan2(f.eye.x-e.x,f.eye.z-e.z)-e.yaw;assert.ok(Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<1.15,name+' '+k+' is seen from behind')}
  }
});
test('at her table and on the beach everybody has room, is seen from the front, and forty sacks are forty',()=>{
  assert.equal(ashore.pile.length,40);
  const near=(list,[u,v])=>Math.min(...list.map(([a,b,w,d])=>Math.hypot(Math.max(0,Math.abs(u-a)-w),Math.max(0,Math.abs(v-b)-d))));
  const T=queue.table,things={dear:[[...T.at,T.w/2,T.d/2]],landing:[...ashore.pile.filter(s=>s[2]!=='seat').map(([u,v])=>[u,v,.40,.24]),[ashore.boat.bow[0],ashore.boat.bow[1]+ashore.boat.long*.31,ashore.boat.wide/2,ashore.boat.long/2]]};
  for(const name of ['dear','landing']){
    const R=rounds[name],who=Object.entries(R.seats),up=s=>s[4]==='sit'?1.18:1.6;
    for(const [id,s] of who)if(s[4]!=='sit')assert.ok(near(things[name],s)>.2,name+': '+id+' stands in something');
    for(const [i,[a,p]] of who.entries())for(const [b,q] of who.slice(i+1))assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])>.55,name+': '+a+' and '+b);
    for(const [k,f] of [...Object.entries(R.wide),...Object.entries(R.faces)]){
      const h=R.wide[k]?f[2]:up(R.seats[k])+f[2];for(const [id,s] of who)assert.ok(Math.hypot(s[0]-f[0],s[1]-f[1],up(s)-h)>.5,name+' '+k+' in the face of '+id);
      if(R.wide[k])continue;const s=R.seats[k],a=Math.atan2(f[0]-s[0],f[1]-s[1])-Math.atan2(s[2]-s[0],s[3]-s[1]);assert.ok(Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<1.1,name+' '+k+' is seen from behind');
    }
  }
  const line=queue.waiting();for(const [i,a] of line.entries())for(const b of line.slice(i+1))assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>.6,'the queue stands on its own feet');
  for(const a of line)for(const [id,p] of Object.entries(rounds.dear.places))assert.ok(Math.hypot(a.x-p.at[0],a.z-p.at[1])>.6,'somebody in the queue stands in '+id);
});
test('at the barber’s there are six people besides the one who asks and the one who answers, and the man with half a beard is there',()=>{
  const R=rounds.shaving,all=[...Object.entries(R.seats).filter(([id])=>id!=='mikon').map(([id,s])=>({id,uv:s.slice(0,2),h:1.6})),...barber.waiting().map((p,i)=>({id:'customer '+i,uv:[p.z-barber.stool[1],barber.stool[0]-p.x],h:/^sit/.test(p.act)?1.18:1.6,p}))];
  assert.equal(all.filter(p=>!['lykos','g-errand'].includes(p.id)).length,6);
  const old=all.find(p=>p.p?.act==='sit');assert.deepEqual(old.p.things,['stool']);assert.ok(Math.hypot(...old.uv)<.01,'he sits where the stool is');
  for(const [i,a] of all.entries())for(const b of all.slice(i+1))assert.ok(Math.hypot(a.uv[0]-b.uv[0],a.uv[1]-b.uv[1])>=.52,a.id+' and '+b.id);
  for(const [k,f] of [...Object.entries(R.wide),...Object.entries(R.faces)]){const h=R.wide[k]?f[2]:1.6+f[2];for(const p of all)assert.ok(Math.hypot(p.uv[0]-f[0],p.uv[1]-f[1],p.h-h)>.5,k+' in the face of '+p.id);
    if(R.wide[k])continue;const s=R.seats[k],a=Math.atan2(f[0]-s[0],f[1]-s[1])-Math.atan2(s[2]-s[0],s[3]-s[1]);assert.ok(Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<1.1,k+' is seen from behind')}
  assert.equal(scenes['w-chair'].round,'shaving');assert.ok(scenes['w-chair'].dark,'they do not go out like lamps');
});
test('the key lies on the wood in the moment she puts it there, not when everybody has gone home',()=>{
  // Nobody looks after the props while people talk, so the scene itself has to say that something has changed.
  const flags={},told=[],s=new Script(scenes['w-meet'],flags);s.onset=set=>told.push(...Object.keys(set));
  for(let b=s.next();b;b=b.kind==='choice'?s.choose(0):s.next())if(b.shot==='key'){assert.ok(told.includes('meet:key'),'the picture comes before the key');assert.equal(flags['meet:key'],'lies');return}
  assert.fail('nobody sees the key');
});
test('the street as a theatre: thirty people, each with a place, and every one who speaks is seen',async()=>{
  const R=rounds.playing,scene=scenes['w-play'],B=comedy.benches.map(([a,b])=>({u:a[0],v:(a[1]+b[1])/2,w:DEEP/2,d:Math.abs(a[1]-b[1])/2})),{lake,lamp,boat}=comedy,J=[{u:lake.at[0],v:lake.at[1],w:lake.r*.9,d:lake.r*.9},{u:lamp.at[0],v:lamp.at[1],w:lamp.r,d:lamp.r}];
  // The boy is a head and a half lower than a man.
  const low=c=>/^ground/.test(c),up=c=>sits(c)?1.18:low(c)?.80:1.6,high=p=>p.id==='mikon'?1.2:up(p.clip),watch=comedy.audience().map((p,i)=>({id:'watcher '+i,uv:inHome(p.x,p.z),clip:p.act,who:p.who})),named=Object.entries(R.seats).map(([id,s])=>({id,uv:s.slice(0,2),clip:s[4]})),all=[...named,...watch];
  // The number that is said is the number of those who are there.
  assert.equal(all.length,30);assert.equal(comedy.THERE,30);assert.match(scene.beats[0].say,/^There are thirty people in the street/);
  for(const p of all){
    if(sits(p.clip))assert.ok(Math.min(...B.map(b=>off(b,...p.uv)))<.01,p.id+' sits on nothing');else for(const b of [...B,...J])assert.ok(off(b,...p.uv)>.2,p.id+' stands in something');
    assert.ok(p.uv[1]>.35&&p.uv[1]<3.1,p.id+' stands in a wall');if(p.id!=='g-phanes')assert.ok(!(p.uv[0]>-.85&&p.uv[0]<2.95&&p.uv[1]>2.25),p.id+' stands in the steps');
  }
  for(const [i,p] of all.entries())for(const q of all.slice(i+1))assert.ok(Math.hypot(p.uv[0]-q.uv[0],p.uv[1]-q.uv[1])>=.52,p.id+' and '+q.id);
  // The ferryman stands in his boat, and nobody else does.
  const D={u:boat.at[0],v:boat.at[1],w:boat.w/2,d:boat.l/2};for(const p of all)assert.equal(off(D,...p.uv)===0,p.id==='lykos',p.id);
  // From his door and along his wall one gets through, past benches, jar and lamp.
  const r=.42,free=(u,v)=>v>=.05+r&&v<=3.45-r&&!(u>-.6-r&&v>2.45-r)&&[...B,...J].every(b=>off(b,u,v)>=r),s=.05,seen=new Set(),todo=[[Math.round(-7/s),Math.round(1.7/s)]];
  while(todo.length){const [i,j]=todo.pop(),k=i+','+j;if(seen.has(k)||i*s<-7.5||i*s>4||!free(i*s,j*s))continue;seen.add(k);todo.push([i+1,j],[i-1,j],[i,j+1],[i,j-1])}
  const near=(u,v)=>seen.has(Math.round(u/s)+','+Math.round(v/s));assert.ok(near(3.5,1.5)&&near(0,.5)&&near(...inHome(...spots.lane3)),'no way through');
  // Lenses.
  const said=new Set(),kinds=new Set();const read=o=>{if(Array.isArray(o)){if(typeof o[0]==='string'&&typeof o[1]==='string'){said.add(o[0]);if(o[2]?.shot)kinds.add(o[2].shot)}else o.forEach(read)}else if(o&&typeof o==='object'){if(o.shot)kinds.add(o.shot);Object.values(o).forEach(v=>typeof v==='object'&&read(v))}};read(scene.beats);
  for(const k of kinds)assert.ok(R.wide[k]||R.faces[k],k);for(const k of Object.keys(R.wide))assert.ok(kinds.has(k),'nobody asks for '+k);
  for(const [k,f] of [...Object.entries(R.wide),...Object.entries(R.faces)]){
    const h=R.wide[k]?f[2]:high({id:k,clip:R.seats[k][4]})+f[2];assert.ok(f[1]>.4&&f[1]<3.1,k+' looks out of a wall');for(const p of all)assert.ok(Math.hypot(p.uv[0]-f[0],p.uv[1]-f[1],high(p)-h)>.52,k+' in the face of '+p.id);
    if(R.wide[k])continue;const q=R.seats[k],a=Math.atan2(f[0]-q[0],f[1]-q[1])-Math.atan2(q[2]-q[0],q[3]-q[1]);assert.ok(Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<1.1,k+' is seen from behind');
  }
  // They know how to do whatever they are asked to, and keep their seats while they do it.
  const bodies={men:await sexOf('men'),women:await sexOf('women')};
  for(const p of [...neighbours(),...queue.waiting(),...barber.waiting(),...comedy.audience()])assert.ok(bodies[p.who.sex].clips[p.act],'nobody has shown '+p.who.sex+' how to '+p.act);
  for(const [mood,f] of Object.entries(comedy.moods)){assert.ok(mood in comedy.loud,mood);for(const [i,p] of comedy.audience().entries())for(const q of [.05,.55,.65,.78,.95]){const [act]=f({a:p,i},q);assert.ok(bodies[p.who.sex].clips[act],mood+': '+act+' '+p.who.sex);assert.equal(sits(act),sits(p.act));assert.equal(low(act),low(p.act))}}
  assert.ok(scene.dark,'they do not go out like lamps');
});
test('whatever he plays, they laugh once and then are quiet, and the lens is on his face',()=>{
  for(const part of ['donkey','god','ferry']){
    const [w]=[...walks(scenes['w-play'],{'w:part':part})],s=w.said,i=s.findIndex(b=>b.crowd==='laugh'),j=s.findIndex(b=>/rowed in the battle/.test(b.text??''));
    assert.ok(i>0&&j>i,part);assert.equal(s[j].crowd,'hush');assert.equal(s[j].who,part==='ferry'?'lykos':'g-phanes');assert.equal(s[j+1].say,undefined);assert.equal(s[j+2].shot,'lykos');assert.match(s[j+2].say,/^Nobody laughs/);
    assert.equal(s.filter(b=>b.crowd==='laugh').length,1);for(const b of s)if(b.crowd)assert.ok(comedy.moods[b.crowd],b.crowd);
    assert.deepEqual(w.flags,{'w:part':part});
  }
});
