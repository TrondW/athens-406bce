import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Group,InstancedMesh,Matrix4,Mesh,MeshBasicMaterial,DoubleSide,Raycaster} from 'three/webgpu';
import {tiedSack} from '../src/city/flower-dressing.js';
import {transportAmphora,storagePithos} from '../src/city/street-jars.js';
import {addStreetSlip} from '../src/city/street-slip.js';
import {handledAmphora} from '../src/city/market-frames.js';

test('bedding the street amphora leaves the handles, lip and shoulder intact',()=>{
  const ware=handledAmphora().attributes,street=transportAmphora().attributes;
  assert.deepEqual(street.uv.array,ware.uv.array);
  let foot=0;
  for(let i=0;i<ware.position.count;i++){
    const p=new Vector3().fromBufferAttribute(ware.position,i);
    if(p.y===0){p.y=Math.fround(-.064);foot++;}
    else if(p.y>.055){
      const n=new Vector3().fromBufferAttribute(ware.normal,i);
      assert.ok(n.equals(new Vector3().fromBufferAttribute(street.normal,i)));
    }
    assert.ok(p.equals(new Vector3().fromBufferAttribute(street.position,i)));
  }
  assert.ok(foot>=40);
});

test('light wraps all the way around the pleated sacks and bedded street amphorae',()=>{
  for(const geo of [tiedSack(true),transportAmphora()]){
    const {position:p,normal:n,uv}=geo.attributes;
    const first=new Map();
    let joins=0;
    for(let i=0;i<p.count;i++){
      const key=[p.getX(i),p.getY(i),p.getZ(i),uv.getY(i)].map(v=>Math.round(v*1e5)).join('/');
      if(uv.getX(i)===0)first.set(key,new Vector3().fromBufferAttribute(n,i));
      if(uv.getX(i)===1&&first.has(key)){
        const a=first.get(key),b=new Vector3().fromBufferAttribute(n,i);
        assert.ok(a.lengthSq()>1e-6&&a.normalize().distanceTo(b.normalize())<1e-5,'crease at '+key);
        joins++;
      }
    }
    assert.ok(joins>=14);
  }
});

test('painted street bands follow the fitted pottery foot and the actual curved profile',()=>{
  const mat=new MeshBasicMaterial({side:DoubleSide});
  for(const storage of [false,true]){
    const body=storage?storagePithos():transportAmphora();
    const source=new InstancedMesh(body,mat,2),g=new Group();
    const pose=new Matrix4().makeRotationY(.46).scale(new Vector3(.7,1.3,.7)).setPosition(-460,62,-306);
    source.setMatrixAt(0,pose);
    const positions=[{x:-460,z:-306,firing:[1.03,.74,.54]},{x:-461,z:-305,firing:[.91,.55,.48]}];
    addStreetSlip(g,source,positions,storage);
    const mesh=g.children[0];
    assert.equal(mesh.count,storage?2:1);
    assert.ok(mesh.userData.filteredTrees&&mesh.userData.streetDetailMaxDist<45);
    const copy=new Matrix4();
    mesh.getMatrixAt(0,copy);
    assert.deepEqual(copy.elements,pose.elements.map(Math.fround));
    const {position:p}=mesh.geometry.attributes;
    const clay=new Mesh(body,mat),ray=new Raycaster(),point=new Vector3();
    for(let i=0;i<p.count;i++){
      // Aim just inside one facet to avoid the exact angular UV seam.
      point.fromBufferAttribute(p,i).applyAxisAngle(new Vector3(0,1,0),.00001);
      ray.ray.direction.set(-point.x,0,-point.z).normalize();
      ray.ray.origin.copy(point).addScaledVector(ray.ray.direction,-.006);
      const hits=ray.intersectObject(clay);
      assert.ok(hits.some(h=>Math.abs(h.distance-.006)<.004),'strip beyond the clay at '+point.toArray());
    }
  }
});
