// The story as data: every quest can be finished, every conversation ends, a
// bad save does no harm, and everybody stands on open, dry ground.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Quests,faults} from '../src/game/quests.js';
import {walks} from '../src/game/talk-script.js';
import {fresh,clean,load,save} from '../src/game/save.js';
import {quests,acts,cast,spots,later,evidence} from '../src/game/story-acts.js';
import {people,things,pieces,asides,hinges,flutes,firing,testimony,doubts,water} from '../src/game/story-text.js';
import {hillScenes as scenes} from '../src/game/story-speech.js';
import {drawings,scratch} from '../src/game/story-drawings.js';
import * as side from '../src/game/story-side.js';
import {voices,small} from '../src/game/story-voices.js';
import {choose,Street,HOUR} from '../src/game/story-street.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';

test('the quests hang together and every reference exists',()=>{
  assert.deepEqual(faults(quests,scenes),[]);
  for(const [id,s] of Object.entries(scenes)){
    for(const who of s.who)assert.ok(people[who],id+' has '+who);
    for(const w of walks(s))for(const b of w.said){
      if(b.who)assert.ok(s.who.includes(b.who),id+': '+b.who+' is not there');
      if(b.thing)assert.ok(things[b.thing]&&drawings[b.thing],id+' shows '+b.thing);
    }
  }
  for(const c of cast)assert.ok(people[c.id]&&c.at?.every(Number.isFinite),c.id);
  for(const q of [...quests,...side.quests])for(const s of q.steps)for(const i of [s.gives??[]].flat())assert.ok(drawings[i],i+' has no drawing in the bag');
  for(const l of later)assert.ok(scenes[l.scene]&&people[l.who]);
  // One hinge is wrong, one flute is too deep, and Act 3 has two lines to move.
  assert.equal(hinges.filter(h=>h.right).length,1);assert.equal(flutes.length,6);
  assert.equal(Object.values(testimony).filter(t=>t.saw!==(t.put==='saw')).length,2);
  for(const q of quests)for(const s of q.steps){
    for(const i of [s.gives??[],s.takes??[],s.item??[]].flat())assert.ok(things[i],q.id+' '+i);
    if(['catch','trail'].includes(s.do))assert.ok(people[s.who]);
    if(s.do==='talk')assert.ok(scenes[s.scene].who[0]==='mikon'||scenes[s.scene].place||s.scene==='make-room'||cast.some(c=>c.id===scenes[s.scene].who[0]),s.scene+' has nobody to talk to');
  }
  for(const t of [...Object.values(testimony),...pieces])assert.ok(scratch[t.draw],t.draw);
  for(const p of water)for(const b of p.beats)if(Array.isArray(b))assert.ok(people[b[0]],b[0]);
  for(const a of acts)assert.ok(evidence[a.n]?.known.length&&evidence[a.n].ours,'act '+a.n+' says what is known');
});

test('every answer leads to the end of every act',()=>{
  // One playthrough per option number, so that each answer is given once.
  for(const pick of [0,1,2]){
    const state=fresh(),q=new Quests(quests,state);q.begin();
    for(let n=0;state.done.length<quests.length;n++){
      assert.ok(n<200,'stuck at '+JSON.stringify(state.step));
      const a=q.active()[0],s=q.step(a);
      if(s.do==='talk'){
        const all=[...walks(scenes[s.scene],state.flags)],w=all.find(w=>w.picks.every(p=>p===pick))??all.at(-1);
        Object.assign(state.flags,w.flags);assert.ok(q.did('talk',s.scene));
      }else if(s.do==='choose')assert.ok(q.did('choose',s.key,s.options[pick%s.options.length].value));
      else if(['go','wait','stay'].includes(s.do))assert.ok(q.tick({x:s.at[0],z:s.at[1],hour:s.hour??12,dt:s.seconds??0}));
      else assert.ok(q.did(s.do,s.who??s.thing),a.id+'/'+s.id);
    }
    // The knucklebone stays with him only if there is a name on the stone.
    assert.deepEqual(state.items.sort(),state.flags.simias==='name'?['coins','knucklebone']:['coins']);
    assert.ok(['charge','all','silent'].includes(state.flags.said));
  }
});

test('the words keep to the house style',()=>{
  const words=o=>typeof o==='string'?[o]:Object.values(o).flatMap(words);
  const said=[...[...voices,...small].flatMap(v=>[...(v.lines??[]),v.say,v.after4,v.after5,v.note]),...words(side.work),...words(side.asides),...side.quests.flatMap(q=>[q.title,q.tale,...q.steps.flatMap(s=>[s.task,s.where,s.note,s.prompt])]),...Object.values({...scenes,...side.scenes}).flatMap(s=>[...walks(s)].flatMap(w=>w.said.flatMap(b=>[b.text,b.say]))),...Object.values(asides),...flutes,...hinges.map(h=>h.text),...Object.values(firing),...Object.values(doubts),...Object.values(testimony).map(t=>t.text),...water.flatMap(p=>p.beats.map(b=>Array.isArray(b)?b[1]:b.say)),
    ...quests.flatMap(q=>[q.title,q.tale,...q.steps.flatMap(s=>[s.task,s.where,s.says,s.meanwhile,s.jump?.card,s.leap?.card,s.note,s.prompt])]),...acts.flatMap(a=>a.open.flatMap(o=>o.text??o.count)),...pieces.flatMap(p=>[p.text,p.say]),...Object.values(evidence).flatMap(e=>[e.ours])].filter(Boolean);
  for(const t of said){assert.doesNotMatch(t,/[—–]|'|undefined/,t);assert.ok(t.length<=330,t.length+' letters: '+t)}
});

test('the side tasks hang together, wait to be asked, and never close an act',()=>{
  assert.deepEqual(faults(side.quests,side.scenes),[]);
  assert.equal(side.asks.length,side.quests.length);
  // side in the cast says which way the lens leans: anything but a number blinds it.
  for(const c of [...cast,...side.cast])assert.ok(c.side===undefined||Math.abs(c.side)===1,c.id);
  for(const [id,s] of Object.entries(side.scenes))for(const w of walks(s))for(const b of w.said)if(b.who)assert.ok(s.who.includes(b.who)&&(b.who==='lykos'||side.people[b.who]),id+' '+b.who);
  for(const a of side.asks){
    const q=side.quests.find(q=>q.id===a.side),ends=[...walks(side.scenes[a.scene])].map(w=>w.flags[a.flag]);
    assert.ok(ends.includes('no')&&ends.some(e=>e!=='no'),a.scene+' can be refused and accepted');
    assert.ok(q.steps.some(s=>s.work||s.do==='carry'),q.id+' has something for the hands');assert.ok(q.steps.at(-1).note);
    assert.ok(side.evidence[q.id].known.length&&side.evidence[q.id].ours);
  }
  for(const q of side.quests)for(const s of q.steps){assert.ok(s.at.every(Number.isFinite));if(s.do==='talk')assert.ok(side.cast.some(c=>c.id===side.scenes[s.scene].who[0]))}
  // With the main story: not begun by itself, played beside it, put down and taken up.
  const state=fresh(),e=new Quests([...quests,...side.quests],state);e.begin();
  assert.ok(!side.quests.some(q=>state.step[q.id]!==undefined));
  assert.ok(e.start('jar')&&!e.start('jar'));e.did('find','jar');assert.deepEqual(state.items.filter(i=>i==='hydria'),['hydria']);
  assert.ok(e.drop('jar'));assert.ok(!state.items.includes('hydria')&&state.step.jar===undefined);assert.ok(!e.drop('ashore'));
  for(const q of side.quests)for(const n of [0,1,2]){
    const st=fresh(),x=new Quests([...quests,...side.quests],st);x.start(q.id);let guard=0;
    while(!x.done(q.id)){assert.ok(guard++<30,q.id+' stuck');const s=x.step(q);
      if(s.do==='talk'){const all=[...walks(side.scenes[s.scene],st.flags)];Object.assign(st.flags,(all[n]??all[0]).flags);x.did('talk',s.scene)}
      else if(s.do==='go')x.tick({x:s.at[0],z:s.at[1],hour:12,led:()=>true});else assert.ok(x.did(s.do,s.thing),q.id+'/'+s.id)}
    assert.deepEqual(st.items,[]);assert.equal(quests.filter(m=>m.act&&st.done.includes(m.id)).length,0);
  }
});

test('a save comes back whole, and a broken one is no save',()=>{
  const box={};const store={getItem:k=>box[k]??null,setItem:(k,v)=>{box[k]=v}};
  const s=Object.assign(fresh(),{begun:true,act:2,acts:[1,2],step:{hinge:3},done:['ashore'],flags:{way:'foot'},items:['ring'],hour:9.5,at:{x:1,z:2,yaw:.5}});
  assert.ok(save(s,store));assert.deepEqual(load(store),s);
  for(const bad of ['','{','null','[]','{"v":99,"begun":true}','{"v":1,"done":"x","step":{"hinge":-4,"__proto__":1},"at":{"x":"a"},"hour":1e999}'])
    assert.doesNotThrow(()=>{box['athens.game.1']=bad;const t=load(store);assert.equal(t.at,null);assert.deepEqual(t.done,[]);assert.deepEqual(t.step,{})});
  assert.equal(load({getItem(){throw Error('private window')}}).begun,false);
  // A step that no longer exists becomes the last one that does.
  const old=clean({v:1,begun:true,step:{hinge:99,gone:1},done:['ashore','nothing'],tracked:'gone'}),q=new Quests(quests,old);
  assert.ok(q.step('hinge'));assert.deepEqual(old.done,['ashore']);
});

test('everybody stands on open, dry ground, and can be reached',async()=>{
  const {world}=await prepareWorld();
  const free=(x,z,r)=>{const y=heightAt(x,z);return y>.16&&!world.resolveCapsule(x,z,y,r,1.75,null).hitCount};
  const wrong=[];
  for(const c of [...cast,...side.cast])if(!free(...c.at,.2))wrong.push(c.id);
  // Somewhere within talking distance the player can stand too.
  const {benches,...plain}=spots,flat=Object.entries({...plain,...side.spots,bench4:benches.tholos.lykos}).flatMap(([id,p])=>Array.isArray(p[0])?p.map((q,i)=>[id+i,q]):[[id,p]]);
  for(const [id,[x,z]] of flat){
    let ok=false;for(let i=0;i<24&&!ok;i++){const a=i*2.39996,r=.6+1.8*(i/24);ok=free(x+Math.cos(a)*r,z+Math.sin(a)*r,.35)}
    if(!ok)wrong.push(id+' cannot be reached');
  }
  // Where a card sets him down there is room, and a way on to what he is to do.
  const {Wayfinder}=await import('../src/ui/wayfinder.js'),way=new Wayfinder({ground:heightAt,blocked:(x,z,y)=>y<.12||world.resolveCapsule(x,z,y,.5,1.75,null).hitCount>0});
  const run=g=>{let r;do r=g.next();while(!r.done);return r.value};
  for(const q of quests)for(const s of q.steps)for(const j of [s.jump,s.leap].filter(Boolean)){
    assert.ok(free(j.to[0],j.to[1],.4),q.id+' '+s.id+' sets him down in something');
    if(s.jump)assert.ok(run(way.search(j.to,s.at))?.reached,q.id+' '+s.id+' leads nowhere');
  }
  for(const a of acts)assert.ok(free(a.start?.[0]??0,a.start?.[1]??0,.4)||a.n===1,'act '+a.n);
  // From every act's first place there is a way to its first errand.
  for(const [n,to] of [[4,spots.home],[5,spots.wayIn]]){const a=acts.find(a=>a.n===n);assert.ok(run(way.search(a.start,to))?.reached,'act '+n)}
  assert.deepEqual(wrong,[]);
});

test('a man who is followed is seen before he goes, and waits to be found',async()=>{
  const {Trailing}=await import('../src/game/story-trail.js');
  const step=quests.find(q=>q.id==='black').steps[1],at={x:step.at[0],z:step.at[1]},me={x:at.x-6,z:at.z},walked=[];
  const w={worldPos:me,yaw:0},cast={has:()=>true,head:()=>at,look(){},clip(){},people:new Map(),walk:(id,p)=>walked.push(p)};
  const story={cast,holds:new Set(),xp:{walker:w,modal:false},quests:{step:()=>step,did(){}},aside(){},t:0};
  const t=new Trailing(story,step);for(let i=0;i<60;i++)t.update(1/30);
  assert.equal(walked.length,0);
  const want=Math.atan2(me.x-at.x,me.z-at.z);assert.ok(Math.abs(Math.atan2(Math.sin(w.yaw-want),Math.cos(w.yaw-want)))<.1,'the camera has turned to him');
  for(let i=0;i<30;i++)t.update(1/30);assert.equal(walked.length,1);
  // Whoever looks elsewhere is left alone.
  const v={...w,yaw:0},s2={...story,xp:{walker:v,modal:false}},t2=new Trailing(s2,step);t2.update(1/30);v.yaw+=.2;const y=v.yaw;for(let i=0;i<20;i++)t2.update(1/30);assert.equal(v.yaw,y);
});

test('on the hill the presidents sit on their benches, and all but one get up',async()=>{
  const {Assembly}=await import('../src/game/story-assembly.js');
  const people=new Map(),cast={people,extras:[],has:id=>people.has(id),remove:id=>people.delete(id),place:(id,o)=>people.set(id,{...people.get(id),...o}),clip:(id,c)=>{people.get(id).clip=c},walk(){},look(){},
    ground:heightAt,folk:null,life:{}};
  const a=new Assembly({cast,xp:{audio:null}});a.set=true;a._own();a.men=[];a.plan=[];
  const sits=()=>['president-1','president-2','president-3','sokrates'].filter(id=>people.get(id).clip==='sit');
  assert.equal(sits().length,4);a.stage('still');assert.equal(sits().length,4);
  a.stage('yield');a.stage('still');for(let i=0;i<5;i++)a.update(.1);
  assert.deepEqual(sits(),['sokrates']);a.end();
});

test('whatever he says on the hill, the charge is said',()=>{
  let n=0;
  for(const w of walks(scenes.speech)){
    n++;const said=w.said.filter(b=>b.kind==='line').map(b=>b.text);
    assert.equal(said.filter(t=>t.startsWith('Men were drowning beside me')).length,1);
    assert.equal(w.flags.said,said.length>2?'all':'charge');
  }
  assert.ok(n>200);
});

test('the street speaks when somebody is there to say it, and not twice in an hour',()=>{
  assert.equal(voices.length,24);assert.equal(new Set([...voices,...small].map(v=>v.id)).size,voices.length+small.length);
  for(const v of voices){assert.ok(v.note.split(/\s+/).length<=12,v.id+': '+v.note);assert.ok(v.lines.length>1&&v.hours&&v.r>0);if(v.fact)assert.ok(['known','likely','debated'].includes(v.fact[0])&&v.fact[2])}
  const body=(sex,x,z,age='adult')=>({x,z,look:{sex,age}});
  for(const v of voices){
    const [x,z]=v.at,people=[body(v.sex,x+2,z,v.age)],q={x,z,hour:v.hours[0]+.5,now:0,heard:new Map(),people,list:[v]};
    assert.equal(choose(q)?.v,v);assert.equal(choose({...q,people:[]}),null);assert.equal(choose({...q,people:[body(v.sex,x+2,z,'child')]}),null);
    assert.equal(choose({...q,x:x+v.r+1}),null);assert.equal(choose({...q,hour:v.hours[0]-.5}),null);
    assert.equal(choose({...q,now:HOUR-1,heard:new Map([[v.id,0]])}),null);assert.ok(choose({...q,now:HOUR,heard:new Map([[v.id,0]])}));
  }
  // An hour beside the cobbler's door: one line, and silence during a talk.
  const node=()=>({classList:{add(){},remove(){},toggle(){}},replaceChildren(...c){this.said=c}});globalThis.document={createElement:node};
  let t=0,act=0;const seen=[],el=node(),v=voices.find(v=>v.id==='cobbler'),s=new Street({el,now:()=>t,seen:()=>seen,act:()=>act,keep:(v,t,late)=>seen.push('voice:'+v.id,...(late?['late:'+v.id]:[]))});
  const at={x:v.at[0],z:v.at[1],hour:10,people:[body('men',v.at[0]+2,v.at[1])]},run=(sec,quiet)=>{let n=0;for(const end=t+sec;t<end;t+=.25)if(s.notice({...at,quiet})?.v===v)n++;return n};
  assert.equal(run(1200,true),0);assert.equal(run(3000,false),1);act=5;t=9000;assert.equal(run(30,false),1);assert.ok(el.said.at(-1).includes('stayed sitting'));
  delete globalThis.document;
});

test('only a step that leads an animal waits for the animal',()=>{
  const at=[5,5],make=lead=>{const q=new Quests([{id:'a',act:1,steps:[{id:'x',do:'go',at,r:3,...(lead&&{lead})},{id:'y',do:'go',at:[90,90],r:1}]}],fresh());q.begin();return q};
  const here={x:5,z:5,hour:9,dt:0};
  assert.ok(make().tick({...here,led:()=>false}));
  assert.ok(!make('horse').tick({...here,led:()=>false}));assert.ok(make('horse').tick({...here,led:()=>true}));
});
