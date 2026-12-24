import test from 'node:test';
import assert from 'node:assert/strict';
import {abroad,outdoors,turnout,wrapUp} from '../src/living/outdoors.js';
import {chill,kind} from '../src/life/weather/days.js';
import {slot} from '../src/life/calendar.js';
import {random} from '../src/living/folk-wardrobe.js';
const set=(cold,rain)=>Object.assign(outdoors,{cold,rain});
test('without weather nobody dresses otherwise or stays at home',()=>{
  set(0,0);for(const w of ['rest','work','watch','tavern'])for(const r of [true,false])assert.equal(turnout(w,r),1);
  assert.equal(abroad(),1);const who={sex:'men',dress:'tunic',bare:true};assert.equal(wrapUp(who,random(3)),who);assert.deepEqual(who,{sex:'men',dress:'tunic',bare:true});
});
test('in rain the open benches empty, the porches fill and the tavern keeps its guests',()=>{
  set(.6,.8);assert.ok(turnout('rest',false)<.1);assert.ok(turnout('rest',true)>1);assert.ok(turnout('work',false)>.5);
  assert.equal(turnout('tavern',false),1);assert.equal(turnout('watch',false),1);assert.ok(abroad()<.45&&abroad()>.25);
});
test('on a January day most men out of doors have a cloak or a cap, and in August as before',()=>{
  const count=()=>{let bare=0,cloak=0,cap=0;for(let i=0;i<400;i++){const w=wrapUp({sex:'men',dress:'tunic',bare:i%2===0},random(i*7.13+1));bare+=!!w.bare;cloak+=!!w.wears?.includes('chlamys');cap+=!!w.wears?.includes('pilos')}return {bare,cloak,cap}};
  set(1,0);const c=count();assert.ok(c.bare<40&&c.cloak>200&&c.cloak<300&&c.cap>120,JSON.stringify(c));
  // Whoever carries on his shoulder has no cloak pinned there.
  for(let i=0;i<200;i++)assert.ok(!wrapUp({sex:'men',dress:'tunic'},random(i),{load:true}).wears?.includes('chlamys'));
  set(0,0);assert.deepEqual(count(),{bare:200,cloak:0,cap:0});
});
test('it is cold in Gamelion and warm in Metageitnion',()=>{
  assert.equal(chill(slot('Metageitnion',12),22),0);assert.ok(chill(slot('Gamelion',6),8)>.85);
  const nov=chill(slot('Maimakterion',18),12);assert.ok(nov>.4&&nov<.95);assert.ok(chill(slot('Elaphebolion',12),12)<.5);
});
test('smoke stands over the roofs on a cold evening, and never in summer or at noon',async()=>{
  const {thickness,hearths}=await import('../src/life/weather/smoke.js');
  assert.equal(thickness(18.5,0),0);assert.equal(thickness(12,1),0);assert.ok(thickness(18.5,.9)>.8);assert.ok(thickness(18.5,.9,.8,1.9)<.4);
  const list=hearths(Array.from({length:900},(_,i)=>[i*7.3,60,i*3.1,0]));assert.ok(list.length>170&&list.length<310,list.length);
  assert.ok(list.some(([x])=>x<1500)&&list.some(([x])=>x>5000),'all over the city, not in one quarter');
});
