// The people of the city: what they say, who they are, what they remember and
// what they pass on. Without the city; see people-city.test.mjs for the ground.
import test from 'node:test';
import assert from 'node:assert/strict';
import {lines,parse,choose,hear,prune,hash,REST,of,fits,voices,speakers} from '../src/life/people/rules.js';
import {identity,kindOf,keyOf,plate,calls} from '../src/life/people/who.js';
import {neighbours,byId,body,anchorAt,quarters} from '../src/life/people/neighbours.js';
import {deeds,deedOf,telling,slots,plainly} from '../src/life/people/deeds.js';
import {night,witness,trace,twist,dice,learn,KEEP} from '../src/life/people/gossip.js';
import {standing,markup,doors,atDoor,room,cross,knows} from '../src/life/people/standing.js';
import {timeOf,fest,warNews} from '../src/life/people/when.js';
import {meeting} from '../src/life/people/meeting.js';
import {people} from '../src/life/people/index.js';
import * as pack from '../src/game/pack-people.js';
import {all,clashes} from '../src/game/packs.js';
import {faults} from '../src/game/quests.js';
import {Script,walks} from '../src/game/talk-script.js';
import {placeById,places} from '../src/data/places.js';
import {goods} from '../src/life/goods.js';
import {circles,skills} from '../src/life/name.js';
import {slot,START} from '../src/life/calendar.js';
import {emit} from '../src/game/bus.js';
import {clean} from '../src/life/state.js';
import {lifeHost} from './support/life-host.mjs';

const bad=/[—–]|'|undefined|\[object|Friday|Monday|o’clock|\d\d:\d\d/,ok=(t,why)=>{assert.ok(typeof t==='string'&&t.trim(),why+': empty');assert.ok(!bad.test(t),why+': '+t);assert.ok(t.length<=330,why+' is too long: '+t)};
const words=(beats,out=[])=>{for(const b of beats??[]){if(Array.isArray(b))out.push(b[1]);else{if(b.say)out.push(b.say);for(const o of b.options??[]){out.push(o.say);if(Array.isArray(o.then))words(o.then,out)}words(b.then instanceof Array?b.then:[],out);words(b.else,out)}}return out};
const ties=Object.fromEntries(neighbours.map(n=>[n.id,n.ties]));

test('nine hundred lines and more, each of them once, in the words of the game',()=>{
  assert.ok(lines.length>=900,lines.length+' lines');assert.equal(new Set(lines.map(l=>l.id)).size,lines.length,'two lines are the same');
  for(const l of lines){ok(l.text,l.topic);assert.ok(l.text.split(/\s+/).length<=48,'a lecture: '+l.text);
    for(const id of l.when.at??[])assert.ok(places.some(p=>p.id===id),'no such place: '+id);for(const g of l.when.has??[])assert.ok(goods[g],'no such thing: '+g);for(const k of l.who??[])assert.ok(calls[k],'nobody is a '+k);for(const d of l.when.did??[])assert.ok(deedOf.has(d))}
  for(const k in calls)for(const t of ['greet','self','work'])assert.ok(lines.filter(l=>l.topic===t&&l.who?.includes(k)).length>=2,k+' has nothing for '+t);
});
test('the most specific line wins, and a subject that was just used rests',()=>{
  const base={kind:'potter',war:['generals'],at:['agora'],q:'ago',stand:'new'},o=()=>({heard:{},slot:12,roll:()=>.3,tired:[]});
  assert.equal(choose('greet',{...base,did:['goat'],has:['fish'],sky:'rain'},o()).sort,'did');
  assert.equal(choose('greet',{...base,has:['fish'],sky:'rain',with:['mikon']},o()).sort,'has');
  assert.equal(choose('greet',{...base,sky:'rain'},o()).sort,'sky');
  const tired=[],sorts=[];for(let i=0;i<8;i++)sorts.push(choose('greet',{...base,has:['fish'],sky:'rain'},{heard:{},slot:12,roll:()=>.3,tired}).sort);
  assert.ok(new Set(sorts).size>=3,'everybody talks about the same thing: '+sorts);
  assert.equal(parse('# greet *\nGood day.')[0].id,hash('Good day.'));assert.throws(()=>parse('Good day.'));
});
test('nobody hears the same line twice within three lived days',()=>{
  const heard={},roll=dice(5),kinds=Object.keys(calls),when=new Map();let said=0,none=0;
  for(let s=START;s<START+40;s++){prune(heard,s);for(let i=0;i<45;i++){
    const l=choose(i%4===3?'news':'greet',{...timeOf(s,8+i%10),kind:kinds[Math.floor(roll()*kinds.length)],at:['agora'],q:'ago',stand:'known',him:roll()<.3},{heard,slot:s,roll});
    if(!l){none++;continue}assert.ok(!when.has(l.id)||s-when.get(l.id)>=REST,l.text);when.set(l.id,s);hear(heard,l,s);said++}}
  assert.ok(said>1500&&none<said*.12,said+' said, '+none+' times nothing');assert.ok(Object.keys(heard).length<800);
});
test('news keeps to its time, and feasts to their days',()=>{
  assert.deepEqual(warNews(slot('Pyanopsion',24)),['trial']);assert.ok(warNews(START).includes('won'));assert.ok(!warNews(START).includes('trial'));
  assert.equal(fest(slot('Pyanopsion',24)),'apatouria');assert.equal(fest(slot('Gamelion',12)),'lenaia');for(let s=START;s<slot('Mounichion',30,1);s++)assert.ok(warNews(s).length,'no news in slot '+s);
});
test('somebody is the same person tomorrow',()=>{
  const p={id:77,post:{i:412,when:'work'},member:1,look:{sex:'men',age:'adult',dress:'tunic'},base:'wheel'};
  assert.deepEqual(identity(p),identity({...p,id:900}));assert.equal(identity(p).kind,'potter');assert.equal(identity(p).facts.length,3);
  assert.equal(keyOf({id:3,n:22.39}),keyOf({id:8,n:22.39}));
  const names=new Set(),kinds=new Set();for(let i=0;i<400;i++){const w=identity({id:i,look:{sex:i%3?'men':'women',age:i%7?i%5?'adult':'elder':'youth',dress:i%2?'tunic':'himation'},walker:true},{port:i%4===0,agora:i%4===1});names.add(w.name+w.from);kinds.add(w.kind);ok(plate(w,true),'name');ok(plate(w,false),'call')}
  assert.ok(names.size>250&&kinds.size>=9,names.size+' names, '+[...kinds]);
  assert.equal(kindOf({look:{sex:'women',age:'child'}}),'child');assert.equal(kindOf({look:{sex:'men',age:'adult'},kind:'archer'}),'archer');
  // The drawn things have keys, not names, and the same movement kneads dough, clay and washing.
  const holds=(sex,act,...n)=>kindOf({id:9,look:{sex,age:'adult',dress:'tunic'},act,base:act,things:n.map(k=>({key:`prop:${k}|${sex}`}))});
  assert.equal(holds('women','knead','trough','dough'),'baker');assert.equal(holds('women','knead'),'maid');assert.equal(holds('men','knead'),'potter');assert.equal(holds('men','knead','dough'),'metic');assert.equal(holds('women','walk','head-hydria'),'water');
  for(const [k,call] of Object.entries(calls))for(let id=0;id<40;id++)if(/woman|maid/.test(call))assert.notEqual(kindOf({id,look:{sex:'men',age:'elder',dress:'tunic'},act:'knead',base:'knead',things:[]}),k);
  assert.match(plate(identity({id:5,look:{sex:'women',age:'adult',dress:'peplos'}},{}),false),/^an? /);
});
test('forty neighbours: a place for every hour, two ties, one matter each',()=>{
  assert.equal(neighbours.length,40);assert.equal(byId.size,40);for(const q in quarters)assert.ok(neighbours.filter(n=>n.q===q).length>=8,q);
  for(const n of neighbours){
    assert.equal(n.at.length,3,n.id);for(const h of [8,13,18])assert.ok(anchorAt(n,h),n.id+' is nowhere at '+h);assert.equal(anchorAt(n,2),null);
    assert.equal(new Set(n.ties).size,2);for(const t of n.ties)assert.ok(byId.has(t)&&t!==n.id);assert.ok(circles[n.circle]);assert.ok(!!n.quest!==!!n.matter,n.id);if(n.quest)assert.ok(pack.quests.some(q=>q.id===n.quest));
    for(const t of [...words(n.first),...n.again,...n.self,...n.news,...n.work,n.hail,n.from,n.called,n.trade,...n.at.map(a=>a[7])])ok(t,n.id);
    const m=n.matter;if(m){for(const t of [m.title,m.note,m.yes,m.no??'x',m.got,...words(m.ask),...words(m.done),...words(m.say),...words(m.pick?.flatMap(p=>p.then))])ok(t,n.id+' matter');assert.ok(m.bring||m.lend||m.to||m.pick);for(const g in {...m.bring,...m.gives?.goods,...m.price})assert.ok(goods[g],g);for(const c in m.gives?.name)assert.ok(circles[c]);for(const k in m.gives?.skill)assert.ok(skills[k],n.id+' '+k);if(m.to)assert.ok(byId.has(m.to))}
  }
});
test('every matter can be settled in three meetings, and the neighbour remembers it',()=>{
  for(const n of neighbours.filter(n=>n.matter)){
    const {life}=lifeHost({plugins:[people]});life.begin();life.give({obols:40,name:{potters:1}});const own=life.mine('people');for(const g in n.matter.bring??{})life.satchel.add(g,n.matter.bring[g],{force:true});let meets=0;
    const go=(id,wish)=>{const sc=meeting(id,life,own),s=new Script(sc,life.flags);let b=s.next(),i=0,k=0;for(;b&&k++<60;){if(b.kind==='choice'){const w=wish(b.options);b=s.choose(w<0?b.options.length-1:w)}else{ok(b.text??b.say??'x',id);b=s.next()}}sc.seen();meets++;assert.ok(k<60)};
    const want=keys=>o=>{for(const k of keys){const i=o.findIndex(x=>x.value===k||k==='pick'&&x.value!=='end'&&!['ask','news','self','work','bring'].includes(x.value));if(i>=0)return i}return -1};
    go(n.id,want(['ask','yes',...(n.matter.pick?['pick']:[])]));
    if(n.matter.bring)go(n.id,want(['bring']));if(n.matter.to){go(n.matter.to,want(['for:'+n.id]));go(n.id,want([]))}
    if(n.matter.lend){assert.equal(own.nb[n.id].m,'lent');for(let i=0;i<n.matter.lend.days;i++)life.dawn();go(n.id,want([]))}
    assert.equal(own.nb[n.id].m,'done',n.id);assert.ok(meets<=3,n.id+' took '+meets);assert.ok(own.know[n.id].some(f=>f.d==='nb:'+n.id));assert.ok(Object.values(own.know).every(l=>l.length<=KEEP));
    const kept=clean(JSON.parse(JSON.stringify(life.s))).plug.people;assert.deepEqual(kept.know,own.know,'the save loses what they know');
  }
});
test('gossip: a night of it is cheap, one in five changes a word, and a rumour can be traced back',()=>{
  const know={},d=deedOf.get('gutter');witness(know,d,10);let said=[],ops=0;
  for(let s=10;s<16;s++){const out=night(know,{slot:s,ties});ops=Math.max(ops,out.length);said.push(...out)}
  const who=Object.keys(know).filter(id=>know[id].some(f=>f.d==='gutter'));assert.ok(who.length>=8&&who.length<=40,who.length+' know');assert.ok(ops<=100);
  for(const id of who){const w=trace(know,id,'gutter');assert.ok(know[w.at(-1)].find(f=>f.d==='gutter').how==='saw',id+' leads nowhere: '+w)}
  let turned=0,all=0;for(let k=0;k<400;k++){const kn={};witness(kn,d,k);for(const x of night(kn,{slot:k,ties,seed:k*7})){all++;turned+=x.twisted}}
  assert.ok(turned/all>.12&&turned/all<.28,'changed: '+(turned/all).toFixed(2));
  assert.deepEqual(night({krates:[{d:'gutter',how:'saw',from:'',at:3,w:6,v:'00'}]},{slot:3,ties}),night({krates:[{d:'gutter',how:'saw',from:'',at:3,w:6,v:'00'}]},{slot:3,ties}),'the same night twice');
  const k={};for(let i=0;i<9;i++)learn(k,'x',{d:'d'+i,how:'heard',from:'',at:i,w:i%4+1,v:''});assert.equal(k.x.length,KEEP);assert.equal(learn({x:[{d:'a',how:'saw',w:1}]},'x',{d:'a',how:'heard',w:9}),false);
});
test('every telling is a sentence, whichever words have changed',()=>{
  for(const d of deeds){const s=slots(d.tell);assert.ok(s.length>=1&&s.some(x=>x.length>1),d.id);assert.equal(plainly('0'.repeat(s.length)),true);
    for(let i=0;i<s.length;i++)for(let j=0;j<s[i].length;j++){const v=[...'0'.repeat(s.length)];v[i]=j;ok('Lykos '+telling(d,v.join(''))+'.',d.id)}
    if(s.some(x=>x.length>1))assert.notEqual(twist(d.tell,'0'.repeat(s.length),(()=>{let n=0;const i=s.findIndex(x=>x.length>1);return()=>n++?0:(i+.5)/s.length})()),'0'.repeat(s.length));for(const id of d.by)assert.ok(byId.has(id),id)}
});
test('how he stands: the last public deed for a day, then his name',()=>{
  assert.equal(standing({}),'new');assert.equal(standing({of:30}),'liked');assert.equal(standing({of:80,rank:5,deed:{good:-1,ago:0}}),'cold');assert.equal(standing({of:80,rank:5,deed:{good:-1,ago:2}}),'great');assert.equal(standing({deed:{good:1,ago:1}}),'new','one good deed makes no friends');assert.equal(standing({of:10,deed:{good:1,ago:0}}),'known');assert.equal(standing({of:30,late:2}),'cold');
  assert.ok(markup('cold')>markup('new')&&markup('liked')<markup('known'));assert.ok(room('liked')&&!room('new')&&cross('cold'));
  for(const d of doors){ok(d.text,d.id);ok(d.say,d.id);assert.ok(byId.has(d.who));assert.ok(!/\d/.test(d.text))}
  assert.equal(atDoor({slot:20,rank:0,of:()=>90,roll:.5}),null);const had={};let n=0;for(let s=0;s<72;s++){const d=atDoor({slot:s,rank:5,of:()=>90,had,roll:(s*.37)%1});if(d){had[d.id]=s;n++}}assert.ok(n>=9&&n<=24,n+' visits a year');
});

const crowd=(o={})=>({id:o.id??1,n:50,x:1,z:1,y:0,yaw:0,shown:true,walker:true,look:{sex:'men',age:'adult',dress:'tunic',things:[]},things:[],base:'idle',act:'idle',...o});
test('E greets, a second E asks, and whoever is asked goes on with what he was doing',()=>{
  const {life,host,offers,go}=lifeHost({plugins:[people]}),p=crowd({z:-1});life.begin();host.folk.push(p);
  for(let i=0;i<4;i++){life.update(.25);go(0,0)}
  let [o]=offers();assert.equal(o.text,'Say good day');o.act();const st=people.street;assert.ok(p.heed>0&&st.said.line);ok(st.said.line,'greeting');const greeted=st.said.line;
  life.update(.25);go(0,0);[o]=offers();assert.equal(o.text,'Ask');o.act();assert.ok(life.busy&&host.held.has('life'));
  const page=life.screen,seen=new Set([greeted]);assert.equal(page.now.kind,'choice');assert.equal(page.now.options.length,5);
  for(let k=0;k<4;k++){page.pick(0);life.update(.1);assert.ok(p.heed>0);const l=page.el.find(e=>e.tag==='p').textContent;ok(l,'answer');assert.ok(!seen.has(l),l);seen.add(l)}
  assert.equal(page.now.options.at(-1).value,'end');page.pick(page.now.options.length-1);assert.ok(!life.busy&&!host.held.size,'the city is let go');assert.ok(p.heed<=.5);assert.ok(!Object.keys(life.flags).some(k=>k.startsWith('people:')));
  const own=life.mine('people');assert.equal(Object.keys(own.met).length,1);assert.equal(own.met.w5000.kn,1);
});
test('no two lines at once: whoever speaks by himself waits for the last one',()=>{
  const {life,host,go}=lifeHost({plugins:[people]});life.begin();for(let i=0;i<9;i++)host.folk.push(crowd({id:i,n:i*7.13+1,x:3+i*.4,z:2}));
  let last=null,at=[],t=0;for(let i=0;i<4*60*20;i++){life.update(.25);t+=.25;go(0,0);const s=people.street.said;if(s&&s!==last){last=s;at.push(t)}}
  assert.ok(at.length>=5&&at.length<=24,at.length+' in twenty minutes');for(let i=1;i<at.length;i++)assert.ok(at[i]-at[i-1]>=25,'only '+(at[i]-at[i-1])+' s apart');
});
test('over a wall: they object, they tell others, and they forgive whoever comes and says so',()=>{
  const {life,host,offers,go}=lifeHost({plugins:[people]});life.begin();go(-616,-784);const own=life.mine('people');
  emit('trespass',{x:-616,z:-784,house:'h1'});assert.ok(people.street.said.line);assert.equal(people.standing('potters',life),'cold');assert.equal(own.yards.h1.ok,0);assert.ok(Object.values(own.know).some(l=>l.some(f=>f.d==='yard')));
  assert.equal(people.fair('bread',life),1.2);const o=offers().find(o=>o.id==='yard');o.act();life.screen.pick(0);life.close();
  assert.equal(own.yards.h1.ok,1);assert.notEqual(people.standing('potters',life),'cold');assert.ok(!Object.values(own.know).some(l=>l.some(f=>f.d==='yard')));
  life.stop();const n=own.yards.h1.n;emit('trespass',{x:-616,z:-784,house:'h1'});assert.equal(own.yards.h1.n,n,'nobody listens after the end');
});
test('what he did comes back in other mouths a day or two later, three times at most',()=>{
  const {life,host,state,go}=lifeHost({plugins:[people]});life.begin();state.done.push('goat');for(let i=0;i<14;i++){life.update(.25);go(0,0)}
  const own=life.mine('people');assert.ok(own.deeds.goat);const st=people.street,says=()=>{let n=0;for(let i=0;i<12;i++){const p=crowd({id:i,n:900+i*13});if(deedOf.get('goat').say.includes(st.line('greet',p,st.who(p))))n++}return n};
  assert.equal(says(),0,'nobody knows yet');life.dawn();const n=says();assert.ok(n>=1&&n<=3,n+' times');life.dawn();says();life.dawn();says();assert.ok(own.deeds.goat.n<=3);
});
test('a day later one can hear it, ask who told it, and set it right',()=>{
  const {life}=lifeHost({plugins:[people]});life.begin();const own=life.mine('people');own.nb.krates={met:3,n:1,m:'',at:-1,self:0,news:0};own.know.krates=[{d:'goat',how:'heard',from:'hagne',at:8,w:4,v:'100'}];
  const s=new Script(meeting('krates',life,own),{});s.next();const b=s.next();assert.match(b.text,/^It’s going round: Lykos got eleven goats/);s.next();s.choose(0);assert.match(s.now.text,/^Hagne, dyer/);assert.equal(own.know.krates[0].asked,1);
  own.know.krates[0].said=undefined;const r=new Script(meeting('krates',life,own),{});r.next();r.next();r.next();r.choose(1);assert.equal(own.know.krates[0].v,'000');
});

test('nine matters of the street hold together',()=>{
  assert.ok(pack.quests.length>=8&&pack.quests.length<=10);assert.deepEqual(faults(pack.quests,pack.scenes),[]);assert.deepEqual(clashes(),[]);
  const cast=new Set([...Object.keys(pack.people),'lykos','mikon']);
  for(const q of pack.quests){
    const a=pack.asks.find(a=>a.side===q.id);assert.ok(a,q.id+' is asked by nobody');assert.ok(pack.lessons[q.lesson],q.id+' teaches nothing');ok(q.steps.at(-1).note,q.id);
    const c=[...walks(pack.scenes[a.scene])].map(w=>w.flags[a.flag]);assert.ok(c.includes('no')&&c.some(v=>v!=='no'),q.id+' cannot be refused or taken');
    const e=pack.evidence[q.id];assert.ok(e?.ours&&e.known.length>=1,q.id);for(const k of e.known)assert.ok(k.length>=2&&k.every(t=>typeof t==='string'&&t),q.id+' has no source');
    for(const s of q.steps){ok(s.task,q.id);ok(s.where,q.id);for(const g of [s.gives??[]].flat())assert.ok(pack.things[g]&&pack.drawings[g],g);if(s.scene)assert.ok(pack.scenes[s.scene].who[0].startsWith('p-'))}
  }
  for(const [id,s] of Object.entries(pack.scenes))for(const w of walks(s))for(const b of w.said){if(b.text||b.say)ok(b.text??b.say,id);if(b.who){assert.ok(s.who.includes(b.who),id+' '+b.who);assert.ok(cast.has(b.who),b.who)}if(b.thing)assert.ok(pack.things[b.thing]&&pack.drawings[b.thing],b.thing)}
  for(const l of Object.values(pack.lessons)){assert.ok(l.text.split(/\s+/).length<=70);assert.ok(l.source&&['attested','inferred','disputed'].includes(l.sure));ok(l.text,l.title)}
  assert.ok(all.asks.length>=pack.asks.length+3);
});
test('the nine can all be played to the end, and a refusal holds for a day only',()=>{
  const {life,quests,state}=lifeHost({quests:pack.quests.map(q=>({...q,side:true})),plugins:[people],lessons:new Map(Object.entries(pack.lessons))});life.begin();state.act=2;life.give({obols:60});
  for(const q of pack.quests){quests.start(q.id);let guard=0;while(!quests.done(q.id)&&guard++<30){const s=quests.step(q.id);assert.ok(s,q.id);
    const r=s.do==='talk'?(()=>{const w=[...walks(pack.scenes[s.scene],{...life.flags})][0];Object.assign(life.flags,w.flags);return quests.did('talk',s.scene)})():s.do==='choose'?quests.did('choose',s.key,s.options[0].value):s.do==='carry'?quests.did('carry',s.thing):s.do==='wait'?quests.did('wait',s.id):quests.did(s.do,s.thing??s.work??s.who,1);
    assert.ok(r,q.id+' is stuck at '+s.id+' ('+s.do+')')}assert.ok(quests.done(q.id),q.id)}
  assert.equal(state.items.length,0,'something is left in his hands: '+state.items);
  const w=pack.asks[0].want;life.meets(w);life.flags[pack.asks[0].flag]='no';people.street.record();assert.equal(people.wants.asking(pack.asks[0].flag,life),false);life.dawn();assert.equal(people.wants.asking(pack.asks[0].flag,life),true);
});
test('the page People says who, where and what is owed, and no number for how he stands',()=>{
  const {life}=lifeHost({plugins:[people]});life.begin();const own=life.mine('people'),pg=people.pages[0];assert.match(pg.make(life)[0].text,/Nobody yet/);
  own.nb.chaireas={met:9,n:1,m:'lent',at:9,self:0,news:0};own.know.chaireas=[{d:'goat',how:'heard',from:'krates',at:8,w:3,v:'100',said:9,asked:1}];life.owe({id:'p-chaireas',to:'Chaireas',obols:3});
  const t=pg.make(life).map(e=>e.text).join(' ');assert.match(t,/Chaireas/);assert.match(t,/Owes me/);assert.match(t,/I owe/);assert.match(t,/From Krates/);
});
test('looking about costs next to nothing',()=>{
  const {life,host,go}=lifeHost({plugins:[people]});life.begin();for(let i=0;i<900;i++)host.folk.push(crowd({id:i,n:i*7.13+1,x:(i%30)*5-70,z:Math.floor(i/30)*5-70}));
  go(0,0);const t=performance.now();for(let i=0;i<400;i++){for(let k=0;k<15;k++)life.update(.016);go(0,0);life.offers((p,r,m)=>{if(Math.hypot(...p)<=r)m()})}
  const ms=(performance.now()-t)/6000;assert.ok(ms<.3,ms.toFixed(3)+' ms a frame');
});

const every={men:['potter','mason','farmer','elder','juror','gentleman','youth','rower','guard','drover','seller','baker','metic','foreigner','porter','servant','tutor','archer','child'],women:['wife','widow','spinner','priestess','baker','seller','water','maid','child']};
const everybody=f=>{for(const sex in every)for(const kind of every[sex])f(kind,sex)};
test('on his first morning nobody in the street knows his name, whatever he did on the beach',()=>{
  const {life}=lifeHost({plugins:[people]});life.begin();for(const d of deeds)if(d.good>0)people.did(d.id,life);
  for(const c of ['potters','market','hill','harbour','stone','land','gods'])assert.equal(people.standing(c,life),'new',c);
  const st=people.street,own=life.mine('people');
  everybody((kind,sex)=>{const who={kind,key:'t'+kind+sex,him:true,facts:[]},p={look:{sex}};for(const day of [0,2]){for(const d in own.deeds)own.deeds[d].at=life.s.slot-day;const c=st.context(p,who);assert.equal(c.named,false);
    for(const l of lines)if(fits(l,c)){assert.ok(!/Lykos|You said that you|You’ll come by/.test(l.text),kind+': '+l.text);assert.ok(!l.when.stand||l.when.stand.includes('new'),l.text)}}});
});
test('whoever has met him often, or a city that knows him, may use his name',()=>{
  assert.equal(knows(0,0),false);assert.equal(knows(1,1),false);assert.equal(knows(0,4),true);assert.equal(knows(2,0),true);
  const named=lines.filter(l=>l.named);assert.ok(named.length>=10);for(const l of named)assert.ok(!fits({...l,when:{}},{kind:l.who?.[0]??'potter',voices:speakers}));
});
test('husbands speak of wives, wives of husbands, and children of beetles',()=>{
  const need=[[/\bmy wife\b/i,(k,s)=>s==='men'&&!['child','youth','servant','tutor','archer','porter'].includes(k)],[/\bmy husband\b/i,(k,s)=>s==='women'&&!['child','widow','maid','water'].includes(k)],
    [/\bmy (son|boy|daughter|girl)\b/i,k=>!['child','youth','servant','maid','tutor','archer','porter','water'].includes(k)],[/\bmy (grandson|granddaughter)\b/i,k=>['elder','juror','widow'].includes(k)],[/\bmy beard\b/i,(k,s)=>s==='men'&&!['child','youth'].includes(k)],
    [/\bI voted\b|\bI put my hand up\b/,(k,s)=>s==='men'&&!['child','youth','metic','foreigner','servant','tutor','archer','porter'].includes(k)],[/\bmy master\b/i,k=>['servant','maid','tutor','porter','water','archer'].includes(k)]];
  let n=0;for(const l of lines)everybody((kind,sex)=>{if(!fits({...l,when:{},named:false},{kind,sex}))return;for(const [r,ok] of need)if(r.test(l.text)){n++;assert.ok(ok(kind,sex),sex+' '+kind+': '+l.text)}});assert.ok(n>100);
  for(const l of lines)for(const b of l.by??[])assert.ok(speakers.includes(b)||every.men.includes(b)||every.women.includes(b),b);
  assert.ok(!lines.some(l=>/[\[\]]/.test(l.text)));
  // Nobody has been left without words.
  everybody((kind,sex)=>{for(const [topic,least] of [['greet',5],['news',3],['place',3],['work',2],['way',1],['more',2],['bye',2]]){const k=lines.filter(l=>l.topic===topic&&!Object.keys(l.when).length&&fits(l,{kind,sex,voices:voices(kind,sex)})).length;assert.ok(k>=least,`${sex} ${kind} ${topic}: ${k}`)}});
});
const stroll=(host,life,x,z)=>{life.update(.25);host.pos.x=x;host.pos.z=z;life.notice({...host.pos,hour:8})};
test('no greetings on the run; when he slows down, one, and it stays the same one',()=>{
  const {life,host,offers}=lifeHost({plugins:[people]});life.begin();for(let i=0;i<40;i++)host.folk.push(crowd({id:i,n:i*7.13+1,x:(i%2?.9:-.9),z:-i*2,look:{sex:'men',age:'adult',dress:'tunic',things:[]}}));
  const greets=()=>offers().filter(o=>o.id.startsWith('greet'));let z=4;
  for(let i=0;i<30;i++){z-=1.7;stroll(host,life,0,z);if(i)assert.equal(greets().length,0,'at a run')}
  const seen=[];for(let i=0;i<24;i++){stroll(host,life,Math.sin(i)*.05,z);const g=greets();assert.ok(g.length<=1);if(g[0])seen.push(g[0].id)}
  assert.ok(seen.length>=20,'standing still he may greet');assert.equal(new Set(seen).size,1);
  const walk=[];for(let i=0;i<40;i++){z+=.85;stroll(host,life,0,z);walk.push(greets()[0]?.id??null)}assert.ok(new Set(walk.filter(Boolean)).size<=4,'in passing hardly any: '+new Set(walk).size);
});
test('six metres round the errand nobody else is offered',()=>{
  const {life,host,offers}=lifeHost({plugins:[people]});life.begin();host.folk.push(crowd({x:.8,z:-1}));const wait=n=>{for(let i=0;i<n;i++)stroll(host,life,0,0)};
  wait(6);assert.equal(offers().filter(o=>o.id.startsWith('greet')).length,1);
  host.story={errandAt:()=>[3,-4]};wait(2);assert.equal(offers().filter(o=>/^(greet|ask)/.test(o.id)).length,0);
  host.story={errandAt:()=>[30,-4]};wait(3);assert.equal(offers().filter(o=>o.id.startsWith('greet')).length,1);
});
test('the picture of a talk is made ready on the way there, a little in each frame and each thing once',async()=>{
  const T=await import('three'),{Ahead}=await import('../src/life/people/ahead.js'),{createFrameShare}=await import('../src/core/frame-share.js');
  const root=new T.Group(),seen=[],pictures=[];let target=null;
  const renderer={initTexture:t=>pictures.push(t),getRenderTarget:()=>target,setRenderTarget:t=>{target=t},render(s){const o=s.children.find(o=>o.visible);assert.equal(o.geometry.drawRange.count,3);seen.push(o.geometry)}};
  const map=new T.Texture();map.image={width:8,height:8};const shared=new T.BoxGeometry();shared.computeBoundingSphere();
  for(let i=0;i<300;i++){const g=i%3?shared:new T.BoxGeometry();g.computeBoundingSphere();const m=new T.Mesh(g,new T.MeshBasicMaterial({map}));m.position.set(i-40,0,0);root.add(m)}
  root.children[41].visible=false;root.updateMatrixWorld(true);root.children[3].geometry.setDrawRange(6,12);
  const share=createFrameShare(9),a=new Ahead({renderer,worldRoot:root,camera:new T.PerspectiveCamera()},share,()=>now);let now=0;share.open();
  assert.ok(a.come(0,0));assert.equal(a.come(3,0),false,'once');for(let i=0;i<4000&&a.busy;i++){share.open();a.step()}
  assert.ok(!a.busy);assert.equal(pictures.length,1);assert.equal(new Set(seen).size,seen.length);assert.ok(seen.length>90&&seen.length<=101,seen.length+'');
  assert.equal(target,null);assert.deepEqual([root.children[3].geometry.drawRange.start,root.children[3].geometry.drawRange.count],[6,12]);
  // A house that arrived meanwhile goes too, and only that.
  const late=new T.Mesh(new T.SphereGeometry(),new T.MeshBasicMaterial());late.geometry.computeBoundingSphere();root.add(late);root.updateMatrixWorld(true);const n=seen.length;
  assert.equal(a.come(0,0),false);now=2000;assert.ok(a.come(0,0));for(let i=0;i<4000&&a.busy;i++){share.open();a.step()}assert.deepEqual(seen.slice(n),[late.geometry]);
});
test('a shape that changes its form, and a picture that cannot be sent, do not stop anybody',async()=>{
  // As three.js does: whoever draws a shape with morph targets is asked for their influences.
  const T=await import('three'),{Ahead}=await import('../src/life/people/ahead.js'),{createFrameShare}=await import('../src/core/frame-share.js'),root=new T.Group(),seen=[],said=[];
  const renderer={initTexture(t){if(t.name==='broken')throw TypeError('no length')},getRenderTarget:()=>null,setRenderTarget(){},render(s){const o=s.children.find(o=>o.visible);if(o.geometry.morphAttributes.position)void o.morphTargetInfluences.length;seen.push(o.geometry)}};
  const broken=new T.Texture();broken.name='broken';broken.image={width:8,height:8};
  for(let i=0;i<9;i++){const g=new T.BoxGeometry();g.computeBoundingSphere();if(i===4)g.morphAttributes.position=[g.attributes.position.clone()];root.add(new T.Mesh(g,new T.MeshBasicMaterial({map:i===2?broken:null})))}root.updateMatrixWorld(true);
  const share=createFrameShare(9),a=new Ahead({renderer,worldRoot:root,camera:new T.PerspectiveCamera()},share),warn=console.warn;console.warn=(...w)=>said.push(w);
  try{assert.ok(a.come(0,0));for(let i=0;i<400&&a.busy;i++){share.open();a.step()}}finally{console.warn=warn}
  assert.ok(!a.busy);assert.equal(seen.length,8);assert.equal(a.stats.failed,1);assert.equal(said.length,1);
});
