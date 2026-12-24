import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {drapedCast,readCast} from '../src/arch/parthenon-cast.js';
import {lowerLeftArm} from '../src/arch/athena-pose.js';

test('the drapery pass preserves the cast topology, feet, ivory and upper body',()=>{
  const bytes=readFileSync(new URL('../src/data/parthenon-cast.bin',import.meta.url));
  const draped=drapedCast(bytes),{position,finish,index}=draped;
  const posed=lowerLeftArm(draped);
  const g=readCast(bytes),final=g.attributes;
  const count=bytes.readUInt32LE(4);
  assert.equal(position.length,3*count);
  assert.equal(index.length,bytes.readUInt32LE(8)*3);
  assert.deepEqual(new Uint8Array(index.buffer),new Uint8Array(bytes.subarray(12+8*count)));
  let adjusted=0,arm=0,fold=0,wreath=0,jaw=0;
  for(let i=0;i<count;i++){
    const j=12+8*i;
    const [x,y,z]=[0,2,4].map(k=>Math.fround(bytes.readInt16LE(j+k)/3000));
    const shift=Math.hypot(x-position[3*i],y-position[3*i+1],z-position[3*i+2]);
    assert.equal(finish[2*i],Math.fround(bytes[j+6]/255));
    assert.equal(finish[2*i+1],Math.fround(bytes[j+7]/255));
    if([0,1,2].some(k=>posed.position[3*i+k]!==position[3*i+k])){
      assert.ok(x>.27&&x<1.80&&y>5.72&&y<6.50&&z>.39,'arm cut escaped sleeve at '+[x,y,z]);
      arm++;
    }
    // Compare the assembled mesh against the arm pass independently.
    // Only the two cut vessel rims in Nike's hands may move after it, and the
    // jaw and chin of the goddess, which bad3283 made slimmer: ivory skin of
    // the lower face, by less than two centimetres.
    if([0,1,2].some(k=>final.position.array[3*i+k]!==posed.position[3*i+k])){
      const u=final.position.getX(i),v=final.position.getY(i),w=final.position.getZ(i);
      if(y>7.86&&y<8.28&&.315*x+.95*z>.42){
        assert.ok(shift===0&&final.finish.getX(i)>.75&&x> -.05&&x<.58);
        assert.ok(Math.hypot(u-x,v-y,w-z)<.02);
        jaw++;
        continue;
      }
      assert.ok(i>=30527&&i<36820,'change outside the Hebe cast');
      if(y<7){
        assert.ok(x> -2.79&&x< -2.73&&y>6.585&&y<6.643&&z>1.285&&z<1.347);
        assert.ok(u> -2.79&&u< -2.76&&v>6.58&&v<6.643&&w>1.282&&w<1.347);
        fold++;
      }else{
        assert.ok(x> -2.485&&x< -2.452&&y>7.264&&y<7.308&&z>.879&&z<.914);
        assert.ok(u> -2.485&&u< -2.4&&v>7.255&&v<7.282&&w>.877&&w<.916);
        wreath++;
      }
    }
    if(shift===0)continue;
    adjusted++;
    assert.ok(y>.70 && y<5.85 && x>-1 && x<.78 && z>-.14);
    assert.ok(shift<.32);
    assert.ok(finish[2*i]<.5);
  }
  assert.ok(adjusted>500);
  assert.ok(arm>300&&arm<450);
  assert.deepEqual([fold,wreath],[22,12]);
  assert.ok(jaw>390&&jaw<470);
  assert.ok(final.normal.array.every(Number.isFinite));
});
