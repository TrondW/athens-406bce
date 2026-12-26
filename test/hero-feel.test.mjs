import test from 'node:test';
import assert from 'node:assert/strict';
import {feelRig,measure,stairs,slope} from './support/feel.mjs';

const rig=await feelRig();
const ways=[['walk',{}],['jog',{}],['run',{}],['jog',{turn:.8}],['walk',{land:stairs()}],['jog',{land:stairs()}],['walk',{land:stairs(-.17)}],['jog',{land:stairs(-.17)}],['jog',{land:slope(.18),incline:true}],['jog',{land:slope(-.18),incline:true}]];
for(const fps of [60,30])test(`feet hold the ground and the camera rides level at ${fps} pictures a second`,()=>{
  for(const [act,o] of ways){
    const r=measure(rig,act,{fps,...o}),name=`${act} ${o.land?'on a grade or stairs':o.turn?'in a circle':'on the level'}`;
    if(!o.incline)assert(r.hover<.06,`${name}: a sole hangs over the ground for ${r.hover} s`);
    assert(r.slide<2,`${name}: a planted sole moves ${r.slide.toFixed(1)} cm (${r.where})`);
    assert(r.camRipple<1.2,`${name}: the camera bobs ${r.camRipple.toFixed(1)} cm`);
    if(o.land&&act==='walk'&&fps===60)assert(r.hipRipple<4.2,`${name}: the hips bob ${r.hipRipple.toFixed(1)} cm`);
    assert(r.lift!==null&&r.lift<.12,`${name}: the first foot lifts after ${r.lift} s`);
    assert(r.stopTime!==null&&r.stopTime<.8,`${name}: stands still after ${r.stopTime} s`);
  }
});
test('he turns on the spot without dragging a foot',()=>{
  for(const spin of [1.57,3.1]){const r=measure(rig,'turn',{spin,time:2.4,rest:.2});assert(r.slide<2,r.where);assert(r.turnTime<(spin<2?.62:.9),`${spin}: ${r.turnTime} s`)}
});
test('left alone he moves a little, and a step ends it at once',()=>{
  const {walker:w,hero,engine}=rig,seen=[];engine.dateSpec={localSolarHour:12.5};rig.land(()=>0);w.enterAt(-1500,-1900,0,-.1);w.setThirdPerson(true);
  const play=hero.play;hero.play=n=>{seen.push(n);return play.call(hero,n)};
  for(let i=0;i<60*45;i++)w.update(1/60);
  // The round of exactly three (about, bag, brow) has made way for hero-stand.js: a good dozen habits, drawn by lot,
  // and none of them twice within a minute. What is promised is therefore the variety and no longer the names.
  // Since the second round of the hero he stands plain for four to nine seconds between two of them: four are enough.
  assert(seen.length>=4&&seen.length<=9,`${seen.length} in 45 s: ${seen}`);assert.equal(new Set(seen).size,seen.length,'the same thing twice within a minute: '+seen);
  hero.play('about');hero.gesture.idle=true;rig.down('KeyW');for(let i=0;i<40;i++)w.update(1/60);assert.equal(hero.gesture,null);rig.up('KeyW');
  hero.lock('talk');seen.length=0;for(let i=0;i<60*20;i++)w.update(1/60);assert.equal(seen.length,0);hero.release('talk');hero.play=play;
});
