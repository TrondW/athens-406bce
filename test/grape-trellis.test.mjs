import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Mesh,Raycaster} from 'three';
import {grapeTrellis,festivalArbors} from '../src/arch/grape-trellis.js';
import {arborFruit} from '../src/arch/dionysos-court.js';
import {stallBearings,marketPitches} from '../src/city/market-pitches.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';

test('each folded vine sprig begins on a woody stem and leaves the aisle clear',()=>{
  const {frame,foliage}=grapeTrellis(),wood=frame.attributes.position;
  const {position:p,uv,color,normal}=foliage.attributes;
  assert.ok(p.count>380*9&&p.count%9===0);
  for(const attr of [uv,color,normal])assert.equal(attr.count,p.count);
  assert.ok(normal.array.every(Number.isFinite));
  assert.deepEqual(p.array,grapeTrellis().foliage.attributes.position.array);
  assert.ok((frame.index.count+foliage.index.count)/3<6600);
  const a=new Vector3(),b=new Vector3();
  let low=0,high=0;
  for(let i=0;i<p.count;i+=9){
    // The texture's stalk is at the centre of the lower edge. There
    // must be a cane surface within one stem radius of that point.
    assert.equal(uv.getX(i+1),.5);
    assert.equal(uv.getY(i+1),0);
    a.fromBufferAttribute(p,i+1);
    let nearest=Infinity;
    for(let j=0;j<wood.count;j++)nearest=Math.min(nearest,a.distanceToSquared(b.fromBufferAttribute(wood,j)));
    assert.ok(nearest<.036**2,'detached leaf at '+a.toArray());
    const bend=p.getY(i+4)-.5*(p.getY(i+3)+p.getY(i+5));
    assert.ok(bend>.011);
    assert.ok(color.getY(i+7)>color.getY(i+1));
    for(let k=i;k<i+9;k++){
      if(Math.abs(p.getX(k))<1.81)assert.ok(p.getY(k)>2.47);
      if(p.getY(k)<3)low++;
      if(p.getY(k)>3.65)high++;
    }
  }
  assert.ok(low>300&&high>70);
});

test('all four timber posts and all seven rafters retain the shared terrace footprint',()=>{
  const {frame}=grapeTrellis(),mesh=new Mesh(frame);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  function near(x,z,y){
    ray.ray.origin.set(x,4,z);
    return ray.intersectObject(mesh).some(hit=>Math.abs(hit.point.y-y)<1e-5);
  }
  for(const x of [-2.5,2.5])for(const z of [-1.7,1.7])assert.ok(near(x,z,3.25));
  for(let j=-3;j<=3;j++)assert.ok(near(.8*j,0,3.36));
  assert.equal(near(.4,0,3.36),false);
  mesh.material.dispose();
});

test('the festival trellis has nine rafters carrying all sixteen bunches and attached shoots',()=>{
  const {frame,foliage}=grapeTrellis({festival:true});
  const wood=new Mesh(frame),w=frame.attributes.position,p=foliage.attributes.position;
  assert.ok(p.count>570*9&&p.count%9===0);
  assert.ok((frame.index.count+foliage.index.count)/3<9200);
  const a=new Vector3(),b=new Vector3();
  for(let i=0;i<p.count;i+=9){
    a.fromBufferAttribute(p,i+1);
    let distance=Infinity;
    for(let k=0;k<w.count;k++)distance=Math.min(distance,a.distanceToSquared(b.fromBufferAttribute(w,k)));
    assert.ok(distance<.036**2);
    for(let k=i;k<i+9;k++)
      if(Math.abs(p.getX(k))<2.05)assert.ok(p.getY(k)>2.35);
  }
  const ray=new Raycaster(new Vector3(),new Vector3(0,1,0),0,.14);
  for(let j=-4;j<=4;j++){
    ray.ray.origin.set(j*.7,3.16,.33);
    assert.ok(Math.abs(ray.intersectObject(wood)[0].point.y-3.22)<.001);
  }
  const grapes=arborFruit().attributes.position;
  let stalks=0;
  for(let j=0;j<grapes.count;j++){
    if(grapes.getY(j)<3.279)continue;
    stalks++;
    ray.ray.origin.set(grapes.getX(j),3.16,grapes.getZ(j));
    assert.ok(ray.intersectObject(wood).some(h=>Math.abs(h.point.y-3.22)<.001));
  }
  assert.equal(stalks,16*6);
});

test('each festival arbor clears the merchant roofs and the temple podium',()=>{
  const {enu:[x,z],W,L,bearingDeg}=MONUMENTS_406BCE.dionysus_sanctuary;
  const obstacles=[[x,z,bearingToRotY(bearingDeg),W/2+1,L/2+1]];
  for(const {x,z,rotY,type} of marketPitches().stalls){
    const [w,d]=stallBearings[type];
    if(x>0)obstacles.push([x,z,rotY,w*.5+.24,d*.5+.24]);
  }
  assert.equal(festivalArbors.length,6);
  for(const {x,z,ry,span=1} of festivalArbors){
    for(const [cx,cz,r,w,d] of obstacles){
      const u=cx-x,v=cz-z,c=Math.abs(Math.cos(r-ry)),s=Math.abs(Math.sin(r-ry));
      const a=3.45*span,b=2.50*span;
      const gap=Math.max(
        Math.abs(u*Math.cos(ry)-v*Math.sin(ry))-a-w*c-d*s,
        Math.abs(u*Math.sin(ry)+v*Math.cos(ry))-b-w*s-d*c,
        Math.abs(u*Math.cos(r)-v*Math.sin(r))-w-a*c-b*s,
        Math.abs(u*Math.sin(r)+v*Math.cos(r))-d-a*s-b*c,
      );
      assert.ok(gap>.18,'arbor at '+[x,z]+' near '+[cx,cz]);
    }
  }
});
