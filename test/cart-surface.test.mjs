import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three/webgpu';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {CART_ROUTES,HALF_TRACK} from '../src/city/cart-routes.js';
import {cartPath,cartPose,seatMovingCart,tireRadius} from '../src/living/cart-motion.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {agoraSurface} from '../src/city/procession-dressing.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';

test('the stair flights and theatre apron leave both wagon tracks on the graded road',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync(new URL('..'+url,import.meta.url))));
  await loadAthensTerrain();
  const roads=offlineMonument(buildAthensRoadsAndWaterworks);
  roads.updateMatrixWorld();
  const {walkableHeightAt:walk}=buildAthensCrowds(null,{roads},{people:false});
  const cart=new Group(),point=new Vector3();
  // A clear carriageway alone would also pass if all stairs disappeared.
  // Follow the pedestrian strip on each of the six longer climbs.
  const stair=agoraSurface(roads,(x,z)=>atticaGround(x,z)-.32,['athens-steep-road-stairs-mesh']);
  // The Odeion detour is upstream of the theatre apron and west flight.
  // Anchor these runs to the same world positions on the unchanged tail.
  const ring=cartPath(ANCIENT_ROADS.find(r=>r.id==='peripatos'));
  const downstream=(a,b)=>[a,b].map(s=>ring.total-(1210.5087595769694-s));
  // The head of the workshop street was re-routed below the Tholos (D28).
  const works=cartPath(ANCIENT_ROADS.find(r=>r.id==='street_of_marble_workers'));
  const tail=(a,b)=>[a,b].map(s=>works.total-(823.0362-s));
  for(const [roadId,lane,runs] of [
    ['peripatos',-1.5,[[409,430]]],
    ['street_of_marble_workers',1.54,[tail(407,416),tail(611,684)]],
    ['acharnian_road',-2.79,[[30,46]]],
  ]){
    const pre=cartPath(ANCIENT_ROADS.find(r=>r.id===roadId));
    const grade=agoraSurface(roads,atticaGround,['road-'+roadId]);
    for(const [start,end] of runs)for(let s=start;s<=end;s+=.05){
      const {x,z}=cartPose({pre,lane,dir:1,u:s/pre.total,turn:0});
      const tread=stair(x,z),rise=tread-grade(x,z);
      assert.ok(rise>.002&&rise<.21,'missing or misaligned tread '+[roadId,s,rise]);
      assert.ok(Math.abs(walk(x,z,'wheel')-tread)<.01,'stone contact '+[roadId,s]);
      assert.ok(Math.abs(walk(x,z)-tread)<.016,'pedestrian support '+[roadId,s]);
    }
  }

  // The player capsule is 84 cm across. Verify the whole strip,
  // including both sides of the walker nearest the wagon's turn.
  const route=cartPath(ANCIENT_ROADS.find(r=>r.id==='acharnian_road'));
  for(let s=30;s<=46;s+=.10)for(const lane of [-3.21,-2.37]){
    const {x,z}=cartPose({pre:route,lane,dir:1,u:s/route.total,turn:0});
    assert.ok(Math.abs(walk(x,z,'wheel')-stair(x,z))<.01,'stair width '+[s,lane]);
  }
  // Distances along the surveyed lines, covering the steep stretches
  // and the oblique crossing of the paved forecourt of Dionysus.
  for(const [roadId,runs] of [
    ['peripatos',[[186,220],[405,434],[555,758],downstream(686,741),downstream(1064,1114)]],
    ['street_of_marble_workers',[tail(177,188),tail(396,420),tail(606,690)]],
    ['acharnian_road',[[42.62,51]]],
  ]){
    const pre=cartPath(ANCIENT_ROADS.find(r=>r.id===roadId));
    const {lane}=CART_ROUTES.find(r=>r.roadId===roadId);
    const grade=agoraSurface(roads,atticaGround,['road-'+roadId]);
    // The upper gravel walk is a second draped mesh over the ring
    // between the stair landing and the corner of the Odeion.
    const crossing=roadId==='peripatos' ? agoraSurface(roads,grade,['road-peripatos-sacred-walkway']):grade;
    for(const [start,end] of runs)for(const dir of [-1,1]){
      const last=new Map();
      for(let s=start;s<=end;s+=.085){
        const {x,z,tx,tz}=cartPose({pre,lane,dir,u:s/pre.total,turn:0});
        seatMovingCart(cart,x,z,tx,tz,walk);
        cart.updateMatrix();
        for(const w of [-HALF_TRACK,HALF_TRACK]){
          point.set(w,.56,.05).applyMatrix4(cart.matrix);
          const surface=s>=555&&s<=562?crossing:grade;
          const diff=walk(point.x,point.z,'wheel')-surface(point.x,point.z);
          if(last.has(w))assert.ok(last.get(w).distanceTo(point)<.155,'wheel jump at '+[roadId,s]);
          last.set(w,point.clone());
          // The worn apron is up to 45 mm above the gravel beneath it.
          assert.ok(diff<.05,'obstruction '+[roadId,s,diff]);
          let low=Infinity;
          for(let i=-6;i<=6;i++){
            const a=i*.13;
            point.set(w,.56-tireRadius*Math.cos(a),.05+tireRadius*Math.sin(a)).applyMatrix4(cart.matrix);
            low=Math.min(low,point.y-walk(point.x,point.z,'wheel'));
          }
          assert.ok(low>-.019&&low<.01,'rim contact '+[roadId,s,low]);
        }
      }
    }
  }
});
