import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAUSES,steady,steadyImage,steadyLoad} from '../src/core/steady-files.js';
import {bring} from '../src/core/again.js';
const origin='http://city.test',wait=async()=>{};
/** Answers in turn; an Error is thrown, a number is a status, a text is a file. */
const line=(...turns)=>{const asked=[];return {asked,ask:async url=>{asked.push(url);const t=turns[Math.min(asked.length,turns.length)-1];if(t instanceof Error)throw t;return typeof t==='number'?new Response('',{status:t}):t instanceof Response?t:new Response(t,{headers:{'content-type':'x/y'}})}}};
const broken=()=>new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array(3));c.error(new TypeError('cut off'))}}));
test('a file that fails once, or breaks off, still comes whole',async()=>{
  for(const first of [new TypeError('Failed to fetch'),503,broken()]){
    const l=line(first,'marble'),r=await steady(l.ask,{origin,wait})('/a.bin');
    assert.equal(await r.text(),'marble');assert.equal(r.headers.get('content-type'),'x/y');assert.equal(l.asked.length,2);
  }
});
test('it is asked for four times at most, with longer and longer pauses',async()=>{
  const l=line(new TypeError('Failed to fetch')),pauses=[];
  await assert.rejects(steady(l.ask,{origin,wait:async ms=>{pauses.push(ms)}})('/a.bin'),/Failed to fetch/);
  assert.equal(l.asked.length,4);assert.deepEqual(pauses,PAUSES);assert.ok(PAUSES.every((p,i)=>!i||p>PAUSES[i-1]));
  const busy=line(503);assert.equal((await steady(busy.ask,{origin,wait})('/a.bin')).status,503);assert.equal(busy.asked.length,4);
});
test('what is not there, what was called off and what is not ours is asked for once',async()=>{
  const none=line(404);assert.equal((await steady(none.ask,{origin,wait})('/a.bin')).status,404);assert.equal(none.asked.length,1);
  const off=line(Object.assign(new Error('off'),{name:'AbortError'}));await assert.rejects(steady(off.ask,{origin,wait})('/a.bin'),/off/);assert.equal(off.asked.length,1);
  const far=line(new TypeError('no'));await assert.rejects(steady(far.ask,{origin,wait})('https://elsewhere.test/a'),/no/);assert.equal(far.asked.length,1);
  const near=line(new TypeError('no'));await assert.rejects(steady(near.ask,{origin,wait})(origin+'.evil.test/a'),/no/);assert.equal(near.asked.length,1);
  const post=line(new TypeError('no'));await assert.rejects(steady(post.ask,{origin,wait})('/a',{method:'POST'}),/no/);assert.equal(post.asked.length,1);
});
test('a picture is loaded again too, and a failure is told once',async()=>{
  let n=0;const flaky=steadyLoad(function(url,good,_,bad){++n<3?bad('x'):good(url)},{wait});
  assert.equal(await new Promise((yes,no)=>flaky('/p.webp',yes,undefined,no)),'/p.webp');assert.equal(n,3);
  let told=0,m=0;const dead=steadyLoad((u,g,_,bad)=>{m++;bad('x')},{wait});dead('/p.webp',()=>{},undefined,()=>told++);await new Promise(r=>setTimeout(r,20));
  assert.equal(told,1);assert.equal(m,4);
});
test('an <img> of its own gets its address again, and a dead one is given up',async()=>{
  const image=bad=>{let n=0;return {get n(){return n},set src(u){n++;const e=n<=bad;queueMicrotask(()=>e?this.onerror?.({type:'error'}):this.onload?.())}}};
  const a=image(2);assert.equal(await steadyImage(a,'/a.webp',{wait}),a);assert.equal(a.n,3);
  const b=image(9);await assert.rejects(steadyImage(b,'/a.webp',{wait}),/a\.webp/);assert.equal(b.n,4);
});
test('the second time it goes past the store of the browser',async()=>{
  const how=[];await steady(async(url,init)=>{how.push(init?.cache);if(how.length<3)throw new TypeError('no');return new Response('x')},{origin,wait})('/a.bin',{priority:'high'});
  assert.deepEqual(how,[undefined,'no-store','no-store']);
});
test('a part of the program that was lost is asked for again, one with a mistake in it is not',async()=>{
  for(const words of ['Failed to fetch dynamically imported module: x','error loading dynamically imported module: x','Importing a module script failed.']){
    let n=0;assert.equal(await bring(async()=>{if(++n<3)throw new TypeError(words);return 'there'},{wait}),'there');assert.equal(n,3);
    n=0;await assert.rejects(bring(async()=>{n++;throw new TypeError(words)},{wait}));assert.equal(n,4);
  }
  let n=0;await assert.rejects(bring(async()=>{n++;throw new TypeError("Cannot read properties of undefined (reading 'shade')")},{wait}));assert.equal(n,1);
  await assert.rejects(bring(async()=>{n++;throw new SyntaxError('import')},{wait}));assert.equal(n,2);
});
