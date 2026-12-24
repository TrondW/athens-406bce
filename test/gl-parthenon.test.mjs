import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  BufferGeometry,DirectionalLight,Frustum,Group,InstancedMesh,Matrix4,Mesh,MeshBasicMaterial,
  PerspectiveCamera,Raycaster,Scene,Sphere,Vector3,
} from 'three';
import {buildParthenon,partitionZ,plan} from '../src/arch/parthenon.js';
import {sanctuary} from '../src/arch/naos.js';
import {westYaw} from '../src/world/parthenon-axis.js';
import {buildAsclepieion,buildPropylaea} from '../src/world/athens_monuments.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {prepareGLBatch,createBatchPass} from '../src/core/gl-batches.js';
import {roomVisibility} from '../src/core/gl-rooms.js';

const source=buildParthenon({flights:[]});
function fixture(exterior=false){
  const temple=new Group(),world=new Group(),scene=new Scene(),sun=new DirectionalLight();
  const camera=new PerspectiveCamera(56,16/9,.12,20000);
  const pass=createBatchPass(sun,camera);
  // Exact counts: without the margin for small movements (see steady-view.test.mjs).
  pass.steady=false;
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
  const labels=['eastLower','eastUpper','westIonic'];
  if(exterior){
    labels.push('columns','porchColumns');
    for(const label of ['interior','marble']){
      const shell=new Mesh(source.mb[label].geometry(),material);
      shell.name='Parthenon:'+label;
      temple.add(shell);
    }
  }
  for(const label of labels){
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
        sphere.radius+=/:(columns|porchColumns)$/.test(row.name)?2:.08;
        return view.intersectsSphere(sphere.applyMatrix4(temple.matrixWorld));
      }).length;
    });
  }
  return {world,temple,camera,rows,chests,pass,place,submit,unmasked,sun};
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

test('both axial approaches retain their near tier, sun casters and reflected peristyle after rebasing',()=>{
  const {place,submit,unmasked,world,sun,camera,pass,temple}=fixture(true);
  for(const shift of [0,512]){
    world.position.set(shift,0,-shift);
    sun.position.add(world.position);
    sun.target.position.add(world.position);
    for(const [z,y,limit] of [[67,1.79,26],[-67,-4.8,26],[39.7,1.72,12]]){
      place(0,y,z);
      const result=submit();
      assert.ok(z>0?result[0]>0&&result[1]>0&&result[2]===0:
        result[0]===0&&result[1]===0&&result[2]===4);
      assert.ok(result[3]>0&&result[3]<=limit);
      assert.equal(result[4],6);
      assert.deepEqual(submit(true),[23,23,4,46,12]);
      assert.deepEqual(submit(false,camera.clone()),unmasked());
      assert.deepEqual(submit(),result);
    }
    for(const side of [1,-1]){
      place(0,2,side*21);
      assert.ok(pass.terrain.terrainBounds.containsPoint(camera.position));
      assert.deepEqual(submit().slice(-2),[0,0]);
      camera.rotateY(Math.PI);
      camera.updateMatrixWorld();
      assert.ok(submit().slice(-2).every(n=>n>0));
      assert.equal(pass.terrain.terrainBounds,null);
    }
  }
  place(0,2,39);
  const shell=temple.getObjectByName('Parthenon:interior');
  shell.visible=false;
  assert.deepEqual(submit().slice(-2),unmasked().slice(-2));
});

function opaqueMasonry(temple){
  const a=new Vector3(),b=new Vector3(),c=new Vector3();
  // Keep a subset of the real front-facing triangles as an independent
  // oracle. Removing small bevels and carving can only make a hit harder.
  return ['interior','marble'].map(name=>{
    const mesh=temple.getObjectByName('Parthenon:'+name);
    const g=mesh.geometry,position=g.attributes.position,ids=[];
    const index=g.index.array;
    for(let i=0;i<index.length;i+=3){
      a.fromBufferAttribute(position,index[i]);
      b.fromBufferAttribute(position,index[i+1]).sub(a);
      c.fromBufferAttribute(position,index[i+2]).sub(a);
      if(b.cross(c).lengthSq()>1)ids.push(index[i],index[i+1],index[i+2]);
    }
    return new Mesh(new BufferGeometry().setAttribute('position',position).setIndex(ids),mesh.material);
  });
}

test('every rejected exterior shaft is outside the lens or behind actual opaque masonry',()=>{
  const {pass,temple,camera,rows,place}=fixture(true);
  const walls=opaqueMasonry(temple),q=new Vector3(),ray=new Raycaster();
  let checked=0;
  const vp=new Matrix4(),view=new Frustum();
  for(const [x,y,z] of [[0,1.79,67],[0,-4.8,-67],[0,1.72,39.7],[39,-.33,-2],
    [-32,.71,-22.53],[9,2,41],[-23,4,-42],[13,1.8,0],[0,2,29]]){
    place(x,y,z);
    const eye=new Vector3(x,y,z);
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(temple.matrixWorld);
    view.setFromProjectionMatrix(vp);
    for(const row of rows.slice(-2)){
      const filter=pass.terrain.forMesh(row);
      const {geometry,matrices}=source.inst.get(row.name.split(':')[1]);
      for(const m of matrices){
        const sphere=geometry.boundingSphere.clone().applyMatrix4(m);
        sphere.radius+=2;
        if(!filter.occluded(sphere,temple.matrixWorld))continue;
        const box=geometry.boundingBox.clone().applyMatrix4(m);
        if(!view.intersectsBox(box))continue;
        const {min,max}=box;
        for(let k=0;k<4;k++)for(let j=0;j<=8;j++){
          q.set(k&1?min.x:max.x,min.y+(max.y-min.y)*j/8,k&2?min.z:max.z);
          ray.far=q.distanceTo(eye)-.01;
          ray.set(eye,q.sub(eye).normalize());
          ray.near=.12;
          assert.ok(ray.intersectObjects(walls,false).length,'no hit from '+eye.toArray()+' at '+sphere.center.toArray());
          checked++;
        }
      }
    }
  }
  assert.ok(checked>2500);
});

test('the return over the east sill hides the far colonnades behind real stone, including at v014',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync(new URL('..'+url,import.meta.url))));
  await loadAthensTerrain();
  const {pass,temple,world,camera,rows,sun,place,submit}=fixture(true);
  const walls=opaqueMasonry(temple),ray=new Raycaster(),p=new Vector3(),local=new Matrix4();
  const gate=offlineMonument(buildPropylaea),hall=offlineMonument(buildAsclepieion);
  world.add(gate,hall);
  const distant=[gate.getObjectByName('propylaea:outer-order'),gate.getObjectByName('propylaea:ionic-aisles'),
    hall.getObjectByName('Asclepieion:ionic')];
  const original=distant.map(mesh=>{
    const matrices=Array.from({length:mesh.count},(_,i)=>{
      const m=new Matrix4();
      mesh.getMatrixAt(i,m);
      return m;
    });
    prepareGLBatch(mesh);
    assert.ok(mesh.userData.filteredTrees);
    rows.push(mesh);
    pass.batches.push(mesh);
    return matrices;
  });
  // Include the full slab and roof in the return walk. Both must be
  // restored for the reflection and for views looking out of the door.
  const shell=['dressed','roof'].map(name=>{
    const mesh=new Mesh(source.mb[name].geometry(),new MeshBasicMaterial());
    mesh.name='Parthenon:'+name;
    mesh.geometry.computeBoundingSphere();
    temple.add(mesh);pass.solids.push(mesh);
    return mesh;
  });
  const lens=new Frustum(),vp=new Matrix4(),eye=new Vector3();
  let checked=0;
  for(const z of [9.48,19.15,23.02,23.94,24.42,24.69,25.96,27.66,29.03,39.7]){
    const still=z>39,y=still?1.72:z>24.42?2.13:2.15;
    place(0,y,z);
    camera.fov=still?51:56;
    camera.rotation.set(still?.1005:Math.atan2(2.65,z-.6),westYaw+Math.PI,0,'YXZ');
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    pass.projection.copy(camera.projectionMatrix);
    camera.projectionMatrix.elements[8]+=.00045;
    camera.projectionMatrix.elements[9]-=.00061;
    const counts=submit();
    const visible=pass.profileEye(camera).frustum;
    assert.deepEqual(distant.map(m=>visible.intersectsObject(m)?m.count:0),[0,0,0],'distant colonnades at '+z);
    assert.equal(!!pass.terrain.terrainBounds,!still);
    if(z<23.9){
      const hidden=pass.profileEye(camera).hidden;
      assert.ok(shell.every(m=>hidden.has(m)&&m.visible));
    }
    const reflected=submit(false,camera.clone());
    assert.deepEqual(reflected.slice(-3,-1),[12,6]);
    assert.ok(reflected[3]>counts[3]);
    assert.deepEqual(submit(),counts);
    eye.set(0,y,z);
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(temple.matrixWorld);
    lens.setFromProjectionMatrix(vp);
    for(const [j,row] of distant.entries()){
      const position=row.geometry.attributes.position;
      for(const matrix of original[j]){
        local.copy(temple.matrixWorld).invert().multiply(row.matrixWorld).multiply(matrix);
        for(let i=0;i<position.count;i+=503){
          p.fromBufferAttribute(position,i).applyMatrix4(local);
          if(!lens.containsPoint(p))continue;
          ray.far=eye.distanceTo(p)-.01;
          ray.set(eye,p.sub(eye).normalize());
          assert.ok(ray.intersectObjects(walls,false).length,'no interception at '+z+' for '+row.name);
          checked++;
        }
      }
    }
  }
  assert.ok(checked>1000);
  // Rebase, then move the light onto the hidden gateway. Shadows still
  // need every shaft across both orders even when the eye needs none.
  world.position.set(-512,0,512);
  place(0,2.13,24.7);
  sun.target.position.setFromMatrixPosition(gate.matrixWorld);
  sun.position.copy(sun.target.position).add(new Vector3(0,110,30));
  sun.updateMatrixWorld();sun.target.updateMatrixWorld();
  assert.deepEqual(submit(true).slice(-3,-1),[12,6]);
  assert.deepEqual(submit().slice(-3),[0,0,0]);
  camera.rotateY(Math.PI);
  camera.updateMatrixWorld();
  assert.ok(submit()[3]>0);
  assert.equal(pass.terrain.terrainBounds,null);
  assert.ok(shell.every(m=>m.visible));
});

test('the joined porch and step shadows have no hole across the two bedding planes',()=>{
  const {pass,temple,place}=fixture(true);
  const walls=opaqueMasonry(temple),ray=new Raycaster(),eye=new Vector3(),target=new Sphere();
  const door=plan.z1-plan.t-.08;
  target.radius=.01;
  let checked=0;
  for(const side of [-1,1])for(const x of [-6,0,6])for(const z of [30,34,39.7,45]){
    eye.set(x,1.72,side*z);
    place(eye.x,eye.y,eye.z);
    const k=(z+60)/(z-door);
    for(const u of [-9.6,-3,0,3,9.6]){
      for(const y of [-6,-3,-1,-.12,-.10,-.08,0,.22,.43,.438,.445,.46,.53,1,5,9.9]){
        target.center.set(x+k*(u-x),eye.y+k*(y-eye.y),-60*side);
        if(!pass.terrain.occluded(target,temple.matrixWorld))continue;
        ray.far=eye.distanceTo(target.center)-.01;
        ray.set(eye,target.center.sub(eye).normalize());
        assert.ok(ray.intersectObjects(walls,false).length,'unblocked ray at '+[side,x,z,u,y]);
        checked++;
      }
    }
  }
  assert.ok(checked>1300);
});

test('temple paving keeps every open sight line and returns to its full index for light and water',()=>{
  const {temple,camera,pass,place,world}=fixture(true);
  const g=source.mb.tiles.geometry(),tiles=new Mesh(g,new MeshBasicMaterial());
  tiles.name='Parthenon:tiles';tiles.castShadow=true;
  temple.add(tiles);
  prepareGLBatch(tiles);
  pass.solids.push(tiles);
  pass.terrain=roomVisibility([],world,null,temple);
  const renderer={shadowMap:{enabled:true}},view=new Frustum(),p=new Vector3(),vp=new Matrix4();
  for(const side of [-1,1])for(const x of [-3,0,7]){
    const z=side*40,y=2;
    place(x,y,z);
    renderer.shadowMap.needsUpdate=false;
    pass.beforeRender(renderer,null,camera);
    const {start,count}=tiles.geometry.drawRange;
    assert.ok(tiles.visible&&count<g.index.count);
    assert.equal(tiles.geometry.index,g.index);
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(temple.matrixWorld);
    view.setFromProjectionMatrix(vp);
    const door=side>0?plan.z1-plan.t:plan.z0+plan.t;
    let samples=0;
    for(let i=0;i<g.index.count;i++){
      p.fromBufferAttribute(g.attributes.position,g.index.getX(i));
      if(side*(p.z-partitionZ)<0||!view.containsPoint(p))continue;
      const t=(door-z)/(p.z-z);
      if(Math.abs(x+t*(p.x-x))>plan.doorW/2||y+t*(p.y-y)<plan.floorY)continue;
      assert.ok(i>=start&&i<start+count);
      samples++;
    }
    assert.ok(samples>0);
    pass.restore();
    assert.equal(tiles.geometry,g);
    for(const eye of [camera.clone(),camera]){
      renderer.shadowMap.needsUpdate=eye===camera;
      pass.beforeRender(renderer,null,eye);
      assert.ok(tiles.visible);
      assert.equal(tiles.geometry,g);
      pass.restore();
    }
  }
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

test('shared paving, bronze and lamp flames require two blocked doors, even after rebasing',()=>{
  const {temple,world,camera,chests,pass,place,submit,sun}=fixture();
  chests.visible=false;
  const shared=['bronze','tiles','wick'].map(name=>{
    const mesh=new Mesh(source.mb[name].geometry(),chests.material);
    mesh.name='Parthenon:'+name;
    mesh.castShadow=true;
    temple.add(mesh);pass.solids.push(mesh);
    return mesh;
  });
  for(const name of ['gold','interior']){
    const mesh=new Mesh(source.mb[name].geometry(),chests.material);
    mesh.name='Parthenon:'+name;
    temple.add(mesh);
  }
  pass.terrain=roomVisibility([],world,null,temple);
  for(const shift of [0,512]){
    world.position.set(-shift,0,shift);
    sun.position.add(world.position);
    sun.target.position.add(world.position);
    place(39.08,-.33,-2.06);
    for(const name of ['gold','interior'])
      assert.equal(pass.terrain.forMesh(temple.getObjectByName('Parthenon:'+name)),undefined);
    submit();
    assert.equal(pass.stats.hidden,3);
    assert.equal(pass.stats.triangles,shared.reduce((sum,m)=>sum+m.geometry.index.count/3,0));
    assert.ok(shared.every(mesh=>mesh.visible));
    submit(true);
    assert.equal(pass.stats.hidden,0);
    pass.beforeRender({shadowMap:{enabled:true}},null,camera.clone());
    assert.ok(shared.every(mesh=>mesh.visible));
    pass.restore();
    // From the valley only the flames are wholly outside both openings.
    camera.near=.45;camera.updateProjectionMatrix();
    place(-391.75,-74,550.68);
    submit();
    assert.equal(pass.stats.hidden,1);
    assert.equal(pass.stats.triangles,shared[2].geometry.index.count/3);
    for(const side of [-1,1])for(const distance of [16,plan.z1,39,550]){
      place(0,2,side*distance);
      submit();
      assert.equal(pass.stats.hidden,0);
    }
  }
  const [bronze,tiles,wick]=shared;
  bronze.position.x=14;
  tiles.geometry=source.mb.gold.geometry();
  wick.geometry.attributes.position.needsUpdate=true;
  place(39.08,-.33,-2.06);
  submit();
  assert.equal(pass.stats.hidden,0);
  // Rebuilding the filter must reject exterior geometry even with a
  // familiar name and a valid temple transform.
  pass.terrain=roomVisibility([],world,null,temple);
  place(39.08,-.33,-2.06);
  assert.equal(pass.terrain.forMesh(tiles),undefined);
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

test('the valley sees through the east doorway only along open sight lines',()=>{
  const {place,submit,camera,world,unmasked,sun}=fixture();
  camera.near=.45;
  camera.updateProjectionMatrix();
  for(const shift of [0,512]){
    world.position.set(-shift,0,shift);
    sun.position.add(world.position);
    sun.target.position.add(world.position);
    // Approximate local coordinates from the unfinished Olympieion. A
    // reflection and a fresh light pass still need their own selections.
    place(-391.75,-74,550.68);
    assert.deepEqual(unmasked(),[23,23,4]);
    const [lower,upper,west]=submit();
    assert.ok(lower>0&&lower<10&&upper>0&&upper<10);
    assert.equal(west,0);
    assert.deepEqual(submit(false,camera.clone()),unmasked());
    assert.deepEqual(submit(true),[23,23,4]);
    // Moving along the east axis must reveal the central return again.
    place(0,4,550);
    assert.ok(submit()[0]>0);
  }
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
    for(const x of [-392,-13,-6,-2,0,2,6,13,392])for(const distance of [3,9,39,530]){
      const z=door+side*distance,y=distance<10?2:distance>500?-74:5;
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

test('sunlight keeps the complete order while the colour pass submits the visible stones only',()=>{
  const {place,rows,camera,pass,submit}=fixture(true);
  const renderer={isWebGLRenderer:true};
  for(const z of [39.7,20,-19,-46]){
    place(0,2,z);
    const eyes=submit();
    const matrices=rows.map((m,i)=>m.instanceMatrix.array.slice(0,16*eyes[i]));
    for(let repeat=0;repeat<2;repeat++){
      const union=submit(true);
      assert.deepEqual(union,[23,23,4,46,12]);
      const profile=pass.profileEye(camera);
      for(const [i,row] of rows.entries()){
        const version=row.instanceMatrix.version;
        assert.equal(profile.counts.get(row)??row.count,eyes[i]);
        row.onBeforeRender(renderer,null,camera);
        assert.equal(row.count,eyes[i]);
        assert.deepEqual(row.instanceMatrix.array.slice(0,16*row.count),matrices[i]);
        row.onAfterRender(renderer,null,camera);
        assert.equal(row.count,union[i]);
        assert.equal(row.instanceMatrix.version,version);
      }
    }
    assert.deepEqual(submit(),eyes);
  }
});

test('a sealed temple view omits outdoor roots only for the cached eye pass',()=>{
  const {pass,place,world,camera,temple}=fixture(true);
  const street=new Group(),hiddenStreet=new Group(),child=new Group();
  street.add(child);
  hiddenStreet.visible=false;
  world.add(street,hiddenStreet);
  pass.exterior.add(street).add(hiddenStreet);
  function visit(visible,shadow=false,eye=camera){
    try{
      pass.beforeRender({shadowMap:{enabled:true,needsUpdate:shadow}},world,eye);
      assert.equal(street.visible,visible);
      assert.equal(hiddenStreet.visible,false);
      assert.equal(temple.visible,true);
      if(eye===camera)assert.equal(pass.profileEye(eye).hidden.has(child),!visible);
    }finally{pass.restore()}
    assert.equal(street.visible,true);
    assert.equal(hiddenStreet.visible,false);
  }
  for(const side of [1,-1]){
    world.position.set(side*512,0,0);
    place(0,2,side*39);
    visit(true);
    place(0,2,side*21);
    visit(false);
    visit(true,true);
    visit(true,false,camera.clone());
    visit(false);
    camera.rotateY(Math.PI);
    camera.updateMatrixWorld();
    visit(true);
  }
  place(0,2,21);
  temple.getObjectByName('Parthenon:interior').visible=false;
  visit(true);
});

test('the west approach rejects paving below the sill and retains every line through the open door',()=>{
  const {temple,world,pass,place,camera}=fixture(true);
  const g=source.mb.tiles.geometry(),tiles=new Mesh(g,new MeshBasicMaterial());
  tiles.name='Parthenon:tiles';
  temple.add(tiles);
  prepareGLBatch(tiles);
  pass.solids.push(tiles);
  pass.terrain=roomVisibility([],world,null,temple);
  const p=new Vector3(),door=plan.z0+plan.t;
  let visible=0;
  for(const shift of [0,512]){
    world.position.set(-shift,0,shift);
    for(const [x,y,z] of [[0,-5,-65],[2,-4,-55],[-4,-2,-45],[0,.7,-40],[3,1.58,-37]]){
      place(x,y,z);
      pass.beforeRender({shadowMap:{enabled:false}},null,camera);
      const {start,count}=tiles.geometry.drawRange;
      if(y<0)assert.ok(!tiles.visible||count<g.index.count*.08);
      for(let i=0;i<g.index.count;i++){
        p.fromBufferAttribute(g.attributes.position,g.index.getX(i));
        if(p.z>partitionZ)continue;
        const t=(door-z)/(p.z-z);
        if(Math.abs(x+t*(p.x-x))>plan.doorW/2||y+t*(p.y-y)<plan.floorY)continue;
        assert.ok(tiles.visible&&i>=start&&i<start+count);
        visible++;
      }
      pass.restore();
      assert.equal(tiles.geometry,g);
    }
  }
  assert.ok(visible>10000);
});
