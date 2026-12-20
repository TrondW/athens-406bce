import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {DirectionalLight,Frustum,Group,Matrix4,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {AthensInteriorStreamer} from '../src/streaming/interior_streamer.js';
import {roomVisibility} from '../src/core/gl-rooms.js';
import {createBatchPass,prepareGLBatch} from '../src/core/gl-batches.js';
import {streetRuns} from '../src/core/gl-sections.js';
import {profileFrame} from '../tools/city-profile.js';

test('a walk through the eight doors trims complete faces and preserves the reflected and sunlit street',t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(url==='/src/data/doorway-herm.bin'
    ?readFileSync(new URL('../src/data/doorway-herm.bin',import.meta.url)):'{}'));
  const stream=offlineMonument(()=>new AthensInteriorStreamer(new Group(),{people:false}));
  const {entries,root,precinctGroup:worldRoot}=stream;
  const camera=new PerspectiveCamera(56,16/9,.12,2000);
  const sun=new DirectionalLight(),batchPass=createBatchPass(sun,camera);
  const renderer={shadowMap:{enabled:true,needsUpdate:false},domElement:{height:1080}};
  const original=new Map(),p=new Vector3();
  for(const mesh of worldRoot.children){
    const g=mesh.geometry,parts=mesh.userData.facadeSections;
    if(!parts)continue;
    assert.ok(!mesh.material.transparent&&!mesh.userData.walkable&&!g.index);
    const pos=g.attributes.position;
    let cursor=0;
    for(const {start,end,bound} of parts){
      assert.equal(start,cursor);
      assert.ok(end>start&&end%3===0);
      for(let i=start;i<end;i++)assert.ok(bound.containsPoint(p.fromBufferAttribute(pos,i)));
      cursor=end;
    }
    assert.equal(cursor,pos.count);
    original.set(mesh,g);
    prepareGLBatch(mesh);
    const runs=streetRuns(g);
    assert.ok(runs.length>parts.length);
    cursor=0;
    for(const {start,end,bound,box} of runs){
      assert.equal(start,cursor);
      assert.ok(end>start&&end%3===0);
      assert.ok(parts.some(p=>p.start<=start&&p.end>=end));
      for(let i=start;i<end;i++){
        p.fromBufferAttribute(pos,i);
        assert.ok(bound.containsPoint(p)&&box.containsPoint(p));
      }
      cursor=end;
    }
    assert.equal(cursor,pos.count);
    batchPass.solids.push(mesh);
  }
  assert.ok(original.size>=8);
  batchPass.terrain=roomVisibility(entries,root);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-100,right:100,top:100,bottom:-100,near:1,far:500});
  sun.shadow.camera.updateProjectionMatrix();
  function full(){
    for(const [m,g] of original){
      assert.equal(m.geometry,g);
      assert.ok(m.visible);
      assert.deepEqual(g.drawRange,{start:0,count:Infinity});
    }
  }
  const walls=[...worldRoot.children,...entries.flatMap(({shell})=>shell.group.children)]
    .filter(m=>m.material?.name==='stone:mudbrick');
  const ray=new Raycaster();
  let blocked=0,partial=0;
  for(const [i,{spec,floorY}] of entries.entries()){
    root.position.set(i%2?-512:0,12,256);
    root.updateMatrixWorld(true);
    const frame=new Matrix4().makeRotationY(spec.rotY).setPosition(spec.x,floorY,spec.z);
    const point=(x,y,z)=>new Vector3(x,y,z).applyMatrix4(frame).add(root.position);
    sun.position.copy(point(0,100,15));
    sun.target.position.copy(point(0,0,0));
    sun.updateMatrixWorld();sun.target.updateMatrixWorld();
    for(const z of [spec.d/2+1,2.2,-1]){
      camera.position.copy(point(.08,1.68,z));
      camera.lookAt(point(0,.9,z<0?12:-6));
      camera.updateMatrixWorld();
      const before=profileFrame({camera,worldRoot});
      const frustum=new Frustum().setFromProjectionMatrix(
        new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      batchPass.beforeRender(renderer,root,camera);
      for(const [m,g] of original){
        const {start,count}=m.geometry.drawRange;
        assert.equal(m.geometry.attributes.position,g.attributes.position);
        assert.equal(m.geometry.attributes.uv,g.attributes.uv);
        // The compact eye index contains several disjoint runs. Read back
        // every submitted source vertex, verifying order and completeness.
        const index=m.geometry.index;
        let cursor=start;
        const end=Math.min(start+count,index?.count??g.attributes.position.count);
        const first=()=>cursor>=end?Infinity:index?index.getX(cursor):cursor;
        const visible=new Set();
        for(const part of streetRuns(g)){
          if(m.visible&&first()<part.end){
            assert.equal(first(),part.start);
            for(let k=part.start;k<part.end;k++,cursor++)assert.equal(first(),k);
            visible.add(part.start);
            continue;
          }
          const sphere=part.bound.clone().applyMatrix4(m.matrixWorld);
          if(!frustum.intersectsSphere(sphere))continue;
          // Anything removed inside the lens must be behind real masonry.
          for(let k=part.start;k<part.end;k+=127){
            p.fromBufferAttribute(g.attributes.position,k).applyMatrix4(m.matrixWorld);
            if(!frustum.containsPoint(p))continue;
            ray.far=p.distanceTo(camera.position);
            ray.set(camera.position,p.sub(camera.position).normalize());
            assert.ok(ray.intersectObjects(walls,false).length,spec.id+' '+z+' '+m.name);
            blocked++;
          }
        }
        if(m.visible){
          assert.equal(cursor,end);
          for(const face of m.userData.facadeSections){
            const runs=streetRuns(g).filter(p=>p.start>=face.start&&p.end<=face.end);
            const kept=runs.filter(p=>visible.has(p.start)).length;
            if(kept&&kept<runs.length)partial++;
          }
        }
      }
      const actual=profileFrame({camera,worldRoot});
      assert.ok(actual.meshes<=before.meshes);
      if(z>0)assert.ok(before.triangles-actual.triangles>80000,spec.id);
      batchPass.restore();full();
      const reflection=camera.clone();
      reflection.rotateY(Math.PI);reflection.updateMatrixWorld();
      const reflected=profileFrame({camera:reflection,worldRoot});
      batchPass.beforeRender(renderer,root,reflection);full();
      assert.deepEqual(profileFrame({camera:reflection,worldRoot,batchPass}),reflected);
      batchPass.restore();
      const measured=profileFrame({camera,worldRoot,batchPass});
      assert.equal(measured.eyeTriangles,actual.triangles);
      assert.equal(measured.eyeMeshes,actual.meshes);
      renderer.shadowMap.needsUpdate=true;
      batchPass.beforeRender(renderer,root,camera);
      for(const [mesh,g] of original)if(mesh.castShadow){
        assert.ok(mesh.visible);
        assert.equal(mesh.geometry,g);
      }
      batchPass.restore();full();
      renderer.shadowMap.needsUpdate=false;
    }
  }
  assert.ok(blocked>100);
  assert.ok(partial>0);
});
