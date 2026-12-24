import test from 'node:test';
import assert from 'node:assert/strict';
import {Story} from '../src/game/story-mode.js';
import {all} from '../src/game/packs.js';

// B110: before the court Myrto began the talk about the ruin instead of the line the book had led to.
test('whom an errand sends him to speaks of the errand first, and a “not now” lasts for the day',()=>{
  const ask=all.asks.find(a=>a.side==='h-ruin'),errand=all.quests.find(q=>q.steps.some(s=>s.do==='talk'&&all.scenes[s.scene]?.who?.includes('myrto')));
  const step=errand.steps.find(s=>s.do==='talk'&&all.scenes[s.scene]?.who?.includes('myrto'));
  let on=[],here=[ask.near[0],ask.near[1]],talk=null;
  const g={state:{act:2,items:[],done:['hinge'],step:{},flags:{},life:{slot:5}},life:{meets:()=>true},cast:{has:()=>true,head:()=>({x:here[0],z:here[1]})},
    quests:{done:id=>g.state.done.includes(id),open:()=>true,byId:new Map(all.quests.map(q=>[q.id,q])),active:()=>on,step:()=>step,start:id=>{g.state.step[id]=0},track(){}},
    near:([x,z],r)=>Math.hypot(x-here[0],z-here[1])<r,_between:()=>false,_open:()=>true,_called:()=>'Myrto',_talk:(s,done)=>{talk=done}};
  const offered=()=>{const out=[];Story.prototype._asks.call(g,(a,r,m)=>out.push(m()));return out.filter(o=>o.id==='talk:home-ruin-ask')};
  assert.equal(offered().length,1);
  on=[errand];assert.equal(offered().length,0,'the errand comes first');on=[];
  here=[-236,-438];assert.equal(offered().length,0,'one does not speak of next door at the court');here=[ask.near[0],ask.near[1]];
  // Not now.
  offered()[0].act();g.state.flags.homeRuin='no';talk();
  assert.equal(offered().length,0);assert.equal(g.state.step['h-ruin'],undefined);
  g.state.life.slot++;assert.equal(offered().length,1,'on another day she may ask again');
  offered()[0].act();g.state.flags.homeRuin='ask';talk();assert.equal(g.state.step['h-ruin'],0);assert.equal(offered().length,0);
});
