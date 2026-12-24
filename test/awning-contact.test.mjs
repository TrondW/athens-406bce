import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,MathUtils,Ray,Triangle,Vector3} from 'three';
import {merchantFrame,merchantRoof,stripedStand,districtStand} from '../src/city/market-frames.js';
import {stallBearings,stripedStalls} from '../src/city/market-pitches.js';
import {floristShade} from '../src/city/flower-dressing.js';
import {festivalStand,festivalStalls} from '../src/arch/festival-stalls.js';

// Looking down at the cloth misses the side of the hem sliding through
// the timber. Test triangle edges in both directions at each bearing.
const ray=new Ray(),hit=new Vector3();
function edge(a,b,other){
  ray.origin.copy(a);
  ray.direction.subVectors(b,a).normalize();
  return ray.intersectTriangle(other.a,other.b,other.c,false,hit)&&
    hit.distanceToSquared(a)<=b.distanceToSquared(a);
}
const crosses=({a,b,c},t)=>edge(a,b,t)||edge(b,c,t)||edge(c,a,t);
function faces({attributes,index}){
  const at=i=>index?index.getX(i):i;
  const result=[];
  for(let i=0;i<(index??attributes.position).count;i+=3){
    const t=new Triangle().setFromAttributeAndIndices(attributes.position,at(i),at(i+1),at(i+2));
    result.push({t,bounds:new Box3().setFromPoints([t.a,t.b,t.c])});
  }
  return result;
}

// The movement is that of potterShade in gl-finish-shader.js, with some to spare
// in the belly. The hem swings on its own chart and stays put at the corners.
function check(label,parts,cloth){
  assert.ok(cloth.attributes.selvage,label+' carries threads and wind');
  const wood=parts.flatMap(faces);
  for(const gust of [-.068,0,.068]){
    const shade=cloth.clone(),{position:p,uv,selvage}=shade.attributes,breeze=Math.sign(gust);
    for(let j=0;j<p.count;j++){
      const span=Math.sin(Math.PI*uv.getX(j))*Math.sin(Math.PI*uv.getY(j));
      const fall=selvage.getX(j),pull=(Math.max(0,fall-.3)*1.43)**2*Math.sin(Math.PI*selvage.getY(j));
      const end=Math.abs(uv.getX(j)-selvage.getY(j))<.0001,out=pull*.024*(1+breeze);
      p.setXYZ(j,p.getX(j)+(end?0:out*Math.sign(uv.getX(j)-.5)),
        p.getY(j)+(fall?-pull*.014*(1+breeze):gust*MathUtils.smoothstep(span,.16,1)),
        p.getZ(j)+(end?out*Math.sign(uv.getY(j)-.5):0));
    }
    const linen=faces(shade);
    shade.computeBoundingBox();
    for(const a of wood){
      if(!a.bounds.intersectsBox(shade.boundingBox))continue;
      for(const b of linen){
        if(a.bounds.intersectsBox(b.bounds)&&(crosses(a.t,b.t)||crosses(b.t,a.t)))
          assert.fail(label+' cuts the linen at '+hit.toArray()+' in gust '+gust);
      }
    }
  }
}

test('the merchant canopies and florist linen clear the full frame even as the hems lift',()=>{
  for(const type of stallBearings.keys())check('market '+type,merchantFrame(type),merchantRoof(type));
  check('florist',merchantFrame('florist'),floristShade());
});

test('neither the drape nor its loose hem crosses a festival beam',()=>{
  for(const [i,site] of festivalStalls.entries()){
    const {frame,cloth}=festivalStand(()=>0,site,i);
    check('theatre '+i,[frame],cloth);
  }
});

test('the narrow district canopy and the striped shop awnings clear their crossbars',()=>{
  const {frame,canopy}=districtStand();
  check('district',[frame],canopy);
  for(const [i,stall] of stripedStalls.entries()){
    const {frame,canopy}=stripedStand(stall);
    check('striped '+i,[frame],canopy);
  }
});
