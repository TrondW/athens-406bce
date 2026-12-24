// The map remembers the ground and the notes, and survives a broken store.
import test from 'node:test';
import assert from 'node:assert/strict';
import {MapMemory,clean,minutes,inWords,key} from '../src/ui/map-memory.js';
const shop=()=>{const box={};return {box,getItem:k=>box[k]??null,setItem:(k,v)=>{box[k]=v}}};
test('ground once walked is known after a reload, and other ground is not',()=>{
  const s=shop(),m=new MapMemory(s);assert.ok(m.step(-318,-425));assert.equal(m.step(-317,-424),false);
  const n=new MapMemory(s);assert.ok(n.knows(-300,-400));assert.equal(n.knows(-639,-7),false);
});
test('notes can be written, kept short and rubbed out',()=>{
  const s=shop(),m=new MapMemory(s),n=m.write(10,20,'  '+'x'.repeat(90));assert.equal(n.text.length,60);
  assert.equal(m.write(0,0,'   '),null);assert.equal(new MapMemory(s).notes.length,1);m.strike(n);assert.equal(new MapMemory(s).notes.length,0);
  for(let i=0;i<60;i++)m.write(i,i,'n');assert.equal(m.notes.length,40);
});
test('rubbish in the store does no harm',()=>{
  for(const bad of ['','[]','{','{"trod":["a,b",5,"1,2"],"notes":[{"x":1e9,"z":0,"text":"a"},null,{"x":1,"z":1,"text":7}]}']){
    const s=shop();s.box[key]=bad;const m=new MapMemory(s);assert.equal(m.notes.length,0);assert.ok(m.trod.size<=1)}
  assert.doesNotThrow(()=>new MapMemory({getItem(){throw Error()},setItem(){throw Error()}}).step(1,1));
  assert.equal(clean(null).trod.size,0);
});
test('a walk takes the time that it takes',()=>{
  // Piraeus to the city: about two hours on foot, as walkers still find.
  const far=minutes([-6660,3860],[-725,-732]);assert.ok(far>110&&far<150,String(far));
  assert.equal(inWords(far),'About two hours on foot.');assert.equal(inWords(2),'A few minutes on foot.');assert.equal(inWords(12),'About 10 minutes on foot.');
});
