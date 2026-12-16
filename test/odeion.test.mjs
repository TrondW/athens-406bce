import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {buildOdeionOfPericles} from '../src/world/athens_monuments.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {odeionLevel,odeionPlan} from '../src/arch/odeion.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {SHOTS} from '../tools/city-views.mjs';

const spec=MONUMENTS_406BCE.odeion_pericles,plan=odeionPlan(spec);
const world=new AthensCollisionWorld();
let site,placement,floor,walk;
const near=(a,b)=>assert.ok(Math.abs(a-b)<.0001,a+' expected '+b);
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const bounds=name=>new T.Box3().setFromObject(site.getObjectByName(name),true);
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    globalThis.document={createElement:()=>({getContext:()=>null})};
    globalThis.Image=class {};
    site=buildOdeionOfPericles();
    site.updateMatrixWorld(true);
    floor=site.position.y;
    placement=site.matrixWorld.clone();
    walk=buildAthensCrowds(null,{monuments:site},{people:false}).walkableHeightAt;
    world.populateMonumentsAndProps();
    // Inspect bearings in the hall's local frame.
    site.position.set(0,0,0);
    site.rotation.y=0;
    site.updateMatrixWorld(true);
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document; else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image; else globalThis.Image=Image;
  }
});

test('one south colonnade bears on the top step and carries the lintels and porch deck',()=>{
  const rows=[];
  site.traverse(m=>{if(m.isInstancedMesh)rows.push(m)});
  assert.equal(rows.length,1);
  const [columns]=rows;
  assert.equal(columns.count,9);
  const base=bounds('monument:stepped-crepidoma'),beams=bounds('Odeion:beams');
  const deck=bounds('Odeion:deck'),hall=bounds('Odeion:hall');
  near(hall.max.x-hall.min.x,62.4);
  near(hall.min.z,-34.3);
  near(beams.max.y,deck.min.y);
  const matrix=new T.Matrix4();
  for(let i=0;i<columns.count;i++){
    columns.getMatrixAt(i,matrix);
    const b=new T.Box3().setFromBufferAttribute(columns.geometry.attributes.position).applyMatrix4(matrix);
    const c=b.getCenter(vec());
    near(c.x,(i-4)*6.15);
    near(c.z,33.85);
    near(b.min.y,base.max.y);
    near(b.max.y,beams.min.y);
    assert.ok(b.max.z<base.max.z && b.min.z>hall.max.z);
  }
  // From outside the central pair of bays, both doors should be visible.
  for(const x of [-3.075,3.075]){
    const [hit]=new T.Raycaster(vec(x,2,36),vec(0,0,-1)).intersectObject(site);
    assert.ok(hit.point.z>hall.max.z&&hit.point.z<hall.max.z+.65);
  }
});

test('the three game views frame the whole roof, the south porch and both doors',()=>{
  const local=placement.clone().invert();
  const point=([x,z],h)=>vec(x,heightAt(x,z)+h,z).applyMatrix4(local);
  for(const {id,posXZ,dy,targetXZ,tdy,fov} of SHOTS.slice(0,3)){
    const camera=new T.PerspectiveCamera(fov,16/9,.05,3500);
    camera.position.copy(point(posXZ,dy));
    camera.lookAt(point(targetXZ,tdy));
    camera.updateMatrixWorld(true);
    const framed=p=>{
      const q=p.clone().project(camera);
      assert.ok(Math.abs(q.x)<.93&&Math.abs(q.y)<.93&&q.z>0&&q.z<1,'shot '+id);
    };
    if(id===1){
      const roof=site.getObjectByName('Odeion:slopes');
      const positions=roof.geometry.attributes.position;
      for(let i=0;i<positions.count;i++)
        framed(vec().fromBufferAttribute(positions,i).applyMatrix4(roof.matrixWorld));
    }else if(id===2){
      assert.ok(camera.position.z>plan.L/2);
      for(const x of plan.columns)for(const y of [0,7.5])framed(vec(x,y,plan.axis));
    }else{
      const [x,z]=posXZ,feet=walk(x,z);
      assert.ok(Math.abs(heightAt(x,z)+dy-feet-1.64)<.025);
      assert.equal(world.resolveCapsule(x,z,feet).hitTag,null);
      for(const x of [-plan.bay/2,plan.bay/2]){
        for(const y of [.25,4.97])framed(vec(x,y,plan.back+.25));
        const ray=new T.Raycaster(camera.position,vec(x,2.2,plan.back+.25).sub(camera.position).normalize());
        const hit=ray.intersectObject(site,true)[0];
        assert.ok(hit.point.z>plan.back&&hit.point.z<plan.back+.65);
      }
    }
  }
});

test('the four tiled planes meet at one apex and no tower breaks their profile',()=>{
  const shell=site.getObjectByName('Odeion:slopes');
  const {position:p,normal:n}=shell.geometry.attributes;
  assert.equal(p.count,12);
  const hips=new Set();
  for(let i=0;i<p.count;i+=3){
    assert.ok(n.getY(i)>.9);
    const x=p.getX(i),z=p.getZ(i);
    near(Math.abs(x),32.25);
    near(Math.abs(z),35.35);
    hips.add([x,z].join(','));
    near(p.getY(i),0);
    near(p.getY(i+1),0);
    near(p.getX(i+2),0);
    near(p.getY(i+2),14.5);
    near(p.getZ(i+2),0);
  }
  assert.equal(hips.size,4);
  const roof=bounds('Odeion:slopes'),top=new T.Box3().setFromObject(site,true).max.y;
  assert.ok(top>roof.max.y && top<roof.max.y+.21);
  const tiles=site.getObjectByName('Odeion:cover-tiles').geometry.attributes.position;
  for(let i=0;i<tiles.count;i++){
    const y=14.5*(1-Math.max(Math.abs(tiles.getX(i))/32.25,Math.abs(tiles.getZ(i))/35.35));
    const gap=tiles.getY(i)-y;
    assert.ok(gap>-.02&&gap<.26,'cover tile offset '+gap);
  }
});

test('each visible corner has a single exposed face on the fascia, parapet and roof edge',()=>{
  // Two faces at the first hit turn black in the path-traced study.
  // Offset each sample from the diagonal of the triangulated stone.
  function single(mesh,origin,direction,distance){
    const hits=new T.Raycaster(origin,direction).intersectObject(mesh);
    const front=hits.filter(h=>Math.abs(h.distance-distance)<.0001);
    assert.equal(front.length,1,'faces at '+origin.toArray().join(', '));
    near(hits[0].distance,distance);
  }
  const lip=site.getObjectByName('Odeion:antefixes');
  const wall=site.getObjectByName('podium:analemma-buttresses');
  const cap=site.getObjectByName('podium:chamfered-coping');
  const down=vec(0,-1,0);
  for(let i=-19;i<=19;i++){
    const [hit]=new T.Raycaster(vec(i*plan.bay/4,8.08,36),vec(0,0,-1)).intersectObject(site);
    assert.equal(hit.object.name,'Odeion:fascia','exposed joist '+i);
  }
  for(const sx of [-1,1]){
    single(site,vec(40*sx,8.071,33.91),vec(-sx,0,0),40-31.2);
    single(site,vec(40*sx,8.33,33.91),vec(-sx,0,0),40-31.345);
    // Sample each side of the joint between the return and the frieze.
    for(const x of [30.28,30.32])single(site,vec(x*sx,8.071,40),vec(0,0,-1),40-34.3);
    for(const sz of [-1,1]){
      single(wall,vec(40*sx,-.361,37.54*sz),vec(-sx,0,0),40-34.7);
      single(wall,vec(34.52*sx,-.361,40*sz),vec(0,0,-sz),40-37.8);
      single(cap,vec(34.52*sx,1,37.54*sz),down,1-.16);
      single(lip,vec(32.165*sx,10,35.221*sz),down,10-8.985);
    }
  }
});

// The walking sampler builds its own world-space triangle grid at startup.
function at(x,z){
  const point=vec(x,0,z).applyMatrix4(placement);
  const y=walk(point.x,point.z);
  const hit=world.resolveCapsule(point.x,point.z,y).hitTag;
  return {y:y-floor,grade:heightAt(point.x,point.z)-floor,hit};
}

test('the raised terrace meets terrain at both stair feet and no open joint drops a walker',()=>{
  near(floor,odeionLevel(spec,heightAt));
  // Includes the centre line of the western flight. A stone joint there
  // previously exposed a drop to ground level on every other step.
  for(const west of [false,true]){
    const edge=west ? 2.75 : 3.15;
    for(const u of [-edge,-1,0,.1,1,edge]){
      const point=v=>west?at(-v,u):at(u,v);
      const start=west?33:35.8,finish=west?54:69;
      let previous=point(start);
      near(previous.y,-.76);
      for(let v=start+.05;v<=finish;v+=.05){
        const q=point(v);
        assert.ok(Math.abs(q.y-previous.y)<.203,'height jump at '+[west,u,v,q.y,previous.y]);
        assert.equal(q.hit,null);
        previous=q;
      }
      assert.ok(Math.abs(previous.y-previous.grade)<.015);
    }
  }
});

test('the stair walls catch sideways steps and stop at the actual lower newels',()=>{
  for(const side of ['west','south']){
    const west=side==='west';
    const wall=bounds('monument:approach-cheeks-odeion-of-pericles-'+side+'-staircase');
    const end=west ? -wall.min.x : wall.max.z;
    const edge=west ? 3.3 : 3.7;
    for(const s of [-1,1]){
      const point=v=>west ? at(-v,s*(edge-.08)) : at(s*(edge-.08),v);
      for(let v=west?35.6:38.6;v<end-.85;v+=.2){
        assert.equal(point(v).hit,'monument:odeion-stair-wall',side+' at '+v);
      }
      assert.equal(point(end+.45).hit,null);
    }
  }
});

test('columns bear directly on uninterrupted stone with space to pass between all ten bays',()=>{
  const pavement=site.getObjectByName('monument:stepped-crepidoma');
  for(const x of plan.columns){
    for(let i=0;i<20;i++){
      const a=i*Math.PI/10;
      const above=vec(x+.528*Math.sin(a),.2,plan.axis+.528*Math.cos(a));
      const [hit]=new T.Raycaster(above,vec(0,-1,0)).intersectObject(pavement);
      near(hit.point.y,0);
    }
    assert.equal(at(x,plan.axis).hit,'monument:odeion-column');
  }
  for(let i=-5;i<5;i++)for(let z=29.4;z<=35.5;z+=.15){
    const q=at((i+.5)*plan.bay,z);
    assert.equal(q.hit,null,'obstructed bay '+i);
    if(z<34.65)assert.ok(Math.abs(q.y)<.017);
  }
  for(let x=-29.7;x<=29.7;x+=.25){
    const q=at(x,31);
    assert.ok(Math.abs(q.y)<.017);
    assert.equal(q.hit,null);
  }
  for(const s of [-1,1]){
    assert.equal(at(s*30.71,31).hit,'monument:odeion-return');
    assert.equal(at(s*3.075,28.69).hit,'monument:odeion-jamb');
    assert.equal(at(s*12,37.52).hit,'monument:odeion-parapet');
  }
});

test('all eight handles have open rings in front of the door leaves at hand height',()=>{
  for(const door of plan.doors){
    const rot=new T.Matrix4().makeRotationY(door.angle).setPosition(door.x,0,door.z);
    const approach=vec(0,0,-1).transformDirection(rot);
    function front(x,y){
      const from=vec(x,y,1).applyMatrix4(rot);
      return new T.Raycaster(from,approach).intersectObject(site)[0];
    }
    for(const s of [-1,1]){
      const grip=front(s*.346,1.309);
      assert.equal(grip.object.name,'Odeion:bronze');
      assert.ok(grip.distance<.81);
      assert.equal(front(s*.346,1.388).object.name,'Odeion:bronze'); // ring backplate
      const timber=front(s*.346,1.28);
      assert.equal(timber.object.name,'Odeion:boards');
      assert.ok(timber.distance>grip.distance);
      assert.equal(front(s*.346,2).object.name,'Odeion:bronze');
    }
    // The two leaves have a deep reveal at their meeting stiles.
    assert.ok(front(0,1).distance>front(.1,1).distance+.1);
  }
});

test('the completed hall and its original orders remain within the local study budget',()=>{
  let count=0,triangles=0;
  site.traverse(m=>{
    if(!m.isMesh)return;
    count++;
    triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)*(m.isInstancedMesh?m.count:1)/3;
  });
  assert.ok(triangles<120000&&count<80);
});
