// Showing strangers round: only what he knows can be shown, they say what they
// think of it, and it ends in every case.
import test from 'node:test';
import assert from 'node:assert/strict';
import {areas,fetchArea,placeById} from '../src/data/learn/index.js';
import {guests,ways,tall,known} from '../src/data/learn/guests.js';
import {asks,askFor} from '../src/data/learn/asks.js';
import {book} from '../src/life/book/index.js';
import {weigh,fee,proofOf,clean} from '../src/life/book/tour.js';
import {plugins as all} from '../src/life/plugins.js';
import {lifeHost} from './support/life-host.mjs';
const mods=await Promise.all(areas.map(a=>fetchArea(a.id))),spots=mods.flatMap(m=>Object.values(m.places).flat()),keys=new Set(spots.map(s=>s.key)),byKey=new Map(spots.map(s=>[s.key,s]));
const count=t=>t.trim().split(/\s+/).length,castOf=pos=>{const all=new Map();return {people:all,place:(id,o)=>all.set(id,o),has:id=>all.has(id),remove:id=>all.delete(id),head:id=>({...pos,y:1.6}),follow(id){all.get(id).follow=true},stay(id){all.get(id).follow=false},look(){},turn(){},clip(){}}};

test('what the strangers say is whole, and asks for things that are there',()=>{
  const lines=g=>[...g.hello.map(b=>b[1]),...g.hints,...g.heart.then.map(b=>b[1]),...(g.heart.else??[]).map(b=>b[1]),...g.walk,...g.good,...g.bad,...g.proof,...g.tall,...g.quiet,...Object.values(g.bye),...g.asks.flatMap(q=>[q.q,...q.options.flatMap(o=>[o.say,o.then])])];
  for(const g of guests){
    for(const w of ways)assert.ok(Number.isFinite(g.way[w]),g.id);assert.ok(g.heart.keys.length>=2&&g.heart.keys.every(k=>keys.has(k)),g.id+' '+g.heart.keys.filter(k=>!keys.has(k)));
    assert.ok(g.walk.length>=8&&g.asks.length>=3);for(const q of g.asks)for(const o of q.options)if(o.want)assert.ok(keys.has(o.want.known),g.id+' '+o.want.known);
    for(const l of lines(g)){assert.ok(l&&count(l)<=60,l);assert.ok(!/—|'/.test(l),l)}
  }
  for(const a of asks){assert.ok(keys.has(a.key),a.key);assert.ok(a.say&&a.then.length&&a.then.every(b=>count(b[1])<=60&&!/—|'/.test(b[1])),a.key)}
  for(const t of new Set(spots.flatMap(s=>s.tags)))assert.ok(tall[t]?.length,t);for(const s of spots)assert.ok(proofOf(s).length>5);assert.ok(known.at(-1)[0].test('x'));
});
test('a stranger tires of the same thing, and is glad of what he likes',()=>{
  const g=guests.find(g=>g.id==='argos'),s=spots.find(s=>s.tags.includes('craft')&&!s.tags.includes('money')&&!s.tags.includes('law')),past=[{tags:s.tags,way:'quiet'},{tags:s.tags,way:'quiet'},{tags:s.tags,way:'quiet'}];
  assert.ok(weigh(g,s,'quiet',[])>weigh(g,s,'quiet',past));assert.ok(weigh(g,s,'story',[])>weigh(g,s,'tall',[]));assert.equal(fee(5,1),0);assert.ok(fee(6,5)>fee(0,2));
  assert.deepEqual(clean({last:'x',seen:{nobody:3},next:'nobody',said:{naxos:'no'}}).seen,{});
});
test('from good day to goodbye, along a walk through the city, with anybody and by any answers',()=>{
  const route=['parthenon/flutes','nike/sandal','promachos/tribute','erechtheion/olive','propylaea/middle-way','agora/horos'];
  for(const [n,g] of guests.entries())for(let turn=0;turn<4;turn++){
    const t=lifeHost({plugins:all,at:{x:g.at[0][0]-20,z:g.at[0][1]}}),{life}=t;life.host.cast=castOf(t.host.pos);
    const T=book.tours;assert.ok(T);life.s.book={};T.own.next=g.id;T.own.last=-9;t.host.setHour(10);
    T.notice({...t.host.pos,hour:10});assert.equal(T.g,g);assert.ok(life.host.cast.has(T.id));
    // He knows nothing yet: they talk, and nothing begins.
    const play=page=>{let k=0;while(page.now||k===0){if(++k>80)assert.fail(g.id+' never ends');const w=page.now;if(!w)break;if(w.kind==='choice'){page.pick((turn+k)%w.options.length)}else page.el.find(e=>e.tag==='button').click();if(life.page!==page&&life.screen!==page&&!life.busy)break}if(life.busy)life.close()};
    play(T.ask());assert.equal(T.on,null);
    for(const k of route)life.s.book[k]=1;assert.ok(T.knows()>=3);T.begin();assert.ok(T.on);
    const before=life.purse.obols;let shown=0;
    for(const k of route){if(!T.on)break;const s=byKey.get(k),got=[];T.offers((at,r,m)=>got.push(m()),[s]);const o=got.find(o=>o.id==='tour:'+k);if(!o)continue;assert.equal(o.text,'Show '+g.name);T.remark();play(o.act());shown++}
    assert.ok(shown>=2,g.id+' '+shown);if(T.on)T.finish();if(life.busy)play(life.page??life.screen);assert.equal(T.on,null);assert.ok(life.purse.obols>=before);assert.equal(T.own.last,life.s.slot);assert.equal(T.today(),null);
    t.life.stop?.();
  }
});
test('a question is put once, and only by him who knows',()=>{
  assert.equal(askFor('rower',{},{},0),null);const a=askFor('rower',{'zea/sixty':1},{},0);assert.equal(a.key,'zea/sixty');assert.equal(askFor('rower',{'zea/sixty':1},{'zea/sixty':2},0),null);assert.equal(askFor('child',{'zea/sixty':1},{},0),null);
});
test('the ground under the strangers belongs to a place',()=>{for(const g of guests)for(const [x,z] of g.at)assert.ok([...placeById.values()].some(p=>Math.hypot(p.at[0]-x,p.at[1]-z)<(p.r??20)+40),g.id)});
test('everybody of ours wears something the city can weave',async()=>{
  // An unknown garment stops the drawing of the whole city.
  const src=(await import('node:fs')).readFileSync(new URL('../src/living/folk.js',import.meta.url),'utf8'),G=Object.fromEntries([...src.match(/GARMENTS=\{([^}]*)\}/)[1].matchAll(/(\w+):'(\w+)'/g)].map(m=>[m[1],m[2]]));
  const {people}=await import('../src/game/pack-book.js');
  for(const who of [...mods.flatMap(m=>m.people.map(p=>p.who)),...guests.flatMap(g=>[g.who,g.with]),...Object.values(people).map(p=>p.who)].filter(Boolean))if(who.dress){assert.ok(G[who.dress],who.dress);if(G[who.dress]==='women')assert.equal(who.sex,'women')}
});
