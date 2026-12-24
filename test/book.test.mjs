// Things to notice: every one has its words, its evidence, its place on open
// ground, and can be done from beginning to end without a page.
import test from 'node:test';
import assert from 'node:assert/strict';
import {areas,fetchArea,areaOf,placeById,near} from '../src/data/learn/index.js';
import {roads} from '../src/data/learn/roads.js';
import {make,kinds} from '../src/life/book/hands.js';
import {drawn,moving,sketch} from '../src/life/book/sketches.js';
import {book,unread} from '../src/life/book/index.js';
import {plugins as all} from '../src/life/plugins.js';
import {lifeHost} from './support/life-host.mjs';
const mods=await Promise.all(areas.map(a=>fetchArea(a.id))),spots=mods.flatMap(m=>Object.values(m.places).flat()),people=mods.flatMap(m=>m.people);
const count=t=>t.trim().split(/\s+/).filter(Boolean).length;
const TAGS=['war','craft','money','gods','women','horses','death','law','water','poets','sea','strange'];

test('every spot has its words, its evidence and its drawing',()=>{
  const seen=new Set();
  for(const s of spots){
    assert.ok(placeById.has(s.place),s.key);assert.ok(!seen.has(s.key),'twice '+s.key);seen.add(s.key);
    assert.ok(count(s.say)<=50,s.key+' answers in '+count(s.say)+' words');
    assert.ok(count(s.facts.map(f=>f[1]).join(' '))<=150,s.key+' has too much evidence');
    assert.ok(count(s.ask)<=9&&/^[A-Z]/.test(s.ask)&&!/[.!]$/.test(s.ask),s.key+' ask');
    assert.ok(s.name&&s.name.length<48,s.key+' name');assert.ok(drawn[s.pic],s.key+' drawing '+s.pic);
    assert.ok(s.tags?.length&&s.tags.every(t=>TAGS.includes(t)),s.key+' tags');
    assert.ok(s.facts.length>=2||s.facts[0]?.[0]==='attested',s.key+' evidence');
    for(const [m,w,src] of s.facts){assert.ok(['attested','likely','ours'].includes(m),s.key);assert.ok(w,s.key);if(m==='attested')assert.ok(src,s.key+' needs a source: '+w)}
    const text=JSON.stringify(s);assert.ok(!/—/.test(text),s.key+' dash');assert.ok(!/!/.test(s.say),s.key+' shouts');assert.ok(!/\bquiz|score|points?\b.*correct/i.test(text),s.key);
    assert.ok(s.key.length<=80);assert.ok(Math.hypot(s.from[0]-s.see[0],s.from[1]-s.see[1])>.4,s.key+' from is see');
  }
  for(const a of areas)for(const id of a.places)assert.ok(near(...placeById.get(id).at).includes(a.id));
});
test('every place one can visit has at least three things to notice, and a source each',()=>{
  const short=[];for(const id of placeById.keys()){if(['potters','dionysos-temple'].includes(id))continue;const n=spots.filter(s=>s.place===id).length;if(n<3)short.push(id+' '+n)}
  assert.deepEqual(short,[]);
});
test('whatever the hand is given to do, it can finish',()=>{
  for(const s of spots.filter(s=>s.do&&s.do.kind!=='pace'))for(const level of [0,3]){
    assert.ok(kinds[s.do.kind],s.key);if(s.do.pic)assert.ok(moving[s.do.pic],s.key);
    let done=false;const h=make(s.do,{level,done:()=>done=true});
    for(let i=0;i<900&&!done;i++){if(h.options)h.pick(i%h.options.length);else if(h.label&&i%6===0)h.press();assert.ok(typeof h.text==='string'&&!/undefined/.test(h.text),s.key);h.tick(.1)}
    assert.ok(done,s.key+' never ends');
  }
});
test('people who care have something to say to anybody, and more to him who has looked',()=>{
  const ids=new Set();
  for(const c of people){assert.ok(!ids.has(c.id));ids.add(c.id);assert.ok(c.asks.some(q=>!q.want)&&c.asks.some(q=>q.want),c.id);assert.ok(c.hello.length&&c.again&&c.told);
    for(const q of c.asks)if(q.want?.known)assert.ok(typeof q.want.known!=='string'||spots.some(s=>s.key===q.want.known),c.id+' asks for '+q.want.known);
    for(const b of [...c.hello,...c.asks.flatMap(q=>q.then)])assert.ok(['x','lykos'].includes(b[0])&&count(b[1])<=60&&!/—/.test(b[1]),c.id+': '+b[1])}
});
test('drawings are whole',()=>{for(const k in drawn){const s=sketch(k);assert.ok(s.startsWith('<svg')&&s.endsWith('</svg>')&&!/undefined|NaN/.test(s),k)}for(const k in moving)for(const p of [0,.5,1])assert.ok(!/undefined|NaN/.test(moving[k](p)),k)});
test('he looks, understands, and it is written down',async()=>{
  const s=spots.find(s=>s.key==='parthenon/flutes'),t=lifeHost({plugins:all,at:[...s.from]});
  await t.go?.(...s.from);t.live?.(.3);
  book.notice({x:s.from[0],z:s.from[1],hour:12},t.life);const got=[];book.offers((at,r,m)=>got.push(m()),t.life);assert.ok(got.some(o=>o.text==='Feel the flutes'),JSON.stringify(got));
  const page=book.open(t.life,s);for(let i=0;i<200&&!page.answered;i++){page.hand?.press();page.update(.1)}
  assert.ok(page.answered);assert.ok(t.life.s.book['parthenon/flutes']);assert.equal(book.knows(t.life,'parthenon'),1);assert.ok(t.life.meets({known:{parthenon:1}}));page.key({code:'Escape',preventDefault(){}});assert.ok(!t.life.busy);
});
test('a line he could not read is worth coming back to',()=>{
  const s=spots.find(s=>s.key==='royal-stoa/draco'),t=lifeHost({plugins:all,at:[...s.from]});
  const page=book.open(t.life,s);for(let i=0;i<900&&!page.answered;i++){page.hand?.press();page.update(.1)}
  assert.ok(page.answered);assert.ok(!unread(t.life,s));for(let i=0;i<60;i++)t.life.skill.did('word',1,1);if(t.life.skill.level('word')>0)assert.ok(unread(t.life,s));page.closed();
});
test('the roads end in something to do',()=>{for(const r of roads){assert.ok(r.stops.length>=3,r.id);const e=spots.find(s=>s.key===r.end.key);if(areas.some(a=>a.places.includes(r.end.key.split('/')[0])))assert.ok(e?.want,r.end.key)}});
