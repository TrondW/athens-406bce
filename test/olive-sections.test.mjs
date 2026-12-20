import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DirectionalLight,Frustum,Group,Matrix4,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {branchIndex} from '../src/core/gl-olive.js';
import {sacredOlive,streetOlive} from '../src/world/sacred_olive.js';
import {prepareGLBatch,createBatchPass} from '../src/core/gl-batches.js';

test('each olive shoulder registers its bark to the bole without folding the mesh or splitting the seam',()=>{
  const tree=sacredOlive(0,0,p=>.47-.13*p.x-.065*p.z);
  const {index,attributes:{position,normal,color,uv}}=tree.geometry;
  const ends=tree.userData.branchEnds;
  const a=new Vector3(),b=new Vector3(),c=new Vector3();
  const read=(v,i,attr=position)=>v.fromBufferAttribute(attr,i);
  const roots=45*23;
  const sections=Array.from({length:9},(_,i)=>[roots+i*130,13,10]);
  for(const j of [0,1,3,4,5])sections.push([index.getX(ends[1+9*j]),18,13]);
  for(const [start,stride,rows] of sections){
    let registered=false;
    for(let i=start;i<start+stride*rows;i+=stride){
      const end=i+stride-1;
      for(const attr of [position,normal,color])assert.ok(read(a,i,attr).distanceTo(read(b,end,attr))<.00001);
      assert.ok(Math.abs(uv.getX(end)-uv.getX(i)-1)<.00001);
      for(let j=i;j<end;j++){
        assert.ok(uv.getY(j)<0);
        for(let k=0;!registered&&k<roots;k++)if(Math.abs(uv.getX(j)-uv.getX(k))<.00001&&
          Math.abs(uv.getY(j)-uv.getY(k))<.00001&&read(a,j).distanceTo(read(b,k))<.16)registered=true;
      }
    }
    assert.ok(registered,'bark registration at '+start);
    const face=new Vector3();
    for(let j=0;j<rows-1;j++)for(let k=0;k<stride-1;k++){
      const i=start+j*stride+k;
      for(const [u,v,w] of [[i,i+stride,i+1],[i+1,i+stride,i+stride+1]]){
        face.crossVectors(read(b,v).sub(read(a,u)),read(c,w).sub(a));
        for(const t of [u,v,w])assert.ok(read(a,t,normal).dot(face)>0,'fold at '+t);
      }
    }
  }
});

test('the olive fork shares its upper rim and shelters the other branch heels inside the bole',()=>{
  const tree=sacredOlive(0,0,()=>.4825);
  const {index,attributes:{position,uv}}=tree.geometry;
  const ends=tree.userData.branchEnds;
  const point=i=>new Vector3().fromBufferAttribute(position,i);
  const rim=22*45;
  // Every open upper edge of the 44-sided trunk has an opposing edge
  // in the extension, sharing positions, shading and the bark chart.
  const joined=new Set();
  const leader=ends[1+2*9];
  for(let i=leader;i<leader+66*3;i+=3){
    for(let j=0;j<3;j++){
      const a=index.getX(i+j),b=index.getX(i+(j+1)%3);
      if(b>=rim&&b<rim+44&&a===b+1)joined.add(b);
      assert.ok(Math.abs(uv.getX(a)-uv.getX(b))<.10);
      assert.ok(Math.abs(uv.getY(a)-uv.getY(b))<.16);
    }
  }
  assert.equal(joined.size,44);
  for(let i=0;i<=44;i++)assert.ok(position.getY(i)<.4825);
  // Shoot through the trunk in opposing directions from every vertex
  // of each heel. Exposed rims either miss or hit an outside face.
  tree.geometry.setDrawRange(0,ends[0]);
  const ray=new Raycaster();
  for(let limb=0;limb<6;limb++){
    if(limb===2)continue;
    const base=index.getX(ends[1+9*limb]);
    for(let i=base;i<base+17;i++){
      for(const d of [new Vector3(1,0,0),new Vector3(-1,0,0)]){
        ray.set(point(i),d);
        const [hit]=ray.intersectObject(tree);
        assert.ok(hit&&hit.distance>.1&&hit.face.normal.dot(d)>0);
      }
    }
  }
});

test('street olive keeps every branch in view through wind, origin shifts, sunlight and reflections',()=>{
  const root=new Group(),tree=streetOlive(()=>95.8066);
  root.add(tree);
  const g=tree.geometry,{position,uv}=g.attributes,index=g.index.array;
  const eye=new PerspectiveCamera(56,16/9,.1,1800);
  const sun=new DirectionalLight();
  sun.castShadow=true;
  const renderer={domElement:{height:810},shadowMap:{enabled:true}};
  const pass=createBatchPass(sun,eye);
  prepareGLBatch(tree);
  pass.solids.push(tree);
  function full(){
    assert.ok(tree.visible);
    assert.equal(tree.geometry,g);
    assert.equal(tree.geometry.index.array,index);
    assert.deepEqual(g.drawRange,{start:0,count:Infinity});
  }
  const v=new Vector3(),wind=new Vector3(1,.46,.35);
  function inspect(){
    const frustum=new Frustum().setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
    assert.ok(frustum.intersectsObject(tree));
    pass.beforeRender(renderer,root,eye);
    const {start,count}=tree.geometry.drawRange,sorted=tree.geometry.index.array;
    assert.equal(tree.geometry.attributes.position,position);
    assert.equal(tree.geometry.attributes.uv,uv);
    const kept=new Set(tree.visible?sorted.subarray(start,start+count):[]);
    for(let i=0;i<position.count;i++){
      if(kept.has(i))continue;
      for(const gust of [-.05,0,.05]){
        v.fromBufferAttribute(position,i).addScaledVector(wind,gust*Math.max(uv.getY(i),0));
        assert.ok(!frustum.containsPoint(v.applyMatrix4(tree.matrixWorld)),'missing visible vertex '+i);
      }
    }
    const submitted=tree.visible?Math.min(count,index.length):0;
    assert.equal(3*pass.stats.triangles,index.length-submitted);
    pass.restore();
    full();
    pass.beforeRender(renderer,root,eye.clone());
    full();
    pass.restore();
    renderer.shadowMap.needsUpdate=true;
    pass.beforeRender(renderer,root,eye);
    full();
    pass.restore();
    renderer.shadowMap.needsUpdate=false;
    return submitted;
  }
  // Sorting changes the submission order only. Each complete limb uses
  // the original vertices, triangle order and winding, even in high wind.
  const crown=branchIndex(tree),limbs=new Map();
  let start=0;
  for(const end of tree.userData.branchEnds){
    limbs.set(index[start],index.subarray(start,end));
    start=end;
  }
  assert.equal(start,index.length);
  for(const {start,end,bound} of crown.sections){
    const actual=crown.index.array.subarray(start,end);
    assert.deepEqual(actual,limbs.get(actual[0]));
    limbs.delete(actual[0]);
    for(const i of actual){
      const travel=.05*Math.max(uv.getY(i),0);
      v.fromBufferAttribute(position,i).addScaledVector(wind,travel);
      assert.ok(bound.containsPoint(v));
      assert.ok(bound.containsPoint(v.addScaledVector(wind,-2*travel)));
    }
  }
  assert.equal(limbs.size,0);
  let market;
  for(const shift of [0,-512]){
    root.position.set(shift,0,shift*.5);
    root.updateMatrixWorld();
    sun.target.position.copy(tree.position).add(root.position);
    sun.position.copy(sun.target.position).add(new Vector3(0,80,20));
    sun.target.updateMatrixWorld();sun.updateMatrixWorld();
    // Beside the stall, then a tighter conversation looking past the crown.
    eye.position.set(218.5,97.036,62.5).add(root.position);
    eye.quaternion.set(.002428,-.237702,.000594,.971335).normalize();
    eye.fov=56;eye.updateProjectionMatrix();eye.updateMatrixWorld();
    const grazing=inspect();
    assert.ok(grazing>0&&grazing<index.length*.6);
    if(market!==undefined)assert.equal(grazing,market);
    market=grazing;
    eye.position.set(219.532,96.74,62.199).add(root.position);
    eye.quaternion.set(-.02556,-.57225,-.01785,.81949).normalize();
    eye.fov=24.63;eye.updateProjectionMatrix();eye.updateMatrixWorld();
    assert.equal(inspect(),0);
    eye.position.set(215.74,96,73).add(root.position);
    eye.lookAt(215.74+shift,98.5,60.39+shift*.5);
    eye.fov=56;eye.updateProjectionMatrix();eye.updateMatrixWorld();
    assert.equal(inspect(),index.length);
  }
});
