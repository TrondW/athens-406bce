// The errand of the golden lamp: it can be played in every branch, its places are where the things stand, and nobody
// is ever shut in behind the rope.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as pack from '../src/game/pack-cella.js';
import {all,clashes} from '../src/game/packs.js';
import {faults} from '../src/game/quests.js';
import {walks} from '../src/game/talk-script.js';
import {plugins,works as plugged} from '../src/life/plugins.js';
import {lifeHost} from './support/life-host.mjs';
import {erechtheionBase,erechtheionFrame,erechtheionPlan} from '../src/arch/erechtheion-plan.js';
import {leafEnds} from '../src/arch/erechtheion-image.js';
import {lampFlame,lampGlow} from '../src/core/cella-light.js';
import {templeLamp,templeRope} from '../src/core/temple-rope.js';
import {both,load} from '../src/living/film-loads.js';
import {bothHands} from '../src/game/hero-carry.js';
import Oil,{START,FULL,BRIM} from '../src/life/trades/works/oil.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
const {quests,scenes,spots}=pack,q=quests[0],F=erechtheionFrame(),plan=erechtheionPlan();
const words=o=>typeof o==='string'?[o]:o&&typeof o==='object'?Object.values(o).flatMap(words):[];

test('the errand hangs together, clashes with nobody and keeps to the house style',()=>{
  assert.deepEqual(clashes(),[]);assert.deepEqual(faults(quests,scenes),[]);
  for(const s of Object.values(scenes))for(const p of s.who)assert.ok(p==='lykos'||all.people[p],p);
  const l=pack.lessons[q.lesson];assert.ok(l.text.split(/\s+/).length<=70&&l.source&&l.sure);
  assert.ok(pack.evidence[q.id].known.every(k=>k.length===3&&k[2])&&pack.evidence[q.id].ours);
  for(const t of [...words(quests),...words(scenes),...words(pack.lessons),...words(pack.things),...words(pack.evidence)])assert.doesNotMatch(t,/—|'|undefined/,t);
});
test('every branch comes to its end',()=>{
  const seen=new Set();
  for(let k=0;k<12;k++){
    const {state,quests:Q}=lifeHost({plugins,quests});assert.ok(Q.start(q.id));let n=0;
    while(!Q.done(q.id)){assert.ok(++n<9);const s=Q.step(q.id);
      if(s.do==='talk'){const w=[...walks(scenes[s.scene],state.flags)];Object.assign(state.flags,w[k%w.length].flags);assert.ok(Q.did('talk',s.scene))}
      else assert.ok(s.do==='work'?plugged[s.work]&&Q.did('work',s.work,.5):Q.did(s.do,s.thing),s.id)}
    assert.deepEqual(state.items,[]);seen.add(state.flags.cella)}
  assert.equal(seen.size,3);
});
test('the jars, the lamp and the woman by the rope are where the errand says, and he can stand there',async()=>{
  const {world}=await prepareWorld(),base=erechtheionBase(),free=([x,z],y)=>!world.resolveCapsule(x,z,y,.3,1.75,null).hitCount;
  assert.ok(free(spots.syeris,base));assert.ok(free(spots.lamp,base+plan.room.floor));
  const [u,v]=F.local(...spots.lamp);assert.ok(Math.hypot(u-lampFlame[0],v-lampFlame[2])<1.2);
  assert.ok(F.local(...spots.syeris)[1]>plan.room.face+.3,'she stands in the porch');
  const j=F.local(...spots.jars);assert.ok(j[1]<plan.west.front-.3&&j[1]>plan.west.back);
  let near=false;for(let a=0;a<16;a++)near||=free([spots.jars[0]+Math.cos(a*Math.PI/8)*.9,spots.jars[1]+Math.sin(a*Math.PI/8)*.9],base+plan.west.floor);assert.ok(near,'one can come up to the jars');
  // While the rope is taken down nothing of it is left in the way.
  const [a]=leafEnds(plan),mid=F.world(0,a[1]);templeRope.set(true);assert.ok(free(mid,base+plan.room.floor));templeRope.set(false);assert.ok(!free(mid,base+plan.room.floor));
});

test('at the door neither the leaves nor a column hide one of the two who talk',async()=>{
  globalThis.innerWidth=1600;globalThis.innerHeight=900;
  const {Talk}=await import('../src/game/talk.js'),{world}=await prepareWorld(),base=erechtheionBase(),c=pack.cast[0],o=c.at,seen=[];
  // Everywhere the talk may put him: a pace or more before her, up to .8 to either side of where she looks (talk.js).
  for(let off=-.8;off<.81;off+=.2)for(const d of [1.15,1.35,1.5])for(const wide of [16/9,4/3,.5]){
    const a=c.yaw+off,x=o[0]+Math.sin(a)*d,z=o[1]+Math.cos(a)*d,A={x,y:base+1.62,z,yaw:a+Math.PI},B={x:o[0],y:base+1.52,z:o[1],yaw:a};innerWidth=1000*wide;innerHeight=1000;
    assert.ok(!world.resolveCapsule(x,z,base,.3,1.75,null).hitCount,'he can stand there');
    for(const kind of ['two','over','c-syeris','lykos']){
      const t=Object.assign(Object.create(Talk.prototype),{scene:{who:['c-syeris','lykos']},partner:'c-syeris',people:['c-syeris','lykos'],side:0,lean:c.side,
        game:{view(){},xp:{walker:{worldPos:{x,y:base+1.62,z},_groundYAt:()=>base},engine:{},collision:world,getHour:()=>10},cast:{head:n=>n==='lykos'?A:B,has:()=>true,clearView(){},extras:[]}}});
      t.shoot(kind);const e=t.frame.eye,clear=h=>world.raycastCameraArm(e.x,e.y,e.z,h.x,h.y,h.z,.10)>=.97;
      assert.ok(F.local(e.x,e.z)[1]>plan.room.face,'the lens stays in the porch');
      if(kind!=='c-syeris')assert.ok(clear(A),`he is hidden: ${kind} ${off.toFixed(1)} ${d}`);if(kind!=='lykos')assert.ok(clear(B),`she is hidden: ${kind} ${off.toFixed(1)} ${d}`);seen.push(kind)}}
  assert.ok(seen.length>300);
});
test('he carries the jar in both arms, and it is between his palms',()=>{
  const g=load('both','oil');g.computeBoundingBox();const {min,max}=g.boundingBox,w=bothHands.oil.wide;assert.ok(both.oil&&max.y-min.y>.4&&max.y-min.y<.55);
  let r=0;const p=g.attributes.position;for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i))<.04)r=Math.max(r,Math.abs(p.getX(i)));assert.ok(Math.abs(r-w)<.012,'belly '+r+', palms '+w);
});
const hand=(act,{calm=false,seconds=30,dt=1/60}={})=>{
  const {life}=lifeHost({plugins,quests});if(calm)life.host.settings.calm=true;let out;const w=new Oil(life,{who:'Syeris'},v=>{out=v});w.begin();w.start();let t=0;
  while(w.stage==='play'&&t<seconds){w.keys.clear();if(act(w,t))w.keys.add('act');w.update(dt);t+=dt}
  return {w,t,close(){w.close();return out}};
};
test('three swallows fill the lamp, one more runs over and costs nothing but another try',()=>{
  for(const calm of [false,true])for(const dt of [1/120,1/60,1/20]){
    let done=false;const r=hand(w=>{done||=w.gulp>=2.97;return !done},{calm,dt});assert.equal(r.w.stage,'show',`calm ${calm}, ${dt}: ${r.w.oil}`);assert.ok(r.w.oil>=FULL&&r.w.oil<=BRIM+.035);assert.equal(r.w.tries,1);assert.ok(r.w.full>.98&&r.close()>=quests[0].steps.find(s=>s.do==='work').need);
  }
  // He holds on and holds on: over the rim, and then from where it stood; only then does he let go in time.
  const greedy=hand(w=>w.tries<3||w.gulp<2.97);assert.equal(greedy.w.stage,'show');assert.equal(greedy.w.tries,3);assert.ok(greedy.close()>=.7);
  // A little at a time comes to the same.
  const sips=hand((w,t)=>w.oil<FULL&&t%2<1.3,{seconds:60});assert.equal(sips.w.stage,'show',String(sips.w.oil));
  // Whoever does nothing spoils nothing.
  const idle=hand(()=>false,{seconds:5});assert.equal(idle.w.stage,'play');assert.equal(idle.w.oil,START);
});
test('the flame in the picture grows with the oil, and the gold with the flame',()=>{
  const f=[],r=hand(w=>{f.push([w.oil,w.flame,w.gilt()]);return w.gulp<2.97});assert.equal(r.w.stage,'show');
  const red=c=>+c.match(/\d+/)[0];assert.ok(f.at(-1)[1]>f[0][1]+.3&&red(f.at(-1)[2])>red(f[0][2])+20);
});
test('on the day it was filled the lamp in the room burns higher',()=>{
  const m={scale:{setScalar(v){this.v=v}}},was=templeLamp.mesh;templeLamp.mesh=m;templeLamp.set(true);assert.ok(lampGlow.value>1.4&&m.scale.v>1.3);templeLamp.set(false);assert.equal(lampGlow.value,1);assert.equal(m.scale.v,1);templeLamp.mesh=was;
});
