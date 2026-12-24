import test from 'node:test';
import assert from 'node:assert/strict';
import {createStartWatch} from '../src/ui/start-watch.js';

test('a start that stands still says so after a minute, and takes it back when it goes on',t=>{
  const before=globalThis.document;globalThis.document={hidden:false};
  t.after(()=>{if(before)globalThis.document=before;else delete globalThis.document});
  const said=[],w=createStartWatch(on=>said.push(on));
  const ticks=n=>{for(let i=0;i<n;i++)w.tick()};
  // Files that keep arriving, however slowly, are a start that goes on.
  for(let i=0;i<30;i++){ticks(11);w.moved()}
  assert.deepEqual(said,[]);
  ticks(12);assert.deepEqual(said,[true]);ticks(40);assert.deepEqual(said,[true],'once, not every five seconds');
  w.moved();assert.deepEqual(said,[true,false]);
  // A hidden page loads slowly: that is no fault.
  document.hidden=true;ticks(50);assert.deepEqual(said,[true,false]);document.hidden=false;
  ticks(12);w.end();ticks(50);assert.deepEqual(said,[true,false,true,false]);
});
