import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MeshStandardMaterial,Triangle,Vector3} from 'three';
import {vitex,vitexMaterial} from '../src/world/vitex.js';

const seeds=['vitex/0','vitex/1','vitex/2','vitex/river'];
const stems=seeds.map(vitex);
test('river and meadow chaste trees use repeatable, distinct low-cost forms',()=>{
  const shapes=new Set();
  for(const [i,g] of stems.entries()){
    const repeat=vitex(seeds[i]);
    for(const [name,attr] of Object.entries(g.attributes)){
      assert.deepEqual(attr.array,repeat.attributes[name].array);
      assert.ok(attr.array.every(Number.isFinite));
    }
    assert.deepEqual(g.index.array,repeat.index.array);
    assert.ok(g.index.count<3000);
    g.computeBoundingBox();
    shapes.add(g.boundingBox.max.y);
    assert.ok(g.boundingBox.max.y>.89&&g.boundingBox.max.y<1.3);
  }
  assert.equal(shapes.size,4);
  const cost=stems.slice(0,3).reduce((total,g,i)=>total+[8,8,12][i]*g.index.count/3,0);
  assert.ok(cost<24000);
});

// Welding by exact position is stricter than testing proximity. A seam
// shared this way stays together under the position-only wind transform.
test('every blade and floret has a path to soil and consistent face normals',()=>{
  const tri=new Triangle(),face=new Vector3(),corner=new Vector3();
  for(const [model,g] of stems.entries()){
    // Extreme proportions from the two banks and the meadow. Uniform
    // size and rigid rotation cannot change the sign of the dot product.
    const scales=model===3?[[1,.87,1],[1,1.34,1]]:
      [[1.14,.53,.68],[1.31,.71,.91],[.74,.99,.68],[.91,1.23,.91]];
    const {position,normal,uv}=g.attributes,ids=g.index.array;
    const edges=new Map(),roots=new Set(),leaflets=new Map(),heads=new Set();
    const points=Array.from({length:position.count},(_,i)=>{
      const p=new Vector3().fromBufferAttribute(position,i);
      const key=p.toArray().join(',');
      if(p.y<0)roots.add(key);
      if(uv.getX(i)===.25&&uv.getY(i)<.04)
        leaflets.set(key,(leaflets.get(key)??0)+1);
      if(uv.getX(i)>.5&&uv.getY(i)<.04)heads.add(key);
      return key;
    });
    assert.ok(roots.size>12);
    assert.ok(leaflets.size>=24);
    for(const count of leaflets.values())assert.equal(count,5,'incomplete palm');
    assert.ok(heads.size>=36);
    for(let i=0;i<ids.length;i+=3){
      tri.setFromAttributeAndIndices(position,ids[i],ids[i+1],ids[i+2]);
      assert.ok(tri.getArea()>1e-7);
      tri.getNormal(face);
      for(let k=0;k<3;k++){
        const a=ids[i+k],b=ids[i+(k+1)%3];
        corner.fromBufferAttribute(normal,a);
        assert.ok(Math.abs(corner.length()-1)<1e-5);
        assert.ok(corner.dot(face)>0);
        corner.multiply(face);
        for(const [x,y,z] of scales)
          assert.ok(corner.x/x**2+corner.y/y**2+corner.z/z**2>0);
        if(!edges.has(points[a]))edges.set(points[a],[]);
        edges.get(points[a]).push(points[b]);
      }
    }
    for(const key of roots)for(const next of edges.get(key))roots.add(next);
    assert.equal(roots.size,edges.size,'disconnected stem or inflorescence');
  }
});

test('only Vitex uses its shared cutout map and the sockets remain opaque',()=>{
  const meadow=new MeshStandardMaterial({vertexColors:true});
  meadow.userData.groundFlora=true;
  const a=vitexMaterial(meadow),b=vitexMaterial(meadow);
  assert.equal(meadow.map,null);
  assert.equal(meadow.alphaTest,0);
  assert.equal(a.map,b.map);
  assert.ok(a.userData.groundFlora&&a.vertexColors&&a.map.generateMipmaps);
  const {data,width}=a.map.image;
  const covered=(x,y)=>data[4*(y*width+x)+3]>255*a.alphaTest;
  // Follow a continuous opaque path along the curved midrib.
  let x=64;
  for(let y=6;y<248;y++){
    const row=[];
    for(let i=0;i<128;i++)if(covered(i,y))row.push(i);
    assert.ok(row.some(i=>Math.abs(i-x)<=1),'broken midrib');
    x=row[Math.floor(row.length/2)];
  }
  for(let y=6;y<96;y++)assert.ok(covered(192,y),'broken flower spray');
  for(const centre of [64,192]){
    for(const size of [8,16,32,64,128]){
      let alpha=0;
      // At the UV centre above a clamped texture edge, equal weights
      // sample the two neighbours in the coarsest split mip levels.
      const w=Math.min(2*size,128);
      for(let y=0;y<size;y++)for(let x=centre-w/2;x<centre+w/2;x++)
        alpha+=data[4*(y*width+x)+3]/255;
      assert.ok(alpha/(size*w)>a.alphaTest,'socket vanished at mip '+Math.log2(size));
    }
  }
  assert.ok(covered(192,192)&&!covered(134,105)&&!covered(8,232));
});
