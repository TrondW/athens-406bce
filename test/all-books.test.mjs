// Over every book of the story at once: whoever is needed is where his scene is
// (B112), whoever is there may open it (B119), and wherever a card sets him down
// he stands free, at every stage of his house, and sees where to go (B116).
import test from 'node:test';
import assert from 'node:assert/strict';
import {Story} from '../src/game/story-mode.js';
import {Quests,holds} from '../src/game/quests.js';
import {all,stepAside} from '../src/game/packs.js';
import {hillScenes} from '../src/game/story-speech.js';
import {quests as main,cast,spots} from '../src/game/story-acts.js';
import {fresh} from '../src/game/save.js';
import {Chooser} from '../src/life/hud/choose.js';

const scenes={...hillScenes,...all.scenes},roster=[...cast,...all.cast],quests=[...main,...all.quests],byId=new Map(quests.map(q=>[q.id,q])),P=Story.prototype;
const before=q=>{const out=new Set(),go=id=>{for(const n of byId.get(id)?.needs??[])if(!out.has(n)){out.add(n);go(n)}};go(q.id);return [...out]};
/** Every way in which a condition on the player's choices can be met. */
const ways=o=>Object.entries(o??{}).reduce((a,[k,v])=>a.flatMap(f=>[v].flat().map(x=>({...f,[k]:x}))),[{}]);
/** The city of this step: id → place, by the rules of the game itself. */
function peopled(q,i,flags){
  const s=q.steps[i],st=fresh();st.act=q.act??5;st.done=before(q);st.step={[q.id]:i};st.tracked=q.id;Object.assign(st.flags,flags);
  const meets=w=>Object.entries(w).every(([k,v])=>k==='done'?[v].flat().every(d=>st.done.includes(d)):k==='not'?!meets(v):k==='flag'?holds(st.flags,v):k==='either'?v.some(meets):true);
  const me=Object.assign(Object.create(P),{state:st,quests:new Quests(quests,st),dark:false,xp:{getHour:()=>s.comes?s.comes[0]+.1:s.hour??12},life:{meets}});
  return stepAside(new Map([...new Set(roster.map(c=>c.id))].map(id=>[id,P._entry.call(me,id)])),c=>c.task&&st.step[c.task]!==undefined);
}
test('at every talk of every book each person of the scene stands within ten metres of its place',t=>{
  const bad=[];let n=0;
  for(const q of quests)q.steps.forEach((s,i)=>{
    // On the hill and in the Assembly everybody is where the sitting has put him.
    if(s.do!=='talk'||scenes[s.scene].place||!Array.isArray(s.at))return;
    for(const who of scenes[s.scene].who){
      if(who==='lykos'||who==='mikon'||!roster.some(c=>c.id===who))continue;n++;
      // Some come only after some of his choices: each of these has to work.
      const own=roster.filter(c=>c.id===who&&(c.with?.[0]===q.id||c.task===q.id)&&c.only).flatMap(c=>ways(c.only)),far=[];let near=0;
      for(const a of ways(s.only))for(const b of [{},...own]){
        if(!holds({...b,...a},s.only))continue;const c=peopled(q,i,{...b,...a}).get(who);
        // Whoever walks about is met on the way.
        if(c?.roams){near++;continue}if(!c)continue;const d=Math.hypot(c.at[0]-s.at[0],c.at[1]-s.at[1]);if(d<10)near++;else far.push(d.toFixed(0)+' m');
      }
      if(!near||far.length)bad.push(q.id+'/'+s.id+' '+who+' '+(far[0]??'is nowhere'));
    }
  });
  t.diagnostic(n+' people');assert.deepEqual(bad,[]);
});

/** At the gate of the court: the first of them behind the leaf. */
function gate(people,{at=[0,0],open=()=>true,moving=[],step=['b2-court','won']}={}){
  const q=byId.get(step[0]),i=q.steps.findIndex(s=>s.id===step[1]),s=q.steps[i],who=scenes[s.scene].who,st=fresh();st.step={[q.id]:i};
  const here=new Map(Object.entries(people)),g=Object.assign(Object.create(P),{on:true,holds:new Set(),t:9,moving,state:st,cast:{has:id=>here.has(id),head:id=>({x:here.get(id)[0],z:here.get(id)[1]})},xp:{walker:{worldPos:{x:at[0],z:at[1]}},getHour:()=>12},_open:open,_called:id=>id,_absent:()=>null,_asks(){},life:{offers(){},meets:()=>false},
    quests:{active:()=>[q],step:x=>x===q||x===q.id?s:null,tracked:q,byId,done:()=>false}});
  return {g,s,who};
}
test('whoever belongs to the scene of the errand opens it, the nearest first, and no passer-by has the E then',()=>{
  const {who}=gate({}),first=who[0],second=who.find(n=>n!==first&&n!=='lykos'&&n!=='mikon'),look=(p,yaw=[0,-1],o={},pass=[0,-1])=>{const {g}=gate(p,o),c=new Chooser();c.look(0,0,...yaw);g.offers((at,r,make,b,round)=>c.see(at,r,make,b,round));if(pass)c.see(pass,2.7,()=>({id:'greet:child',text:'Say good day',light:true}),.3);return {n:c.pick(0),at:g.errandAt()}};
  // Myrto before him, the first of the scene behind his back.
  let r=look({[first]:[0,4.4],[second]:[.3,-2]});assert.equal(r.n.name,'to '+second);assert.deepEqual(r.at,[.3,-2]);
  // The boy too, where the scene is; far from it he only runs along.
  const home={step:['b3-door','home']};assert.equal(look({myrto:[0,4.4],mikon:[.3,-2]},[0,-1],home).n.name,'to mikon');r=look({myrto:[0,40],mikon:[.3,-2]},[0,-1],home);assert.equal(r.n.id,'greet:child');assert.deepEqual(r.at,[0,40]);
  // Within four metres of one of them E is never a stranger's, wherever he looks.
  for(let a=0;a<6.3;a+=.35)assert.equal(look({[first]:[2.5,-2.9]},[Math.sin(a),-Math.cos(a)]).n?.name,'to '+first);
  assert.equal(look({[first]:[0,-4.6]},[0,1],{},[0,1]).n.id,'greet:child');
  // Behind a wall nobody talks, and nobody begins before the first has come.
  assert.equal(look({[first]:[0,-3],[second]:[1,-3]},[0,-1],{open:id=>id===second},null).n.name,'to '+second);
  assert.equal(look({[first]:[0,-3],[second]:[1,-3]},[0,-1],{moving:[[first,null]]},null).n,null);
});
test('a running scene comes before somebody’s ordinary place',()=>{
  const q=byId.get('b3-jugs'),c=peopled(q,q.steps.findIndex(s=>s.id==='table'),{}).get('euthias');assert.equal(c.with[0],'b3-jugs');
});

test('each jump and leap of each book lands on free ground at every stage of the house, with a free view of what the task names',async t=>{
  const {buildCity}=await import('./support/city-rig.mjs'),{HomePlot,STAGES}=await import('../src/world/home-plot.js'),{homeFloor,onPlot}=await import('../src/world/home-site.js');
  const {world,floor}=await buildCity(),plot=new HomePlot({root:{add(){},remove(){}},collision:world,ground:floor}),bad=[];let n=0;
  const y=(x,z)=>homeFloor(x,z)??floor(x,z);
  for(const q of quests)q.steps.forEach((s,i)=>{for(const [kind,j] of [['jump',s.jump],['leap',s.leap]]){
    if(!j)continue;n++;const [x,z,yaw]=j.to,name=q.id+'/'+s.id+' '+kind,see=[-Math.sin(yaw),-Math.cos(yaw)],home=onPlot(x,z,6);
    for(let stage=0;stage<(home?STAGES:1);stage++)for(const choice of home&&stage>=5?['workshop','kiln','stall']:['workshop']){
      plot.stage=stage;plot.choice=choice;const g=y(x,z),say=w=>bad.push(name+(home?' stage '+stage+' '+choice:'')+': '+w);
      if(world.resolveCapsule(x,z,g,.4,1.75,null).hitCount)say('in something');
      let far=3;for(let d=0;d<=3;d+=.1){const a=x+see[0]*d,b=z+see[1]*d;if(world.resolveCapsule(a,b,Math.max(y(a,b),g)+1.1,.1,.6,null).hitCount){far=d;break}}
      if(far<3)say('view ends after '+far.toFixed(1)+' m');
    }
    // What the next words name lies before his eyes: what is his own step after a jump, the next one after a leap.
    const next=kind==='jump'?[s]:(()=>{const out=[];for(let k=i+1;k<q.steps.length;k++){out.push(q.steps[k]);if(!q.steps[k].only)break}return out})();
    for(const o of next){if(!Array.isArray(o.at))continue;const dx=o.at[0]-x,dz=o.at[1]-z,d=Math.hypot(dx,dz);if(d<1.5||d>120)continue;const off=Math.acos(Math.max(-1,Math.min(1,(dx*see[0]+dz*see[1])/d)));if(off>.7)bad.push(name+': looks '+(off*57.3).toFixed(0)+' degrees past '+o.id+', '+d.toFixed(0)+' m')}
  }});
  t.diagnostic(n+' landings');assert.deepEqual(bad,[]);
});
