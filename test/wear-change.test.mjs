// Whoever presses anything at any moment, in any order, never ends with a cloth on his head: what he wears is what the wardrobe
// says, nothing is held, nothing hangs before the lens, no gesture runs, and his hands are free (src/life/wear/hold.js). Some
// hundred visits to a stall and to his own page, seeded, with a clock of their own, and a body that needs its time for each piece.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Object3D} from 'three';
import {dressed} from './support/hero-rig.mjs';
import {lifeHost} from './support/life-host.mjs';
import {HeroWear} from '../src/game/hero-wear.js';
import {smooth} from '../src/game/hero-gait.js';
import {fitting} from '../src/life/wear/fitting.js';
import {clothes} from '../src/life/wear/wardrobe-page.js';
import {sellerOf} from '../src/life/wear/shops.js';
import {places} from '../src/life/wear/catalogue.js';
import {tick,owned} from '../src/life/wear/hold.js';
import {NAME,pattern} from '../src/life/wear/held.js';
import wear from '../src/life/wear/index.js';
import market from '../src/life/market/index.js';

globalThis.document??={activeElement:null};
const seeded=s=>()=>{s=Math.imul(s^s>>>15,1|s);s=s+Math.imul(s^s>>>7,61|s)^s;return ((s^s>>>14)>>>0)/4294967296},soon=()=>new Promise(r=>setImmediate(r));
const real=await dressed(),{motion}=real.body?real:{motion:null};for(const id of ['t-sack','t-cream','m-madder'])await pattern(id);
/** The lens, as far as a page asks it anything. */
const lens=()=>({over:false,shot:null,calm:false,ready:true,t:9,square:false,whole:0,slow:0,free(){},near(){},front(){},still(){},turn(){},spin(){},glance(){},end(){this.over=true},room:null});
/** A body of the same bones on which every piece takes a while to be made, now less, now more. */
function light(rnd,link){
  const root=new Object3D();let cloth=null;const late=async()=>{for(let i=Math.floor(rnd()*9);i>0;i--)await soon()};
  // As in hero-body.js: whatever is hung on him while a piece is being made stays unseen until that piece is on him.
  let known=null;const hide=()=>{if(known)for(const m of root.children)if(!known.has(m)&&m.layers.mask){m.layers.mask=0;m.kept=true}},show=()=>{known=null;for(const m of root.children)if(m.kept)m.layers.mask=1};root.addEventListener('childadded',hide);
  const sewn=n=>({wear:n,tunic:{reset(){}},mantle:n.mantle?{gone:0,way:'picture',laid:'picture',last:'picture',mesh:new Object3D(),cover(){},ctx:{pose:real.body.pose},h:{solver:{fresh:false,gone:1,reset(){}}},turn(w){this.way=w;this.laid=w}}:null,meshes:[],drop(){show()},follow(){hide();const s=this.mantle?.h.solver;if(s&&s.gone<1)s.gone=Math.min(1,s.gone+.02)}});
  const w=new HeroWear(HeroWear.start(),{make:{cloth:async n=>{known=new Set(root.children);await late();hide();if(rnd()<.01){show();throw Error('lost')};return sewn(n)},gear:async()=>{await late();return {meshes:[]}}},change:async l=>{for(const [k,p] of l)if(k==='cloth')cloth=p;show();return {link:0,swap:0}},missing:()=>[],link:late});cloth=sewn(HeroWear.numbers('cloth',HeroWear.start()));
  return {root,pose:real.body.pose,wardrobe:w,keep:{value:1},height:.955,link:link?late:null,part:k=>k==='cloth'?cloth:null,dress:(what,o)=>w.put(what,o)};
}
function visit(seed,body){
  const rnd=seeded(seed),hero={body:body??light(rnd,rnd()<.7),motion:real.motion,gesture:null,talks:[]};Object.assign(hero.motion,{laidAside:false,wraps:null,gesture:null});
  const {host,life}=lifeHost({plugins:[wear,market]});host.hero=hero;host.still=()=>false;life.s.slot=60;life.s.obols=2000;const W=life.wear;
  const step=async dt=>{const g=hero.gesture;if(g){g.t+=dt;g.w=smooth(g.t,0,.28)*(1-smooth(g.t,g.time-.35,g.time));g.draw(body?real.body.pose:hero.body.pose,g.t/g.time,g.w,hero.motion);if(g.t>=g.time)hero.gesture=null}life.screen?.update?.(dt);tick(dt);if(body){hero.motion.update(dt,ground);body.follow(dt,hero.motion)}await soon()};
  return {rnd,hero,host,life,W,step,run:async(sec,dt=1/15)=>{for(let t=0;t<sec;t+=dt)await step(dt)}};
}
const ground={x:0,y:0,z:0,vx:0,vz:0,vy:0,grounded:true,ground:()=>0,look:[0,0]};
const meshes=hero=>hero.body.root.children.filter(m=>m.name===NAME);
function clean(v,what){
  const {hero,W}=v,on=hero.body.wardrobe.on,k=owned(hero);for(const p of places)assert.equal(on[p],W.on[p],`${what}: on him at ${p} is ${on[p]}, the wardrobe says ${W.on[p]}`);
  assert.equal(W.trying,null,what);assert.equal(W.next,null,what+': something still lies ready');assert.equal(meshes(hero).length,0,what+': a cloth is still held');assert.equal(k?.held??null,null,what);assert(!k?.sweep.on,what+': a cloth still hangs before the lens');
  assert.equal(hero.gesture,null,what+': a gesture still runs');assert(!hero.motion.laidAside,what+': his mantle still lies on the counter');assert(!hero.motion.wraps,what+': '+hero.motion.wraps);assert.equal(k?.phase??null,null,what);
}
const press=(v,b)=>{v.log.push(b.props['aria-label']??b.text);b.click()};
async function wild(v,n,{own=false}={}){
  const {rnd,life,W}=v;v.log=[];if(own){for(const id of ['t-cream','m-madder','b-woven','f-laced','s-staff'])if(rnd()<.6)W.get(id,'x')}if(rnd()<.5&&W.get('m-old','x'))W.put('m-old');await v.run(.3);
  const go=()=>{const mirror=lens();return own?clothes(life,{mirror}):fitting(life,sellerOf(rnd()<.8?'melitta':'theano'),{mirror})};let p=go();
  let waits=0;for(let i=0;i<n;i++){
    const r=rnd();if(!life.screen){p=go();v.log.push('comes')}
    if(r<.08){v.log.push('goes');life.close()}
    else if(r<.13){v.log.push('a scene takes his hands');v.hero.gesture=rnd()<.5?null:{t:0,time:.4,w:0,draw(){}}}
    else if(r<.17){v.log.push('the clock stands');await soon();await soon()}
    else{const l=p.el.all(k=>k.tag==='button'&&!k.props.disabled&&k.props.onclick),want=l.filter(b=>/^(Try|Take|Put|Buy|Keep|Back|See)|tunic|cloak|Madder|sack|belt/i.test((b.props['aria-label']??'')+b.text)),from=rnd()<.8&&want.length?want:l;if(from.length)press(v,from[Math.floor(rnd()*from.length)])}
    // At most one garment in his hands, and never the one that he has on.
    const s=rnd()<.6?rnd()*.5:rnd()*2.6;for(let t=0;t<s;t+=1/15){await v.step(1/15);const m=meshes(v.hero).filter(m=>m.visible),k=owned(v.hero);waits=k?.phase==='hold'&&!(m.length&&m[0].layers.mask)?waits+1:0;assert(waits<30,'he holds a cloth that nobody sees: '+v.log.join(' | '));assert(m.length<=1,'two cloths: '+v.log.join(' | '));if(m.length){assert(k?.held?.mesh===m[0],'nobody holds it: '+v.log.join(' | '));assert(!Object.values(v.hero.body.wardrobe.on).includes(k.held.id)||k.sweep.full,'the same garment twice: '+v.log.join(' | '))}}
  }
  life.close();await v.run(3.4);
}
test('four hundred visits to a stall, anything pressed at any moment: afterwards all is in its place',async()=>{
  const warn=console.warn,bad=[];console.warn=(_,e)=>{if(e?.message!=='lost')bad.push(e?.stack??String(e))};try{for(let s=1;s<=400;s++){const v=visit(s*7919);await wild(v,3+s%6);clean(v,`visit ${s}: ${v.log.join(' | ')}`)}}finally{console.warn=warn}assert.deepEqual(bad.slice(0,3),[])
});
if(process.env.ONE)test('one',async()=>{const [kind,s]=process.env.ONE.split(',');const v=visit(s*(kind==='own'?104729:7919));globalThis.V=v;await wild(v,3+s%6,{own:kind==='own'});clean(v,v.log.join(' | '))});
test('a hundred and fifty times his own clothes, the same',async()=>{
  const warn=console.warn,bad=[];console.warn=(_,e)=>{if(e?.message!=='lost')bad.push(e?.stack??String(e))};try{for(let s=1;s<=150;s++){const v=visit(s*104729);await wild(v,3+s%6,{own:true});clean(v,`page ${s}: ${v.log.join(' | ')}`)}}finally{console.warn=warn}assert.deepEqual(bad.slice(0,3),[])
});
