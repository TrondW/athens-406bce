// The hands' work in the side tasks, played against a stub page: each comes to
// its end, the lens stays a number, and the hurried player loses nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
const any=()=>new Proxy(function(){},{get:(o,k)=>k===Symbol.toPrimitive?()=>0:k in o?o[k]:any(),set:(o,k,v)=>(o[k]=v,true),apply:()=>any(),construct:()=>any()});
const el=()=>({dataset:{},appendChild(){},classList:{add(){},remove(){},toggle(){}},style:{setProperty(){},removeProperty(){}},replaceChildren(){},append(){},setAttribute(){},hidden:false,textContent:''});
globalThis.document={createElement:()=>Object.assign(el(),{getContext:()=>any()}),body:el(),querySelector:()=>null,documentElement:el(),head:el()};globalThis.addEventListener??=()=>{};globalThis.window=globalThis;globalThis.location={search:'?embed',href:'http://x/'};globalThis.matchMedia=()=>({matches:false,addEventListener(){}});globalThis.localStorage={getItem(){return null},setItem(){}};
const warn=console.warn;console.warn=()=>{};const M=await import('../src/game/story-work.js');console.warn=warn;
const T=()=>Object.fromEntries(['el','thing','options','whoEl','lineEl','foot','box'].map(k=>[k,el()]).concat([['_again',()=>{}]]));
const mk=()=>{const w={worldPos:{x:0,y:0,z:0},_groundYAt:()=>0,activeInputDevice:'key',baseFov:60};return {talk:T(),names:{lykos:{who:{}}},props:{up:new Map()},xp:{walker:w,touch:{on:false},settings:{},wayfinder:{},engine:{camera:{updateProjectionMatrix(){}},addWorld(){},post:{uniforms:{focusDistance:{},focusBlend:{},inspectionLens:{}}}},_place(...a){for(const v of a.flat())if(!Number.isFinite(v))throw Error('lens NaN')},audio:null},cast:{ground:()=>0,place(){},look(){},clip(){},people:new Map(),clearView(){},showAll(){},remove(){}}}};
const runs={Thorns:h=>h.still&&h.since>.6&&h.act(),Winnow:h=>h.blow>.6&&h.since>1.6&&h.act(),Draw:h=>{if(h.stage==='up'&&h.since>.6||h.stage==='down'&&h.fill>=1)h.act()},Tread:h=>{if(h.t>=h.next-.01&&h.trod!==h.t&&h.t-(h.trod??-9)>.4)h.step(h.foot==='L'?'R':'L')},Clear:h=>h.since>1.7&&h.act()};
const work=(name,f)=>{let end=false,t=0;const s=mk();s.sideLife={goat:{x:590,z:-103,yaw:1}};const h=new M[name](s,()=>end=true);for(;!end&&t<400;t+=1/30){f(h);h.update(1/30)}return {end,t,h}};
test('every piece of work can be done, and takes its time',()=>{for(const [n,f] of Object.entries(runs)){const r=work(n,f);assert.ok(r.end,n+' never ends');assert.ok(r.t>9&&r.t<120,n+' takes '+r.t.toFixed(0)+' s')}});
test('hammering one key does no harm',()=>{for(const n of ['Thorns','Winnow','Clear'])assert.ok(work(n,h=>h.act()).end,n)});
