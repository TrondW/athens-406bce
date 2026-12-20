import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Vector3,Raycaster,DoubleSide,Mesh,MeshBasicMaterial,Matrix4,DirectionalLight,
  InstancedMesh,PerspectiveCamera,Scene} from 'three';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {houseCharts} from '../src/city/house-light.js';
import {hewnHouseGeometry,hewnStairReturns,distantHouseGeometry} from '../src/city/hewn-house.js';
import {createBatchPass,prepareGLBatch} from '../src/core/gl-batches.js';

const houses=buildHouseArchetypes();
houseCharts(houses);
const models=houses.map((m,i)=>['socle','wall'].map(part=>hewnHouseGeometry(m[part],{
  seed:i,plaster:part==='wall',quality:[3,9,10].includes(i)?.59:1,far:true,
})));
const read=(p,i)=>new Vector3().fromBufferAttribute(p,i);

test('all house returns have oriented, closed surfaces with matching lighting at either range',()=>{
  let facets=0;
  assert.equal(models.length,18);
  for(const [seed,parts] of models.entries())for(const [part,g] of parts.entries()){
    const src=part?houses[seed].wall:houses[seed].socle;
    const {position:p,normal,hew}=g.attributes;
    const far=distantHouseGeometry(g);
    assert.ok(far&&far.attributes.position===src.attributes.position);
    assert.equal(far.attributes.hew.count,src.attributes.position.count);
    assert.equal(hew.count,p.count);
    assert.ok(!src.attributes.hew);
    if(part){
      assert.equal(g.attributes.uv1.count,p.count);
      assert.ok(g.attributes.uv1.array.every(v=>v>=0&&v<=1));
    }
    const edges=new Map();
    let bevels=0;
    for(let j=0;j<p.count;j+=3){
      if(!hew.getZ(j))continue;
      const a=read(p,j),b=read(p,j+1),c=read(p,j+2);
      const cross=new Vector3().crossVectors(b.clone().sub(a),c.clone().sub(a));
      assert.ok(cross.lengthSq()>1e-16&&cross.normalize().dot(read(normal,j))>.99);
      // On a closed manifold each oriented edge has a reversed mate.
      const tri=[a,b,c].map(v=>v.toArray().join('/'));
      for(let k=0;k<3;k++){
        const u=tri[k],v=tri[(k+1)%3];
        const key=u<v?u+';'+v:v+';'+u;
        const balance=(edges.get(key)??0)+(u<v?1:-1);
        if(balance)edges.set(key,balance);else edges.delete(key);
      }
      if(hew.getW(j))bevels++;
      facets++;
    }
    assert.ok(bevels>0);
    assert.equal(edges.size,0,'Open or inverted return on house '+seed);
  }
  assert.ok(facets>30000);
});

test('sills turn with their shutters and long caps are seated stone by stone',()=>{
  for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const sill=new BoxGeometry(1.4,.144,.349).rotateY(yaw).translate(2,2,4).toNonIndexed();
    const g=hewnHouseGeometry(sill);
    const h=g.attributes.hew;
    assert.ok(h.count>36);
    for(let i=0;i<h.count;i++)assert.equal(h.getZ(i),2);
    assert.deepEqual(g.attributes.position.array,hewnHouseGeometry(sill).attributes.position.array);
    assert.notDeepEqual(g.attributes.position.array,hewnHouseGeometry(sill,{seed:807}).attributes.position.array);
  }
  const cap=hewnHouseGeometry(new BoxGeometry(9,.12,.28).translate(0,1,0).toNonIndexed());
  const {position:p,normal,hew}=cap.attributes,top=new Set(),bottom=new Set();
  for(let i=0;i<p.count;i++)if(!hew.getW(i)){
    if(normal.getY(i)===1)top.add(p.getY(i));
    if(normal.getY(i)===-1)bottom.add(p.getY(i));
  }
  assert.ok(top.size>6);
  assert.equal(bottom.size,1);
});

test('the artisan workshop has continuous plaster below its gable across both wings',()=>{
  const panel=new Mesh(models[8][1],new MeshBasicMaterial({side:DoubleSide}));
  const ray=new Raycaster(new Vector3(),new Vector3(1,0,0),0,.5);
  for(const y of [4.93,4.949,4.951,4.97])for(let j=-17;j<=17;j++){
    ray.ray.origin.set(-5.4,y,j*.25);
    const hit=ray.intersectObject(panel)[0];
    assert.ok(hit&&Math.abs(hit.point.x+5.1)<.005,'Gap at '+[y,j*.25]);
  }
});

test('aligned storeys and parapets have a flush coat on both sides of their joint',()=>{
  for(const [id,x,y,z] of [[7,3.98,7.5,-4],[12,5,4.2,3.4]]){
    const panel=new Mesh(models[id][1],new MeshBasicMaterial({side:DoubleSide}));
    const ray=new Raycaster(new Vector3(),new Vector3(-1,0,0),0,.5);
    for(let k=-20;k<=20;k++){
      ray.ray.origin.set(x+.25,y+k*.002,z);
      const hit=ray.intersectObject(panel)[0];
      assert.ok(hit&&Math.abs(hit.point.x-x)<.001,'Groove at '+[id,x,k,z]);
    }
  }
});

test('close masonry is restored after a distant draw and survives a floating origin shift',()=>{
  const full=models[1][0],plain=distantHouseGeometry(full);
  const mesh=new InstancedMesh(full,new MeshBasicMaterial(),1);
  mesh.name='neighborhoods:arch1-socle:all';
  mesh.setMatrixAt(0,new Matrix4().makeTranslation(512,0,-110));
  const scene=new Scene(),eye=new PerspectiveCamera(54,1,.1,600),light=new DirectionalLight();
  eye.position.x=512;
  scene.add(eye,mesh,light);
  const pass=createBatchPass(light,eye);
  const renderer={domElement:{height:810},shadowMap:{enabled:false}};
  prepareGLBatch(mesh);
  pass.batches.push(mesh);
  for(const shift of [0,512]){
    mesh.position.x=-shift;eye.position.x=512-shift;
    for(const z of [0,-92,0]){
      eye.position.z=z;
      scene.updateMatrixWorld();
      pass.beforeRender(renderer,scene,eye);
      assert.ok(mesh.geometry===(z===0?plain:full));
      pass.restore();
      assert.equal(mesh.geometry,full);
    }
  }
});

test('worn stair edges, stonework and plaster hold their own range while motion resolution changes',()=>{
  const back=new BoxGeometry(2,2,1).translate(0,-1,.5).toNonIndexed();
  back.setAttribute('cheekChart',back.attributes.position.clone());
  const stair=hewnStairReturns(back,1,0,9,back);
  // At this lens and display size one millimetre at a metre covers
  // one pixel. Measure distance from the sphere rather than its centre.
  for(const [name,full,near,far] of [
    ['entry-stairs-9step',stair,14,21],
    ['arch1-socle',models[1][0],24,34],
    ['arch1-wall',models[1][1],38,52]
  ]){
    const mesh=new InstancedMesh(full,new MeshBasicMaterial(),1);
    mesh.name='neighborhoods:'+name+':all';
    const scene=new Scene(),eye=new PerspectiveCamera(90,1,.1,600),light=new DirectionalLight();
    scene.add(eye,mesh,light);
    const pass=createBatchPass(light,eye);
    let height=2000;
    const renderer={domElement:{height},getRenderTarget:()=>({height}),shadowMap:{enabled:false}};
    prepareGLBatch(mesh);
    pass.batches.push(mesh);
    const {center,radius}=full.boundingSphere;
    eye.position.copy(center);
    const plain=distantHouseGeometry(full);
    assert.ok(plain);
    for(const [distance,want] of [
      [far+1,plain],[near+1,plain],[near-1,full],[far-1,full],[far+1,plain]
    ]){
      eye.position.z=center.z+radius+distance;
      scene.updateMatrixWorld();
      for(height of [2000,1580,1333,2000,1333,2000]){
        pass.beforeRender(renderer,scene,eye);
        assert.ok(mesh.geometry===want,name+' distance '+distance+' height '+height);
        pass.restore();
        assert.equal(mesh.geometry,full);
      }
    }
  }
});
