import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DirectionalLight,Frustum,Group,InstancedMesh,Matrix4,Mesh,MeshBasicMaterial,
  PerspectiveCamera,Scene,Sphere,Vector3,
} from 'three';
import {buildParthenon,plan} from '../src/arch/parthenon.js';
import {sanctuary} from '../src/arch/naos.js';
import {westYaw} from '../src/world/parthenon-axis.js';
import {prepareGLBatch,createBatchPass} from '../src/core/gl-batches.js';
import {roomVisibility} from '../src/core/gl-rooms.js';

const source=buildParthenon({flights:[]});
function fixture(){
  const temple=new Group(),world=new Group(),scene=new Scene(),sun=new DirectionalLight();
  const camera=new PerspectiveCamera(56,16/9,.12,20000);
  const pass=createBatchPass(sun,camera);
  temple.position.set(-7.24,155.31,-.37);
  temple.rotation.y=westYaw+Math.PI;
  world.add(temple);
  sun.castShadow=true;
  sun.position.set(50,300,-20);
  sun.target.position.copy(temple.position);
  Object.assign(sun.shadow.camera,{left:-51,right:51,top:51,bottom:-51,near:1,far:440});
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(world,camera,sun,sun.target);
  const material=new MeshBasicMaterial(),rows=[];
  for(const label of ['eastLower','eastUpper','westIonic']){
    const {geometry,matrices}=source.inst.get(label);
    const row=new InstancedMesh(geometry,material,matrices.length);
    for(let i=0;i<matrices.length;i++)row.setMatrixAt(i,matrices[i]);
    row.name='Parthenon:'+label;row.castShadow=true;
    prepareGLBatch(row);
    assert.equal(row.userData.filteredTrees,true);
    temple.add(row);rows.push(row);pass.batches.push(row);
  }
  const chests=new Mesh(source.mb.timber.geometry(),material);
  chests.name='Parthenon:timber';chests.geometry.computeBoundingSphere();
  temple.add(chests);pass.solids.push(chests);
  pass.terrain=roomVisibility([],world,null,temple);
  const at=(x,y,z)=>new Vector3(x,y,z).applyMatrix4(temple.matrixWorld);
  function place(x,y,z){
    scene.updateMatrixWorld();
    camera.position.copy(at(x,y,z));
    camera.lookAt(at(0,3,z<0?-16:9));
    camera.updateMatrixWorld();
    pass.projection.copy(camera.projectionMatrix);
    pass.terrain.begin(camera);
  }
  function submit(shadow=false,eye=camera){
    pass.beforeRender({shadowMap:{enabled:true,needsUpdate:shadow}},scene,eye);
    const result=rows.map(row=>row.count);
    pass.restore();
    return result;
  }
  // A reflection still clips to its own view. Calculate the expected
  // counts independently from the original, unfiltered matrices.
  function unmasked(){
    const vp=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const view=new Frustum().setFromProjectionMatrix(vp);
    return rows.map(row=>{
      const {geometry,matrices}=source.inst.get(row.name.split(':')[1]);
      return matrices.filter(m=>{
        const sphere=geometry.boundingSphere.clone().applyMatrix4(m);
        sphere.radius+=.08;
        return view.intersectsSphere(sphere.applyMatrix4(temple.matrixWorld));
      }).length;
    });
  }
  return {world,temple,camera,rows,chests,pass,place,submit,unmasked};
}

test('side masonry hides both interior tiers and never removes their shadows or reflected geometry',()=>{
  const {rows,place,submit,camera,world,pass,unmasked}=fixture();
  // The v012 review camera sits to the north, below the cella floor.
  place(39.08,-.33,-2.06);
  assert.deepEqual(submit(),[0,0,0]);
  assert.deepEqual(submit(true),[23,23,4]);
  assert.deepEqual(submit(false,camera.clone()),unmasked());
  assert.deepEqual(submit(),[0,0,0]);
  world.position.set(512,0,-512);
  place(39.08,-.33,-2.06);
  assert.deepEqual(submit(),[0,0,0]);
  assert.equal(pass.terrain.forMesh({name:rows[0].name}),undefined);
  camera.near=.45;camera.updateProjectionMatrix();
  place(39.08,-.33,-2.06);
  assert.deepEqual(submit(),[0,0,0]);
  camera.near=2;camera.updateProjectionMatrix();
  place(39.08,-.33,-2.06);
  assert.deepEqual(submit(),unmasked());
});

test('the west chests are restored for other passes and retained for shadow updates',()=>{
  const {chests,place,submit,pass}=fixture();
  place(-32.14,.71,-22.53);
  submit();
  assert.equal(pass.stats.hidden,1);
  assert.equal(chests.visible,true);
  chests.castShadow=true;
  submit(true);
  assert.equal(pass.stats.hidden,0);
  assert.equal(chests.visible,true);
});

test('the aperture preserves sight lines in both directions through both doors',()=>{
  const {place,pass,temple,rows}=fixture();
  const filter=pass.terrain;
  const hidden=(test,p,r=.12)=>test.occluded(new Sphere(p,r),temple.matrixWorld);
  for(const side of [-1,1]){
    const row=side>0?rows[0]:rows[2];
    const door=side>0?plan.z1-plan.t:plan.z0+plan.t;
    for(const entering of [true,false]){
      for(const x of [-7,0,6]){
        const eye=new Vector3(x,2,door+(entering?5:-5)*side);
        place(eye.x,eye.y,eye.z);
        const layer=filter.forMesh(row)??filter;
        for(const dx of [-1,0,1])for(const height of [plan.floorY,4,9.3]){
          const edge=new Vector3(dx*plan.doorW*.5,height,door);
          for(const k of [1.03,2,3]){
            const point=eye.clone().lerp(edge,k);
            assert.equal(hidden(layer,point),false);
            // The centre can miss while the envelope still touches a jamb.
            assert.equal(hidden(layer,point.add(new Vector3(.8*dx,0,0)),.81),false);
          }
        }
      }
    }
    place(0,2,side*16);
    assert.equal(hidden(filter,new Vector3(0,2,side*12)),false);
    if(side>0)assert.equal(hidden(filter,new Vector3(0,sanctuary.ceiling-.25,side*12)),false);
    assert.equal(hidden(filter,new Vector3(0,2,side*200)),false);
    assert.equal(hidden(filter,new Vector3(0,2,-side*200)),true);
    assert.equal(hidden(filter,new Vector3(102,2,side*200)),true);
    assert.equal(hidden(filter,new Vector3(30,2,side*16),25),false);
    place(0,2,side*34);
    const layer=filter.forMesh(row);
    assert.equal(hidden(layer,new Vector3(6.74,2,side*20)),true);
    assert.equal(hidden(layer,new Vector3(0,2,side*20)),false);
  }
});

test('a partially visible colonnade, the jamb and a very wide clip plane retain geometry',()=>{
  const {camera,rows,temple,place,submit,pass,unmasked}=fixture();
  place(0,2,63);
  const [lower,upper]=submit();
  assert.ok(lower>0 && lower<23 && upper>0 && upper<23);
  place(0,2,plan.z1);
  const jamb=new Sphere(new Vector3(6.74,2,20),.6);
  assert.equal(pass.terrain.forMesh(rows[0]).occluded(jamb,temple.matrixWorld),false);
  camera.aspect=30;camera.updateProjectionMatrix();
  place(12,2,0);
  assert.equal(pass.terrain.forMesh(rows[0]),undefined);
  assert.deepEqual(submit(),unmasked());
});

test('no skipped column vertex projects into the actual opening at oblique approaches',()=>{
  const {place,pass,temple,rows}=fixture();
  const p=new Vector3();
  let checked=0;
  for(const row of rows){
    const name=row.name.split(':')[1],side=name==='westIonic'?-1:1;
    const {geometry,matrices}=source.inst.get(name);
    const {position}=geometry.attributes;
    const door=side>0?plan.z1-plan.t:plan.z0+plan.t;
    for(const x of [-13,-6,-2,0,2,6,13])for(const distance of [3,9,39]){
      const z=door+side*distance,y=distance<10?2:5;
      place(x,y,z);
      const filter=pass.terrain.forMesh(row);
      for(const m of matrices){
        const sphere=geometry.boundingSphere.clone().applyMatrix4(m);
        if(!filter.occluded(sphere,temple.matrixWorld))continue;
        for(let i=0;i<position.count;i++){
          p.fromBufferAttribute(position,i).applyMatrix4(m);
          const t=(door-z)/(p.z-z),u=x+(p.x-x)*t,h=y+(p.y-y)*t;
          if(Math.abs(u)<=plan.doorW/2 && h>=plan.floorY && h<=plan.floorY+.85*plan.colH)
            assert.fail(name+' projects into the door from x='+x+' z='+z);
        }
        checked+=position.count;
      }
    }
  }
  assert.ok(checked>1e5);
});
