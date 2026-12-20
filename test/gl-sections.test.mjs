import test from 'node:test';
import assert from 'node:assert/strict';
import {BufferGeometry,DirectionalLight,Float32BufferAttribute,Frustum,Matrix4,PerspectiveCamera,Vector3,Mesh,Group,MeshStandardMaterial} from 'three';
import {sectionGeometry,partitionStreets,streetRuns} from '../src/core/gl-sections.js';
import {createBatchPass,prepareGLBatch} from '../src/core/gl-batches.js';
import {profileFrame} from '../tools/city-profile.js';

test('a section encloses each complete triangle and preserves the survey attributes and winding',()=>{
  const g=new BufferGeometry(),v=new Vector3();
  const p=new Float32BufferAttribute([110,2,-3, 99,1,-5, 85,0,10, -101,1,9, -102,0,-2, -113,3,13],3);
  g.setAttribute('position',p);
  g.setAttribute('channel',new Float32BufferAttribute([0,0,0,1,1,1],1));
  for(const index of [null,[3,5,4,1,0,2,5,3,0]]){
    g.setIndex(index);
    const parts=sectionGeometry(g,100);
    const faces=[];
    assert.ok(parts.length>=2);
    for(const part of parts){
      assert.equal(part.attributes.position,p);
      assert.equal(part.attributes.channel,g.attributes.channel);
      for(const i of part.index.array){
        v.fromBufferAttribute(p,i);
        assert.ok(part.boundingBox.containsPoint(v));
        assert.ok(part.boundingSphere.distanceToPoint(v)<1e-6);
      }
      for(let i=0;i<part.index.count;i+=3)faces.push(part.index.array.slice(i,i+3).join(','));
    }
    assert.deepEqual(faces.sort(),index?['1,0,2','3,5,4','5,3,0']:['0,1,2','3,4,5']);
  }
});

test('only large opaque fixed strips split and every sector inherits its shadow and world placement',()=>{
  const group=new Group(),geometry=new BufferGeometry(),xyz=new Float32Array(30000*9);
  for(let i=0;i<xyz.length;i+=9)xyz.set([0,0,3,0,0,4,1,0,3].map((v,k)=>v+(k%3===0&&i>xyz.length/2?1100:0)),i);
  geometry.setAttribute('position',new Float32BufferAttribute(xyz,3));
  const m=new Mesh(geometry,new MeshStandardMaterial());
  m.name='themistoclean-city-wall:batched-shadow';
  m.position.set(9,20,-70);m.castShadow=true;
  const glass=m.clone();glass.material=m.material.clone();glass.material.transparent=true;
  const arbitrary=m.clone();arbitrary.name='elsewhere';
  group.add(m,glass,arbitrary);
  partitionStreets(group);
  assert.equal(group.children.length,4);
  const tile=group.children[3];
  assert.ok(tile.castShadow&&tile.position.equals(m.position));
  assert.equal(m.geometry.index.count+tile.geometry.index.count,90000);
  assert.equal(glass.geometry,geometry);
  assert.equal(arbitrary.geometry,geometry);
});

test('indexed city strips keep whole faces in the lens, including long diagonals, and restore the original shadow and picking draw',()=>{
  const g=new BufferGeometry(),xyz=[];
  for(let i=0;i<32001;i++){
    const x=.019*i;
    xyz.push(x,-1,-30,x+.019,-1,-30,i===1694?151:x,1,-30);
  }
  g.setAttribute('position',new Float32BufferAttribute(xyz,3));
  const root=new Group(),wall=new Mesh(g,new MeshStandardMaterial());
  wall.name='themistoclean-city-wall:batched-shadow';
  wall.castShadow=true;
  root.add(wall);
  partitionStreets(root);
  assert.equal(root.children.length,2);
  const source=wall.geometry,point=new Vector3();
  const sections=streetRuns(source);
  assert.equal(sections[0].start,0);
  assert.equal(sections.at(-1).end,source.index.count);
  for(const [j,{bound,start,end}] of sections.entries()){
    if(j)assert.equal(start,sections[j-1].end);
    for(let i=start;i<end;i++)
      assert.ok(bound.containsPoint(point.fromBufferAttribute(source.attributes.position,source.index.getX(i))));
  }
  const camera=new PerspectiveCamera(42,16/9,.12,2000),sun=new DirectionalLight();
  const pass=createBatchPass(sun,camera),renderer={shadowMap:{enabled:true},domElement:{height:810}};
  for(const m of root.children){
    prepareGLBatch(m);
    pass.solids.push(m);
  }
  const engine={worldRoot:root,camera,batchPass:pass};
  for(const dx of [0,-512]){
    root.position.set(dx,8,dx);root.updateMatrixWorld(true);
    for(const x of [150,65,265]){
      camera.position.set(x,0,0).add(root.position);camera.updateMatrixWorld();
      pass.beforeRender(renderer,root,camera);
      const {start,count}=wall.geometry.drawRange;
      assert.ok(start>0&&count>0&&start+count<source.index.count);
      assert.equal(wall.geometry.index,source.index);
      assert.equal(wall.geometry.attributes.position,source.attributes.position);
      assert.equal(profileFrame(engine).triangles,count/3);
      const view=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      for(let i=0;i<source.index.count;i++){
        if(i>=start&&i<start+count)continue;
        point.fromBufferAttribute(source.attributes.position,source.index.getX(i)).applyMatrix4(wall.matrixWorld);
        assert.ok(!view.containsPoint(point));
      }
      pass.restore();
      assert.equal(wall.geometry,source);
      assert.deepEqual(source.drawRange,{start:0,count:Infinity});
      pass.beforeRender(renderer,root,camera.clone());
      assert.equal(wall.geometry,source);
      pass.restore();
    }
  }
  sun.castShadow=true;
  sun.position.copy(camera.position).add(new Vector3(0,80,-30));
  sun.target.position.copy(camera.position).add(new Vector3(0,0,-30));
  sun.updateMatrixWorld();sun.target.updateMatrixWorld();
  renderer.shadowMap.needsUpdate=true;
  pass.beforeRender(renderer,root,camera);
  assert.ok(sun.shadow.getFrustum().intersectsObject(wall));
  assert.equal(wall.geometry,source);
  pass.restore();
  renderer.shadowMap.needsUpdate=false;
  source.setIndex(source.index.clone());
  assert.equal(streetRuns(source),undefined);
  pass.beforeRender(renderer,root,camera);
  assert.equal(wall.geometry,source);
  pass.restore();
});

test('unindexed walkable flights trim only the eye draw and reject stale runs after edits',()=>{
  const g=new BufferGeometry(),xyz=[];
  for(const x of [-50,0,50])for(let i=0;i<1920;i++)
    xyz.push(x,0,-10,x+1,0,-10,x,1,-10);
  g.setAttribute('position',new Float32BufferAttribute(xyz,3));
  g.computeBoundingSphere();
  const root=new Group(),stairs=new Mesh(g,new MeshStandardMaterial());
  stairs.name='athens-steep-road-stairs-mesh';
  stairs.userData.walkable=true;
  root.add(stairs);
  partitionStreets(root);
  prepareGLBatch(stairs);
  const camera=new PerspectiveCamera(55,16/9,.12,2000),pass=createBatchPass(new DirectionalLight(),camera);
  pass.solids.push(stairs);
  const renderer={shadowMap:{enabled:false},domElement:{height:810}};
  for(const x of [0,512]){
    root.position.x=camera.position.x=x;
    root.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    pass.beforeRender(renderer,root,camera);
    assert.equal(stairs.geometry.index,null);
    assert.deepEqual(stairs.geometry.drawRange,{start:5760,count:5760});
    assert.equal(stairs.geometry.attributes.position,g.attributes.position);
    pass.restore();
    assert.equal(stairs.geometry,g);
    assert.deepEqual(g.drawRange,{start:0,count:Infinity});
    assert.equal(root.children.length,1);
    assert.ok(stairs.userData.walkable);
    pass.beforeRender(renderer,root,camera.clone());
    assert.equal(stairs.geometry,g);
    pass.restore();
  }
  g.attributes.position.needsUpdate=true;
  pass.beforeRender(renderer,root,camera);
  assert.equal(stairs.geometry,g);
  pass.restore();
});

test('summit strips and market fittings retain exact face order and the sun keeps every caster',()=>{
  for(const [name,indexed] of [['Parthenon:gold',false],['Parthenon:gold',true],
    ['Tripods:painted-offerings',true],['room',false],['enterable-shell-precinct:static',false]]){
    const g=new BufferGeometry(),xyz=[],ids=[],section=192*3;
    for(let j=0;j<120;j++)for(let i=0;i<192;i++){
      const start=xyz.length/3,x=j<12||j>=108?0:j<28?3:40;
      xyz.push(x,0,-10,x+.25,0,-10,x,.25,-10);
      ids.push(start+1,start+2,start);
    }
    g.setAttribute('position',new Float32BufferAttribute(xyz,3));
    if(indexed)g.setIndex(ids);
    g.computeBoundingSphere();
    const root=new Group(),mesh=new Mesh(g,new MeshStandardMaterial());
    mesh.name=name;
    if(name==='room')mesh.userData.staticFittings=true;
    mesh.castShadow=true;
    root.add(mesh);
    prepareGLBatch(mesh);
    const camera=new PerspectiveCamera(20,1,.12,2000),sun=new DirectionalLight();
    const pass=createBatchPass(sun,camera),renderer={shadowMap:{enabled:true},domElement:{height:810}};
    pass.solids.push(mesh);
    function draw(x,firstEnd){
      root.updateMatrixWorld(true);
      camera.position.x=x+root.position.x;
      camera.updateMatrixWorld(true);
      pass.beforeRender(renderer,root,camera);
      const {index,drawRange,attributes}=mesh.geometry;
      assert.ok(index);
      assert.equal(attributes.position,g.attributes.position);
      assert.equal(drawRange.start,0);
      assert.equal(drawRange.count,(firstEnd+12)*section);
      for(let i=0;i<drawRange.count;i++){
        const j=i<firstEnd*section?i:i+(108-firstEnd)*section;
        assert.equal(index.getX(i),indexed?ids[j]:j);
      }
      pass.restore();
      assert.equal(mesh.geometry,g);
      return index;
    }
    const ix=draw(0,12),version=ix.version;
    ix.clearUpdateRanges();
    assert.equal(draw(0,12),ix);
    assert.equal(ix.version,version);
    draw(1.55,28);
    assert.equal(ix.updateRanges[0].start,12*section);
    // The first upload could be cancelled before the GPU sees it.
    draw(0,12);
    assert.equal(ix.updateRanges[0].start,12*section);
    root.position.x=-512;
    draw(1.55,28);
    sun.castShadow=true;
    sun.position.set(-512,20,-10);sun.target.position.set(-512,0,-10);
    sun.updateMatrixWorld(true);sun.target.updateMatrixWorld(true);
    renderer.shadowMap.needsUpdate=true;
    for(const eye of [camera,camera.clone()]){
      pass.beforeRender(renderer,root,eye);
      assert.equal(mesh.geometry,g);
      assert.ok(mesh.visible);
      pass.restore();
    }
    renderer.shadowMap.needsUpdate=false;
    draw(0,12);
    g.attributes.position.needsUpdate=true;
    pass.beforeRender(renderer,root,camera);
    assert.equal(mesh.geometry,g);
    pass.restore();
  }
});

test('distant window tiles share their UV seeds and restore all recesses when turning back',()=>{
  const g=new BufferGeometry(),xyz=[],uv=[];
  for(let j=0;j<240;j++)for(const x of [-205,0,205])for(let i=0;i<8;i++){
    xyz.push(x,0,-12,x+.25,0,-12,x,.25,-12);
    uv.push(j,0,j,1,j,.5);
  }
  g.setAttribute('position',new Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.computeBoundingSphere();
  const mesh=new Mesh(g,new MeshStandardMaterial()),root=new Group();
  mesh.name='neighborhoods:recess-merged:q1_0';
  root.add(mesh);
  prepareGLBatch(mesh);
  const camera=new PerspectiveCamera(45,1,.12,2000),pass=createBatchPass(new DirectionalLight(),camera);
  pass.solids.push(mesh);
  const renderer={shadowMap:{enabled:false},domElement:{height:810}};
  for(const x of [0,205,-205,0]){
    camera.position.x=x;
    camera.updateMatrixWorld(true);
    pass.beforeRender(renderer,root,camera);
    const {index,attributes,drawRange:{start,count}}=mesh.geometry;
    assert.equal(attributes.uv,g.attributes.uv);
    assert.equal(count,xyz.length/9);
    for(let i=0;i<count;i+=3){
      const id=index.getX(start+i);
      assert.equal(attributes.position.getX(id),x);
      assert.equal(attributes.uv.getX(id),Math.floor(i/24));
      assert.equal(index.getX(start+i+2),id+2);
    }
    pass.restore();
    assert.equal(mesh.geometry,g);
    assert.equal(g.index,null);
  }
});
