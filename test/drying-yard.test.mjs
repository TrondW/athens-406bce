import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {dryingYard,streetPennants} from '../src/living/drying-yard.js';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/interior_streamer.js';
import {computeBuildingElevation} from '../src/streaming/hero-buildings.js';
import {tripodSites} from '../src/city/athens_roads.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

let lines,cloth,shade;
before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  const yard=dryingYard(heightAt,new T.MeshStandardNodeMaterial({side:T.DoubleSide}));
  assert.equal(yard.children.length,3);
  [lines,cloth,shade]=yard.children;
});

// Recover the centrelines from the actual six-sided tubes, ignoring
// the repeated UV seam on each ring.
function center(ring,mesh=lines){
  const c=new T.Vector3(),p=new T.Vector3();
  for(let i=0;i<6;i++)c.add(p.fromBufferAttribute(mesh.geometry.attributes.position,ring*7+i));
  return c.multiplyScalar(1/6);
}

test('eight cord ends enter the two courtyard walls and each awning corner has a taut tie',()=>{
  const walls=HERO_ENTERABLE_BUILDINGS.filter(b=>b.archetype==='andron_courtyard');
  assert.equal(walls.length,2);
  for(const i of [0,48,49,97,98,101,104,107]){
    const p=center(i);
    const {x,z,w,d,rotY}=walls.find(b=>Math.abs(b.z-p.z)<7);
    const c=Math.cos(rotY),s=Math.sin(rotY);
    const u=(p.x-x)*c-(p.z-z)*s,v=(p.x-x)*s+(p.z-z)*c;
    const depth=w/2-Math.abs(u);
    assert.ok(depth>.02&&depth<.04&&Math.abs(v)<d/2-.15);
  }
  const {position,uv}=shade.geometry.attributes;
  const ties=[100,103,106,109].map(i=>center(i));
  for(let i=0;i<position.count;i++){
    if(!Number.isInteger(uv.getX(i))||!Number.isInteger(uv.getY(i)))continue;
    const p=new T.Vector3().fromBufferAttribute(position,i);
    const k=ties.findIndex(t=>t.distanceTo(p)<.0001);
    assert.ok(k>=0);
    ties.splice(k,1);
  }
  assert.equal(ties.length,0);
});

test('northern lines are secured to six bronze wall rings, clear of the stepped awnings and tripods',()=>{
  const [cord,rings,flags]=streetPennants(new T.MeshStandardNodeMaterial()).children;
  const paths=[],walls=new Set(),q=new T.Vector3();
  const metal=rings.geometry.attributes.position;
  const vertices=Array.from({length:metal.count},(_,j)=>q.fromBufferAttribute(metal,j).clone());
  for(let i=0;i<3;i++){
    const pts=Array.from({length:65},(_,j)=>center(65*i+j,cord));
    for(let j=0;j<64;j++)paths.push(new T.Line3(pts[j],pts[j+1]));
    for(const end of [pts[0],pts[64]]){
      const wall=HERO_ENTERABLE_BUILDINGS.find(b=>{
        const u=(end.x-b.x)*Math.cos(b.rotY)-(end.z-b.z)*Math.sin(b.rotY);
        const v=(end.x-b.x)*Math.sin(b.rotY)+(end.z-b.z)*Math.cos(b.rotY);
        return Math.abs(u)>3.3&&Math.abs(u)<b.w/2-.5&&Math.abs(v-b.d/2-.188)<.0001;
      });
      walls.add(wall.id);
      const height=end.y-computeBuildingElevation(wall).floorY;
      assert.ok(height>3.58&&height<wall.h-.28);
      assert.ok(vertices.some(p=>p.distanceTo(end)<.015));
      const bolts=vertices.filter(p=>p.distanceTo(end)<.275&&
        (p.x-wall.x)*Math.sin(wall.rotY)+(p.z-wall.z)*Math.cos(wall.rotY)<wall.d/2-.05);
      assert.equal(new Set(bolts.map(p=>p.toArray().join(','))).size,4);
    }
  }
  assert.equal(walls.size,6);
  const sites=tripodSites(),{position,uv,color}=flags.geometry.attributes;
  const p=new T.Vector3(),dyes=new Set();
  let pins=0;
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i);
    const shift=.27*uv.getY(i);
    assert.ok(p.y-heightAt(p.x,p.z)>3.10+.15*shift);
    for(const site of sites)assert.ok(Math.hypot(p.x-site.x,p.z-site.z)>4.8+1.12*shift);
    if(shift)continue;
    const d=Math.min(...paths.map(s=>p.distanceTo(s.closestPointToPoint(p,true,q))));
    assert.ok(d>.0155&&d<.0161);
    pins++;
    dyes.add(Math.round(1000*color.getX(i)/color.getZ(i)));
  }
  assert.equal(pins,18*13*7);
  assert.equal(dyes.size,5);
  const mat=createGLFinishes().convert(flags.material,flags);
  assert.ok(mat.vertexColors&&flags.castShadow&&flags.customDepthMaterial);
  assert.equal(mat.userData.glFinish,'festival');
  assert.ok(flags.geometry.index.count/3<12500);
});

test('all nine dyed cloths wrap the sagging lines and swing clear of the striped shade',()=>{
  const paths=[];
  for(const i of [0,49])for(let j=0;j<48;j++)paths.push(new T.Line3(center(i+j),center(i+j+1)));
  const across=new T.Vector3(2,0,1).normalize();
  const sail=shade.geometry.attributes.position;
  const p=new T.Vector3(),near=new T.Vector3();
  const widths=Array.from({length:sail.count},(_,i)=>p.fromBufferAttribute(sail,i).dot(across));
  const lo=Math.min(...widths),hi=Math.max(...widths);
  const {position,uv,color}=cloth.geometry.attributes;
  let pins=0;
  const dyes=new Set();
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i);
    const travel=uv.getY(i),u=p.dot(across);
    // Bound the projected excursion of both wind harmonics at once.
    const shift=.27*travel*across.dot(new T.Vector3(.5,.15,1));
    assert.ok(u+shift<lo-.15||u-shift>hi+.15);
    assert.ok(p.y-heightAt(p.x,p.z)>.27*travel*.15+2.24);
    if(travel>0)continue;
    const d=Math.min(...paths.map(s=>p.distanceTo(s.closestPointToPoint(p,true,near))));
    assert.ok(d>.0155&&d<.0161);
    pins++;
    dyes.add(Math.round(1000*color.getX(i)/color.getZ(i)));
  }
  assert.equal(pins,9*23*7);
  assert.equal(dyes.size,9);
  const {convert}=createGLFinishes();
  const mat=convert(cloth.material,cloth);
  assert.ok(mat.vertexColors&&cloth.castShadow&&cloth.receiveShadow&&cloth.customDepthMaterial);
  assert.equal(mat.userData.glFinish,'festival');
  assert.ok(cloth.geometry.index.count/3<12000);
});
