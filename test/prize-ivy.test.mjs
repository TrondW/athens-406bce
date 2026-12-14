import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,Raycaster,Vector3} from 'three/webgpu';
import {prizeParts,tripodSites} from '../src/city/athens_roads.js';
import {buildFestival} from '../src/living/festival.js';
import {prizeIvy} from '../src/living/prize-ivy.js';

test('the first historical tripod and its offerings follow the same sloping foundation',()=>{
  const slope=(x,z)=>98-.29*(x-220)+.22*(z-53.5);
  const sites=tripodSites(slope).filter(site=>site.prize);
  assert.equal(sites.length,1);
  const {x,y,z,yaw,shrine}=sites[0];
  assert.ok(!shrine&&Math.hypot(x-220,z-53.5)<.01);
  assert.equal(yaw,3*Math.PI/4);
  assert.equal(y,slope(x+1.15,z-1.15)+.30);
  const ivy=prizeIvy(sites[0]).translate(-x,-y,-z).rotateY(-yaw);
  // Read the real stepped profile, including its lowest moulding.
  const stone=prizeParts().slice(0,2).map(g=>new Mesh(g));
  const down=new Vector3(0,-1,0);
  const level=d=>new Raycaster(new Vector3(-d,.65,0),down).intersectObjects(stone)[0].point.y;
  const [top,middle,foot]=[.81,.91,1.03].map(level);
  const pos=ivy.attributes.position;
  let seated=false,trailed=false;
  for(let i=0;i<pos.count;i++){
    const d=-pos.getX(i),h=pos.getY(i),t=pos.getZ(i);
    assert.ok(d>.78&&d<1.15&&Math.abs(t)<.85);
    assert.ok(h>=(d<.85?top:d<.97?middle:foot)-.00002);
    if(d<.97&&h<middle+.0015&&Math.abs(t-.155)<.04)seated=true;
    if(d>.97&&h<foot+.003&&Math.abs(t-.23)<.04)trailed=true;
  }
  assert.ok(seated&&trailed);
});

test('the ivy adds no draw call, receives no hanging garland sway and has stable vertex data',()=>{
  const prize=tripodSites().find(site=>site.prize);
  const ivy=prizeIvy(prize);
  const {group}=buildFestival(()=>0,{addCylinder(){}});
  const mesh=group.getObjectByName('Tripods:offerings');
  const n=ivy.attributes.position.count;
  assert.ok(n>0&&n/3<3500);
  assert.ok(ivy.attributes.uv.array.every(x=>x===0));
  assert.ok(mesh.geometry.attributes.uv.array.some(v=>v>0));
  const pos=mesh.geometry.attributes.position;
  const first=new Vector3().fromBufferAttribute(ivy.attributes.position,0);
  const sample=new Vector3();
  let offset=0;
  while(offset<pos.count&&!sample.fromBufferAttribute(pos,offset).equals(first))offset++;
  assert.ok(offset+n<=pos.count);
  for(const [key,a] of Object.entries(ivy.attributes)){
    assert.ok(a.array.every(Number.isFinite));
    const merged=mesh.geometry.attributes[key].array;
    assert.ok(merged.length>a.array.length);
    assert.deepEqual(merged.subarray(offset*a.itemSize,(offset+n)*a.itemSize),a.array);
  }
});
