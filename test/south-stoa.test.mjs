import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {SHOTS} from '../tools/city-views.mjs';
import {southStoaPlan,southStoaBase,overlapsSouthStoa} from '../src/arch/south-stoa.js';
import {buildSouthStoa} from '../src/world/athens_monuments.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {pebbleFloor} from '../src/arch/greek-dining.js';

const site=MONUMENTS_406BCE.south_stoa_i,p=southStoaPlan(site);
const world=new AthensCollisionWorld();
let hall,walk,houses;
const at=(x,z,y=p.floor)=>hall.localToWorld(new T.Vector3(x,y,z));
const near=(a,b,tol=.0001)=>assert.ok(Math.abs(a-b)<tol,a+' expected '+b);
const obstacle=(x,z)=>{
  const q=at(x,z);
  return world.resolveCapsule(q.x,q.z,q.y).hitTag;
};

before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    hall=buildSouthStoa();
    hall.updateMatrixWorld(true);
    houses=buildAthensNeighborhoods({layoutOnly:true}).houseColliders;
    world.populateNeighborhoodHouses(houses);
    world.populateMonumentsAndProps();
    walk=buildAthensCrowds(null,{monuments:hall},{people:false}).walkableHeightAt;
  }finally{
    for(const [key,value] of Object.entries({fetch,document,Image})){
      if(value===undefined)delete globalThis[key];
      else globalThis[key]=value;
    }
  }
});

test('the 45 Doric and 22 inner supports bear on the platform and leave both aisles open',()=>{
  near(hall.position.y,southStoaBase(site,heightAt));
  const m=new T.Matrix4();
  const inner=hall.getObjectByName('South Stoa I:interior-columns');
  const outer=hall.getObjectByName('South Stoa I:exterior-columns');
  assert.equal(inner.count,22);
  assert.equal(outer.count,45);
  near(p.inner.xs[1]-p.inner.xs[0],3.49);
  near(p.columns[1][0]-p.columns[0][0],1.745);
  assert.ok(p.inner.height>p.exterior.height);
  for(const row of [inner,outer]){
    let last;
    row.geometry.computeBoundingBox();
    near(row.geometry.boundingBox.min.y,0);
    near(row.geometry.boundingBox.max.y,row===inner?p.inner.height:p.exterior.height);
    for(let i=0;i<row.count;i++){
      row.getMatrixAt(i,m);
      const {x,y,z}=new T.Vector3().setFromMatrixPosition(m);
      near(y,row===inner?p.floor:.30);
      assert.equal(obstacle(x,z),'monument:south_stoa_i-column');
      if(i)assert.equal(obstacle((x+last)/2,z),null);
      last=x;
    }
  }
  for(const z of [0,4.5])for(let x=-38;x<=38;x+=.25){
    assert.equal(obstacle(x,z),null);
    const q=at(x,z);
    near(walk(q.x,q.z),q.y,.01);
  }
});

test('fifteen dining rooms face north and the eighth opens through its east anteroom',()=>{
  const main=p.rooms.filter(r=>r.number),ante=p.rooms.find(r=>!r.number);
  assert.equal(main.length,15);
  near(ante.west-ante.east,1.455);
  assert.ok(at(ante.x,0).x>at(main[7].x,0).x);
  for(const r of main){
    near(r.west-r.east,r.number<=6?4.86:4.71);
    assert.equal(obstacle(r.x,r.south-.1),'monument:south_stoa_i-wall');
    if(r.number!==8)near(r.x-r.door,.30);
  }
  const straight=p.rooms.filter(r=>r.door!==undefined);
  assert.equal(straight.length,15);
  for(const r of straight){
    const direction=new T.Vector3(0,0,-1).transformDirection(hall.matrixWorld);
    const ray=new T.Raycaster(at(r.door,0,1.95),direction);
    assert.ok(ray.intersectObject(hall)[0].distance>6.9);
    for(let z=.45;z>=-4.6;z-=.1){
      const q=at(r.door,z);
      assert.equal(obstacle(r.door,z),null);
      near(walk(q.x,q.z),q.y,.07);
    }
  }
  assert.equal(obstacle(main[7].x,-1.9),'monument:south_stoa_i-wall');
  for(let x=ante.x;x<=main[7].x;x+=.08)assert.equal(obstacle(x,ante.sideDoor),null);
});

test('room V has a five-centimetre border, an open drain path and seven couches',()=>{
  const r=p.rooms[4];
  const q=at(r.door,r.north-.39),edge=at(r.east+.39,r.north-.39),middle=at(r.x,(r.south+r.north)/2);
  near(walk(q.x,q.z),q.y,.01);
  near(walk(middle.x,middle.z),middle.y,.01);
  assert.equal(obstacle(r.x,(r.south+r.north)/2),null);
  const floor=hall.getObjectByName('South Stoa I:pebble');
  assert.ok(floor.material.bumpMap&&floor.material.map?.isDataTexture);
  const ray=new T.Raycaster(edge.clone().add(new T.Vector3(0,1,0)),new T.Vector3(0,-1,0));
  near(ray.intersectObject(floor)[0].distance,.95);
  assert.equal(p.couches.length,7);
  const blockers=[...new Set([...world.grid.values()].flat())].filter(o=>o.tag==='monument:south_stoa_i-couch');
  assert.equal(blockers.length,7);
  for(const b of p.couches){
    const q=at(b.x,b.z);
    assert.ok(blockers.some(o=>Math.hypot(o.cx-q.x,o.cz-q.z)<.0001));
    assert.ok(obstacle(b.x,b.z));
  }
});

test('Room V contacts darken indirect light at the furniture while preserving the centre aisle',()=>{
  const border=hall.getObjectByName('South Stoa I:pebble');
  const cement=hall.getObjectByName('South Stoa I:pavement');
  const gl=createGLFinishes({pbr:null});
  const {aoMap:map,aoMapIntensity:strength}=gl.convert(cement.material,cement);
  assert.equal(map,gl.convert(border.material,border).aoMap);
  assert.equal(map.channel,1);
  assert.equal(map.format,T.RedFormat);
  assert.equal(pebbleFloor().aoMap,null);
  assert.equal(border.material.bumpMap,pebbleFloor().bumpMap);
  assert.equal(hall.getObjectByName('monument:stepped-crepidoma').material.aoMap,null);
  const {width,height,data}=map.image;
  assert.ok(width*height<=256*256);
  function light(x,z){
    const ray=new T.Raycaster(at(x,z,1),new T.Vector3(0,-1,0));
    const {uv1:uv}=ray.intersectObjects([border,cement])[0];
    return 1-strength*(1-data[Math.floor(uv.y*height)*width+Math.floor(uv.x*width)]/255);
  }
  const r=p.rooms[4];
  near(light(r.x,(r.south+r.north)/2),1);
  near(light(r.door,r.north-.33),1);
  for(const t of p.tables){
    const middle=light(t.x,t.z);
    assert.ok(middle>.74&&middle<.81);
    const c=Math.cos(t.angle),s=Math.sin(t.angle);
    for(const [u,v] of [[.26,-.136],[-.26,-.136],[0,.136]]){
      const contact=light(t.x+c*u+s*v,t.z+c*v-s*u);
      assert.ok(contact>.48&&contact<middle-.15);
    }
  }
  for(const f of p.couches)assert.ok(light(f.x,f.z)<.62);
  assert.ok(data.every(v=>1-strength*(1-v/255)>.49));
  gl.dispose();
});

test('east return clears the fountain and the square connects to the raised platform',()=>{
  // Midpoint of the two east vertices of way/383426709, including
  // the inward offset of the visible return from the outer footing.
  const east=at(-site.W/2,0);
  near(east.x,-266.79,.05);
  near(east.z,-282.855,.05);
  // The nearest fountain corner must be outside the full stepped base.
  const {enu:[x,z],W,D,bearingDeg}=MONUMENTS_406BCE.se_fountain_house;
  const angle=(180-bearingDeg)*Math.PI/180;
  for(const i of [-1,1])for(const j of [-1,1]){
    const u=i*W/2,v=j*D/2,c=Math.cos(angle),s=Math.sin(angle);
    const local=hall.worldToLocal(new T.Vector3(x+c*u+s*v,0,z-s*u+c*v));
    assert.ok(local.x<-site.W/2-1.36);
  }
  for(const x of [-37.51,-18.9,.873,4.46,21,38.39]){
    let previous=at(x,5).y;
    for(let z=5;z<=26;z+=.05){
      const q=at(x,z),y=walk(q.x,q.z);
      assert.ok(Math.abs(previous-y)<.21,'step discontinuity at '+[x,z]);
      previous=y;
    }
    const q=at(x,26);
    near(previous,heightAt(q.x,q.z),.03);
  }
});

test('all bases and interlocking joints remain supported on the five stone courses',()=>{
  const platform=hall.getObjectByName('monument:stepped-crepidoma');
  const down=new T.Vector3(0,-1,0);
  function top(x,z){
    const ray=new T.Raycaster(at(x,z,1),down);
    return 1-ray.intersectObject(platform)[0].distance;
  }
  for(const [x,z] of p.columns)near(top(x,z),.30);
  for(const x of p.inner.xs)near(top(x,p.inner.z),p.floor);
  for(let level=0;level<5;level++){
    for(let i=-22;i<22;i++){
      const x=(i+(level%2===0 ? .5 : 0))*1.745,z=p.D/2+level*.34-.149;
      const q=at(x,z,.30-level*.19),surface=top(x,z);
      near(surface,.30-level*.19-.0035);
      // A cached ankle sample may come from either edge of a joint.
      near(walk(q.x,q.z),hall.position.y+surface,.0036);
    }
  }
});

test('the long descent has level landings and no coplanar faces down the exposed return',()=>{
  let cheeks,steps;
  hall.traverse(m=>{
    if(m.name.startsWith('monument:approach-cheeks-south-stoa'))cheeks=m;
    if(m.name.startsWith('monument:approach-stairs-south-stoa'))steps=m;
  });
  const edge=site.D/2+1.36;
  const across=new T.Vector3(1,0,0).transformDirection(hall.matrixWorld);
  for(let j=0;j<15;j++){
    const z=edge+Math.floor(j/10)*3.4+.30*(j%10),top=-.65-j*.19;
    for(const offset of [.026,.271]){
      const r=new T.Raycaster(at(-43,z+offset,top-.46),across);
      assert.equal(r.intersectObject(cheeks).length,1,'exposed face '+j+' at '+offset);
    }
  }
  for(const j of [9,19,29]){
    const z=edge+Math.floor(j/10)*3.4+2.7;
    for(const delta of [.09,.36,.68,.81]){
      const down=new T.Raycaster(at(30,z+delta,0),new T.Vector3(0,-1,0));
      near(down.intersectObject(steps)[0].distance,.65+.19*(delta>.7?j+1:j));
    }
  }
});

test('each sill spans an open central drain with timber supports on both sides',()=>{
  const beams=hall.getObjectByName('South Stoa I:lintels');
  const posts=hall.getObjectByName('South Stoa I:boards');
  const dir=new T.Vector3(0,0,-1).transformDirection(hall.matrixWorld);
  for(const door of p.doors.filter(d=>!d.across)){
    const cast=(dx,h)=>{
      const ray=new T.Raycaster(at(door.x+dx,door.z+.32,p.floor+h),dir,0,.65);
      return ray.intersectObjects([beams,posts]).length;
    };
    assert.ok(door.drain>=.15&&door.drain<=.36);
    for(const side of [-1,1]){
      assert.equal(cast(side*(door.drain/2-.008),.016),0);
      assert.ok(cast(side*(door.drain/2+.008),.016)>0);
    }
    assert.ok(cast(0,.052)>0);
  }
});

test('the hearth is set into the clay of Room X and the shallow hollow is confined to Room I',()=>{
  const clay=hall.getObjectByName('South Stoa I:clay');
  const ash=hall.getObjectByName('South Stoa I:ash');
  const jar=hall.getObjectByName('South Stoa I:pottery');
  assert.deepEqual(p.hearths.map(h=>h.room),[1,10]);
  for(const h of p.hearths){
    const q=at(h.x,h.z);
    const ray=new T.Raycaster(at(h.x,h.z,p.floor+.5),new T.Vector3(0,-1,0));
    const middle=ray.intersectObjects([clay,jar,ash])[0];
    assert.equal(middle.object,h.room===10?ash:clay);
    assert.ok(middle.distance>.5&&middle.distance<.519);
    assert.ok(Math.abs(walk(q.x,q.z)-q.y)<.019);
    ray.ray.origin.copy(at(h.x+.185,h.z,p.floor+.5));
    assert.equal(ray.intersectObjects([clay,jar,ash])[0].object,h.room===10?jar:clay);
  }
});

test('cup tables, service stands and couch legs meet the correct floor and leave the route open',()=>{
  const timber=hall.getObjectByName('South Stoa I:bench:boards').geometry.attributes.position;
  function foot(x,z,y,radius){
    const q=at(x,z,y);
    near(walk(q.x,q.z),q.y,.004);
    for(let i=0;i<timber.count;i++){
      if(Math.abs(timber.getY(i)-y)<.0001&&Math.hypot(timber.getX(i)-x,timber.getZ(i)-z)<radius)return;
    }
    assert.fail('missing leg at '+[x,z,y]);
  }
  for(const f of [...p.tables,...p.couches,...p.stands]){
    const c=Math.cos(f.angle),s=Math.sin(f.angle);
    const leg=(x,z,y=p.floor)=>foot(f.x+c*x+s*z,f.z+c*z-s*x,y,.057);
    if(p.tables.includes(f)){
      leg(.26,-.136);leg(-.26,-.136);leg(0,.136);
      assert.equal(obstacle(f.x,f.z),'monument:south_stoa_i-table');
    }else if(p.stands.includes(f)){
      for(const x of [-.59,.59])for(const z of [-.237,.237])leg(x,z);
      assert.equal(obstacle(f.x,f.z),'monument:south_stoa_i-stand');
    }else{
      for(const x of [-.775,.775])for(const z of [-.233,.233])
        leg(x*f.width/1.67,z*f.depth/.596,p.floor+.05);
    }
  }
});

test('the stoa, rooms and downhill steps stay clear of procedural house walls and eaves',()=>{
  assert.ok(houses.length>5000);
  for(const h of houses)assert.equal(overlapsSouthStoa(h.cx,h.cz,h.rotY,h.halfW,h.halfD),false);
  for(const id of [38,40]){
    const {posXZ:[x,z],dy,targetXZ:[u,v],tdy}=SHOTS.find(s=>s.id===id);
    const foot=walk(x,z),eye=new T.Vector3(x,heightAt(x,z)+dy,z);
    assert.equal(world.resolveCapsule(x,z,foot).hitTag,null);
    assert.ok(eye.y-foot>1.58&&eye.y-foot<1.71);
    const dir=new T.Vector3(u,heightAt(u,v)+tdy,v).sub(eye).normalize();
    const hit=new T.Raycaster(eye,dir).intersectObject(hall)[0];
    assert.ok(hit&&hit.distance>1.5,'camera obstruction at '+id);
  }
});
