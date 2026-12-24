import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {formerLines,ANCIENT_ROADS,LOWER_PERIPATOS,distToPolylineWithTangent,queryRoadReserve,odeionBypass} from '../src/city/athens_master_plan.js';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/interior_streamer.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {DoubleSide,Matrix4,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {buildAthensRoadsAndWaterworks,buildSouthSlopePeripatosTerrace} from '../src/city/athens_roads.js';
import {slopeFlights,slopeWalks,slopeWalls} from '../src/city/peripatos-route.js';
import {retainingStone,slopeSurface} from '../src/city/peripatos-stone.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {buildAthensCrowds,peripatosWalk,streetStep} from '../src/living/crowds.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';

const ring=ANCIENT_ROADS.find(r=>r.id==='peripatos');
const descent=LOWER_PERIPATOS.slice(1,LOWER_PERIPATOS.findIndex(([,z])=>z===63)+1);
const old=[[185,-55],[215,45],[175,165]];
const dist=(x,z,pts)=>distToPolylineWithTangent(x,z,pts).dist;

test('the downhill masonry keeps recessed joints under grazing light',()=>{
  const path=[[0,0,0,1],[12,0,0,1]];
  const wall=retainingStone(()=>0,[{path,width:.78,height:.92,dressed:true}],[]);
  const {position:p,normal:n}=wall.attributes;
  const face=new Vector3(),seat=new Vector3(),sun=new Vector3(-.872,.482,-.08).normalize();
  let joints=0;
  for(let i=0;i<p.count;i+=4){
    // Pick the bevels between the exposed plane and the recessed seat.
    const corners=[i,i+1,i+2,i+3];
    const outer=corners.filter(k=>p.getZ(k)>.383&&p.getY(k)<.76);
    const inner=corners.filter(k=>Math.abs(p.getZ(k)-.37)<1e-6);
    if(outer.length!==2||inner.length!==2)continue;
    face.fromBufferAttribute(n,outer[0]);seat.fromBufferAttribute(n,inner[0]);
    assert.ok(Math.abs(face.length()-1)<1e-6&&Math.abs(seat.length()-1)<1e-6);
    assert.ok(face.z>seat.z&&seat.z>.96,'the arris still turns into the cut');
    assert.ok(face.dot(sun)<.12&&seat.dot(sun)<.12,'sun flashes in a shaded joint');
    joints++;
  }
  assert.ok(joints>55);
});

test('the east descent, its kerbs and earth verges clear all Tripods houses and the victory pedestal',()=>{
  const verge=ring.width*.5-.62+2.75;
  for(const spec of [...HERO_ENTERABLE_BUILDINGS,{id:'pedestal',x:210,z:44,w:2.8,d:2.8,rotY:1.38}]){
    const {id,x,z,rotY,w,d}=spec;
    const c=Math.cos(rotY),s=Math.sin(rotY);
    const envelope=id==='pedestal'?0:.68;
    // Probe the expanded outline in 25 mm increments, including corners.
    const span=w+2*envelope,depth=d+2*envelope;
    const n=Math.ceil(Math.max(span,depth)/.025);
    for(let i=0;i<=n;i++){
      const t=i/n-.5;
      for(const side of [-.5,.5])for(const [u,v] of [[span*side,depth*t],[span*t,depth*side]]){
        const clearance=dist(x+u*c+v*s,z-u*s+v*c,descent)-verge;
        assert.ok(clearance>.025,id+' verge clearance '+clearance);
      }
    }
    // Front steps project along local +Z. Include a landing wider than the doorway.
    if(id!=='pedestal')for(let u=-2;u<=2;u+=.1)for(let v=d/2;v<d/2+6;v+=.1){
      assert.ok(dist(x+u*c+v*s,z-u*s+v*c,descent)>verge,id+' entrance');
    }
  }
});

test('the rerouted section rejoins the existing bearings, preserves lot spacing and adds no junctions',()=>{
  assert.deepEqual(ring.pts.slice(4,4+LOWER_PERIPATOS.length),LOWER_PERIPATOS);
  for(const [x,z] of [descent[0],descent.at(-1)])assert.ok(dist(x,z,old)<1e-6);
  const stations=(pts,spacing)=>pts.slice(1).map(([x,z],i)=>Math.max(1,Math.floor(Math.hypot(x-pts[i][0],z-pts[i][1])/spacing)));
  for(const spacing of [30,34])assert.deepEqual(stations(ring.frontages.slice(4,7),spacing),stations(old,spacing));
  for(let i=1;i<descent.length;i++){
    const [a,b]=descent[i-1],[c,d]=descent[i];
    for(let j=0;j<=100;j++)for(const road of ANCIENT_ROADS){
      if(road===ring)continue;
      assert.ok(dist(a+(c-a)*j/100,b+(d-b)*j/100,road.pts)>(ring.width+road.width)*.5,road.id);
    }
  }
});

test('the new cart route stays below the stair threshold and outside eligible house parcels',async()=>{
  const get=globalThis.fetch;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=get}
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  for(let i=1;i<descent.length;i++){
    const [a,b]=descent[i-1],[c,d]=descent[i];
    const length=Math.hypot(c-a,d-b);
    let previous=heightAt(a,b);
    for(let j=1;j<=40;j++){
      const y=heightAt(a+(c-a)*j/40,b+(d-b)*j/40);
      assert.ok(Math.abs(y-previous)*40/length<.165,'stair threshold');
      // Player and cart wheel lanes, with extra probes near both kerbs.
      for(const offset of [-1.85,-.08,0,.8,1.68,1.85]){
        const x=a+(c-a)*j/40-(d-b)*offset/length;
        const z=b+(d-b)*j/40+(c-a)*offset/length;
        assert.equal(world.resolveCapsule(x,z,heightAt(x,z)+.082).hitTag,null);
      }
      previous=y;
    }
  }
  // House placement excludes the high eastern escarpment and the precinct
  // immediately south of it. No affected residential site should be reseeded.
  for(let x=170;x<=245;x++)for(let z=-22;z<=93;z++){
    if(heightAt(x,z)>96||(x<225&&z>15))continue;
    // Check the actual reservation. South of the landing, the road now
    // turns east around the Odeion while lot selection keeps the old arc.
    const reserve=queryRoadReserve(x,z);
    const before=Math.min(dist(x,z,old),...ANCIENT_ROADS.filter(r=>r!==ring&&r.id!=='peiraic_road')
      .map(r=>dist(x,z,formerLines[r.id]??r.pts)));
    assert.ok(Math.abs(reserve.dist-before)<1e-5,'changed parcel '+[x,z]);
  }
});

test('both verges around the Odeion and its south stair clear the fitted city',async()=>{
  const {prepareWorld}=await import('../tools/city-geometry.mjs');
  const {world}=await prepareWorld();
  for(let i=1;i<odeionBypass.length;i++){
    const [x,z]=odeionBypass[i-1],[u,v]=odeionBypass[i];
    const n=Math.ceil(Math.hypot(u-x,v-z)/.1);
    for(let j=0;j<=n;j++){
      const a=x+(u-x)*j/n,b=z+(v-z)*j/n;
      const hit=world.resolveCapsule(a,b,heightAt(a,b)+.082,ring.width/2+.27);
      assert.equal(hit.hitCount,0,hit.hitTag+' at '+[a,b]);
    }
  }
});

test('the Tripods landing follows the cross slope and leaves the lower Peripatos crossing exposed',async()=>{
  const get=globalThis.fetch;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=get}
  const roads=offlineMonument(()=>buildAthensRoadsAndWaterworks());
  const stairs=roads.getObjectByName('peripatos-stone-stair-flights');
  const apron=roads.getObjectByName('athens-road-junction-aprons');
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,2);
  const probe=(across,along)=>{
    const d=Math.hypot(26,12);
    const x=218+(12*across-26*along)/d,z=62+(26*across+12*along)/d;
    ray.ray.origin.set(x,heightAt(x,z)+1,z);
    return ray.intersectObject(stairs,false)[0];
  };
  // The previous level slab ran straight across the cart wheel tracks.
  for(let along=6;along<18;along+=.18)for(const u of [-1.3,0,1.3]){
    assert.equal(probe(u,along),undefined);
  }
  let faces=0,probes=0;
  for(let v=1.25;v<=4.96;v+=.073)for(let u=-1;u<1.76;u+=.085){
    probes++;
    const stone=probe(u,v);
    if(!stone)continue; // open joints reveal the underlying gravel
    faces++;
    const {x,z}=stone.point;
    assert.ok(dist(x,z,LOWER_PERIPATOS)>ring.width*.5+.56);
    const base=ray.intersectObject(apron,false)[0];
    const proud=stone.point.y-base.point.y;
    assert.ok(proud>-.006&&proud<.09,'landing lip '+proud+' m at '+[x,z]);
  }
  assert.ok(faces/probes>.97);
  const uphill=probe(-.91,3.42),downhill=probe(1.57,3.42);
  assert.ok(uphill.point.y-downhill.point.y>.19);

  // The two lines of loose stones used to converge down the middle of
  // the new gravel. Check every installed corner against the actual bend.
  const upper=slopeWalks.find(w=>w.upper);
  const footpath=roads.getObjectByName(upper.name);
  const blocks=roads.getObjectByName('tripods-weathered-curb-blocks');
  const pose=new Matrix4(),p=new Vector3(),ground=slopeSurface();
  let left=0,right=0;
  for(let i=0;i<blocks.count;i++){
    blocks.getMatrixAt(i,pose);
    p.setFromMatrixPosition(pose);
    if(p.x<156||p.x>212||p.z<62)continue;
    const vertices=blocks.geometry.attributes.position;
    let lo=Infinity,hi=-Infinity;
    for(let j=0;j<vertices.count;j++){
      p.fromBufferAttribute(vertices,j).applyMatrix4(pose);
      assert.ok(dist(p.x,p.z,upper.pts)>1.36,'kerb across footpath at '+[p.x,p.z]);
      ray.ray.origin.set(p.x,p.y+1,p.z);
      const soil=ground(p.x,p.z),shelf=ray.intersectObject(footpath,false)[0]?.point.y;
      const h=p.y-Math.max(soil,shelf??soil);
      lo=Math.min(lo,h);
      hi=Math.max(hi,h);
    }
    assert.ok(lo<-.10&&hi>.05&&hi<.25,'loose stone at '+[p.x,p.z]);
    p.setFromMatrixPosition(pose);
    const {tx,tz}=distToPolylineWithTangent(p.x,p.z,upper.pts);
    if(dist(p.x-.1*tz,p.z+.1*tx,upper.pts)>dist(p.x,p.z,upper.pts))left++;
    else right++;
  }
  // Both rows stop at the lower ring, which carts use (B195).
  assert.ok(Math.max(left,right)>7&&Math.min(left,right)>3);
  for(let i=0;i<blocks.count;i++){
    blocks.getMatrixAt(i,pose);p.setFromMatrixPosition(pose);
    assert.ok(dist(p.x,p.z,LOWER_PERIPATOS)>ring.width*.5+.05,'kerb stone in the carriageway at '+[p.x,p.z]);
  }

  // Compare the clipped feather in the city batch against the independent
  // walkway meshes. Both the overlap and the outer shoulder must follow
  // the same rise, including the 2 m discrepancy near the shifted cliff.
  const verge=roads.getObjectByName('athens-road-moss-verges').children[0];
  const layers=new Map(),attributes=verge.geometry.attributes;
  for(let i=0;i<attributes.position.count;i++){
    p.fromBufferAttribute(attributes.position,i);
    if(p.x<-180||p.x>226||p.z<40||p.z>135)continue;
    layers.set([p.x,p.z].join(),[p.y,attributes.uv.getX(i)]);
  }
  let checked=0;
  for(const {name} of slopeWalks){
    const {position,uv}=roads.getObjectByName(name).geometry.attributes;
    let stride=1;
    while(uv.getY(stride)===0)stride++;
    for(let i=0;i<position.count;i+=stride)for(const j of [1,2,stride-3,stride-2]){
      p.fromBufferAttribute(position,i+j);
      const [y,u]=layers.get([p.x,p.z].join())??[];
      assert.ok(Math.abs(y-p.y-.009)<.00001,'misaligned gravel at '+[p.x,p.z]);
      assert.ok(Math.abs(u-(j===1||j===stride-2 ? .32 : 0))<1e-5);
      checked++;
    }
  }
  assert.ok(checked>2800);
});

test('the upper walk, sanctuary gate and stair landings follow the visible cliff',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync(new URL('..'+url,import.meta.url))));
  await loadAthensTerrain();
  const mat=new MeshBasicMaterial({side:DoubleSide});
  const roads=offlineMonument(()=>buildSouthSlopePeripatosTerrace(mat,mat));
  const stone=roads.getObjectByName('peripatos-analemmata-walls');
  const stairs=roads.getObjectByName('peripatos-stone-stair-flights');
  const {group,walkableHeightAt:walk}=buildAthensCrowds(null,{roads},{people:false});
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  world.populateStreetObstacles(group.userData.streetObstacleColliders);
  const ground=slopeSurface();
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  function top(mesh,x,z){
    ray.ray.origin.set(x,200,z);
    return ray.intersectObject(mesh,false)[0]?.point.y;
  }
  await t.test('the local sampler reproduces rendered triangles including shifted vertices',()=>{
    const terrain=new Mesh(buildAtticaCoreGeometry(),mat);
    let maxShift=0;
    for(const [x,z] of [[-68,82.62],[-31,86],[42.3,81.5],[65.3,73.34],
      [63.374,74.135],[110.172,72.635],[124.9,76.8],[125.5,99.4]]){
      const rock=top(terrain,x,z);
      assert.ok(Math.abs(ground(x,z)-rock)<.00001,'rock height at '+[x,z]);
      maxShift=Math.max(maxShift,Math.abs(heightAt(x,z)-rock));
    }
    assert.ok(maxShift>.35,'shift '+maxShift);
  });
  await t.test('each wall has a buried foot and exposed coping, including both former gaps',()=>{
    assert.equal(slopeWalls.length,17);
    assert.ok(stone.castShadow&&stone.receiveShadow);
    for(const {path,height,width} of slopeWalls){
      const [a,b]=path, x=a[0]*.57+b[0]*.43,z=a[1]*.57+b[1]*.43;
      const y=ground(x,z);
      assert.ok(top(stone,x,z)>y+height-.24,'buried coping at '+[x,z]);
      assert.match(world.resolveCapsule(x,z,y).hitTag??'',/peripatos:retaining|monument:asclepieion-approach/);
      const u=b[0]-a[0],v=b[1]-a[1],l=Math.hypot(u,v);
      ray.ray.direction.set(-v/l,0,u/l);
      ray.ray.origin.set(x+v/l*width,y-.18,z-u/l*width);
      const foot=ray.intersectObject(stone,false)[0];
      assert.ok(foot&&foot.distance<width,'exposed wall base at '+[x,z]);
      ray.ray.direction.set(0,-1,0);
    }
    for(const [x,z] of [[124.9,76.8],[125.5,99],[-68,82.62],[121.47,76.09]]){
      assert.ok(top(stone,x,z)>ground(x,z)+.11,'wall or gutter at '+[x,z]);
    }
  });
  await t.test('the staircase turns around the Odeion podium and both parapets stop a sidestep',()=>{
    const hall=MONUMENTS_406BCE.odeion_pericles;
    const [cx,cz]=hall.enu,rot=bearingToRotY(hall.bearingDeg);
    const c=Math.cos(rot),s=Math.sin(rot);
    for(const mesh of [stairs,stone,...slopeWalks.map(({name})=>roads.getObjectByName(name))]){
      const p=mesh.geometry.attributes.position;
      let gap=Infinity;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i)-cx,z=p.getZ(i)-cz;
        const dx=Math.abs(x*c-z*s)-hall.W/2,dz=Math.abs(x*s+z*c)-hall.L/2;
        gap=Math.min(gap,Math.max(dx,dz)-3.5);
      }
      assert.ok(gap>.3,mesh.name+' clips the Odeion podium by '+(-gap));
    }
    assert.ok(stairs.castShadow&&stairs.receiveShadow);
    const {pts,width}=slopeFlights[0];
    const [x,z]=pts.find(([,z])=>z===97);
    const feet=walk(x,z);
    for(const side of [-1,1]){
      const edge=x+side*width*.5;
      const rim=top(stairs,edge+side*.16,z);
      assert.ok(rim-feet>.65&&rim-feet<.98,'parapet height '+(rim-feet));
      assert.equal(world.resolveCapsule(edge-side*.16,z,feet).hitTag,'peripatos:stair-wall');
      assert.equal(world.resolveCapsule(edge-side*.16,z,rim+.45).hitTag,null);
    }
  });
  await t.test('the full central metre clears the cliff and carries the walker to the Tripods landing',()=>{
    const {position:p,uv}=roads.getObjectByName(slopeWalks[0].name).geometry.attributes;
    let stride=1,count=0;
    while(stride<p.count&&uv.getY(stride)===0)stride++;
    const mid=(stride-1)/2;
    const pt=i=>new Vector3().fromBufferAttribute(p,i);
    // Skip the two tapered ends, where beaten earth returns into soil.
    for(let i=mid+stride;i<p.count-2*stride;i+=stride){
      const l=pt(i-1),r=pt(i+1);
      assert.ok(Math.hypot(l.x-r.x,l.z-r.z)>=1&&Math.abs(l.y-r.y)<.08);
      for(const j of [i-1,i,i+1]){
        const a=pt(j),b=pt(j+stride);
        assert.ok(Math.abs(b.y-a.y)<.33*Math.hypot(b.x-a.x,b.z-a.z));
        for(const t of [.125,.33,.55,.8]){
          const {x,y,z}=a.clone().lerp(b,t);
          assert.ok(y-ground(x,z)>.06&&y-heightAt(x,z)>.06,'buried shelf at '+[x,z]);
          const tread=x>211?Math.max(y,top(stairs,x,z)??-Infinity):y;
          assert.ok(Math.abs(walk(x,z)-tread)<.016,'foot contact at '+[x,z]);
          count++;
        }
      }
    }
    assert.ok(count>6700);
  });
  await t.test('the parapet stands above the outer lane through both cliff cuts',()=>{
    const {position:p,uv}=roads.getObjectByName(slopeWalks[0].name).geometry.attributes;
    const sight=new Raycaster();
    let stride=1,count=0;
    while(uv.getY(stride)===0)stride++;
    for(let i=(stride-1)/2;i<p.count;i+=stride){
      const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
      if(!(x>10&&x<41||x>61&&x<102))continue;
      const dx=(p.getX(i+1)-x)/.53,dz=(p.getZ(i+1)-z)/.53;
      const u=x+1.4*dx,v=z+1.4*dz;
      const feet=walk(u,v);
      assert.ok(feet>y-.17&&feet<y+.03,'low shoulder at '+[x,z,feet-y]);
      assert.equal(world.resolveCapsule(u,v,feet).hitTag,null);
      const edgeX=x+2.25*dx,edgeZ=z+2.25*dz;
      const rise=top(stone,edgeX,edgeZ)-feet;
      assert.ok(rise>.54&&rise<.81,'missed parapet at '+[x,z]);
      assert.equal(world.resolveCapsule(edgeX,edgeZ,feet).hitTag,'peripatos:retaining');
      // Measure actual recessed beds from the downhill side. A drawn
      // joint alone cannot catch the low sun across both stone faces.
      const bed=.43*Math.floor(y/.43);
      // The lowest course is bedded in the hill and shows no joint.
      if((i-(stride-1)/2)%(4*stride)===0&&ground(x+2.65*dx,z+2.65*dz)<bed-.3){
        sight.ray.direction.set(-dx,0,-dz).normalize();
        const face=h=>{
          sight.ray.origin.set(x+3.12*dx,bed+h,z+3.12*dz);
          return sight.intersectObject(stone,false)[0]?.distance??Infinity;
        };
        const depth=face(0)-Math.max(face(-.105),face(.105));
        if(y-bed>.3)assert.ok(depth>.008&&depth<.02,'bed joint at '+[x,z,depth,bed,y]);
      }
      // Where the shifted rock climbs sharply, earth must terminate in
      // the cut. Otherwise detached gravel strips float on the cliff face.
      for(const j of [i-4,i-3])assert.ok(p.getY(j)<y+.2);
      count++;
    }
    assert.ok(count>95);
  });
  await t.test('the first landing of each descent meets the visible gravel without a drop',()=>{
    const upper=roads.getObjectByName(slopeWalks[0].name);
    // The path down to the Odeion overlaps the main walk at its head.
    const side=roads.getObjectByName(slopeWalks[1].name);
    for(const {pts,width} of slopeFlights){
      const [[x,z],[x1,z1]]=pts;
      const length=Math.hypot(x1-x,z1-z),tx=(x1-x)/length,tz=(z1-z)/length;
      const outer=width/2-.48;
      for(const lane of [-outer,-outer/2,0,outer/2,outer]){
        let last;
        for(let i=-14;i<9;i++){
          const d=i*.071+.016;
          const a=x+d*tx+lane*tz,b=z+d*tz-lane*tx;
          const feet=walk(a,b);
          const surface=Math.max(...[upper,side,stairs].map(m=>top(m,a,b)??-Infinity));
          assert.ok(Math.abs(feet-surface)<.05,'lost landing at '+[a,b,feet,surface,walk(a,b)]);
          assert.equal(world.resolveCapsule(a,b,feet).hitTag,null);
          if(last)assert.ok(Math.abs(feet-last)<.16,'sudden drop at '+[a,b,feet-last]);
          last=feet;
        }
      }
    }
  });
  await t.test('the last flags drain onto the lower paths without a high step at either edge',()=>{
    const trails=slopeWalks.slice(1).map(w=>roads.getObjectByName(w.name));
    for(const {pts,width} of slopeFlights){
      const [[x0,z0],[x,z]]=pts.slice(-2);
      const length=Math.hypot(x-x0,z-z0),tx=(x-x0)/length,tz=(z-z0)/length;
      // Keep the 38 cm capsule inside the dressed edges on the bend.
      const outer=width/2-.42;
      for(const lane of [-outer,-outer/2,0,outer/2,outer]){
        let last;
        for(const d of [-.58,-.39,-.21,-.085,-.018,.018,.085,.21,.39]){
          const a=x+d*tx+lane*tz,b=z+d*tz-lane*tx;
          const feet=walk(a,b);
          const slab=top(stairs,a,b);
          const path=Math.max(ground(a,b),...trails.map(m=>top(m,a,b)??-Infinity));
          if(d<0)assert.ok(slab>path+.005,'buried flag at '+[a,b]);
          if(d===-.018)assert.ok(slab-path<.095,'exposed edge at '+[a,b]);
          const visible=Math.max(path,slab??-Infinity);
          assert.ok(Math.abs(feet-visible)<.036,'lost lower landing at '+[a,b]);
          assert.equal(world.resolveCapsule(a,b,feet).hitTag,null);
          if(last)assert.ok(Math.abs(last-feet)<.11,'abrupt exit at '+[a,b]);
          last=feet;
        }
      }
    }
  });
  await t.test('walkers stay in their lane and turn back without sliding sideways at either end',()=>{
    const pre=peripatosWalk();
    assert.ok(pre.total>365);
    for(const laneOffset of [.385,.487]){
      const agent={pre,dir:1,u:0,speed:1/pre.total,laneOffset};
      let last;
      for(let metres=0;metres<2*pre.total+.22;metres+=.115){
        const p=streetStep(agent,metres);
        const x=p.x-p.tz*p.lane,z=p.z+p.tx*p.lane,feet=walk(x,z);
        assert.ok(feet>=ground(x,z)-.01,'buried at '+[x,z]);
        assert.equal(world.resolveCapsule(x,z,feet).hitTag,null,'blocked at '+[x,z]);
        assert.ok(Math.abs(p.metres-metres)<1e-8);
        if(last){
          const dx=x-last.x,dz=z-last.z;
          assert.ok(Math.hypot(dx,dz)<.146&&Math.abs(feet-last.feet)<.13,'lurch at '+[x,z]);
          assert.ok(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw)>.083,'slip at '+[x,z]);
        }
        last={x,z,feet};
      }
    }
  });
  await t.test('both sides of every flight and the centre stay above the hillside',()=>{
    const audit=stairs.parent.userData.stairAudit;
    assert.equal(audit.flights,3);
    assert.ok(audit.minRiser>=.17&&audit.maxRiser<=.2&&audit.minTread>=.34&&audit.maxTread<=.42+1e-10);
    let count=0;
    for(const {pts,width} of slopeFlights)for(let j=1;j<pts.length;j++){
      const [x0,z0]=pts[j-1],[x1,z1]=pts[j];
      const len=Math.hypot(x1-x0,z1-z0),n=Math.ceil(len/.185);
      for(let i=0;i<n;i++)for(const across of [-.91,-.45,0,.45,.91]){
        const t=(i+.57)/n,u=width*.5*across/len;
        const x=x0+(x1-x0)*t+(z1-z0)*u,z=z0+(z1-z0)*t-(x1-x0)*u;
        const y=top(stairs,x,z);
        assert.ok(y>ground(x,z)+.01,'missing or buried tread at '+[x,z]);
        assert.ok(Math.abs(walk(x,z)-y)<.035,'stair contact at '+[x,z]);
        if(Math.abs(across)<=.45)assert.equal(world.resolveCapsule(x,z,y).hitTag,null,'blocked stair at '+[x,z]);
        count++;
      }
    }
    assert.ok(count>2600);
  });
});
