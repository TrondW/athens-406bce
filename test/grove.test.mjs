import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3,CylinderGeometry} from 'three/webgpu';
import {distantTrunk,secondaryBark} from '../src/world/tree-roots.js';
import {shelter,groveTexture} from '../src/world/grove-contact.js';

// Bounds measured from the six paired GLB accessors, in metres. The
// texture assets are optional in a fresh checkout.
const crowns={
  'attica-stone-pines':[[-5.65,6.71,-6.55],[7.45,10.26,6.82]],
  'attica-planes-a':[[-3.07,4.5,-3.92],[4.25,10.25,8.24]],
  'attica-planes-b':[[-4.1,3.91,-4.99],[5.06,9.29,1.93]],
  'attica-olives-searsia':[[-2.64,1.53,-3.18],[3.08,5.34,2.99]],
  'attica-olives-island':[[-3.34,1.82,-2.07],[3.67,5.68,4.87]],
  'attica-cypresses':[[-.87,.68,-.88],[.83,12.89,.97]],
};

test('distant branches reach each actual canopy, with outward-facing bark and centred roots',()=>{
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),n=new Vector3();
  let total=0;
  const bark={min:{y:-1.25}};
  for(const [name,[min,max]] of Object.entries(crowns)){
    const crown=new Box3(new Vector3(...min),new Vector3(...max));
    const g=distantTrunk(bark,crown,name);
    const {position,normal,uv}=g.attributes;
    assert.equal(position.count,normal.count);
    assert.equal(position.count,uv.count);
    assert.ok(g.boundingBox.min.y<-.8);
    assert.ok(g.boundingBox.max.y>crown.min.y+.3*(crown.max.y-crown.min.y),name);
    const indices=g.index.array;
    total+=indices.length/3;
    for(let i=0;i<indices.length;i+=3){
      a.fromBufferAttribute(position,indices[i]);
      b.fromBufferAttribute(position,indices[i+1]);
      c.fromBufferAttribute(position,indices[i+2]);
      n.fromBufferAttribute(normal,indices[i]);
      assert.ok(b.sub(a).cross(c.sub(a)).dot(n)>0,name+' reversed bark face');
    }
    for(let i=0;i<position.count;i++){
      a.fromBufferAttribute(position,i);
      if(a.y<0)assert.ok(Math.hypot(a.x,a.z)<.58,name+' displaced trunk');
      if(a.y>crown.min.y)assert.ok(crown.containsPoint(a),name+' exposed branch');
    }
  }
  assert.ok(total<=180,'keep all six distant trunks within budget');
});

test('plant shelter follows ENU coordinates, fades to open soil and limits overlap on shaded ground',()=>{
  const pixels=new Uint8Array(32*32);
  const tree={x:3.5,z:-4.5,sx:1,sz:1,yaw:0};
  const make=spots=>shelter(pixels,32,32,spots);
  make([[[tree],5,1]]);
  const p=11*32+19;
  assert.equal(pixels[p],255);
  assert.ok(pixels[p+1]>pixels[p+2]&&pixels[p+2]>pixels[p+4]);
  assert.equal(pixels[p+5],0);
  assert.ok(pixels[p+3]>pixels[p+3*32]);
  const previous=pixels.slice();
  make([[[tree,tree],5,1],[[tree],3,.54]]);
  assert.deepEqual(previous,pixels);
  make([[[tree],5,.61]]);
  assert.ok(pixels[p]>140&&pixels[p]<165);
  make([[[{...tree,x:-16}],5,1]]);
  assert.equal(pixels[p],0);
  for(let i=0;i<32;i++)assert.equal(pixels[i*32],0);
  const map=groveTexture();
  assert.ok(map.generateMipmaps&&!map.flipY);
  assert.ok(map.image.data.length<=10*1024*1024);
});

test('secondary bark keeps the flare, original shading and silhouette bounds without modifying the source', async()=>{
  const source=new CylinderGeometry(.11,.51,7,40,28,true);
  source.translate(0,2.5,0);
  source.computeBoundingSphere();
  const initial=source.index.array.slice();
  const result=await secondaryBark(source);
  assert.ok(result.index.count<initial.length*.75);
  assert.deepEqual(source.index.array,initial);
  assert.ok(result.boundingSphere.equals(source.boundingSphere));
  assert.ok(result.boundingBox.equals(source.boundingBox));
  for(const name of ['position','normal','uv'])assert.equal(result.attributes[name],source.attributes[name]);
  const used=new Set(result.index.array);
  const pos=source.attributes.position;
  for(const i of used)assert.ok(i<pos.count);
  for(const i of initial)if(pos.getY(i)<=1.5)assert.ok(used.has(i));
  const small=new CylinderGeometry(.1,.3,3,12);
  assert.equal(await secondaryBark(small),small);
});
