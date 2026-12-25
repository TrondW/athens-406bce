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
  SACRED_REACH,gateCourt,gatePlan,distToPolylineWithTangent,LONG_WALLS,roadWidthAt,DIPYLON,SACRED_GATE} from '../src/city/athens_master_plan.js';

const collision=new AthensCollisionWorld();
let roads,obstacles,houses,coping;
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
    coping=wall.children.filter(m=>m.isMesh&&!m.isInstancedMesh&&m.material.name.includes('terracotta'));
    roads.updateMatrixWorld(true);
    obstacles=wall.children.filter(m=>m.isMesh&&!m.isInstancedMesh&&!m.material.name.includes('terracotta'));
    // The leaves hang on pivots of their own (gate-leaves.js).
    for(const g of wall.children)if(g.name.startsWith('gate-leaves:'))g.traverseVisible(m=>{if(m.isMesh)obstacles.push(m)});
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
  const splash=bounds('splash');
  assert.ok(splash.min.z>film.min.z&&splash.max.z<film.max.z);
  assert.ok(splash.min.x<flow.min.x&&splash.max.x>flow.max.x);
  assert.ok(splash.max.y>flow.min.y&&splash.min.y>film.min.y);
  const blocks=part('stone');
  assert.ok(blocks.material.vertexColors);
  const {position,color}=blocks.geometry.attributes;
  let wet=0;
  for(let i=0;i<position.count;i++){
    if(position.getY(i)>.66)assert.equal(color.getX(i),1);
    if(Math.abs(position.getX(i))<.14&&color.getX(i)<.7)wet++;
  }
  assert.ok(wet>60);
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
    assert.equal(nearby.filter(h=>Math.hypot(h.cx-x,h.cz-z)<50).length,gate.id==='dipylon'?6:2);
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
  assert.deepEqual(koile.pts.at(-3),gate('koile'));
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
          // The stepped foot of a gate tower stands out by .81 m. Where the road bends in the passage
          // its very edge may brush the foot: he slides along it and is never held up in the middle.
          const brush=/^gate:/.test(hit.hitTag)&&offset&&Math.hypot(hit.x-X,hit.z-Z)<.35;
          assert.ok(!hit.hitTag||brush,way.id+' hits '+hit.hitTag+' at '+X+', '+Z+' and is put '+Math.hypot(hit.x-X,hit.z-Z).toFixed(2)+' m aside');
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

test('court coping covers both projecting edges with a continuous underside',()=>{
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0),0,.42);
  const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.42);
  for(const gate of gates)for(const {a,b,width} of gateCourt(gate)){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    const steps=Math.ceil(len/2.5);
    const y=t=>heightAt(a[0]+dx*t,a[1]+dz*t);
    for(let i=0;i<steps;i++){
      const ya=y(i/steps),yb=y((i+1)/steps),t=(i+.5)/steps,h=(ya+yb)/2+5.36;
      // Each mitre moves the end of the tile along the grade. The
      // underside stays between its station heights and parallel to the top.
      const bend=gateCourt(gate).some(s=>(!i&&s.b===a)||(i===steps-1&&s.a===b));
      const limit=bend?Math.abs(ya-yb)*.5+.001:.001;
      for(const edge of [-1,1]){
        const d=edge*(width/2-.02)/len;
        ray.ray.origin.set(a[0]+dx*t-dz*d,h-.30,a[1]+dz*t+dx*d);
        down.ray.origin.copy(ray.ray.origin);
        down.ray.origin.y=h+.40;
        const hit=ray.intersectObjects(coping,false).find(k=>Math.abs(k.point.y-h)<limit);
        const top=down.intersectObjects(coping,false)[0];
        assert.ok(hit?.face.normal.y<-.94,gate.id+' edge '+edge);
        assert.ok(top?.face.normal.y>.94);
        assert.ok(Math.abs(top.point.y-hit.point.y-.19)<.001);
      }
    }
  }
});

test('the Eridanos return has an outward face from the stone footing to the tiles',()=>{
  const {a,b}=SACRED_GATE.sides.at(-1);
  const out=new T.Vector3(b[0]-a[0],0,b[1]-a[1]).normalize();
  const ray=new T.Raycaster(new T.Vector3(),out.clone().negate(),0,.63);
  const masonry=obstacles.filter(m=>m.name==='Kerameikos:limestone-plinths-sacred');
  for(const offset of [-.54,0,.54])for(const h of [.58,1.19,1.44,1.55,3.2,5.29,5.46]){
    ray.ray.origin.set(b[0]-out.z*offset,heightAt(...b)+h,b[1]+out.x*offset).addScaledVector(out,.6);
    const [cap]=ray.intersectObjects(h>5.375?coping:obstacles,false);
    assert.ok(cap&&Math.abs(cap.distance-.6)<.04&&cap.face.normal.dot(out)>.85);
    if(h<1.36)assert.ok(ray.intersectObjects(masonry,false).length);
  }
});

test('both mitred corners fill the outer angle of the Sacred Gate court',()=>{
  for(const i of [0,2]){
    const {a,b,width}=SACRED_GATE.sides[i],c=SACRED_GATE.sides[i+1].b;
    const line=(a,b)=>new T.Vector3(b[0]-a[0],0,b[1]-a[1]).normalize();
    const first=line(a,b),second=line(b,c);
    const out=first.clone().sub(second).normalize();
    const factor=1/Math.sqrt(.5+.5*first.dot(second));
    const ray=new T.Raycaster(new T.Vector3(),out.clone().negate(),0,1.8);
    for(const h of [.9,2.7,5.48])for(const off of [-.005,.005]){
      ray.ray.origin.set(b[0]-out.z*off,heightAt(...b)+h,b[1]+out.x*off).addScaledVector(out,1.8);
      const [corner]=ray.intersectObjects(h>5?coping:obstacles,false);
      const half=width/2+(h>5?.035:h>1?-.09:0);
      assert.ok(corner&&Math.abs(1.8-corner.distance-half*factor)<(h>1?.01:.06));
    }
  }
});

test('the exposed handrail has a terminal upright and a closed underside',()=>{
  const gate=gates.find(g=>g.id==='sacred');
  const a=THEMISTOCLEAN_WALL_RING[gate.idx],b=THEMISTOCLEAN_WALL_RING[0];
  const end=new T.Vector3(a[0],0,a[1]),t=new T.Vector3(b[0],0,b[1]).sub(end).normalize();
  end.addScaledVector(t,gatePlan(gate).cut);
  const n=new T.Vector3(-t.z,0,t.x);
  const grade=d=>heightAt(end.x+d*n.x,end.z+d*n.z);
  end.y=Math.max(grade(0),(grade(-1.95)+grade(1.95))/2)+10.64;
  const timber=obstacles.filter(m=>m.material.name.includes('wall-timber'));
  const origin=end.clone().addScaledVector(n,2.63);
  origin.y+=.3;
  const post=new T.Raycaster(origin.clone().addScaledVector(t,-.2),t.clone(),0,.4);
  const rail=new T.Raycaster(origin.clone().addScaledVector(t,.55),new T.Vector3(0,1,0),0,.55);
  assert.ok(post.intersectObjects(timber,false).length);
  assert.ok(rail.intersectObjects(timber,false)[0]?.face.normal.y<-.99);
});

test('the early road stays on the southwest bank from the collector to the outer cemetery',()=>{
  const route=road('sacred_way');
  const channel=ANCIENT_STREAMS.eridanos;
  const pts=channel.pts.slice(channel.pts.findIndex(p=>p[0]===-470));
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[p,q]=pts[i],length=Math.hypot(p-a,q-b);
    for(let j=0;j<=length;j++){
      const x=a+(p-a)*j/length,z=b+(q-b)*j/length;
      const {dist}=distToPolylineWithTangent(x,z,route.pts);
      assert.ok(dist>route.width/2+channel.width/2+1.2,'bank margin at '+[x,z]);
      const k=route.pts.findIndex(t=>t[0]<=x);
      const [u,v]=route.pts[k-1],[r,s]=route.pts[k];
      assert.ok(z<v+(s-v)*(x-u)/(r-u),'reversed bank at '+[x,z]);
    }
  }
  const old=[-486, -515+(-486+415)*95/165];
  assert.equal(new T.Raycaster(eye(old).add(new T.Vector3(0,4,0)),new T.Vector3(0,-1,0))
    .intersectObject(roads.getObjectByName('athens-stream-bridges'),true).length,0);
});
