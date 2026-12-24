// The day turns once: when he sleeps (B117), and after an errand of the night, not in it (B115).
import test from 'node:test';
import assert from 'node:assert/strict';
import {plugins} from '../src/life/plugins.js';
import {rest} from '../src/life/home/index.js';
import {nightFrom,underway} from '../src/life/nights.js';
import {all} from '../src/game/packs.js';
import {quests as acts} from '../src/game/story-acts.js';
import {night} from '../src/life/home/night.js';
import {fresh} from '../src/life/state.js';
import {lifeHost} from './support/life-host.mjs';
globalThis.document??={activeElement:null,querySelector:()=>({})};
const list=[...new Map([...acts,...all.quests].map(q=>[q.id,q])).values()];
const start=(opts={})=>{const x=lifeHost({plugins,...opts});x.life.begin();x.life.s.slot=14;x.life.give({obols:60});x.dawns=0;const f=x.life.dawn.bind(x.life);x.life.dawn=o=>{x.dawns++;return f(o)};return x};
const press=(el,word)=>el.find(k=>k.tag==='button'&&k.text.includes(word)).click();

test('whenever and wherever he lies down, there is one dawn, one page of the morning, and a way out of it',()=>{
  for(const where of ['home','yard','kiln','neighbour','inn','stoa'])for(let h=0;h<24;h+=.5){
    const x=start(),{life,host}=x;host.setHour(12);life.update(.1);for(let t=12;(t%24)!==h;t+=.5){host.setHour(t);life.update(.1)}host.setHour(h);life.update(.1);
    // Up through the night he has seen the day turn already; whoever sleeps after that sleeps into the same day.
    const had=x.dawns,begun=h>=4&&h<6.4;if(life.screen)life.close();const at=where+' at '+h;assert.equal(had,h>=4&&h<12?1:0,at);
    assert.ok(rest(life,where),at);if(!begun)press(life.screen.el,'Sleep');
    assert.equal(x.dawns-had,begun?0:1,at);assert.ok(Math.abs(host.hour()-6.4)<1e-9,at);
    for(let i=0;i<20;i++)life.update(.25);assert.equal(x.dawns-had,begun?0:1,at+', later');assert.equal(life.s.slot,14+x.dawns);
    if(!begun){assert.ok(!life.screen.asleep,at);press(life.screen.el,'Get up')}assert.equal(life.screen,null,at);
  }
});
test('a page asleep that has had no morning gives the city back after three seconds',()=>{
  const {life}=start();life.wake=()=>{};rest(life,'stoa');press(life.screen.el,'Sleep');for(let i=0;i<11;i++)life.update(.25);assert.ok(life.screen);for(let i=0;i<3;i++)life.update(.25);assert.equal(life.screen,null);assert.ok(!life.busy);assert.equal(night.open,null);
});
test('waiting at a shut gate, and sleeping in the open, turn the day once',()=>{
  for(const h of [19,22,1,3.9]){const x=start();x.host.setHour(h);x.life.update(.1);x.life.sleep({hour:5.3});x.life.update(.1);x.life.update(.1);assert.equal(x.dawns,1,'at '+h)}
});
test('every errand of the night is played across four o’clock, and the day turns once, after it',()=>{
  const nights=list.filter(q=>q.steps.some(s=>s.alone||[s.hour,s.jump?.hour,s.leap?.hour].some(h=>h!=null&&h<7)));
  assert.deepEqual(nights.map(q=>q.id).sort(),['b2-temple','b3-jugs','fifty','g-paralos','hinge','w-watch'],'a new one is played here too');
  for(const q of nights)for(const choice of q.id==='g-paralos'?['up','down','with']:['x']){
    const quiet={...q,needs:[],when:undefined,reward:undefined,steps:q.steps.map(s=>({...s,reward:undefined}))},first=nightFrom(q);assert.ok(first>=0,q.id);
    // He dawdles on one step after another, so that four o'clock comes on each of them.
    for(let slow=first;slow<q.steps.length;slow++){
      const x=start({quests:[quiet]}),{life,host,quests:Q,state}=x;state.flags['g:night']=choice;let idle=false;host.idle=()=>idle;Q.start(q.id);Q.begin();
      host.setHour(21);life.update(.1);let crossed=false,guard=0;
      while(!Q.done(q.id)&&guard++<60){
        const i=state.step[q.id],s=Q.step(q.id);
        if(i>=slow&&!crossed){crossed=true;for(let t=21.5;t<30;t+=.5){host.setHour(t);life.update(.1);life.update(.1)}assert.equal(x.dawns,0,q.id+'/'+s.id+' '+choice)}
        assert.ok(i<first||underway(Q));life.update(.1);assert.equal(x.dawns,0);Q.advance(q.id);
      }
      assert.ok(Q.done(q.id));if(!crossed)continue;
      life.update(.1);assert.equal(x.dawns,0,'not before its last card has been read');idle=true;life.update(.1);assert.equal(x.dawns,1,q.id);
      if(life.screen)life.close();for(let i=0;i<20;i++)life.update(.2);assert.equal(x.dawns,1);
    }
  }
});
test('an errand of the night that is left lying does not stop the year, and by day nothing is held',()=>{
  const q={...list.find(q=>q.id==='w-watch'),needs:[],when:undefined};const x=start({quests:[q]}),{life,host,quests:Q}=x;Q.start(q.id);
  assert.ok(!underway(Q),'he has not taken the bell yet');host.setHour(23);life.update(.1);host.setHour(5);life.update(.1);assert.equal(x.dawns,1);
  if(life.screen)life.close();Q.advance(q.id);assert.ok(underway(Q));for(let t=5;t<5+48;t+=.5){host.setHour(t);life.update(.1);if(life.screen)life.close()}assert.equal(x.dawns,2);
  // In a save the owed day is kept.
  assert.equal(life.s.turn,true);assert.equal(fresh().turn,false);rest(life,'stoa');press(life.screen?.el??{find:()=>({click(){}})},'Sleep');assert.equal(x.dawns,3);assert.equal(life.s.turn,false);
});
test('a morning that had to wait does not come after the next one',()=>{
  const x=start(),{life,host}=x;host.story={};const open=[],show=life.show.bind(life);life.show=p=>{open.push(p);return show(p)};
  life.dawn();host.setHour(22);life.update(.1);rest(life,'stoa');press(life.screen.el,'Sleep');press(life.screen.el,'Get up');const n=open.length;
  for(let i=0;i<20;i++){life.update(.2);life.notice({...host.pos,hour:7})}assert.equal(open.length,n);assert.equal(life.screen,null);
});
