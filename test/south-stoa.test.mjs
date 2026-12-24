import {deskPlan,messPlan} from '../src/arch/south-stoa-life.js';
import {southPosts} from '../src/living/south-posts.js';
import {toFaces} from '../src/world/south-ground-patch.js';
import {southFrames,terraceLocal,terraceWorld,terraceEdges,openness} from '../src/world/south-terraces.js';
import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {ShaderLib} from 'three';
import {brushwork,offerings} from '../src/living/offerings.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {SHOTS} from '../tools/city-views.mjs';
import {southStoaPlan,southStoaBase,overlapsSouthStoa} from '../src/arch/south-stoa.js';
import {buildSouthStoa} from '../src/world/athens_monuments.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {pebbleFloor,pitcher} from '../src/arch/greek-dining.js';
import {MeshBuilder} from '../src/arch/geom.js';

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
      const desk=row===inner&&deskPlan(p).some(d=>Math.abs(d.x-(x+last)/2)<.1);
      if(i)assert.equal(obstacle((x+last)/2,z),desk?'monument:south_stoa_i-desk':null);
      last=x;
    }
  }
  for(const z of [0,4.5])for(let x=-38;x<=38;x+=.25){
    assert.equal(obstacle(x,z),null);
    const q=at(x,z);
    near(walk(q.x,q.z),q.y,.01);
  }
});

test('two more rooms hold seven couches each, and every fitting keeps off the way in',()=>{
  for(const m of messPlan(p)){
    assert.equal(m.couches.length,7);
    for(const c of m.couches){
      const turned=Math.abs(Math.cos(c.angle))<.5,a=(turned?c.depth:c.width)/2,b=(turned?c.width:c.depth)/2;
      assert.ok(c.x-a>=m.room.east-.001&&c.x+a<=m.room.west+.001&&c.z-b>=m.room.south-.001&&c.z+b<=m.room.north+.001,'a couch stands in the wall');
      for(const o of m.couches)if(o!==c)assert.ok(Math.hypot(o.x-c.x,o.z-c.z)>.78);
      assert.ok(obstacle(c.x,c.z));
    }
  }
  for(const d of deskPlan(p))assert.equal(obstacle(d.x,d.z),'monument:south_stoa_i-desk');
});

test('everyone posted on the south side stands clear, on the walked level, and the drawn soil keeps to its side of each wall',()=>{
  for(const post of southPosts())for(const q of post.people){
    const hit=world.resolveCapsule(q.x,q.z,q.y,.2);
    assert.ok(!hit.hitTag||q.act==='sit'&&hit.hitTag==='prop:stoa-goods',post.when+' '+q.act+' meets '+hit.hitTag+' at '+[q.x,q.z]);
    const inside=q.y===southFrames.stoa.level+p.floor;
    near(q.y,inside?walk(q.x,q.z):heightAt(q.x,q.z),.12);
  }
  for(const f of [southFrames.fountain,southFrames.mint])for(let u=-f.w+.8;u<f.w-.8;u+=.37)for(const over of [-.3,.1,.4]){
    const [x,z]=toFaces(...terraceWorld(f,u,f.d+over)),v=terraceLocal(f,x,z)[1]-f.d;
    assert.ok(v>.019&&v<.021||v<-.31,'soil corner in a front wall: '+v);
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
  assert.notEqual(hall.getObjectByName('monument:stepped-crepidoma').material.aoMap,map);
  assert.equal(hall.getObjectByName('South Stoa I:exterior-columns').material.aoMap,null);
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

test('both column rows, wall returns and serving stands contact the portico without blocking doorways',()=>{
  const platform=hall.getObjectByName('monument:stepped-crepidoma');
  const gl=createGLFinishes({pbr:null});
  const map=gl.convert(platform.material,platform).aoMap;
  assert.equal(map.channel,1);
  assert.equal(map.format,T.RedFormat);
  const {width,height,data}=map.image;
  assert.ok(width*height<=524288);
  function light(x,z){
    const ray=new T.Raycaster(at(x,z,1),new T.Vector3(0,-1,0));
    const {uv1}=ray.intersectObject(platform)[0];
    return data[Math.floor(uv1.y*height)*width+Math.floor(uv1.x*width)]/255;
  }
  for(const x of p.inner.xs){
    assert.ok(light(x,p.inner.z+.30)<.85);
    near(light(x,p.inner.z-1.4),1);
  }
  for(const [x,z] of p.columns)assert.ok(light(x,z-.28)<.75);
  const front=p.rooms[0].north+.41;
  assert.ok(light(0,front+.04)<.7);
  for(const r of p.rooms)if(r.number&&r.door!=null)
    assert.ok(light(r.door,front+.08)>.94);
  for(const s of p.stands.filter(s=>s.z>front)){
    const top=light(s.x,s.z);
    assert.ok(top<.85);
    assert.ok(light(s.x-.59,s.z+.237)<top);
  }
  near(light(0,p.D/2+.17),1);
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
      // Where the retaining course stands, nobody can walk off the edge.
      if(Math.abs(z-southFrames.stoa.edge)<.06&&previous-y>.3){assert.equal(world.resolveCapsule(q.x,q.z,previous).hitTag,'terrace-wall');previous=y;continue}
      assert.ok(Math.abs(previous-y)<(Math.abs(z-southFrames.stoa.edge)<.06?.301:.21),'step discontinuity at '+[x,z]);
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
    // The courses below the first are bedded in the court.
    const buried=level>0;
    for(let i=-22;i<22;i++){
      const x=(i+(level%2===0 ? .5 : 0))*1.745,z=p.D/2+level*.34-.149;
      const q=at(x,z,.30-level*.19),surface=top(x,z);
      near(surface,.30-level*.19-.0035);
      // A cached ankle sample may come from either edge of a joint.
      near(walk(q.x,q.z),hall.position.y+(buried?.11:surface),buried?.03:.0036);
    }
  }
});

test('one level floor and court with the bank held behind the walls, as in Thompson, fig. 2',()=>{
  const grade=(u,v)=>{const q=at(u,v);return heightAt(q.x,q.z)-hall.position.y-.30};
  // Level with the stylobate, one riser down, along the whole front.
  for(let u=-41;u<=36;u+=1.1)for(const v of [8.2,10,12,14.2,17])if(v<12.5||openness(southFrames.stoa,u)===0)near(grade(u,v),-.19,.001);
  // The road stood above the floor in the east, and the earth against the rear
  // wall climbs steadily towards it. Our hill lies lower in the west.
  assert.ok(grade(-39,-10)>4.3&&grade(-39,-10)<5.3);
  for(let u=-38;u<=36;u+=2)assert.ok(grade(u,-7.6)<grade(u-2,-7.6)+.05);
  assert.ok(grade(39,-10)>-.8);
  let flights=0;hall.traverse(m=>{if(/approach-(stairs|cheeks)/.test(m.name))flights++});
  assert.equal(flights,0);
  // Nobody walks through the retaining wall between the two courts, and the
  // road cannot be left over the roof.
  assert.equal(obstacle(-41.75,9),'terrace-wall');
  const road=at(-30,-7.7),q=world.resolveCapsule(road.x,road.z,heightAt(road.x,road.z));
  assert.match(q.hitTag??'',/south_stoa_i/);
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

test('the mixing stand vessels have open mouths, deep interiors and flush slip bands',()=>{
  const s=p.stands.find(f=>f.setting==='mixing'&&f.angle===0);
  const top=p.floor+s.height;
  const clay=hall.getObjectByName('South Stoa I:bench:clay');
  const slip=hall.getObjectByName('South Stoa I:bench:slip');
  function down(x,z){
    const ray=new T.Raycaster(at(s.x+x,s.z+z,top+.5),new T.Vector3(0,-1,0));
    return .5-ray.intersectObjects([clay,slip])[0].distance;
  }
  near(down(.358,-.072),.067);
  near(down(-.184,0),.099);
  assert.ok(down(.358-.084,-.072)>.36);
  assert.ok(down(.358,-.072+.084)<.30);
  const toward=new T.Vector3(0,0,-1).transformDirection(hall.matrixWorld);
  for(const [x,z,ys] of [[.358,-.072,[.197,.215]],[-.184,0,[.264,.271,.281,.288]]]){
    function face(y){
      const ray=new T.Raycaster(at(s.x+x+.003,s.z+z+.31,top+y),toward,0,.225);
      const hits=ray.intersectObjects([clay,slip]);
      assert.equal(hits.length,1,'one continuous surface at '+y);
      return hits[0];
    }
    for(const y of ys){
      const below=face(y-.0001),above=face(y+.0001);
      assert.notEqual(below.object,above.object);
      near(below.distance,above.distance,.0002);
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

test('near-field wall shading follows partitions, door leaves and ceiling without staining the street face',()=>{
  const wall=hall.getObjectByName('South Stoa I:plaster'),gl=createGLFinishes({pbr:null});
  const map=gl.convert(wall.material,wall).aoMap;
  assert.ok(map&&map.channel===1);
  const {width,height,data}=map.image;
  const r=p.rooms[4],mid=.5*(r.north+r.south);
  function sky(x,z,y,dx,dz){
    const ray=new T.Raycaster(at(x,z,p.floor+y),
      new T.Vector3(dx,0,dz).transformDirection(hall.matrixWorld));
    const {uv1}=ray.intersectObject(wall)[0];
    return data[Math.floor(uv1.x*width)+width*Math.floor(uv1.y*height)]/255;
  }
  const back=sky(r.x,mid,2,0,-1);
  assert.ok(back>.82&&back<1);
  assert.ok(sky(r.x,mid,4.3,0,-1)<back-.2);
  assert.ok(sky(r.west-.04,mid,2,0,-1)<back-.2);
  assert.ok(sky(r.x,r.south+.04,2,1,0)<back-.2);
  assert.ok(sky(r.door+.70,mid,1.3,0,1)<back-.2);
  near(sky(r.x,-p.D/2-1,2,0,1),1);
  near(sky(r.west-.5,0,2,0,-1),1);
  gl.dispose();
});

test('the stone footing and plaster meet flush and carry continuous shade into Room V corners',()=>{
  const walls=['poros','plaster'].map(k=>hall.getObjectByName('South Stoa I:'+k));
  assert.equal(walls[0].material.aoMap,walls[1].material.aoMap);
  const {east,west,south,x}=p.rooms[4];
  function hit(u,v,y,dx,dz){
    const ray=new T.Raycaster(at(u,v,y),new T.Vector3(dx,0,dz).transformDirection(hall.matrixWorld));
    const h=ray.intersectObjects(walls)[0];
    near(h.distance,1);
    near(h.face.normal.y,0);
    return h;
  }
  for(const u of [x,east+.04,west-.04]){
    const stone=hit(u,south+1,.879,0,-1);
    const lime=hit(u,south+1,.881,0,-1);
    assert.equal(stone.object,walls[0]);
    assert.equal(lime.object,walls[1]);
    near(stone.uv1.x,lime.uv1.x);
    near(stone.uv1.y,lime.uv1.y,.05/walls[0].material.aoMap.image.height);
  }
  hit(east+1,south+.001,1,-1,0);
  hit(west-1,south+.001,1,1,0);
});

test('the raised border maps both pebble axes onto each exposed edge',()=>{
  const {index,attributes:{uv}}=hall.getObjectByName('South Stoa I:pebble').geometry;
  for(let i=0;i<index.count;i+=3){
    const [a,b,c]=index.array.subarray(i,i+3);
    const area=(uv.getX(b)-uv.getX(a))*(uv.getY(c)-uv.getY(a))-
      (uv.getY(b)-uv.getY(a))*(uv.getX(c)-uv.getX(a));
    assert.ok(Math.abs(area)>1e-8);
  }
});

test('woven covers lie on the bedding and nothing pokes through them',()=>{
  const linen=hall.getObjectByName('South Stoa I:bench:linen');
  const covers=hall.getObjectByName('South Stoa I:bench:covers'),pos=covers.geometry.attributes.position;
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  let checked=0;
  for(let i=0;i<pos.count;i+=23){
    if(pos.getY(i)<p.floor+.555)continue;
    ray.ray.origin.copy(at(pos.getX(i),pos.getZ(i),pos.getY(i)+.02));
    const bed=ray.intersectObject(linen)[0];
    if(!bed)continue;
    assert.ok(bed.distance>=.0199,'mattress pokes through cover');
    assert.ok(bed.distance<.07,'cover is suspended above mattress');
    checked++;
  }
  assert.ok(checked>60);
});

test('service vessels carry their painted bands onto the wheel seam in the live finish',()=>{
  const clay=hall.getObjectByName('South Stoa I:bench:clay');
  const gl=createGLFinishes({textures:{plaster:new T.Texture()}});
  const finish=gl.convert(clay.material,clay);
  const {vertexShader,fragmentShader}=ShaderLib.standard;
  const shader={vertexShader,fragmentShader,uniforms:{}};
  finish.onBeforeCompile(shader);
  assert.equal(shader.uniforms.afChart.value,brushwork());
  const {position,uv}=clay.geometry.attributes;
  // Each painted ring ends at the same position as it began, with
  // different U values at the seam. Only the two mixing bowls use ink.
  const rings=[0,0];
  for(let i=0;i<position.count;i++){
    if(uv.getX(i)!==0)continue;
    const slot=Math.floor(uv.getY(i)*offerings.length);
    assert.ok(slot===0||slot===3);
    rings[slot===0?0:1]++;
    assert.equal(uv.getX(i+64),1);
    near(uv.getY(i+64),uv.getY(i));
    const a=new T.Vector3().fromBufferAttribute(position,i);
    const b=new T.Vector3().fromBufferAttribute(position,i+64);
    assert.ok(a.distanceTo(b)<.0001);
  }
  assert.deepEqual(rings,[9,9]);
  gl.dispose();
});

test('the service linen follows the edge of the boards and the large foot shades the wood',()=>{
  const stand=p.stands.find(s=>s.setting==='mixing'&&s.angle===0);
  const boards=hall.getObjectByName('South Stoa I:bench:boards');
  const linen=hall.getObjectByName('South Stoa I:bench:linen');
  const top=p.floor+stand.height;
  const ray=new T.Raycaster();
  const local=(x,y,z)=>at(stand.x+x,stand.z+z,top+y);
  for(const z of [-.18,.09,.30]){
    ray.set(local(-.572,.15,z),new T.Vector3(0,-1,0));
    const gap=ray.intersectObject(boards)[0].distance-ray.intersectObject(linen)[0].distance;
    assert.ok(gap>.001&&gap<.008);
  }
  ray.set(local(-.572,-.194,.55),new T.Vector3(0,0,-1).transformDirection(hall.matrixWorld));
  const hem=ray.intersectObject(linen)[0];
  assert.ok(hem&&hem.distance>.17&&hem.distance<.22);
  const {width,height,data}=boards.material.aoMap.image;
  function light(x,z){
    ray.set(local(x,.06,z),new T.Vector3(0,-1,0));
    const {uv1}=ray.intersectObject(boards)[0];
    return data[Math.floor(uv1.x*width)+width*Math.floor(uv1.y*height)];
  }
  assert.ok(light(-.184,.031)<95);
  assert.ok(light(.576,.199)>240);
});

test('the pitcher’s neck is tangent to its mouth and both handle ends lie within the wall',()=>{
  const clay=new MeshBuilder(),slip=new MeshBuilder();
  pitcher({clay,slip},0,0,0);
  const material=new T.MeshBasicMaterial({side:T.DoubleSide});
  const parts=[clay,slip].map(b=>new T.Mesh(b.geometry(),material));
  const seams=new Map(),edges=new Map();
  for(const {geometry:g} of parts){
    const {position,normal}=g.attributes,key=[];
    for(let j=0;j<position.count;j++){
      const p=new T.Vector3().fromBufferAttribute(position,j);
      const n=new T.Vector3().fromBufferAttribute(normal,j);
      const id=p.toArray().map(u=>Math.round(u*1e6)).join(',');
      if(seams.has(id)&&p.y>.17)assert.ok(seams.get(id).n.dot(n)>.999,'continuous glaze at '+id);
      seams.set(id,{p,n});
      key.push(id);
    }
    const index=g.index.array;
    for(let j=0;j<index.length;j++){
      const a=key[index[j]],b=key[index[j%3===2?j-2:j+1]];
      const edge=a<b?a+' '+b:b+' '+a;
      if(edges.has(edge))edges.delete(edge);else edges.set(edge,a);
    }
  }
  // Once the shell is welded, only the two handle rings have open edges.
  assert.equal(edges.size,18);
  for(const a of edges.values()){
    const {p}=seams.get(a);
    const r=Math.hypot(p.x,p.z),d=new T.Vector3(p.x,0,p.z).normalize();
    const ray=new T.Raycaster(new T.Vector3(0,p.y,0),d,0,r-.0005);
    const hits=ray.intersectObjects(parts);
    assert.equal(hits.length,1,'handle end must pass the inner wall and stop before the outside');
  }
});

test('the morning shadow reaches the exterior of the dining room wall at its west corner',()=>{
  const wall=hall.getObjectByName('South Stoa I:plaster');
  const gl=createGLFinishes({pbr:null});
  const material=gl.convert(wall.material,wall);
  assert.equal(material.side,T.FrontSide);
  assert.equal(material.shadowSide,T.DoubleSide);
  const shadow=new T.Mesh(wall.geometry,new T.MeshBasicMaterial({side:material.shadowSide}));
  shadow.matrixAutoUpdate=false;
  shadow.matrixWorld.copy(wall.matrixWorld);
  const {west,south}=p.rooms[4];
  // The edge of the rear wall in v040. Casting from the sun should
  // meet the outside of that wall before the thin inner return.
  const sun=new T.Vector3(.447069,.838012,.312833).normalize();
  const origin=at(west-.001,south+.016,1).addScaledVector(sun,3);
  const hits=new T.Raycaster(origin,sun.negate(),0,3).intersectObject(shadow);
  assert.equal(hits.length,2);
  assert.ok(hits[1].distance-hits[0].distance>1.9);
  gl.dispose();
});

test('dining table contacts follow the cups and jugs and stay off the vertical rim',()=>{
  const boards=hall.getObjectByName('South Stoa I:bench:boards');
  const gl=createGLFinishes();
  const map=gl.convert(boards.material,boards).aoMap;
  assert.equal(map.channel,1);
  const {data,width,height}=map.image;
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  for(const t of p.tables){
    const c=Math.cos(t.angle),s=Math.sin(t.angle);
    const light=(x,z)=>{
      ray.ray.origin.copy(at(t.x+c*x+s*z,t.z-s*x+c*z,p.floor+t.height+.04));
      const hit=ray.intersectObject(boards)[0];
      near(hit.distance,.04);
      return data[Math.floor(hit.uv1.x*width)+width*Math.floor(hit.uv1.y*height)];
    };
    assert.ok(light(-.127,.028)<95);
    assert.ok(t.jug?light(.154,-.028)<95:light(.154,-.028)>240);
    assert.ok(light(-.28,-.15)>240);
  }
  const {normal,uv1}=boards.geometry.attributes;
  for(let i=0;i<normal.count;i++){
    if(normal.getY(i)<.5)assert.equal(uv1.getY(i),0);
  }
  gl.dispose();
});

test('dining cushions shade the bedding at the head and leave the bare couch untouched',()=>{
  const linen=hall.getObjectByName('South Stoa I:bench:linen');
  const gl=createGLFinishes();
  const map=gl.convert(linen.material,linen).aoMap;
  const {width,height,data}=map.image;
  assert.equal(map.channel,1);
  assert.equal(data[0],255);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  for(const [i,bed] of p.couches.entries()){
    const sample=(x,z)=>{
      const c=Math.cos(bed.angle),s=Math.sin(bed.angle);
      ray.ray.origin.copy(at(bed.x+c*x+s*z,bed.z-s*x+c*z,p.floor+1));
      const hits=ray.intersectObject(linen);
      const top=hits.find(h=>h.distance>.37&&h.distance<.44);
      const {uv1}=top;
      assert.ok(!hits.some(h=>h.distance<.32&&h.uv1.y>0));
      return data[Math.floor(uv1.x*width)+Math.floor(uv1.y*height)*width];
    };
    assert.ok(i===4?sample(.65,.001)===255:sample(.65,.001)<120);
    assert.equal(sample(.175,.06),255);
  }
  const uv=linen.geometry.attributes.uv1;
  assert.ok(uv.array.every(v=>v>=0&&v<1));
  gl.dispose();
});

test('Room V guest belongings and supper stay on the wall and tables, leaving the central cement clear',()=>{
  const kit=hall.getObjectByName('South Stoa I:bench:supper');
  const {position,color}=kit.geometry.attributes;
  const r=p.rooms.find(r=>r.number===5);
  assert.equal(kit.userData.walkable,false);
  assert.equal(kit.castShadow,false);
  assert.equal(kit.material.vertexColors,true);
  assert.equal(position.count,color.count);
  assert.ok(color.array.every(v=>v>=0&&v<=1));
  assert.ok(kit.geometry.index.count/3<9000);
  const tableHits=new Set();
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),y=position.getY(i)-p.floor;
    assert.ok(x>r.east&&x<r.west&&z>r.south&&z<r.north);
    if(z-r.south<.27||Math.min(x-r.east,r.west-x)<.01)continue;
    const support=p.tables.find(t=>{
      const c=Math.cos(t.angle),s=Math.sin(t.angle),dx=x-t.x,dz=z-t.z;
      return Math.abs(dx*c-dz*s)<t.width/2&&Math.abs(dx*s+dz*c)<t.depth/2;
    });
    assert.ok(support,'unsupported food at '+[x,z]);
    assert.ok(y>=support.height-1e-5);
    tableHits.add(support);
  }
  assert.equal(tableHits.size,p.tables.length);
});

test('wine sits within the cups and plate feet shade the same timber they touch',()=>{
  const kit=hall.getObjectByName('South Stoa I:bench:supper');
  const boards=hall.getObjectByName('South Stoa I:bench:boards');
  const slip=hall.getObjectByName('South Stoa I:bench:slip');
  const {width,height,data}=boards.material.aoMap.image;
  const dir=new T.Vector3(0,-1,0);
  for(const [i,t] of p.tables.entries()){
    const c=Math.cos(t.angle),s=Math.sin(t.angle);
    const above=(x,z,dy)=>at(t.x+c*x+s*z,t.z-s*x+c*z,p.floor+t.height+dy);
    const ray=new T.Raycaster(above(-.127,.028,.15),dir,0,.15);
    const wine=ray.intersectObject(kit)[0];
    if(i===2)assert.ok(!wine);
    else {
      const base=ray.intersectObject(slip)[0];
      assert.ok(wine.distance<base.distance&&wine.distance>.15-.093*.94);
    }
    if(!t.jug){
      ray.ray.origin.copy(above(.225,.089,.18));
      ray.far=.19;
      const [board]=ray.intersectObject(boards);
      const [plate]=ray.intersectObject(slip);
      near(board.distance,.18);
      near(board.distance-plate.distance,.021);
      assert.ok(data[Math.floor(board.uv1.x*width)+width*Math.floor(board.uv1.y*height)]<95);
      assert.ok(ray.intersectObject(kit)[0].distance<plate.distance);
    }
  }
});

test('doorway shade turns away from the opening across both levels and never blocks the visitor',()=>{
  const shade=hall.getObjectByName('South Stoa I:bench:shade');
  const {width,height,data}=shade.material.map.image;
  assert.equal(shade.material.depthWrite,false);
  assert.equal(shade.castShadow,false);
  assert.equal(shade.userData.walkable,false);
  const r=p.rooms[4];
  function opacity(x,z,raised){
    const ray=new T.Raycaster(at(x,z,p.floor+1),new T.Vector3(0,-1,0));
    const hit=ray.intersectObject(shade)[0];
    near(hit.distance,raised?.9494:.9994);
    return data[4*(Math.floor(hit.uv.x*width)+width*Math.floor(hit.uv.y*height))+3];
  }
  assert.equal(opacity(r.x,(r.north+r.south)/2,false),0);
  assert.equal(opacity(r.door,r.north-.25,false),0);
  for(const t of p.tables)assert.ok(opacity(t.x,t.z,false)>15);
  for(const f of p.couches)assert.ok(opacity(f.x,f.z,true)>30);
  const t=p.tables[1];
  assert.ok(opacity(t.x,t.z-.19,false)>opacity(t.x,t.z+.19,false));
});

test('the dining wall has a second limewash projection in the live renderer',()=>{
  const wall=hall.getObjectByName('South Stoa I:plaster');
  const gl=createGLFinishes({textures:{plaster:new T.Texture()}});
  const material=gl.convert(wall.material,wall);
  const shader={...ShaderLib.standard,uniforms:{}};
  material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.afChart?.value,material.aoMap);
  assert.match(shader.fragmentShader,/#define AF_HOUSE_WASH/);
  gl.dispose();
});

test('the public aisle retains full-width clear sills and daylight between shaded column bases',()=>{
  const shade=hall.getObjectByName('South Stoa I:bench:shade');
  const {width,height,data}=shade.material.map.image;
  const front=p.rooms[0].north+.41;
  function loss(x,z){
    const ray=new T.Raycaster(at(x,z,p.floor+1),new T.Vector3(0,-1,0));
    const {uv,distance}=ray.intersectObject(shade)[0];
    near(distance,.9994);
    return data[4*(Math.floor(uv.x*width)+Math.floor(uv.y*height)*width)+3];
  }
  for(const s of p.stands)if(!s.angle){
    assert.ok(loss(s.x,s.z)>110);
    assert.ok(loss(s.x+.59,s.z+.237)>loss(s.x,s.z));
    assert.ok(loss(s.x,s.z+.95)<15);
  }
  for(const x of p.inner.xs){
    assert.ok(loss(x,p.inner.z-.28)>110);
    assert.ok(loss(x+.93,p.inner.z)<8);
  }
  for(const r of p.rooms)if(r.door!=null){
    assert.ok(loss(r.door,front+.1)<46);
    assert.equal(obstacle(r.door,front+.1),null);
  }
});

test('belongings sit against the portico wall and wine and olives stay in the serving vessels',()=>{
  const service=hall.getObjectByName('South Stoa I:bench:portico');
  const {position:pos}=service.geometry.attributes;
  assert.equal(service.userData.walkable,false);
  assert.equal(service.castShadow,false);
  const stands=p.stands.filter(s=>!s.angle);
  const front=p.rooms[0].north+.41;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    assert.ok(y>=p.floor-.0001);
    if(stands.some(s=>Math.abs(x-s.x)<s.width/2&&Math.abs(z-s.z)<s.depth/2)){
      assert.ok(y>=p.floor+stands[0].height);
    }else{
      assert.ok(z>front&&z<front+.49);
      assert.ok(p.doors.every(d=>d.across||Math.abs(d.x-x)>d.span/2+.1));
    }
  }
  const s=stands[0],top=p.floor+s.height;
  function level(x,z){
    const ray=new T.Raycaster(at(s.x+x,s.z+z,top+.59),new T.Vector3(0,-1,0));
    return .59-ray.intersectObject(service)[0].distance;
  }
  near(level(-.184,0),.31);
  near(level(.177,.18),.052);
  assert.ok(level(-.571,-.032)>.025);
  const wall=hall.getObjectByName('South Stoa I:plaster');
  const {width,height,data}=wall.material.aoMap.image;
  const toward=new T.Vector3(0,0,-1).transformDirection(hall.matrixWorld);
  function visibility(x){
    const ray=new T.Raycaster(at(x,front+.8,p.floor+1.6),toward);
    const {uv1}=ray.intersectObject(wall)[0];
    return data[Math.floor(uv1.x*width)+Math.floor(uv1.y*height)*width];
  }
  const door=p.rooms[1].door;
  assert.ok(visibility(door-1.45)<visibility(door+1.45)-70);
});

test('a low course closes the terrace, and the worn ways lead through its openings',()=>{
  const f=southFrames.stoa,edges=terraceEdges(heightAt);
  assert.ok(edges.length>40);
  for(const e of edges)assert.ok(e.drop>=.3&&e.drop<1,'a low course, '+e.drop);
  const go=(u,v,y)=>{const [x,z]=terraceWorld(f,u,v);return world.resolveCapsule(x,z,y??heightAt(x,z)).hitTag};
  // Walk every way up and down: nothing in it, and no slope steeper than 1 in 2.5.
  for(const u of [f.ramps[0][0],f.ramps[1][0]])for(const off of [-1,0,1]){
    let last;
    for(let v=9;v<25;v+=.1){
      const [x,z]=terraceWorld(f,u+off,v),y=heightAt(x,z);
      assert.equal(go(u+off,v),null,'clear at '+[u+off,v]);
      if(last!==undefined)assert.ok(Math.abs(y-last)<.04,'steep at '+[u+off,v,y-last]);
      last=y;
    }
  }
  for(const u of [-1,14.6,36.4])assert.equal(go(u,f.edge),'terrace-wall');
});
