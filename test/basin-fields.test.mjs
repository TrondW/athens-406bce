import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Matrix4,PerspectiveCamera,Vector3} from 'three';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {plantingClearance} from '../src/world/house-clearance.js';
import {basinFields} from '../src/world/basin-fields.js';
import {selectForGL} from '../src/world/tree-batches.js';
import {classifyFinish} from '../src/materials/gl-finish.js';
import {nearFieldPath} from '../src/city/field-paths.js';
import {touchesBurialPlot} from '../src/city/kerameikos-plots.js';
import {queryNearestRoad,LONG_WALLS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';

const {fetch}=globalThis;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=fetch}
const vacant=plantingClearance();
const camera=new PerspectiveCamera(52,16/9,.08,3300),pose=new Matrix4(),point=new Vector3();

test('dry fields share shapes, regenerate on return and leave no instance buffers in town',()=>{
  const layer=new Group(),fields=basinFields(layer,undefined,vacant);
  fields.update(450,245);
  assert.equal(layer.children.length,0);
  fields.update(-1702,-1102);
  const instances=new Map(),shapes=new Set();
  let released=0,disposed=0;
  for(const mesh of layer.children){
    instances.set(mesh.name,mesh.instanceMatrix.array.slice());
    mesh.addEventListener('dispose',()=>released++);
    shapes.add(mesh.geometry);
  }
  assert.equal(shapes.size,2);
  for(const g of shapes)g.addEventListener('dispose',()=>disposed++);
  fields.update(0,0);
  assert.equal(layer.children.length,0);
  assert.equal(released,instances.size);
  assert.equal(disposed,0);
  fields.update(-1702,-1102);
  for(const mesh of layer.children)assert.deepEqual(mesh.instanceMatrix.array,instances.get(mesh.name));
  fields.dispose();
  assert.equal(layer.children.length,0);
  assert.equal(disposed,2);
});

test('barley keeps distinct stalks and fine awns within the original triangle budget',()=>{
  const layer=new Group(),fields=basinFields(layer,undefined,vacant);
  fields.update(1697.5,-1702.5);
  const grain=layer.children.filter(mesh=>mesh.material.userData.groundFlora);
  const {material,geometry}=grain[0],{map,alphaTest}=material;
  assert.ok(grain.length>1&&grain.every(mesh=>mesh.material.map===map));
  assert.ok(geometry.index.count<=80*3);
  assert.equal(geometry.attributes.uv.count,geometry.attributes.position.count);
  assert.ok(map.generateMipmaps&&alphaTest>0);
  const {data,width,height}=map.image;
  function cuts(v){
    let widthSum=0,stems=0,inside=false;
    for(let i=0;i<width;i++){
      const visible=data[4*(width*Math.floor(height*v)+i)+3]>=alphaTest*255;
      if(visible&&!inside)stems++;
      if(visible)widthSum++;
      inside=visible;
    }
    return {stems,cover:widthSum/width};
  }
  const base=cuts(.24),awns=cuts(.91);
  assert.equal(base.stems,3);
  assert.ok(base.cover>.24&&base.cover<.45);
  assert.ok(awns.stems>1&&awns.cover<base.cover);
  let disposed=0;
  map.addEventListener('dispose',()=>disposed++);
  fields.dispose();
  assert.equal(disposed,1);
});

test('standing grain follows the actual ground on sloping fields and stays off the travelled ways',()=>{
  const layer=new Group(),fields=basinFields(layer,undefined,vacant);
  for(const [x,z,yaw] of [[1697.5,-1302.5,2.225],[-1702.5,-1102.5,-2.146],
    [-1350,-980,1.21],[-75,-1180,-.25],[-2100,750,1.28],[445,-2055,2.928]]){
    fields.update(x,z);
    layer.updateMatrixWorld();
    camera.position.set(x,atticaGround(x,z)+1.67,z);
    camera.rotation.set(-.09,yaw,0,'YXZ');
    camera.updateMatrixWorld();
    let draws=0,triangles=0,stems=0;
    for(const mesh of layer.children){
      assert.ok(mesh.userData.filteredTrees&&mesh.receiveShadow&&!mesh.castShadow);
      selectForGL(mesh,camera,null);
      if(!mesh.count)continue;
      draws++;
      const {position:p}=mesh.geometry.attributes;
      triangles+=mesh.count*(mesh.geometry.index?.count??p.count)/3;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,pose);
        pose.premultiply(mesh.matrixWorld);
        const {x:u,z:v}=point.setFromMatrixPosition(pose);
        assert.ok(vacant(u,v,2.67)&&!nearFieldPath(u,v,2.68));
        assert.ok(!touchesBurialPlot(u,v,1.5));
        assert.ok(queryNearestRoad(u,v).clearance>2.35);
        for(const w of Object.values(LONG_WALLS))assert.ok(distToPolylineWithTangent(u,v,w).dist>4);
        assert.ok(Math.hypot(u-x,v-z)<168);
        if(!mesh.material.userData.groundFlora)continue;
        for(let k=0;k<p.count;k++){
          if(p.getY(k)>=0)continue;
          point.fromBufferAttribute(p,k).applyMatrix4(pose);
          assert.ok(point.y<atticaGround(point.x,point.z));
          stems++;
        }
      }
    }
    assert.ok(draws<=12&&triangles<145000&&stems>100);
  }
  fields.dispose();
});

test('a cleared field has varied limestone, buried feet and outward-facing split edges',()=>{
  const layer=new Group(),fields=basinFields(layer,undefined,vacant);
  const x=1697.5,z=-1702.5;
  fields.update(x,z);
  layer.updateMatrixWorld();
  camera.position.set(x,atticaGround(x,z)+1.67,z);
  camera.rotation.set(-.09,2.357665,0,'YXZ');
  camera.updateMatrixWorld();
  const tints=new Set(),a=new Vector3(),b=new Vector3(),c=new Vector3();
  let fragments=0,blocks=0;
  for(const mesh of layer.children){
    if(mesh.material.userData.groundFlora)continue;
    selectForGL(mesh,camera,null);
    if(!mesh.count)continue;
    assert.equal(classifyFinish(mesh.material,mesh),'stone');
    const {index,attributes:{position:p}}=mesh.geometry;
    assert.ok(index.count<=240);
    for(let j=0;j<index.count;j+=3){
      a.fromBufferAttribute(p,index.getX(j));
      b.fromBufferAttribute(p,index.getX(j+1));
      c.fromBufferAttribute(p,index.getX(j+2));
      assert.ok(b.sub(a).cross(c.sub(a)).dot(a)>0);
    }
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,pose);
      pose.premultiply(mesh.matrixWorld);
      const w=Math.hypot(pose.elements[0],pose.elements[2]);
      if(w<.17)fragments++;
      if(w>.39)blocks++;
      tints.add(Math.round(mesh.instanceColor.getX(i)*30));
      for(let k=0;k<p.count;k++){
        point.fromBufferAttribute(p,k).applyMatrix4(pose);
        const h=point.y-atticaGround(point.x,point.z);
        assert.ok(h<.29);
        if(p.getY(k)<-1)assert.ok(h<0);
      }
    }
  }
  assert.ok(fragments>5&&blocks>5&&tints.size>6);
  fields.dispose();
});

test('the distant cover follows the same grain, fallow strips and civic exclusions as the stalks',async()=>{
  const {fieldCover,coverSpan}=await import('../src/world/field-cover.js');
  const {fieldLayout}=await import('../src/world/basin-fields.js');
  const map=fieldCover();
  const {data,width}=map.image;
  assert.equal(coverSpan/width,4);
  const idx=x=>Math.floor((x/coverSpan+.5)*width);
  const read=(x,z,c=0)=>data[(idx(x)+width*idx(z))*2+c];
  for(let x=-900;x<=900;x+=23)for(let z=-900;z<=900;z+=23){
    assert.equal(read(x,z),0);
    assert.equal(read(x,z,1),0);
  }
  let fallow=0,grain=0;
  for(let i=-55;i<=55;i+=2)for(let j=-55;j<=55;j+=2){
    const plot=fieldLayout(i,j);
    if(!plot)continue;
    const {x,z,half,start,side,tx,tz,bend,tilt,wild}=plot;
    const a=(half+start)*.5,d=side*(bend*(a/half)**2+a*tilt);
    const u=x+tx*a-tz*d,v=z+tz*a+tx*d;
    assert.ok(read(u,v)>40);
    if(wild){
      fallow++;
      assert.equal(read(u,v,1),0);
    }else{
      grain++;
      assert.ok(read(u,v,1)>20);
    }
  }
  assert.ok(grain>600&&fallow>600);
  map.dispose();
});
