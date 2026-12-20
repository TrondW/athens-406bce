import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DoubleSide,Mesh,Raycaster,Vector3} from 'three';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildKerameikosHeroFuneraryMonuments} from '../src/world/athens_sculptures.js';
import {roadsidePlots} from '../src/city/kerameikos-plots.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {createGLFinishes} from '../src/materials/gl-finish.js';

const {fetch}=globalThis;
try{
  globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=fetch}
const group=offlineMonument(buildKerameikosHeroFuneraryMonuments);
group.updateMatrixWorld(true);
const near=(a,b,d=.0001)=>assert.ok(Math.abs(a-b)<d,a+' expected '+b);
const at=(plot,name)=>plot.getObjectByName('kerameikos:'+name);
const local=name=>new Mesh(at(group,name).geometry);
function probe(m,from,dir,limit){
  const [hit]=new Raycaster(from,dir,0,limit).intersectObject(m,false);
  assert.ok(hit,'no hit on '+m.name+' from '+from.toArray());
  return hit.point;
}
const down=new Vector3(0,-1,0),up=new Vector3(0,1,0);

test('all six roadside memorials bear on continuous capstones across the projected soil relief',()=>{
  assert.equal(group.children.length,6);
  const gl=createGLFinishes({pbr:null});
  for(const [i,plot] of group.children.entries()){
    const {x,z,rotY}=roadsidePlots[i];
    near(plot.position.x,x);near(plot.position.z,z);near(plot.rotation.y,rotY);
    const wall=at(plot,'platform'),deck=at(plot,'deck');
    for(const mesh of [wall,deck]){
      const {material}=mesh;
      assert.equal(gl.convert(material,mesh).color.getHex(),material.userData.stoneTint);
    }
    for(const x of [-3.74,0,3.74])for(const z of [-2.44,0,2.44]){
      const v=new Vector3(x,0,z).applyMatrix4(plot.matrixWorld);
      const y=heightAt(v.x,v.z)-v.y;
      assert.ok(y>wall.geometry.boundingBox.min.y&&y<.35);
    }
    for(const [name,w,d] of [['lekythos',.337,.337],['naiskos',.868,.433]]){
      const part=at(plot,name);
      for(const sx of [-1,1])for(const sz of [-1,1]){
        const v=new Vector3(w*sx,0,d*sz).applyMatrix4(part.matrixWorld);
        near(probe(part,v.clone().addScaledVector(up,-.02),up,.03).y,v.y);
        near(probe(deck,v.clone().addScaledVector(up,.02),down,.03).y,v.y);
        near(probe(deck,v.clone().addScaledVector(up,-.26),up,.03).y,v.y-.24);
        near(probe(wall,v.clone().addScaledVector(up,-.22),down,.03).y,v.y-.24);
      }
    }
  }
});

test('the marble bottle has a 431.8 mm body, hollow mouth, loop handle and shallow farewell relief',()=>{
  const m=local('lekythos');
  const inward=(y,sign)=>probe(m,new Vector3(0,y+.478,.36*sign),
    new Vector3(0,0,-sign),.34).z*sign;
  near(inward(.94,-1)+inward(.94,1),.4318);
  const clasp=.445+.328*.69,depth=inward(clasp,1)-inward(clasp,-1);
  assert.ok(depth>.015&&depth<.026);
  const height=(x,z)=>probe(m,new Vector3(x,2.05,z),down,.27).y;
  near(height(.118,0),1.978);
  near(height(0,0),1.863);
  // An open handle is visible between the shoulder and neck.
  near(height(.126,0),1.978);
  const through=x=>new Raycaster(new Vector3(x,1.67,.10),new Vector3(0,0,-1),0,.18);
  assert.ok(through(.205).intersectObject(m).length);
  assert.ok(through(.033).intersectObject(m).length);
  assert.equal(through(.14).intersectObject(m).length,0);
  assert.ok(m.geometry.index.count<3*10300);
});

test('the olive binding lies on stone and both fillet ends clear the marble shoulder',()=>{
  const m=local('lekythos'),wreath=local('foot-wreath');
  assert.equal(at(group,'fillet').material.side,DoubleSide);
  for(let i=0;i<36;i++){
    const a=2*Math.PI*(i+.041)/36;
    const v=new Vector3(.187*Math.sin(a),.478,.187*Math.cos(a));
    near(probe(wreath,v.clone().addScaledVector(up,-.02),up,.03).y,v.y);
    near(probe(m,v.clone().addScaledVector(up,.02),down,.03).y,v.y);
  }
  const p=at(group,'fillet').geometry.attributes.position;
  const supported=new Set(),tails=new Set();
  for(let i=0;i<p.count;i++){
    const v=new Vector3().fromBufferAttribute(p,i);
    // Avoid a ray running along the duplicated angular seam.
    v.applyAxisAngle(up,1e-6);
    const dir=new Vector3(-v.x,0,-v.z).normalize();
    const surface=probe(m,v.clone().addScaledVector(dir,-.04),dir,.09);
    const d=surface.clone().sub(v).dot(dir);
    assert.ok(d>-.0008&&d<.027);
    if(d<=0)supported.add(Math.sign(v.x));
    if(v.y<1.3)tails.add(Math.sign(v.x));
  }
  assert.ok(supported.has(-1)&&supported.has(1)&&tails.has(-1)&&tails.has(1));
});

test('the stele has a seated and standing relief in a closed recess with fitted gable',()=>{
  const frame=local('naiskos'),back=local('recess');
  const face=(m,x,y)=>probe(m,new Vector3(x,y,.52),new Vector3(0,0,-1),.58).z;
  for(const x of [-.41,-.23,0,.23,.41])for(const y of [.472,1.21,2.30])
    near(face(back,x,y),.03);
  assert.ok(face(frame,0,1.45)>.19);
  for(const side of [-1,1]){
    assert.ok(face(frame,side*.36,2.86)>.403);
    for(let i=0;i<35;i++){
      const x=side*(.013+i*.024);
      near(face(frame,x,3.134+.485*(1-Math.abs(x)/.884)-.008),.36);
      near(face(frame,x,3.134+.485*(1-Math.abs(x)/.884)+.008),.425);
    }
  }
});

test('three coloured guardians bear on double-scroll capitals and their shafts carry tied fillets',()=>{
  const gl=createGLFinishes({pbr:null}),levels=new Set();
  for(const [i,plot] of group.children.entries()){
    const crown=at(plot,'guardian'),shaft=at(plot,'guardian-shaft');
    if(roadsidePlots[i].hero!=='sphinx'){
      assert.ok(!crown&&!shaft);
      continue;
    }
    const {geometry:g,material}=crown;
    near(g.boundingBox.max.y,1.426);
    near(crown.position.y+g.boundingBox.max.y,1.66+2.43+1.77*1.08);
    assert.ok(material.vertexColors&&gl.convert(material,crown).vertexColors);
    assert.ok(g.index.count/3<17000);
    for(const x of [-.3,.3])for(const z of [-.163,.163]){
      const v=new Vector3(x,0,z).applyMatrix4(crown.matrixWorld);
      near(probe(crown,v.clone().addScaledVector(up,-.012),up,.03).y,v.y);
      near(probe(shaft,v.clone().addScaledVector(up,.012),down,.03).y,v.y);
    }
    for(const x of [-.127,.238])for(const z of [-.085,.085]){
      const v=new Vector3(x,.686,z).applyMatrix4(crown.matrixWorld);
      near(probe(crown,v.clone().addScaledVector(up,-.012),up,.03).y,v.y-.001224);
      v.set(x,.686,z+.047).applyMatrix4(crown.matrixWorld);
      near(probe(crown,v.clone().addScaledVector(up,.012),down,.03).y,v.y);
    }
    const ribbon=at(plot,'shaft-fillet'),p=ribbon.geometry.attributes.position;
    levels.add(ribbon.geometry.boundingBox.max.y);
    for(let k=0;k<p.count;k++){
      const x=Math.abs(p.getX(k)),z=Math.abs(p.getZ(k));
      assert.ok(x>=.3199||z>=.1889,'fillet enters the shaft');
      assert.ok(x<.324&&z<.25);
      assert.ok(p.getY(k)>.68&&p.getY(k)<2.3);
    }
  }
  assert.equal(levels.size,3);
});
