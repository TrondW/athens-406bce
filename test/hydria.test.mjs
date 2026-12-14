import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three/webgpu';
import {hydriaGeometry} from '../src/living/market.js';

test('all three hydria grips are smooth across the texture closure, including their baked light',()=>{
  const {position,normal,uv}=hydriaGeometry().attributes;
  const file=readFileSync(new URL('../src/data/market_transfer.bin',import.meta.url));
  assert.equal(file.readUInt32LE(4),position.count);
  const v=(attr,i)=>new Vector3().fromBufferAttribute(attr,i);
  const sample=i=>file.readUInt32LE(24+4*i);
  const pairs=new Map();
  let count=0;
  for(let i=0;i<position.count;i++){
    const p=v(position,i);
    // The profile has distinct UVs for the two sides of the pot. Grips
    // close at the same UV and should shade continuously around the loop.
    const key=[...p.toArray(),uv.getX(i),uv.getY(i)].map(x=>Math.round(x*1e6)).join('/');
    if(pairs.has(key)){
      const j=pairs.get(key);
      assert.ok(v(normal,j).dot(v(normal,i))>.99999,'split normal at '+key);
      assert.equal(sample(j),sample(i),'split light at '+key);
      count++;
    }else pairs.set(key,i);
  }
  assert.ok(count>=3*33);
});
