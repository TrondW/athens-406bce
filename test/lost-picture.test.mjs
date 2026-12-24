import test from 'node:test';
import assert from 'node:assert/strict';
import {watchPicture,goOn} from '../src/core/lost-picture.js';
const world=()=>{
  const kept=new Map(),timers=[],body=[];let t=1e6,reloads=0;
  const make=()=>({setAttribute(){},append(...l){this.in=l},focus(){}});
  return {body,get reloads(){return reloads},pass(ms){t+=ms;for(const f of timers.splice(0))if(f&&f.at<=t)f.run();else if(f)timers.push(f)},now:()=>t,
    store:{getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v)},
    page:{location:{reload(){reloads++}},setTimeout(run,ms){timers.push({run,at:t+ms});return timers.length},clearTimeout(){timers.length=0},document:{createElement:make,body:{append:e=>body.push(e)}}}};
};
const go=(w,save=()=>'resume')=>{const c=new EventTarget();watchPicture(c,{save,page:w.page,store:w.store,now:w.now});return n=>c.dispatchEvent(new Event(n,{cancelable:true}))};
test('after a lost picture the page opens again at the saved place, once',()=>{
  const w=world(),say=go(w);
  assert.equal(goOn(w.store,w.now),null);
  say('webglcontextlost');assert.equal(w.body.length,1);assert.equal(w.reloads,0);
  say('webglcontextrestored');assert.equal(w.reloads,1);
  assert.equal(goOn(w.store,w.now),'resume');assert.equal(goOn(w.store,w.now),null);
});
test('a card that is lost again at once does not reload for ever',()=>{
  const w=world();let say=go(w);say('webglcontextlost');say('webglcontextrestored');goOn(w.store,w.now);w.pass(20000);
  say=go(w);say('webglcontextlost');say('webglcontextrestored');assert.equal(w.reloads,1);
  w.pass(0);const button=w.body.at(-1).in[1];assert.equal(button.hidden,false);button.onclick();assert.equal(w.reloads,2);
});
test('if the card never comes back a button is offered',()=>{
  const w=world(),say=go(w,()=>{throw Error('no')});say('webglcontextlost');w.pass(9000);assert.equal(w.body[0].in[1].hidden,false);
});
