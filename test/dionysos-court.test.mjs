import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {arborFruit,courtPrizes,courtSurface,dedications,festivalCoals,festivalOfferings,prizeStands,ringBed,stairStore} from '../src/arch/dionysos-court.js';
import {altarSeatY,courtKerbs,courtOval,courtRim,festivalAltar,festivalJars,festivalPaths} from '../src/arch/dionysos-stone.js';
import {distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {classifyFinish,createGLFinishes} from '../src/materials/gl-finish.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-4,a+' expected '+b);
const slope=(x,z)=>91-.071*(x-101)-.21*(z-146);
const stores=[[],[]];
const court=offlineMonument(()=>festivalOfferings(slope,stores));

test('continuous seams follow the oval and leave every path intersection open',()=>{
  const geometry=courtKerbs(slope);
  const {position:p,normal:n,color:c}=geometry.attributes;
  const {x:cx,z:cz,rx,rz}=courtOval;
  assert.ok(geometry.index.count/3<3800&&p.count===c.count);
  let tops=0,footings=0,rim=0;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),clearance=p.getY(i)-slope(x,z);
    if(n.getY(i)>.95){
      assert.ok(clearance>.049&&clearance<.199);
      tops++;
    }else if(clearance<-.24)footings++;
    for(const path of festivalPaths)
      assert.ok(distToPolylineWithTangent(x,z,path.pts).dist>=path.width*.5+.039);
    const u=(x-cx)/rx,v=(z-cz)/rz;
    const fraction=Math.hypot(u,v)/courtRim(Math.atan2(v,u));
    assert.ok(fraction>.989);
    if(fraction<1.044)rim++;
    for(const [jx,jz] of festivalJars){
      assert.ok(Math.hypot(x-jx,z-jz)>.49);
      assert.ok(Math.hypot(x-jx-.85,z-jz-.45)>.3);
    }
  }
  assert.ok(tops>650&&footings>1300&&rim>500);
});

test('altar has a buried foot, exposed uphill lip and a deep open bowl on the cap',()=>{
  const [step,drum,bowl]=festivalAltar().map(g=>new T.Mesh(g));
  const {x,z}=courtOval,y=altarSeatY(slope);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,4);
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24;
    const level=slope(x+1.56*Math.sin(a),z+1.56*Math.cos(a))-y;
    assert.ok(level<=.19001&&level>step.geometry.boundingBox.min.y);
  }
  const top=(mesh,r)=>{
    ray.ray.origin.set(r,2,.004);
    return ray.intersectObject(mesh)[0].point.y;
  };
  near(top(step,.65),drum.geometry.boundingBox.min.y);
  near(top(drum,.18),bowl.geometry.boundingBox.min.y);
  assert.ok(top(bowl,.41)-top(bowl,.10)>.18);
});

test('four open bronze bowls stand on twelve feet on separate level bearing stones',()=>{
  const bronze=court.getObjectByName('dionysos:bronze');
  const stone=court.getObjectByName('dionysos:plinth');
  assert.equal(classifyFinish(bronze.material,bronze),'bronze');
  assert.equal(classifyFinish(stone.material,stone),'marble');
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,4);
  for(const [x,z,yaw,scale] of dedications){
    const seat=slope(x,z)+1.10;
    for(let k=0;k<3;k++){
      const a=yaw+k*2*Math.PI/3;
      ray.ray.origin.set(x+.471*scale*Math.cos(a),seat-.01,z-.471*scale*Math.sin(a));
      ray.ray.direction.y=1;
      const [foot]=ray.intersectObject(bronze);
      near(foot.point.y,seat);
      ray.ray.direction.y=-1;
      ray.ray.origin.y=seat+.04;
      near(ray.intersectObject(stone)[0].point.y,seat);
    }
    ray.ray.origin.set(x+.01,seat+2,z+.005);
    const [inside]=ray.intersectObject(bronze);
    assert.ok(inside.point.y>seat+.89*scale&&inside.point.y<seat+.94*scale);
  }
});

test('the high tripods bear on all three feet and stand outside the festival awnings',()=>{
  const [plinth,tripods]=offlineMonument(()=>prizeStands(slope));
  assert.equal(plinth.count,12);
  assert.equal(tripods.count,12);
  const m=new T.Matrix4(),r=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.1);
  for(const [i,[x,z]] of courtPrizes.entries()){
    tripods.getMatrixAt(i,m);
    for(let j=0;j<3;j++){
      const a=j*2*Math.PI/3;
      const foot=new T.Vector3(.471*Math.cos(a),0,.471*Math.sin(a)).applyMatrix4(m);
      r.ray.origin.copy(foot);
      r.ray.origin.y+=.04;
      const [hit]=r.intersectObject(plinth);
      assert.equal(hit.instanceId,i);
      near(hit.point.y,foot.y);
    }
    for(const [ax,az,angle] of [[86.2,144.2,.48],[112.4,143.8,-.52]]){
      const c=Math.cos(angle),s=Math.sin(angle);
      const u=Math.abs((x-ax)*c-(z-az)*s),v=Math.abs((x-ax)*s+(z-az)*c);
      assert.ok(u>1.78+1.11||v>1.33+1.11);
    }
  }
});

test('the six temple jars leave both cheek walls and the approach clear',()=>{
  const {enu:[cx,cz],bearingDeg}=MONUMENTS_406BCE.dionysus_sanctuary;
  const a=bearingToRotY(bearingDeg),c=Math.cos(a),s=Math.sin(a);
  const jars=stairStore(),clay=court.getObjectByName('dionysos:amphora');
  assert.equal(classifyFinish(clay.material,clay),'pottery');
  assert.equal(jars.length,6);
  assert.equal(stores.flat().length,2);
  const r=i=>jars[i][2]*(i<2?.4:.23);
  for(const [i,[x,z,sc]] of jars.entries()){
    assert.ok((x-cx)*c-(z-cz)*s+r(i)<-3.45);
    assert.ok((x-cx)*s+(z-cz)*c-r(i)>12.4);
    for(let j=0;j<i;j++)assert.ok(Math.hypot(x-jars[j][0],z-jars[j][1])>r(i)+r(j));
    const bed=ringBed(slope,x,z,sc*(i<2?.162:.159));
    if(i<2)near(bed,stores[i][0].y);
    else{
      const ray=new T.Raycaster(new T.Vector3(x+.14*sc,bed-.1,z),new T.Vector3(0,1,0));
      near(ray.intersectObject(clay)[0].point.y,bed);
    }
  }
});

test('ring feet follow the downhill edge and recognize a raised surface over the soil',()=>{
  const plane=new T.Mesh(new T.PlaneGeometry(3,3).rotateX(-Math.PI/2).translate(0,.16,0));
  const ground=courtSurface((x,z)=>-.17*x,plane);
  near(ringBed(ground,0,0,.2),.156);
  near(ringBed(ground,4,0,.2),-.17*4.2-.004);
  near(ground(-1.4,0),1.4*.17);
});

test('each brazier has cool charcoal and scattered hot pockets below the rim on both renderers',()=>{
  const {geometry,material}=festivalCoals();
  const mesh=new T.Mesh(geometry,material),gl=createGLFinishes({pbr:null}).convert(material,mesh);
  assert.equal(gl.userData.glFinish,'ember');
  assert.ok(gl.vertexColors&&material.vertexColors);
  assert.ok(gl.emissiveMap&&gl.emissiveMap===material.emissiveMap);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++)assert.ok(Math.hypot(p.getX(i),p.getZ(i))<.371);
  assert.ok(geometry.index.count/3<1250);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.45);
  let hot=0,cool=0,below=0;
  for(let i=1;i<=8;i++)for(let j=0;j<30;j++){
    const a=j*Math.PI/15+.13*i;
    ray.ray.origin.set(Math.cos(a)*i*.044,1.6,Math.sin(a)*i*.044);
    const [hit]=ray.intersectObject(mesh);
    assert.ok(hit&&hit.point.y<1.4);
    if(hit.point.y<1.32)below++;
    if(hit.uv.x>.43)hot++;
    if(hit.uv.x<.31)cool++;
  }
  assert.ok(hot>15&&hot<65&&cool>130&&below>60);
});

test('arbor grapes are deterministic, varied, and attached to the underside of the rafters',()=>{
  const fruit=arborFruit();
  assert.deepEqual(fruit.attributes.position.array,arborFruit().attributes.position.array);
  assert.equal(fruit.attributes.color.count,fruit.attributes.position.count);
  assert.ok(fruit.index.count/3<5200);
  near(fruit.boundingBox.max.y,3.28);
  assert.ok(fruit.boundingBox.min.y>2.77);
  const p=fruit.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)>3.27){
    const x=p.getX(i);
    assert.ok(Math.abs(x-.7*Math.round(x/.7))<.055);
    assert.ok(Math.abs(p.getZ(i))<2.5);
  }
  for(const mesh of [...court.children,{geometry:fruit}]){
    for(const att of Object.values(mesh.geometry.attributes))assert.ok(att.array.every(Number.isFinite));
  }
});

test('prize bases, pottery and kerbs stay outside the filled theatre terrace',async()=>{
  const {dionysosSkenePlan}=await import('../src/arch/dionysos-skene.js');
  const {apron}=dionysosSkenePlan();
  const {enu:[x,z],bearingDeg}=MONUMENTS_406BCE.theatre_dionysus;
  const local=new T.Matrix4().makeRotationY(bearingToRotY(bearingDeg))
    .setPosition(x,0,z).invert();
  const foot=new T.Box3(new T.Vector3(-apron.half-apron.sideThickness/2,-1000,apron.front),
    new T.Vector3(apron.half+apron.sideThickness/2,1000,apron.rear+.23));
  const check=(u,v,r)=>{
    const p=new T.Vector3(u,0,v).applyMatrix4(local);
    assert.ok(foot.distanceToPoint(p)>r+.15,'theatre fill at '+[u,v]);
  };
  for(const [u,v] of courtPrizes)check(u,v,Math.hypot(.78,.78));
  for(const [u,v] of festivalJars){
    check(u,v,.64);
    check(u+.85,v+.45,.30);
  }
  const g=courtKerbs(slope).applyMatrix4(local);
  const p=g.attributes.position,tri=new T.Triangle(),index=g.index;
  foot.expandByScalar(.025);
  for(let i=0;i<index.count;i+=3){
    tri.a.fromBufferAttribute(p,index.getX(i));
    tri.b.fromBufferAttribute(p,index.getX(i+1));
    tri.c.fromBufferAttribute(p,index.getX(i+2));
    assert.ok(!foot.intersectsTriangle(tri),'kerb crosses the retaining wall at '+tri.a.toArray());
  }
});
