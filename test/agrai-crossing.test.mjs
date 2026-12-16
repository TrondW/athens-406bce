import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Matrix4,Raycaster,Vector3} from 'three/webgpu';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildIlissosTemple} from '../src/world/athens_monuments.js';
import {ANCIENT_ROADS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {buildAthensRoadsAndWaterworks,streamBankSections} from '../src/city/athens_roads.js';
import {CART_ROUTES} from '../src/city/cart-routes.js';
import {agraiCrossing,agraiAbutment} from '../src/city/agrai.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

let roads,plan,walk,temple;
const world=new AthensCollisionWorld();
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    roads=buildAthensRoadsAndWaterworks();
    roads.updateMatrixWorld(true);
    temple=buildIlissosTemple();
    temple.updateMatrixWorld(true);
    plan=agraiCrossing(heightAt);
    walk=buildAthensCrowds(null,{roads,monuments:temple},{people:false}).walkableHeightAt;
    world.populateMonumentsAndProps();
    world.populateFortificationWalls();
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});

test('the sanctuary road, its steps and both traffic lanes skirt the Ilissos temple',()=>{
  const road=ANCIENT_ROADS.find(r=>r.id==='olympieion_road');
  const {lane}=CART_ROUTES.find(r=>r.roadId===road.id);
  const point=new Vector3(),inverse=temple.matrixWorld.clone().invert();
  for(const name of ['road-olympieion_road','athens-steep-road-stairs-mesh']){
    const mesh=roads.getObjectByName(name);
    const toTemple=new Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
    const vertices=mesh.geometry.attributes.position;
    for(let i=0;i<vertices.count;i++){
      point.fromBufferAttribute(vertices,i).applyMatrix4(toTemple);
      const front=point.z>0&&Math.abs(point.x)<2.8?13:8.4;
      assert.ok(Math.abs(point.x)>5||Math.abs(point.z)>front,name);
    }
  }
  // Sample the same ground a walker uses, including the temple platform.
  // The former straight route jumped 2.3 m at its back wall.
  for(const offset of [-lane,0,lane])for(let i=1;i<road.pts.length;i++){
    const [a,b]=road.pts[i-1],[c,d]=road.pts[i];
    const dx=c-a,dz=d-b,len=Math.hypot(dx,dz),n=Math.ceil(len/.08);
    let last;
    for(let j=0;j<=n;j++){
      const x=a+dx*j/n-dz/len*offset,z=b+dz*j/n+dx/len*offset;
      if(x<735||x>828)continue;
      const h=walk(x,z);
      assert.equal(world.resolveCapsule(x,z,h).hitCount,0);
      if(last!==undefined)assert.ok(Math.abs(h-last)<.21);
      last=h;
    }
  }
});

function surface(name,u,v){
  const [x,z]=plan.point(u,v);
  const ray=new Raycaster(new Vector3(x,plan.y+4,z),new Vector3(0,-1,0));
  return ray.intersectObject(roads.getObjectByName(name))[0].point.y;
}

test('timber joists meet the stone seats above the channel',()=>{
  for(const u of [-1.12,-.56,0,.56,1.12]){
    for(const side of [-1,1]){
      const v=side*(plan.span-.22);
      const timber=surface('agrai:trestle',u,v);
      assert.ok(Math.abs(timber-(plan.y-.095))<.001);
      assert.ok(Math.abs(timber-surface('agrai:abutments',u,v)-.272)<.013);
    }
    for(let i=-10;i<=10;i++){
      const v=i*plan.bank*.095;
      const deck=surface('agrai:deck',u,v);
      assert.ok(deck-surface('stream-ilissos',u,v)>.5);
      assert.ok(Math.abs(deck-plan.y)<.016);
    }
  }
});

test('both staircases and the full span are passable with solid edges',()=>{
  for(const u of [-.74,-.22,0,.22,.74]){
    let last;
    for(let i=-325;i<=325;i++){
      const v=i*.04,p=plan.point(u,v),feet=walk(...p);
      if(last!==undefined)assert.ok(Math.abs(feet-last)<.19,'rise at '+[u,v]);
      last=feet;
      if(Math.abs(v)<plan.span)assert.ok(Math.abs(feet-plan.y)<.016);
      if(Math.abs(i)===325)assert.ok(Math.abs(feet-heightAt(...p))<.015);
      assert.equal(world.resolveCapsule(...p,feet).hitTag,null);
    }
  }
  for(const u of [-1.15,1.15])for(const v of [-plan.span-.65,0,plan.span+.65]){
    const p=plan.point(u,v),feet=walk(...p);
    assert.equal(world.resolveCapsule(...p,feet).hitTag,v?'bridge:agrai-step':'bridge:agrai-handrail');
  }
});

test('the abutments stay free of boulders and reed clumps',()=>{
  for(const {x,z,r} of streamBankSections().boulderPlaced)assert.ok(!agraiAbutment(x,z,r));
  const reeds=roads.getObjectByName('athens-riparian-reeds'),pose=new Matrix4();
  for(let i=0;i<reeds.count;i++){
    reeds.getMatrixAt(i,pose);
    assert.ok(!agraiAbutment(pose.elements[12],pose.elements[14],.46));
  }
});

test('footfalls rise to the gravel bars and carts stay clear of the river bend',()=>{
  const carts=ANCIENT_ROADS.filter(r=>CART_ROUTES.some(route=>route.roadId===r.id));
  const clear=(x,z)=>carts.every(r=>distToPolylineWithTangent(x,z,r.pts).dist>r.width*.5+10);
  assert.ok(clear(plan.x,plan.z));
  let checked=0;
  for(const mesh of roads.getObjectsByProperty('name','ilissos-gravel-margin')){
    const p=mesh.geometry.attributes.position;
    for(let i=3;i<p.count;i+=24){
      const x=p.getX(i),z=p.getZ(i);
      if(x<482||x>626)continue;
      assert.ok(clear(x,z));
      assert.ok(Math.abs(walk(x,z)-p.getY(i))<.025);
      const dx=x-p.getX(i-3),dz=z-p.getZ(i-3),stride=.04/Math.hypot(dx,dz);
      let last;
      for(let j=-60;j<=65;j++){
        const feet=walk(x+j*dx*stride,z+j*dz*stride);
        if(last!==undefined)assert.ok(Math.abs(feet-last)<.12,'shore at '+[x,z,j]);
        last=feet;
      }
      checked++;
    }
  }
  assert.ok(checked>80);
});

test('the GL gravel changes from damp shingle to matte soil without a second draw',()=>{
  const mesh=roads.getObjectByName('ilissos-gravel-margin');
  const mat=createGLFinishes().convert(mesh.material,mesh);
  const ramp=mat.roughnessMap;
  assert.equal(ramp.channel,1);
  const {position,uv1}=mesh.geometry.attributes;
  assert.equal(uv1.count,position.count);
  const roughness=i=>{
    const j=Math.floor(uv1.getX(i)*ramp.image.width);
    return ramp.image.data[4*j+1]*mat.roughness/255;
  };
  for(let i=0;i<position.count;i+=6){
    assert.ok(roughness(i+1)<.65);
    assert.ok(roughness(i+4)>.89);
    for(let k=1;k<6;k++)assert.ok(roughness(i+k)>roughness(i+k-1));
  }
});

test('the timber keeps its PBR maps within five draws for the bridge',()=>{
  const deck=roads.getObjectByName('agrai:deck');
  const mat=createGLFinishes().convert(deck.material,deck);
  assert.ok(mat.map&&mat.normalMap&&mat.roughnessMap);
  let triangles=0,draws=0;
  for(const name of ['agrai:walk','agrai:frame']){
    roads.getObjectByName(name).traverse(m=>{
      if(!m.isMesh)return;
      draws++;
      const geo=m.geometry;
      triangles+=(geo.index?.count??geo.attributes.position.count)/3;
      assert.equal(geo.attributes.uv.count,geo.attributes.position.count);
      assert.equal(!!m.userData.walkable,name==='agrai:walk');
    });
  }
  assert.equal(draws,5);
  assert.ok(triangles<10500);
});
