import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {vendorShade,vendorFrame,vendorStock,addVendorStocks,vendorObstacles} from '../src/living/street-vendors.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

const board=new T.Mesh(vendorFrame(),new T.MeshBasicMaterial({side:T.DoubleSide}));
const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,5);
function below(x,z){
  down.ray.origin.set(x,4,z);
  return down.intersectObject(board)[0]?.point.y;
}
const near=(a,b,e=.0001)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b);

test('all four shade corners rest on the eaves and the cloth clears the trestle',()=>{
  const roof=vendorShade(),p=roof.attributes.position;
  const corners=new Set();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
    assert.ok(y>2.25);
    if(Math.abs(Math.abs(x)-1.65)<.0001&&(Math.abs(z-1.1)<.0001||Math.abs(z+1.05)<.0001)){
      near(y,below(x,z)+.003);
      corners.add([x,z].join());
    }
  }
  assert.equal(corners.size,4);
});

test('every curbside stock fits its board and every foot ring has support',()=>{
  for(const trade of ['produce','potter','baker']){
    const g=vendorStock(trade);
    assert.ok(g.index.count/3<24000);
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
    const p=g.attributes.position;
    const contacts=new Set();
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      assert.ok(Math.abs(x)<1.37&&Math.abs(z-.18)<.43&&y>=.92999&&y<1.65);
      if(y<.93001&&Math.abs(below(x,z)-y)<.0001)contacts.add(Math.round(x*10));
    }
    assert.ok(contacts.size>10,trade+' has too few contact points');
  }
});

test('each counter shares its scaled frame pose, with a clear aisle behind the stock',()=>{
  const root=new T.Group(),{convert}=createGLFinishes();
  const poses=Array.from({length:7},(_,i)=>new T.Matrix4().makeRotationY(.71*i-.4)
    .scale(new T.Vector3(.91+.03*i,1,1.08-.024*i)).setPosition(238+i*4,50,-105-i*5));
  addVendorStocks(root,poses);
  assert.equal(root.children.length,3);
  const m=new T.Matrix4(),seen=new Set();
  for(const mesh of root.children){
    const mat=convert(mesh.material,mesh);
    assert.ok(mat.vertexColors&&mesh.castShadow&&mesh.receiveShadow);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      const index=poses.findIndex(p=>p.elements.every((v,j)=>Math.abs(v-m.elements[j])<1e-5));
      assert.ok(index>=0);
      seen.add(index);
      const world=new AthensCollisionWorld();
      world.populateStreetObstacles({marketStalls:vendorObstacles(m)});
      function at(u,v){
        const {x,z}=new T.Vector3(u,0,v).applyMatrix4(m);
        return world.resolveCapsule(x,z,heightAt(x,z)).hitTag;
      }
      for(const sign of [-1,1]){
        for(const z of [1.10,-1.05])assert.equal(at(sign*1.65,z),'prop:market-stall');
        assert.equal(at(sign*1.21,.16),'prop:market-stall');
        assert.equal(at(sign*.85,-.75),null);
        assert.equal(at(sign*.85,1.18),null);
      }
    }
  }
  assert.equal(seen.size,poses.length);
});
