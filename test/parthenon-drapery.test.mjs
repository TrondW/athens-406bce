import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readCast} from '../src/arch/parthenon-cast.js';

test('the drapery pass preserves the cast topology, feet, ivory and upper body',()=>{
  const bytes=readFileSync(new URL('../src/data/parthenon-cast.bin',import.meta.url));
  const g=readCast(bytes),{position,normal,finish}=g.attributes;
  assert.equal(position.count,bytes.readUInt32LE(4));
  assert.equal(g.index.count,bytes.readUInt32LE(8)*3);
  let adjusted=0;
  for(let i=0;i<position.count;i++){
    const j=12+8*i;
    const [x,y,z]=[0,2,4].map(k=>Math.fround(bytes.readInt16LE(j+k)/3000));
    const shift=Math.hypot(x-position.getX(i),y-position.getY(i),z-position.getZ(i));
    if(shift===0)continue;
    adjusted++;
    assert.ok(y>.70 && y<5.85 && x>-1 && x<.78 && z>-.14);
    assert.ok(shift<.32);
    assert.ok(finish.getX(i)<.5);
  }
  assert.ok(adjusted>500);
  assert.ok(normal.array.every(Number.isFinite));
});
