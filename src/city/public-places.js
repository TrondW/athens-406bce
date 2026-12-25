// What the open blocks of the planned quarters are for: well squares, small
// local markets, yards for pack animals and walled orchards. The kinds are
// attested for Athens or for Greek towns of the time. Every position here is
// invented, like the invented streets around them.
import {grows,habitOf} from '../plants/year.js';
import {leafChart} from '../plants/leaf-chart.js';
import {grandBoxes} from './grand-plots.js';
import {layWalkFloors} from './palaistra-floors.js';
import {Group,Mesh,MeshStandardMaterial,DoubleSide,Vector3} from 'three/webgpu';
import {RNG} from '../core/rng.js';
import {onPlot} from '../world/home-site.js';
import {anchors,cityPlan,contains,corners,edgeDistance,grain,inQuarter,lowWall,overlap} from './city-plan.js';
import {siteGates,sitePlan,sitePoint,yardThings} from './lost-sites.js';
import {footprint} from './agora-quarters.js';
import {ANCIENT_ROADS,distToPolylineWithTangent,roadTrace,roadWidthAt} from './athens_master_plan.js';
import {placeAt} from './place-index.js';
import {placeShape} from './place-shapes.js';
import {kitMaterial,surfaced} from '../world/sanctuary-surface.js';
import {statueModel} from '../world/sanctuary-statues.js';
import {placeStatue} from '../sculpt/gallery.js';
import {sanctuaryOpen,sanctuaryReach,sanctuarySolid,sized} from '../world/sanctuary-kit.js';
import {gymnasiumOpen,gymnasiumReach,gymnasiumSolid,gymnasiumWalls} from '../world/gymnasium-kit.js';
import {gateAt} from './planned-quarter.js';
import {vaseGroup,vaseMaterial,vaseSets,vasesReady} from '../world/museum-vases.js';
import {potteryTables} from './market-pitches.js';
import {healingSlabs,streetShrine} from '../world/base-reliefs.js';
import {setSmall} from '../world/small-places.js';
import {roadsideMarkers} from './kerameikos-plots.js';
import {remote} from './place-models.js';
import {hallRoom,lightRoom} from '../core/cella-light.js';
import {frameShare} from '../core/frame-share.js';
import {fires} from '../materials/fire-kit.js';
import {workYards,yardSolids} from './work-yards.js';
import {areopagusRock,rockAt,rockSolids} from '../world/areopagus-rock.js';
import {cragAt,lykabettosRock} from '../world/lykabettos-rock.js';
import {offGround,openGroundSolids,openPlaces} from './open-ground.js';
import {settled} from '../world/settle.js';
import {placeSolids,placeTreads} from '../data/place-solids.js';

// Shrine images that have a detailed cast in the gallery of statues: figure, finish, height.
const casts={hero:['elder','bronze',1.9],heroBronze:['young','bronze',1.9],kore:['maiden','saffron',1.3],koreRed:['maiden','white',1.1],
  demeter:['maiden','saffron',1.95],persephone:['maiden','white',1.7],artemis:['lemnia','bronze',1.7]};
const cast=(o,ground)=>{
  const c=typeof location!=='undefined'&&!/renderer=webgpu|hdr=1/.test(location.search)&&casts[o.statue];if(!c)return false;
  placeStatue({figure:c[0],finish:c[1],x:o.x,y:(o.y??ground(o.x,o.z))+(o.lift??0),z:o.z,ry:o.yaw,scale:c[2]/2});return true;
};
const wares=['potter','cheeses','lamps','garlicRail','butcher','birdCages','figurines','fishStall','perfume','wineskins','sausages','books','charcoal','packSaddle','faggots'];
let cached;
// Frames are {x,z,yaw,w,d} with half sizes, as for the house lots.
export function publicPlaces(){
  if(cached)return cached;
  const stalls=[],stables=[],trees=[],benches=[],gardens=[],crafts4=[],doors=[],{squares,lots,blocks}=cityPlan();
  for(const sq of squares){
    const g=grain(sq.polygon),rng=new RNG('place/'+sq.id),[a,b]=g.u,yaw=Math.atan2(-b,a),own=lots.filter(l=>l.block===sq.id);
    const at=(u,v)=>[g.centre[0]+a*u-b*v,g.centre[1]+b*u+a*v];
    const fits=(o,margin)=>corners(o).every(p=>contains(sq.polygon,p)&&edgeDistance(sq.polygon,p)>margin)&&!own.some(l=>overlap(l,{...o,w:o.w+1.2,d:o.d+1.2}));
    if(sq.use==='market'){
      // Booths of about two metres stand back to back, with an aisle in front.
      const pitch=2.35,depth=2.05,aisle=2.5;let k=rng.int(0,wares.length-1);
      const rows=Math.min(4,Math.max(1,Math.floor((g.short-9)/(2*depth+aisle))));
      for(let r=0;r<rows;r++)for(const side of [-1,1]){
        const v=(r-(rows-1)/2)*(2*depth+aisle)+side*depth/2;
        // One trade to a run of three or four booths.
        const run=Math.min(g.long/2-6,g.long*.34,19);
        for(let u=-run,n=0;u<run;u+=pitch,n++){
          if(n%3===2){u+=.9;k++}
          if(rng.random()<.2)continue;
          const [x,z]=at(u,v),o={x,z,yaw:yaw+(side<0?Math.PI:0)+rng.range(-.03,.03),w:1.02,d:.98};
          if(fits(o,1.1))stalls.push({...o,place:sq.id,trade:wares[k%wares.length],seed:sq.id+'/'+r+side+n});
        }
      }
    }else if(sq.use==='stable'){
      for(const turn of [Math.PI,0]){
        const s=turn?-1:1,[x,z]=at(0,-s*(g.short/2-4.6)),o={x,z,yaw:yaw+turn,w:4.6,d:3.4};
        if(fits(o,.5)){stables.push({id:sq.id,x,z,rotY:o.yaw});break}
      }
      const shed=stables.at(-1);
      for(const [trade,w,d] of [['pigs',1.7,1.2],['sausages',1.1,.6]])for(const [u,v] of [[.33,.2],[-.33,.2],[.33,-.2],[-.33,-.2]]){
        const [x,z]=at(g.long*u,g.short*v),o={x,z,yaw,w,d};
        if(!fits(o,.8)||shed&&overlap(o,{x:shed.x,z:shed.z,yaw:shed.rotY,w:6,d:5})||crafts4.some(q=>overlap(q,{...o,w:w+.8,d:d+.8})))continue;
        crafts4.push({...o,trade,seed:0});break;
      }
    }else if(sq.use==='palaistra'){
      // The practice ground of Taureas: a raked court with a shaded walk.
      for(const v of [-1,1]){
        const [x,z]=at(0,v*(g.short/2-3.4)),o={x,z,yaw:yaw+(v>0?Math.PI:0),w:6.2,d:1.9};
        if(fits(o,.4)){crafts4.push({...o,trade:'shadedWalk',seed:0});break}
      }
      for(const [trade,u,v,w,d] of [['wrestling',0,0,3.4,2.4],['training',.3,.12,1.2,.7],['training',-.3,-.1,1.2,.7]]){
        const [x,z]=at(g.long*u,g.short*v),o={x,z,yaw,w,d};
        if(fits(o,.6)&&!crafts4.some(q=>overlap(q,o)))crafts4.push({...o,trade,seed:0});
      }
    }else if(sq.use==='orchard'||sq.use==='precinct'){
      // The lease of 418/7 asks for at least two hundred young olives.
      const step=sq.use==='precinct'?4.6:6.4;
      for(let u=-g.long/2+3.6;u<g.long/2-3;u+=step)for(let v=-g.short/2+3.6;v<g.short/2-3;v+=step-.2){
        const [x,z]=at(u+rng.range(-.5,.5),v+rng.range(-.5,.5));
        if(contains(sq.polygon,[x,z])&&edgeDistance(sq.polygon,[x,z])>2.7)trees.push({x,z,place:sq.id,young:sq.use==='precinct'});
      }
    }
    if(sq.use==='precinct'&&sq.stele){
      const [x,z]=at(g.long*.5-2.2,0);crafts4.push({x,z,yaw:yaw+Math.PI/2,w:.5,d:.3,trade:'stele',seed:0});
    }
    if(sq.use==='garden'){
      for(let u=-g.long/2+5;u<g.long/2-4;u+=8.4)for(let v=-g.short/2+4;v<g.short/2-3.4;v+=6.4){
        const [x,z]=at(u,v),o={x,z,yaw,w:3.8,d:2.8};
        if(fits(o,.7))gardens.push({...o,seed:sq.id+'/'+gardens.length});
        else if(contains(sq.polygon,[x,z])&&edgeDistance(sq.polygon,[x,z])>2.4)trees.push({x,z,place:sq.id});
      }
    }
    if(sq.use==='well'||sq.use==='market'){
      // Seats against the long sides and a tree or two for shade.
      for(const s of [-1,1])for(const t of [-.22,.22]){
        const [x,z]=at(g.long*t,s*(g.short/2-1.7)),o={x,z,yaw:yaw+(s>0?Math.PI:0),w:.95,d:.24};
        if(fits(o,.6)&&!stalls.some(q=>overlap(q,{...o,w:1.4,d:1})))benches.push(o);
      }
      // A trade that needs more room than a booth, on the free end.
      const crafts=sq.use==='market'?['wineShop','barber']:[['fuller','barber','wineShop'][rng.int(0,2)]];
      for(const [i,trade] of crafts.entries())for(const [u,v] of [[.40,-.24],[.40,.24],[-.40,.24],[-.40,-.24],[.2,-.3]]){
        const [x,z]=at(g.long*u,g.short*v),o={x,z,yaw:yaw+(v>0?Math.PI:0),w:1.75,d:1};
        if(!fits(o,1)||[...stalls,...benches,...crafts4].some(q=>overlap(q,{...o,w:2.4,d:1.7})))continue;
        crafts4.push({...o,trade,seed:i});break;
      }
      // A pillar shrine where the square meets the street.
      const turn=sq.polygon.map((p,i)=>{const c=g.centre,d=Math.hypot(p[0]-c[0],p[1]-c[1]);return {i,d,x:p[0]+(c[0]-p[0])*2/d,z:p[1]+(c[1]-p[1])*2/d}}).sort((a,b)=>b.d-a.d);
      for(const t of turn){
        const o={x:t.x,z:t.z,yaw:Math.atan2(g.centre[0]-t.x,g.centre[1]-t.z),w:.5,d:.42};
        if(corners(o).every(p=>contains(sq.polygon,p))&&![...own,...stalls,...benches,...crafts4].some(q=>overlap(q,{...o,w:1,d:1}))){crafts4.push({...o,trade:'shrine',seed:0});break}
      }
      // Shade trees in rows down both long sides, clear of the middle.
      for(const side of [-1,1])for(let u=-g.long/2+5;u<g.long/2-4;u+=8.6){
        const [x,z]=at(u+rng.range(-.7,.7),side*(g.short/2-(g.short>17?4.1:3.2))),o={x,z,yaw,w:1.15,d:1.15};
        if(fits(o,1.7)&&![...stalls,...benches,...crafts4].some(q=>overlap(q,o)))trees.push({x,z,place:sq.id,shade:true});
      }
    }
  }
  // Kitchen gardens in the courts behind the houses.
  const byBlock=new Map();
  for(const l of lots.concat(cityPlan().sites)){if(!byBlock.has(l.block))byBlock.set(l.block,[]);byBlock.get(l.block).push(l)}
  for(const b of blocks)if(!b.open){
    const g=grain(b.polygon),rng=new RNG('garden/'+b.id),[p,q]=g.u,yaw=Math.atan2(-q,p),own=byBlock.get(b.id)??[],mine=[],
      older=anchors.filter(o=>Math.hypot(o.x-g.centre[0],o.z-g.centre[1])<Math.hypot(g.long,g.short)/2+Math.hypot(o.w,o.d));
    for(let i=0;i<22&&mine.length<3;i++){
      const u=rng.range(-.42,.42)*g.long,v=rng.range(-.34,.34)*g.short,[w,d]=i<12?[3.8,2.8]:[2.7,1.9];
      const o={x:g.centre[0]+p*u-q*v,z:g.centre[1]+q*u+p*v,yaw,w,d},room={...o,w:w+.5,d:d+.5};
      if(!corners(o).every(c=>contains(b.polygon,c)&&edgeDistance(b.polygon,c)>.6))continue;
      if(own.some(l=>overlap(l,room))||mine.some(l=>overlap(l,room))||older.some(l=>overlap(l,room)))continue;
      mine.push(o);if(!grandBoxes.some(g=>overlap(g,o)))gardens.push({...o,seed:b.id+'/'+i});
    }
  }
  // Something beside most street doors, on the side away from the steps.
  for(const l of lots)if(!l.civic&&l.w>3.1){
    const rng=new RNG('door/'+l.id);if(rng.random()<.38)continue;
    const s=rng.random()<.5?-1:1,u=s*(l.w-.85),v=l.d+.42;
    doors.push({x:l.x+Math.cos(l.yaw)*u+Math.sin(l.yaw)*v,z:l.z-Math.sin(l.yaw)*u+Math.cos(l.yaw)*v,yaw:l.yaw,w:.65,d:.25,trade:'door'+rng.int(0,5),seed:0});
  }
  return cached={stalls,stables,trees,benches,gardens,crafts:crafts4,doors};
}
// Flowers along the streets: climbers on yard walls and beside house doors,
// jars on doorsteps, oleander and pomegranate in the squares and gardens.
// A lane keeps one or two kinds, so the colour changes as you walk.
// No everlasting pea: its solid magenta reads as bougainvillea, which came from
// South America in the eighteenth century. Pale dog rose, bindweed, vine and ivy.
const climbers=['rose','rose','bindweed','vine','ivy','bindweed','ivy'];
let flowers;
export function blossoms(){
  if(flowers)return flowers;
  flowers=[];
  const {blocks,lots,squares}=cityPlan(),{doors,benches,stalls,crafts,gardens,trees}=publicPlaces();
  const byStreet=id=>{const r=new RNG('lane/'+id),a=r.pick(climbers),b=r.pick(climbers);return rng=>rng.random()<.62?a:rng.random()<.6?b:r.pick(climbers)};
  for(const b of blocks){
    const rng=new RNG('wall flowers/'+b.id),choose=byStreet(b.id);
    for(const wall of b.low?[]:b.walls??[]){
      const [p,q]=wall,low=lowWall(b,wall);
      const L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L<3)continue;
      let nx=-(q[1]-p[1])/L,nz=(q[0]-p[0])/L;
      const m=[(p[0]+q[0])/2,(p[1]+q[1])/2];
      if(contains(b.polygon,[m[0]+nx*.7,m[1]+nz*.7])){nx=-nx;nz=-nz}
      for(let s=1.6;s<L-1.4;s+=rng.range(4.4,9)){
        if(rng.random()<.34)continue;
        // A climber spreads two metres either way. Keep it off the gate.
        const gate=gateAt(p,q)??-9;
        if(Math.abs(s-gate)<2.9)continue;
        const t=s/L;
        const x=p[0]+(q[0]-p[0])*t+nx*.25,z=p[1]+(q[1]-p[1])*t+nz*.25,what=choose(rng),seed=2*rng.int(0,2);
        // The hero's front has its own (world/home-build.js), so that one sees his door.
        if(!low&&!onPlot(x,z,.6))flowers.push({x,z,yaw:Math.atan2(nx,nz),what,seed});
      }
    }
  }
  const taken=new Map(doors.map(d=>[Math.round(d.x*4)+','+Math.round(d.z*4),d]));
  for(const l of lots)if(!l.civic&&l.w>3.1){
    const rng=new RNG('door flowers/'+l.id),k=rng.random();if(k>.62)continue;
    const c=Math.cos(l.yaw),n=Math.sin(l.yaw),at=(u,v)=>[l.x+c*u+n*v,l.z-n*u+c*v];
    const free=[-1,1].find(s=>{const [x,z]=at(s*(l.w-.85),l.d+.42);return !taken.has(Math.round(x*4)+','+Math.round(z*4))});
    if(!free)continue;
    if(k<.34&&l.w>4.1){const [x,z]=at(free*(l.w-.95),l.d+.05);flowers.push({x,z,yaw:l.yaw,what:byStreet(l.block)(rng),seed:1+2*rng.int(0,1)})}
    else{const [x,z]=at(free*(l.w-.85),l.d+.34);flowers.push({x,z,yaw:l.yaw,what:'pots',seed:rng.int(0,4)})}
  }
  // An arbour over some of the lanes, on its own posts.
  const {streets}=cityPlan();
  for(const s of streets)if(s.width<=3.8&&s.quarter!=='attested'){
    const rng=new RNG('arbour/'+s.id),[a,b]=s.pts,L=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(L<22||rng.random()>.46)continue;
    const t=rng.range(.34,.66),p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    if(streets.some(o=>o!==s&&distToPolylineWithTangent(...p,o.pts).dist<o.width/2+3))continue;
    flowers.push({x:p[0],z:p[1],yaw:Math.atan2(b[0]-a[0],b[1]-a[1]),what:'arbour-'+rng.pick(['vine','rose','vine','rose']),seed:s.width});
  }
  // Shrubs by the seats and at the corners of the squares and beds.
  const solid=[...benches,...stalls,...crafts,...trees.map(t=>({x:t.x,z:t.z,yaw:0,w:.7,d:.7}))];
  for(const sq of squares){
    const g=grain(sq.polygon),rng=new RNG('square flowers/'+sq.id),[a,b]=g.u,own=lots.filter(l=>l.block===sq.id),beds=gardens.filter(o=>contains(sq.polygon,[o.x,o.z]));
    if(sq.use==='palaistra'||sq.use==='stable'||sq.use==='precinct')continue;
    for(const [u,v] of [[-.46,-.4],[-.46,.4],[.46,-.4],[.46,.4],...[-.36,-.24,-.12,0,.12,.24,.36].flatMap(u=>[[u,-.44],[u,.44]])]){
      const x=g.centre[0]+a*u*g.long-b*v*g.short,z=g.centre[1]+b*u*g.long+a*v*g.short,o={x,z,yaw:0,w:1.05,d:1.05};
      if(!corners(o).every(p=>contains(sq.polygon,p))||[...own,...solid,...beds].some(q=>overlap(q,o))||kerbDistance(x,z)<.95)continue;
      flowers.push({x,z,yaw:rng.range(0,6),what:rng.random()<.72?'oleander':'pomegranate',seed:rng.int(0,3)});
    }
  }
  return flowers;
}
// Metres from the nearest carriageway, old or laid out; negative on it. The
// outline of a block may cut the corner of a street that is older than it.
let lanes;
export function kerbDistance(x,z){
  lanes??=[...ANCIENT_ROADS.map(r=>[r,roadTrace(r)]),...cityPlan().streets.map(s=>[s,s.pts])];
  let least=Infinity;
  for(const [r,pts] of lanes){
    const d=distToPolylineWithTangent(x,z,pts).dist;
    if(d<least+12)least=Math.min(least,d-(r.quarter?r.width:roadWidthAt(r,x,z))/2);
  }
  return least;
}
// True where a planned house or street already stands.
let taken;
export function onPlannedGround(o){
  taken??=[...cityPlan().lots,...cityPlan().sites,...cityPlan().streets.map(({pts:[a,b],width})=>({x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,yaw:Math.atan2(a[1]-b[1],b[0]-a[0]),w:Math.hypot(b[0]-a[0],b[1]-a[1])/2,d:width/2}))];
  return taken.some(q=>Math.hypot(q.x-o.x,q.z-o.z)<Math.hypot(q.w,q.d)+3&&overlap(q,o));
}
// The footway between an older road and the houses along it: beaten gravel
// from the kerb to the walls, where the ground used to run wild.
export const FOOTWAY=2.9;
let ways;
export function footways(){
  if(ways)return ways;
  ways=[];
  const known=cityPlan().streets.filter(s=>s.quarter==='attested').map(s=>({...s,known:true})),roads=[...ANCIENT_ROADS,...known];
  const fences=cityPlan().blocks.flatMap(b=>(b.walls??[]).map(([p,q])=>({x:(p[0]+q[0])/2,z:(p[1]+q[1])/2,yaw:Math.atan2(p[1]-q[1],q[0]-p[0]),w:Math.hypot(q[0]-p[0],q[1]-p[1])/2,d:.25})));
  const stops=placeAt(cityPlan().lots.concat(cityPlan().sites,anchors.filter(o=>!o.street&&o.d>3&&o.w>3&&o.w<9),fences)),yards=placeAt(cityPlan().blocks.map(b=>{const g=grain(b.polygon);return {x:g.centre[0],z:g.centre[1],yaw:Math.atan2(-g.u[1],g.u[0]),w:g.long/2,d:g.short/2,b}}));
  const near=(p,own)=>roads.some(r=>r!==own&&!(own.known&&r.known&&r.name===own.name)&&distToPolylineWithTangent(p[0],p[1],roadTrace(r)).dist<roadWidthAt(r,...p)/2+FOOTWAY/2);
  for(const r of roads){
    const pts=roadTrace(r);
    for(let i=1;i<pts.length;i++){
      const [a,b]=[pts[i-1],pts[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],n=Math.ceil(l/7);
      for(let k=0;k<n;k++)for(const s of [-1,1]){
        const m=l*(k+.5)/n,c=[a[0]+u[0]*m,a[1]+u[1]*m],t=roadWidthAt(r,...c)/2+(r.known?0:.5)+FOOTWAY/2,p=[c[0]-u[1]*t*s,c[1]+u[0]*t*s];
        // Only where houses follow, and never across another road.
        if(!(r.known||inQuarter(...p,7))||near(p,r)||distToPolylineWithTangent(...p,pts).dist<t-.3)continue;
        // Carry the gravel on to the wall it serves, up to nine metres.
        const t0=t-FOOTWAY/2,q=e=>[c[0]-u[1]*(t0+e)*s,c[1]+u[0]*(t0+e)*s];
        let wide=0,yard=0;
        for(let e=.4;e<9;e+=.4){
          const v=q(e);
          if(near(v,r))break;
          if(stops(...v).length){wide=Math.max(.6,e+.25);break}
          if(!yard&&yards(...v).some(({b})=>contains(b.polygon,v)))yard=e;
        }
        wide||=yard?Math.max(.6,yard):FOOTWAY;
        const m2=q(wide/2);
        ways.push({x:m2[0],z:m2[1],yaw:Math.atan2(-u[1],u[0]),w:l/n/2+(k===0||k===n-1?.5:.02),d:wide/2});
      }
    }
  }
  return ways;
}
// Ground kept clear of wild plants: worn floors and dug beds.
export function placeFloors(){
  const {gardens}=publicPlaces();
  return cityPlan().squares.filter(s=>!['orchard','garden','precinct'].includes(s.use)).map(s=>{
    const g=grain(s.polygon);return {x:g.centre[0],z:g.centre[1],yaw:Math.atan2(-g.u[1],g.u[0]),w:g.long/2,d:g.short/2};
  }).concat(gardens,footways(),cityPlan().sites.filter(s=>s.id!=='lost-tritopatreion'&&s.id!=='lost-lyceum').map(({id,x,z,yaw,w,d})=>({id,x,z,yaw,w:w+1,d:d+1.4})));
}
// What stands in the yards of the lost sanctuaries and offices, with half sizes.
const solid={hearth:[1,1],axones:[.7,.3],altar:[.95,.65],smallAltar:[.5,.4],siteBench:[1.5,.25],notice:[.8,.15],shields:[1.6,.3],votives:[1.1,.25],
  basin:[.45,.45],parapet:[1.9,1.9],hermStoa:[5.8,2.2],horos:[.2,.12],stele:[.5,.3],measures:[1.1,.6],skiff:[2.6,1],hekate:[.8,.6],tanks:[5.8,2.6],rack:[1.8,.4],...sanctuarySolid,...gymnasiumSolid};
export function siteThings(){
  return cityPlan().sites.flatMap(s=>[...s.things,...siteGates(s)].filter(([what])=>!/^(image|vases):/.test(what)).flatMap(([what,u,v,turn=0,width])=>{
    const trade=what==='bench'?'siteBench':what==='gateway'?what+width.toFixed(1):what,[x,z]=sitePoint(s,u,v),cut=sized(trade),[w,d]=cut?[cut.a/2,cut.what==='wall'?.27:cut.b/2]:solid[trade]??[1,.5];
    return [{x,z,yaw:s.yaw+turn,w,d,trade,seed:0,site:s.id,...cut?.what==='solid'?{hidden:true}:{near:sanctuaryReach[trade]??gymnasiumReach[trade]??(cut?210:undefined)}}];
  }));
}
// Statues and museum pots in the shrines: ['image:kore', u, v, turn, height].
// They stand on a base or a floor that is solid already.
export const siteFigures=()=>cityPlan().sites.flatMap(s=>s.things.filter(([what])=>/^(image|vases):/.test(what)).map(([what,u,v,turn=0,lift=0])=>{
  const [x,z]=sitePoint(s,u,v),[kind,name]=what.split(':');return {x,z,yaw:s.yaw+turn,lift,lean:0,site:s.id,...kind==='image'?{statue:name,near:150}:{set:name,near:52}};
}));
// What stands in a man's way is read off the drawn models (tools/place-solids.mjs). Left out are floors one walks on, and what
// has its walls and columns listed by hand (gymnasiumWalls, the halls, the stoa of the Herms).
const byHand=/^(wall|solid|hall|shrine|gateway|scene|parapet|hermStoa|wrestling|training|court|shadedWalk|yardPaving|trackLane|channel|skamma|apodyterion|xystos|bankShade|siteBench|stand|skiff|spring)/;
const doorThings=[0,1,2,3,4,5].map(i=>'trade/door'+i+'/0');
const fromModel=o=>!o.hidden&&!byHand.test(o.trade);
export const solidKinds=()=>{const {stalls,crafts}=publicPlaces();return [...new Set([...stalls.map((o,i)=>'booth/'+o.trade+'/'+i%clothes),...crafts.filter(fromModel).map(o=>'trade/'+o.trade+'/'+o.seed),...siteThings().filter(fromModel).map(o=>'trade/'+o.trade+'/0'),...doorThings])].sort()};
// How far a piece follows the slope it stands on: 0 stands upright, 1 lies along it.
const leanOf=o=>o.trade==='shrine'?0:.6,siteLean=o=>['court','trackLane','trackStart','channel'].includes(o.trade)?1:o.trade==='skiff'||o.near?0:.2;
// Floors one stands on: raised by a step or three, and drawn as part of the model. Not the ones under water.
const wet=/^(tanks|spring|channel)$/,carries=o=>!o.hidden&&!wet.test(o.trade);
export const floorKinds=()=>[...new Set([...publicPlaces().crafts.filter(carries).map(o=>'trade/'+o.trade+'/'+o.seed),...siteThings().filter(carries).map(o=>'trade/'+o.trade+'/0')])].sort();
/** The least floor of such a model in square metres. A speaker's stone in a court is small, yet a man stands on it. */
export const floorRoom=kind=>kind==='trade/jury/0'?1.5:3;
/** Height of the raised floor or step of a small building at a point, or null: shrines, halls, fountain houses, altars. */
export function pieceFloors(ground){
  const GRID=8,cells=new Map(),up=(o,lean)=>{const g=(u,v)=>ground(o.x+u,o.z+v);return [(g(-1.5,0)-g(1.5,0))*lean/3,(g(0,-1.5)-g(0,1.5))*lean/3]};
  const {crafts}=publicPlaces(),all=[...crafts.map(o=>({...o,lean:leanOf(o),kind:'trade/'+o.trade+'/'+o.seed})),...siteThings().map(o=>({...o,lean:siteLean(o),kind:'trade/'+o.trade+'/0'}))].filter(o=>carries(o)&&placeTreads[o.kind]);
  for(const o of all){
    const rows=placeTreads[o.kind],r=Math.max(...rows.map(([u,v,w,d])=>Math.hypot(Math.abs(u)+w,Math.abs(v)+d)));
    const piece={x:o.x,z:o.z,c:Math.cos(o.yaw),s:Math.sin(o.yaw),y:null,o,rows};
    for(let i=Math.floor((o.x-r)/GRID);i<=Math.floor((o.x+r)/GRID);i++)for(let j=Math.floor((o.z-r)/GRID);j<=Math.floor((o.z+r)/GRID);j++){const k=i+'|'+j;cells.set(k,[...cells.get(k)??[],piece])}
  }
  return (x,z)=>{
    const near=cells.get(Math.floor(x/GRID)+'|'+Math.floor(z/GRID));if(!near)return null;let best=null;
    for(const p of near){
      const dx=x-p.x,dz=z-p.z,u=dx*p.c-dz*p.s,v=dx*p.s+dz*p.c;let top=-1;
      for(const [a,b,w,d,t] of p.rows)if(t>top&&Math.abs(u-a)<=w+.02&&Math.abs(v-b)<=d+.02)top=t;
      if(top<0)continue;if(p.y===null){p.y=ground(p.x,p.z);p.tilt=up(p.o,p.o.lean)}
      best=Math.max(best??-Infinity,p.y+top-dx*p.tilt[0]-dz*p.tilt[1]);
    }
    return best;
  };
}
/** The solid parts of one of these things where it stands, or null. */
function partsOf(kind,o,y){
  const c=Math.cos(o.yaw),s=Math.sin(o.yaw);
  return placeSolids[kind]?.map(([u,v,w,d,from,to])=>({cx:o.x+c*u+s*v,cz:o.z-s*u+c*v,halfW:w,halfD:d,rotY:o.yaw,minY:from?y+from:y-.3,maxY:y+to}))??null;
}
// Solid parts, for collisions, plants and footpaths. The outline (cx, halfW ...) is for plants and paths; where there are collisionParts, only they stop him.
export function placeBases(ground){
  const {stalls,benches,crafts,doors}=publicPlaces(),fitted=(b,kind,o)=>{const parts=partsOf(kind,o,ground(o.x,o.z));return parts?.length?{...b,collisionParts:parts}:b};
  // What plants and paths have never minded: only its parts count.
  const open=(o,kind,id)=>{const parts=partsOf(kind,o,ground(o.x,o.z));return parts?.length?[{id,cx:o.x,cz:o.z,halfW:0,halfD:0,rotY:o.yaw,minY:parts[0].minY,maxY:parts[0].maxY,collisionParts:parts}]:[]};
  const box=(o,id,h)=>{
    const y=ground(o.x,o.z);
    return {id,cx:o.x,cz:o.z,halfW:o.w,halfD:o.d,rotY:o.yaw,minY:y-.3,maxY:y+h};
  };
  const beds=gardenBeds(ground).flatMap((o,i)=>{const t=o.terrace;return t?{...box(o,'garden-terrace-'+i,0),minY:t.top-t.deep,maxY:t.top+.2}:[]});
  const walk=['wrestling','shadedWalk','court','hermStoa',...gymnasiumOpen],through=o=>walk.includes(o.trade)||sanctuaryOpen.has(o.trade)||/^(gateway|hall)/.test(o.trade);
  const halls=siteThings().filter(o=>o.trade.startsWith('hall')).flatMap((o,i)=>[[0,-o.d+.3,o.w,.42],[-o.w+.22,0,.24,o.d],[o.w-.22,0,.24,o.d]].map(([u,v,w,d],j)=>box({...o,x:o.x+Math.cos(o.yaw)*u+Math.sin(o.yaw)*v,z:o.z-Math.sin(o.yaw)*u+Math.cos(o.yaw)*v,w,d},'lost-hall-'+i+'-'+j,4)));
  const lost=cityPlan().sites.flatMap(s=>footprint(sitePlan(s)).map((b,i)=>{
    const y=ground(b.cx,b.cz);return {...b,id:s.id+'-'+i,findId:s.id,minY:y-.4,maxY:y+(i<s.wings.length?4:2.2)};
  })).concat(siteThings().filter(o=>!through(o)).map((o,i)=>(b=>fromModel(o)?fitted(b,'trade/'+o.trade+'/0',o):b)(box(o,'lost-thing-'+i,o.trade==='parapet'?1.1:o.trade==='siteBench'||o.trade==='stand'?.46:/^(solid|shrine|scene)/.test(o.trade)?5:/^wall/.test(o.trade)?2.4:1.4))),
    siteThings().filter(o=>through(o)&&fromModel(o)).flatMap((o,i)=>open(o,'trade/'+o.trade+'/0','lost-open-'+i)),doors.flatMap((o,i)=>open(o,'trade/'+o.trade+'/0','door-thing-'+i)));
  // Walls, columns and seats of the gymnasium, which one walks into.
  siteThings().filter(o=>gymnasiumWalls[o.trade]).forEach((o,i)=>gymnasiumWalls[o.trade].forEach(([u,v,w,d,h],j)=>{
    const c=Math.cos(o.yaw),n=Math.sin(o.yaw);lost.push({...box({x:o.x+c*u+n*v,z:o.z-n*u+c*v,yaw:o.yaw,w,d},'lost-gym-'+i+'-'+j,h),findId:o.site});
  }));
  // The rear wall of the portico of the Herms, with its three figures.
  for(const o of siteThings().filter(o=>o.trade==='hermStoa'))lost.push(box({...o,x:o.x-Math.sin(o.yaw)*1.35,z:o.z-Math.cos(o.yaw)*1.35,d:.8},'herm-stoa-wall',3));
  const court=yardThings(ground).filter(o=>o.trade&&!through(o)).map((o,i)=>{const [w,d]=solid[o.trade]??[1,.5];return {...box({...o,w,d},'aiakeion-thing-'+i,0),minY:o.y-.1,maxY:o.y+(o.trade==='siteBench'?.46:1.5)}});
  const yards=yardSolids().map((o,i)=>({...box(o,'work-yard-'+i,o.h),...o.y!=null&&{minY:o.y-.3,maxY:o.y+o.h}}));
  // The altar of Athena Areia and the two unwrought stones on the Areopagus.
  const datum=ground(...rockAt),hill=rockSolids.map(([x,z,w,d,y,h],i)=>({id:'lost-areopagus-'+i,cx:rockAt[0]+x,cz:rockAt[1]+z,halfW:w,halfD:d,rotY:0,minY:datum+y-.2,maxY:datum+y+h}));
  const strips=openGroundSolids().map(o=>box(o,o.id,o.h));
  // Three flower pots in a row beside a house door. As high as the other goods there, so that he goes round them and not onto them.
  const pots=blossoms().filter(o=>o.what==='pots').map((o,i)=>{const b=box({...o,w:.6,d:.17},'door-pots-'+i,.9);return {...b,halfW:0,halfD:0,collisionParts:[b]}}); // only the part counts: plants and paths have never minded them
  return [...beds,...lost,...halls,...court,...yards,...hill,...strips,...pots,...stalls.map((s,i)=>fitted(box(s,'local-stall-'+i,2.3),'booth/'+s.trade+'/'+i%clothes,s)),...benches.map((b,i)=>box(b,'local-bench-'+i,.46)),...crafts.filter(b=>b.trade!=='wrestling'&&b.trade!=='shadedWalk').map((b,i)=>(c=>fromModel(b)?fitted(c,'trade/'+b.trade+'/'+b.seed,b):c)(box(b,'local-craft-'+i,{pigs:.75,wrestling:.1,training:.4,shadedWalk:3}[b.trade]??1.6)))];
}

// The rock of the Areopagus stands at all distances, for it is seen from the Agora.
function layAreopagus(root,ground){
  const {geometry,y}=areopagusRock(ground),mesh=new Mesh(geometry,kitMaterial());
  mesh.position.set(rockAt[0],y,rockAt[1]);mesh.name='areopagus:rock';mesh.castShadow=mesh.receiveShadow=true;
  Object.assign(mesh.userData,{walkable:true,noMerge:true,walkableMaxLift:6,interpretation:'Rock-cut stair and beds: attested on the hill, undated. Altar of Athena Areia and the stones of Outrage and Ruthlessness: Pausanias 1.28.5, a later witness. Places, sizes and the relief of the rock: conjectural.'});
  root.add(mesh);
}
// The crag on Lykabettos, seen from the whole north-east and walked on like the hill below it.
function layLykabettos(root,ground){
  const {geometry,y}=lykabettosRock(ground),mesh=new Mesh(geometry,kitMaterial());
  mesh.position.set(cragAt[0],y,cragAt[1]);mesh.name='lykabettos:rock';mesh.castShadow=mesh.receiveShadow=true;
  Object.assign(mesh.userData,{walkable:true,noMerge:true,walkableMaxLift:24,interpretation:'A bare limestone crag: attested (Xenophon, Oikonomikos 19.6; Plato, Kritias 112a). The course of each scarp: conjectural.'});
  root.add(mesh);
}
// A few models of each kind, shared by every place that uses them.
const clothes=4,plots=5;
// On a slope a bed is a level terrace behind dry-stone walls.
export function terrace(o,ground){
  const h=corners(o).map(p=>ground(...p)),top=Math.max(...h),fall=top-Math.min(...h);
  return fall<.4?null:{top:top+.06,fall,deep:fall<.95?1.2:1.9,steep:fall>1.65};
}
// A bed on a steep slope becomes two or four narrower steps, so that the wall of
// each stays about as high as a knee.
let steps,thresholds=null;
// The city plan lays the beds out before any house has its doors. Once the
// doors are fitted, a bed that would lie before one of them is given up.
export function keepDoorsClear(landings){
  steps=null;const cell=v=>Math.floor(v/8);thresholds=new Map();
  for(const {x,z,rotY} of landings){
    const o={x:x+.95*Math.sin(rotY),z:z+.95*Math.cos(rotY),yaw:rotY,w:.55,d:.95},k=cell(o.x)+','+cell(o.z);
    if(!thresholds.has(k))thresholds.set(k,[]);thresholds.get(k).push(o);
  }
}
const barsDoor=o=>{
  const i=Math.floor(o.x/8),j=Math.floor(o.z/8);
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)if(thresholds?.get(a+','+b)?.some(d=>overlap(o,d)))return true;
  return false;
};
export function gardenBeds(ground){
  if(steps)return steps;
  const split=(o,left)=>{
    const t=terrace(o,ground);
    if(!t||t.fall<.75||!left)return t?.steep?[]:[{...o,terrace:t}];
    const c=Math.cos(o.yaw),s=Math.sin(o.yaw),at=(u,v)=>ground(o.x+c*u+s*v,o.z-s*u+c*v);
    const across=Math.abs(at(o.w,0)-at(-o.w,0))>Math.abs(at(0,o.d)-at(0,-o.d));
    if((across?o.w:o.d)<1.8)return t.steep?[]:[{...o,terrace:t}];
    return [-1,1].flatMap(e=>{
      const u=across?e*o.w/2:0,v=across?0:e*o.d/2;
      return split({...o,x:o.x+c*u+s*v,z:o.z-s*u+c*v,w:across?o.w/2:o.w,d:across?o.d:o.d/2},left-1);
    });
  };
  return steps=publicPlaces().gardens.flatMap(o=>split(o,2)).filter(o=>!barsDoor(o));
}
// Kinds with turned vessels, lamps, tripods or shields have a plainer model from 14 m.
const fineWare=new Set(['shields','tripodRow','lamps','offeringTable','altar','aiakosAltar','eleusinionAltar','porosAltar','snakeTable','ancestors','worshippers','parapet']);
function model(kind){
  const [what,a]=kind.split('/');
  if(what==='statue')return statueModel(a);
  if(what==='vases')return vaseGroup(vaseSets[a],kind.endsWith('/far'));
  return kitted(kind,placeShape(kind));
}
// Goods, tools and stones show what they are made of. Flowers keep their own
// plain colours, and statues and museum pots their own surfaces.
const kitted=(kind,g)=>/^flower/.test(kind)?g:surfaced(g);
// Where museum pots stand: potters' booths, wine shops, graves, shrines.
export function vasePlaces(){
  const {stalls,crafts}=publicPlaces(),out=[],put=(o,set,u,v,turn=0,near=48)=>{
    const c=Math.cos(o.yaw),s=Math.sin(o.yaw);out.push({x:o.x+c*u+s*v,z:o.z-s*u+c*v,yaw:o.yaw+turn,set,near,lean:o.lean??0});
  };
  stalls.filter(s=>s.trade==='potter').forEach((s,i)=>{put({...s,lean:.25},'potter'+i%3,0,0,0,60);out.at(-1).stall=true});
  crafts.filter(c=>c.trade==='wineShop').forEach(c=>put({...c,lean:.6},'wine',0,0));
  crafts.filter(c=>c.trade==='shrine').forEach((c,i)=>{if(i%3<2)put(c,'gift'+i%2,.1,.62)});
  potteryTables.forEach(({x,z,ry,u,v},i)=>put({x,z,yaw:ry},'row'+i%2,0,-Math.sign(v)*1.12,v>0?Math.PI:0,60));
  roadsideMarkers.forEach(([x,z,ry],i)=>{if(i%5!==4)put({x,z,yaw:ry},'grave'+i%3,.05,.42)});
  return out;
}
/** When a stall of the small markets is laid out and when it is packed away, in hours. Each has its own habit. */
export const stallHours=o=>{const s=Math.sin(o.x*12.9898+o.z*78.233)*43758.5453,h=s-Math.floor(s);return [5.7+.8*h,18.7+.9*((h*7)%1)]};
export const stallOpen=([from,to],hour)=>hour>=from&&hour<to;
// Coals of the morning's offering, where sanctuary-kit.js lays its ashes:
// x, y, z and the radius of the heap, in the frame of the model.
export const altarCoals={altar:[[0,1.11,0,.33]],smallAltar:[[.06,.83,0,.15]],aiakosAltar:[[-.35,1.28,0,.4],[.6,1.28,.05,.25]],eleusinionAltar:[[0,1.14,.1,.42]],
  porosAltar:[[0,1.05,0,.34]],loveAltar:[[0,.69,0,.24]],nymphe:[[0,.62,-.7,.3]],pandemosAltar:[[0,1.07,0,.3]],ouraniaAltar:[[-.4,1.57,-.29,.5],[1.1,1.57,-.19,.36]],
  pythionAltar:[[0,1.46,0,.5]],demosRock:[[.1,.79,1.7,.3]],prometheusAltar:[[0,1.2,0,.45]],marbleAltar:[[0,1.08,0,.32]],zeusHearth:[[0,.06,0,.62]]};
// Prometheus keeps a flame for the torch race. Paus. 1.30.2.
const offering=trade=>altarCoals[trade]?.map(([x,y,z,r])=>[trade==='prometheusAltar'?'altar':'coals',{x,y:y+.055,z,bowl:r*.62,smoke:.45}]);
export function buildPublicPlaces(ground){
  const root=new Group(),{stalls,benches,crafts,doors}=publicPlaces(),models=new Map(),up=new Vector3(0,1,0),n=new Vector3();
  root.name='public places';
  for(const o of crafts)if(o.trade==='shrine')streetShrine(o,ground,root);
  for(const o of siteThings())if(o.trade==='healing')healingSlabs(o,ground,root);
  const material=new MeshStandardMaterial({vertexColors:true,roughness:.86,side:DoubleSide});material.name='small-kit';
  // Beds and climbers part before the walker and his camera (hero-fade.js).
  const planted=material.clone();planted.name='small-kit-plants';planted.userData.partsBefore=true;
  // One for each habit, so that a vine drops its leaves beside an ivy that keeps them.
  const beds=new Map(),bed=kind=>{
    const what=habitOf(({rose:'briar','arbour-rose':'briar','arbour-vine':'vine'})[kind]??kind);
    // Ivy and vine are cut from a chart of leaves and need the picture of it.
    const leaf=/^(arbour-)?(ivy|vine)$/.exec(kind)?.[2],key=leaf??what;
    if(!beds.has(key)){
      const m=grows(planted.clone(),what);beds.set(key,m);
      if(leaf){m.name+='-'+leaf;m.map=leafChart(leaf);m.alphaTest=.45}
    }
    return beds.get(key);
  };
  // The painted halls get their daylight through their own row of columns.
  for(const o of siteThings())if(o.trade.startsWith('hall'))lightRoom('hall of '+o.site,{x:o.x,y:ground(o.x,o.z),z:o.z,yaw:o.yaw},hallRoom(sized(o.trade)));
  const sites=[
    ...stalls.map((o,i)=>({...o,kind:'booth/'+o.trade+'/'+i%clothes,lean:.25,shut:'shut/'+i%clothes,hours:stallHours(o)})),
    ...benches.map(o=>({...o,kind:'bench',lean:1})),
    ...crafts.map(o=>({...o,kind:'trade/'+o.trade+'/'+o.seed,lean:leanOf(o)})),
    ...siteThings().filter(o=>!o.hidden).map(o=>({...o,kind:'trade/'+o.trade+'/0',lean:siteLean(o),...o.trade==='skiff'&&{y:0}})),
    ...siteFigures().filter(o=>o.statue&&!cast(o,ground)).map(o=>({...o,kind:'statue/'+o.statue})),
    ...yardThings(ground).filter(o=>!o.statue||!cast(o,ground)).map(o=>({...o,kind:o.statue?'statue/'+o.statue:'trade/'+o.trade+'/0',lean:0})),
    ...siteFigures().filter(o=>o.set).map(o=>({...o,kind:'vases/'+o.set,light:'vases/'+o.set+'/far',turn:13})),
    ...vasePlaces().map(o=>({...o,...o.stall&&{hours:stallHours(o)},kind:'vases/'+o.set,light:'vases/'+o.set+'/far',turn:13})),
    ...workYards.map(o=>({...o,kind:'trade/'+o.trade+'/0',lean:o.y!=null?0:.8,near:80})),
    ...openPlaces(),
    ...doors.map(o=>({...o,kind:'trade/'+o.trade+'/0',lean:.8,near:58})),
    ...gardenBeds(ground).map((o,i)=>{const t=o.terrace,size=o.w+'x'+o.d+'/'+i%plots;return t?{...o,kind:'step/'+size+'/'+t.deep,lean:0,y:t.top,near:85}:{...o,kind:'plot/'+size,lean:1}}),
    ...blossoms().map(o=>{const kind='flower/'+o.what+'/'+o.seed;return {...o,kind,lean:.4,...climbers.includes(o.what)||o.what.startsWith('arbour')?{light:kind+'/far',near:95,lean:0}:{near:o.what==='pots'?50:95}}}),
  ].map(o=>!o.light&&fineWare.has(o.trade)?{...o,light:o.kind+'/coarse',turn:14}:o).map(o=>({...o,far:o.near??(o.kind[0]==='p'?85:130)}));
  // The largest pieces take longer than a frame to make. They are
  // made one by one while the page is still loading.
  if(typeof document!=='undefined'){
    kitMaterial();
    const large=/^trade\/(hall|shrine|wall(1[5-9]|[2-9]\d)|gateway|atticStelai|loveNiches|hermStoa|nymphe|semnai|motherRock|parapet|warLists|ourania|apodyterion|xystos|krene|washPlace)/;
    const first=[...new Set(sites.filter(o=>(o.site||o.trade==='shrine')&&large.test(o.kind)).map(o=>o.kind))];
    const next=()=>{const kind=first.pop();if(!kind)return;if(!models.has(kind))models.set(kind,model(kind));setTimeout(next,30)};setTimeout(next,0);
  }
  // On uneven ground an open place gets a copy of its own, every piece let down to the soil.
  const lay=(o,mesh,kind)=>{
    const old=mesh.userData.own;mesh.userData.own=null;
    if(o.use&&(o.uneven??=offGround(o)>.04))mesh.geometry=mesh.userData.own=settled(models.get(kind),mesh,ground);else mesh.geometry=models.get(kind);
    old?.dispose();
  };
  let turn=0;
  // x, z and the square of the reach of each.
  const at=Float64Array.from(sites.flatMap(o=>[o.x,o.z,o.far*o.far]));
  // Look over a share of the places each frame. Models are made as they are
  // first needed, one a frame, and meshes come and go with distance.
  // With `makers`, costly models come from a worker and nothing waits for them.
  root.userData.update=(x,z,all=false,makers=null,hour=12)=>{
    let made=false;const step=all?1:8;
    for(let i=turn++%step;i<sites.length;i+=step){
      const o=sites[i],ax=at[3*i]-x,az=at[3*i+1]-z,d2=ax*ax+az*az;
      if(d2>at[3*i+2]&&!o.mesh)continue;
      const closed=!!o.hours&&!stallOpen(o.hours,hour);
      if(closed&&!o.shut){if(o.mesh){root.remove(o.mesh);o.mesh=null}continue}   // pots go home with the potter
      const d=Math.sqrt(d2),kind=closed?o.shut:o.light&&d>(o.turn??30)+(o.mesh?.userData.kind===o.kind?6:0)?o.light:o.kind;
      if(o.mesh&&d>o.far+15){root.remove(o.mesh);o.mesh.userData.own?.dispose();o.mesh=null}
      if(d>o.far||o.mesh?.userData.kind===kind||o.set&&!vasesReady())continue;
      if(!models.has(kind)){
        const ready=makers?.take(kind);
        if(ready)models.set(kind,kitted(kind,ready));
        else if(ready!==false&&makers?.ask(kind,d))continue;
        else{if(made&&!all)continue;const m=all?model(kind):frameShare.give('places',9,()=>model(kind));if(!m)continue;made=true;models.set(kind,m)}
      }
      if(o.mesh){lay(o,o.mesh,kind);o.mesh.userData.kind=kind;o.mesh.castShadow=kind!==o.light;for(const c of o.mesh.children)c.visible=!closed;continue}
      const mesh=new Mesh(models.get(kind),o.set?vaseMaterial():models.get(kind).attributes.surf?kitMaterial():/^flower/.test(o.kind)?bed(o.what):material),g=(u,v)=>ground(o.x+u,o.z+v);
      mesh.name='local-'+o.kind;mesh.userData.kind=kind;mesh.castShadow=o.kind[0]!=='p'&&kind!==o.light;mesh.receiveShadow=true;
      n.set((g(-1.5,0)-g(1.5,0))*o.lean,3,(g(0,-1.5)-g(0,1.5))*o.lean).normalize();
      mesh.position.set(o.x,(o.y??g(0,0))+(o.lift??0),o.z);mesh.quaternion.setFromUnitVectors(up,n);mesh.rotateY(o.yaw);if(o.use)lay(o,mesh,kind);
      const coals=o.fires??offering(o.trade);if(coals)mesh.add(fires(coals,mesh.name+':fire'));
      root.add(mesh);o.mesh=mesh;if(o.shut){const goods=new Group();goods.visible=!closed;mesh.add(goods);setSmall(o.kind,o,goods)}else setSmall(o.kind,o,mesh);
    }
  };
  // Have the models a walker will need soon made ahead of time: the costly ones
  // by the worker, one of the others here. Returns false when none is missing.
  root.userData.prepare=(x,z,makers=null,ahead=70)=>{
    let best=Infinity,next=null,asked=false;
    for(const o of sites){
      const d=Math.hypot(o.x-x,o.z-z)-o.far;
      if(d>ahead||o.set&&!vasesReady())continue;
      for(const kind of o.light?[o.light,o.kind]:o.shut?[o.kind,o.shut]:[o.kind]){
        if(models.has(kind))continue;
        if(makers?.ask(kind,d+o.far)){asked=true;continue}
        if(!makers?.failed&&makers&&remote(kind))continue;
        if(d<best){best=d;next=kind}
      }
    }
    const m=next&&model(next);if(m)models.set(next,m);
    return asked||!!m;
  };
  layWalkFloors(root,sites,ground);
  layAreopagus(root,ground);layLykabettos(root,ground);
  return root;
}
