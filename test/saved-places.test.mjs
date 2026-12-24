import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,load,save} from '../src/game/save.js';
import * as saves from '../src/ui/saves.js';
const box=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
const story=(note,act)=>({...fresh(),begun:true,act,notes:[note]});

test('a kept story opened from inside another one is the kept one, and the way back stays open',()=>{
  const b=box();save(story('spring',3),b);assert.ok(saves.put(1,load(b),b));
  // Another story is running. Leaving it writes it down, as the game does.
  const running=story('winter',2);save(running,b);
  assert.ok(saves.swap(1,()=>{running.notes.push('one last thing');save(running,b)},b));
  assert.deepEqual(load(b).notes,['spring']);assert.equal(load(b).act,3);
  assert.match(saves.before(b).where,/Act 2/);
  // Back again, and the last thing that was played is still in it.
  assert.ok(saves.swap(saves.BEFORE,()=>save(load(b),b),b));
  assert.deepEqual(load(b).notes,['winter','one last thing']);assert.match(saves.before(b).where,/Act 3/);
  // An empty place changes nothing and does not close the running story.
  let left=0;assert.equal(saves.swap(2,()=>left++,b),false);assert.equal(left,0);assert.deepEqual(load(b).notes,['winter','one last thing']);
  assert.equal(saves.list(b).length,saves.SLOTS,'it is no fourth place');
});
