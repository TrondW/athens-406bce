import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three/webgpu';
import {tripodBowl,tripodLeg} from '../src/city/tripod-bronze.js';
import {prizeParts} from '../src/city/athens_roads.js';

const down=new Vector3(0,-1,0);
const ray=new Raycaster();
function distance(mesh,start,dir){
  ray.set(start,dir);
  const hit=ray.intersectObject(mesh,false)[0];
  assert.ok(hit,'missing front face');
  return hit.distance;
}

test('bronze prizes have a continuous exterior, an open lip and a hollow inside',()=>{
  for(const detail of [false,true]){
    const mesh=new Mesh(tripodBowl(detail),new MeshBasicMaterial());
    const {geometry:g}=mesh;
    assert.ok(g.index.count/3<=(detail?4800:1200));
    assert.ok(tripodLeg(detail).index.count/3<=(detail?480:96));
    // A two-sided material would conceal an inside-out dome in a still.
    // Probe the underside and the inside with back-face culling on.
    const below=distance(mesh,new Vector3(.035,0,.02),new Vector3(0,1,0));
    const floor=2-distance(mesh,new Vector3(.035,2,.02),down);
    assert.ok(below>.85&&below<.88&&floor-below>.03&&floor-below<.05);
    const outside=new Vector3(),inward=new Vector3();
    for(let i=0;i<72;i++){
      const a=(i+.17)*Math.PI/36;
      outside.set(Math.sin(a),0,Math.cos(a));
      inward.copy(outside).negate();
      const outer=1-distance(mesh,outside.setY(1.27),inward);
      const inner=distance(mesh,new Vector3(0,1.27,0),inward.negate());
      assert.ok(outer>.55&&outer<.62&&inner>.51&&inner<.56);
      assert.ok(outer-inner>.012&&outer-inner<.075);
    }
    const p=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<p.count;i++)assert.ok(Math.abs(outside.fromBufferAttribute(n,i).length()-1)<1e-5);
  }
});

test('the dedication carries a bronze bowl with three complete handles above the rim',()=>{
  const [, ,bronze,gold]=prizeParts();
  bronze.computeBoundingBox();
  const lip=bronze.boundingBox.max.y;
  assert.ok(Math.abs(lip-(2.74+.92*1.527))<1e-5);
  const handles=new Set(),p=gold.attributes.position;
  for(let i=0;i<p.count;i++){
    if(p.getY(i)<lip+.25)continue;
    handles.add(Math.round((Math.atan2(p.getZ(i),p.getX(i))-.35)*1.5/Math.PI));
  }
  assert.equal(handles.size,3);
});

test('the painted ware has a single tangent plane at duplicated glaze and grip seams',async()=>{
  const {offeringForms}=await import('../src/living/offerings.js');
  const {position:p,normal:n}=offeringForms(()=>.012).attributes;
  const positions=new Map();
  const v=new Vector3();
  let seams=0;
  for(let i=0;i<p.count;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i)].join(',');
    const first=positions.get(key);
    if(first===undefined)positions.set(key,i);
    else{
      const a=v.fromBufferAttribute(n,i),b=new Vector3().fromBufferAttribute(n,first);
      assert.ok(a.dot(b)>.9999,'broken highlight at '+key);
      seams++;
    }
  }
  assert.ok(seams>500);
});
