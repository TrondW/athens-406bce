import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildTriangle,triangleColliders,triangleCorners} from '../src/city/agora-triangle.js';
import {Raycaster,Vector3} from 'three/webgpu';
import {AthensCollisionWorld} from '../src/core/collision_world.js';

test('the hieron keeps the excavated north wall, corner angle, closed sides and raised floor',()=>{
  const [a,b,c]=triangleCorners,d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
  assert.ok(Math.abs(d(a,b)-8.67)<.02);
  const angle=Math.acos(((a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1]))/d(a,b)/d(c,b));
  assert.ok(Math.abs(angle-Math.PI/3)<1e-6);
  const root=buildTriangle(()=>0);
  root.updateMatrixWorld(true);
  for(const mesh of root.children)for(const attr of Object.values(mesh.geometry.attributes))
    assert.ok(attr.array.every(Number.isFinite),mesh.name);
  const mid=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3];
  const [hit]=new Raycaster(new Vector3(mid[0],5,mid[1]),new Vector3(0,-1,0)).intersectObject(root,true);
  assert.ok(Math.abs(hit.point.y-.83)<.01,'floor');
  const world=new AthensCollisionWorld();
  world.populateNeighborhoodHouses(triangleColliders(()=>0));
  // There is no way in from the street.
  assert.ok(world.resolveCapsule((a[0]+b[0])/2,(a[1]+b[1])/2,0,.42,1.72).hitCount);
});
