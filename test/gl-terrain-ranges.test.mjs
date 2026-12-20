import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,DirectionalLight,Group,Mesh,PerspectiveCamera,PlaneGeometry,Vector3} from 'three';
import {streetRuns,terrainRuns} from '../src/core/gl-sections.js';
import {terrainTiles} from '../src/world/terrain-tiles.js';
import {createBatchPass,prepareGLBatch} from '../src/core/gl-batches.js';
import {profileFrame} from '../tools/city-profile.js';

test('terrain bands clip only whole off-screen faces across seams, jitter and rebases',()=>{
  const grid=new PlaneGeometry(240,240,128,128).rotateX(-Math.PI/2);
  const p=grid.attributes.position,point=new Vector3();
  for(let i=0;i<p.count;i++)p.setY(i,Math.sin(.13*p.getX(i))+Math.cos(.07*p.getZ(i)));
  const root=new Group(),camera=new PerspectiveCamera(42,16/9,.12,2000);
  const sun=new DirectionalLight(),pass=createBatchPass(sun,camera);
  const renderer={shadowMap:{enabled:true},domElement:{height:810}};
  const mesh=new Mesh(grid);
  mesh.name='terrain-core-2400m';
  const tiles=terrainTiles(mesh,128,2),original=tiles.map(m=>m.geometry);
  root.add(...tiles);
  for(const m of tiles){
    prepareGLBatch(m);
    const g=m.geometry,rows=streetRuns(g);
    assert.ok(rows.length>2);
    assert.equal(streetRuns(g.clone()),undefined);
    let cursor=0;
    for(const row of rows){
      assert.equal(row.start,cursor);
      assert.equal(row.end%6,0);
      for(let i=row.start;i<row.end;i++)
        assert.ok(row.box.containsPoint(point.fromBufferAttribute(p,g.index.getX(i))));
      cursor=row.end;
    }
    assert.equal(cursor,g.index.count);
    pass.solids.push(m);
  }
  function full(){
    for(const [i,m] of tiles.entries()){
      assert.ok(m.visible);
      assert.equal(m.geometry,original[i]);
      assert.deepEqual(m.geometry.drawRange,{start:0,count:Infinity});
    }
  }
  const engine={camera,worldRoot:root,batchPass:pass};
  for(const x of [-1,.002,.46]){
    root.position.set(x>0?-512:0,8,x>0?512:0);
    root.rotation.y=x>0?.113:0;
    root.updateMatrixWorld(true);
    camera.position.copy(root.localToWorld(new Vector3(x,7,-25)));
    camera.lookAt(root.localToWorld(new Vector3(0,0,-55)));
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9]+=.0006*x;
    camera.updateMatrixWorld();
    const before=profileFrame({camera,worldRoot:root});
    pass.beforeRender(renderer,root,camera);
    const lens=pass.profileEye(camera).frustum;
    const after=profileFrame({camera,worldRoot:root});
    assert.ok(after.triangles>0&&before.triangles>after.triangles+4000);
    assert.equal(pass.stats.triangles,before.triangles-after.triangles);
    for(const [k,m] of tiles.entries()){
      const g=original[k],{start,count}=m.geometry.drawRange;
      assert.equal(m.geometry.index,g.index);
      assert.equal(m.geometry.attributes.position,p);
      assert.equal(m.geometry.attributes.normal,grid.attributes.normal);
      if(!lens.intersectsObject(m))continue;
      for(let i=0;i<g.index.count;i+=3){
        if(m.visible&&i>=start&&i<start+count)continue;
        // All three corners must be outside the same clipping plane.
        let mask=63;
        for(let j=i;j<i+3;j++){
          point.fromBufferAttribute(p,g.index.getX(j)).applyMatrix4(m.matrixWorld);
          for(let q=0;q<6;q++)if(lens.planes[q].distanceToPoint(point)>=0)mask&=~(1<<q);
        }
        assert.ok(mask);
      }
    }
    pass.restore();
    full();
    const reflection=camera.clone();
    reflection.rotateY(Math.PI);
    reflection.updateMatrixWorld();
    pass.beforeRender(renderer,root,reflection);
    full();
    pass.restore();
    const measured=profileFrame(engine);
    assert.equal(measured.eyeTriangles,after.triangles);
    assert.equal(measured.eyeMeshes,after.meshes);

    // A closed room clips additional terrain, including after rebasing.
    // Check the actual oriented corners. A world-axis box around an
    // entire rotated tile row may intersect even when the row misses.
    const terrainBounds=new Box3(new Vector3(-8,-7,-36),new Vector3(8,9,-17)).applyMatrix4(root.matrixWorld);
    pass.terrain={begin:()=>true,occluded:()=>false,terrainBounds};
    pass.beforeRender(renderer,root,camera);
    const indoor=profileFrame({camera,worldRoot:root});
    assert.ok(indoor.triangles>0&&indoor.triangles<after.triangles);
    for(const [k,m] of tiles.entries()){
      const {start,count}=m.geometry.drawRange;
      const bounds=terrainBounds.clone().applyMatrix4(m.matrixWorld.clone().invert());
      for(const row of streetRuns(original[k])){
        if(m.visible&&row.start>=start&&row.end<=start+count)continue;
        if(!row.box.intersectsBox(bounds))continue;
        let mask=63;
        const {min,max}=row.box;
        for(let i=0;i<8;i++){
          point.set(i&1?min.x:max.x,i&2?min.y:max.y,i&4?min.z:max.z).applyMatrix4(m.matrixWorld);
          for(let q=0;q<6;q++)if(lens.planes[q].distanceToPoint(point)>=0)mask&=~(1<<q);
        }
        assert.ok(mask);
      }
    }
    pass.restore();
    pass.terrain=null;
    full();
  }
  // Ground does not normally cast. Even if a tile becomes a caster,
  // its whole original range must be available to the next sun map.
  for(const m of tiles)m.castShadow=true;
  sun.castShadow=true;
  sun.position.copy(root.position).add(new Vector3(0,200,20));
  sun.target.position.copy(root.position);
  sun.updateMatrixWorld();sun.target.updateMatrixWorld();
  Object.assign(sun.shadow.camera,{left:-200,right:200,top:200,bottom:-200,near:1,far:500});
  sun.shadow.camera.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate=true;
  pass.beforeRender(renderer,root,camera);
  full();
  pass.restore();
  renderer.shadowMap.needsUpdate=false;
  // Displacement can move a triangle into the eye. A stale index or
  // stale position bound must also fall back to the full draw.
  mesh.material.displacementMap={};
  pass.beforeRender(renderer,root,camera);
  full();
  pass.restore();
  mesh.material.displacementMap=null;
  for(const g of original){
    g.index.needsUpdate=true;
    assert.equal(streetRuns(g),undefined);
  }
  pass.beforeRender(renderer,root,camera);
  full();
  pass.restore();
});

test('only static terrain uses tile rows and edits invalidate the recorded bounds',()=>{
  const grid=new PlaneGeometry(50,50,32,32);
  grid.addGroup(0,grid.index.count,0);
  const mesh=new Mesh(grid);
  mesh.name='terrain-macro-30km-3';
  assert.equal(terrainRuns(mesh),undefined);
  mesh.geometry=grid.toNonIndexed();
  assert.equal(terrainRuns(mesh),undefined);
  mesh.geometry=grid.clone();
  mesh.geometry.clearGroups();
  mesh.material.displacementMap={};
  assert.equal(terrainRuns(mesh),undefined);
  mesh.material.displacementMap=null;
  mesh.name='other';
  assert.equal(terrainRuns(mesh),undefined);
  mesh.name='terrain-macro-30km-3';
  const rows=terrainRuns(mesh);
  assert.ok(rows.length>1);
  assert.equal(streetRuns(mesh.geometry),rows);
  mesh.geometry.attributes.position.needsUpdate=true;
  assert.equal(streetRuns(mesh.geometry),undefined);
});
