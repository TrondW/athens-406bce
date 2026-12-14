import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector4} from 'three/webgpu';
import {reading,sampleReading} from '../src/living/diction.js';
import {people,scenes} from '../src/living/song.js';

test('articulation follows the text and leaves a clear pause between phrases',()=>{
  const script=reading('Oh. Me!');
  const pose=new Vector4();
  const [round,spread]=script.words;
  const sample=w=>sampleReading(script,w.start+w.length*.48,pose).toArray();
  assert.ok(sample(round)[1]>.85);
  assert.equal(sample(spread)[1],0);
  assert.ok(spread.start-round.start-round.length>.35);
  assert.deepEqual(sampleReading(script,spread.start-.245,pose).toArray(),[0,0,0,0]);
  assert.deepEqual(sampleReading(null,0,pose).toArray(),[0,0,0,0]);
  assert.equal(reading('').duration,0);
});

test('every named resident and quest line animates with finite bounded weights and settles',()=>{
  for(const line of [...Object.values(people).map(p=>p[2]),...scenes.map(s=>s.line)]){
    const script=reading(line), pose=new Vector4();
    assert.ok(script.duration>1 && script.duration<17);
    let peak=0;
    for(let t=0;t<script.duration;t+=1/60){
      const v=sampleReading(script,t,pose);
      peak=Math.max(peak,v.x);
      assert.ok(v.toArray().every(x=>x>=-.31 && x<=1.01));
    }
    assert.ok(peak>.5);
    assert.deepEqual(sampleReading(script,script.duration,pose).toArray(),[0,0,0,0]);
  }
});
