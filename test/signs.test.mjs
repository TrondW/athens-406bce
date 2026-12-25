// What he has to do now is on the map, and whoever he has to talk to is the living person: over every
// step of every story, side request, house step and debt (src/game/story-marks.js), and the sign over
// a head (src/ui/signs.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {holds} from '../src/game/quests.js';
import {first,matters,own,follow,sought,beside} from '../src/game/story-marks.js';
import {distance,fit,lay} from '../src/ui/errand-map.js';
import {shows,crowded,FAR} from '../src/ui/signs.js';
import {defaults,cleanSettings} from '../src/ui/settings.js';
import {lifeHost} from './support/life-host.mjs';
import {plugins} from '../src/life/plugins.js';
import {at,steps,ways,scenes,roster,byId,P,forty} from './support/story-at.mjs';


test('every step of every story has its mark on the map, the first thing on it, with a name and words',t=>{
  const bad=[];let n=0;
  for(const {q,i,s,id} of steps())for(const f of ways(s.only)){
    const G=at(q,i,f),list=matters(G),m=list[0];n++;
    if(!m?.now||m.quest!==q.id||!m.at?.every(Number.isFinite)){bad.push(id+' is not on the map');continue}
    if(!m.name||!m.line&&!m.title||/undefined|null|NaN/.test(m.name+m.line+distance(m,{x:0,z:0}))||m.called==='them')bad.push(id+' says '+m.name+' / '+m.line+' / '+distance(m,{x:0,z:0}));
    // A mark that points at the ground of the step lies on it; only somebody who has walked on leads away from it.
    if(s.at&&!m.area&&!m.who&&s.do!=='choose'&&Math.hypot(m.at[0]-s.at[0],m.at[1]-s.at[1])>.1)bad.push(id+' lies somewhere else');
    if(s.do==='choose'&&!m.who&&!s.options.some(o=>o.at[0]===m.at[0]&&o.at[1]===m.at[1]))bad.push(id+' points between two places');
    if(list.filter(m=>m.now).length!==1)bad.push(id+' has two first things');
  }
  t.diagnostic(n+' steps');assert.deepEqual(bad,[]);
});
test('whoever he has to talk to is the living person, wherever he has walked',t=>{
  const bad=[];let n=0;
  for(const {q,i,s,id} of steps()){
    const sc=scenes[s.scene];if(!(s.do==='talk'&&!sc.place&&sc.who.some(n=>n!=='lykos')||['trail','catch'].includes(s.do)||beside[id]))continue;
    const who=s.do==='talk'?sc.who.filter(n=>n!=='lykos'):[s.who??beside[id]],mine=roster.filter(c=>who.includes(c.id)&&(c.with?.[0]===q.id||c.task===q.id)&&c.only).flatMap(c=>ways(c.only));let found=0;
    if(sc?.who[0]==='lykos')continue;
    for(const a of ways(s.only))for(const b of [{},...mine]){
      if(!holds({...b,...a},s.only))continue;const G=at(q,i,{...b,...a}),m=first(G);if(!m.who)continue;found++;
      const h=G.body.get(m.who);if(!who.includes(m.who)||!h)bad.push(id+' marks '+m.who);
      else if(!m.area&&Math.hypot(m.at[0]-h[0],m.at[1]-h[1])>.01)bad.push(id+' marks the spot and not '+m.who);
      // He walks on, and the mark with him.
      h[0]+=7;follow(G,m);if(!m.area&&Math.abs(m.at[0]-h[0])>.01)bad.push(id+' does not follow '+m.who);
    }
    if(!found)bad.push(id+' has nobody');else n++;
  }
  t.diagnostic(n+' steps with a person');assert.deepEqual(bad,[]);
});
test('a step without a person has something to put his hand to, a place to go to, or ground to look over',()=>{
  const bad=[];
  for(const {q,i,s,id} of steps()){const mine=roster.filter(c=>(c.with?.[0]===q.id||c.task===q.id)&&c.only).flatMap(c=>ways(c.only)),m=first(at(q,i,ways(s.only)[0])),who=m.who??mine.map(b=>first(at(q,i,{...b,...ways(s.only)[0]})).who).find(Boolean);if(!(who||m.things?.length||m.go||m.area||m.own||['stay','wait','ride'].includes(s.do)||scenes[s.scene]?.place||scenes[s.scene]?.who[0]==='lykos'))bad.push(id+' '+s.do)}
  assert.deepEqual(bad,[]);
});
test('what has to be found is shaded and not pointed at',()=>{
  for(const id of Object.keys(sought)){
    const [a,b]=id.split('/'),q=byId.get(a),i=q?.steps.findIndex(s=>s.id===b);assert(i>=0,id+' is no step');const m=first(at(q,i)),s=q.steps[i],d=Math.hypot(m.at[0]-s.at[0],m.at[1]-s.at[1]);
    assert(m.area>=12&&d<m.area*.95&&d>m.area*.1,id+' '+d);assert.match(distance(m,{x:0,z:0}),/^Somewhere here/);assert(!distance(m,{x:0,z:0}).includes('undefined'));
  }
  for(const id of Object.keys(beside)){const [a,b]=id.split('/');assert(byId.get(a)?.steps.some(s=>s.id===b),id+' is no step')}
});
test('where a scene has its own ground, the boy at his heels is not the mark',()=>{
  const q=byId.get('sherds'),G=at(q,0,{},{me:[-300,-400]}),m=first(G);assert.equal(m.who,null);assert.deepEqual(m.at,q.steps[0].near);
  assert.equal(first(at(q,0)).who,'mikon');
});
test('somebody who only comes later is a place until he is there',()=>{
  const q=byId.get('flute'),G=at(q,0,{},{gone:['simias']});G.xp.getHour=()=>9;const m=first(G);assert.equal(m.who,null);assert(m.at&&m.area);
});
test('outside the stories: a day that is due, a promise, a debt, his work and his house',()=>{
  const r=lifeHost({plugins}),{life,host}=r;life.begin();life.s.slot=30;host.setHour(10);life.purse.earn(50,'x');
  const G=Object.assign(Object.create(P),{on:true,state:r.state,quests:r.quests,moving:[],xp:{getHour:()=>10,walker:{worldPos:{x:0,z:0}}},life,cast:{has:()=>false}});
  assert.equal(first(G),null,'nothing is asked, nothing is marked');
  life.s.job='wheel';let l=matters(G);assert.equal(l.length,1);assert.equal(l[0].own,'work-wheel');assert(!l[0].now);assert.match(l[0].name,/Menon/);
  life.flags['home:deed']='parts';l=matters(G);assert.equal(l.at(-1).kind,'home');
  life.owe({id:'plot',to:'Nikostratos',obols:18,due:31});l=matters(G);assert.match(l[0].name,/to Nikostratos/);assert(l[0].now);assert.match(l[0].line,/tomorrow/);
  life.mine('dues').now={id:'wood',due:31,n:36,said:30,delay:false,worked:-1,missed:false};l=matters(G);assert.match(l[0].name,/^Myrto is waiting/);assert(l[0].now&&!l[1].now);
  const nb=life.mine('people').nb,n=[...forty.values()].find(n=>n.matter&&!n.matter.to).id;nb[n]={met:3,n:1,m:'yes',at:3,self:0,news:9};
  assert(own(G).some(m=>m.own==='nb-'+n),'a promise to a neighbour');
  for(const m of l)assert(m.at.every(Number.isFinite)&&m.name&&!/undefined|NaN/.test(m.name+m.line+m.title));
});
test('the sign: clear at sixty metres, small and faint near by, and never larger than a coin on the table',()=>{
  const high=405/Math.tan(28*Math.PI/180);
  assert.equal(shows(FAR+.1,high,true).seen,0);assert(shows(52,high,true).seen>.95&&shows(52,high,true).px>=30);
  const near=shows(1.7,high,true),far=shows(20,high,true);assert(near.px<far.px*1.05&&near.seen<.5,'beside him it draws back');
  for(let d=1;d<60;d+=.5){const k=shows(d,high,true);assert(k.px<=50&&k.px>=18&&k.seen>=0&&k.seen<=1);assert(shows(d,high,false).px<k.px)}
});
test('people who stand before the sign hide it, people beside it do not',()=>{
  const a={x:0,y:1.8,z:0},b={x:0,y:2,z:-20},p=(x,z,y=0)=>({x,y,z,shown:true});
  assert(!crowded([],null,a,b));assert(!crowded([p(1,-5),p(-.6,-10),p(0,4),p(0,-24)],null,a,b));
  // The line of the eye goes over the heads near him; a man on a step stands in it.
  assert(!crowded([p(0,-10)],null,a,b));assert(crowded([p(.1,-10,.3)],null,a,b));assert(crowded([p(0,-3)],null,{...a,y:1.5},b));
  const q=p(0,-10,.3);assert(!crowded([q],q,a,b),'he himself does not hide his own sign');
  // Looked at over somebody by the fire: standing he is in the way, crouching he is not.
  const low={x:0,y:1.7,z:0},far={x:0,y:1.7,z:-20};for(const act of ['squat','sit','ground','lie'])assert(!crowded([{...p(0,-9),act}],null,low,far),act);
  assert(crowded([{...p(0,-9),act:'talk'}],null,low,far));
  // Past a head there is more room than past a pair of shoulders.
  assert(!crowded([p(.2,-9)],null,{...low,y:1.55},{...far,y:1.55}));assert(crowded([p(.2,-9)],null,{...low,y:1.2},{...far,y:1.2}));
});
test('the map opens wide enough for him and for the goal, and no wider',()=>{
  const me={x:0,z:0,span:1500},w=1050,h=810,see=(at,area=0)=>{const v=fit(me,{at,area},w,h),s=w/v.span;return {v,u:(at[0]-v.x)*s,t:(at[1]-v.z)*s,u0:-v.x*s,t0:-v.z*s}};
  assert.deepEqual(see([300,200]).v,me);assert.deepEqual(fit(me,null,w,h),me);
  for(const at of [[2000,0],[-900,1500],[0,-4000],[-7000,4500]]){const o=see(at);for(const [u,t] of [[o.u,o.t],[o.u0,o.t0]])assert(Math.abs(u)<w*.46&&Math.abs(t)<h*.46,at+' lies at '+[u,t].map(Math.round))}
});
test('where there are two ways to do it, the name of the one does not lie over the other',()=>{
  const g={measureText:t=>({width:t.length*10})};
  for(const more of [[60,20],[60,0],[-80,5],[30,-60],[10,40]]){
    const p={name:'Fetch hands before it',at:[500,400],area:0,things:[[500,400],[500+more[0],400+more[1]]]},o=lay(p,{g,X:x=>x,Y:z=>z,s:1,W:1400,H:800,side:0,words:1,pos:{x:400,z:400},boxes:[]});
    assert.equal(o.more.length,1);const [a,c]=o.more[0],m={a:a-13,b:a+13,c:c-28,d:c+4},k=o.box;assert(!(m.a<k.b&&m.b>k.a&&m.c<k.d&&m.d>k.c),more+' lies under the name');
  }
});
test('the sign is on unless he turns it off, and its setting is kept',()=>{
  assert.equal(defaults.signs,true);assert.equal(cleanSettings({signs:false}).signs,false);assert.equal(cleanSettings({signs:'x'}).signs,true);
});
