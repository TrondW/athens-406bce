import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {dipylonSpring} from '../src/city/dipylon-spring.js';
import {buildAthensFortifications} from '../src/city/themistoclean_wall.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {streetStep} from '../src/living/crowds.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,HISTORIC_GATES,THEMISTOCLEAN_WALL_RING,
  SACRED_REACH,gateCourt,distToPolylineWithTangent,LONG_WALLS,roadWidthAt,DIPYLON,SACRED_GATE} from '../src/city/athens_master_plan.js';

const collision=new AthensCollisionWorld();
let roads,obstacles,houses;
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    const wall=buildAthensFortifications().getObjectByName('themistoclean-city-wall');
    roads=buildAthensRoadsAndWaterworks();
    wall.updateMatrixWorld(true);
    roads.updateMatrixWorld(true);
    obstacles=wall.children.filter(m=>m.isMesh&&!m.isInstancedMesh&&!m.material.name.includes('terracotta'));
    obstacles.push(roads.getObjectByName('athens-bridges-stone'));
    houses=buildAthensNeighborhoods({layoutOnly:true}).houseColliders;
    collision.populateFortificationWalls();
    collision.populateNeighborhoodHouses(houses);
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});

const gates=HISTORIC_GATES.filter(g=>gateCourt(g).length);
const road=id=>ANCIENT_ROADS.find(r=>r.id===id);
const feet=(x,z)=>heightAt(x,z)+.18;
const eye=([x,z])=>new T.Vector3(x,heightAt(x,z)+1.10,z);
function checkPassage(a,b,offset){
  const start=eye(a),dir=eye(b).sub(start);
  const length=dir.length();
  dir.normalize();
  start.x+=dir.z*offset;
  start.z-=dir.x*offset;
  const ray=new T.Raycaster(start,dir,0,length);
  const hit=ray.intersectObjects(obstacles,false)[0];
  assert.ok(!hit,hit?.object.material.name+' across the passage');
  for(let d=0;d<=length;d+=.2){
    const x=start.x+d*dir.x,z=start.z+d*dir.z;
    assert.equal(collision.resolveCapsule(x,z,feet(x,z)).hitTag,null);
  }
}

test('both street approaches and their inner courts clear eye-height rays and a walking capsule',()=>{
  assert.deepEqual(gates.map(g=>g.id),['dipylon','sacred']);
  for(const gate of gates){
    const [x,z]=THEMISTOCLEAN_WALL_RING[gate.idx];
    const adjacent=gate.id==='dipylon'?[road('demosion_sema').pts[1]]:
      [road('sacred_way').pts[3],road('sacred_way').pts[1]];
    for(const [a,b] of adjacent){
      const t=22/Math.hypot(a-x,b-z);
      for(const offset of [-1.2,0,1.2])checkPassage([x,z],[x+t*(a-x),z+t*(b-z)],offset);
    }
  }
  // Enter through the open country end. Take either portal at the city end.
  const p=DIPYLON,origin=p.point(0,-p.distance);
  for(const offset of [-1.2,0,1.2]){
    const turn=p.point(0,-11);
    checkPassage(origin,turn,offset);
    for(const lane of [-p.lane,p.lane]){
      const approach=p.point(lane,-5);
      checkPassage(turn,approach,offset);
      checkPassage(approach,p.point(lane,7),offset);
    }
  }
});

test('the country end is open and only the city end has paired lintels, four leaves and a pier',()=>{
  const p=DIPYLON;
  const up=(x,z)=>new T.Raycaster(eye(p.point(x,z)),new T.Vector3(0,1,0),0,14).intersectObjects(obstacles,false);
  assert.equal(up(0,-p.distance).length,0);
  assert.equal(up(0,-7).length,0);
  for(const side of [-1,1]){
    const [hit]=up(side*p.lane,.4);
    assert.ok(hit.distance>3.8&&hit.distance<5.5);
  }
  assert.equal(p.doors.length,4);
  for(const b of p.supports){
    const q=p.point(b.x,b.z);
    assert.equal(collision.resolveCapsule(...q,feet(...q)).hitTag,'gate:dipylon-inner');
    const direction=new T.Vector3(Math.cos(p.rotY),0,-Math.sin(p.rotY));
    const ray=new T.Raycaster(eye(q).addScaledVector(direction,-b.w/2-.12),direction,0,.25);
    assert.ok(ray.intersectObjects(obstacles,false).length,'missing support at '+q);
  }
});

test('the early Dipylon outlet runs into a shallow drain east of the clear passage',()=>{
  const ground=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  const {outlet,point,jamb}=DIPYLON;
  assert.ok(outlet.x-outlet.w/2>jamb+1);
  const spring=dipylonSpring(ground,{});
  spring.updateMatrixWorld(true);
  const part=name=>spring.getObjectByName('dipylon-spring-'+name);
  const bounds=name=>new T.Box3().setFromBufferAttribute(part(name).geometry.attributes.position);
  assert.ok(bounds('outlet').max.y<=.56);
  assert.ok(bounds('stone').max.y<.72);
  const flow=bounds('flow'),film=bounds('runoff');
  assert.ok(flow.max.y>.46&&flow.min.y<film.max.y);
  assert.ok(film.max.y<.11&&flow.max.z>film.min.z&&flow.max.z<film.max.z);
  const pavements=[];
  roads.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh)pavements.push(m)});
  const down=new T.Vector3(0,-1,0);
  let previous=Infinity;
  for(const u of [.22,0,-.35,-.8,-1.05]){
    const from=spring.localToWorld(new T.Vector3(u,1,.67));
    const ray=new T.Raycaster(from,down,0,1.25);
    const water=ray.intersectObject(part('runoff'))[0].point;
    const floor=ray.intersectObject(part('channel'))[0].point;
    const pavement=ray.intersectObjects(pavements,false)[0]?.point.y??-Infinity;
    assert.ok(floor.y>Math.max(ground(from.x,from.z),pavement));
    assert.ok(water.y>floor.y&&water.y-floor.y<.02&&water.y<previous);
    previous=water.y;
  }
  const lip=point(outlet.x,outlet.z+outlet.lip+.12);
  assert.equal(collision.resolveCapsule(...lip,feet(...lip)).hitTag,'prop:dipylon-spring');
  const approach=point(outlet.x,outlet.z+1.25);
  assert.equal(collision.resolveCapsule(...approach,feet(...approach)).hitTag,null);
  for(const h of houses)assert.ok(distance(approach,h)>.72);
  const from=eye(point(5.95,4.70));
  from.y+=.59;
  const sight=spring.localToWorld(new T.Vector3(0,.25,.608)).sub(from);
  const ray=new T.Raycaster(from,sight.clone().normalize(),0,sight.length());
  assert.equal(ray.intersectObjects(obstacles,false).length,0);
});

test('both directions of walking traffic follow the bays without clipping the new pier',()=>{
  const r=road('panathenaic_way');
  const length=Math.hypot(...r.pts[0].map((n,i)=>n-r.pts[1][i]));
  const pre={road:r,total:length,cum:[0,length],closed:false};
  for(const dir of [-1,1])for(const laneOffset of [-3.08,-.6,0,.6,3.08]){
    for(let d=0;d<34;d+=.125){
      const a=streetStep({pre,dir,u:d/length,speed:1/length,laneOffset},0);
      const lane=a.lane??laneOffset;
      const x=a.x-a.tz*lane,z=a.z+a.tx*lane;
      assert.equal(collision.resolveCapsule(x,z,feet(x,z)).hitTag,null,'lane '+[dir,laneOffset,d]);
    }
  }
});

test('the Sacred Gate has one recessed opening and two open leaves beyond the court',()=>{
  const outer=THEMISTOCLEAN_WALL_RING[gates[1].idx];
  const p=SACRED_GATE;
  const up=q=>new T.Raycaster(eye(q),new T.Vector3(0,1,0),0,12).intersectObjects(obstacles,false);
  assert.equal(up(outer).length,0);
  assert.equal(up(p.point(0,-3)).length,0);
  assert.equal(p.doors.length,2);
  for(const x of [-2,0,2]){
    const [hit]=up(p.point(x,.32));
    assert.ok(hit.distance>3.5&&hit.distance<5);
  }
  for(const b of p.supports){
    const q=p.point(b.x,b.z);
    assert.equal(collision.resolveCapsule(...q,feet(...q)).hitTag,'gate:sacred-inner');
  }
});

test('the open Eridanos channel crosses the curtain independently of the Sacred Way',()=>{
  const stream=roads.getObjectByName('stream-eridanos-west');
  const gate=THEMISTOCLEAN_WALL_RING[gates[1].idx];
  const nearest=distToPolylineWithTangent(...gate,SACRED_REACH).dist;
  assert.ok(nearest>14&&nearest<21);
  for(const offset of [-2,0,2])checkPassage(SACRED_REACH[5],SACRED_REACH[7],offset);
  for(const point of SACRED_REACH.slice(4,8)){
    const down=new T.Raycaster(eye(point),new T.Vector3(0,-1,0),0,1.1);
    assert.ok(down.intersectObject(stream,false).length);
  }
});

// Exact plan distance to a rotated house footprint, including corner cases.
function distance([x,z],house){
  const c=Math.cos(house.rotY),s=Math.sin(house.rotY);
  const dx=x-house.cx,dz=z-house.cz;
  const u=Math.abs(c*dx-s*dz)-house.halfW,v=Math.abs(s*dx+c*dz)-house.halfD;
  return Math.hypot(Math.max(0,u),Math.max(0,v));
}

test('the returns are solid and clear the street, riverbanks and seeded house footprints',()=>{
  const bank=ANCIENT_STREAMS.eridanos.width*.5+.9;
  for(const gate of gates){
    const street=road(gate.id==='dipylon'?'panathenaic_way':'sacred_way');
    const segments=gateCourt(gate);
    // The Dipylon returns are integral with the two inner towers.
    assert.equal(segments.length,gate.id==='dipylon'?2:5);
    const [x,z]=THEMISTOCLEAN_WALL_RING[gate.idx];
    const nearby=houses.filter(h=>Math.hypot(h.cx-x,h.cz-z)<220);
    // Detect changes to the seeded plots around these courts independently
    // of construction elsewhere on the circuit.
    assert.equal(nearby.filter(h=>Math.hypot(h.cx-x,h.cz-z)<50).length,gate.id==='dipylon'?8:6);
    if(gate.id==='sacred')for(let i=1;i<SACRED_REACH.length;i++){
      segments.push({a:SACRED_REACH[i-1],b:SACRED_REACH[i],width:bank*2,river:true});
    }
    for(const {a,b,width,river} of segments){
      const steps=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.1);
      for(let i=0;i<=steps;i++){
        const point=a.map((v,j)=>v+(b[j]-v)*i/steps);
        const extent=width/2;
        for(const h of nearby)assert.ok(distance(point,h)>extent+1,gate.id+' house');
        assert.ok(distToPolylineWithTangent(...point,street.pts).dist>extent+street.width*.5+.65);
        if(!river)assert.ok(distToPolylineWithTangent(...point,SACRED_REACH).dist>extent+bank+.5);
      }
      if(river)continue;
      const mid=a.map((v,j)=>(v+b[j])/2);
      assert.equal(collision.resolveCapsule(...mid,feet(...mid)).hitTag,'gate-court:'+gate.id);
      const dx=b[0]-a[0],dz=b[1]-a[1];
      const normal=new T.Vector3(-dz,0,dx).normalize();
      const ray=new T.Raycaster(eye(mid).addScaledVector(normal,-2),normal,0,2);
      const hit=ray.intersectObjects(obstacles,false)[0];
      assert.ok(hit&&Math.abs(hit.distance-(2-width/2))<.015,gate.id+' geometry');
    }
  }
});

test('the Peiraic road stays outside and Koile carries walkers between the Long Walls',()=>{
  const koile=road('koile_road'),inner=road('piraeus_highway'),outer=road('peiraic_road');
  const gate=id=>THEMISTOCLEAN_WALL_RING[HISTORIC_GATES.find(g=>g.id===id).idx];
  assert.deepEqual(outer.pts[0],gate('piraeus'));
  assert.deepEqual(koile.pts.at(-2),gate('koile'));
  assert.ok(distToPolylineWithTangent(...inner.pts[0],koile.pts).dist<.01);
  assert.ok(distToPolylineWithTangent(...koile.pts.at(-1),inner.pts).dist<.01);
  for(const way of [koile,inner,outer]){
    assert.ok(roads.getObjectByName('road-'+way.id));
    for(let i=1;i<way.pts.length;i++){
      const [a,b]=way.pts[i-1],[c,d]=way.pts[i],len=Math.hypot(c-a,d-b);
      const n=Math.ceil(len/((way===koile||i===1) ? .5 : 1.5));
      for(let k=0;k<=n;k++){
        const x=a+(c-a)*k/n,z=b+(d-b)*k/n;
        const shoulder=roadWidthAt(way,x,z)*.5-.45;
        for(const offset of [-shoulder,0,shoulder]){
          const X=x-(d-b)/len*offset,Z=z+(c-a)/len*offset;
          const hit=collision.resolveCapsule(X,Z,feet(X,Z));
          assert.ok(!hit.hitTag,way.id+' hits '+hit.hitTag+' at '+X+', '+Z);
        }
        if(way===koile)continue;
        for(const wall of [LONG_WALLS.north,LONG_WALLS.south]){
          const {dist}=distToPolylineWithTangent(x,z,wall);
          assert.ok(dist>shoulder+3,way.id+' clips a curtain');
          // Both curtains travel west. Compare at the same longitude
          // wherever the route is alongside the paired walls.
          const j=wall.findIndex(([u])=>u<x);
          if(j<1)continue;
          const [u,v]=wall[j-1],[p,q]=wall[j];
          const wallZ=v+(q-v)*(x-u)/(p-u);
          assert.equal(z<wallZ,way===outer||wall===LONG_WALLS.south);
        }
      }
    }
  }
});
