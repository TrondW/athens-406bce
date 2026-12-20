import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {paintersCup,paintersBrushes} from '../src/streaming/painter-bench.js';

const span=g=>new Box3().setFromBufferAttribute(g.attributes.position);
const both=new MeshBasicMaterial({side:DoubleSide});

test('the tilted cup and its painted hollow share a rim and the foot is supported across its width',()=>{
  const {chuck,body,tondo,handles}=paintersCup(0,0,0);
  const clay=new Mesh(chuck,both),wall=new Mesh(body,both);
  const cast=(x,z,obj)=>new Raycaster(new Vector3(x,-1,z),new Vector3(0,1,0)).intersectObject(obj);
  for(const handle of handles)assert.ok(span(handle).intersectsBox(span(body)));
  assert.equal(span(chuck).min.y,0);
  for(let i=0;i<=32;i++){
    const a=i*Math.PI/16,x=.041*Math.cos(a),z=.041*Math.sin(a);
    const support=cast(x,z,clay).at(-1).point,foot=cast(x,z,wall)[0].point;
    assert.ok(support.distanceTo(foot)<.00001);
    const n=body.parameters.points.length,m=tondo.parameters.points.length;
    const rim=new Vector3().fromBufferAttribute(body.attributes.position,(i+1)*n-1);
    const paint=new Vector3().fromBufferAttribute(tondo.attributes.position,i*m);
    assert.ok(paint.distanceTo(rim)<.00001);
  }
});

test('the six brushes carry their own tips and clear the pigment dishes',()=>{
  const {rinse,brushes}=paintersBrushes(0,0,0);
  assert.equal(brushes.length,6);
  for(const [i,{reed,binding,hair}] of brushes.entries()){
    assert.ok(span(reed).intersectsBox(span(binding)));
    assert.ok(span(binding).intersectsBox(span(hair)));
    if(i<3){
      assert.ok(span(reed).intersectsBox(span(rinse)));
      assert.ok(Math.abs(span(reed).min.y-.018)<.001);
      const p=reed.attributes.position;
      for(let j=0;j<8;j++){
        const a=new Vector3().fromBufferAttribute(p,j),b=new Vector3().fromBufferAttribute(p,j+9);
        const rim=a.lerp(b,(.1-a.y)/(b.y-a.y));
        assert.ok(Math.hypot(rim.x-.16,rim.z-.14)<.0447);
      }
    }else{
      assert.ok(Math.abs(span(reed).min.y)<.0001);
      for(const g of [reed,binding,hair])assert.ok(span(g).min.x>-.16+.068&&span(g).max.z<.32);
    }
  }
});
