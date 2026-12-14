import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,PerspectiveCamera,Sphere,Vector3} from 'three';
import {roomVisibility} from '../src/core/gl-rooms.js';

function make(angle=0,shift=0){
  const root={position:new Vector3(shift,0,shift)};
  const spec={x:232,z:29,w:10,d:10,h:5,rotY:angle};
  const shell={openings:{left:[],right:[{z:0,w:1,sill:2,h:1}],inset:.2}};
  const pass=roomVisibility([{spec,floorY:97,shell}],root);
  const world=new Matrix4().makeRotationY(angle).setPosition(spec.x+shift,97,spec.z+shift);
  const camera=new PerspectiveCamera(55,1.78,.12,20000);
  const move=(x,y,z)=>{
    camera.position.set(x,y,z).applyMatrix4(world);
    camera.updateMatrixWorld();
    return pass.begin(camera);
  };
  const hidden=(x,y,z,r=.05)=>pass.occluded(new Sphere(new Vector3(x,y,z),r),world);
  return {move,hidden};
}

test('back wall and masonry occlude while windows, entrance, roof and room stay visible',()=>{
  for(const [angle,origin] of [[0,0],[1.87,-512],[-.482,1024]]){
    const {move,hidden}=make(angle,origin);
    assert.equal(move(0,1.5,2),true);
    assert.ok(hidden(0,1.5,-40,4));
    assert.ok(hidden(-48,11.5,-18));
    assert.equal(hidden(48,11.5,-18),false);
    assert.equal(hidden(48,5,-18,2.5),false);
    assert.equal(hidden(0,40,-19),false);
    assert.equal(hidden(0,1,20),false);
    assert.equal(hidden(1,2,-3.9),false);
    assert.equal(hidden(0,1.5,-6,1.5),false);
    assert.equal(move(0,1.5,5.7),true);
    assert.ok(hidden(0,1,-45,3));
    assert.equal(hidden(30,1,4),false);
    assert.equal(hidden(0,1.5,5.15),false);
    assert.equal(move(5,1.5,0),false);
    assert.equal(move(0,1.5,9),false);
  }
});

test('all rays through a side opening survive, including grazing rays at a landing',()=>{
  const {move,hidden}=make(1.2,-512);
  for(const x of [-2,0,3])for(const z of [.3,2,5.8]){
    move(x,1.63,z);
    for(const y of [2,2.5,3])for(const u of [-.5,0,.5])for(const t of [1.1,5,180]){
      assert.equal(hidden(x+(4.8-x)*t,1.63+(y-1.63)*t,z+(u-z)*t),false);
    }
  }
});
