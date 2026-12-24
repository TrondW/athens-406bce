import {residentialPaths as frontagePaths} from '../src/city/residential-paths.js';
import {crossesFootprint as cutsAccess} from '../pipeline/narrow-passages.mjs';
import {meliteCounter} from '../src/city/curbside-stalls.js';
import {before, test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OBB} from 'three/addons/math/OBB.js';
import {loadAthensTerrain, heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry, buildAtticaTerrainGroup} from '../src/world/athens_terrain_mesh.js';
import {buildAthensRoadsAndWaterworks, tripodsGround} from '../src/city/athens_roads.js';
import {buildAthensLivingProps} from '../src/city/athens_living_props.js';
import {buildFestival} from '../src/living/festival.js';
import {oliveGravel} from '../src/living/olive-gravel.js';
import {flowerJar,kidPlacements} from '../src/living/market.js';
import {offerings} from '../src/living/offerings.js';
import {tripodsAnimals} from '../src/living/tripods-animals.js';
import {marketPitches,potteryTables,sideTables} from '../src/city/market-pitches.js';
import {festivalJars} from '../src/arch/dionysos-stone.js';
import {courtSurface} from '../src/arch/dionysos-court.js';
import {deliveryStock,shopfronts,tripodsCarts} from '../src/living/market-stock.js';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/interior_streamer.js';

const city = new T.Group();
const supports = [];
const animalURLs=Object.keys(tripodsAnimals(()=>0)).map(id=>'/external_assets/pbr/models/animals/'+id+'.glb');
const hasAnimals=animalURLs.every(url=>existsSync(new URL('..'+url,import.meta.url)));
const stockURLs=['wooden_stool_01','folding_wooden_stool','ceramic_vase_02','ceramic_pot','wooden_bucket_01',
  'wooden_crate_01','planter_pot_clay','brass_vase_02','brass_vase_04'].map(id=>'/external_assets/pbr/models/props/'+id+'.glb');
const hasStock=stockURLs.every(url=>existsSync(new URL('..'+url,import.meta.url)));
const tableURLs=['WoodenTable_01','wooden_table_02'].map(id=>'/external_assets/pbr/models/props/'+id+'.glb');
const hasTables=tableURLs.every(url=>existsSync(new URL('..'+url,import.meta.url)));
before(async () => {
  const {document, Image, fetch} = globalThis;
  const {load} = GLTFLoader.prototype;
  try {
    globalThis.fetch = async url => new Response(readFileSync(new URL('..'+url, import.meta.url)));
    await loadAthensTerrain();
    // Exercise the real scan instancing and contact sync without decoding
    // textures. Complete these GLBs only after the shadow pool is in place.
    const scans=new Map(),pending=[];
    if(hasAnimals||hasStock||hasTables){
      const loader=new GLTFLoader().register(parser=>({
        name:'geometryOnly',
        beforeRoot(){
          for(const mesh of parser.json.meshes)for(const p of mesh.primitives)delete p.material;
        },
      }));
      for(const url of [...(hasAnimals?animalURLs:[]),...(hasStock?stockURLs:[]),...(hasTables?tableURLs:[])]){
        const b=readFileSync(new URL('..'+url,import.meta.url));
        scans.set(url,await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),''));
      }
    }
    // Skip texture drawing and unrelated GLBs.
    const ctx = new Proxy({}, {get: () => () => ctx});
    globalThis.document = {createElement: () => ({getContext: () => ctx})};
    globalThis.Image = class {};
    GLTFLoader.prototype.load = (url, ready) => scans.has(url)
      ? pending.push(()=>ready(scans.get(url))) : ready({scene: new T.Group()});
    const roads = buildAthensRoadsAndWaterworks();
    const terrain = buildAtticaTerrainGroup();
    city.add(terrain, roads);
    city.add(buildAthensLivingProps(roads));
    for(const loadScan of pending)loadScan();
    city.updateMatrixWorld(true);
    supports.push(...terrain.children.filter(o => o.name.startsWith('terrain-core-')));
    for (const name of ['athens-road-moss-verges','road-street_of_tripods','athens-road-junction-aprons']) {
      supports.push(roads.getObjectByName(name));
    }
  } finally {
    globalThis.fetch = fetch;
    GLTFLoader.prototype.load = load;
    if (document === undefined) delete globalThis.document; else globalThis.document = document;
    if (Image === undefined) delete globalThis.Image; else globalThis.Image = Image;
  }
});


test('road, kerb and verge faces stay right side up at short bends',()=>{
  const roads=city.getObjectByName('athens-roads-and-waterworks');
  const verges=roads.getObjectByName('athens-road-moss-verges');
  const kerbs=roads.getObjectByName('athens-stone-road-curbs');
  let checked=0;
  for(const mesh of [...roads.children.filter(o=>o.isMesh&&o.name.startsWith('road-')),
    ...verges.children,...kerbs.children]){
    const {attributes:{position:p,uv,channel},index}=mesh.geometry;
    const at=i=>index?index.getX(i):i;
    for(let i=0;i<(index?.count??p.count);i+=3){
      const a=at(i),b=at(i+1),c=at(i+2);
      if(channel){
        // Only the broad cap of the kerb. Exclude gutters, end caps
        // and the upright faces below the two bevels.
        const cap=j=>uv.getX(j)>.31&&uv.getX(j)<.69;
        if(channel.getX(a)>0||!cap(a)||!cap(b)||!cap(c))continue;
      }
      const x=p.getX(a),z=p.getZ(a);
      const normalY=(p.getZ(b)-z)*(p.getX(c)-x)-(p.getX(b)-x)*(p.getZ(c)-z);
      assert.ok(normalY>=-1e-8,'folded ribbon at '+[x,z]);
      checked++;
    }
  }
  assert.ok(checked>50000);
});

test('all 72 street loads, six benches and eight workshop braziers leave the houses and doorways clear',
  {skip:!hasStock&&'Local market scans are unavailable'},()=>{
  const props=city.getObjectByName('athens-406bce-living-props');
  const ground=props.userData.tripodsGround;
  const {stock,braziers}=shopfronts();
  const loads=[...deliveryStock,...stock];
  assert.equal(loads.length,72);
  const houses=HERO_ENTERABLE_BUILDINGS.map(({x,z,w,d,rotY})=>{
    const m=new T.Matrix4().makeRotationY(rotY).setPosition(x,ground(x,z),z);
    const body=new OBB(new T.Vector3(),new T.Vector3(w/2,6,d/2)).applyMatrix4(m);
    const entry=new OBB(new T.Vector3(0,0,d/2+1.5),new T.Vector3(1.8,6,1.5));
    entry.center.applyMatrix4(m);
    entry.rotation.setFromMatrix4(m);
    return {body,entry};
  });
  const boxes=[],seen=new Set(),world=new T.Matrix4(),p=new T.Vector3();
  const check=(obb,name)=>{
    for(const other of boxes)assert.ok(!other.intersectsOBB(obb),name+' overlapping goods');
    boxes.push(obb);
    for(const {body,entry} of houses){
      assert.ok(!body.intersectsOBB(obb),name+' inside a house');
      assert.ok(!entry.intersectsOBB(obb),name+' blocks a doorway');
    }
  };
  assert.equal(braziers.length,8);
  for(const [x,z] of braziers){
    check(new OBB(new T.Vector3(x,ground(x,z)+.6,z),new T.Vector3(.36,.65,.36)),'brazier');
    assert.ok(Math.abs(x-(225+(55-z)/7))>1.2,'brazier in the centre of the street');
  }
  let bench=0;
  props.traverse(o=>{
    if(!o.isInstancedMesh||!/^(polyhaven-|agora:storage-pithoi|athens-wicker|tripods-marble-street-benches)/.test(o.name))return;
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,world);
      world.premultiply(o.matrixWorld);
      const {x,y,z}=p.setFromMatrixPosition(world);
      if(x<210||x>241||z< -33||z>62.8||y>ground(x,z)+.4)continue;
      const position=o.geometry.attributes.position;
      const box=new T.Box3().setFromBufferAttribute(position);
      const obb=new OBB().fromBox3(box).applyMatrix4(world);
      check(obb,o.name+' at '+[x,z]);
      if(o.name.startsWith('tripods-marble-street-benches')){bench++;continue}
      const item=loads.find(([,u,v])=>Math.hypot(u-x,v-z)<.0001);
      assert.ok(item,o.name+' outside the delivery area at '+[x,z]);
      seen.add(item);
      let n=0,lowest=Infinity;
      for(let j=0;j<position.count;j++){
        if(position.getY(j)>box.min.y+.005)continue;
        p.fromBufferAttribute(position,j).applyMatrix4(world);
        const d=p.y-ground(p.x,p.z);
        if(n++===0)assert.ok(Math.abs(gap(p)-d)<.0001);
        assert.ok(d>-.008&&d<.004,o.name+' base '+d+' at '+[x,z]);
        lowest=Math.min(lowest,d);
      }
      assert.ok(lowest<0);
    }
  });
  assert.equal(bench,6);
  assert.equal(seen.size,loads.length);
  const goods=props.getObjectByName('r38:tripods-delivery');
  assert.ok(goods.castShadow&&goods.receiveShadow&&goods.material.vertexColors);
  const {position}=goods.geometry.attributes;
  for(const [x,z] of [[225.96,56.28],[226,55.67],[226.50,56.115],[226.94,50.75],[225.75,54.86]]){
    let lowest=Infinity,contact=0;
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i);
      if(Math.hypot(p.x-x,p.z-z)>.25)continue;
      const d=p.y-ground(p.x,p.z);
      if(d<0)contact++;
      lowest=Math.min(lowest,d);
    }
    assert.ok(contact>=24&&lowest>-.004);
  }
});

// Recover the welded components of a merged mesh, independent of triangle order.
function components(name) {
  const p = city.getObjectByName(name).geometry.attributes.position;
  const parts = new Map();
  for (let i = 0; i < p.count; i += 3) {
    const points = [i,i+1,i+2].map(j => new T.Vector3().fromBufferAttribute(p,j));
    const linked = new Set(points.map(v => parts.get(v.toArray().join())).filter(Boolean));
    const group = linked.values().next().value ?? new Map();
    for (const link of linked) if (link !== group) {
      for (const [key,v] of link) {group.set(key,v); parts.set(key,group)}
    }
    for (const v of points) {
      const key = v.toArray().join();
      parts.set(key,group);
      group.set(key,v);
    }
  }
  return Array.from(new Set(parts.values()), group => Array.from(group.values()));
}

const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0,-1,0), 0, 3);
function gap({x,y,z}) {
  ray.ray.origin.set(x,y+1,z);
  return y - ray.intersectObjects(supports)[0].point.y;
}

test('eleven street animals and their contact shadows stay on the rendered ground when the walkers refresh',
  {skip:!hasAnimals&&'Local animal scans are unavailable'},()=>{
  const props=city.getObjectByName('athens-406bce-living-props');
  const {tripodsGround:ground,regroundAnimals}=props.userData;
  const shadows=props.getObjectByName('animals:contact-ao-shadows');
  const curb=city.getObjectByName('tripods-weathered-curb-blocks');
  const point=new T.Vector3(),up=new T.Vector3(0,1,0);
  const shadow=new T.Matrix4(),world=new T.Matrix4();
  const expected=tripodsAnimals(ground);
  const courtyards=HERO_ENTERABLE_BUILDINGS.filter(b=>b.archetype==='andron_courtyard');
  assert.equal(courtyards.length,2);
  for(const refresh of [false,true]){
    if(refresh)regroundAnimals((x,z)=>ground(x,z)+.15);
    const checked=new Set();
    props.traverse(mesh=>{
      if(!mesh.isInstancedMesh||!mesh.name.startsWith('animals:'))return;
      const id=mesh.name.split(':')[1];
      if(!expected[id])return;
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,world);
        point.setFromMatrixPosition(world);
        const pose=expected[id].find(({x,z})=>Math.hypot(x-point.x,z-point.z)<.0001);
        if(!pose)continue;
        const center=point.clone();
        if(id==='donkey_laden')for(const {x,z,rotY,w,d} of courtyards){
          const c=Math.cos(rotY),s=Math.sin(rotY);
          for(let j=0;j<p.count;j++){
            point.fromBufferAttribute(p,j).applyMatrix4(world);
            const u=(point.x-x)*c-(point.z-z)*s,v=(point.x-x)*s+(point.z-z)*c;
            assert.ok(Math.abs(u)>w/2+1||Math.abs(v)>d/2+1,'pack load in the courtyard');
          }
        }
        let n=0,lowest=Infinity;
        for(let j=0;j<p.count;j++){
          if(p.getY(j)>.006)continue;
          point.fromBufferAttribute(p,j).applyMatrix4(world);
          const d=point.y-ground(point.x,point.z);
          if(n%80===0){
            assert.ok(Math.abs(gap(point)-d)<.0001,id+' pavement');
            assert.ok(!ray.intersectObject(curb).some(h=>h.distance<1),id+' standing in a curb');
          }
          assert.ok(Math.abs(d)<.006,id+' foot gap '+d);
          lowest=Math.min(lowest,d);
          n++;
        }
        if(!n)continue;
        assert.ok(n>=30&&lowest<0,id+' unsupported');
        let discs=0;
        for(let j=0;j<shadows.count;j++){
          shadows.getMatrixAt(j,shadow);
          point.setFromMatrixPosition(shadow);
          if(Math.hypot(point.x-center.x,point.z-center.z)>.0001)continue;
          assert.ok(Math.abs(point.y-center.y-.005)<.00001);
          assert.ok(Math.abs(gap(point)-.002)<.0001,id+' contact disc');
          assert.ok(up.clone().transformDirection(world).dot(up.clone().transformDirection(shadow))>.999999);
          discs++;
        }
        assert.equal(discs,1);
        checked.add(pose);
      }
    });
    assert.equal(checked.size,11);
  }
});

test('all nine street olive roots emerge from the sloping verge, with their tips buried', () => {
  const ground=city.getObjectByName('athens-406bce-living-props').userData.tripodsGround;
  const tree=buildFestival((x,z)=>ground(x,z)+.3,{addCylinder(){}},null,ground)
    .group.getObjectByName('Tripods:street-olive');
  tree.updateWorldMatrix(true,false);
  const {position,uv}=tree.geometry.attributes;
  const point=i=>new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(tree.matrixWorld);
  // Radiate from every point of the buried heel ring. The bole has deep
  // furrows, so a ray can exit, re-enter an adjacent ridge and exit again.
  // The first and final crossings must both be exits.
  const trunk=new T.BufferGeometry();
  trunk.setAttribute('position',position);
  trunk.setIndex(new T.BufferAttribute(tree.geometry.index.array.slice(0,44*22*6),1));
  const wood=new T.Mesh(trunk,new T.MeshBasicMaterial({side:T.DoubleSide}));
  const exit=new T.Raycaster(new T.Vector3(),new T.Vector3(1,0,0));
  // After the trunk, each root has ten rings and a duplicated UV seam.
  const heights=[];
  for(let i=0;i<9;i++){
    const ring=45*23+13*10*i;
    const tip=point(ring),knee=point(ring+6*13);
    heights.push(ground(tip.x,tip.z));
    assert.ok(Math.abs(gap(tip)-(tip.y-heights.at(-1)))<.0001);
    for(let j=0;j<13;j++){
      const v=point(ring+j);
      const depth=ground(v.x,v.z)-v.y;
      assert.ok(depth>.09 && depth<.16);
      exit.ray.origin.fromBufferAttribute(position,ring+9*13+j);
      for(let k=0;k<8;k++){
        exit.ray.direction.set(Math.cos(k*Math.PI/4),0,Math.sin(k*Math.PI/4));
        const hits=exit.intersectObject(wood);
        assert.equal(hits.length%2,1,'exposed root '+i+' heel '+j);
        assert.ok(hits[0].distance>.07,'heel too near bark at root '+i);
        for(const [n,hit] of hits.entries()){
          const outward=hit.face.normal.dot(exit.ray.direction)>0;
          assert.equal(outward,n%2===0,'wrong crossing orientation at root '+i);
        }
      }
    }
    assert.ok(knee.y-ground(knee.x,knee.z)>.2);
  }
  assert.ok(Math.max(...heights)-Math.min(...heights)>.25);
  // The first secondary branch follows the first 12-section main bough.
  const start=45*23+13*10*9+18*13;
  for(let i=0;i<7;i++){
    const lo=start+i*8,hi=lo+7;
    assert.ok(point(lo).distanceTo(point(hi))<.00001);
    assert.ok(uv.getY(lo)<0&&Math.abs(uv.getX(hi)-uv.getX(lo)-1)<.00001);
  }
});

test('one solid bevelled curb leaves a clear landing in front of the victory tripod', () => {
  const name = 'tripods-weathered-curb-blocks';
  assert.equal(components(name).length, 1);
  const curb = city.getObjectByName(name);
  const m = new T.Matrix4();
  for (let i = 0; i < curb.count; i++) {
    curb.getMatrixAt(i,m);
    const {x,z} = new T.Vector3().setFromMatrixPosition(m);
    assert.ok(Math.hypot(x-220,z-53.5) >= 2.1);
  }
});

test('the headless bake and live street seat all six painted offerings on the same triangles', () => {
  const roads = buildAthensRoadsAndWaterworks(null, {tripodsSurfaceOnly:true});
  const positions = buildAtticaCoreGeometry().attributes.position;
  const baked = tripodsGround(roads, positions);
  const live = city.getObjectByName('athens-406bce-living-props').userData.tripodsGround;
  for (const [x,z] of offerings) {
    assert.equal(baked(x,z),live(x,z));
    assert.ok(Math.abs(gap({x,z,y:live(x,z)})) < .0001);
    // Keep the transparent verge tight to the soil even where it fades out.
    assert.ok(Math.abs(live(x,z)-heightAt(x,z)) < .012);
  }
  const pots = (support, walk) => buildFestival(walk, {addCylinder(){}}, null, support)
    .group.getObjectByName('Tripods:painted-offerings').geometry.attributes.position.array;
  assert.deepEqual(pots(baked,heightAt), pots(live,(x,z) => heightAt(x,z)+.07));
  const ware=buildFestival(heightAt,{addCylinder(){}},null,live)
    .group.getObjectByName('Tripods:painted-offerings').geometry;
  const {position,uv}=ware.attributes;
  // Use independent downward raycasts against the game meshes. Every
  // lowest ring has 64 segments and a closing UV seam.
  const feet=offerings.map(()=>[]);
  for(let i=0;i<position.count;i++){
    const t=uv.getY(i)*offerings.length;
    if(t%1>.0081)continue;
    feet[Math.floor(t)].push(gap(new T.Vector3().fromBufferAttribute(position,i)));
  }
  for(const ring of feet){
    assert.equal(ring.length,65);
    assert.ok(Math.max(...ring)<.0005,'visible gap at the downhill edge');
    assert.ok(Math.min(...ring)>-.01,'foot buried in the verge');
  }
});

test('all 27 bronze feet contact the local grade around their flared rims', () => {
  const feet = components('tripods-bronze-braziers')
    .map(points => points.filter(v => v.y < heightAt(v.x,v.z) + .115))
    .filter(points => points.length);
  assert.equal(feet.length, 27);
  for (const foot of feet) {
    const gaps = foot.map(gap);
    assert.ok(Math.min(...gaps) >= -.004);
    assert.ok(gaps.filter(d => d <= .001).length >= 10);
  }
});

test('fallen amphora and 14 curved sherds sit on the visible road, verge or apron', () => {
  const clay = components('tripods:broken-amphora-and-sherds');
  assert.equal(clay.length, 15);
  let sherds = 0;
  for (const piece of clay) {
    const gaps = piece.map(gap);
    assert.ok(Math.abs(Math.min(...gaps)) < .003);
    if (Math.max(...gaps) < .03) {
      sherds++;
      assert.ok(gaps.filter(d => d <= .001).length >= 3);
    }
  }
  assert.equal(sherds, 14);
});

test('each pointed transport jar has a pair of handles and a stand seated on the paving', () => {
  const pieces = ['r38:street-agora-amphorae','r38:street-agora-amphorae-pale']
    .flatMap(components).filter(part => part[0].x > 200)
    .map(part => ({part, box:new T.Box3().setFromPoints(part)}));
  const jars = pieces.filter(({box}) => box.max.y-box.min.y > .6);
  assert.equal(jars.length, 5);
  for (const {part} of pieces) for (const p of part) {
    assert.ok(Math.hypot(p.x-223.75,p.z-56.10)>.70,'Simos turns into a delivery jar');
  }
  for (const {box} of jars) {
    const {x,z} = box.getCenter(new T.Vector3());
    const fittings = pieces.filter(({box:b}) => b !== box && b.intersectsBox(box));
    const stands = fittings.filter(({box:b}) => b.min.y < box.min.y);
    assert.equal(fittings.length, 3);
    assert.equal(stands.length, 1);
    const [{part,box:stand}] = stands;
    const y = box.min.y - gap({x,y:box.min.y,z});
    assert.ok(box.min.y > y && box.min.y < y+.03);
    assert.ok(stand.max.y > y+.13 && stand.max.y < y+.18);
    const foot = part.filter(p => p.y < y+.01 && Math.hypot(p.x-x,p.z-z) > .075);
    assert.ok(foot.length >= 4);
    for (const p of foot) assert.ok(gap(p) > -.005);
  }
});

import {barrowContacts,barrowCargo} from '../src/city/barrow.js';

test('supply carts carry seven supported pieces within the rails and both northern axles seat on the verge',
  {skip:!hasStock&&'Local market scans are unavailable'},()=>{
  const fleet=[],items=[],v=new T.Vector3();
  city.traverse(mesh=>{
    if(!mesh.isInstancedMesh)return;
    const {name}=mesh;
    if(!/^(athens-supply-cart-|agora-cart-timber-rests|agora:storage-pithoi|polyhaven-(?:wooden-crates|attic-.*-figure-vases))/.test(name))return;
    for(let i=0;i<mesh.count;i++){
      const pose=new T.Matrix4();
      mesh.getMatrixAt(i,pose);
      pose.premultiply(mesh.matrixWorld);
      const item={pose,name,p:mesh.geometry.attributes.position};
      if(name.startsWith('athens-supply-cart-timber'))fleet.push(item);
      else items.push(item);
    }
  });
  assert.ok(fleet.length>20);
  let checked=0;
  for(const {pose} of fleet){
    const inverse=pose.clone().invert(),pieces=[];
    const axle=v.setFromMatrixPosition(pose).clone();
    const north=tripodsCarts.some(c=>Math.hypot(c.x-axle.x,c.z-axle.z)<.001);
    let tyres=0,rest=0;
    for(const {pose:m,name,p} of items){
      const local=inverse.clone().multiply(m);
      v.setFromMatrixPosition(local);
      const centre=v.length()<.001;
      if(name.startsWith('agora-cart-timber-rests')){
        if(!north||!centre)continue;
        assert.ok(m.equals(pose));
        const d=gap(new T.Vector3(0,-.042,1.72).applyMatrix4(m));
        assert.ok(d<=0&&d>-.009,'shaft support '+d);
        rest++;
      }else if(name.startsWith('athens-supply-cart-iron')){
        if(!north||!centre)continue;
        assert.ok(m.equals(pose));
        for(const side of [-1,1]){
          const rim=new Map();
          for(let i=0;i<p.count;i++){
            if(p.getX(i)*side<0||p.getY(i)>.002)continue;
            v.fromBufferAttribute(p,i);
            rim.set(v.toArray().join(','),v.clone().applyMatrix4(m));
          }
          const d=Math.min(...Array.from(rim.values(),gap));
          assert.ok(d<=.0001&&d>-.009,'tyre '+d+' at '+[axle.x,axle.z]);
          tyres++;
        }
      }else{
        const bulk=name.startsWith('athens-supply-cart-');
        if(bulk?!centre:Math.abs(v.y-.9)>.001||Math.abs(v.x)>.7||Math.abs(v.z)>1.1)continue;
        const count=bulk?2:1;
        for(let k=0;k<count;k++){
          const box=new T.Box3();
          for(let j=k*p.count/count;j<(k+1)*p.count/count;j++)box.expandByPoint(v.fromBufferAttribute(p,j).applyMatrix4(local));
          assert.ok(box.min.x>-.735&&box.max.x<.735&&box.min.z>-1.12&&box.max.z<1.12,name+' on rail or shaft');
          const top=k===1&&name.includes('planks');
          assert.ok(Math.abs(box.min.y-(top?.97:.90))<.003,name+' unsupported');
          if(top)assert.ok(Math.abs(box.min.y-pieces.at(-1).box.max.y)<.0001);
          box.expandByScalar(-.0001);
          for(const other of pieces)assert.ok(!other.box.intersectsBox(box),other.name+' overlaps '+name);
          pieces.push({name,box});
        }
      }
    }
    assert.equal(pieces.length,7);
    if(north){
      assert.equal(tyres,2);
      assert.equal(rest,1);
      checked++;
    }
  }
  assert.equal(checked,2);
});

// The carved wooden bodies are now large enough to be split into spatial
// cells. Recover their original load order from the unsplit iron fittings.
function barrows(){
  const iron=city.getObjectByName('athens-handbarrows-iron-strapping');
  const byOrigin=new Map();
  city.traverse(mesh=>{
    if(!mesh.isInstancedMesh||!mesh.name.startsWith('athens-wooden-handbarrows'))return;
    for(let i=0;i<mesh.count;i++){
      const pose=new T.Matrix4();
      mesh.getMatrixAt(i,pose);
      pose.premultiply(mesh.matrixWorld);
      const key=pose.elements.slice(12,15).join();
      assert.ok(!byOrigin.has(key));
      byOrigin.set(key,{pose,geometry:mesh.geometry});
    }
  });
  assert.equal(byOrigin.size,iron.count);
  return Array.from({length:iron.count},(_,i)=>{
    const m=new T.Matrix4();
    iron.getMatrixAt(i,m);
    m.premultiply(iron.matrixWorld);
    const cart=byOrigin.get(m.elements.slice(12,15).join());
    assert.ok(cart?.pose.equals(m));
    return cart;
  });
}

test('both tyres, the two resting legs and the load follow the sloping Tripods apron',()=>{
  let checked=0;
  for(const {pose:m} of barrows()){
    if(m.elements[12]!==222||m.elements[14]!==58)continue;
    checked++;
    for(const contact of barrowContacts){
      const d=gap(new T.Vector3(...contact).applyMatrix4(m));
      assert.ok(d<=.001&&d>-.007,'contact distance '+d);
    }
    const cargo=barrowCargo(m,-.213,-.34,.4,.70);
    const point=new T.Vector3(cargo.x,cargo.y,cargo.z).applyMatrix4(m.clone().invert());
    assert.ok(point.distanceTo(new T.Vector3(-.213,.53,-.34))<1e-6);
    assert.ok(new T.Vector3(0,1,0).applyQuaternion(cargo.quaternion)
      .distanceTo(new T.Vector3(0,1,0).transformDirection(m))<1e-6);
  }
  assert.equal(checked,1);
});

test('the market jar sits on the apron, its cuttings clear the lip and the handgrips clear the table',async()=>{
  const {buildAthensCrowds}=await import('../src/living/crowds.js');
  const livingProps=city.getObjectByName('athens-406bce-living-props');
  const {walkableHeightAt:floor}=buildAthensCrowds(null,{livingProps,roads:city.children[1]},{people:false});
  const ground=livingProps.userData.tripodsGround;
  const {group}=buildFestival(floor,{addCylinder(){}},null,ground);
  const x=221.65,z=59.81,jar=flowerJar(floor,ground);
  const p=jar.attributes.position;
  assert.ok(p.count<20000&&jar.attributes.uv.array.every(a=>a===0));
  jar.computeBoundingBox();
  const {min,max}=jar.boundingBox;
  let feet=0;
  const point=new T.Vector3();
  for(let i=0;i<p.count;i++){
    if(p.getY(i)!==min.y)continue;
    const delta=gap(point.fromBufferAttribute(p,i));
    assert.ok(delta<0&&delta>-.03,'foot outside the apron '+delta);
    feet++;
  }
  assert.ok(feet>=48);
  const clay=new T.Mesh(jar,new T.MeshBasicMaterial({side:T.DoubleSide}));
  const plants=group.getObjectByName('Tripods:market-garden').geometry.attributes.position;
  const ray=new T.Raycaster();
  let stems=0;
  for(let i=0;i<plants.count;i++){
    point.fromBufferAttribute(plants,i);
    if(point.y>max.y||Math.hypot(x-point.x,z-point.z)>.21)continue;
    ray.ray.origin.set(x,point.y,z);
    ray.ray.direction.subVectors(point,ray.ray.origin).normalize();
    ray.far=point.distanceTo(ray.ray.origin)+.006;
    assert.equal(ray.intersectObject(clay).length,0,'cutting crosses the clay');
    stems++;
  }
  assert.ok(stems>=100);
  const table=group.getObjectByName('Tripods:wood');
  table.updateMatrixWorld(true);
  const {pose,geometry}=barrows().find(({pose:m})=>m.elements[12]===222&&m.elements[14]===58);
  const shaft=geometry.attributes.position;
  const grips=new Set(),corners=new Set();
  ray.ray.direction.set(0,1,0);
  ray.far=1.075;
  for(let i=0;i<shaft.count;i++){
    point.fromBufferAttribute(shaft,i);
    if(point.z<1.45)continue;
    const r=Math.hypot(Math.abs(point.x)-.35,point.y-.496);
    assert.ok(r<.0231);
    if(point.z<1.70){
      assert.ok(r>.017);
      grips.add(Math.sign(point.x));
      corners.add(point.x);
    }
    point.applyMatrix4(pose);
    assert.ok(Math.hypot(point.x-x,point.z-z)>.28);
    ray.ray.origin.copy(point);
    ray.ray.origin.y-=1;
    assert.equal(ray.intersectObject(table).length,0,'shaft touches trestle');
  }
  assert.equal(grips.size,2);
  assert.ok(corners.size>24);
});

test('all handbarrow loads sit on the boards, clear of one another and both side rails',()=>{
  const carts=barrows();
  // A handle extends beyond the edge of the bed. Check both ends of
  // its horizontal faces against the actual top surface of the deck.
  const vertices=carts[0].geometry.attributes.position;
  let ends=0;
  for(let j=0;j<vertices.count;j++){
    if(vertices.getZ(j)<1.7)continue;
    assert.ok(vertices.getY(j)<.53,'handle projects into the load');
    ends++;
  }
  assert.ok(ends>0);
  const cargo=[];
  city.traverse(o=>{
    if(!o.isInstancedMesh||!/^(athens-wicker-baskets-|agora:storage-pithoi|polyhaven-(?:attic-red-figure-vases|terracotta-cooking-pots|bronze-oinochoai))/.test(o.name))return;
    for(let i=0;i<o.count;i++){
      const m=new T.Matrix4();
      o.getMatrixAt(i,m);
      cargo.push({m:m.premultiply(o.matrixWorld),pos:o.geometry.attributes.position,name:o.name});
    }
  });
  const v=new T.Vector3();
  for(const [i,{pose}] of carts.entries()){
    const bed=pose.clone().invert();
    const boxes=[];
    let checked=0;
    for(const {m,pos,name} of cargo){
      const local=new T.Matrix4().multiplyMatrices(bed,m);
      v.setFromMatrixPosition(local);
      if(Math.abs(v.x)>.42||Math.abs(v.y-.53)>.001||Math.abs(v.z)>.665)continue;
      const wicker=name.startsWith('athens-wicker-baskets-');
      if(wicker){
        assert.ok(Math.abs(v.x-.218)<.001&&Math.abs(v.z)<.31);
        checked++;
      }
      const box=new T.Box3();
      for(let j=0;j<pos.count;j++){
        v.fromBufferAttribute(pos,j).applyMatrix4(local);
        box.expandByPoint(v);
        assert.ok(Math.abs(v.x)<.425 && Math.abs(v.z)<.665,name+' touches a board');
      }
      assert.ok(Math.abs(box.min.y-.53)<(wicker?.0002:.003),name+' does not rest on the deck');
      for(const other of boxes)assert.ok(!other.box.intersectsBox(box),name+' overlaps '+other.name);
      boxes.push({name,box});
    }
    assert.equal(checked,i%2===0?1:2,'cart '+i+' missing its basket');
    if(hasStock)assert.equal(boxes.length,4);
  }
});

test('theatre handbarrow legs and tyres stand on the actual court clear of its curbs',()=>{
  const court=city.getObjectByName('v6-sanctuary-dionysus-beaten-earth-court');
  const curb=city.getObjectByName('dionysos:court-kerbs');
  assert.ok(curb?.isMesh);
  let checked=0;
  for(const {pose} of barrows()){
    const {x,z}=new T.Vector3().setFromMatrixPosition(pose);
    if(x<80||x>150||z<120||z>151)continue;
    for(const pt of barrowContacts){
      const v=new T.Vector3(...pt).applyMatrix4(pose);
      ray.ray.origin.set(v.x,v.y+1,v.z);
      const top=ray.intersectObjects([...supports,court,curb])[0];
      assert.equal(top.object.id,court.id);
      assert.ok(v.y-top.point.y<0&&v.y-top.point.y>-.007);
      checked++;
    }
  }
  assert.equal(checked,8);
});

test('limestone chips have buried skirts, exposed crowns and a clear resting area',()=>{
  const ground=city.getObjectByName('athens-406bce-living-props').userData.tripodsGround;
  const {position:p,normal}=oliveGravel(ground,kidPlacements).attributes;
  assert.deepEqual(p.array,oliveGravel(ground,kidPlacements).attributes.position.array);
  assert.ok(p.count>2000&&p.count<20000);
  assert.equal(p.count%9,0);
  for(let i=0;i<p.count;i+=9){
    // A sector contains one top triangle, then its two side triangles.
    const height=j=>p.getY(j)-ground(p.getX(j),p.getZ(j));
    assert.ok(height(i+3)<0&&height(i+4)<0);
    assert.ok(height(i+2)>.001&&height(i+2)<.055);
    assert.ok(normal.getY(i)>0);
    for(const [x,z,,s] of kidPlacements)
      assert.ok(Math.hypot(x-p.getX(i+3),z-p.getZ(i+3))>=.69*s);
  }
});

test('all street counters stand outside the traffic lanes, terraces and entrance flights',async()=>{
  const {buildAthensNeighborhoods}=await import('../src/city/athens_neighborhoods.js');
  const {tripodSites}=await import('../src/city/athens_roads.js');
  const {ANCIENT_ROADS}=await import('../src/city/athens_master_plan.js');
  const {atticaGround}=await import('../src/world/attica-ground.js');
  const {archetypes,placements,terraces,stairTiers}=buildAthensNeighborhoods({layoutOnly:true});
  const frames=[],reserved=[],matrix=new T.Matrix4();
  function projected(bounds,m){
    const center=bounds.getCenter(new T.Vector3()).applyMatrix4(m);
    const half=bounds.getSize(new T.Vector3()).multiplyScalar(.5);
    const box=new OBB(new T.Vector3(),half).applyMatrix4(m);
    box.center.set(center.x,0,center.z);
    return box;
  }
  const shop=city.getObjectByName('athens-urban-civic-props');
  shop.traverse(mesh=>{
    if(!mesh.name.startsWith('athens-streetfront-awning-frames'))return;
    mesh.geometry.computeBoundingBox();
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      const frame=projected(mesh.geometry.boundingBox,matrix);
      // Sweep the whole walk between vertices against the actual
      // transformed canopy and supports, including diagonal approaches.
      const centre=frame.center;
      const footprint={cx:centre.x,cz:centre.z,halfW:frame.halfSize.x,halfD:frame.halfSize.z,
        rotY:Math.atan2(-matrix.elements[2],matrix.elements[0])};
      for(const {pts} of frontagePaths)for(let n=1;n<pts.length;n++){
        const [a,b]=pts[n-1],[c,d]=pts[n];
        if(Math.min(a,c)>centre.x+4||Math.max(a,c)<centre.x-4||
           Math.min(b,d)>centre.z+4||Math.max(b,d)<centre.z-4)continue;
        assert.ok(!cutsAccess(a,b,c,d,footprint,.42),'blocked landing at '+[centre.x,centre.z]);
      }
      frame.halfSize.addScalar(.08);
      frames.push(frame);
      for(const u of [-1.65,1.65])for(const v of [-1.05,1.1]){
        const foot=new T.Vector3(u,-.75,v).applyMatrix4(matrix);
        assert.ok(foot.y<atticaGround(foot.x,foot.z)-.025,'unsupported canopy post at '+[foot.x,foot.y,foot.z,atticaGround(foot.x,foot.z)]);
      }
    }
  });
  assert.ok(frames.length>=60); // some stood where planned houses are now
  function reserve(box,list){
    for(const p of list){
      matrix.makeRotationY(p.rotY).scale(new T.Vector3(p.scaleX,1,p.scaleZ)).setPosition(p.x,0,p.z);
      reserved.push(projected(box,matrix));
    }
  }
  for(const [i,{wall,socle}] of archetypes.entries()){
    socle.computeBoundingBox();
    reserve(wall.boundingBox.clone().union(socle.boundingBox),placements[i]);
  }
  for(const tier of [terraces,...stairTiers]){
    const g=tier.geometry();
    g.computeBoundingBox();
    reserve(g.boundingBox,tier.placements);
  }
  for(const {x,z,yaw} of tripodSites()){
    matrix.makeRotationY(yaw).setPosition(x,0,z);
    reserved.push(new OBB(new T.Vector3(),new T.Vector3(1.4,1,1.4)).applyMatrix4(matrix));
  }
  // Fitted streets can end at an existing market pitch even when the
  // seeded roads clear it. Include the full strip up to each junction.
  const {districtStreets}=await import('../src/city/district-streets.js');
  for(const {pts,width} of [...ANCIENT_ROADS,...districtStreets])for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[u,v]=pts[i],length=Math.hypot(u-x,v-z);
    matrix.makeRotationY(-Math.atan2(v-z,u-x)).setPosition((x+u)/2,0,(z+v)/2);
    reserved.push(new OBB(new T.Vector3(),new T.Vector3(length/2,1,width/2)).applyMatrix4(matrix));
  }
  for(const frame of frames)for(const b of reserved){
    const reach=b.halfSize.x+b.halfSize.z+4;
    if(frame.center.distanceToSquared(b.center)>reach*reach)continue;
    assert.ok(!frame.intersectsOBB(b),'obstructed pitch '+[...frame.center.toArray(),...b.center.toArray(),b.halfSize.x,b.halfSize.z]);
  }
});

test('kerbside jars sit on solid ring feet clear of the other vessels and tripod plinths',async()=>{
  const {tripodSites}=await import('../src/city/athens_roads.js');
  const {terrainSurface}=await import('../src/world/ground-dressing.js');
  const {ANCIENT_ROADS,distToPolylineWithTangent,roadWidthAt}=await import('../src/city/athens_master_plan.js');
  const soil=terrainSurface(city.getObjectByName('terrain-core-2400m-0').geometry.attributes.position,heightAt);
  const road=agoraSurface(city,soil,[
    'road-panathenaic_way','road-street_of_tripods','road-peripatos',
    'athens-road-moss-verges','agora-perimeter-paving','athens-road-junction-aprons',
  ]);
  const ground=courtSurface(road,city.getObjectByName('v6-sanctuary-dionysus-beaten-earth-court'));
  const markers=tripodSites(),items=[],matrix=new T.Matrix4();
  const {buildAthensNeighborhoods}=await import('../src/city/athens_neighborhoods.js');
  const {stairBases}=buildAthensNeighborhoods({layoutOnly:true});
  const approaches=stairBases.map(({cx,cz,rotY,halfD})=>{
    const c=Math.cos(rotY),s=Math.sin(rotY);
    return {x:cx+s*halfD,z:cz+c*halfD,c,s};
  });
  city.getObjectByName('athens-urban-civic-props').traverse(mesh=>{
    if(!/^athens-(terracotta-pithoi|street-amphorae)/.test(mesh.name))return;
    const large=mesh.name.includes('pithoi');
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      const {x,y,z}=new T.Vector3().setFromMatrixPosition(matrix);
      const radius=(large ? .28 : .228)*matrix.getMaxScaleOnAxis();
      // Leave an open approach in front of the last riser, including
      // flights turned along the frontage on steep streets.
      for(const p of approaches){
        const dx=x-p.x,dz=z-p.z;
        if(Math.abs(dx)>3||Math.abs(dz)>3)continue;
        const u=dx*p.c-dz*p.s,v=dx*p.s+dz*p.c;
        assert.ok(Math.hypot(Math.max(0,Math.abs(u)-.625),Math.max(0,-v,v-1.56))>radius,
          'jar in stair approach at '+[x,z]);
      }
      // The summit and Agora use separate stores and paved supports.
      if(Math.hypot(x,z)<115||(x>-440&&x<-240&&z>-550&&z< -290))continue;
      const sc=matrix.getMaxScaleOnAxis(),foot=(large ? .11 : .159)*sc;
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        const level=ground(x+foot*Math.cos(a),z+foot*Math.sin(a));
        assert.ok(level>y-.064*sc&&level<y+.112,'unseated jar at '+[x,z]);
      }
      for(const m of markers)assert.ok(Math.hypot(x-m.x,z-m.z)>1.38+radius);
      for(const r of ANCIENT_ROADS)
        assert.ok(distToPolylineWithTangent(x,z,r.pts).dist>roadWidthAt(r,x,z)/2+radius);
      for(const other of items)
        assert.ok(Math.hypot(x-other.x,z-other.z)>other.radius+radius,'interlocking jars at '+[x,z]);
      items.push({x,z,radius});
    }
  });
  assert.ok(items.length>325);
});

test('both bend stalls carry stock and their local obstacles keep the survey route open',async()=>{
  const {buildAthensCrowds}=await import('../src/living/crowds.js');
  const {AthensCollisionWorld}=await import('../src/core/collision_world.js');
  const {SHOTS,cameras}=await import('../tools/city-views.mjs');
  const livingProps=city.getObjectByName('athens-406bce-living-props');
  const shop=city.getObjectByName('athens-urban-civic-props');
  const poses=[],stocks=new Set(),frameKeys=new Set();
  shop.traverse(mesh=>{
    if(!mesh.name.startsWith('athens-streetfront-awning-'))return;
    assert.ok(mesh.castShadow&&mesh.receiveShadow);
    for(let i=0;i<mesh.count;i++){
      const m=new T.Matrix4();
      mesh.getMatrixAt(i,m);
      const key=m.elements.join();
      if(mesh.name.includes('-frames')){
        frameKeys.add(key);
        poses.push(m);
      }else stocks.add(key);
    }
  });
  for(const key of stocks)assert.ok(frameKeys.has(key));
  const bend=poses.filter(m=>Math.hypot(m.elements[12]-242,m.elements[14]+95)<42);
  assert.ok(bend.length>=2);
  for(const m of bend)assert.ok(stocks.has(m.elements.join()));
  const {group}=buildAthensCrowds(null,{livingProps},{people:false});
  const {marketStalls}=group.userData.streetObstacleColliders;
  const registered=marketStalls.filter(o=>shop.userData.vendorObstacles.includes(o));
  assert.equal(registered.length,poses.length*5);
  const world=new AthensCollisionWorld();
  world.populateStreetObstacles({marketStalls:registered});
  for(const [x,z] of [...SHOTS.map(s=>s.posXZ),...Object.values(cameras)]){
    assert.equal(world.resolveCapsule(x,z,heightAt(x,z)).hitTag,null,'counter at '+[x,z]);
  }
});

import {agoraSurface} from '../src/city/procession-dressing.js';
import {publicWells} from '../src/city/civic-fixtures.js';

test('the Agora wells clear the decrees and all market transport jars rest in fitted stands',()=>{
  const soil=city.getObjectByName('athens-406bce-living-props').userData.tripodsGround;
  const ground=agoraSurface(city,soil);
  const decrees=[];
  city.traverse(o=>{if(o.name.startsWith('athens-decree-stelai:'))decrees.push(o)});
  assert.equal(decrees.reduce((n,o)=>n+o.count,0),26);
  const m=new T.Matrix4();
  const wells=city.getObjectsByProperty('name','civic:draw-well');
  assert.equal(wells.length,publicWells.length);
  for(const {position:{x,y,z}} of wells){
    assert.ok(Math.abs(y-ground(x,z))<.001);
    for(const stones of decrees){
      const base=new T.Box3().setFromBufferAttribute(stones.geometry.attributes.position);
      for(let i=0;i<stones.count;i++){
        stones.getMatrixAt(i,m);
        const b=base.clone().applyMatrix4(m.premultiply(stones.matrixWorld));
        assert.ok(b.distanceToPoint(new T.Vector3(x,y+.24,z))>1.26);
      }
    }
  }
  const pieces=['v4-agora:post-amphorae-terra','v4-agora:post-amphorae-pale',
    'r38:street-agora-amphorae','r38:street-agora-amphorae-pale'].flatMap(name=>{
      const {geometry,material}=city.getObjectByName(name);
      assert.equal(material.name,'pottery:fired-clay');
      assert.ok(material.vertexColors);
      const {color,uv}=geometry.attributes;
      assert.ok(color.array.every(x=>x>0&&x<1.2));
      let dark=0,light=0;
      for(let i=0;i<color.count;i++){
        // Compare the inner neck and the exposed wall of the same lathe.
        if(Math.abs(uv.getY(i)-19/22)<.0001){assert.ok(color.getX(i)<.1);dark++;}
        if(Math.abs(uv.getY(i)-5/22)<.0001){assert.ok(color.getX(i)>.7);light++;}
      }
      assert.ok(dark>0&&light>0);
      return components(name);
    }).filter(p=>p[0].x<0).map(part=>({part,box:new T.Box3().setFromPoints(part)}));
  const jars=pieces.filter(({box})=>box.max.y-box.min.y>.60);
  assert.equal(jars.length,19);
  for(const {box} of jars){
    const {x,z}=box.getCenter(new T.Vector3());
    const fitting=pieces.filter(({box:b})=>b!==box&&b.intersectsBox(box));
    assert.equal(fitting.length,3,'two handles and a stand at '+[x,z]);
    const foot=fitting.find(({box:b})=>b.min.y<box.min.y);
    assert.ok(foot);
    assert.ok(Math.abs(foot.box.min.y-ground(x,z))<.045,'stand at '+[x,z]);
    const gaps=foot.part.map(v=>v.y-ground(v.x,v.z));
    assert.ok(gaps.filter(d=>Math.abs(d)<.004).length>=12);
    assert.ok(Math.min(...gaps)>-.006);
    assert.ok(box.distanceToPoint(new T.Vector3(publicWells[0].x,box.min.y,publicWells[0].z))>1.26);
  }
});

for(const [name,count] of [['burlap-grain-sacks',39],['painted-attic-pithoi',24]])
test(name+' in each craft yard reach the visible ground and keep the wells clear',()=>{
  const soil=city.getObjectByName('athens-406bce-living-props').userData.tripodsGround;
  const ground=agoraSurface(city,soil),m=new T.Matrix4(),v=new T.Vector3();
  const stock=[];
  city.traverse(mesh=>{
    if(!mesh.isInstancedMesh||!mesh.name.startsWith('agora:'+name))return;
    assert.ok(mesh.castShadow);
    const pos=mesh.geometry.attributes.position;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      m.premultiply(mesh.matrixWorld);
      const origin=new T.Vector3().setFromMatrixPosition(m);
      const gaps=[];
      let radius=0;
      for(let j=0;j<pos.count;j++){
        v.fromBufferAttribute(pos,j).applyMatrix4(m);
        radius=Math.max(radius,Math.hypot(v.x-origin.x,v.z-origin.z));
        for(const {x,z} of publicWells)assert.ok(Math.hypot(v.x-x,v.z-z)>1.26);
        if(pos.getY(j)<.001)gaps.push(v.y-ground(v.x,v.z));
      }
      assert.ok(gaps.length>=20);
      assert.ok(Math.max(...gaps)<.005,'hanging foot at '+origin.toArray());
      assert.ok(Math.max(...gaps)>-.026,'buried at '+origin.toArray());
      for(const b of stock){
        const spacing=name==='painted-attic-pithoi'?radius+b.radius:.55;
        assert.ok(Math.hypot(origin.x-b.x,origin.z-b.z)>spacing);
      }
      stock.push({x:origin.x,z:origin.z,radius});
    }
  });
  assert.equal(stock.length,count);
});

test('every shop table bears on its four feet, with pottery seated on the sloping boards',
  {skip:!(hasStock&&hasTables)&&'Local table and pottery scans unavailable'},()=>{
  const props=city.getObjectByName('athens-406bce-living-props');
  const ground=courtSurface(agoraSurface(city,props.userData.tripodsGround),
    city.getObjectByName('v6-sanctuary-dionysus-beaten-earth-court'));
  const tables=[],pots=[],p=new T.Vector3(),up=new T.Vector3(0,1,0);
  props.traverse(mesh=>{
    if(!mesh.isInstancedMesh||!/^polyhaven-(wooden-tables|attic-clay-pots)/.test(mesh.name))return;
    for(let i=0;i<mesh.count;i++){
      const pose=new T.Matrix4();
      mesh.getMatrixAt(i,pose);
      pose.premultiply(mesh.matrixWorld);
      const item={pose,points:mesh.geometry.attributes.position};
      (mesh.name.includes('tables')?tables:pots).push(item);
    }
  });
  const additional=sideTables(marketPitches().stalls);
  assert.equal(tables.length,potteryTables.length+additional.length+1); // Includes Simon's workbench.
  let stocked=0;
  for(const {pose,points} of tables){
    const origin=new T.Vector3().setFromMatrixPosition(pose);
    const feet=[Infinity,Infinity,Infinity,Infinity];
    let board=0;
    for(let j=0;j<points.count;j++){
      p.fromBufferAttribute(points,j);
      board=Math.max(board,p.y);
      if(p.y>.002)continue;
      const k=(p.x<0?1:0)+(p.z<0?2:0);
      p.applyMatrix4(pose);
      feet[k]=Math.min(feet[k],p.y-ground(p.x,p.z));
    }
    assert.ok(feet.every(d=>d>-.024&&d<.001),'feet '+feet+' at '+origin.toArray());
    if(!potteryTables.some(({x,z})=>Math.hypot(x-origin.x,z-origin.z)<.001))continue;
    const inverse=pose.clone().invert();
    const stock=pots.filter(({pose})=>{
      p.setFromMatrixPosition(pose).applyMatrix4(inverse);
      return Math.abs(p.x)<1&&Math.abs(p.z)<.4&&Math.abs(p.y-board)<.001;
    });
    assert.equal(stock.length,1);
    const local=inverse.multiply(stock[0].pose);
    assert.ok(up.clone().transformDirection(local).dot(up)>.99999);
    const foot=new T.Box3().setFromBufferAttribute(stock[0].points);
    assert.ok(Math.abs(foot.applyMatrix4(local).min.y-board)<.001);
    stocked++;
  }
  assert.equal(stocked,potteryTables.length);
});

test('roadside baskets, pitchers, hearths and water basins meet the paving after spatial batching',async()=>{
  const {roadsideSupplies}=await import('../src/city/street-supplies.js');
  const {terrainSurface}=await import('../src/world/ground-dressing.js');
  const soil=terrainSurface(city.getObjectByName('terrain-core-2400m-0').geometry.attributes.position,heightAt);
  const roads=city.getObjectByName('athens-roads-and-waterworks');
  const paving=agoraSurface(roads,soil,[
    'road-panathenaic_way','road-street_of_tripods','road-demosion_sema','road-west_melite_street',
    'athens-road-moss-verges','agora-perimeter-paving','athens-road-junction-aprons',
    'athens-stone-road-curbs',
  ]);
  const ground=courtSurface(paving,city.getObjectByName('v6-sanctuary-dionysus-beaten-earth-court'));
  const {pitchers}=roadsideSupplies(),props=city.getObjectByName('athens-406bce-living-props');
  const baskets=new Set(),filling=new Set(),solids=[],wares=[],tables=[],seen=new Set();
  const p=new T.Vector3(),pose=new T.Matrix4();
  let ovens=0,troughs=0;
  props.traverse(mesh=>{
    if(!mesh.isInstancedMesh)return;
    const name=mesh.name.split(':')[0];
    const isBasket=name==='athens-roadside-shop-baskets',isCrop=name.startsWith('street-basket-crop-');
    const isJug=name==='polyhaven-bronze-oinochoai',isTable=name.startsWith('polyhaven-wooden-tables');
    const oven=name==='street-oven-stone',trough=name==='street-trough-stone';
    if(!isJug&&!isTable&&!isBasket&&!isCrop&&!oven&&!trough)return;
    if(!isJug&&!isTable)assert.ok(mesh.castShadow&&mesh.receiveShadow);
    const pos=mesh.geometry.attributes.position;
    const box=new T.Box3().setFromBufferAttribute(pos);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,pose);
      pose.premultiply(mesh.matrixWorld);
      const key=pose.elements.join();
      if(isCrop){
        assert.ok(!filling.has(key)&&mesh.instanceColor);
        filling.add(key);
        continue;
      }
      const {x,z}=p.setFromMatrixPosition(pose);
      if(isJug){
        const site=pitchers.find(t=>Math.hypot(t.x-x,t.z-z)<.0001);
        if(!site)continue;
        seen.add(site);
      }
      const bounds=new OBB().fromBox3(box).applyMatrix4(pose);
      box.getCenter(bounds.center).applyMatrix4(pose);
      if(isTable){tables.push(bounds);continue}
      if(oven||trough){
        solids.push(bounds);
        if(oven)ovens++;else troughs++;
        for(const u of [box.min.x,box.max.x])for(const v of [box.min.z,box.max.z]){
          p.set(u,box.min.y,v).applyMatrix4(pose);
          const floor=ground(p.x,p.z);
          assert.ok(p.y<floor-.08&&floor<pose.elements[13]+.26,'plinth off ground at '+[x,z]);
        }
        continue;
      }
      if(isBasket)baskets.add(key);
      const feet=[];
      let radius=0;
      for(let j=0;j<pos.count;j++){
        p.fromBufferAttribute(pos,j).applyMatrix4(pose);
        radius=Math.max(radius,Math.hypot(p.x-x,p.z-z));
        if(pos.getY(j)>box.min.y+.003)continue;
        feet.push(p.y-ground(p.x,p.z));
      }
      const body={x,z,radius,bounds,pose:pose.clone(),pos};
      for(const other of wares){
        const distance=Math.hypot(other.x-x,other.z-z);
        if(distance>radius+other.radius)continue;
        // Sloped pitches shift both rims downhill. Compare actual support
        // points along the line between the feet to account for that tilt.
        const projection=({pose,pos},sign)=>{
          let furthest=-Infinity;
          for(let j=0;j<pos.count;j++){
            p.fromBufferAttribute(pos,j).applyMatrix4(pose);
            furthest=Math.max(furthest,sign*((p.x-x)*(other.x-x)+(p.z-z)*(other.z-z)));
          }
          return furthest;
        };
        assert.ok(projection(body,1)<-projection(other,-1),'crossing stock at '+[x,z]);
      }
      wares.push(body);
      assert.ok(feet.length>=3);
      assert.ok(Math.min(...feet)>-.008&&Math.min(...feet)<0&&Math.max(...feet)<.005,
        'uneven foot at '+[x,z]+' '+[Math.min(...feet),Math.max(...feet)]);
    }
  });
  for(const table of tables)for(const body of solids)assert.ok(!body.intersectsOBB(table),'table through stone');
  for(const {bounds} of wares)for(const body of [...solids,...tables])
    assert.ok(!bounds.intersectsOBB(body),'street goods through furniture');
  assert.equal(ovens,6);
  assert.equal(troughs,4);
  if(hasStock)assert.equal(seen.size,7);
  assert.equal(baskets.size,39);
  assert.equal(filling.size,26);
  for(const key of filling)assert.ok(baskets.has(key),'food outside its basket');
});

test('the Peripatos dedications and vine bays clear the wall, steps and pedestrian paths',async()=>{
  const {AthensCollisionWorld}=await import('../src/core/collision_world.js');
  const {terrainSurface}=await import('../src/world/ground-dressing.js');
  const {ANCIENT_ROADS,distToPolylineWithTangent,roadWidthAt}=await import('../src/city/athens_master_plan.js');
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  const {position}=city.getObjectByName('terrain-core-2400m-0').geometry.attributes;
  const ground=terrainSurface(position,heightAt);
  const group=city.getObjectByName('peripatos-south-slope-shrines-pergolas');
  const batch=id=>group.getObjectByName(id==='horoi'?'peripatos-marble-horoi':'peripatos:'+id);
  const m=new T.Matrix4(),point=new T.Vector3(),box=new T.Box3();
  const obstacles=[];
  for(const id of ['peripatos-analemmata-walls','peripatos-stone-stair-flights',
    'road-peripatos-sacred-walkway','road-peripatos-west-terrace','road-peripatos-saddle-promenade']){
    const {index,attributes:{position}}=city.getObjectByName(id).geometry;
    const at=i=>new T.Vector3().fromBufferAttribute(position,index?index.getX(i):i);
    for(let i=0;i<(index??position).count;i+=3)obstacles.push([at(i),at(i+1),at(i+2)]);
  }
  const tri=new T.Triangle();
  for(const [id,n,hw,back,front,kind,skirt,top] of [
    ['horoi',15,.34,.21,.21,'horos',-.41,.10],
    ['shrines',3,1.45,1.15,1.88,'altar',-1.12,.152],
    ['pedestals',7,.88,.88,.88,'prize',-.78,.146],
    ['timber',9,2.98,2.06,2.06,'bench',-.9,3.15],
  ]){
    const mesh=batch(id);
    assert.equal(mesh.count,n);
    assert.ok(mesh.castShadow&&mesh.receiveShadow&&mesh.userData.filteredTrees);
    for(let i=0;i<n;i++){
      mesh.getMatrixAt(i,m);
      const {x,y,z}=point.setFromMatrixPosition(m);
      assert.equal(world.resolveCapsule(x,z,y,.11).hitTag,'peripatos:'+kind);
      for(const a of [-hw,0,hw])for(const b of [-back,0,front]){
        point.set(a,0,b).applyMatrix4(m);
        const u=point.x,v=point.z;
        const g=ground(u,v);
        assert.ok(g>y+skirt+.10&&g<y+top-.04,'exposed footing or buried step at '+[id,u,v,g-y]);
        for(const road of ANCIENT_ROADS)
          assert.ok(distToPolylineWithTangent(u,v,road.pts).dist>roadWidthAt(road,u,v)/2+.34,road.id);
      }
      const local=m.clone().invert();
      box.min.set(-hw-.1,-1.21,-back-.1);
      box.max.set(hw+.1,4,front+.1);
      for(const [a,b,c] of obstacles){
        tri.set(a,b,c);
        tri.a.applyMatrix4(local);
        tri.b.applyMatrix4(local);
        tri.c.applyMatrix4(local);
        assert.ok(!box.intersectsTriangle(tri),'crossed retaining wall or paving at '+[x,z]);
      }
    }
  }
  const rim=batch('horoi').geometry.attributes;
  let grooves=0;
  for(let i=0;i<rim.color.count;i++)if(rim.color.getX(i)<.2){
    assert.ok(rim.position.getZ(i)<.118);
    grooves++;
  }
  assert.ok(grooves>70);
  const metal=batch('bronzes'),fire=batch('coals');
  assert.equal(metal.count,10);
  assert.equal(fire.count,3);
  assert.ok(fire.material.emissiveMap);
  for(let i=0;i<metal.count;i++){
    const shrine=i>=7,support=batch(shrine?'shrines':'pedestals');
    const body=new T.Mesh(support.geometry);
    support.getMatrixAt(i%7,m);
    const local=m.clone().invert();
    metal.getMatrixAt(i,m);
    const crown=local.clone().multiply(m);
    for(const a of [0,Math.PI*2/3,-Math.PI*2/3]){
      const foot=new T.Vector3(.471*Math.cos(a),0,.471*Math.sin(a)).applyMatrix4(crown);
      ray.ray.origin.copy(foot).y+=.054;
      const seat=ray.intersectObject(body,false)[0].point;
      assert.ok(Math.abs(foot.y-seat.y)<.00004);
    }
    if(shrine){
      fire.getMatrixAt(i-7,m);
      const ember=new T.Box3().setFromBufferAttribute(fire.geometry.attributes.position).applyMatrix4(local.clone().multiply(m));
      ray.ray.origin.set(0,2,1.421);
      const table=ray.intersectObject(body,false)[0].point.y;
      const hand=point.set(0,table,2.36).applyMatrix4(local.clone().invert());
      const reach=hand.y-ground(hand.x,hand.z);
      assert.ok(reach>.99&&reach<1.39,'altar out of reach '+reach);
      assert.ok(ember.min.y<table&&ember.min.y>table-.006&&ember.max.y>table+.06);
    }
  }
});

test('each shaded bench stands on two buried supports beside a seated water jar',async()=>{
  const {AthensCollisionWorld}=await import('../src/core/collision_world.js');
  const {terrainSurface}=await import('../src/world/ground-dressing.js');
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  const ground=terrainSurface(city.getObjectByName('terrain-core-2400m-0').geometry.attributes.position,heightAt);
  const batch=id=>city.getObjectByName('peripatos:'+id);
  const jars=batch('water-jars'),posts=batch('timber'),seats=batch('benches');
  const leaf=batch('leaves');
  assert.ok(leaf.material.map&&leaf.material.alphaTest>.3&&leaf.material.vertexColors);
  for(const mesh of [jars,posts,seats,leaf,batch('fruit')])assert.equal(mesh.count,9);
  const pose=new T.Matrix4(),point=new T.Vector3();
  const pos=jars.geometry.attributes.position;
  for(let i=0;i<9;i++){
    posts.getMatrixAt(i,pose);
    for(const u of [-2.852,2.852])for(const v of [-1.936,1.936]){
      const {x,y,z}=point.set(u,0,v).applyMatrix4(pose);
      assert.equal(world.resolveCapsule(x,z,y,.1).hitTag,'peripatos:post');
      assert.ok(y-ground(x,z)<.75);
    }
    for(const v of [-1.32,1.32]){
      const {x,z}=point.set(0,0,v).applyMatrix4(pose);
      assert.equal(world.resolveCapsule(x,z,ground(x,z),.29).hitTag,null);
    }
    seats.getMatrixAt(i,pose);
    for(const dx of [-1.065,1.065]){
      const {x,y,z}=point.set(dx,.52,0).applyMatrix4(pose);
      const seatHeight=y-ground(x,z);
      assert.ok(seatHeight>.34&&seatHeight<.70,'seat above grade at '+[x,z,seatHeight]);
    }
    jars.getMatrixAt(i,pose);
    const {x,y,z}=point.setFromMatrixPosition(pose);
    assert.equal(world.resolveCapsule(x,z,y,.1).hitTag,'peripatos:jar');
    let feet=0;
    for(let j=0;j<pos.count;j++){
      if(pos.getY(j)>.0001)continue;
      const p=point.fromBufferAttribute(pos,j).applyMatrix4(pose);
      const lift=p.y-ground(p.x,p.z);
      assert.ok(lift<.003&&lift>-.012,'ring foot at '+[p.x,p.z,lift]);
      feet++;
    }
    assert.ok(feet>=48);
  }
});

test('the stepped springhouses meet the actual terrain on all four faces and carry the walk to each basin',async()=>{
  const {buildAthensCrowds}=await import('../src/living/crowds.js');
  const livingProps=city.getObjectByName('athens-406bce-living-props');
  const {walkableHeightAt:walk}=buildAthensCrowds(null,{livingProps,roads:city.children[1]},{people:false});
  const houses=city.getObjectsByProperty('name','athens-classical-krene-fountain');
  assert.equal(houses.length,2);
  const down=new T.Vector3(0,-1,0),ray=new T.Raycaster();
  for(const group of houses){
    const steps=group.getObjectByName('civic:spring-steps');
    const y=group.position.y;
    steps.geometry.computeBoundingBox();
    const {min,max}=steps.geometry.boundingBox;
    const position=(x,z)=>new T.Vector3(x,1,z).applyMatrix4(group.matrixWorld);
    for(const side of [-1,1])for(const alongX of [true,false]){
      const edge=alongX?max.x:max.z;
      const p=(x,t)=>alongX?position(side*x,t*max.z):position(t*max.x,side*x);
      for(let i=-8;i<=8;i++){
        ray.set(p(edge-.015,i*.124),down);
        const ground=ray.intersectObjects(supports,false)[0].point.y;
        const toe=ray.intersectObject(steps,false)[0].point.y;
        assert.ok(min.y+y<ground-.12,'buried foot of the retaining course');
        assert.ok(toe-ground<.20,'reachable first tread');
      }
      for(const t of [-.52,0,.52]){
        let previous;
        for(let d=edge+.175;d>(alongX?1.90:1.30);d-=.065){
          const {x,z}=p(d,t);
          const h=walk(x,z);
          if(previous!==undefined)assert.ok(Math.abs(h-previous)<.20,'tread height '+(h-previous));
          previous=h;
        }
        assert.ok(Math.abs(previous-y-.42)<.006,'upper spring step '+[group.position.x,t,alongX,side,previous-y]);
      }
    }
  }
});

test('the three Agora suspension rings seat in timber and the links reach their lamp bowls',()=>{
  const frames=[city.getObjectByName('v4-agora-flower-stalls-and-planters'),
    city.getObjectByName('agora-plethousa-market'),city.getObjectByName('civic:draw-well')];
  const up=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0),0,.24);
  for(let i=0;i<5;i++){
    const bronze=city.getObjectByName('r33:lamp-bronze-'+i);
    const parts=components(bronze.name).map(points=>new T.Box3().setFromPoints(points));
    const ring=parts.reduce((a,b)=>a.max.y>b.max.y?a:b);
    if(i>=2){
      bronze.getWorldPosition(up.ray.origin);
      const hit=up.intersectObject(frames[i-2],true)[0];
      assert.ok(hit,'missing timber over lamp '+i);
      assert.ok(Math.abs(ring.max.y-hit.distance-.01)<.0001);
    }
    // Retain a separate eye on each shoulder. Every interlocking link
    // must overlap the bounds of the next piece of bronze.
    assert.ok(parts.length>30);
    const connected=new Set([ring]);
    for(const b of connected)for(const c of parts)if(b.intersectsBox(c))connected.add(c);
    assert.equal(connected.size,parts.length,'open suspension at lamp '+i);
  }
});

test('the market keeps off-camera shadow casters and restores full cups for the near eye',async()=>{
  const {prepareGLBatch,createBatchPass}=await import('../src/core/gl-batches.js');
  const market=city.getObjectByName('agora-plethousa-market');
  const groups=[];
  market.traverse(m=>{
    if(!m.isInstancedMesh)return;
    assert.equal(m.userData.staticPlacements,true,m.name);
    groups.push(m);
  });
  const largest=name=>groups.filter(m=>m.name.startsWith(name)).sort((a,b)=>b.count-a.count)[0];
  const sun=new T.DirectionalLight(),eye=new T.PerspectiveCamera(50,16/9,.12,2400);
  const pass=createBatchPass(sun,eye);
  pass.steady=false; // the choice made anew for each picture; what is held longer has its own tests
  const renderer={shadowMap:{enabled:true,needsUpdate:true},domElement:{height:810}};
  const frames=largest('shops-pottery-frames').clone();
  assert.ok(frames.castShadow);
  prepareGLBatch(frames);
  assert.ok(frames.userData.filteredTrees);
  pass.batches.push(frames);
  // A shop directly behind the eye can still cast onto the walkway.
  const pose=new T.Matrix4();
  frames.getMatrixAt(0,pose);
  const target=new T.Vector3().setFromMatrixPosition(pose);
  eye.position.copy(target).add(new T.Vector3(0,1,-12));
  eye.updateMatrixWorld();
  sun.castShadow=true;
  sun.target.position.copy(target);
  sun.position.copy(target).add(new T.Vector3(12,30,25));
  sun.updateMatrixWorld();
  sun.target.updateMatrixWorld();
  const selected=()=>{
    const value=new T.Matrix4();
    for(let i=0;i<frames.count;i++){
      frames.getMatrixAt(i,value);
      if(value.equals(pose))return true;
    }
    return false;
  };
  pass.beforeRender(renderer,city,eye);
  assert.ok(selected());
  pass.restore();
  renderer.shadowMap.needsUpdate=false;
  pass.beforeRender(renderer,city,eye);
  assert.ok(!selected());
  pass.restore();

  const cups=largest('agora-black-glazed-skyphoi'),original=cups.geometry;
  prepareGLBatch(cups);
  assert.ok(cups.userData.filteredTrees);
  pass.batches[0]=cups;
  const {center,radius}=cups.boundingSphere;
  const draw=(distance,height)=>{
    renderer.domElement.height=height;
    eye.position.copy(center).add(new T.Vector3(0,0,radius+distance));
    eye.updateMatrixWorld();
    pass.beforeRender(renderer,city,eye);
    const geometry=cups.geometry;
    pass.restore();
    assert.equal(cups.geometry,original);
    return geometry;
  };
  const far=draw(85,810);
  assert.ok(far.index.count<original.index.count/4);
  far.computeBoundingBox();
  original.computeBoundingBox();
  for(const key of ['min','max'])assert.ok(far.boundingBox[key].distanceTo(original.boundingBox[key])<.001);
  assert.equal(draw(85,2160),original);
  assert.equal(draw(8,810),original);
});

test('all Agora storage and transport lots clear the limestone walk and its raised kerb',async()=>{
  const {marketPaths}=await import('../src/city/road-sections.js');
  const {distToPolylineWithTangent}=await import('../src/city/athens_master_plan.js');
  const m=new T.Matrix4(),p=new T.Vector3();
  let closed=0,open=0,handled=0;
  city.traverse(mesh=>{
    if(!mesh.isInstancedMesh||!/^agora:(?:transport-amphorae|storage-pithoi-)/.test(mesh.name))return;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      const {x,z}=p.setFromMatrixPosition(m.premultiply(mesh.matrixWorld));
      for(const path of marketPaths){
        const {dist}=distToPolylineWithTangent(x,z,path.pts);
        assert.ok(dist>path.width*.5+.64,'jar intersects walk at '+[x,z]);
      }
      if(mesh.name.includes('transport'))handled++;
      else if(mesh.name.includes('open'))open++;
      else closed++;
    }
  });
  assert.ok(handled>10&&open>5&&closed>5,[handled,open,closed].join('/'));
});

test('open racks hold all 21 transport jars by their taper and clear neighbouring stalls and baskets',()=>{
  const rack=city.getObjectByName('r46:district-amphora-racks');
  const stand=city.getObjectByName('r46:district-stall-frames');
  assert.ok(stand.userData.cutBoards&&stand.material.aoMap.channel===1);
  assert.equal(stand.material.name,'stone:timber');
  assert.ok(rack.userData.cutBoards);
  const poses=[],jars=new Set(),others=[stand],m=new T.Matrix4();
  for(let i=0;i<rack.count;i++){
    rack.getMatrixAt(i,m);
    poses.push(m.clone().premultiply(rack.matrixWorld));
  }
  assert.equal(poses.length,7);
  let clay;
  city.traverse(mesh=>{
    if(!mesh.isInstancedMesh)return;
    if(mesh.name.startsWith('athens-wicker-baskets-tall'))others.push(mesh);
    if(!mesh.name.startsWith('r46:district-racked-amphorae'))return;
    clay=mesh.geometry;
    assert.ok(mesh.material.vertexColors&&clay.hasAttribute('color'));
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      jars.add(m.premultiply(mesh.matrixWorld).elements.join());
    }
  });
  assert.ok(others.length>1);
  assert.equal(jars.size,7);
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
  const timber=new T.Mesh(rack.geometry,mat),pots=new T.Mesh(clay,mat);
  // The jars and rails share these local coordinates across all seven
  // stands. Probe both sides of the widening body at the milled lip.
  const ray=new T.Raycaster();
  for(const x of [-.42,0,.42])for(const side of [-1,1]){
    ray.ray.direction.set(0,0,side);
    let min=Infinity;
    for(const height of [.18,.4251,.46,.48,.49,.492,.493,.494,.4949]){
      ray.ray.origin.set(x,height,0);
      const jar=ray.intersectObject(pots)[0],rail=ray.intersectObject(timber)[0];
      assert.ok(jar&&rail);
      min=Math.min(min,rail.distance-jar.distance);
    }
    assert.ok(Math.abs(min)<.001,'clearance '+[x,side,min]);
  }
  const tri=new T.Triangle(),toRack=new T.Matrix4(),point=new T.Vector3();
  // Above the end boards only the shoulders and handles rise beside
  // the counter overhang. Leave that empty air outside the tested solid.
  const base=new T.Box3(new T.Vector3(-.69,.03,-.21),new T.Vector3(.69,.56,.21));
  const shoulders=new T.Box3(new T.Vector3(-.596,.56,-.175),new T.Vector3(.596,.99,.175));
  for(const pose of poses){
    assert.ok(jars.has(pose.elements.join()));
    for(const mesh of others)for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      toRack.copy(pose).invert().multiply(mesh.matrixWorld).multiply(m);
      if(point.setFromMatrixPosition(toRack).length()>4)continue;
      const {attributes:{position},index}=mesh.geometry;
      const vertex=(v,j)=>v.fromBufferAttribute(position,index?index.getX(j):j).applyMatrix4(toRack);
      for(let j=0;j<(index?.count??position.count);j+=3){
        vertex(tri.a,j);vertex(tri.b,j+1);vertex(tri.c,j+2);
        assert.ok(!tri.intersectsBox(base)&&!tri.intersectsBox(shoulders),mesh.name+' crosses a rack');
      }
    }
  }
});

test('the market altars bear on the ground and leave a passage beside Thaleia',async()=>{
  const {forecourtAltars}=await import('../src/city/forecourt-altars.js');
  const {buildAthensCrowds}=await import('../src/living/crowds.js');
  const {garlandStall}=await import('../src/living/garland-stall.js');
  const {AthensCollisionWorld}=await import('../src/core/collision_world.js');
  const livingProps=city.getObjectByName('athens-406bce-living-props');
  const roads=city.getObjectByName('athens-roads-and-waterworks');
  const floor=agoraSurface(roads,livingProps.userData.tripodsGround);
  const world=new AthensCollisionWorld();
  const {group}=buildAthensCrowds(null,{livingProps,roads},{people:false});
  world.populateMonumentsAndProps();
  world.populateStreetObstacles(group.userData.streetObstacleColliders);
  garlandStall(floor,world);
  const base=livingProps.getObjectByName('agora:forecourt-altar-plinth');
  const relief=livingProps.getObjectByName('agora:forecourt-altar-bronze');
  const a=new T.Matrix4(),b=new T.Matrix4(),v=new T.Vector3();
  assert.equal(base.count,2);
  assert.equal(relief.count,2);
  for(const [i,{x,z,incense:[cx,cz]}] of forecourtAltars.entries()){
    base.getMatrixAt(i,a);
    relief.getMatrixAt(i,b);
    assert.ok(a.equals(b));
    assert.ok(Math.abs(a.elements[13]-floor(x,z))<.001);
    assert.equal(world.resolveCapsule(x,z,floor(x,z)).hitTag,'prop:market-altar');
    assert.equal(world.resolveCapsule(cx,cz,floor(cx,cz)).hitTag,'prop:market-incense');
    let feet=0;
    const group=livingProps.getObjectByName('athens-iconic-civic-sacred-landmarks');
    for(const o of group.children){
      if(!o.isInstancedMesh||!o.material.name.startsWith('metal:bronze'))continue;
      for(let j=0;j<o.count;j++){
        o.getMatrixAt(j,a);
        if(Math.hypot(a.elements[12]-cx,a.elements[14]-cz)>.001)continue;
        const p=o.geometry.attributes.position;
        for(let k=0;k<p.count;k++){
          if(p.getY(k)>.021)continue;
          v.fromBufferAttribute(p,k).applyMatrix4(a);
          const recess=floor(v.x,v.z)-v.y;
          assert.ok(recess>=0&&recess<.013,'incense stand recess '+recess);
          feet++;
        }
      }
    }
    assert.ok(feet>=12);
  }
  // Walk from the meeting point past the end of the counter, allowing
  // six extra centimetres beyond the usual player radius on either side.
  const path=[[-357.45,-470.2],[-357.30,-471.52],[-356.99,-472.29],[-356.72,-472.58],
    [-356.38,-472.94],[-356.11,-473.6],[-356,-474.6]];
  for(let i=1;i<path.length;i++)for(let j=0;j<40;j++){
    const [x0,z0]=path[i-1],[x1,z1]=path[i];
    const x=x0+(x1-x0)*j/40,z=z0+(z1-z0)*j/40;
    assert.equal(world.resolveCapsule(x,z,floor(x,z),.44).hitTag,null,'blocked at '+[x,z]);
  }
});

test('theatre workpieces bear on level timbers clear of the west stair and the carts',async()=>{
  const {buildAthensCrowds}=await import('../src/living/crowds.js');
  const {AthensCollisionWorld}=await import('../src/core/collision_world.js');
  const {theatreMasons,workpieces}=await import('../src/world/summit-masons.js');
  const livingProps=city.getObjectByName('athens-406bce-living-props');
  const roads=city.getObjectByName('athens-roads-and-waterworks');
  const floor=courtSurface(agoraSurface(roads,livingProps.userData.tripodsGround),
    city.getObjectByName('v6-sanctuary-dionysus-beaten-earth-court'));
  const {group}=buildAthensCrowds(null,{livingProps,roads},{people:false});
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  const ob=group.userData.streetObstacleColliders;
  const pieces=ob.stoneObstacles.filter(o=>o.tag==='prop:theatre-stonework');
  assert.equal(pieces.length,6);
  world.populateStreetObstacles(ob);
  const [stone,wood]=['drums','supports'].map(id=>{
    const mesh=livingProps.getObjectByName('theatre:masons-'+id);
    return new T.Mesh(mesh.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
  });
  // The Odeion west stair is solid beneath the treads. A walker test
  // alone cannot detect stones hidden inside its foundations.
  const {MONUMENTS_406BCE}=await import('../src/data/monuments_406bce.js');
  const {bearingToRotY}=await import('../src/geo/enu.js');
  const {odeionFlights}=await import('../src/arch/odeion.js');
  const spec=MONUMENTS_406BCE.odeion_pericles;
  const west=odeionFlights(spec).find(f=>f.dirX===-1);
  const toHall=new T.Matrix4().makeRotationY(bearingToRotY(spec.bearingDeg))
    .setPosition(spec.enu[0],0,spec.enu[1]).invert();
  const q=new T.Vector3();
  for(const m of [stone,wood]){
    const p=m.geometry.attributes.position;
    for(let j=0;j<p.count;j++){
      q.fromBufferAttribute(p,j).applyMatrix4(toHall);
      assert.ok(q.x<west.lx-1 && Math.abs(q.z-west.lz)>west.width/2+west.cheekWidth+1);
    }
  }
  const up=new T.Vector3(0,1,0);
  const cast=(m,p)=>new T.Raycaster(p,up,0,1).intersectObject(m,false)[0].point.y;
  const near=(a,b)=>assert.ok(Math.abs(a-b)<.0002,a+' differs from '+b);
  let k=0;
  for(const site of theatreMasons){
    const c=Math.cos(site.rotY),s=Math.sin(site.rotY);
    const pos=(x,y,z)=>new T.Vector3(site.x+x*c+z*s,y,site.z-x*s+z*c);
    for(const {x,z,w,d,kind} of workpieces(site)){
      const ob=pieces[k++];
      const centre=pos(x,0,z);
      near(centre.x,ob.cx);
      near(centre.z,ob.cz);
      assert.equal(world.resolveCapsule(ob.cx,ob.cz,floor(ob.cx,ob.cz)).hitTag,ob.tag);
      let level;
      for(const side of [-1,1]){
        const u=x+side*.61*w;
        // On the upright drum the outer annulus carries the load.
        const v=kind==='upright'?Math.sqrt((w-.05)**2-(.61*w)**2):0;
        const p=pos(u,0,z+v);
        p.y=floor(p.x,p.z);
        const base=cast(stone,p);
        near(cast(wood,p),base);
        if(level!==undefined)near(level,base);
        level=base;
        for(const a of [-1,1])for(const b of [-1,1]){
          const foot=pos(u+a*.055,ob.minY-.02,z+b*(d+.02));
          const bearing=cast(wood,foot),ground=floor(foot.x,foot.z);
          near(bearing,ob.minY);
          assert.ok(ground-bearing>.004&&base-ground>.056,
            'support at '+foot.toArray()+' vs '+[ground,bearing,base]);
        }
      }
    }
  }
  // Cross between the western drum and the supply cart, then between
  // the eastern drum and the kerb of the east-west procession path.
  for(const [x,z,dx,dz] of [[60.55,144.42,3,0],[142.7,144.97,3.3,-.49]]){
    for(let i=0;i<=40;i++){
      const a=x+dx*i/40,b=z+dz*i/40;
      assert.equal(world.resolveCapsule(a,b,floor(a,b),.44).hitTag,null,'blocked at '+[a,b]);
    }
    // A continuous 88 cm sweep catches the wheel rims, drawbar ends and
    // sloping kerb triangles between the samples, even without a collider.
    const intoLane=new T.Matrix4().makeRotationY(-Math.atan2(dz,dx))
      .setPosition(x,floor(x,z),z).invert();
    const lane=new T.Box3(new T.Vector3(0,-.25,-.44),new T.Vector3(Math.hypot(dx,dz),2.3,.44));
    const tri=new T.Triangle(),pose=new T.Matrix4();
    const nearby=lane.clone().expandByScalar(1.5),inspected=new Set();
    livingProps.traverse(mesh=>{
      if(!mesh.isMesh||!/^(theatre:masons-|athens-supply-cart-|agora-cart-timber-rests|dionysos:court-kerbs)/.test(mesh.name))return;
      const p=mesh.geometry.attributes.position,index=mesh.geometry.index;
      const bounds=new T.Box3().setFromBufferAttribute(p);
      const vertex=(v,k)=>v.fromBufferAttribute(p,index?index.getX(k):k).applyMatrix4(pose);
      for(let j=0;j<(mesh.isInstancedMesh?mesh.count:1);j++){
        if(mesh.isInstancedMesh)mesh.getMatrixAt(j,pose);
        else pose.identity();
        pose.premultiply(mesh.matrixWorld).premultiply(intoLane);
        if(!bounds.clone().applyMatrix4(pose).intersectsBox(nearby))continue;
        inspected.add(mesh.name);
        for(let k=0;k<(index?.count??p.count);k+=3){
          vertex(tri.a,k);vertex(tri.b,k+1);vertex(tri.c,k+2);
          assert.ok(!lane.intersectsTriangle(tri),mesh.name+' across lane at '+[x,z]+' '+tri.a.toArray());
        }
      }
    });
    assert.ok(inspected.has('theatre:masons-drums')&&inspected.has('theatre:masons-supports'));
    assert.ok(x<100?[...inspected].some(name=>name.startsWith('athens-supply-cart-timber')):
      inspected.has('dionysos:court-kerbs'));
  }
});

test('the festival’s fourteen pairs of jars clear each other and sit on the graded paths',()=>{
  const poses=[];
  const assembled=city.getObjectByName('athens-406bce-living-props');
  const court=city.getObjectByName('v6-sanctuary-dionysus-beaten-earth-court');
  const stand=courtSurface(agoraSurface(city,assembled.userData.tripodsGround),court);
  const frame=new T.Matrix4(),q=new T.Vector3(),found=new Set();
  for(const [x,z] of festivalJars){
    poses.push([x,z],[x+.85,z+.45]);
  }
  const shapes=[];
  city.traverse(mesh=>{
    if(!mesh.isInstancedMesh||!/^agora:storage-pithoi-|^polyhaven-attic-(?:red|black)-figure-vases/.test(mesh.name))return;
    for(let j=0;j<mesh.count;j++){
      mesh.getMatrixAt(j,frame);
      q.setFromMatrixPosition(frame.premultiply(mesh.matrixWorld));
      const k=poses.findIndex(([u,v])=>Math.hypot(u-q.x,v-q.z)<.001);
      if(k<0)continue;
      assert.ok(!found.has(k));
      found.add(k);
      const {x,z}=q;
      const p=mesh.geometry.attributes.position;
      const shape={x,z,r:0};
      let nearest=Infinity,deepest=0,count=0;
      for(let i=0;i<p.count;i++){
        q.fromBufferAttribute(p,i).applyMatrix4(frame);
        shape.r=Math.max(shape.r,Math.hypot(q.x-x,q.z-z));
        if(p.getY(i)>.0001)continue;
        const contact=stand(q.x,q.z)-q.y;
        nearest=Math.min(nearest,contact);
        deepest=Math.max(deepest,contact);
        count++;
      }
      assert.ok(count>35&&deepest<.11);
      assert.ok(nearest>=.001&&nearest<.018,'jar '+k+' minimum contact '+nearest);
      for(const other of shapes){
        assert.ok(Math.hypot(other.x-x,other.z-z)>shape.r+other.r+.01);
      }
      shapes.push(shape);
    }
  });
  assert.equal(found.size,28);
});

test('the pottery obscures indirect light at the foot and leaves the open court clear',()=>{
  const court=city.getObjectByName('v6-sanctuary-dionysus-beaten-earth-court');
  const map=court.material.aoMap;
  assert.equal(map.channel,2);
  const {width,height,data}=map.image;
  assert.ok(data.length<512*1024);
  const uv=court.geometry.attributes.uv2;
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  function visibility(x,z){
    ray.ray.origin.set(x,160,z);
    const hit=ray.intersectObject(court,false)[0];
    if(!hit)return;
    const {a,b,c}=hit.face,f=hit.barycoord;
    const u=uv.getX(a)*f.x+uv.getX(b)*f.y+uv.getX(c)*f.z;
    const v=uv.getY(a)*f.x+uv.getY(b)*f.y+uv.getY(c)*f.z;
    return data[Math.floor(u*width)+Math.floor(v*height)*width];
  }
  assert.equal(visibility(99,136),255);
  let seated=0;
  for(const [x,z] of festivalJars){
    for(const [u,v] of [[x,z],[x+.85,z+.45]]){
      const foot=visibility(u,v);
      if(foot===undefined)continue;
      assert.ok(foot<94);
      assert.ok(visibility(u-.3,v)>foot);
      assert.ok(visibility(u,v+.7)>224);
      seated++;
    }
  }
  assert.equal(seated,8);
});

test('the timber posts bearing the garlands seat on the ground and leave the processions clear',async()=>{
  const {buildAthensCrowds}=await import('../src/living/crowds.js');
  const {AthensCollisionWorld}=await import('../src/core/collision_world.js');
  const livingProps=city.getObjectByName('athens-406bce-living-props');
  const roads=city.getObjectByName('athens-roads-and-waterworks');
  const soil=agoraSurface(roads,livingProps.userData.tripodsGround);
  const grade=courtSurface(soil,city.getObjectByName('v6-sanctuary-dionysus-beaten-earth-court'));
  const {group}=buildAthensCrowds(null,{livingProps,roads},{people:false});
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  world.populateStreetObstacles(group.userData.streetObstacleColliders);
  const poles=livingProps.getObjectByName('procession:garland-posts');
  const caps=livingProps.getObjectByName('procession:garland-finials');
  const banners=livingProps.getObjectByName('procession:garland-banners');
  for(const mesh of [poles,caps,banners]){
    assert.ok(mesh.castShadow&&mesh.receiveShadow);
    assert.equal(mesh.count,20);
  }
  assert.ok(banners.material.userData.festivalWind);
  assert.ok(banners.material.vertexColors&&banners.instanceColor);
  const a=new T.Matrix4(),b=new T.Matrix4(),q=new T.Vector3();
  const pair=[];
  for(let i=0;i<poles.count;i++){
    poles.getMatrixAt(i,a);
    caps.getMatrixAt(i,b);
    assert.ok(a.equals(b));
    banners.getMatrixAt(i,b);
    assert.ok(a.equals(b));
    const {x,y,z}=q.set(0,4.2,0).applyMatrix4(a);
    const knot=x< -600?4.4:4.2;
    assert.ok(Math.abs(y-heightAt(x,z)-knot)<.0001);
    let shallow=Infinity,deep=0;
    for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){
      q.set(.095*u,0,.095*v).applyMatrix4(a);
      const depth=grade(q.x,q.z)-q.y;
      shallow=Math.min(shallow,depth);
      deep=Math.max(deep,depth);
    }
    assert.ok(shallow>.002&&shallow<.012&&deep<.16,'socket '+i+' depth '+[shallow,deep]);
    assert.equal(world.resolveCapsule(x,z,grade(x,z)).hitTag,'prop:garland-post');
    pair.push([x,z]);
    if(pair.length===2){
      const [u,v]=pair[0],cx=(x+u)/2,cz=(z+v)/2;
      assert.notEqual(world.resolveCapsule(cx,cz,grade(cx,cz)).hitTag,'prop:garland-post');
      pair.length=0;
    }
  }
});

test('Agora trellises, seating and fruit shade the same ground under the masked leaves',()=>{
  // A batch may be split across several streamer cells, each with its
  // own shadow range. Compare the complete sets of world placements.
  function collect(part){
    const poses=[];
    city.traverse(mesh=>{
      if(!mesh.name.startsWith('agora:arbor-'+part))return;
      assert.ok(mesh.isInstancedMesh&&mesh.receiveShadow&&mesh.castShadow);
      assert.equal(mesh.userData.staticPlacements,true);
      assert.notEqual(mesh.userData.castShadow,false);
      if(part==='leaves')assert.ok(mesh.material.map&&mesh.material.alphaTest>0&&!mesh.material.transparent);
      if(part==='fruit')assert.ok(mesh.material.vertexColors&&mesh.geometry.attributes.color);
      for(let i=0;i<mesh.count;i++){
        const m=new T.Matrix4();
        mesh.getMatrixAt(i,m);
        poses.push(m.premultiply(mesh.matrixWorld).elements.join(','));
      }
    });
    return poses.sort();
  }
  const frames=collect('frame'),tables=collect('table');
  assert.equal(new Set(frames).size,9);
  assert.equal(new Set(tables).size,5);
  assert.deepEqual(collect('leaves'),frames);
  assert.deepEqual(collect('fruit'),tables);
  for(const pose of tables)assert.ok(frames.includes(pose));
});

test('Melite contact detail tracks all four vessel feet, awning supports and the three-riser entry',async()=>{
  const {buildAthensNeighborhoods}=await import('../src/city/athens_neighborhoods.js');
  const root=city.getObjectByName('athens-406bce-living-props');
  const ground=root.userData.tripodsGround;
  const shade=root.getObjectByName('Melite:workshop-contact').geometry;
  const sweep=root.getObjectByName('Melite:workshop-sweepings').geometry;
  const {position:p,color}=shade.attributes;
  assert.equal(color.itemSize,4);
  assert.ok(shade.index.count/3<8500&&sweep.index.count/3<7000);
  for(let i=0;i<p.count;i++){
    assert.ok(Math.abs(p.getY(i)-ground(p.getX(i),p.getZ(i))-.003)<.001);
    assert.ok(color.getW(i)>=0&&color.getW(i)<.81);
  }
  const covered=(x,z)=>{
    for(let i=0;i<p.count;i++)if(color.getW(i)>.62&&Math.hypot(p.getX(i)-x,p.getZ(i)-z)<.001)return true;
    return false;
  };
  let jars=0,posts=0;
  const pose=new T.Matrix4(),v=new T.Vector3();
  root.traverse(m=>{
    if(!m.isInstancedMesh)return;
    const vessel=/^athens-(terracotta-pithoi|street-amphorae)/.test(m.name);
    if(!vessel&&!m.name.startsWith('athens-streetfront-awning-frames'))return;
    for(let k=0;k<m.count;k++){
      m.getMatrixAt(k,pose);
      v.setFromMatrixPosition(pose);
      if(vessel&&Math.hypot(v.x+460.15,v.z+306.13)<1.6){
        assert.ok(covered(v.x,v.z));
        jars++;
      }else if(!vessel&&Math.hypot(v.x-meliteCounter[0],v.z-meliteCounter[1])<.30){
        for(const x of [-1.65,1.65])for(const z of [1.10,-1.05]){
          v.set(x,0,z).applyMatrix4(pose);
          assert.ok(covered(v.x,v.z));
          posts++;
        }
      }
    }
  });
  assert.equal(jars,4);
  assert.equal(posts,4);
  const {stairBases}=buildAthensNeighborhoods({layoutOnly:true});
  const stair=stairBases.find(({cx,cz})=>Math.hypot(cx+462.96,cz+301.50)<.15);
  // The house behind this stair gave way to a planned plot (D19).
  if(!stair)return;
  assert.equal(stair.halfD,.49);
  const c=Math.cos(stair.rotY),s=Math.sin(stair.rotY);
  assert.ok(covered(stair.cx+s*.5,stair.cz+c*.5));
  const debris=sweep.attributes.position;
  let embedded=0;
  for(let i=0;i<debris.count;i++){
    const x=debris.getX(i),z=debris.getZ(i);
    assert.ok(Math.abs((x-stair.cx)*c-(z-stair.cz)*s)>stair.halfW+.08||
      Math.abs((x-stair.cx)*s+(z-stair.cz)*c)>stair.halfD+2.8);
    const h=debris.getY(i)-ground(x,z);
    assert.ok(h>-.018&&h<.065);
    if(h<.0001)embedded++;
  }
  assert.ok(embedded>200);
});
