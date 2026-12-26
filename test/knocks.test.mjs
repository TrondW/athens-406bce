// What it costs to walk through people and over jars (src/life/knocks).
import test from 'node:test';import assert from 'node:assert/strict';
import {lifeHost} from './support/life-host.mjs';
import {people} from '../src/life/people/index.js';
import {knocks,clean,fresh,scraps} from '../src/life/knocks/index.js';
import {lines,fits,voices} from '../src/life/people/rules.js';
import {calls} from '../src/life/people/who.js';
import {emit} from '../src/game/bus.js';
import {Chooser} from '../src/life/hud/choose.js';
import {hidden} from '../src/world/jars/fate.js';
globalThis.document??={activeElement:null};
const jars=()=>({finds:[],cleared:0,day:0,memory:null,keep(m){this.memory=m},dawn(d){this.day=d},clear(){this.cleared++},right(k){return this.stood=k},take(f){const i=this.finds.indexOf(f);if(i<0)return false;this.finds.splice(i,1);return true}});
const city=(o={})=>{const J=globalThis.__JARS=jars(),x=lifeHost({plugins:[people,knocks],...o});x.life.begin();x.J=J;x.life.purse.earn(30);x.tick=s=>{for(let t=0;t<s;t+=.25)x.life.update(.25)};x.tick(9);return x};
const man=(id=1,x=1,z=0)=>({id,n:id*3.1,x,z,look:{sex:'men',age:'adult',dress:'tunic'},shown:true,walker:true});
const buttons=page=>page.el.all(k=>k.tag==='button'),press=(life,re)=>{const b=buttons(life.screen).find(b=>re.test(b.text));assert.ok(b,'no '+re+' among '+buttons(life.screen).map(b=>b.text).join(' | '));b.click()};
const through=life=>{for(let i=0;i<9&&life.screen;i++)press(life,/Go on|Good day/)};
const broke=(x,o={})=>{emit('jar',{what:'broken',x:2,y:0,z:0,key:'20.0.'+(o.i??0),kind:'jar',worth:2,ran:true,holds:'',...o})};

test('everybody has something to say when he is pushed or run down, and in his own way',()=>{
  const mine=lines.filter(l=>['brush','push','ran','rude'].includes(l.topic));assert.ok(mine.length>=40&&mine.length<=60,mine.length+' lines');
  for(const kind of Object.keys(calls))for(const sex of ['men','women'])for(const t of ['push','ran'])assert.ok(mine.some(l=>l.topic===t&&fits(l,{kind,sex,voices:voices(kind,sex)})),kind+' '+t);
  for(const l of mine)assert.doesNotMatch(l.text,/!/);
});
test('a push now and then gets an answer; all day long it costs him a little, once',()=>{
  const x=city(),{life}=x,p=man(),r=Math.random;x.host.folk=[p];life.name.add('potters',20);life.name.add('market',20);life.name.add('land',20);life.name.add('hill',20);x.tick(9);
  const sum=life.name.sum;Math.random=()=>0;try{emit('bump',{p,force:'walk'});assert.ok(people.street.said?.line,'a word');const first=people.street.said;emit('bump',{p,force:'walk'});assert.equal(people.street.said,first,'one at a time');assert.equal(life.name.sum,sum);
  for(let i=0;i<12;i++){x.tick(12);emit('bump',{p,force:'run'})}}finally{Math.random=r}
  assert.ok(Math.abs(life.name.sum-(sum-1))<.05,'cost '+(sum-life.name.sum));assert.ok(life.mine('people').deeds.shoves);assert.ok(lines.some(l=>l.topic==='rude'&&people.street.own.heard[l.id]!==undefined),'he is told');
});
test('a broken jar: he pays, clears up, promises or walks on',()=>{
  for(const [re,check] of [[/What did it cost/,(l,b)=>{assert.equal(b-l.purse.obols,2);assert.equal(l.mine('knocks').owed.length,0)}],[/clear it up/,(l,b,x)=>{assert.equal(b-l.purse.obols,1);assert.equal(x.J.cleared,1)}],
    [/bring you the money/,(l,b)=>{assert.equal(b,l.purse.obols);assert.equal(l.mine('knocks').owed.length,1)}],[/Walk on/,(l,b)=>{assert.equal(b,l.purse.obols);assert.equal(l.mine('knocks').owed.length,1)}]]){
    const x=city(),{life}=x;x.host.folk=[man()];broke(x);x.tick(2);const o=x.offers().find(o=>o.id==='jar');assert.ok(o,'nobody asks');const before=life.purse.obols;o.act();press(life,re);through(life);assert.ok(!life.screen);check(life,before,x);assert.ok(!x.offers().some(o=>o.id==='jar'));
  }
});
test('whoever asks about the jar comes before a chat with somebody nearer',()=>{
  const x=city(),{life}=x;x.host.folk=[man()];broke(x);x.tick(2);const c=new Chooser();c.look(0,0,1,0);life.offers((a,r,m,b,o)=>c.see(a,r,m,b,o));c.see([1,0],2.7,()=>({id:'ask:man',text:'Ask',name:'the man'}),.35);assert.equal(c.pick(1)?.id,'jar');
});
test('what he owes can be paid at the door later; never paid, it costs him once',()=>{
  const x=city(),{life}=x;x.host.folk=[man()];life.name.add('market',30);broke(x);x.tick(2);x.go(60,0);x.tick(1);const own=life.mine('knocks');assert.equal(own.owed.length,1,'he went off without a word');x.go(1,0);
  const s=life.name.sum;for(let i=0;i<9;i++){life.s.slot++;knocks.dawn()}assert.ok(Math.abs(s-2-life.name.sum)<.01);const o=x.offers().find(o=>o.id==='jar:pay');const b=life.purse.obols;o.act();assert.equal(b-life.purse.obols,2);assert.equal(own.owed.length,0);
});
test('with nobody there it is his own affair, and he may leave a coin',()=>{
  const x=city(),{life}=x;broke(x);broke(x,{i:1});x.tick(2);assert.ok(!x.offers().some(o=>o.id==='jar'));const o=x.offers().find(o=>o.id==='jar:leave');assert.ok(o);o.act();assert.equal(life.purse.obols,30-4);
  broke(x);x.tick(2);x.go(60,0);x.tick(1);assert.equal(life.mine('knocks').owed.length,0);
});
test('what lay in a jar is taken once: the same jar gives nothing more, two in a day are enough, and the save knows',()=>{
  const x=city(),{life,J}=x,s=life.s.slot;let key=0;while(!hidden('jar','k'+key,s))key++;let two=key+1;while(!hidden('jar','k'+two,s))two++;
  const thing=J.inside('k'+key,'jar',false);assert.ok(thing);const f={key:'k'+key,thing:'obol',x:1,y:0,z:0};J.finds.push(f);const o=x.offers().find(o=>o.id.startsWith('find:'));o.act();assert.equal(life.purse.obols,31);assert.equal(J.inside('k'+key,'jar',false),null);
  const own=clean(JSON.parse(JSON.stringify(life.mine('knocks'))));assert.equal(own.took['k'+key],s);assert.ok(J.inside('k'+two,'jar',false));J.finds.push({key:'k'+two,thing:'ring',x:3,y:0,z:0});assert.equal(J.inside('k'+(two+1),'jar',false),null);
  x.go(3,0);x.offers().find(o=>o.id.startsWith('find:')).act();assert.ok(life.satchel.has('ring'));for(let i=0;i<4000;i++)assert.equal(J.inside('q'+i,'jar',false),null);
  // A whole day of breaking everything brings two small things.
  assert.ok(!x.offers().some(o=>o.id==='ring'));life.s.slot++;x.tick(1);x.host.setHour(10);const r=x.offers().find(o=>o.id==='ring');assert.ok(r,'she asks for it');r.act();press(life,/This one/);through(life);assert.ok(!life.satchel.has('ring')&&life.satchel.has('figs'));
});
test('one that only fell can be set up again, and a damaged save does no harm',()=>{
  const x=city();emit('jar',{what:'over',x:1,y:0,z:0,key:'a.0',kind:'pot'});x.tick(1);x.offers().find(o=>o.id==='right:a.0').act();assert.equal(x.J.stood,'a.0');assert.ok(!x.offers().some(o=>o.id==='right:a.0'));
  for(const raw of [null,4,{owed:[1,{x:'a'}],took:[],ring:{x:1},once:7,broke:{a:'b'}}])assert.deepEqual(clean(raw),fresh());for(const t of scraps)assert.doesNotMatch(t,/!/);
});
