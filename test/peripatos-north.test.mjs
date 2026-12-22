import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ANCIENT_ROADS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {agoraSurface} from '../src/city/procession-dressing.js';
import {slopeSurface} from '../src/city/peripatos-stone.js';
import {northScree} from '../src/city/peripatos-north.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';

test('uphill scree and oat clumps leave the gravel and shoulders clear',()=>{
  const road=ANCIENT_ROADS.find(r=>r.id==='peripatos');
  const stone=[],oats=[];
  northScree(road,(x,z)=>x+z,stone,oats);
  assert.ok(stone.length>80&&oats.length>120);
  for(const sp of [...stone,...oats]){
    const clearance=distToPolylineWithTangent(sp.x,sp.z,road.pts).dist-road.width/2;
    assert.ok(clearance>.8*sp.sx+.28,'verge overlap '+[sp.x,sp.z]);
    assert.ok(sp.y<sp.x+sp.z&&sp.y>sp.x+sp.z-.06);
  }
});

test('the northern Peripatos carries both lanes on a continuous retained bench',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync(new URL('..'+url,import.meta.url))));
  await loadAthensTerrain();
  const roads=offlineMonument(buildAthensRoadsAndWaterworks);
  const {group,walkableHeightAt:walk}=buildAthensCrowds(null,{roads},{people:false});
  const route=ANCIENT_ROADS.find(r=>r.id==='peripatos').pts.slice(1,5);
  const soil=slopeSurface(),gravel=agoraSurface(roads,soil,['road-peripatos']);
  const crest=agoraSurface(roads,soil,['peripatos-north-retaining']);
  const stone=agoraSurface(roads,gravel,['athens-steep-road-stairs-mesh']);
  let rows=0;
  for(let i=1;i<route.length;i++){
    const [x,z]=route[i-1],[a,b]=route[i],length=Math.hypot(a-x,b-z);
    const u=(a-x)/length,v=(b-z)/length;
    for(let s=0;s<length;s+=.32){
      const px=x+u*s,pz=z+v*s;
      const point=w=>[px-v*w,pz+u*w];
      for(const w of [-1.65,0,1.65]){
        const p=point(w);
        assert.ok(gravel(...p)>soil(...p)+.018,'exposed soil '+[...p,w,gravel(...p)-soil(...p)]);
        assert.ok(Math.abs(walk(...p)-stone(...p))<.018,'walking contact '+p);
      }
      if(px< -127||px>166)continue;
      const rise=gravel(...point(1.9))-gravel(...point(-1.9));
      assert.ok(Math.abs(rise)<.14,'crossfall '+[px,pz,rise]);
      const cap=crest(...point(-2.41))-gravel(...point(-2.1));
      assert.ok(cap>.28&&cap<.57,'unretained edge '+[px,pz,cap]);
      rows++;
    }
  }
  assert.ok(rows>940);
  const walls=group.userData.streetObstacleColliders.stoneObstacles.filter(q=>
    q.tag==='peripatos:retaining'&&q.cz< -54&&q.cx> -149);
  assert.ok(walls.length>230);
  for(const q of walls){
    const gap=distToPolylineWithTangent(q.cx,q.cz,route).dist-q.halfD;
    assert.ok(gap>2.02,'wall narrows cartway '+[q.cx,q.cz]);
    assert.ok(q.minY<soil(q.cx,q.cz)&&q.maxY>soil(q.cx,q.cz),'wall seating');
  }
});
