import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {shutterFaces} from '../src/city/house-shutters.js';
import {upperClearance} from '../src/city/house-roofwork.js';
import {addMeliteFrontages} from '../src/city/melite-frontages.js';
import {addWindowTextiles} from '../src/city/house-window-textiles.js';
import {selectForGL} from '../src/world/tree-batches.js';

const houses=buildHouseArchetypes();

test('paired shutters turn about both jambs, with open serving hatches and varied domestic openings',()=>{
  const counts=[0,0,0];
  for(const [i,h] of houses.entries()){
    const {position:p,normal:n,uv}=h.recess.attributes,faces=shutterFaces(h);
    let leaf=0;
    for(let k=0;k+5<uv.count;k+=6){
      if(uv.getX(k)<1.5)continue;
      const a=new T.Vector3().fromBufferAttribute(p,k),b=new T.Vector3().fromBufferAttribute(p,k+2);
      const normal=new T.Vector3().fromBufferAttribute(n,k),right=new T.Vector3(normal.z,0,-normal.x);
      const w=b.clone().sub(a).dot(right),centre=a.lerp(b,.5);
      let drawn=0;
      for(const side of [-1,1]){
        const panel=faces[leaf++];
        const hinge=new T.Vector3(-side*panel.w/2,0,-.025).applyMatrix4(panel.matrix).sub(centre);
        assert.ok(Math.abs(hinge.dot(normal)-.151)<.0001,'hinge depth on '+i);
        assert.ok(Math.abs(hinge.dot(right)-side*(w*.5-.004))<.0001,'hinge offset on '+i);
        const facing=new T.Vector3().setFromMatrixColumn(panel.matrix,2).dot(normal);
        if(facing<-.4)drawn++;
        if(w>1.07)assert.ok(facing>.7);
      }
      counts[drawn]++;
    }
    assert.equal(leaf,faces.length);
  }
  assert.ok(counts[0]>30&&counts[1]>30&&counts[2]>6,counts.join(','));
});

const placements=houses.map((_,i)=>Array.from({length:9},(_,j)=>({
  x:322+40*i,y:70,z:321+40*j,rotY:i*.78+j*.27,scaleX:.88,scaleY:1.06,scaleZ:1.12,
})));
function make(){
  const root=new T.Group(),empty=new Map();
  addMeliteFrontages(root,houses,placements,empty);
  addWindowTextiles(root,houses,placements,empty);
  return {root,empty};
}

test('drawn linen has a socket at each end and clears the recess, sill and swinging timber',()=>{
  const {root,empty}=make(),mesh=root.getObjectByName('neighborhoods:drawn-panels');
  assert.ok(mesh.count>100&&mesh.geometry.index.count/3<=320);
  const material=new T.MeshBasicMaterial({side:T.DoubleSide}),woods=houses.map(h=>new T.Mesh(h.wood,material));
  const rod=new T.Matrix4(),inverse=new T.Matrix4(),v=new T.Vector3(),scale=new T.Vector3();
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(),0,.6),directions=new Set();
  mesh.geometry.computeBoundingBox();
  const {min,max}=mesh.geometry.boundingBox;
  assert.ok(min.z>-.034&&max.z<.034);
  for(let k=0;k<mesh.count;k++){
    mesh.getMatrixAt(k,rod);
    v.setFromMatrixPosition(rod);
    const i=Math.round((v.x-322)/40),p=placements[i][Math.round((v.z-321)/40)];
    inverse.makeRotationY(p.rotY).scale(scale.set(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z).invert();
    rod.premultiply(inverse);
    v.setFromMatrixPosition(rod);
    const b=empty.get(p).find(b=>Math.hypot(v.x-b.x,v.y-b.y-b.h,v.z-b.z)<.07);
    assert.ok(b,'unassigned recess '+i);
    assert.ok(rod.determinant()>0);
    scale.setFromMatrixScale(rod);
    assert.ok(b.h+min.y*scale.y>.014);
    assert.ok(Math.abs(scale.x-b.w)<.0001);
    const depth=(v.x-b.x)*Math.sin(b.a)+(v.z-b.z)*Math.cos(b.a);
    assert.ok(Math.abs(depth-.069)<.0001);
    const axis=new T.Vector3().setFromMatrixColumn(rod,2);
    directions.add(Math.sign(axis.dot(new T.Vector3(Math.sin(b.a),0,Math.cos(b.a)))));
    for(const side of [-1,1]){
      ray.ray.origin.set(0,-.024,0).applyMatrix4(rod);
      ray.ray.direction.set(side,0,0).transformDirection(rod);
      const [hit]=ray.intersectObject(woods[i]);
      assert.ok(hit&&Math.abs(hit.distance-(b.w*.5-.029))<.0001,'socket on '+i);
    }
  }
  assert.equal(directions.size,2);
});

test('drawing and dye are stable and inside panels add no distant draws or shadow casters',()=>{
  const a=make().root.getObjectByName('neighborhoods:drawn-panels'),b=make().root.getObjectByName(a.name);
  assert.deepEqual(a.instanceMatrix.array,b.instanceMatrix.array);
  assert.deepEqual(a.instanceColor.array,b.instanceColor.array);
  assert.ok(a.receiveShadow&&!a.castShadow&&a.userData.filteredTrees);
  const camera=new T.PerspectiveCamera(65,1.78,.1,3000);
  camera.lookAt(555,70,419);camera.updateMatrixWorld();
  selectForGL(a,camera,null);
  assert.equal(a.count,0);
});

test('uphill terrace blocks projecting textiles below the coping but leaves room above it',()=>{
  const edge={x:11,y:37,z:5,rotY:Math.PI/2,scaleX:10,scaleY:1,scaleZ:8};
  const clear=upperClearance([],[],[edge]),house={};
  assert.equal(clear(house,15.55,5,Math.PI/2,.62,.38,35,36),false);
  assert.equal(clear(house,15.55,5,Math.PI/2,.62,.38,37.1,38),true);
  const bare=new T.Group(),empty=new Map();
  addMeliteFrontages(bare,houses,placements,empty);
  addWindowTextiles(bare,houses,placements,empty,()=>false);
  assert.equal(bare.getObjectByName('neighborhoods:window-shades'),undefined);
  assert.equal(bare.getObjectByName('neighborhoods:drying-rails'),undefined);
  assert.ok(bare.getObjectByName('neighborhoods:drawn-panels').count>100);
});
