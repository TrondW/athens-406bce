import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,Box3,Triangle,Vector3,DoubleSide,MeshBasicMaterial,Raycaster,Mesh} from 'three/webgpu';
import {addHouseholdLife,householdLifeModel,lifePlacement} from '../src/city/household-life.js';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';

const kinds=['play','study','bake','food','weave','worship'];
const lots=[];
for(const arch of [0,1,4,5,12,14,15,16,17])for(const activity of kinds)
  for(let i=0;i<8;i++)lots.push({arch,activity,id:'test-'+lots.length,
    house:{x:0,z:0,y:0,scaleX:.85,scaleY:.86,scaleZ:.84,rotY:0}});

test('portable tools remain life-sized across parcels and avoid water courts',()=>{
  const root=new Group(),pose=new Matrix4(),copy=new Group();
  const n=addHouseholdLife(root,lots);
  assert.ok(n>280);
  assert.equal(addHouseholdLife(copy,lots),n);
  assert.equal(addHouseholdLife(new Group(),lots.map(l=>({...l,water:'draw'}))),0);
  assert.equal(addHouseholdLife(new Group(),lots,{atticaGround:()=>1}),0);
  assert.equal(root.children.length,6);
  for(const [i,m] of root.children.entries()){
    assert.deepEqual(m.instanceMatrix.array,copy.children[i].instanceMatrix.array);
    m.geometry.computeBoundingBox();
    assert.ok(Math.abs(m.geometry.boundingBox.min.y)<.0001,m.name);
    for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
    for(let k=0;k<m.count;k++){
      m.getMatrixAt(k,pose);
      assert.ok(Math.abs(pose.determinant()-1)<1e-6);
    }
  }
});
test('each arrangement rests on a floor and avoids internal stairs and structural returns',()=>{
  const shapes=buildHouseArchetypes();
  const bounds=new Map(kinds.map(k=>{
    const obj=householdLifeModel(k);return [k,new Box3().setFromObject(obj)];
  }));
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  const material=new MeshBasicMaterial({side:DoubleSide}),q=new Triangle();
  const cache=new Set();
  for(const l of lots){
    const item=lifePlacement(l);
    if(!item)continue;
    const {arch,activity}=l,b=bounds.get(activity).clone().applyMatrix4(item.matrix);
    b.min.divide(new Vector3(.85,.86,.84));b.max.divide(new Vector3(.85,.86,.84));
    const p=b.getCenter(new Vector3()),key=[arch,activity,Math.round(p.x*2),Math.round(p.z*2)].join('/');
    if(cache.has(key))continue;
    cache.add(key);
    const g=arch===17?shapes[arch].recess:shapes[arch].socle;
    ray.ray.origin.set(p.x,b.min.y+.6,p.z);
    const hit=ray.intersectObject(new Mesh(g,material))[0];
    assert.ok(hit&&Math.abs(hit.point.y-b.min.y)<.003,key);
    b.min.y+=.012;
    for(const [part,g] of Object.entries(shapes[arch])){
      if(!g)continue;
      const p=g.attributes.position;
      for(let i=0;i<(g.index?.count??p.count);i+=3){
        q.a.fromBufferAttribute(p,g.index?.getX(i)??i);
        q.b.fromBufferAttribute(p,g.index?.getX(i+1)??i+1);
        q.c.fromBufferAttribute(p,g.index?.getX(i+2)??i+2);
        if(Math.max(q.a.y,q.b.y,q.c.y)<b.min.y||Math.min(q.a.y,q.b.y,q.c.y)>b.max.y)continue;
        if(b.intersectsTriangle(q))assert.fail(key+' clips '+part);
      }
    }
  }
  assert.ok(cache.size>65);
});
