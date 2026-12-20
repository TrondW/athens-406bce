import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three/webgpu';
import {bakeryBoard,board} from '../src/streaming/bakery-board.js';
import {quarryBlank} from '../src/streaming/rough-marble.js';
import {roomDetail} from '../pipeline/room-study.mjs';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/interior_streamer.js';

test('bakery pin and scoop sit on the plank, including at both ends',()=>{
  const {timber,flour}=bakeryBoard();
  const {x,y,z,w,d,yaw}=board;
  for(const g of [...timber,flour]){
    const v=new Vector3(),a=g.attributes.position;
    for(let j=0;j<a.count;j++){
      v.fromBufferAttribute(a,j).sub(new Vector3(x+.02,y,z-.06)).applyAxisAngle(new Vector3(0,1,0),-yaw);
      assert.ok(Math.abs(v.x)<w/2&&Math.abs(v.z)<d/2,'utensil extends beyond plank '+v.toArray());
      assert.ok(v.y>=-.00001);
    }
    g.computeBoundingBox();
  }
  const [pin,cup,handle]=timber;
  for(const g of [pin,cup])assert.ok(Math.abs(g.boundingBox.min.y-y)<.00001);
  assert.ok(cup.boundingBox.intersectsBox(handle.boundingBox));
  assert.ok(cup.boundingBox.intersectsBox(flour.boundingBox));
  assert.ok(!pin.boundingBox.intersectsBox(cup.boundingBox));
});

test('rough blocks have flat bedding planes and outward-facing cut stone faces',()=>{
  for(const seed of [107,108,109,110,111,214,215,218]){
    const upper=seed>=214,w=upper?.442:.476,d=upper?.604:.64,h=upper?.336:.37;
    const g=quarryBlank(w,h,d,0,0,0,seed);
    g.computeBoundingBox();
    const {position,normal}=g.attributes;
    let top=0,bottom=0;
    const v=new Vector3(),n=new Vector3();
    for(let i=0;i<position.count;i+=3){
      v.fromBufferAttribute(position,i);
      n.fromBufferAttribute(normal,i);
      assert.ok(v.dot(n)>0,'inverted face '+seed+' '+i);
      if(n.y>.99999){assert.ok(Math.abs(v.y-h/2)<.000001);top++}
      if(n.y<-.99999){assert.ok(Math.abs(v.y+h/2)<.000001);bottom++}
    }
    assert.equal(top,24);assert.equal(bottom,24);
    assert.ok(g.boundingBox.min.x>=-w/2&&g.boundingBox.max.x<=w/2);
    assert.ok(g.boundingBox.min.z>=-d/2&&g.boundingBox.max.z<=d/2);
  }
});

test('all eight rooms have a finite study lens and a focal point inside the shell',()=>{
  for(const spec of HERO_ENTERABLE_BUILDINGS){
    const {eye,aim,vfov,focus}=roomDetail(spec);
    for(const [x,y,z] of [eye,aim])assert.ok(Math.abs(x)<spec.w/2&&Math.abs(z)<spec.d/2&&y>0);
    assert.ok(vfov>=30&&vfov<60);
    assert.ok(focus>.75&&focus<3);
  }
});
