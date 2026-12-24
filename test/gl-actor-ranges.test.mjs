import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,DirectionalLight,InstancedBufferAttribute,InstancedMesh,Matrix4,
  MeshStandardMaterial,PerspectiveCamera,Scene,Sphere,Vector3} from 'three';
import {createBatchPass,prepareGLBatch} from '../src/core/gl-batches.js';
import {declareRole} from '../src/core/roles.js';
import {profileFrame} from '../tools/city-profile.js';

function setup(){
  const root=new Scene(),eye=new PerspectiveCamera(36,1,.1,100);
  const sun=new DirectionalLight();
  sun.position.set(19,1,50);sun.target.position.set(19,1,-12);sun.castShadow=true;
  root.add(eye,sun,sun.target);
  const renderer={shadowMap:{enabled:true},domElement:{height:810}};
  const batchPass=createBatchPass(sun,eye);
  const matrices=new Matrix4();
  const parts=['citizens:hero-tripods-hero_woman_hebe','citizens:dyn-hero-hero_elder_staff:mat_hair',
    'citizens:mid-mid_sophocles:mat_prop_wood'].map((name,index)=>{
    const mesh=new InstancedMesh(new BoxGeometry(.6,1.8,.4).translate(0,.9,0),new MeshStandardMaterial(),3);
    mesh.geometry.setAttribute('aCitMotion',new InstancedBufferAttribute(new Float32Array(12).fill(.41),4));
    mesh.boundingSphere=new Sphere(new Vector3(0,.94,-12),24);
    mesh.count=0;mesh.name=name;declareRole(mesh,{moves:'portrait',...(name.includes('elder_staff')?{staff:true}:{})});mesh.castShadow=index<2;
    prepareGLBatch(mesh);
    assert.equal(mesh.userData.actorEnvelope,true);
    assert.ok(!mesh.userData.filteredTrees);
    mesh.count=3;
    root.add(mesh);
    batchPass.solids.push(mesh);
    return mesh;
  });
  for(const mesh of parts)mesh.instanceMatrix=parts[0].instanceMatrix;
  const xPos=(x,i)=>parts[0].setMatrixAt(i,matrices.makeTranslation(x,0,-12));
  [0,-19,19].forEach(xPos);
  function draw(shadow=false,camera=eye){
    root.updateMatrixWorld(true);camera.updateMatrixWorld();
    renderer.shadowMap.needsUpdate=shadow;
    batchPass.beforeRender(renderer,root,camera);
    const counts=parts.map(m=>m.visible?m.count:0);
    batchPass.restore();
    assert.ok(parts.every(m=>m.visible&&m.count===3));
    return counts;
  }
  return {parts,eye,xPos,draw,batchPass,report:()=>profileFrame({worldRoot:root,batchPass,camera:eye})};
}

test('people outside the lens cast shadows on refresh without overwriting shared identity or pose',()=>{
  const {parts,eye,draw,report,batchPass}=setup();
  const source=parts[0].instanceMatrix.array.slice();
  assert.deepEqual(draw(),[1,1,1]);
  assert.equal(report().triangles,36);
  assert.equal(batchPass.stats.actorTrianglesSkipped,72);
  assert.equal(report().frustumTriangles,108);
  assert.deepEqual(draw(true),[3,3,1]);
  assert.equal(report().triangles,84);
  assert.equal(batchPass.stats.actorTrianglesSkipped,24);
  const mirror=eye.clone();mirror.position.x=19;
  assert.deepEqual(draw(false,mirror),[3,3,3]);
  assert.deepEqual(draw(),[1,1,1]);
  assert.deepEqual(parts[0].instanceMatrix.array,source);
  assert.equal(parts[0].instanceMatrix.version,0);
  assert.ok(parts.every(m=>m.geometry.attributes.aCitMotion.array.every(v=>v===Math.fround(.41))));
});

test('a clear middle slot, a grazing arm and a wall each change the active actor range',()=>{
  const {xPos,draw,batchPass,report}=setup();
  xPos(-19,0);xPos(0,1);
  assert.deepEqual(draw(),[2,2,2]);
  xPos(5,2);
  assert.deepEqual(draw(),[3,3,3]);
  batchPass.terrain={begin:()=>true,occluded:()=>true};
  assert.deepEqual(draw(),[0,0,0]);
  assert.equal(report().triangles,0);
  xPos(19,2);
  assert.deepEqual(draw(true),[3,3,0]);
  batchPass.terrain=null;
  assert.deepEqual(draw(),[2,2,2]);
});

test('a resting portrait clears the lens before the reach of its moving arms or staff',()=>{
  const {parts,xPos,draw}=setup();
  const motion=new InstancedBufferAttribute(new Float32Array(12),4);
  const gaze=new InstancedBufferAttribute(new Float32Array(9),3);
  for(const m of parts){
    m.material.userData.citizen={rig:{}};
    m.geometry.setAttribute('aCitMotion',motion);
    m.geometry.setAttribute('aCitGaze',gaze);
    prepareGLBatch(m);
  }
  xPos(5,0);
  assert.deepEqual(draw(),[0,1,0]);
  assert.deepEqual(draw(true),[3,3,0]);
  motion.setX(0,-.8);
  assert.deepEqual(draw(),[1,1,1]);
  motion.setX(0,2);
  assert.deepEqual(draw(),[1,1,1]);
  motion.setX(0,0);
  parts[2].geometry.setAttribute('aCitGaze',gaze.clone().setX(0,.8));
  assert.deepEqual(draw(),[0,1,1]);
  xPos(4.7,0);
  assert.deepEqual(draw(),[1,1,1]);
});

test('the last promotion leaving the camera never hides a returning walker after a world shift',()=>{
  const {xPos,eye,parts,draw}=setup();
  xPos(10,0);
  assert.deepEqual(draw(),[0,0,0]);
  eye.position.set(-512,0,512);
  for(const part of parts)part.position.copy(eye.position);
  xPos(0,0);
  assert.deepEqual(draw(),[1,1,1]);
  xPos(0,2);
  assert.deepEqual(draw(),[3,3,3]);
});

test('standing neighbours and seated spectators behind the courtyard wall skip shared parts together',()=>{
  const {parts,batchPass,draw}=setup();
  const names=['citizens:tripods_theatre-woman_peplos','citizens:tripods_theatre-woman_peplos:mat_skin',
    'citizens:seated_man'];
  parts.forEach((m,i)=>{m.name=names[i];declareRole(m,{moves:i<2?'walker':'sitter'});prepareGLBatch(m)});
  let calls=0;
  batchPass.terrain={begin:()=>true,occluded:s=>{calls++;return s.center.z<0}};
  assert.deepEqual(draw(),[0,0,0]);
  assert.equal(calls,2);
  assert.equal(parts[0].userData.actorRadius,1.72);
  assert.equal(parts[2].userData.actorCentre,.68);
  parts[1].position.x=19;
  assert.deepEqual(draw(),[0,0,0]);
  assert.equal(calls,5);
  batchPass.terrain=null;
  assert.deepEqual(draw(),[1,2,1]);
  // The shifted second slot sits at x=0, in the eye even during a refresh.
  assert.deepEqual(draw(true),[3,2,1]);
});

test('scattered spectators keep their dyes, expressions and feet through a shadow refresh and turn',()=>{
  const {parts,eye,batchPass,xPos,report}=setup(),root=eye.parent;
  const matrix=parts[0].instanceMatrix;
  const originals=parts.map(m=>m.geometry);
  const attrs=['aCitMotion','aCitChiton','aCitGaze','aCitSoles','aCitHair','aCitSkin','aCitHim'];
  for(const g of originals)g.clearGroups();
  for(const [channel,name] of attrs.entries()){
    const size=channel===0||channel===3?4:3;
    const a=new InstancedBufferAttribute(Float32Array.from({length:3*size},(_,i)=>100*channel+i),size);
    for(const g of originals)g.setAttribute(name,a);
  }
  const draw=(shadow,ids,camera=eye)=>{
    root.updateMatrixWorld(true);camera.updateMatrixWorld();
    batchPass.beforeRender({shadowMap:{enabled:true,needsUpdate:shadow},domElement:{height:810}},root,camera);
    for(const [i,m] of parts.entries()){
      const expected=ids[i];
      assert.equal(m.count,expected.length);
      for(const [slot,actual] of expected.entries()){
        const pose=new Matrix4();
        m.getMatrixAt(slot,pose);
        assert.deepEqual(pose.toArray(),Array.from(matrix.array.slice(actual*16,actual*16+16)));
        for(const name of attrs){
          const a=m.geometry.attributes[name],b=originals[i].attributes[name];
          for(let k=0;k<b.itemSize;k++)assert.equal(a.getComponent(slot,k),b.getComponent(actual,k),name);
        }
      }
      assert.equal(m.geometry.index,originals[i].index);
      assert.equal(m.geometry.attributes.position,originals[i].attributes.position);
    }
    assert.equal(parts[0].instanceMatrix===parts[1].instanceMatrix,ids[0].length===ids[1].length);
    const streams=parts.map(m=>m.geometry.attributes);
    batchPass.restore();
    parts.forEach((m,i)=>{
      assert.equal(m.instanceMatrix,matrix);assert.equal(m.count,3);
      assert.equal(m.geometry,originals[i]);assert.ok(m.visible);
    });
    return streams;
  };
  // Slot 1 is hidden. Slot 2 casts back into the frame even though only
  // slot 0 is visible in the eye. A reflection always uses the full list.
  const [casting]=draw(true,[[0,2],[0,2],[0]]);
  assert.equal(report().triangles,60);
  draw(false,[[0,1,2],[0,1,2],[0,1,2]],eye.clone());
  xPos(1,2);matrix.needsUpdate=true;
  const pick=[[0,2],[0,2],[0,2]];
  const [first,second]=draw(false,pick);
  assert.equal(first.aCitMotion,second.aCitMotion);
  assert.notEqual(first.aCitMotion,casting.aCitMotion);
  assert.equal(report().triangles,72);
  const dye=first.aCitChiton.version,voice=first.aCitMotion.version;
  assert.equal(draw(false,pick)[0].aCitMotion.version,voice);
  originals[0].attributes.aCitMotion.setX(2,-.87).needsUpdate=true;
  const [speaking]=draw(false,pick);
  assert.equal(speaking.aCitMotion.getX(1),Math.fround(-.87));
  assert.equal(casting.aCitMotion.getX(1),8);
  assert.equal(speaking.aCitMotion.version,voice+1);
  assert.equal(speaking.aCitChiton.version,dye);
  // Same number of people, different identities. One sibling has moved
  // to a different parent transform and must get an independent stream.
  xPos(19,0);xPos(-1,1);matrix.needsUpdate=true;
  parts[2].position.x=-19;
  draw(false,[[1,2],[1,2],[0]]);
  parts[2].position.x=0;
  draw(false,[[1,2],[1,2],[1,2]]);
  // An asynchronously replaced binding is not the same as a version
  // bump. Fall back to the source slots for just the affected geometry.
  originals[0].setAttribute('aCitHair',originals[0].attributes.aCitHair.clone().setX(1,.74));
  draw(false,[[0,1,2],[1,2],[1,2]]);
  draw(true,[[0,1,2],[0,1,2],[1,2]]);
});

test('Weaver room walls hide the distant population while the open door reveals passers-by',async()=>{
  const {buildEnterableShell,HERO_ENTERABLE_BUILDINGS}=await import('../src/streaming/interior_streamer.js');
  const {roomVisibility}=await import('../src/core/gl-rooms.js');
  const {roomCamera}=await import('../tools/city-scenes.mjs');
  const spec=HERO_ENTERABLE_BUILDINGS.find(h=>h.id==='weavers-house');
  const materials=new Proxy({},{get:(m,name)=>m[name]??=new MeshStandardMaterial({name})});
  const shell=buildEnterableShell(spec,materials,{geometryOnly:true});
  const {eye,batchPass,draw,parts,report}=setup();
  const root=eye.parent,floorY=100;
  batchPass.terrain=roomVisibility([{spec,shell,floorY}],root);
  const [x,z,yaw,pitch]=roomCamera(spec,'inside');
  eye.position.set(x,floorY+1.67,z);
  eye.rotation.set(pitch,yaw,0,'YXZ');
  eye.fov=56;eye.aspect=16/9;eye.far=20000;eye.updateProjectionMatrix();
  const world=new Matrix4().makeRotationY(spec.rotY).setPosition(spec.x,floorY,spec.z);
  for(const [i,d] of [-70,-40,12].entries())
    parts[0].setMatrixAt(i,new Matrix4().makeTranslation(0,0,d).premultiply(world));
  parts[0].instanceMatrix.needsUpdate=true;
  const names=['citizens:tripods_theatre-woman_peplos','citizens:road_tripods-woman_chiton',
    'citizens:melite_kydathenaion-elder_staff'];
  for(const [i,m] of parts.entries()){
    m.name=names[i];m.computeBoundingSphere();
    m.geometry.clearGroups();
    m.geometry.setAttribute('aCitChiton',new InstancedBufferAttribute(new Float32Array(9),3));
    prepareGLBatch(m);
  }
  assert.deepEqual(draw(),[0,0,0]);
  assert.equal(report().frustumTriangles,108);
  assert.equal(report().triangles,0);
  eye.rotation.y+=Math.PI;
  assert.deepEqual(draw(),[1,1,1]);
  assert.equal(report().triangles,36);
  eye.rotation.y-=Math.PI;
  assert.deepEqual(draw(),[0,0,0]);
});

test('unrecognised instance layouts keep source indices even with a hole before the last visible actor',async()=>{
  const {BufferAttribute,InstancedInterleavedBuffer,InterleavedBufferAttribute}=await import('three');
  const fallback=[
    (m,g)=>g.addGroup(0,6,0),
    (m,g)=>g.setDrawRange(3,18),
    (m,g)=>{m.instanceColor=new InstancedBufferAttribute(new Float32Array(9),3)},
    (m,g)=>g.setAttribute('aCitHair',new InstancedBufferAttribute(new Float32Array(6),3)),
    (m,g)=>g.setAttribute('aCitHair',new InstancedBufferAttribute(new Float32Array(9),3,false,2)),
    (m,g)=>g.setAttribute('aCitGaze',new BufferAttribute(new Float32Array(9),3)),
    (m,g)=>g.setAttribute('tone',new InterleavedBufferAttribute(
      new InstancedInterleavedBuffer(new Float32Array(12),4),3,0)),
  ];
  for(const change of fallback){
    const {parts,draw,xPos}=setup();
    xPos(-19,0);xPos(1,1);
    for(const m of parts){
      m.geometry.clearGroups();
      m.geometry.setAttribute('aCitChiton',new InstancedBufferAttribute(new Float32Array(9),3));
      change(m,m.geometry);
    }
    assert.deepEqual(draw(),[2,2,2],String(change));
  }
});
