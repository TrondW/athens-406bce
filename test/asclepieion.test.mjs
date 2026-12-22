import test, {before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {ShaderLib} from 'three';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {asclepieionPlan, cutAsclepieionTerrace} from '../src/arch/asclepieion.js';
import {buildSouthSlopePeripatosTerrace} from '../src/city/athens_roads.js';
import {SHOTS} from '../tools/city-views.mjs';
import {buildAsclepieion} from '../src/world/athens_monuments.js';
import {heightAt, loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {MONUMENTS_406BCE as sites} from '../src/data/monuments_406bce.js';

const p = asclepieionPlan(), world = new AthensCollisionWorld();
let hall, walk, roads;
const point = (x,z,y=0) => hall.localToWorld(new T.Vector3(x,y,z));
function solid(x,z) {
  const q = point(x,z);
  return world.resolveCapsule(q.x,q.z,q.y,.29,1.77).hitTag;
}
const near = (a,b) => assert.ok(Math.abs(a-b)<.0005,a+' expected '+b);

before(async () => {
  const {fetch,document,Image} = globalThis;
  try {
    globalThis.fetch = async path => new Response(readFileSync(new URL('..'+path, import.meta.url)));
    await loadAthensTerrain();
    globalThis.document = {createElement: () => ({getContext: () => null})};
    globalThis.Image = class {};
    hall = buildAsclepieion();
    hall.updateMatrixWorld(true);
    roads=buildSouthSlopePeripatosTerrace(null,new T.MeshBasicMaterial({side:T.DoubleSide}));
    roads.updateMatrixWorld(true);
    world.populateMonumentsAndProps();
    const crowds = buildAthensCrowds(null,{monuments:hall,roads},{people:false});
    walk = crowds.walkableHeightAt;
    world.populateStreetObstacles(crowds.group.userData.streetObstacleColliders);
  } finally {
    globalThis.fetch = fetch;
    if (document === undefined) delete globalThis.document; else globalThis.document = document;
    if (Image === undefined) delete globalThis.Image; else globalThis.Image = Image;
  }
});

test('the western porch bears on Attic bases and all intercolumniations remain open', () => {
  const columns = hall.getObjectByName('Asclepieion:ionic');
  const beam = hall.getObjectByName('Asclepieion:fasciae');
  const steps = hall.getObjectByName('Asclepieion:steps');
  assert.ok(hall.position.x < sites.asclepieion.enu[0]);
  assert.equal(columns.count,p.columns.length);
  const m = new T.Matrix4();
  const {position} = columns.geometry.attributes;
  columns.geometry.computeBoundingBox();
  const bounds = columns.geometry.boundingBox;
  near(bounds.min.y,0);
  near(bounds.max.y,p.colH);
  let baseRadius = 0;
  for(let i=0;i<position.count;i++) {
    if(position.getY(i)<.12) baseRadius = Math.max(baseRadius,Math.hypot(position.getX(i),position.getZ(i)));
  }
  assert.ok(baseRadius > .66*p.diameter);
  const ray = new T.Raycaster();
  for(let i=0;i<columns.count;i++) {
    columns.getMatrixAt(i,m);
    const {x,z} = new T.Vector3().setFromMatrixPosition(m);
    assert.equal(solid(x,z),'monument:asclepieion-column');
    ray.set(point(x,z,1),new T.Vector3(0,-1,0));
    near(ray.intersectObject(steps)[0].distance,1);
    ray.set(point(x,z,1),new T.Vector3(0,1,0));
    near(ray.intersectObject(beam)[0].distance,p.colH-1);
    if(i) assert.equal(solid((x+p.columns[i-1].x)/2,z),null);
  }
});

test('four open thresholds reach distinct rooms with matching wall and court collisions', () => {
  assert.equal(p.rooms.length,4);
  for (const {x,door} of p.rooms) {
    const q = point(door,p.division);
    const ray = new T.Raycaster(point(door,2.25,1.52),new T.Vector3(0,0,-1).transformDirection(hall.matrixWorld));
    assert.ok(ray.intersectObject(hall)[0].distance>5);
    assert.equal(solid(x,-p.D/2+.12),'monument:asclepieion-wall');
    assert.equal(solid(x-1,p.division),'monument:asclepieion-wall');
    assert.ok(Math.abs(walk(q.x,q.z)-q.y)<.05);
    for(let z=2.32; z>-3; z-=.16) {
      assert.equal(solid(door,z),null);
      const foot = point(door,z);
      assert.ok(Math.abs(walk(foot.x,foot.z)-foot.y)<.05);
    }
  }
  for(const {x,z} of [p.altar,p.spring,p.trapeza,...p.enclosure]) {
    const q=point(x,z);
    near(walk(q.x,q.z),heightAt(q.x,q.z));
    assert.equal(world.resolveCapsule(q.x,q.z,walk(q.x,q.z)).hitTag,'monument:asclepieion-court');
  }
  for(let x=-59;x<-17;x+=.47)assert.equal(world.resolveCapsule(x,86,heightAt(x,86)).hitTag,null);
});

test('the cut is local and the rendered rock clears the four floors and first riser', () => {
  const raw = new Float32Array(1025**2).fill(145);
  cutAsclepieionTerrace(raw,1025,1200);
  for(let i=0;i<raw.length;i++)if(raw[i]!==145) {
    const x=i%1025*2400/1024-1200, z=Math.floor(i/1025)*2400/1024-1200;
    assert.ok(x>-74 && x<-14 && z>60 && z<85,'summit wall, theatre and Peripatos kept clear');
  }
  const core=buildAtticaCoreGeometry(), pos=core.attributes.position, index=core.index;
  const local = [];
  for(let i=0;i<index.count;i+=3) {
    const a=index.getX(i);
    if(Math.abs(pos.getX(a)-p.enu[0])<22 && Math.abs(pos.getZ(a)-p.enu[1])<12)
      local.push(a,index.getX(i+1),index.getX(i+2));
  }
  core.setIndex(local);
  const rock = new T.Mesh(core,new T.MeshBasicMaterial({side:T.DoubleSide}));
  const ray = new T.Raycaster();
  for(let x=-12.93;x<13;x+=.53) {
    for(let z=-p.D/2+.04;z<p.D/2;z+=.49) {
      ray.set(point(x,z,50),new T.Vector3(0,-1,0));
      near(ray.intersectObject(rock)[0].distance,50+p.lift);
    }
    const q=point(x,p.D/2+.71);
    ray.set(q,new T.Vector3(0,-1,0));
    const first=ray.intersectObject(rock)[0].distance-p.lift+p.rise;
    assert.ok(first>.12 && first<.20,String(first));
    if(Math.abs(x)>p.W/2-.9)continue; // side returns are solid
    for(let i=0;i<p.steps;i++){
      const t=point(x,p.D/2-.15+.35*i);
      // A mitred stone edge can fall by 3.5 mm. Check the actual
      // rendered surface, including at a joint between tread stones.
      ray.set(t.clone().add(new T.Vector3(0,1,0)),new T.Vector3(0,-1,0));
      const surface=t.y+1-ray.intersectObject(hall.getObjectByName('Asclepieion:steps'))[0].distance;
      assert.ok(Math.abs(surface-(t.y-p.rise*i))<=.00351);
      assert.ok(Math.abs(walk(t.x,t.z)-surface)<.00125);
    }
  }
});

test('square western rooms fit the couches and tables while keeping full-size visitors clear',()=>{
  near(p.span,p.division-.23-(-p.D/2+.46));
  assert.deepEqual(p.rooms.map((r,i)=>p.couches.filter(f=>f.room===i).length),[7,11,6,5]);
  const objects=[...p.couches,...p.tables,...p.walls];
  for(const [i,f] of objects.entries()){
    for(const other of objects.slice(i+1)){
      const dx=Math.abs(f.x-other.x)-(f.width+other.width)/2;
      const dz=Math.abs(f.z-other.z)-(f.depth+other.depth)/2;
      assert.ok(Math.max(dx,dz)>-.0001,'overlapping fittings '+i);
    }
  }
  for(const f of [...p.couches,...p.tables]){
    // Approach from the room. Starting at the centre of a bed can push
    // a capsule into the back wall before the solver returns its last hit.
    const inset=Math.min(f.width,f.depth)/2+.12;
    assert.equal(solid(f.x+inset*Math.sin(f.angle),f.z+inset*Math.cos(f.angle)),
      'monument:asclepieion-furniture');
  }
  for(const room of p.rooms){
    for(let z=3.18;z>=-3;z-=.05){
      const q=point(room.door,z),foot=walk(q.x,q.z);
      assert.ok(Math.abs(foot-q.y)<.034);
      assert.equal(world.resolveCapsule(q.x,q.z,foot).hitTag,null);
    }
  }
});

test('the four floors have independent furniture shadows without darkening empty bays',()=>{
  const floor=hall.getObjectByName('Asclepieion:pebble');
  const {aoMap:map}=floor.material;
  const {width,height,data}=map.image;
  assert.equal(width,height*4);
  assert.ok(width*height<=4*256*256);
  function light(x,z){
    const ray=new T.Raycaster(point(x,z,.5),new T.Vector3(0,-1,0));
    const {uv1:uv}=ray.intersectObject(floor)[0];
    return data[Math.floor(uv.y*height)*width+Math.floor(uv.x*width)]/255;
  }
  for(const {x,z} of p.rooms)near(light(x,z),1);
  for(const {x,z} of p.couches)assert.ok(light(x,z)<.40);
  const f=p.couches.find(c=>c.room===1&&c.angle===0);
  const empty=f.x-p.rooms[1].x+p.rooms[0].x;
  assert.ok(light(empty,f.z)>.96);
});

test('every bedpost rests on the pebble surface, with material and collision on the same plane',()=>{
  const bed=hall.getObjectByName('Asclepieion:pebble'),wood=hall.getObjectByName('Asclepieion:shrine:boards');
  assert.ok(bed.material.map?.isDataTexture&&bed.material.bumpMap?.isDataTexture);
  const a=wood.geometry.attributes.position;
  const feet=[];
  for(let i=0;i<a.count;i++){
    assert.ok(a.getY(i)>=-.00001);
    if(a.getY(i)===0)feet.push([a.getX(i),a.getZ(i)]);
  }
  for(const f of p.couches){
    const c=Math.cos(f.angle),s=Math.sin(f.angle);
    for(const dx of [-.775,.775])for(const dz of [-.233,.233]){
      const x=f.x+dx*c+dz*s,z=f.z+dz*c-dx*s;
      const q=point(x,z,1),ray=new T.Raycaster(q,new T.Vector3(0,-1,0));
      near(ray.intersectObject(bed)[0].distance,1);
      near(q.y-walk(q.x,q.z),1);
      const foot=feet.filter(([u,v])=>Math.abs(Math.hypot(u-x,v-z)-.039)<.0001);
      assert.ok(foot.length>=10,'missing foot contact at '+[x,z]);
    }
  }
});

test('the offering table, drawstone and jug meet the walkable court and block the correct footprints',()=>{
  const shelf=hall.getObjectByName('Asclepieion:shrine:pavement');
  const clay=hall.getObjectByName('Asclepieion:shrine:clay');
  for(const item of [p.trapeza,p.stand]){
    const q=point(item.x,item.z,1);
    const ray=new T.Raycaster(q,new T.Vector3(0,-1,0));
    near(q.y-ray.intersectObject(shelf)[0].distance,walk(q.x,q.z)+item.height);
    assert.equal(world.resolveCapsule(q.x,q.z,walk(q.x,q.z)).hitTag,
      item===p.stand?'monument:asclepieion-pitcher':'monument:asclepieion-court');
  }
  for(const [x,z,s] of [[p.stand.x,p.stand.z,p.stand],
    [p.trapeza.x-.214,p.trapeza.z+.05,p.trapeza],[p.trapeza.x+.237,p.trapeza.z-.01,p.trapeza]]){
    const a=clay.geometry.attributes.position;
    let bottom=Infinity;
    for(let i=0;i<a.count;i++){
      if(Math.hypot(a.getX(i)-x,a.getZ(i)-z)<.2)bottom=Math.min(bottom,a.getY(i));
    }
    near(bottom,s.height-p.lift);
  }
});

test('the draw basin holds a continuous rippled surface below the rim',()=>{
  const water=hall.getObjectByName('Asclepieion:draw-basin');
  const pos=water.geometry.attributes.position;
  const {x,z,width,depth,height}=p.spring;
  near(water.position.x,x);
  near(water.position.z,z);
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<pos.count;i++){
    const y=water.position.y+pos.getZ(i)+p.lift;
    lo=Math.min(lo,y);hi=Math.max(hi,y);
    assert.ok(Math.abs(pos.getX(i))<=width/2-.138);
    assert.ok(Math.abs(pos.getY(i))<=depth/2-.138);
  }
  assert.ok(hi<height-.065&&lo>height-.1&&hi-lo>.004);
});

test('flask straps meet the room rack and the bronze dipper bears on the coping',()=>{
  const mesh=key=>hall.getObjectByName('Asclepieion:shrine:'+key);
  const back=p.rooms[1].z-p.span/2;
  const x=p.rooms[1].x+.15;
  const ray=new T.Raycaster(point(x+.24,back+.47,1.878),new T.Vector3(0,0,-1).transformDirection(hall.matrixWorld));
  const board=ray.intersectObject(mesh('boards'))[0];
  near(board.distance,.47-.028-.063/2);
  const tether=mesh('damp').geometry.attributes.position;
  let count=0;
  for(let i=0;i<tether.count;i++){
    if(Math.abs(tether.getX(i)-x-.484)<.034&&Math.abs(tether.getY(i)-1.891)<.006){
      assert.ok(tether.getZ(i)>back+.123&&tether.getZ(i)<back+.143);
      count++;
    }
  }
  assert.ok(count>=20);
  const bronze=mesh('bronze').geometry.attributes.position;
  const s=p.spring,bowlX=s.x+.48,bowlZ=s.z+s.depth/2-.07;
  let bottom=Infinity;
  for(let i=0;i<bronze.count;i++)
    if(Math.hypot(bronze.getX(i)-bowlX,bronze.getZ(i)-bowlZ)<.08)
      bottom=Math.min(bottom,bronze.getY(i));
  near(bottom,s.height-p.lift);
  ray.set(point(bowlX,bowlZ,1),new T.Vector3(0,-1,0));
  near(ray.intersectObject(hall.getObjectByName('Asclepieion:shrine-stonework'))[0].distance,1-bottom);
});

test('the stair leads through a real break in the retaining wall and gutter',()=>{
  const stone=roads.getObjectByName('peripatos-analemmata-walls');
  for(let x=-36;x<=-26;x+=.25){
    const ray=new T.Raycaster(new T.Vector3(x,109.78,85),new T.Vector3(0,0,-1),0,4);
    const hit=ray.intersectObject(stone);
    if(Math.abs(x+31)<3.4){
      assert.equal(hit.length,0);
      // The full-width ray clears a little more than the player's radius.
      if(Math.abs(x+31)<3.1){
        for(let z=86;z>=80;z-=.15)assert.equal(world.resolveCapsule(x,z,walk(x,z)).hitTag,null);
      }
    }else if(Math.abs(x+31)>4){
      assert.ok(hit.length>0);
      const q=hit[0].point;
      assert.equal(world.resolveCapsule(x,q.z,heightAt(x,q.z)).hitTag,'monument:asclepieion-approach');
    }
  }
});

test('the four sanctuary views start at eye level and clear the walls, columns and furnishings',()=>{
  for(const id of [6,7,8,9]){
    const {posXZ:[x,z],dy,targetXZ:[u,v],tdy}=SHOTS.find(s=>s.id===id);
    const feet=walk(x,z),eye=new T.Vector3(x,heightAt(x,z)+dy,z);
    assert.ok(eye.y-feet>1.57&&eye.y-feet<1.73);
    assert.equal(world.resolveCapsule(x,z,feet).hitTag,null);
    const dir=new T.Vector3(u,heightAt(u,v)+tdy,v).sub(eye).normalize();
    const hit=new T.Raycaster(eye,dir).intersectObjects([hall,roads])[0];
    assert.ok(hit&&hit.distance>1.5,'camera obstruction at '+id);
  }
});

test('the pebble borders align across the four floors without stretching their relief',()=>{
  const bed=hall.getObjectByName('Asclepieion:pebble');
  const {map,aoMap,bumpMap}=bed.material;
  const {width,height,data}=map.image;
  assert.equal(map.channel,1);
  assert.equal(bumpMap.channel,0);
  assert.equal(width,height*p.rooms.length);
  assert.equal(width,2*aoMap.image.width);
  assert.equal(height,2*aoMap.image.height);
  for(const r of p.rooms){
    const course=offset=>{
      let green=0;
      for(let k=-10;k<=10;k++){
        const start=point(r.x-p.span/2+offset,r.z+k*.036,.5);
        const {uv1}=new T.Raycaster(start,new T.Vector3(0,-1,0)).intersectObject(bed)[0];
        green+=data[4*(Math.floor(uv1.y*height)*width+Math.floor(uv1.x*width))+1];
      }
      return green/21;
    };
    assert.ok(course(.806)>course(.744)+45);
    assert.ok(course(1.265)>course(1.217)+(r===p.rooms[1]?32:-24));
  }
});

test('wash vessels, folded linen and a cake are seated on the shelf and table in the eleven-couch room',()=>{
  const mesh=name=>hall.getObjectByName('Asclepieion:shrine:'+name);
  const r=p.rooms[1],wall=r.x-p.span/2;
  const {x,z,height}=p.tables[1];
  const hit=(name,u,v)=>new T.Raycaster(point(u,v,2),new T.Vector3(0,-1,0)).intersectObject(mesh(name))[0];
  near(2-hit('boards',wall+.173,r.z-1.585+.462).distance,1.486);
  near(2-hit('red',wall+.182,r.z-1.585-.39).distance,1.486+.046*3);
  near(2-hit('linen',x+.188,z-.007).distance,height+.102);
  for(const [u,v] of [[wall+.173,r.z-1.585+.462],[wall+.232,r.z-1.585+.077],[x+.188,z-.007]]){
    const {uv1}=hit('boards',u,v);
    const {width,height,data}=mesh('boards').material.aoMap.image;
    assert.ok(data[Math.floor(uv1.y*height)*width+Math.floor(uv1.x*width)]<86);
  }
  assert.equal(mesh('linen').material.vertexColors,true);
  assert.ok(mesh('linen').material.aoMap);
  assert.ok(mesh('linen').geometry.attributes.color.array.some(k=>k<.4));
});

test('the western rooms keep their limewash and wall contact chart in the live finish',()=>{
  const wall=hall.getObjectByName('Asclepieion:plaster');
  const gl=createGLFinishes({textures:{plaster:new T.Texture()}});
  const material=gl.convert(wall.material,wall);
  const shader={...ShaderLib.standard,uniforms:{}};
  material.onBeforeCompile(shader);
  const {width,height,data}=material.aoMap.image;
  const visibility=(r,side,u,y)=>{
    const d=new T.Vector3(side,0,0).transformDirection(hall.matrixWorld);
    const ray=new T.Raycaster(point(r.x,r.z+u,y),d);
    const {uv1}=ray.intersectObject(wall)[0];
    return data[Math.floor(uv1.y*height)*width+Math.floor(uv1.x*width)];
  };
  const shelf=visibility(p.rooms[1],-1,-1.585,1.427);
  assert.ok(shelf<visibility(p.rooms[1],1,-1.585,1.427)-70);
  assert.ok(shelf<visibility(p.rooms[0],-1,-1.585,1.427)-70);
  assert.equal(shader.uniforms.afChart?.value,material.aoMap);
  assert.match(shader.fragmentShader,/#define AF_HOUSE_WASH/);
  gl.dispose();
});
