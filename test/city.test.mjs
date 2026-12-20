import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three/webgpu';
import { pomegranatePile, gardenMesh } from '../src/living/market-garden.js';
import { hydriaGeometry } from '../src/living/market.js';
import { applyStallLight } from '../src/living/stall-light.js';
import { locations,selectLocation,itinerary } from '../tools/city-scenes.mjs';
import { cameras } from '../tools/studio.mjs';
import { readReeds } from '../src/living/reeds.js';
import { contactMap,tableSpec } from '../src/living/trestle.js';
import { HERO_ENTERABLE_BUILDINGS } from '../src/streaming/interior_streamer.js';
import { offerings,votiveWares } from '../src/living/offerings.js';
import { chorusRelief } from '../src/city/chorus_relief.js';
import { buildFestival } from '../src/living/festival.js';
import {treeBatches} from '../src/world/tree-batches.js';

test('city route covers every legacy view once and includes all walking and interior checks',()=>{
  assert.equal(new Set(locations.map(s=>s.id)).size,locations.length);
  const views=locations.flatMap(s=>s.views);
  assert.deepEqual(views.filter(v=>v.posXZ&&v.batch).map(v=>Number(v.id.slice(1))).sort((a,b)=>a-b),
    Array.from({length:100},(_,i)=>i+1));
  const details=views.filter(v=>v.posXZ&&!v.batch);
  assert.deepEqual(details.map(v=>v.id),['hearth','outlet','crossing']);
  for(const v of details){
    assert.ok([...v.posXZ,...v.targetXZ,v.dy,v.tdy,v.hour,v.fov].every(Number.isFinite));
    assert.ok(v.fov>=30&&v.fov<=60&&v.hour>6&&v.hour<19);
  }
  assert.equal(new Set(views.filter(v=>v.room).map(v=>v.room)).size,8);
  assert.throws(()=>selectLocation('../bad'));
  for(const name of Object.keys(cameras))assert.ok(views.some(v=>v.id===name),name);
  for(const s of locations){
    assert.equal(new Set(s.views.map(v=>v.id)).size,s.views.length);
    for(const v of s.views)assert.ok(v.posXZ||v.room||v.walk?.length===4,v.id);
  }
});

test('woven baskets use one valid baked mesh and the table legs stop below the boards',()=>{
  const data=readFileSync(new URL('../src/data/market_reeds.bin',import.meta.url));
  const reeds=readReeds(data);
  assert.throws(()=>readReeds(data.subarray(0,40)));
  const wrong=Buffer.from(data);
  wrong.writeUInt16LE(65535,wrong.length-2);
  assert.throws(()=>readReeds(wrong));
  reeds.computeBoundingBox();
  assert.ok(reeds.boundingBox.min.y>=-.001 && reeds.boundingBox.max.y<.20);
  for(const a of Object.values(reeds.attributes))assert.ok(a.array.every(Number.isFinite));
  const {group}=buildFestival(()=>0,{addCylinder(){}},reeds);
  const shells=group.children.filter(obj=>obj.name==='Tripods:reeds');
  assert.equal(shells.length,2);
  assert.ok(shells.every(obj=>obj.geometry===reeds&&obj.position.y===.91&&obj.userData.streetDetailMaxDist<25));
  const wood=group.getObjectByName('Tripods:wood');
  const {position:p,uv1,normal}=wood.geometry.attributes;
  let feet=0,top=0;
  for(let i=0;i<wood.userData.tableCount;i++){
    if(p.getY(i)<-.2)feet++;
    if(Math.abs(p.getY(i))<.0001&&normal.getY(i)>.99) {
      top++;
      assert.ok(Math.abs(uv1.getX(i)-.5-p.getX(i)/tableSpec.w)<1e-6);
      assert.ok(Math.abs(uv1.getY(i)-.5-p.getZ(i)/tableSpec.d)<1e-6);
    }
    assert.ok(p.getY(i)<.002);
  }
  assert.ok(feet>=4*8&&top>=30);
  assert.equal(wood.position.y,.91);
  assert.ok(wood.userData.tableCount<20000&&p.count<29000);
  assert.ok(p.count>wood.userData.tableCount);
});

test('baked ambient visibility follows the jar and both woven baskets',()=>{
  const data=readFileSync(new URL('../src/data/market_contact.bin',import.meta.url));
  const {columns,rows,x,z,w,d}=tableSpec;
  const at=(px,pz)=>data[Math.floor(((pz-z)/d+.5)*rows)*columns+Math.floor(((px-x)/w+.5)*columns)];
  assert.ok(at(221.995-.064,59.99)<95&&at(221.995,59.99)<25);
  assert.ok(at(222.421,59.97)<30&&at(222.862,59.97)<30);
  assert.ok(at(221.8,60.19)>210);
  assert.throws(()=>contactMap(data.subarray(1)));
  const map=contactMap(data);
  assert.equal(map.channel,1);
  assert.equal(map.image.width,columns);
  assert.equal(map.image.height,rows);
});

test('fruit rests in staggered layers without visible intersections',()=>{
  const pile=pomegranatePile();
  assert.ok(pile.length>20);
  for (const a of pile) {
    const d=b=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)-a.radius-b.radius;
    assert.ok(Math.hypot(a.x,a.z)+a.radius<.201);
    for(const b of pile) if(b!==a) assert.ok(d(b)>-.0011);
    if(a.y>.19)assert.ok(pile.some(b=>b.y<a.y&&d(b)<.005));
  }
  const g=gardenMesh(.91,0).geometry;
  assert.ok(g.index.count/3<80000);
  assert.ok(g.attributes.position.count<65536);
});

test('sky, road, wall and wood visibility are valid and aligned with every mesh',()=>{
  const data=readFileSync(new URL('../src/data/market_transfer.bin',import.meta.url));
  const reeds=readReeds(readFileSync(new URL('../src/data/market_reeds.bin',import.meta.url)));
  const {group}=buildFestival(()=>0,{addCylinder(){}},reeds);
  const targets=[new T.Mesh(hydriaGeometry(),new T.MeshStandardNodeMaterial()),
    ...['market-garden','wood'].map(k=>group.getObjectByName('Tripods:'+k)),
    ...group.children.filter(m=>m.name==='Tripods:reeds')];
  assert.throws(()=>applyStallLight(targets.toReversed(),data));
  assert.throws(()=>applyStallLight(targets,data.subarray(0,-1)));
  assert.ok(targets.every(m=>!m.geometry.attributes.transfer));
  applyStallLight(targets,data);
  const sun=readFileSync(new URL('../src/data/garden-sun.bin',import.meta.url));
  const reverse=readFileSync(new URL('../src/data/garden-return.bin',import.meta.url));
  const g=targets[1].geometry;
  const original=g.attributes.transfer;
  applyStallLight(targets,data,sun,reverse);
  const {transfer,dawnShade,duskShade,reverseTransfer}=g.attributes;
  const buffers=new Set(Object.values(g.attributes).map(a=>a.data??a));
  assert.ok(buffers.size<=8);
  assert.ok(transfer.data && [dawnShade,duskShade,reverseTransfer].every(a=>a.data===transfer.data));
  assert.ok(targets[1].material.setupLightingModel().tissue);
  for(let i=0;i<original.count;i+=37){
    for(let j=0;j<4;j++){
      assert.equal(transfer.getComponent(i,j),original.getComponent(i,j));
      assert.equal(dawnShade.getComponent(i,j),sun[108+i*4+j]/255);
      assert.equal(duskShade.getComponent(i,j),sun[108+(original.count+i)*4+j]/255);
      assert.equal(reverseTransfer.getComponent(i,j),reverse[12+i*4+j]/255);
    }
  }
  const [fruit,flower]=targets.slice(3).map(m=>m.geometry.attributes);
  assert.equal(fruit.position,flower.position);
  assert.equal(fruit.normal,flower.normal);
  assert.notDeepEqual(fruit.transfer.array,flower.transfer.array);
  assert.ok(targets[1].material.aoNode && targets[3].material.aoNode);
  for(const {geometry,material} of targets){
    const {transfer:a,position}=geometry.attributes;
    assert.equal(a.count,position.count);
    assert.ok(a.normalized);
    assert.ok(material.setupLightingModel() instanceof T.PhysicalLightingModel);
    let max=0;
    for(let i=0;i<a.count;i++)max=Math.max(max,a.getX(i)+a.getY(i)+a.getZ(i)+a.getW(i));
    assert.ok(max>.3 && max<=1+2/255);
  }
});

test('exterior camera origins clear the eight walkable houses',()=>{
  for(const r of HERO_ENTERABLE_BUILDINGS)for(const v of locations.flatMap(s=>s.views)){
    if(!v.posXZ||v.dy>r.h+.5)continue;
    const dx=v.posXZ[0]-r.x,dz=v.posXZ[1]-r.z,c=Math.cos(r.rotY),s=Math.sin(r.rotY);
    assert.ok(Math.abs(c*dx-s*dz)>r.w/2+.35||Math.abs(s*dx+c*dz)>r.d/2+.35,r.id+' '+v.id);
  }
});

test('six distinct votive forms and the relief fit the street batch',()=>{
  const m=votiveWares(()=>0);
  assert.equal(new Set(offerings.map(a=>a[4])).size,6);
  const g=m.geometry;
  assert.ok(g.index.count/3<60000);
  assert.ok(g.attributes.position.count<65536);
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
  const bounds=new T.Box3();
  function add(piece){
    piece.computeBoundingBox();
    bounds.union(piece.boundingBox);
    for(const attr of ['position','normal','uv'])assert.ok(piece.attributes[attr]);
  }
  chorusRelief(add,add,add,add);
  assert.ok(bounds.max.x<.9&&bounds.min.x>-.9&&bounds.min.z>-.9&&bounds.max.z<.9);
  assert.ok(bounds.min.y>.55&&bounds.max.y<2.4);
});


test('tree subgroups retain every instance, tint, source mesh and streaming boundary',()=>{
  const source=new T.InstancedMesh(new T.SphereGeometry(2,48,32),new T.MeshStandardMaterial(),128);
  const col=new T.Color(), mat=new T.Matrix4();
  source.castShadow=true;
  source.userData.streetDetailMaxDist=210;
  for(let i=0;i<source.count;i++){
    source.setMatrixAt(i,mat.makeTranslation(2*i,1,3*(128-i)));
    source.setColorAt(i,col.setRGB(0,i/128,.2));
  }
  source.computeBoundingSphere();
  const pieces=treeBatches(source);
  assert.ok(pieces.length>1&&pieces.length<=8);
  const seen=new Set();
  for(const m of pieces) {
    assert.equal(m.geometry,source.geometry);
    assert.equal(m.material,source.material);
    assert.equal(m.userData.streamingSphere,source.boundingSphere);
    assert.equal(m.userData.streetDetailMaxDist,210);
    assert.ok(m.castShadow&&m.boundingSphere.radius<source.boundingSphere.radius);
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,mat);m.getColorAt(i,col);
      const id=mat.elements[12]/2;
      assert.equal(col.g,id/128);
      assert.ok(!seen.has(id));seen.add(id);
    }
  }
  assert.equal(seen.size,source.count);
});

test('view-filtered trees return with matching bark tints after turns and world rebases',()=>{
  const mesh=new T.InstancedMesh(new T.SphereGeometry(2,40,36),new T.MeshStandardMaterial(),12);
  const matrix=new T.Matrix4(), tint=new T.Color();
  for(let i=0;i<12;i++){
    mesh.setMatrixAt(i,matrix.makeTranslation(i*30,0,-20));
    mesh.setColorAt(i,tint.setRGB(i/16,1,1));
  }
  mesh.computeBoundingSphere();
  const bound=mesh.boundingSphere.clone();
  const [trees]=treeBatches(mesh);
  const camera=new T.PerspectiveCamera(45,1,.5,250);
  const view=(x,turn=0,shift=0)=>{
    camera.position.set(x+shift,0,0);
    camera.rotation.y=turn;
    camera.updateMatrixWorld();
    trees.position.x=shift;
    trees.updateMatrixWorld();
    trees.onBeforeRender(null,null,camera);
    assert.ok(trees.boundingSphere.equals(bound));
    if(!trees.count)return -1;
    assert.equal(trees.count,1);
    trees.getMatrixAt(0,matrix);
    trees.getColorAt(0,tint);
    assert.equal(matrix.elements[12]/30,tint.r*16);
    return tint.r*16;
  };
  assert.equal(view(0),0);
  assert.equal(view(330),11);
  assert.equal(view(0,Math.PI),-1);
  assert.equal(view(90,0,-300),3);
  const version=mesh.instanceMatrix.version;
  assert.equal(view(90),3);
  assert.equal(mesh.instanceMatrix.version,version);
  assert.equal(view(0),0);
});

test('market pedestrians round the plinth without crossing the handcart or goat',async()=>{
  const {marketPath}=await import('../src/living/crowds.js');
  const {ANCIENT_ROADS}=await import('../src/city/athens_master_plan.js');
  const road=ANCIENT_ROADS.find(r=>r.id==='street_of_tripods');
  const {pts}=marketPath(road);
  assert.deepEqual(pts.slice(-3),road.pts.slice(-3));
  for(const [x,z] of pts){
    if(z<50)continue;
    assert.ok(Math.hypot(x-220,z-53.5)>3.8);
    assert.ok(Math.hypot(x-222,z-58)>3);
    assert.ok(Math.hypot(x-216.82,z-58.59)>.93);
    if(z>58)assert.ok(x<218);
  }
});

test('the city survey follows the catalog, resumes by location and cannot run backwards',()=>{
  assert.deepEqual(itinerary('parthenon','roads'),locations);
  assert.deepEqual(itinerary('weavers-house','roads'),locations.slice(7));
  assert.deepEqual(itinerary('parthenon'),[locations[0]]);
  assert.throws(()=>itinerary('roads','market'));
  assert.throws(()=>itinerary('unknown','roads'));
});

test('a promoted actor leaves no duplicate, and returning actors keep their gestures and colours',async()=>{
  const {StreetBatch}=await import('../src/living/street-batch.js');
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),6);
  const shirt=new T.InstancedBufferAttribute(new Float32Array(18),3);
  const motion=new T.InstancedBufferAttribute(new Float32Array(24),4);
  const sibling={count:6,userData:{}};
  mesh.userData._pbrSiblings=[sibling];
  for(let i=0;i<6;i++){shirt.setXYZ(i,i,i+1,i+2);motion.setXYZW(i,.7,2*i,0,1)}
  const batch=new StreetBatch(mesh,motion,[shirt]),mat=new T.Matrix4();
  for(let i=0;i<6;i++)mat.makeTranslation(3*i,1,1).toArray(batch.poses,16*i);
  const visible=ids=>{
    assert.equal(mesh.count,ids.length);
    assert.equal(sibling.count,ids.length);
    for(const [j,i] of ids.entries()){
      mesh.getMatrixAt(j,mat);
      assert.equal(mat.elements[12],3*i);
      assert.equal(shirt.getX(j),i);
      assert.equal(motion.getY(j),2*i);
    }
  };
  batch.draw(null);visible([0,1,2,3,4,5]);
  mat.makeScale(0,0,0).toArray(batch.poses,32);
  batch.changed=true;
  batch.draw(null);visible([0,1,3,4,5]);
  const right={intersectsSphere:s=>s.center.x+s.radius>12};
  batch.draw(right,2);visible([3,4,5]);
  batch.draw({intersectsSphere:()=>false});visible([]);
  batch.draw(null);visible([0,1,3,4,5]);
  mat.makeTranslation(6,1,1).toArray(batch.poses,32);
  batch.changed=true;
  batch.draw(null);visible([0,1,2,3,4,5]);
});

test('street draws keep incoming shadows without shrinking the district that streams them',async()=>{
  const {StreetBatch}=await import('../src/living/street-batch.js');
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),3);
  const other={count:3,userData:{}};
  mesh.userData._pbrSiblings=[other];
  mesh.boundingSphere=new T.Sphere(new T.Vector3(30,0,-6),83);
  const batch=new StreetBatch(mesh,new T.InstancedBufferAttribute(new Float32Array(12),4),[]);
  for(const [i,x] of [-7.4,0,7.4].entries())
    new T.Matrix4().makeTranslation(x,0,-6).toArray(batch.poses,i*16);
  const camera=new T.PerspectiveCamera(50,16/9,.04,250);
  camera.position.y=1.68;
  camera.updateMatrixWorld();
  const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(
    camera.projectionMatrix,camera.matrixWorldInverse));
  for(const sign of [1,-1,1]){
    const sun=new T.Vector3(sign,1,0).normalize();
    batch.draw(view,2.6/sun.y,sun);
    assert.equal(mesh.count,2);
    assert.equal(other.count,2);
    assert.equal(mesh.boundingSphere,other.boundingSphere);
    assert.equal(mesh.userData.streamingSphere.radius,83);
    assert.equal(other.userData.streamingSphere.radius,83);
    assert.ok(mesh.boundingSphere.containsPoint(new T.Vector3(7.4*sign,2,-6)));
    assert.ok(!mesh.boundingSphere.containsPoint(new T.Vector3(-7.4*sign,2,-6)));
  }
  batch.draw(null);
  assert.equal(mesh.count,3);
  assert.ok(mesh.boundingSphere.radius>8);
});

test('all eight threshold cameras stand on the porch, clear of the downhill wall',async()=>{
  const {roomCamera}=await import('../tools/city-scenes.mjs');
  const {HERO_ENTERABLE_BUILDINGS:houses}=await import('../src/streaming/interior_streamer.js');
  assert.equal(houses.length,8);
  for(const {x,z,d:depth,rotY} of houses){
    for(const landingDepth of [1.08,1.56]){
      const entry={x,z,depth,rotY,landingDepth};
      const [u,v]=roomCamera(entry,'threshold');
      const distance=Math.hypot(u-x,v-z)-depth/2;
      assert.ok(distance>.6&&distance<landingDepth-.25);
      assert.ok(Math.abs((u-x)*Math.cos(rotY)-(v-z)*Math.sin(rotY))<1e-6);
      const [i,j]=roomCamera(entry,'inside');
      assert.ok(Math.hypot(i-x,j-z)<depth/2-1.5);
    }
  }
});

test('terrain tiles carry every original triangle once, retaining cuts, normals and shadow flags',async()=>{
  const {terrainTiles}=await import('../src/world/terrain-tiles.js');
  const data=new T.BufferGeometry(),pos=[],idx=[];
  for(let j=0;j<17;j++)for(let i=0;i<17;i++){
    pos.push(i,Math.cos(i+j),j);
    if(i===16||j===16||i>=4&&i<8&&j>=4&&j<8)continue;
    const k=j*17+i;
    idx.push(k,k+17,k+1,k+1,k+17,k+18);
  }
  data.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  data.setIndex(idx);
  data.computeVertexNormals();
  const ground=new T.Mesh(data,new T.MeshStandardMaterial());
  ground.renderOrder=4;
  ground.receiveShadow=true;
  const parts=terrainTiles(ground,16);
  assert.equal(parts.length,15);
  const actual=[],point=new T.Vector3();
  const faces=list=>Array.from({length:list.length/3},(_,i)=>list.slice(i*3,i*3+3).join(','));
  for(const t of parts){
    assert.equal(t.renderOrder,4);
    assert.ok(t.userData.receiveShadow&&!t.userData.castShadow);
    const g=t.geometry;
    assert.equal(g.attributes.normal,data.attributes.normal);
    assert.equal(g.attributes.position,data.attributes.position);
    actual.push(...faces(g.index.array));
    for(const i of g.index.array){
      point.fromBufferAttribute(g.attributes.position,i);
      assert.ok(g.boundingBox.containsPoint(point)&&g.boundingSphere.distanceToPoint(point)<1e-6);
    }
  }
  assert.deepEqual(actual.sort(),faces(idx).sort());
  assert.throws(()=>terrainTiles(ground,13));
});

test('gateway uses the rendered treads, landing and carriage track in world space',async()=>{
  const {gatewayArrival,stairSurface}=await import('../src/world/gateway.js');
  const {MONUMENTS_406BCE}=await import('../src/data/monuments_406bce.js');
  const {bearingToRotY}=await import('../src/geo/enu.js');
  const site=MONUMENTS_406BCE.propylaea;
  const angle=bearingToRotY(site.bearingDeg);
  const cos=Math.cos(angle),sin=Math.sin(angle),[x,z]=site.enu;
  const stairs={x,z,cos,sin,base:147,landing:-2,
    upper:{from:10.4,depth:18.4/18,width:7.2,track:2.25,rows:Array.from({length:18},(_,i)=>-.2-i*.1)},
    lower:{from:32,depth:.44,width:6.2,track:2.05,rows:Array.from({length:78},(_,i)=>-2-(i+1)*.17)}};
  const sample=(u,v)=>stairSurface(stairs,x+u*cos+v*sin,z-u*sin+v*cos);
  for(const flight of [stairs.upper,stairs.lower]){
    for(const [i,y] of flight.rows.entries()){
      const d=flight.from+(i+.5)*flight.depth;
      assert.equal(sample(3.5,d),stairs.base+y);
      assert.equal(sample(0,d),stairs.base+y+.01);
      assert.equal(sample(-flight.width-.2,d),null);
    }
  }
  assert.equal(sample(1,30.6),145);
  assert.equal(sample(0,67),null);
  assert.equal(sample(0,10),null);
  assert.equal(stairSurface(null,-187,-17),null);
  const drop=selectLocation('propylaea').views[0].walk;
  assert.deepEqual(drop,[gatewayArrival.x,gatewayArrival.z,gatewayArrival.yaw,gatewayArrival.pitch]);
  assert.ok(Math.abs(drop[2]-angle)<.001);
  assert.ok(Math.abs((drop[0]-x)*cos-(drop[1]-z)*sin)<.05);
  assert.ok(stairSurface(stairs,...drop)>137);
});

test('the fresh cuttings sit inside both openings and keep their stem bases still',async()=>{
  const {votiveCuttings}=await import('../src/living/market-garden.js');
  const slope=(x,z)=>.2*(z-55)-.05*(x-219);
  const {geometry:g}=votiveCuttings(slope,offerings);
  const {position:p,uv}=g.attributes;
  assert.ok(g.index.count<80000);
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
  for(const id of [0,5]){
    // The fixture is a plane. Compute the neck centre from its known
    // gradient, independently of the placement solver.
    const [x,z,h]=offerings[id];
    const axis=new T.Vector3(.05,1,-.2).normalize();
    const fill=new T.Vector3(x,slope(x,z)-.0135,z).addScaledVector(axis,h-.054);
    let stems=0,leaves=0;
    for(let i=0;i<p.count;i++){
      const r=Math.hypot(fill.x-p.getX(i),fill.z-p.getZ(i));
      const y=p.getY(i)-(fill.y+.054);
      if(r>.6)continue;
      // Water follows the wider inside wall. Check the stems independently.
      if(uv.getX(i)<0){assert.equal(uv.getY(i),0);continue;}
      if(y<0)assert.ok(r<(id===0?.08:.17));
      if(y<-.099){
        assert.equal(uv.getY(i),0);
        stems++;
      }
      if(y>.08&&uv.getY(i)>0)leaves++;
    }
    assert.ok(stems>=40&&leaves>1200);
  }
});

test('both level water surfaces meet the inner clay wall around the full meniscus',async()=>{
  const {votiveCuttings}=await import('../src/living/market-garden.js');
  for(const floor of [()=>0,(x,z)=>.2*(z-55)-.05*(x-219)]){
    const ware=votiveWares(floor);
    const {position:p,normal:n,uv}=votiveCuttings(floor).geometry.attributes;
    const vertices=[];
    for(let i=0;i<p.count;i++)if(uv.getX(i)<0)vertices.push(i);
    assert.equal(vertices.length,2*129);
    for(const start of [0,129]){
      const center=new T.Vector3().fromBufferAttribute(p,vertices[start]);
      assert.ok(n.getY(vertices[start])>.999);
      for(let k=0;k<64;k++){
        const i=vertices[start+1+k];
        assert.ok(Math.abs(p.getY(i)-center.y)<1e-5);
        const edge=new T.Vector3().fromBufferAttribute(p,vertices[start+65+k]);
        const next=new T.Vector3().fromBufferAttribute(p,vertices[start+65+(k+1)%64]);
        const midpoint=edge.lerp(next,.5);
        const origin=center.clone().setY(midpoint.y);
        const ray=new T.Raycaster(origin,midpoint.clone().sub(origin).normalize());
        const hits=ray.intersectObject(ware);
        const inset=midpoint.distanceTo(origin)-hits[0].distance;
        assert.ok(inset>0&&inset<.003,'dry annulus or excessive penetration '+inset);
        assert.ok(hits[1].distance>midpoint.distanceTo(origin),'water protrudes beyond the outside wall');
      }
    }
  }
});
