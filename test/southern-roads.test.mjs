import {districtStreets} from '../src/city/district-streets.js';
import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaBasinGeometry,buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {nearSouthTerraces,underSouthFloor} from '../src/world/south-terraces.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {terrainTiles} from '../src/world/terrain-tiles.js';
import {fullWidthSteps} from '../src/city/gate-flights.js';
import {densifyPolyline} from '../src/city/road-sections.js';
import {nearFieldPath} from '../src/city/field-paths.js';
import {kollytosHerm} from '../src/city/civic-fixtures.js';
import {agoraSurface} from '../src/city/procession-dressing.js';
import {southernShoulders} from '../src/world/southern-shoulders.js';
import {RING_CROSSING,ANCIENT_ROADS,distToPolylineWithTangent,roadWidthAt} from '../src/city/athens_master_plan.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {SHOTS} from '../tools/city-views.mjs';
import {locations} from '../tools/city-scenes.mjs';

let core,basin,soil,roads,houses;
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    roads=buildAthensRoadsAndWaterworks();
    roads.updateMatrixWorld(true);
    houses=buildAthensNeighborhoods({layoutOnly:true}).houseColliders;
    basin=buildAtticaBasinGeometry();
    core=buildAtticaCoreGeometry();
    // The southern terraces have exact soil of their own over the height grid.
    const grid=terrainSurface(core.attributes.position,heightAt);
    soil=(x,z)=>nearSouthTerraces(x,z)?heightAt(x,z):grid(x,z);
  }finally{
    Object.assign(globalThis,{fetch,document,Image});
  }
});

test('Mouseion is an eye-height view above the rooftops, facing the Acropolis',()=>{
  const view=SHOTS.find(v=>v.id===91);
  const [x,z]=view.posXZ,[cx,cz]=view.targetXZ;
  const [tx,tz]=MONUMENTS_406BCE.parthenon.enu;
  const y=soil(x,z)+view.dy,ty=heightAt(tx,tz)+6;
  assert.equal(view.dy,1.68);
  const camera=new T.PerspectiveCamera(view.fov,16/9,.1,1400);
  camera.position.set(x,y,z);
  camera.lookAt(cx,heightAt(cx,cz)+view.tdy,cz);
  camera.updateMatrixWorld();
  const target=new T.Vector3(tx,ty,tz).project(camera);
  assert.ok(Math.abs(target.x)<.36&&Math.abs(target.y)<.8);
  for(let t=0;t<.79;t+=.002){
    const a=x+(tx-x)*t,b=z+(tz-z)*t,h=y+(ty-y)*t;
    assert.ok(h>soil(a,b)+1);
    for(const box of houses){
      if(h>box.maxY+1.25)continue;
      const dx=a-box.cx,dz=b-box.cz,c=Math.cos(box.rotY),s=Math.sin(box.rotY);
      assert.ok(Math.abs(c*dx-s*dz)>box.halfW+.65||Math.abs(s*dx+c*dz)>box.halfD+.65);
    }
  }
});

test('the refined Long Walls faces appear once in the tiled world and meet the original basin',()=>{
  const p=basin.attributes.position,n=385**2;
  const tiles=terrainTiles(new T.Mesh(basin),384);
  const point=new T.Vector3();
  assert.equal(tiles.reduce((sum,t)=>sum+t.geometry.index.count,0),basin.index.count);
  let refined=0;
  for(const {geometry:g} of tiles){
    assert.equal(g.attributes.position,p);
    for(const i of g.index.array)if(i>=n){
      assert.ok(g.boundingBox.containsPoint(point.fromBufferAttribute(p,i)));
      refined++;
    }
  }
  const {cols,rows}=basin.userData.port;
  // The Lyceum has finer faces of its own (world/lyceum-terrain.js): 4 by 3 faces, 32 to a side.
  assert.equal(refined,6*(128**2+(cols-1)*(rows-1)+4*3*32**2));
  // The eastern edge is tucked under the city core. All three remaining
  // sides must match the edge of each adjoining 78.125 m face.
  const coarse=terrainSurface(new T.BufferAttribute(p.array.subarray(0,n*3),3),heightAt);
  for(let i=0;i<=128;i++)for(const j of [n+i,n+i*129,n+128*129+i]){
    assert.ok(Math.abs(p.getY(j)-coarse(p.getX(j),p.getZ(j)))<.00001);
  }
});

test('the highway stays exposed across the basin seam, from shoulder to shoulder',()=>{
  const highway=roads.getObjectByName('road-piraeus_highway');
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,25);
  const ground=terrainSurface(new T.BufferAttribute(basin.attributes.position.array.subarray(385**2*3,385**2*3+129**2*3),3),heightAt);
  const line=ANCIENT_ROADS.find(r=>r.id==='piraeus_highway');
  for(const [cx,cz] of densifyPolyline(line.pts,2).filter(([x,z])=>x>-1780&&Math.hypot(x+1192.1,z-420.7)>5)){
    const {tx,tz}=distToPolylineWithTangent(cx,cz,line.pts),half=roadWidthAt(line,cx,cz)/2-.7;
    for(const w of [-half,0,half]){
      const x=cx-tz*w,z=cz+tx*w;
      ray.ray.origin.set(x,heightAt(x,z)+15,z);
      const h=ray.intersectObject(highway)[0].point.y;
      const earth=Math.max(x>=-1200?soil(x,z):-Infinity,x<=-1171.875?ground(x,z):-Infinity);
      assert.ok(h>earth+.03&&h<earth+.3,x+' '+z+' road height '+(h-earth));
    }
  }
});

test('the routes into Attica keep their crowns exposed and their shoulders buried',()=>{
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  let routes=0,faces=0,markers=0;
  for(const road of ANCIENT_ROADS){
    if(!road.pts.some(([x,z])=>Math.max(Math.abs(x),Math.abs(z))>=1171.875))continue;
    const geo=roads.getObjectByName('road-'+road.id).geometry;
    const {position:p,uv:u}=geo.attributes,ix=geo.index.array;
    routes++;
    const foot=i=>u.getX(i)===0||u.getX(i)===1;
    for(let i=0;i<p.count;i++){
      if(!foot(i)||Math.max(Math.abs(p.getX(i)),Math.abs(p.getZ(i)))<1166)continue;
      assert.ok(p.getY(i)<atticaGround(p.getX(i),p.getZ(i),soil)-.3);
    }
    // The final strip intentionally slopes down into the soil.
    for(let j=0;j<ix.length-24;j+=3){
      if(foot(ix[j])||foot(ix[j+1])||foot(ix[j+2]))continue;
      a.fromBufferAttribute(p,ix[j]);
      b.fromBufferAttribute(p,ix[j+1]);
      c.fromBufferAttribute(p,ix[j+2]);
      const {x,y,z}=a.add(b).add(c).divideScalar(3);
      const d=Math.max(Math.abs(x),Math.abs(z));
      if(d<1166)continue;
      // One road dips under the other where they meet beyond the Koile Gate.
      if([road.pts[0],road.pts.at(-1)].some(([u,v])=>Math.hypot(x-u,z-v)<4))continue;
      const gap=y-atticaGround(x,z,soil);
      assert.ok(gap>.005&&gap<.21,road.id+' '+[x,z,gap]);
      faces++;
    }
  }
  const stones=roads.getObjectByName('athens-horoi-milestones-im'),m=new T.Matrix4();
  for(let i=0;i<stones.count;i++){
    stones.getMatrixAt(i,m);
    const {x,y,z}=a.setFromMatrixPosition(m);
    if(Math.max(Math.abs(x),Math.abs(z))<1172)continue;
    assert.ok(Math.abs(y-atticaGround(x,z,soil))<1e-4);
    markers++;
  }
  assert.equal(routes,9);
  assert.ok(faces>15000&&markers>=4);
});

test('kerbed ways taper to a footpath with exposed gravel and planted margins',()=>{
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  // The Academy and Lyceum roads carry on at full width.
  for(const id of ['sacred_way','acharnian_road']){
    const road=ANCIENT_ROADS.find(r=>r.id===id);
    const [endX,endZ]=road.pts.at(-1);
    const geo=roads.getObjectByName('road-'+id).geometry;
    const {position:p}=geo.attributes,ix=geo.index.array;
    let end=-1;
    for(let i=2;i<p.count;i+=5){
      const x=p.getX(i),z=p.getZ(i);
      if(x===endX&&z===endZ)end=i;
      if(end<0)continue;
      const w=a.fromBufferAttribute(p,i-1).distanceTo(b.fromBufferAttribute(p,i+1));
      if(i===end)assert.ok(w>=road.width-.01);
      else assert.ok(nearFieldPath(x,z,.41));
      if(i===p.count-3)assert.ok(w<.38);
      else assert.ok(p.getY(i)>atticaGround(x,z,soil)+.02);
    }
    assert.ok(end>=0&&p.count-end>300);
    for(let j=(end-2)/5*24;j<ix.length;j+=3){
      a.fromBufferAttribute(p,ix[j]);
      b.fromBufferAttribute(p,ix[j+1]);
      c.fromBufferAttribute(p,ix[j+2]);
      assert.ok(b.sub(a).cross(c.sub(a)).y>.001);
    }
  }
});

test('the walking height follows the rendered fields and the outer road surface',()=>{
  const {walkableHeightAt}=buildAthensCrowds(null,{roads},{people:false});
  for(const [x,z] of [[1200,-937.5],[1250.58,-965.19],[1111,1220],[-1380,244]]){
    const gap=walkableHeightAt(x,z)-atticaGround(x,z,soil);
    assert.ok(gap>=-1e-4&&gap<.015);
  }
  for(const id of ['sacred_way','peiraic_road','piraeus_highway']){
    const {position,uv}=roads.getObjectByName('road-'+id).geometry.attributes;
    let samples=0;
    for(let i=0;i<position.count-5;i++){
      const x=position.getX(i),z=position.getZ(i);
      if(uv.getX(i)!==.5||x>-1160||Math.hypot(x+1192.1,z-420.7)<4)continue;
      const gap=walkableHeightAt(x,z)-position.getY(i);
      assert.ok(gap>=-1e-4&&gap<.015,id+' '+[x,z,gap]);
      samples++;
    }
    assert.ok(samples>30);
  }
});

test('southern rock and grass follow the hillside and clear the road and stair edges',()=>{
  const group=southernShoulders(soil);
  const macro=terrainSurface(new T.BufferAttribute(basin.attributes.position.array.subarray(385**2*3,385**2*3+129**2*3),3),heightAt);
  let triangles=0;
  assert.equal(group.children.length,9);
  const stoneNames=group.children.filter(mesh=>mesh.name.endsWith('-scree')).map(mesh=>mesh.name);
  const bed=agoraSurface(group,atticaGround,stoneNames);
  for(const {name,geometry:g} of group.children){
    const route=name.startsWith('itonian')?'itonian_road':name.startsWith('long-walls')?'piraeus_highway':null;
    const road=ANCIENT_ROADS.find(r=>r.id===route),p=g.attributes.position;
    assert.ok(p.count>100);
    triangles+=g.index.count/3;
    for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
    let roots=0;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i);
      if(road)assert.ok(distToPolylineWithTangent(x,z,road.pts).dist>road.width/2+.85);
      const earth=Math.max(x>=-1200?soil(x,z):-Infinity,x<=-1171.875?macro(x,z):-Infinity);
      const lift=p.getY(i)-earth;
      if(lift<0)roots++;
      if(!name.includes('scree')&&i%5<2){
        assert.ok(lift<.001,'airborne root '+name);
        if(i%5===0){
          const u=.5*(x+p.getX(i+1)),v=.5*(z+p.getZ(i+1));
          assert.ok(bed(u,v)-atticaGround(u,v)<.002,'blade rooted through stone '+[name,u,v]);
        }
      }
    }
    assert.ok(roots>p.count*.35);
  }
  assert.ok(triangles<110000);
});

test('road boundary stones sit in the earth outside the carriageway and match their solid courses',()=>{
  const stones=roads.getObjectByName('athens-horoi-milestones-im');
  const crowd=buildAthensCrowds(null,{roads},{people:false});
  const street=crowd.group.userData.streetObstacleColliders;
  const [hx,hz]=kollytosHerm;
  assert.ok(street.herms.some(([x,z])=>x===hx&&z===hz));
  assert.ok(!street.herms.some(([x,z])=>x===25&&z===365));
  for(const r of ANCIENT_ROADS)assert.ok(
    distToPolylineWithTangent(hx,hz,r.pts).dist>roadWidthAt(r,hx,hz)/2+1.2);
  const isStone=s=>s.tag==='prop:road-horos';
  const markers=street.stoneObstacles.filter(isStone);
  assert.equal(stones.count,71); // one at every second station
  assert.equal(markers.length,stones.count);
  const world=new AthensCollisionWorld(),city=new AthensCollisionWorld();
  world.populateStreetObstacles({stoneObstacles:markers});
  city.populateStreetObstacles({...street,stoneObstacles:street.stoneObstacles.filter(s=>!isStone(s))});
  city.populateNeighborhoodHouses(houses);
  city.populateMonumentsAndProps();
  city.populateFortificationWalls();
  const m=new T.Matrix4(),point=new T.Vector3();
  for(let i=0;i<stones.count;i++){
    stones.getMatrixAt(i,m);
    const {x,y,z}=point.setFromMatrixPosition(m);
    assert.equal(world.resolveCapsule(x,z,y).hitTag,'prop:road-horos');
    assert.equal(city.resolveCapsule(x,z,y-.08,.444,1.89).hitTag,null,'occupied site '+[x,z]);
    assert.ok(Math.abs(crowd.walkableHeightAt(x,z)-y)<.02);
    for(const a of [-.33,.33])for(const b of [-.28,.28]){
      point.set(a,0,b).applyMatrix4(m);
      const ground=atticaGround(point.x,point.z,soil)-y;
      assert.ok(ground>-.3&&ground<.22,'exposed foot or buried shaft '+[x,z,ground]);
    }
    for(const r of [...ANCIENT_ROADS,...districtStreets]){
      const margin=distToPolylineWithTangent(x,z,r.pts).dist-roadWidthAt(r,x,z)/2;
      assert.ok(margin>.54,'intrudes on '+r.id+' '+[x,z]);
    }
  }
  for(const {views} of locations)for(const view of views){
    const [x,z]=view.walk??view.posXZ??[];
    if(Number.isFinite(x))assert.equal(world.resolveCapsule(x,z,heightAt(x,z)).hitTag,null,view.id);
  }
});

test('road boundary stones clear the fitted gutters, bridge portals and river masonry',()=>{
  const stones=roads.getObjectByName('athens-horoi-milestones-im');
  const bins=new Map(),m=new T.Matrix4(),p=new T.Vector3(),cell=s=>Math.floor(s/16);
  for(let i=0;i<stones.count;i++){
    stones.getMatrixAt(i,m);
    const {x,z}=p.setFromMatrixPosition(m),key=cell(x)+','+cell(z);
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push({i,inverse:m.clone().invert()});
  }
  const box=new T.Box3(new T.Vector3(-.34,-.18,-.29),new T.Vector3(.34,1.81,.29));
  const face=new T.Triangle(),local=new T.Triangle(),bounds=new T.Box3();
  const {a,b,c}=face;
  for(const group of ['athens-stone-road-curbs','athens-bridges-stone','athens-bridges-coping','athens-stream-embankments']){
    // The subterranean heel of a bridge can share fill with a marker.
    box.min.y=group==='athens-stone-road-curbs'?-.18:.061;
    roads.getObjectByName(group).traverse(mesh=>{
      if(!mesh.isMesh||mesh.material.userData.groundFlora)return;
      const {index,attributes:{position}}=mesh.geometry;
      const vertex=(v,i)=>v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);
      for(let j=0;j<(index?.count??position.count);j+=3){
        vertex(a,j);vertex(b,j+1);vertex(c,j+2);
        bounds.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c).expandByScalar(.45);
        for(let x=cell(bounds.min.x);x<=cell(bounds.max.x);x++)for(let z=cell(bounds.min.z);z<=cell(bounds.max.z);z++){
          const nearby=bins.get(x+','+z);
          if(!nearby)continue;
          for(const {i,inverse} of nearby){
            local.copy(face);
            local.a.applyMatrix4(inverse);local.b.applyMatrix4(inverse);local.c.applyMatrix4(inverse);
            assert.ok(!local.intersectsBox(box),'stone '+[i,face.a.x,face.a.z]+' pierces '+group);
          }
        }
      }
    });
  }
});

test('the one-piece marker shaft has bevelled edges and casts onto the road behind the viewer',async()=>{
  const {prepareGLBatch}=await import('../src/core/gl-batches.js');
  const {selectForGL}=await import('../src/world/tree-batches.js');
  const stone=roads.getObjectByName('athens-horoi-milestones-im').clone();
  const total=stone.count,{normal,aux,uv}=stone.geometry.attributes;
  assert.equal(normal.count,uv.count);
  assert.ok(aux.array.some((n,i)=>i%4===1&&n===1));
  assert.ok(stone.castShadow&&stone.receiveShadow);
  const m=new T.Matrix4(),v=new T.Vector3();
  stone.getMatrixAt(0,m);
  const target=new T.Vector3().setFromMatrixPosition(m);
  const eye=new T.PerspectiveCamera(60,1,.1,10);
  eye.position.copy(target).add(new T.Vector3(0,1.6,-6));
  eye.updateMatrixWorld();
  const shadow=new T.OrthographicCamera(-2,2,2,-2,.1,30);
  shadow.position.copy(target).add(new T.Vector3(4,8,4));
  shadow.lookAt(target);
  shadow.updateMatrixWorld();
  prepareGLBatch(stone);
  const includesFirst=sun=>{
    selectForGL(stone,eye,sun);
    for(let i=0;i<stone.count;i++){
      stone.getMatrixAt(i,m);
      if(v.setFromMatrixPosition(m).equals(target))return true;
    }
    return false;
  };
  assert.ok(!includesFirst(null));
  assert.ok(includesFirst(shadow));
  assert.ok(stone.count<total);
  assert.ok(!includesFirst(null));
});

test('the flights of the Phaleron road stay above the gravel across the width of the steps, including their joints',()=>{
  const road=ANCIENT_ROADS.find(r=>r.id==='phaleron_road');
  const floor=agoraSurface(roads,(x,z)=>Math.max(heightAt(x,z),atticaGround(x,z)),['road-'+road.id]);
  const {walkableHeightAt:walk}=buildAthensCrowds(null,{roads},{people:false});
  const steps=agoraSurface(roads,(x,z)=>floor(x,z)-.6,['athens-steep-road-stairs-mesh']);
  const flights=roads.getObjectByName('athens-steep-road-stairs-mesh').userData.fullWidth.filter(f=>f.road===road.id);
  assert.ok(flights.length>=2);
  for(const {run,width} of flights){
    const from=run[0][1];
    const audit={steps:0,flights:0,minTread:Infinity,minRiser:Infinity,maxTread:0,maxRiser:0};
    const {treads}=fullWidthSteps(roads,road,run,width,audit);
    assert.ok(audit.steps>=3&&audit.minTread>.31);
    assert.ok(audit.minRiser>=.17&&audit.maxRiser<=.2);
    const {position:p,normal}=treads.attributes;
    const point=i=>new T.Vector3().fromBufferAttribute(p,i);
    for(let i=0;i<p.count;i+=54){
      assert.ok(normal.getY(i)>.99);
      for(const u of [.01,.5,.99])for(const v of [.01,.5,.99]){
        const {x,y,z}=point(i).lerp(point(i+1),u).lerp(point(i+5).lerp(point(i+2),u),v);
        const lift=y-floor(x,z);
        // The fronts are straight now (B280), so at one end a stone may stand higher over the hollows of the road; the walk below still finds no abrupt rise.
        assert.ok(lift>.003&&lift<.33,'buried or over-high stair at '+[x,z,lift]);
        assert.ok(Math.abs(y-steps(x,z))<.003, 'exposed step differs from fitted block on '+[from,i,x,z,y,steps(x,z)]);
        assert.ok(Math.abs(y-walk(x,z))<.016,'player height '+[x,z,y,walk(x,z)]);
      }
    }
    // Break the running joint on straight stretches, preserving the
    // contour vertices on sharp changes of grade.
    const profile=treads.attributes.stepProfile;
    assert.equal(profile.count,p.count);
    let staggered=0;
    let blocks=0;
    for(let i=0;i<p.count;i+=54){
      if(Math.abs(profile.getW(i)+2.489)<.002)blocks++;
      // A flush survey point is inside a block, with the nearest
      // exposed arris around half a block away.
      if(Math.abs(profile.getW(i))<.0001&&profile.getW(i+1)>.28)staggered++;
      assert.ok(profile.getZ(i)>.31);
    }
    assert.equal(blocks,audit.steps);
    assert.equal(staggered,Math.floor(audit.steps/2));
    // Check the old joint location as well as the new bevels above.
    const [x,z]=run[0],[a,b]=run.at(-1),d=Math.hypot(a-x,b-z);
    for(const w of [-2.33,-width/6,0,width/6,2.33]){
      let prev;
      for(let s=3.75;s<d-3.75;s+=.04){
        const u=x+((a-x)*s-(b-z)*w)/d,v=z+((b-z)*s+(a-x)*w)/d;
        const y=steps(u,v);
        assert.ok(y>=floor(u,v)-.008,'uncovered joint '+[u,v]);
        if(prev)assert.ok(Math.abs(y-prev)<.236);
        prev=y;
      }
    }
  }
});

test('North Ring and West Melite steps clear the finished road along both edges and across each joint',()=>{
  const {walkableHeightAt:walk}=buildAthensCrowds(null,{roads},{people:false});
  // The other steep section lies on the Eridanos ramp. No staircase
  // should rise through the bridge or continue underneath its apron.
  const ramp=agoraSurface(roads,heightAt,['eridanos-road-ramps']);
  const treads=agoraSurface(roads,(x,z)=>heightAt(x,z)-.5,['athens-steep-road-stairs-mesh']);
  for(const side of [-1,1])for(const offset of [-.75,0,.75]){
    const v=side*5.1;
    const [x,z]=RING_CROSSING.point(RING_CROSSING.skew*v+offset,v);
    assert.ok(ramp(x,z)>heightAt(x,z));
    assert.equal(treads(x,z),heightAt(x,z)-.5);
    assert.ok(Math.abs(walk(x,z)-ramp(x,z))<.016);
  }
  const flights=roads.getObjectByName('athens-steep-road-stairs-mesh').userData.fullWidth.filter(f=>f.road!=='phaleron_road');
  // No list of roads: every steep street outside the cartways gets such a flight.
  assert.ok(new Set(flights.map(f=>f.road)).size>=6);
  for(const {road:id,run,width} of flights){
    const road=ANCIENT_ROADS.find(r=>r.id===id);
    const floor=agoraSurface(roads,(x,z)=>Math.max(heightAt(x,z),atticaGround(x,z)),['road-'+id]);
    const steps=agoraSurface(roads,(x,z)=>floor(x,z)-.6,['athens-steep-road-stairs-mesh']);
    const audit={steps:0,flights:0,minTread:Infinity,minRiser:Infinity,maxTread:0,maxRiser:0};
    const {treads}=fullWidthSteps(roads,road,run,width,audit);
    assert.ok(audit.steps>=3&&audit.minTread>.31,id+' tread '+audit.minTread);
    assert.ok(audit.minRiser>=.17&&audit.maxRiser<=.2);
    const p=treads.attributes.position;
    const point=i=>new T.Vector3().fromBufferAttribute(p,i);
    for(let i=0;i<p.count;i+=54){
      for(const u of [.01,.5,.99])for(const v of [.01,.5,.99]){
        const {x,y,z}=point(i).lerp(point(i+1),u).lerp(point(i+5).lerp(point(i+2),u),v);
        const lift=y-floor(x,z);
        // Riser heights are checked above. This is the stone over the hollows of the road.
        assert.ok(lift>.003&&lift<.33,'exposed gravel or high step '+[id,x,z,lift]);
        assert.ok(Math.abs(y-steps(x,z))<.003, 'mismatched course '+[id,i,x,z,y,steps(x,z)]);
        // At a slanting nose the foot may already rest on the next step.
        const foot=walk(x,z)-y;assert.ok(foot>-.016&&foot<.2,'player height '+[id,i,x,z,foot]);
      }
    }
    const [x,z]=run[0],[a,b]=run.at(-1),d=Math.hypot(a-x,b-z);
    let prev=walk(x,z);
    for(let s=.04;s<d;s+=.04){
      const y=walk(x+(a-x)*s/d,z+(b-z)*s/d);
      assert.ok(Math.abs(y-prev)<.22,'abrupt rise '+[id,s,y-prev]);
      prev=y;
    }
  }
});

test('no cut gutter follows the climb round its return and all kerb feet stay buried',()=>{
  const kerb=roads.getObjectByName('athens-stone-road-curbs').children[0];
  const {position:p,channel,uv}=kerb.geometry.attributes;
  const a=new T.Vector3(),b=new T.Vector3(),sample=new T.Vector3();
  const lip=new Map();
  let contacts=0;
  for(let i=0;i<p.count;i+=3){
    const trough=channel.getX(i)>0;
    let n=0;
    for(let j=i;j<i+3;j++){
      const u=uv.getX(j);
      // The channel returns extend the UVs past the edges of the lip.
      if(trough ? u<0||u>1 : u===0||u===1){
        (n++ ? b : a).fromBufferAttribute(p,j);
      }else if(trough&&(u===0||u===1)){
        const x=p.getX(j),z=p.getZ(j);
        if(x< -232||x> -225||z< -51||z> -46)continue;
        const v=uv.getY(j);
        if(!lip.has(v))lip.set(v,[]);
        lip.get(v)[u]=new T.Vector2(x,z);
      }
    }
    if(n!==2)continue;
    contacts++;
    for(let k=0;k<=12;k++){
      const {x,y,z}=sample.lerpVectors(a,b,k/12);
      if(underSouthFloor(x,z,0))continue;
      assert.ok(y<atticaGround(x,z,soil)-.05,'exposed roadside footing at '+[x,z]);
    }
  }
  // The size of the sample: 16022 kerb feet since the gutters that lay beside
  // the kerbs as a second row were taken away (B146, 24 December 2026).
  assert.ok(contacts>15000);
  assert.equal(lip.size,0,'a gutter surfaces on the return');
});
