import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PlaneGeometry,Vector3} from 'three/webgpu';
import {facialHair,beardMask} from '../src/living/groom.js';

test('short beard locks stay rooted in the jaw and tapered with finite unit normals',()=>{
  const g=new PlaneGeometry(.096,.04,16,12).translate(0,-.093,.008);
  const rig={eye:[0,0,0],side:[1,0,0],front:[0,0,1],up:[0,1,0]};
  const {geometry,rawMaterial}=facialHair(g,rig);
  assert.equal(rawMaterial.userData.portrait.facialHair,true);
  const {position:p,normal:n,color:c}=geometry.attributes;
  assert.ok(p.count>=100*8);
  const v=(a,i)=>new Vector3().fromBufferAttribute(a,i);
  for(let i=0;i<p.count;i++){
    assert.ok(Math.abs(v(n,i).length()-1)<1e-5);
    assert.ok(c.getX(i)>0&&c.getX(i)<1.6);
    if(i%8!==0)continue;
    const root=v(p,i).lerp(v(p,i+1),.5);
    assert.ok(Math.abs(root.z-.00747)<1e-5);
    assert.ok(v(p,i+6).distanceTo(v(p,i+7))<v(p,i).distanceTo(v(p,i+1))*.04);
    assert.ok(v(p,i+6).distanceTo(root)<.032);
  }
  assert.equal(beardMask(0,-.068,0),0);
  assert.ok(beardMask(0,-.081,0)>beardMask(.012,-.081,0));
});
