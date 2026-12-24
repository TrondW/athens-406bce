// Whoever speaks is in the picture (B125): his head inside the frame, not cut,
// with nothing before it, from whatever side Lykos comes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {buildCity} from './support/city-rig.mjs';
import {talkLab} from './support/talk-lab.mjs';
import {project,shows} from '../src/game/talk-view.js';
import {quests as list,cast as mainCast,spots} from '../src/game/story-acts.js';
import {people as mainPeople,scenes as mainScenes} from '../src/game/story-text.js';
import {hillScenes} from '../src/game/story-speech.js';
import {all} from '../src/game/packs.js';
import {CAST} from '../src/living/cast.js';
import {free} from '../src/game/talk-free.js';
import * as two from '../src/game/pack-two.js';

const city=await buildCity({trees:false}),ground=(x,z)=>city.floor(x,z);
const names={...mainPeople,...all.people},scenes={...mainScenes,...hillScenes,...all.scenes};
const lab=await talkLab({world:city.world,ground},{names,tall:id=>CAST[id]?.who.tall??names[id]?.who?.tall??1}),{talk,w,cast,hero}=lab;
// The same sum by three.js, so that the picture is not judged by the code that made it.
const cam=new PerspectiveCamera(),seen=(f,h)=>{
  cam.fov=f.fov;cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();cam.position.set(f.eye.x,f.eye.y,f.eye.z);cam.lookAt(f.aim.x,f.aim.y,f.aim.z);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  const v=new Vector3(h.x,h.y,h.z).project(cam),d=Math.hypot(h.x-f.eye.x,h.y-f.eye.y,h.z-f.eye.z),k=.25/d;
  return Math.abs(v.x)<.98&&v.y<.92&&v.y>-.85&&v.z<1&&d>.45&&city.world.raycastCameraArm(h.x+(f.eye.x-h.x)*k,h.y+(f.eye.y-h.y)*k,h.z+(f.eye.z-h.z)*k,f.eye.x,f.eye.y,f.eye.z,.03)>.96;
};
const head=id=>id==='lykos'?(cast.has('lykos')?cast.head('lykos'):{...w.worldPos}):cast.head(id);
/** Every beat of a scene, all branches. */
const beats=function*(l){for(const b of l){if(b.options)for(const o of b.options)yield* beats(o.then??[]);else if(b.then&&!Array.isArray(b))yield* beats(b.then);else yield b}};
const shots=s=>{const out=new Set(['two','over']);for(const b of beats(s.beats)){const o=Array.isArray(b)?b[2]:b;if(o?.shot)out.add(o.shot);if(Array.isArray(b))out.add(b[0])}return [...out].filter(k=>['two','over','wide'].includes(k)||s.who.includes(k))};

test('a point in the picture is where three.js puts it',()=>{
  const f={eye:{x:3,y:2,z:-4},aim:{x:1,y:1.2,z:2},fov:37};cam.fov=37;cam.aspect=1.6;cam.updateProjectionMatrix();cam.position.set(3,2,-4);cam.lookAt(1,1.2,2);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  for(const p of [[1,1.2,2],[2,2.4,1],[0,.3,3],[2.6,1.7,-1]]){const v=new Vector3(...p).project(cam),q=project(f,{x:p[0],y:p[1],z:p[2]},1.6);assert.ok(Math.abs(v.x-q[0])<1e-6&&Math.abs(v.y-q[1])<1e-6,`${p}: ${v.x},${v.y} and ${q}`)}
  assert.ok(!shows(f,{x:5,y:1.6,z:-9}),'behind the lens');assert.ok(!shows(f,{x:1,y:1.2,z:2},{others:[{x:2,y:1.6,z:-1}]}),'somebody before him');assert.ok(!shows(f,{x:1,y:1.2,z:2},{reach:()=>.4}),'a wall before him');assert.ok(shows(f,{x:1,y:1.2,z:2},{reach:()=>1}));
});

// Whom the story leads him to in the first two books, where he stands, and where that one is found.
const steps=[...list,...two.quests].flatMap(q=>q.steps.map(s=>({q,s}))).filter(({s})=>s.do==='talk'&&Array.isArray(s.at)&&scenes[s.scene]&&!scenes[s.scene].place&&!scenes[s.scene].altar&&!scenes[s.scene].seated&&!scenes[s.scene].marks);
const roster=[...mainCast,...all.cast];
for(const [name,W,H,far] of [['a wide screen',1280,720,[2,3,4]],['an upright phone',390,844,[3]]])test('in the talks of books one and two the speaker is seen, from every side he can come from: '+name,t=>{
  const was=[innerWidth,innerHeight];innerWidth=W;innerHeight=H;t.after(()=>{[globalThis.innerWidth,globalThis.innerHeight]=was});
  let n=0,plain=0,close=0;const bad=[];
  for(const {q,s} of steps){
    const sc=scenes[s.scene],first=sc.who.find(x=>x!=='lykos');if(!first)continue;const e=roster.findLast(c=>c.id===first&&c.with?.[0]===q.id)??roster.find(c=>c.id===first&&c.at)??{at:s.at,yaw:0};if(!Array.isArray(e.at))continue;
    for(const r of far)for(let a=0;a<8;a++){
      cast.people.clear();cast.place(first,{x:e.at[0],z:e.at[1],yaw:e.yaw??0,clip:e.clip});lab.g.at.set(first,e);for(const id of sc.who)if(id!=='lykos'&&id!==first){const o=roster.findLast(c=>c.id===id&&c.with?.[0]===q.id);cast.place(id,{x:o?.at?.[0]??e.at[0]+1.2,z:o?.at?.[1]??e.at[1]+.6,yaw:o?.yaw??0,clip:o?.clip})}
      const x=e.at[0]+Math.sin(a*Math.PI/4)*r,z=e.at[1]+Math.cos(a*Math.PI/4)*r,y=ground(x,z);if(Math.abs(y-ground(...e.at))>.8||city.world.resolveCapsule(x,z,y,.28,1.75,null).hitCount)continue;
      if(!free({collision:city.world,ground,clear:()=>true},[x,y,z],e.at))continue;
      lab.stand(x,z,Math.atan2(x-e.at[0],z-e.at[1]));hero.away=false;talk.play(s.scene,sc,()=>{});
      for(const early of [true,false]){
        // early: he is still on his way, as when somebody presses E at once.
        if(!early)for(let i=0;i<260;i++)talk.update(1/60);
        for(const k of shots(sc)){
          talk.wait=Infinity;talk.shoot(k);n++;const f=talk.frame;if(!f){plain++;continue}
          if(talk.fixed)continue;if(talk.kind===k)close++;
          const who=talk.kind==='two'||talk.kind==='wide'?[talk.partner,...talk.pace?[]:['lykos']]:talk.kind==='over'?[talk.partner]:[talk.kind];
          for(const id of who)if(!seen(f,head(id)))bad.push(`${s.scene} ${r} m, ${a*45}, ${early?'early ':''}${k} as ${talk.kind}: ${id}`);
        }
      }
      talk.scene=null;talk._halt();
    }
  }
  console.log(`# ${steps.length} talks, ${n} pictures, ${close} as wanted, ${plain} left to the walking view`);
  assert.deepEqual(bad.slice(0,12),[],bad.length+' of '+n);assert.ok(n>600*far.length,n+'');assert.ok(plain<.02*n,plain+' plain of '+n);if(W>H)assert.ok(close>.7*n,close+' as wanted of '+n);
});

test('Myrto at her door: he comes from the second door, and nobody shows a door instead of a face',()=>{
  const e=roster.find(c=>c.id==='myrto'&&c.with?.[1]==='door');cast.people.clear();cast.place('myrto',{x:e.at[0],z:e.at[1],yaw:e.yaw});lab.g.at.set('myrto',e);
  lab.stand(-615.3,-786.6,0);talk.play('myrto-door',scenes['myrto-door'],()=>{});assert.ok(talk.pace,'he takes the last steps on his feet');
  let cuts=0,last=talk.frame;const frames=()=>{for(let i=0;i<20;i++){talk.update(1/60);if(talk.frame!==last){cuts++;last=talk.frame}}};
  // On his way: both, one picture, whatever is asked for.
  talk.t=1;talk.next();talk.wait=Infinity;assert.equal(talk.kind,'two');assert.equal(talk.later,'lykos');assert.equal(talk.frame,last,'no cut to the same picture');
  for(let i=0;i<9;i++)frames();assert.ok(!talk.pace);assert.equal(talk.kind,'lykos');assert.ok(seen(talk.frame,head('lykos')));assert.equal(cuts,1);
  // The lens is not sent on while it is still coming from the walk.
  last=talk.frame;lab.g.xp.lens.u=.4;talk.wait=Infinity;talk.shoot('myrto');talk.update(1/60);assert.equal(talk.frame,last);lab.g.xp.lens.u=1;talk.update(1/60);assert.equal(talk.kind,'myrto');
  talk.shoot('myrto');assert.equal(talk.kind,'myrto');assert.ok(seen(talk.frame,head('myrto')));
  // Somebody carries her off: the picture notices it, once.
  cast.people.get('myrto').x+=3;last=talk.frame;cuts=0;for(let i=0;i<9;i++)frames();assert.ok(cuts<=1,cuts+'');if(talk.frame)assert.ok(seen(talk.frame,head('myrto')));
  talk.scene=null;
});

test('in the evening she and he sit side by side against the warm wall, and are seen',async()=>{
  const {Story}=await import('../src/game/story-mode.js'),b=spots.benches.kiln,[lx,lz,la]=b.lykos,[mx,mz,ma]=b.partner;
  assert.ok(Math.hypot(lx-mx,lz-mz)>.7&&Math.hypot(lx-mx,lz-mz)<1,'beside each other');assert.ok(Math.abs(la-ma)>.2&&Math.abs(la-ma)<.7,'turned a little');
  const kiln=city.world._collect(lx-3,lx+3,lz-3,lz+3).filter(c=>c.kind==='cyl'&&c.tag==='prop:kiln').sort((a,b)=>Math.hypot(a.cx-lx,a.cz-lz)-Math.hypot(b.cx-lx,b.cz-lz))[0];assert.ok(kiln);
  for(const [x,z] of [[lx,lz],[mx,mz]]){const d=Math.hypot(x-kiln.cx,z-kiln.cz)-kiln.radius;assert.ok(d>.24&&d<.5,'to the wall: '+d.toFixed(2));assert.equal(city.world.resolveCapsule(x,z,ground(x,z),.2,1.0,null).hitCount,0)}
  // Each is turned to the other's side, not away.
  assert.ok(Math.sin(la)*(mx-lx)+Math.cos(la)*(mz-lz)>0&&Math.sin(ma)*(lx-mx)+Math.cos(ma)*(lz-mz)>0);
  cast.people.clear();cast.place('myrto',{x:-645.2,z:-819.4,yaw:1.9});cast.place('mikon',{x:-644,z:-818});lab.stand(-644.2,-818.6,0);lab.g.mode=Story.prototype.view;hero.away=false;
  talk.play('myrto-night',scenes['myrto-night'],()=>{});for(let i=0;i<9;i++)talk.update(1/60);
  assert.equal(cast.people.get('myrto').want,'ground');assert.equal(cast.people.get('lykos').want,'ground');assert.equal(cast.people.get('mikon').want,'sleep');assert.ok(hero.away);
  for(const k of ['wide','two','myrto','lykos','over']){talk.shoot(k);assert.ok(talk.fixed,k);for(const id of k==='two'||k==='wide'?['myrto','lykos']:k==='over'?['myrto']:[k])assert.ok(seen(talk.frame,head(id)),k+': '+id)}
  // In a close picture the other one is not cut through the face: he is out of it, or whole.
  for(const [k,o] of [['myrto','lykos'],['lykos','myrto']]){talk.shoot(k);const [x]=project(talk.frame,head(o),16/9);assert.ok(Math.abs(x)>1.08||Math.abs(x)<.85,`${k}: ${o} at ${x.toFixed(2)}`)}
  let went=null;lab.g.xp.travel=v=>{went=v};talk.close();assert.ok(went,'the dark comes down before he stands');assert.ok(!hero.away);lab.g.mode=null;
});
