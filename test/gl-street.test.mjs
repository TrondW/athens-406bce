import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {KOILE_TRACK} from '../src/city/koile.js';
import assert from 'node:assert/strict';
import {ShaderLib} from 'three';
import * as T from 'three/webgpu';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {ANCIENT_ROADS,roadWidthAt,queryNearestRoad,queryRoadReserve} from '../src/city/athens_master_plan.js';
import {cartOffset,HALF_TRACK,CART_ROUTES} from '../src/city/cart-routes.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

let roads;
const mesh=name=>roads.getObjectByName(name);
before(async()=>{
  const {document,Image,fetch}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    roads=buildAthensRoadsAndWaterworks();
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});

test('no Agora stonework rises through the Panathenaic Way',()=>{
  const way=mesh('road-panathenaic_way');
  const drain=['agora-great-drain-stone','agora-great-drain-covers'].map(mesh);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  for(const [x,z] of [[-289.43,-374.82],[-291.56,-373.65],[-286.79,-368.21],[-288.66,-367.11]]){
    ray.ray.origin.set(x,heightAt(x,z)+1,z);
    const [top]=ray.intersectObjects([way,...drain]);
    assert.equal(top?.object.name,way.name);
  }
});

test('the Tripods junction and road share hardpan, distinct from steps, overpasses and dressed edges',()=>{
  const road=mesh('road-street_of_tripods'),apron=mesh('athens-road-junction-aprons');
  assert.equal(road.material.name,'athens-road-packed-earth');
  assert.equal(road.material,apron.material);
  for(const m of [road,apron]){
    assert.equal(m.userData.walkable,true);
    assert.ok(m.geometry.attributes.cartOffset.array.every(x=>x===cartOffset(null,0)));
  }
  for(const name of ['agora-great-drain-stone','agora-great-drain-covers','tripods-weathered-curb-blocks']){
    assert.notEqual(mesh(name).material,road.material,name);
  }
  for(const r of ANCIENT_ROADS){
    const m=mesh('road-'+r.id);
    if(['koile_road','street_of_marble_workers'].includes(r.id))assert.equal(m.material.name,road.material.name);
    else if(r.id!=='peripatos')assert.equal(m.material,road.material);
    const {cartOffset:offset,uv,position,roadStation}=m.geometry.attributes;
    const phase=roadStation.getY(0)-10*uv.getY(0);
    for(let i=0;i<uv.count;i++){
      const across=(uv.getX(i)-.5)*roadWidthAt(r,position.getX(i),position.getZ(i))/.88;
      assert.ok(Math.abs(roadStation.getX(i)-across)<.00001,r.id);
      assert.ok(Math.abs(roadStation.getY(i)-10*uv.getY(i)-phase)<.0005,r.id);
    }
    for(let i=0;i<uv.count;i++)assert.ok(Math.abs(offset.getX(i)-cartOffset(r,uv.getX(i),roadWidthAt(r,position.getX(i),position.getZ(i))))<1e-5,r.id);
  }
});

test('the Tripods gutter corridor is clear of raised stone between the surviving kerbs',()=>{
  const road=mesh('road-street_of_tripods'),edges=mesh('athens-tripods-loose-curb-blocks');
  assert.ok(edges.getObjectByName('tripods-weathered-curb-blocks'));
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  for(let z=-80;z<=-29;z+=1.5)for(let across=-2;across<=2;across+=.25){
    const x=225+(55-z)/7+across;
    ray.ray.origin.set(x,heightAt(x,z)+1,z);
    assert.equal(ray.intersectObjects([road,edges])[0]?.object,road,`obstruction at ${x}, ${z}`);
  }
});

test('an edge-on road or kerb keeps its actual depth behind a wall',()=>{
  const {convert}=createGLFinishes();
  const materials=new Set();
  roads.traverse(m=>{
    if(!m.isMesh||!/^athens-(road-|beaten-earth-gravel-plaza)/.test(m.material.name)||
       !m.material.polygonOffset)return;
    for(const mat of [m.material,convert(m.material,m)]){
      assert.equal(mat.polygonOffsetFactor,0,m.material.name);
      assert.ok(mat.polygonOffsetUnits<0&&mat.polygonOffsetUnits>=-4,m.material.name);
    }
    materials.add(m.material.name);
  });
  for(const name of ['road-packed-earth','road-kerb-pbr','road-ceremonial-pbr',
    'beaten-earth-gravel-plaza','road-verge-earth-shoulder'])assert.ok(materials.has('athens-'+name),name);
});

test('WebGL samples fines and loose chips continuously across road ribbons and aprons',()=>{
  const earth=new T.Texture(),chip=new T.Texture(),packed=new T.Texture();
  const requested=[],wetness={value:.65};
  const {convert}=createGLFinishes({textures:{earth},wetness,pbr:name=>{
    requested.push(name);
    return {map:chip,armMap:packed};
  }});
  const road=mesh('road-street_of_tripods'),apron=mesh('athens-road-junction-aprons');
  const mat=convert(road.material,road);
  assert.equal(convert(apron.material,apron),mat);
  assert.deepEqual(requested,['stony_dirt_path']);
  const shader={...ShaderLib.standard,uniforms:{}};
  mat.onBeforeCompile(shader);
  const {vertexShader:v,fragmentShader:f,uniforms:u}=shader;
  assert.equal(u.afPlate.value,earth);
  assert.equal(u.afDetailColor.value,chip);
  assert.equal(u.afMask.value,packed);
  assert.equal(u.afWet,wetness);
  assert.match(v,/attribute float cartOffset;/);
  assert.ok(f.includes('-'+HALF_TRACK+')'));
  assert.match(f,/vec2 p=vAfWorld.xz;/);
  assert.match(f,/afSlope\(normal,afDelta\(height\)/);
  assert.doesNotMatch(f,/afJoint|Worn cart tracks|afStyle==8/);
});

test('only the two roads to Piraeus blend into the lit field, retaining depth and the existing dirt textures',()=>{
  const earth=new T.Texture(),footfall=new T.Texture();
  const base={map:new T.Texture(),armMap:new T.Texture(),normalMap:new T.Texture()};
  const {convert}=createGLFinishes({textures:{earth,footfall},pbr:()=>base});
  const bind=id=>{
    const road=mesh('road-'+id),material=convert(road.material,road);
    const shader={...ShaderLib.standard,uniforms:{}};
    material.onBeforeCompile(shader);
    return {material,...shader};
  };
  const city=bind('street_of_tripods'),inner=bind('piraeus_highway'),outer=bind('peiraic_road');
  assert.equal(inner.material,outer.material);
  assert.notEqual(inner.material.customProgramCacheKey(),city.material.customProgramCacheKey());
  assert.equal(inner.material.transparent,true);
  assert.equal(inner.material.depthWrite,true);
  assert.equal(inner.material.depthTest,true);
  assert.equal(city.material.transparent,false);
  assert.equal(inner.vertexShader,city.vertexShader);
  assert.match(inner.fragmentShader,/#define AF_FIELD_TRACK/);
  assert.doesNotMatch(city.fragmentShader,/#define AF_FIELD_TRACK/);
  assert.match(inner.fragmentShader,/diffuseColor\.a\*=1\.-cover/);
  const maps=s=>Object.values(s.uniforms).map(u=>u.value).filter(v=>v?.isTexture);
  assert.deepEqual(maps(inner),maps(city));
  assert.ok(maps(inner).includes(footfall));
  for(const r of ANCIENT_ROADS){
    if(r.id==='peripatos')continue;
    const road=mesh('road-'+r.id);
    assert.equal(convert(road.material,road).transparent,!!r.interurban,r.id);
    assert.equal(road.material.transparent,false);
  }
});

test('the live WebGPU hardpan graph generates view-space relief and reads the same cart offsets',()=>{
  const renderer=new T.WebGPURenderer({canvas:{width:1440,height:810,style:{},addEventListener(){}}});
  renderer.backend.device={limits:{maxUniformBufferBindingSize:65536}};
  renderer.hasFeature=renderer.hasCompatibility=()=>false;
  const b=renderer.backend.createNodeBuilder(mesh('road-street_of_tripods'),renderer);
  b.camera=new T.PerspectiveCamera();
  b.scene=new T.Scene();
  b.build();
  assert.match(b.vertexShader,/cartOffset/);
  assert.match(b.fragmentShader,/dpdx\(/);
  assert.match(b.fragmentShader,/textureSample\(/);
  assert.doesNotMatch(b.vertexShader+b.fragmentShader,/\b(?:undefined|NaN|Infinity)\b/);
});

test('the north end of Marble Workers narrows beside the Agora, keeping wheels on the carriageway',()=>{
  const id='street_of_marble_workers',road=ANCIENT_ROADS.find(r=>r.id===id);
  const {lane}=CART_ROUTES.find(r=>r.roadId===id);
  const {position:p,cartOffset:offset}=mesh('road-'+id).geometry.attributes;
  const span=i=>Math.hypot(p.getX(i+1)-p.getX(i-1),p.getZ(i+1)-p.getZ(i-1));
  assert.ok(Math.abs(span(2)-2.8)<.0001);
  let widest=0,firstFull=Infinity;
  const [x0,z0]=road.pts[0];
  for(let i=2;i<p.count;i+=5){
    const width=roadWidthAt(road,p.getX(i),p.getZ(i));
    assert.ok(Math.abs(span(i)-width)<.0001);
    if(width===4)firstFull=Math.min(firstFull,Math.hypot(p.getX(i)-x0,p.getZ(i)-z0));
    widest=Math.max(widest,width);
    assert.ok(width<=road.parcelWidth);
    assert.ok(Math.abs(lane)+HALF_TRACK+.2<width*.5);
    // The neck runs round a bend, where the two verges lie at slightly different stations.
    assert.ok(Math.abs(offset.getX(i+1)-offset.getX(i-1)-width)<.008);
  }
  assert.ok(firstFull>=32&&firstFull<33.5);
  assert.ok(widest>4.71&&widest<=4.72);
  const [x,z]=road.pts[0];
  assert.equal(queryNearestRoad(x,z).clearance,-1.4);
  // Lots keep the reserve of the seed line, which the travelled street has left.
  assert.equal(queryRoadReserve(...road.frontages[0]).clearance,-2.4);
});

test('Koile has a worn rock face cut into the walking surface and clear of the terrain',()=>{
  const koile=mesh('road-koile_road');
  assert.equal(koile.userData.walkable,true);
  const {position:p,normal:n,bedrock:b}=koile.geometry.attributes;
  const floor=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  const distance=(i,j)=>Math.hypot(p.getX(i)-p.getX(j),p.getZ(i)-p.getZ(j));
  let sections=0,deep=0,uneven=0;
  for(let row=0;row<p.count;row+=15){
    const left=row+4,right=row+10;
    if(b.getY(left)<.45)continue;
    sections++;
    if(Math.abs(b.getY(left)-b.getY(right))>.2)uneven++;
    assert.ok(Math.abs(distance(left,right)-KOILE_TRACK)<.0002);
    for(const i of [left,right]){
      assert.ok(n.getY(i)>.72);
      const depth=(p.getY(i-2)+p.getY(i+2))*.5-p.getY(i);
      assert.ok(depth>.019&&depth<.067);
      deep=Math.max(deep,depth);
      for(let k=0;k<9;k++){
        const t=k/9;
        const [x,y,z]=['getX','getY','getZ'].map(key=>p[key](i)*(1-t)+p[key](i+15)*t);
        assert.ok(y>floor(x,z)+.01);
      }
    }
  }
  assert.ok(sections>180&&deep>.048);
  assert.ok(uneven>65,'fill should interrupt each wheel groove independently');
  assert.equal(b.getY(4),0);
  assert.equal(b.getY(b.count-5),0);
});

test('the local widening precedes the Melite bend and leaves the old building reserve intact',()=>{
  const r=ANCIENT_ROADS.find(r=>r.id==='street_of_marble_workers');
  const segment=r.widening.segment;
  const [x,z]=r.pts[segment], [u,v]=r.pts[segment+1], len=Math.hypot(u-x,v-z);
  assert.deepEqual([x,z],[-495,-170]);
  assert.deepEqual([u,v],[-555,-105]);
  for(const [station,expected] of [[0,4],[38,4],[48.5,4.36],[59,4.72],[69.5,4.36],[80,4],[len,4]]){
    const cx=x+station*(u-x)/len, cz=z+station*(v-z)/len;
    assert.ok(Math.abs(roadWidthAt(r,cx,cz)-expected)<1e-6);
    for(const lateral of [-2.8,2.8]){
      const wx=cx-lateral*(v-z)/len,wz=cz+lateral*(u-x)/len;
      assert.ok(Math.abs(roadWidthAt(r,wx,wz)-expected)<1e-6);
    }
    if(station===59){
      assert.ok(Math.abs(queryNearestRoad(cx,cz).clearance+2.36)<1e-6);
      assert.ok(Math.abs(queryRoadReserve(cx,cz).clearance+2.4)<1e-6);
    }
  }
});

test('five repairs sit above the terrain and clear the Melite junction apron',()=>{
  const road=mesh('road-street_of_marble_workers');
  const {marbleFines:f,position:p}=road.geometry.attributes;
  assert.equal(f.count,p.count);
  assert.ok(f.array.every(x=>x>=0&&x<=1));
  let inside=false,patches=0;
  for(let i=0;i<p.count;i+=5){
    const high=Math.max(f.getX(i+1),f.getX(i+2),f.getX(i+3))>.1;
    if(high&&!inside)patches++;
    inside=high;
    if(high)assert.ok(p.getZ(i+2)>-265&&p.getZ(i+2)<-110);
  }
  assert.equal(patches,5);
  assert.ok(!mesh('road-west_melite_street').geometry.attributes.marbleFines);
  const floor=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  const apron=mesh('athens-road-junction-aprons');
  apron.updateWorldMatrix(true,false);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.51);
  for(let i=0;i<p.count;i++){
    if(i%5===0||i%5===4||f.getX(i)<.1)continue;
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
    assert.ok(y>floor(x,z));
    ray.ray.origin.set(x,y+.5,z);
    assert.equal(ray.intersectObject(apron).length,0);
  }
});

for(const [id,attr,type,flag] of [
  ['koile_road','bedrock','vec2','AF_BEDROCK'],
  ['street_of_marble_workers','marbleFines','float','AF_WORKSHOP'],
])test(id+' carries '+attr+' in WebGL and WebGPU',()=>{
  const road=mesh('road-'+id);
  const {convert}=createGLFinishes({textures:{earth:new T.Texture()}});
  const shader={...ShaderLib.standard,uniforms:{}};
  convert(road.material,road).onBeforeCompile(shader);
  assert.ok(shader.vertexShader.includes('attribute '+type+' '+attr+';'));
  assert.ok(shader.fragmentShader.includes('#define '+flag));
  const plain={...ShaderLib.standard,uniforms:{}};
  const other=mesh('road-west_melite_street');
  convert(other.material,other).onBeforeCompile(plain);
  assert.ok(!plain.fragmentShader.includes('#define '+flag));
  const renderer=new T.WebGPURenderer({canvas:{width:1440,height:810,style:{},addEventListener(){}}});
  renderer.backend.device={limits:{maxUniformBufferBindingSize:65536}};
  renderer.hasFeature=renderer.hasCompatibility=()=>false;
  const b=renderer.backend.createNodeBuilder(road,renderer);
  b.camera=new T.PerspectiveCamera();
  b.scene=new T.Scene();
  b.build();
  assert.ok(b.vertexShader.includes(attr));
  assert.match(b.fragmentShader,/dpdx\(/);
  assert.doesNotMatch(b.vertexShader+b.fragmentShader,/\b(?:undefined|NaN|Infinity)\b/);
});

test('the Agora retains continuous beaten earth past the ten metre UV boundary',()=>{
  const plaza=[],soil=new T.Texture(),maps={map:new T.Texture(),armMap:new T.Texture()};
  const {convert}=createGLFinishes({textures:{earth:soil},pbr:key=>key==='stony_dirt_path'?maps:null});
  roads.traverse(m=>{if(m.material?.name==='athens-agora-beaten-earth-plaza-r36')plaza.push(m)});
  const walk=plaza.find(m=>m.geometry.attributes.uv.array.some(v=>v>2));
  assert.ok(walk,'real promenade geometry goes beyond two repeats');
  const converted=[walk,mesh('road-peripatos'),mesh('road-panathenaic_way')].map(m=>{
    const mat=convert(m.material,m),s={...ShaderLib.standard,uniforms:{}};
    mat.onBeforeCompile(s);
    assert.equal(s.uniforms.afMask.value,maps.armMap);
    assert.equal(s.uniforms.afPlate.value,soil);
    return {key:mat.customProgramCacheKey(),fs:s.fragmentShader,vs:s.vertexShader};
  });
  const [agora,terrace,cart]=converted;
  assert.equal(new Set(converted.map(m=>m.key)).size,3);
  assert.match(agora.fs,/#define AF_PROMENADE/);
  assert.match(agora.fs,/rim=min\(vAfUV.x,1.-vAfUV.x\)/);
  assert.doesNotMatch(agora.vs,/attribute float cartOffset/);
  assert.match(terrace.fs,/#define AF_GRAVEL/);
  assert.doesNotMatch(cart.fs,/#define AF_GRAVEL/);
});

test('open gutters face up on both sides of the road and retain their own floor material',()=>{
  const kerb=mesh('athens-stone-road-curbs').children[0];
  const {position,channel,uv}=kerb.geometry.attributes;
  const a=new T.Vector3(),b=a.clone(),c=a.clone();
  let top=0,flipped=0,where=[],returns=0;
  for(let i=0;i<position.count;i+=3){
    if(!channel.getX(i))continue;
    for(let j=1;j<3;j++)assert.equal(channel.getX(i+j),1);
    const u=[0,1,2].map(j=>uv.getX(i+j));
    if(Math.min(...u)<0||Math.max(...u)>1){returns++;continue}
    a.fromBufferAttribute(position,i);
    b.fromBufferAttribute(position,i+1).sub(a);
    c.fromBufferAttribute(position,i+2).sub(a);
    if(b.cross(c).y<0){flipped++;where.push(a.toArray().map(v=>v|0).join())}
    top++;
  }
  assert.ok(top>10000&&returns>7000);
  assert.equal(flipped,0,where.join(' '));
  const {convert}=createGLFinishes({textures:{stone:new T.Texture()}});
  const curb=convert(kerb.material,kerb),s={...ShaderLib.standard,uniforms:{}};
  curb.onBeforeCompile(s);
  assert.match(s.fragmentShader,/#define AF_KERB/);
  assert.match(s.vertexShader,/attribute float channel;/);
  const wall=mesh('peripatos-analemmata-walls');
  const gutter=wall.geometry.attributes;
  let marked=0;
  for(let i=0;i<gutter.position.count;i++){
    if(!gutter.channel.getX(i))continue;
    assert.ok(gutter.normal.getY(i)>0);
    assert.ok(gutter.uv.getX(i)>=0&&gutter.uv.getX(i)<=1);
    marked++;
  }
  assert.ok(marked>3500);
  assert.equal(curb.customProgramCacheKey(),convert(wall.material,wall).customProgramCacheKey());
  const blocks=mesh('tripods-weathered-curb-blocks');
  assert.notEqual(curb.customProgramCacheKey(),convert(blocks.material,blocks).customProgramCacheKey());
});

test('both shoulders use the earth plate with a two-sided alpha feather and no cart attribute',()=>{
  const apron=mesh('athens-road-moss-verges').children[0];
  const earth=new T.Texture();
  const {convert}=createGLFinishes({textures:{earth}});
  const mat=convert(apron.material,apron),s={...ShaderLib.standard,uniforms:{}};
  mat.onBeforeCompile(s);
  assert.ok(mat.transparent&&!mat.depthWrite);
  assert.equal(s.uniforms.afPlate.value,earth);
  assert.match(s.fragmentShader,/#define AF_SHOULDER/);
  assert.match(s.fragmentShader,/#define AF_GRAVEL/);
  assert.doesNotMatch(s.vertexShader,/attribute float cartOffset;/);
  assert.match(s.fragmentShader,/diffuseColor.a\*=apron/);
});
