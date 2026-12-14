import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3, Ray, Vector3} from 'three/webgpu';
import {tailor} from '../src/living/drape.js';

// Include both the front and reverse. A foreground view can hide the
// sleeve passing through the back of the mantle. Ignore separate pins
// because the shanks are meant to pierce the weave.
test('the blue mantle clears the linen on both sides of Damon’s shoulder',()=>{
  const cloth=tailor('hero_demosthenes');
  const {position,color}=cloth.attributes;
  const indices=cloth.index.array;
  const area=new Box3(new Vector3(.033,1.36,-.24),new Vector3(.24,1.56,.22));
  const layers=[[],[]];
  const vertex=i=>new Vector3().fromBufferAttribute(position,i);
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i];
    if(color.getZ(a)>4.5)continue;
    const points=[vertex(a),vertex(indices[i+1]),vertex(indices[i+2])];
    const bounds=new Box3().setFromPoints(points);
    if(area.intersectsBox(bounds))layers[color.getY(a)].push({points,bounds});
  }
  assert.ok(layers.every(layer=>layer.length>1000));
  const ray=new Ray(), hit=new Vector3();
  function crossing(tri,other){
    for(let i=0;i<3;i++){
      const a=tri[i], b=tri[(i+1)%3];
      ray.origin.copy(a);
      ray.direction.subVectors(b,a).normalize();
      if(ray.intersectTriangle(other[0],other[1],other[2],false,hit)&&
        hit.distanceToSquared(a)<=b.distanceToSquared(a)&&area.containsPoint(hit))return true;
    }
    return false;
  }
  const byX=(a,b)=>a.bounds.min.x-b.bounds.min.x;
  const [linen,mantle]=layers.map(layer=>layer.sort(byX));
  for(const a of linen)for(const b of mantle){
    if(b.bounds.min.x>a.bounds.max.x)break;
    if(!a.bounds.intersectsBox(b.bounds))continue;
    if(crossing(a.points,b.points)||crossing(b.points,a.points))
      assert.fail('Intersecting cloth at '+hit.toArray().map(x=>x.toFixed(4)).join(', '));
  }
});
