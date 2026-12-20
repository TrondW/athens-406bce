import test from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,RGFormat,RepeatWrapping,Vector3} from 'three';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {throwingClay} from '../src/streaming/fired-clay.js';
import {pottersWheel} from '../src/streaming/workshop-craft.js';
import {wheel} from '../src/streaming/workshop-layout.js';

test('slip follows the thrown profile and breaks up the reflection without a metallic coating',()=>{
  const {vase}=pottersWheel(),source=throwingClay();
  const gl=createGLFinishes({pbr:null}).convert(source,new Mesh(vase,source));
  assert.equal(gl.metalness,0);
  assert.equal(gl.roughnessMap,source.roughnessMap);
  assert.equal(gl.bumpMap,source.roughnessMap);
  assert.equal(gl.bumpMap.format,RGFormat);
  assert.equal(gl.bumpMap.wrapS,RepeatWrapping);
  assert.ok(gl.bumpScale>0&&gl.bumpScale<.001);
  const {data,width,height}=gl.bumpMap.image;
  let min=1,max=0,total=0;
  for(let y=0;y<height;y++){
    const s=2*y*width;
    assert.ok(Math.abs(data[s+1]-data[s+2*width-1])<24);
    for(let x=0;x<width;x++){
      const r=gl.roughness*data[s+2*x+1]/255;
      min=Math.min(min,r);max=Math.max(max,r);total+=r;
    }
  }
  assert.ok(min>.22&&min<.29&&max>.48&&max<.57);
  assert.ok(total/(width*height)>.37&&total/(width*height)<.42);
  const {points}=vase.parameters,{uv}=vase.attributes;
  const step=points[1].distanceTo(points[0])/uv.getY(1);
  for(let i=1;i<points.length;i++){
    const dv=uv.getY(i)-uv.getY(i-1);
    assert.ok(Math.abs(dv*step-points[i].distanceTo(points[i-1]))<1e-6);
  }
});

test('throwing lines wrap smoothly and the compressed lip varies by hand',()=>{
  const {vase}=pottersWheel(),{position,normal}=vase.attributes;
  const stride=vase.parameters.points.length,offset=vase.parameters.segments*stride;
  const v=(data,i)=>new Vector3().fromBufferAttribute(data,i);
  for(let i=0;i<stride;i++){
    assert.ok(v(position,i).distanceTo(v(position,i+offset))<.00001);
    assert.ok(v(normal,i).distanceTo(v(normal,i+offset))<.00001);
  }
  const heights=[];
  for(let j=0;j<offset;j+=stride){
    let h=0;
    for(let i=0;i<stride;i++)h=Math.max(h,position.getY(j+i)-wheel.top);
    heights.push(h);
  }
  const variation=Math.max(...heights)-Math.min(...heights);
  assert.ok(variation>.002 && variation<.006);
});

test('slip streaks and broken curls contact the wood without crossing the working edge',()=>{
  const {curls}=pottersWheel();
  for(const chip of curls){
    const p=chip.attributes.position;
    let minY=Infinity,maxY=0;
    for(let i=0;i<p.count;i++){
      const r=Math.hypot(p.getX(i)-wheel.x,p.getZ(i)-wheel.z);
      assert.ok(r<wheel.radius-.075);
      minY=Math.min(minY,p.getY(i));
      maxY=Math.max(maxY,p.getY(i));
    }
    assert.ok(Math.abs(minY-wheel.top)<.0003);
    assert.ok(maxY>wheel.top+.001 && maxY<wheel.top+.02);
  }
});
