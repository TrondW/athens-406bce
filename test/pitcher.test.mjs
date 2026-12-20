import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {Box3,BufferGeometry,Float32BufferAttribute,Ray,Triangle,Vector3} from 'three/webgpu';
import {fittedPitcher} from '../src/living/pitcher.js';
import {crc32} from '../src/living/portrait.js';
import {standingParts} from '../pipeline/standing-detail.mjs';

function triangles(g){
  const points=Array.from({length:g.attributes.position.count},(_,i)=>
    new Vector3().fromBufferAttribute(g.attributes.position,i));
  const result=[];
  for(let i=0;i<g.index.count;i+=3){
    const f=[0,1,2].map(j=>points[g.index.getX(i+j)]);
    result.push({tri:new Triangle(...f),bounds:new Box3().setFromPoints(f)});
  }
  return result;
}

test('the bronze pitcher has a closed foot, an unobstructed mouth and separate fixed ornaments',()=>{
  const upper=[-.03,1.31,0, -.04,1.32,0, -.05,1.31,0];
  const source=new BufferGeometry().setIndex([0,1,2,3,4,5]);
  source.setAttribute('position',new Float32BufferAttribute([...upper,0,.8,0,.12,.8,0,0,.87,0],3));
  source.setAttribute('uv',new Float32BufferAttribute(new Float32Array(12),2));
  source.computeVertexNormals();
  const g=fittedPitcher(source);
  const {position,normal,uv,color}=g.attributes;
  assert.deepEqual(position.array.slice(-9),Float32Array.from(upper));
  for(const attr of [normal,uv,color])assert.equal(attr.count,position.count);
  const edges=new Map();
  const bore=new Ray(new Vector3(-.108,1.2,.422),new Vector3(0,-1,0));
  const hit=new Vector3();
  let bottom=false;
  for(const [i,{tri,bounds}] of triangles(g).entries()){
    if(bounds.min.y>1.22)continue;
    assert.ok(bounds.max.y<1.22);
    assert.ok(tri.getArea()>1e-9);
    if(bore.intersectTriangle(tri.a,tri.b,tri.c,false,hit)){
      assert.ok(hit.y<.787,'handle blocks the pouring channel');
      bottom=true;
    }
    for(let j=0;j<3;j++){
      const a=g.index.getX(i*3+j),b=g.index.getX(i*3+(j+1)%3);
      const key=Math.min(a,b)*position.count+Math.max(a,b);
      edges.set(key,(edges.get(key)??0)+(a<b?1:-1));
      assert.ok(Math.abs(new Vector3().fromBufferAttribute(normal,a).length()-1)<1e-5);
    }
  }
  assert.ok(bottom&&edges.size>0);
  assert.ok([...edges.values()].every(n=>n===0),'open edge or inconsistent winding');
});

const scan=new URL('../external_assets/scans/citizens/hero_woman_hebe.glb',import.meta.url);
test('Myrto’s thumb and all four curled pads touch the handle without passing through it',
  {skip:!existsSync(scan)&&'Local actor scan unavailable'},()=>{
  const data=name=>Uint8Array.from(readFileSync(new URL('../src/data/myrto_'+name+'.bin',import.meta.url))).buffer;
  const contact=data('contact'),grip=data('hand');
  const parts=standingParts('hero_woman_hebe',{contact,grip});
  const skin=parts.find(s=>s.slotName==='mat_skin').geometry;
  assert.equal(crc32(skin.attributes.position),new DataView(contact).getUint32(4,true));
  const bronze=parts.find(s=>s.slotName==='mat_prop_bronze').geometry;
  const metal=triangles(bronze).filter(f=>f.bounds.max.y<1.22);
  const volume=new Box3();
  for(const f of metal)volume.union(f.bounds);
  const fingers=triangles(skin).filter(f=>volume.intersectsBox(f.bounds));
  const ray=new Ray(),point=new Vector3();
  function crosses(a,b){
    for(const [start,end] of [[a.a,a.b],[a.b,a.c],[a.c,a.a]]){
      ray.origin.copy(start);
      ray.direction.subVectors(end,start);
      if(ray.intersectTriangle(b.a,b.b,b.c,false,point)&&
         point.distanceToSquared(start)<=ray.direction.lengthSq())return true;
    }
    return false;
  }
  const heights=[.965,.981,.998,1.015,1.047];
  const nearest=heights.map(()=>Infinity);
  for(const {tri,bounds} of fingers){
    const broad=bounds.clone().expandByScalar(.001);
    for(const face of metal){
      if(!broad.intersectsBox(face.bounds))continue;
      if(bounds.intersectsBox(face.bounds))
        assert.ok(!crosses(tri,face.tri)&&!crosses(face.tri,tri),'metal cuts the grip');
      for(const v of [tri.a,tri.b,tri.c]){
        const i=heights.findIndex(y=>Math.abs(v.y-y)<.008);
        if(i>=0)nearest[i]=Math.min(nearest[i],face.tri.closestPointToPoint(v,point).distanceTo(v));
      }
    }
  }
  for(const gap of nearest)assert.ok(gap<.0006,'finger gap '+gap);
});
