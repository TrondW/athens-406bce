import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {eastRingCrossing} from '../src/city/agrai.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,RING_CROSSING,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {atBrook,walledFrom,walledTo} from '../src/world/eridanos-bed.js';
import {streetSpans} from '../src/city/street-footbridges.js';
import {cityPlan} from '../src/city/city-plan.js';
import {runs} from '../src/city/stone-streets.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

let bridges,deck,channel,street,walk,point,west,banks;
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    const ctx=new Proxy({},{get:()=>()=>ctx});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    globalThis.Image=class {};
    const roads=buildAthensRoadsAndWaterworks();
    roads.updateMatrixWorld(true);
    bridges=roads.getObjectByName('athens-stream-bridges');
    deck=bridges.getObjectByName('eridanos-timber-footbridge');
    street=roads.getObjectByName('road-panathenaic_way');
    channel=roads.getObjectByName('stream-eridanos-east');
    west=roads.getObjectByName('stream-eridanos-west');
    banks=roads.getObjectByName('athens-stream-embankments');
    walk=buildAthensCrowds(null,{roads},{people:false}).walkableHeightAt;
    const {x,z}=new T.Box3().setFromObject(deck).getCenter(new T.Vector3());
    const {tx,tz}=distToPolylineWithTangent(x,z,ANCIENT_STREAMS.eridanos.pts);
    point=(u,v)=>[x+u*tx-v*tz,z+u*tz+v*tx];
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document;else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image;else globalThis.Image=Image;
  }
});

function down([x,z],object){
  const start=new T.Vector3(x,heightAt(x,z)+5,z);
  return new T.Raycaster(start,new T.Vector3(0,-1,0)).intersectObject(object,true);
}

test('the Eridanos crossing spans the water with a level timber bed and no midstream piers',()=>{
  assert.equal(bridges.getObjectByName('athens-culvert-mouths'),undefined);
  const mat=createGLFinishes().convert(deck.material,deck);
  assert.ok(mat.map&&mat.normalMap&&mat.roughnessMap&&mat.vertexColors);
  assert.ok(deck.userData.walkable);
  for(const offset of [-.9,0,.9])for(let i=-9;i<=9;i++){
    const p=point(offset,i*.25);
    const water=down(p,channel)[0],support=down(p,bridges);
    assert.ok(water);
    assert.ok(support.length&&support.every(hit=>hit.object===deck));
    assert.ok(support[0].point.y-water.point.y>.7);
    assert.ok(Math.abs(walk(...p)-support[0].point.y)<.025);
  }
  const center=point(0,0);
  const underside=new T.Raycaster(new T.Vector3(center[0],heightAt(...center)+.5,center[1]),new T.Vector3(0,1,0));
  assert.ok(underside.intersectObject(deck)[0].point.y-down(center,channel)[0].point.y>.38);
});

test('both approaches connect the foot sampler from grade to the deck one step at a time',()=>{
  for(const u of [-1,-.5,0,.5,1]){
    let last;
    for(let i=-120;i<=120;i++){
      const v=i*.05, p=point(u,v), y=walk(...p);
      if(last!==undefined)assert.ok(Math.abs(y-last)<.20,'step at '+u+', '+v+' from '+last+' to '+y+' near '+p);
      if(Math.abs(v)===6)assert.ok(y-heightAt(...p)<.09);
      if(Math.abs(v)<3.3)assert.ok(y-heightAt(...p)>1.14);
      last=y;
    }
  }
});

test('the abandoned dry crossing is empty and the Panathenaic street still crosses at its centreline',()=>{
  for(let x=-378;x<=-372;x++)for(let z=-541;z<=-535;z++)assert.equal(down([x,z],bridges).length,0);
  const p=[-453.9,-555.5];
  const route=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way');
  assert.ok(distToPolylineWithTangent(...p,route.pts).dist<.15);
  assert.ok(distToPolylineWithTangent(...p,ANCIENT_STREAMS.eridanos.pts).dist<.15);
  assert.ok(down(p,street).length);
  assert.equal(down(p,bridges).length,0);
  assert.ok(Math.abs(walk(...p)-down(p,street)[0].point.y)<.05);
});

test('the full Panathenaic road clears both banks and the water disappears beneath stone lintels',()=>{
  const route=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way');
  const pts=ANCIENT_STREAMS.eridanos.pts;
  for(const mesh of [channel,west,...banks.children,...bridges.children]){
    if(!mesh.isMesh)continue;
    const p=mesh.geometry.attributes.position;
    let checked=0;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i);
      if(Math.abs(x+454)>21||Math.abs(z+555)>8)continue;
      const clearance=distToPolylineWithTangent(x,z,route.pts).dist-route.width/2;
      assert.ok(clearance>.035,'road intrusion at '+[x,z,clearance]);
      checked++;
    }
    if(mesh===channel||mesh===west)assert.ok(checked>12);
  }
  for(const [water,x,sign] of [[channel,-437.2,1],[west,-470,-1]]){
    const i=pts.findIndex(p=>p[0]<x);
    const [a,b]=pts[i-1],[c,d]=pts[i];
    const slope=(d-b)/(c-a),scale=Math.hypot(1,slope),z=b+(x-a)*slope;
    for(const v of [-1.4,1.4]){
      const p=[x+(sign-v*slope)/scale,z+(v+sign*slope)/scale];
      const surface=down(p,water)[0];
      assert.ok(surface&&down(p,bridges)[0]);
      const up=new T.Raycaster(surface.point,new T.Vector3(0,1,0));
      const headroom=up.intersectObject(bridges,true)[0].distance;
      assert.ok(headroom>.48&&headroom<.68);
    }
    // The road runs diagonally. Opposing parapets sit at different
    // stations, over the actual river line at each edge of the street.
    const t=sign*11.1;
    const p=[-453.9+t,-555.5+t/8];
    const wall=down(p,bridges)[0];
    assert.ok(wall&&wall.point.y-heightAt(...p)>.68);
  }
});

test('both collector crossings carry traffic over open water',()=>{
  const decks=bridges.getObjectByName('eridanos-road-decks');
  for(const {point,half,skew,ramps,road,x} of [RING_CROSSING,eastRingCrossing]){
    const street=ANCIENT_ROADS.find(r=>r.id===road);
    for(const offset of [-.75,-.4,0,.4,.75]){
      let last;
      for(let j=-(ramps[0]+4)*10;j<=(ramps[1]+4)*10;j++){
        const v=j*.1,p=point(half*offset+skew*v,v),feet=walk(...p);
        assert.ok(distToPolylineWithTangent(...p,street.pts).dist<street.width/2);
        if(last!==undefined)assert.ok(Math.abs(feet-last)<.215,'step on '+[road,offset,v]);
        last=feet;
        if(Math.abs(v)>2.3||j%3!==0)continue;
        const water=down(p,x>0?channel:west)[0],deck=down(p,decks)[0];
        assert.ok(water&&deck,'gap at '+p);
        assert.ok(Math.abs(feet-deck.point.y)<.025,'deck contact at '+p);
        const up=new T.Raycaster(water.point,new T.Vector3(0,1,0));
        assert.ok(up.intersectObject(bridges,true)[0].distance>.2,'underside at '+p);
      }
    }
  }
});

test('a planned street that goes on behind the stream has a bridge of its own width',()=>{
  assert.deepEqual(streetSpans().map(o=>o.street),['f076.2']);
  for(const {street,x,z,point,skew,half,ramps} of streetSpans()){
    const {width}=cityPlan().streets.find(s=>s.id===street);assert.ok(half*2>=width);
    for(const offset of [-.7,0,.7]){
      let last;
      for(let v=-(ramps[0]+4);v<=ramps[1]+4;v+=.1){
        const p=point(half*offset+skew*v,v),feet=walk(...p);
        if(last!==undefined)assert.ok(Math.abs(feet-last)<.215,'step on '+[street,offset,v]);last=feet;
        if(Math.abs(v)<2.3)assert.ok(down(p,channel)[0]&&feet-down(p,channel)[0].point.y>.5,'open water at '+p);
      }
    }
    // Its paving does not run on through the bed of the stream.
    for(const r of runs())for(let s=0;s<r.length;s+=.5)assert.ok(r.id.split('~')[0]!==street||Math.hypot(r.origin[0]+r.u[0]*s-x,r.origin[1]+r.u[1]*s-z)>4);
  }
});

test('joists keep their width between oblique banks and grain follows each timber',()=>{
  const {position:p,normal:n,uv}=bridges.getObjectByName('eridanos-road-decks').geometry.attributes;
  for(const {x,z,yaw,skew,half} of [RING_CROSSING,eastRingCrossing]){
    const c=Math.cos(yaw),s=Math.sin(yaw),stretch=Math.hypot(1,skew);
    const v=k=>(p.getX(k)-x)*s+(p.getZ(k)-z)*c;
    const u=k=>(p.getX(k)-x)*c-(p.getZ(k)-z)*s;
    const cross=k=>(u(k)-v(k)*skew)/stretch;
    let beams=0,boards=0,edges=0;
    for(let i=0;i<p.count;i+=3){
      // Each downward face is a full rectangle, clear of the arris.
      if(n.getY(i)>-.97||Math.abs(v(i))>3.41||Math.abs(cross(i))>half/stretch+.04)continue;
      const vertices=[i,i+1,i+2];
      const range=f=>Math.max(...vertices.map(f))-Math.min(...vertices.map(f));
      const joist=range(v)>6.7;
      if(range(v)>6.78){
        assert.ok(range(cross)>.21&&range(cross)<.22);
        edges++;
      }else if(joist){
        assert.ok(range(cross)>.34&&range(cross)<.4);
        beams++;
      }else{
        assert.ok(range(v)<.2);
        boards++;
      }
      for(const k of [i+1,i+2]){
        const dx=u(k)-u(i),dz=v(k)-v(i);
        const length=joist?(skew*dx+dz)/stretch:dx;
        const width=joist?cross(k)-cross(i):dz;
        assert.ok(Math.abs(uv.getY(k)-uv.getY(i)-length*.61)<.0002);
        assert.ok(Math.abs(uv.getX(k)-uv.getX(i)-width*.76)<.0002);
      }
    }
    assert.ok(beams>=12&&boards>=150&&edges===4);
  }
});

test('the Painted Stoa and Acharnian road stand clear of the channel between the two mouths',()=>{
  for(let x=-410;x<=-322;x++){
    const z=(x+290)/8-535;
    for(const offset of [-2.92,-1,0,1,2.92]){
      const p=[x-offset/8,z+offset];
      assert.equal(down(p,channel).length,0);
      assert.equal(down(p,banks).length,0);
    }
  }
  for(const [x,d] of [[-318,1],[-414,-1]]){
    const z=(x+290)/8-535;
    for(const side of [-1,1]){
      const p=[x+d-1.4*side/8,z+d/8+1.4*side];
      const surface=down(p,channel)[0],roof=down(p,bridges)[0];
      assert.ok(surface&&roof);
      const up=new T.Raycaster(surface.point,new T.Vector3(0,1,0));
      const soffit=up.intersectObject(bridges,true)[0];
      assert.ok(soffit.distance>.42&&soffit.point.y<roof.point.y-.2);
    }
  }
});

test('the open Eridanos descends through both reaches without exposing the bed or the masonry foot',()=>{
  const core=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  const soil=(x,z)=>atticaGround(x,z,core);
  let above=Infinity,sections=0;
  for(const mesh of [channel,west]){
    const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i+=6){
      const h=p.getY(i);
      assert.equal(h,p.getY(i+1));
      // The brook outside the wall is laid after the walled reach, so the count starts again there.
      if(!i||p.getX(i)-p.getX(i-6)>100)above=Infinity;
      // The brook outside the wall stands in level pools between its sills.
      assert.ok(h<=above&&(atBrook(p.getX(i)-1)||atBrook(p.getX(i)+1)?h>=p.getY(i+2):h>p.getY(i+2)));
      above=p.getY(i+2);
      // The middle of a wide, level section may be dry even with
      // submerged edges. Check both triangles and their diagonal.
      for(let j=0;j<=4;j++)for(let k=0;k<=12;k++){
        const t=j/4,u=k/12;
        const sample=f=>t+u<=1?f(i)*(1-t-u)+f(i+1)*u+f(i+2)*t:
          f(i+1)*(1-t)+f(i+2)*(1-u)+f(i+4)*(t+u-1);
        const x=sample(q=>p.getX(q)),z=sample(q=>p.getZ(q));
        assert.ok(sample(q=>p.getY(q))>soil(x,z)+(atBrook(x-1)||atBrook(x+1)?.015:.05));   // the brook runs thin over its sills
      }
      sections++;
    }
  }
  assert.ok(sections>1150);
  for(const m of banks.children){
    if(!m.geometry.userData.dressedBank)continue;
    const {position:p,uv}=m.geometry.attributes;
    for(let i=0;i<p.count;i++){
      if(uv.getX(i)!==0&&uv.getX(i)!==1)continue;
      assert.ok(p.getY(i)<soil(p.getX(i),p.getZ(i))-.2);
    }
  }
});

test('both banks retain at least 15 cm of freeboard along the approach to the Sacred Gate',()=>{
  // Take each section directly from the water ribbon. Its first triangle
  // begins on the two opposing edges, 44 cm in from the coping centres.
  const vertices=west.geometry.attributes.position;
  let checks=0;
  for(let i=0;i<vertices.count;i+=6){
    const a=new T.Vector3().fromBufferAttribute(vertices,i);
    if(a.x<-690||a.x>-470)continue;
    const b=new T.Vector3().fromBufferAttribute(vertices,i+1);
    const normal=b.clone().sub(a).normalize();
    for(const p of [a.addScaledVector(normal,-.44),b.addScaledVector(normal,.44)]){
      const crest=down([p.x,p.z],banks)[0];
      assert.ok(crest&&crest.point.y-p.y>=.1499,'low or missing bank at '+[p.x,p.z]);
      checks++;
    }
  }
  assert.ok(checks>=240);
});

test('Eridanos coping carries a continuous cut over both shoulders and staggered beds below',()=>{
  const gl=createGLFinishes();
  let map,rough=0,dressed=0;
  for(const mesh of banks.children){
    if(mesh.material.name!=='athens-mossy-stream-bank-pbr')continue;
    const m=gl.convert(mesh.material,mesh);
    assert.equal(m.userData.glFinish,'rubble');
    if(!mesh.geometry.userData.dressedBank){
      rough++;
      assert.ok(!m.aoMap&&!m.bumpMap&&!m.roughnessMap);
      continue;
    }
    dressed++;
    assert.ok(m.vertexColors&&m.roughnessMap?.channel===1);
    const film=m.roughnessMap.image;
    for(let k=0;k<film.height;k+=17){
      const offset=k*film.width*2;
      assert.ok(film.data[offset+1]<135);
      assert.ok(film.data[offset+film.width*2-1]>248);
    }
    map??=m.aoMap;
    assert.ok(m.aoMap===map&&m.bumpMap===map&&m.bumpScale>0);
  }
  assert.ok(dressed>1&&rough>0);
  assert.ok(map.generateMipmaps);
  const {data,width,height}=map.image;
  const read=(u,metres)=>data[Math.floor(u*width)+width*Math.floor(.5*metres*map.repeat.y*height)];
  for(const u of [.24,.34,.5,.66,.76]){
    assert.ok(read(u,.31)<90);
    assert.ok(read(u,1.01)>225);
  }
  for(const u of [.2,.8]){
    assert.ok(read(u,.31)>160);
    assert.ok(read(u,1.01)<90);
  }
  gl.dispose();
});

test('both sides of the channel meet darkened masonry just above the waterline',()=>{
  const walls=banks.children.filter(m=>m.geometry.userData.dressedBank);
  const ray=new T.Raycaster();
  let checked=0;
  for(const water of [channel,west]){
    const g=water.geometry.index?water.geometry.toNonIndexed():water.geometry;
    const p=g.attributes.position;
    const point=i=>new T.Vector3().fromBufferAttribute(p,i);
    for(let i=0;i<p.count;i+=48){
      const a=point(i).lerp(point(i+2),.5),b=point(i+1).lerp(point(i+4),.5);
      if(Math.max(a.x,b.x)>walledFrom-1||Math.min(a.x,b.x)<walledTo+1)continue; // no masonry along the brook
      for(const sign of [-1,1]){
        ray.ray.origin.lerpVectors(a,b,.5);
        ray.ray.origin.y+=.024;
        ray.ray.direction.subVectors(b,a).normalize().multiplyScalar(sign);
        const [stone]=ray.intersectObjects(walls,false);
        assert.ok(stone&&stone.distance<a.distanceTo(b)*.5);
        const {color,uv1}=stone.object.geometry.attributes;
        const f=stone.face,q=stone.barycoord;
        const read=t=>t.getX(f.a)*q.x+t.getX(f.b)*q.y+t.getX(f.c)*q.z;
        assert.ok(read(color)<.65&&read(uv1)<.39);
        checked++;
      }
    }
    if(g!==water.geometry)g.dispose();
  }
  assert.ok(checked>160,'only '+checked);
});
