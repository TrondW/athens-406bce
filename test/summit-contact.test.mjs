import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,BoxGeometry,Mesh,InstancedMesh,Matrix4} from 'three';
import {courtBounds,summitContact} from '../src/world/summit-contact.js';
import {acropolisDecree} from '../src/world/acropolis-decree.js';

test('low courses and instanced pedestals shade their rotated footprints and leave open ground clear',()=>{
  const court=new Group();
  const object=new Mesh(new BoxGeometry(3.4,.35,.56));
  object.rotation.y=Math.PI/4;
  object.position.set(-60,80.17,-14);
  court.add(object,acropolisDecree(undefined,()=>80));
  const pieces=new InstancedMesh(new BoxGeometry(1,.6,1),undefined,2);
  pieces.setMatrixAt(0,new Matrix4().makeTranslation(-58,80.3,-20));
  pieces.setMatrixAt(1,new Matrix4().makeTranslation(-53,83.3,-20));
  court.add(pieces);
  const {data,width,height}=summitContact(court,()=>80).image;
  const sample=(x,z)=>data[Math.floor((z-courtBounds.z)/courtBounds.depth*height)*width+
    Math.floor((x-courtBounds.x)/courtBounds.width*width)];
  assert.ok(sample(-60,-14)>160);
  assert.ok(sample(-61,-13)>100);
  assert.ok(sample(-61,-15)<10,'Corners outside the turned base should remain clear');
  assert.ok(sample(-58,-20)>170);
  assert.equal(sample(-53,-20),0,'No dark patch beneath a floating object');
  assert.ok(sample(-68,-18)>95,'The real inscription has contact');
  assert.ok(sample(-68,-17.49)>20);
  assert.equal(sample(-68,-16),0);
  assert.equal(data[0],0);
});
