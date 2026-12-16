import {before, test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadAthensTerrain, heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry, buildAtticaTerrainGroup} from '../src/world/athens_terrain_mesh.js';
import {buildAthensRoadsAndWaterworks, tripodsGround} from '../src/city/athens_roads.js';
import {buildAthensLivingProps} from '../src/city/athens_living_props.js';
import {buildFestival} from '../src/living/festival.js';
import {oliveGravel} from '../src/living/olive-gravel.js';
import {kidPlacements} from '../src/living/market.js';
import {offerings} from '../src/living/offerings.js';

const city = new T.Group();
const supports = [];
before(async () => {
  const {document, Image, fetch} = globalThis;
  const {load} = GLTFLoader.prototype;
  try {
    globalThis.fetch = async url => new Response(readFileSync(new URL('..'+url, import.meta.url)));
    await loadAthensTerrain();
    // The geometry here is procedural. Skip texture drawing and unrelated GLBs.
    const ctx = new Proxy({}, {get: () => () => ctx});
    globalThis.document = {createElement: () => ({getContext: () => ctx})};
    globalThis.Image = class {};
    GLTFLoader.prototype.load = (url, ready) => ready({scene: new T.Group()});
    const roads = buildAthensRoadsAndWaterworks();
    const terrain = buildAtticaTerrainGroup();
    city.add(terrain, roads);
    city.add(buildAthensLivingProps(roads));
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

test('all nine street olive roots emerge from the sloping verge, with their tips buried', () => {
  const ground=city.getObjectByName('athens-406bce-living-props').userData.tripodsGround;
  const tree=buildFestival((x,z)=>ground(x,z)+.3,{addCylinder(){}},null,ground)
    .group.getObjectByName('Tripods:street-olive');
  tree.updateWorldMatrix(true,false);
  const {position}=tree.geometry.attributes;
  const point=i=>new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(tree.matrixWorld);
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
    }
    assert.ok(knee.y-ground(knee.x,knee.z)>.2);
  }
  assert.ok(Math.max(...heights)-Math.min(...heights)>.25);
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

test('both tyres, the two resting legs and the load follow the sloping Tripods apron',()=>{
  const cart=city.getObjectByName('athens-wooden-handbarrows');
  const iron=city.getObjectByName('athens-handbarrows-iron-strapping');
  const m=new T.Matrix4(),other=new T.Matrix4();
  let checked=0;
  for(let i=0;i<cart.count;i++){
    cart.getMatrixAt(i,m);
    if(m.elements[12]!==222||m.elements[14]!==58)continue;
    checked++;
    iron.getMatrixAt(i,other);
    assert.ok(other.equals(m));
    for(const contact of barrowContacts){
      const d=gap(new T.Vector3(...contact).applyMatrix4(m));
      assert.ok(d<=.001&&d>-.007,'contact distance '+d);
    }
    const cargo=barrowCargo(m,-.20,-.34,.4,.86);
    const point=new T.Vector3(cargo.x,cargo.y,cargo.z).applyMatrix4(m.clone().invert());
    assert.ok(point.distanceTo(new T.Vector3(-.20,.53,-.34))<1e-6);
    assert.ok(new T.Vector3(0,1,0).applyQuaternion(cargo.quaternion)
      .distanceTo(new T.Vector3(0,1,0).transformDirection(m))<1e-6);
  }
  assert.equal(checked,1);
});

test('all wicker loads sit squarely on the cart boards and clear both side rails',()=>{
  const cart=city.getObjectByName('athens-wooden-handbarrows');
  // A handle extends beyond the edge of the bed. Check both ends of
  // its horizontal faces against the actual top surface of the deck.
  const vertices=cart.geometry.attributes.position;
  let ends=0;
  for(let j=0;j<vertices.count;j++){
    if(vertices.getZ(j)<1.7)continue;
    assert.ok(vertices.getY(j)<.53,'handle projects into the load');
    ends++;
  }
  assert.ok(ends>0);
  const baskets=[];
  city.traverse(o=>{
    if(!o.isInstancedMesh||!o.name.startsWith('athens-wicker-baskets-'))return;
    for(let i=0;i<o.count;i++){
      const m=new T.Matrix4();
      o.getMatrixAt(i,m);
      baskets.push({m:m.premultiply(o.matrixWorld),pos:o.geometry.attributes.position});
    }
  });
  const v=new T.Vector3(),bed=new T.Matrix4();
  for(let i=0;i<cart.count;i++){
    cart.getMatrixAt(i,bed);
    bed.premultiply(cart.matrixWorld).invert();
    let checked=0;
    for(const {m,pos} of baskets){
      const local=new T.Matrix4().multiplyMatrices(bed,m);
      v.setFromMatrixPosition(local);
      if(Math.abs(v.x-.218)>.001||Math.abs(v.y-.53)>.001||Math.abs(v.z)>.31)continue;
      let lowest=Infinity;
      for(let j=0;j<pos.count;j++){
        v.fromBufferAttribute(pos,j).applyMatrix4(local);
        assert.ok(Math.abs(v.x)<.425 && Math.abs(v.z)<.665,'basket rim touches a board');
        lowest=Math.min(lowest,v.y);
      }
      assert.ok(Math.abs(lowest-.53)<.0002,'basket base does not rest on the deck');
      checked++;
    }
    assert.equal(checked,i%2===0?1:2,'cart '+i+' missing its basket');
  }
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
