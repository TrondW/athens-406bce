import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Triangle,SRGBColorSpace} from 'three';
import {hardRush,loosestrife,spikeMap} from '../src/world/bank-herbs.js';

test('bank templates repeat exactly and keep all facets within the reserved patch',()=>{
  for(const [make,radius] of [[hardRush,.57],[loosestrife,.44]]){
    const g=make(),p=g.attributes.position;
    assert.deepEqual(p.array,make().attributes.position.array);
    const at=i=>new Vector3().fromBufferAttribute(p,g.index.getX(i));
    for(let i=0;i<g.index.count;i+=3){
      const face=new Triangle(at(i),at(i+1),at(i+2));
      assert.ok(face.getArea()>1e-8);
      for(const v of [face.a,face.b,face.c])assert.ok(Math.hypot(v.x,v.z)<radius);
    }
  }
});

test('rushes have narrow closed sections with fruiting branches sharing a stem vertex',()=>{
  const g=hardRush(),p=g.attributes.position,links=new Map();
  for(const i of g.index.array)links.set(i,(links.get(i)||0)+1);
  const roots=[...links.keys()].filter(i=>p.getY(i)<0);
  assert.equal(roots.length,24);
  for(const i of roots){
    const close=roots.filter(j=>Math.hypot(p.getX(i)-p.getX(j),p.getZ(i)-p.getZ(j))<.011);
    assert.equal(close.length,3);
  }
  assert.equal([...links].filter(([i,n])=>p.getY(i)>0&&n>=8).length,3);
  assert.equal(g.attributes.uv,undefined);
});

test('loosestrife has paired leaves and two uninterrupted stem axes in the flower atlas',()=>{
  const {position:p,uv}=loosestrife().attributes;
  const levels=new Map();
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    if(y<=0||uv.getX(i)!==.5)continue;
    if(Math.abs(Math.abs(p.getX(i))-(.029+.113*y))<1e-6&&Math.abs(p.getZ(i)-.052*y)<1e-6)
      levels.set(y,(levels.get(y)||0)+1);
  }
  assert.equal(levels.size,20);
  assert.ok([...levels.values()].every(n=>n===2));
  const map=spikeMap(),{data,width}=map.image;
  assert.equal(map.colorSpace,SRGBColorSpace);
  assert.deepEqual(data,spikeMap().image.data);
  for(const x of [96,416]){
    for(let y=0;y<488;y++)assert.equal(data[(y*width+x)*4+3],255);
    assert.equal(data[(256*width+x-95)*4+3],0);
  }
  assert.deepEqual([...data.slice((256*width+256)*4,(256*width+256)*4+4)],[255,255,255,255]);
});
