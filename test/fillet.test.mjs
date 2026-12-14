import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three/webgpu';
import {fillet} from '../src/living/fillet.js';

test('tied bands hang from steep and transverse cords without detached or folded-over mesh rows',()=>{
  for(const cord of [new Vector3(9,4,.1),new Vector3(.4,-3,-8),new Vector3(-3,2,0)]){
    for(const length of [.32,.58,1]){
      const p=new Vector3(219.43,3.8,56.91);
      const g=fillet(p,cord,length,0x932e22);
      const {position,normal,uv}=g.attributes;
      let width=0;
      while(uv.getY(width)===0)width++;
      assert.ok(width>2&&width%2===1);
      const get=i=>new Vector3().fromBufferAttribute(position,i);
      let extent=0;
      for(let i=0;i<position.count;i++){
        const n=new Vector3().fromBufferAttribute(normal,i);
        assert.ok(Math.abs(n.length()-1)<1e-5);
        if(i<width)assert.ok(get(i).distanceTo(p)<.018);
        else {
          assert.ok(get(i-width).y>get(i).y);
          assert.ok(uv.getY(i)>uv.getY(i-width));
          if(i%width===Math.floor(width/2))extent+=get(i-width).distanceTo(get(i));
        }
      }
      assert.ok(Math.abs(extent-length)<.012);
    }
  }
});
