import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Color,InstancedMesh,Matrix4,MeshBasicMaterial,OrthographicCamera,PerspectiveCamera} from 'three/webgpu';
import {filterStaticCasters,selectForGL} from '../src/world/tree-batches.js';

test('one masonry upload supports the sun and the complete visible street without losing tints',()=>{
  const m=new InstancedMesh(new BoxGeometry(1,1,1),new MeshBasicMaterial(),5);
  const eye=new PerspectiveCamera(40,1,.1,70),sun=new OrthographicCamera(-3,3,3,-3,.1,70);
  eye.updateMatrixWorld();
  m.position.x=-300;m.updateMatrixWorld();m.castShadow=true;
  const xs=[-12,-2,12,15,2];
  const matrix=new Matrix4(),color=new Color();
  xs.forEach((x,i)=>{
    m.setMatrixAt(i,matrix.makeTranslation(300+x,0,-14));
    m.setColorAt(i,color.setRGB(i,.3,.6));
  });
  filterStaticCasters(m,.1);
  const members=()=>Array.from({length:m.count},(_,i)=>{
    m.getMatrixAt(i,matrix);
    m.getColorAt(i,color);
    assert.equal(matrix.elements[12]-300,xs[color.r]);
    return color.r;
  });
  const gl={isWebGLRenderer:true};
  function draw(x,shadow,primary){
    sun.position.x=x;
    sun.updateMatrixWorld();
    selectForGL(m,eye,sun);
    const version=m.instanceMatrix.version;
    const expected=[...new Set([...shadow,...primary])];
    assert.deepEqual(members(),expected);
    m.onBeforeShadow(gl,m,eye,sun);
    assert.deepEqual(members(),shadow);
    m.onAfterShadow(gl,m,eye,sun);
    assert.deepEqual(members(),expected);
    assert.equal(m.instanceMatrix.version,version);
    selectForGL(m,eye,null);
    assert.deepEqual(members(),primary);
  }
  draw(14,[2,3],[1,4]);
  draw(-12,[0],[1,4]);
  draw(0,[1,4],[1,4]);
  draw(25,[],[1,4]);
  eye.position.x=12;
  eye.updateMatrixWorld();
  draw(-12,[0],[2,3]);
});

test('custom object callbacks retain ownership of their draws',()=>{
  for(const hook of ['onBeforeRender','onBeforeShadow','onAfterShadow']){
    const m=new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial(),2);
    const handler=()=>{};
    m[hook]=handler;
    filterStaticCasters(m);
    assert.equal(m[hook],handler);
    assert.ok(!m.userData.filteredTrees);
  }
});

test('visibility uploads only changed placements and preserves pending writes across views',()=>{
  const m=new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial(),100);
  const eye=new PerspectiveCamera(60,1,.1,40),matrix=new Matrix4(),color=new Color();
  for(let i=0;i<100;i++){
    m.setMatrixAt(i,matrix.makeTranslation(i*.015,0,-10));
    m.setColorAt(i,color.setRGB(i,.3,.6));
  }
  eye.updateMatrixWorld();
  filterStaticCasters(m,0);
  const show=ids=>selectForGL(m,eye,null,eye.projectionMatrix,{
    occluded:b=>!ids.includes(Math.round(b.center.x/.015)),
  });
  const span=(first,n)=>{
    assert.deepEqual(m.instanceMatrix.updateRanges,[{start:first*16,count:n*16}]);
    assert.deepEqual(m.instanceColor.updateRanges,[{start:first*3,count:n*3}]);
  };
  show([0,1,2,5]);
  span(3,1);
  show([0,3]);
  span(1,3);
  m.instanceMatrix.clearUpdateRanges();
  m.instanceColor.clearUpdateRanges();
  const version=m.instanceMatrix.version;
  show([0,3,5]);
  span(2,1);
  assert.equal(m.instanceMatrix.version,version+1);
  show([0,3,5,6]);
  span(2,2);
  show([0]);
  assert.equal(m.instanceMatrix.version,version+2);
  show([0,3,5,6]);
  assert.equal(m.instanceMatrix.version,version+2);
  for(const [i,id] of [0,3,5,6].entries()){
    m.getColorAt(i,color);
    m.getMatrixAt(i,matrix);
    assert.equal(color.r,id);
    assert.ok(Math.abs(matrix.elements[12]-.015*id)<1e-6);
  }
});
