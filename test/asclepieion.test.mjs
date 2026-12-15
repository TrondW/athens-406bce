import test, {before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {asclepieionPlan, cutAsclepieionTerrace} from '../src/arch/asclepieion.js';
import {buildAsclepieion} from '../src/world/athens_monuments.js';
import {heightAt, loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {MONUMENTS_406BCE as sites} from '../src/data/monuments_406bce.js';

const p = asclepieionPlan(), world = new AthensCollisionWorld();
let hall, walk;
const point = (x,z,y=0) => hall.localToWorld(new T.Vector3(x,y,z));
function solid(x,z) {
  const q = point(x,z);
  return world.resolveCapsule(q.x,q.z,q.y,.29,1.77).hitTag;
}
const near = (a,b) => assert.ok(Math.abs(a-b)<.0002,a+' expected '+b);

before(async () => {
  const {fetch,document,Image} = globalThis;
  try {
    globalThis.fetch = async path => new Response(readFileSync(new URL('..'+path, import.meta.url)));
    await loadAthensTerrain();
    globalThis.document = {createElement: () => ({getContext: () => null})};
    globalThis.Image = class {};
    hall = buildAsclepieion();
    hall.updateMatrixWorld(true);
    world.populateMonumentsAndProps();
    walk = buildAthensCrowds(null,{monuments:hall},{people:false}).walkableHeightAt;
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
  for(const {x,z} of [p.altar,p.spring,...p.enclosure]) {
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
    for(let z=-3.96;z<4;z+=.49) {
      ray.set(point(x,z,50),new T.Vector3(0,-1,0));
      near(ray.intersectObject(rock)[0].distance,50+p.lift);
    }
    const q=point(x,4.71);
    ray.set(q,new T.Vector3(0,-1,0));
    const first=ray.intersectObject(rock)[0].distance-p.lift+p.rise;
    assert.ok(first>.12 && first<.20,String(first));
    if(Math.abs(x)>p.W/2-.9)continue; // side returns are solid
    for(let i=0;i<p.steps;i++){
      const t=point(x,3.85+.35*i);
      near(walk(t.x,t.z),t.y-p.rise*i);
    }
  }
});
