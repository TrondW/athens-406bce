import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,Raycaster,MeshBasicMaterial,DoubleSide,Matrix4,Vector3} from 'three/webgpu';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {courtWaterPads,householdWaterModel,addHouseholdWater} from '../src/city/household-water.js';

const kinds=['wash','draw','pot','store'];
test('water utensils sit on a level court or porch clear of steps and columns',()=>{
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  const material=new MeshBasicMaterial({side:DoubleSide});
  const houses=buildHouseArchetypes();
  for(const [key,pads] of Object.entries(courtWaterPads)){
    const meshes=Object.values(houses[key]).filter(g=>g?.attributes?.position).map(g=>new Mesh(g,material));
    for(const [x,z] of pads)for(const radius of [0,.35,.54,.72]){
      for(let j=0;j<16;j++){
        ray.ray.origin.set(x+radius*Math.cos(j*Math.PI/8),2,z+radius*Math.sin(j*Math.PI/8));
        const [hit]=ray.intersectObjects(meshes,false);
        assert.ok(hit&&Math.abs(hit.point.y-(key==='17'?.725:.70))<.002,[key,x,z,radius]);
      }
    }
  }
});

test('the turned vessels have finite normals and the seat has two leg openings and an open centre',()=>{
  for(const kind of kinds){
    const obj=householdWaterModel(kind),g=obj.geometry;
    assert.ok(g.index.count/3<1250);
    g.computeBoundingBox();
    assert.equal(g.boundingBox.min.y,0);
    for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
    if(kind!=='pot')continue;
    const ray=new Raycaster(new Vector3(0,1,0),new Vector3(0,-1,0));
    assert.equal(ray.intersectObject(obj).length,0);
    for(const a of [-.61,0,.61]){
      ray.ray.origin.set(0,.3,0);
      ray.ray.direction.set(Math.sin(a),0,Math.cos(a));
      assert.equal(ray.intersectObject(obj).length===0,a!==0);
    }
    assert.ok(Math.abs(g.boundingBox.max.y-.45)<1e-5);
  }
});

test('water assignments share four batches and preserve vessel proportions across parcel scales',()=>{
  const lots=[];
  for(const arch of Object.keys(courtWaterPads))for(const water of [...kinds,null]){
    lots.push({id:'lot-'+lots.length,water,arch:Number(arch),
      house:{x:13*lots.length,y:44,z:-145,rotY:.42,scaleX:1.25,scaleY:.83,scaleZ:.98}});
  }
  const root=new Group(),again=new Group();
  assert.equal(addHouseholdWater(root,lots,{atticaGround:()=>43}),36);
  addHouseholdWater(again,lots);
  assert.equal(root.children.length,4);
  const pose=new Matrix4();
  root.children.forEach((mesh,j)=>{
    assert.ok(mesh.userData.filteredTrees&&mesh.count===9);
    assert.deepEqual(mesh.instanceMatrix.array,again.children[j].instanceMatrix.array);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,pose);
      assert.ok(Math.abs(pose.determinant()-1)<1e-6);
    }
  });
  assert.equal(addHouseholdWater(new Group(),lots,{atticaGround:()=>46}),0);
});
