import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {betweenPictures} from '../src/core/between.js';
import {inSteps} from '../tools/three-in-steps.mjs';

// A screen of sixty refreshes a second, and pictures made of pieces of a given length. A browser that is busy at the
// moment of a refresh takes it a little later, with the time it had: a few milliseconds do not lose it.
function play({ms,seconds=6,pieces=20,gateAt=.9,every=1000/60}){
  let now=0,ended=0;const seen=[],begun=[],wait=[];let load=ms;
  const b=betweenPictures({clock:()=>now,later:f=>wait.push(f),show:s=>seen.push([now,s]),
    *begin(stamp){const own=begun.length;begun.push(stamp);for(let i=0;i<pieces;i++){yield i===Math.floor(pieces*gateAt)?'gate':'things';now+=(typeof load==='function'?load(own):load)/pieces}ended++;if(b.every===1)seen.push([now,1])}});
  let stamp=0;const end=seconds*1000;
  const tick=(work=true)=>{
    const had=seen.length;now=Math.max(now,stamp);b.refresh(stamp);now+=.4;while(work&&wait.length)wait.shift()();
    stamp=every*Math.max(Math.floor(stamp/every+1.0001),Math.ceil((now-6)/every));
    return seen.length-had;
  };
  while(stamp<end)tick();
  return {b,seen,begun,tick,ends:()=>ended};
}
test('A picture that fits into one refresh is drawn in one go',()=>{
  const {b,seen}=play({ms:9});assert.equal(b.every,1);assert.ok(seen.length>355);
});
test('A picture of 25 ms: thirty a second, and something new at every refresh',()=>{
  const {b,seen,begun}=play({ms:25});assert.equal(b.every,2);
  const last=seen.filter(([t])=>t>3000),gaps=last.slice(1).map(([t],i)=>t-last[i][0]);
  assert.ok(Math.max(...gaps)<21,'never a refresh without a picture: '+Math.max(...gaps));
  assert.deepEqual(last.slice(0,6).map(s=>s[1]).sort(),[.5,.5,.5,1,1,1]);
  const begins=begun.filter(t=>t>3000);assert.ok(Math.abs(begins.length-90)<3);
});
test('A picture of 38 ms goes to a third refresh and stays smooth, and comes back when it is quicker',()=>{
  const {b,seen}=play({ms:38,seconds:8});assert.equal(b.every,3);
  const last=seen.filter(([t])=>t>5000);assert.ok(last.length>170,'shown '+last.length+' of 180');
  const back=play({ms:own=>own<90?38:22,seconds:16});assert.equal(back.b.every,2);
});
test('Whoever needs the picture at once gets it, and nothing old is left after a rest',()=>{
  const {b,tick,ends}=play({ms:25,seconds:3});assert.equal(b.every,2);
  for(let k=0;k<4&&!b.busy;k++)tick(false);
  assert.ok(b.busy);const before=ends();b.finish();assert.equal(ends(),before+1);assert.ok(!b.busy);
  const shown=tick(false);b.rest();assert.ok(!b.busy);assert.ok(shown<=1);
});
test('three.js is its own, with nothing but the pauses added',()=>{
  const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),own=read('node_modules/three/build/three.module.js'),ours=read('src/vendor/three.module.js');
  assert.equal(ours,inSteps(own),'run node tools/three-in-steps.mjs');
  assert.match(ours,/yield\* renderSceneSteps\( currentRenderList, scene, camera \)/);
  assert.match(read('index.html'),/"three": "\/src\/vendor\/three\.module\.js"/);
});
test('A shader linked between two steps of a picture counts the lights in a list of its own',()=>{
  // Else the lights stand twice in that of the picture, and every program of the city is made again: a halt of a minute.
  const three=readFileSync(new URL('../src/vendor/three.module.js',import.meta.url),'utf8'),compile=three.slice(three.indexOf('this.compile = function'),three.indexOf('// compileAsync'));
  assert.match(compile,/renderStates\.get\( targetScene, renderStateStack\.length \)/);
  assert.match(compile,/currentRenderState = renderStateStack\[ renderStateStack\.length - 1 \];\s+}?\s*return materials/);
});
