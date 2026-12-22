// What the open blocks of the planned quarters are for: well squares, small
// local markets, yards for pack animals and walled orchards. The kinds are
// attested for Athens or for Greek towns of the time. Every position here is
// invented, like the invented streets around them.
import {Group,Mesh,MeshStandardMaterial,CylinderGeometry,DoubleSide,Vector3} from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';
import {anchors,cityPlan,contains,corners,edgeDistance,grain,inQuarter,overlap} from './city-plan.js';
import {siteGates,sitePlan,sitePoint} from './lost-sites.js';
import {footprint} from './agora-quarters.js';
import {ANCIENT_ROADS,distToPolylineWithTangent,roadTrace,roadWidthAt} from './athens_master_plan.js';
import {placeAt} from './place-index.js';
import {kit,smallKitSite} from '../world/small-kit.js';
import {tradeModel,trades} from '../world/trade-kit.js';
import {builder,crops} from '../world/civic-plants.js';
import {gateAt} from './planned-quarter.js';
import {blossomModel} from '../world/blossom.js';
import {vaseGroup,vaseMaterial,vaseSets,vasesReady} from '../world/museum-vases.js';
import {potteryTables} from './market-pitches.js';
import {roadsideMarkers} from './kerameikos-plots.js';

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
      mine.push(o);gardens.push({...o,seed:b.id+'/'+i});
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
const climbers=['pea','rose','bindweed','vine','ivy','pea','rose'];
let flowers;
export function blossoms(){
  if(flowers)return flowers;
  flowers=[];
  const {blocks,lots,squares}=cityPlan(),{doors,benches,stalls,crafts,gardens,trees}=publicPlaces();
  const byStreet=id=>{const r=new RNG('lane/'+id),a=r.pick(climbers),b=r.pick(climbers);return rng=>rng.random()<.62?a:rng.random()<.6?b:r.pick(climbers)};
  for(const b of blocks){
    const rng=new RNG('wall flowers/'+b.id),choose=byStreet(b.id);
    for(const [p,q] of b.low?[]:b.walls??[]){
      const L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L<3)continue;
      let nx=-(q[1]-p[1])/L,nz=(q[0]-p[0])/L;
      const m=[(p[0]+q[0])/2,(p[1]+q[1])/2];
      if(contains(b.polygon,[m[0]+nx*.7,m[1]+nz*.7])){nx=-nx;nz=-nz}
      for(let s=1.6;s<L-1.4;s+=rng.range(4.4,9)){
        if(rng.random()<.34)continue;
        // A climber spreads two metres either way. Keep it off the gate.
        const gate=gateAt(L,false)??-9;
        if(Math.abs(s-gate)<2.9)continue;
        const t=s/L;
        flowers.push({x:p[0]+(q[0]-p[0])*t+nx*.25,z:p[1]+(q[1]-p[1])*t+nz*.25,yaw:Math.atan2(nx,nz),what:choose(rng),seed:2*rng.int(0,2)});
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
    flowers.push({x:p[0],z:p[1],yaw:Math.atan2(b[0]-a[0],b[1]-a[1]),what:'arbour-'+rng.pick(['pea','rose','vine','pea']),seed:s.width});
  }
  // Shrubs by the seats and at the corners of the squares and beds.
  const solid=[...benches,...stalls,...crafts,...trees.map(t=>({x:t.x,z:t.z,yaw:0,w:.7,d:.7}))];
  for(const sq of squares){
    const g=grain(sq.polygon),rng=new RNG('square flowers/'+sq.id),[a,b]=g.u,own=lots.filter(l=>l.block===sq.id),beds=gardens.filter(o=>contains(sq.polygon,[o.x,o.z]));
    if(sq.use==='palaistra'||sq.use==='stable'||sq.use==='precinct')continue;
    for(const [u,v] of [[-.46,-.4],[-.46,.4],[.46,-.4],[.46,.4],...[-.36,-.24,-.12,0,.12,.24,.36].flatMap(u=>[[u,-.44],[u,.44]])]){
      const x=g.centre[0]+a*u*g.long-b*v*g.short,z=g.centre[1]+b*u*g.long+a*v*g.short,o={x,z,yaw:0,w:1.05,d:1.05};
      if(!corners(o).every(p=>contains(sq.polygon,p))||[...own,...solid,...beds].some(q=>overlap(q,o)))continue;
      flowers.push({x,z,yaw:rng.range(0,6),what:rng.random()<.72?'oleander':'pomegranate',seed:rng.int(0,3)});
    }
  }
  return flowers;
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
        const open=!wide;
        wide||=yard?Math.max(.6,yard):FOOTWAY;
        const m2=q(wide/2);
        ways.push({x:m2[0],z:m2[1],yaw:Math.atan2(-u[1],u[0]),w:l/n/2+(k===0||k===n-1?.5:.02),d:wide/2,...open&&{open:s}});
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
  }).concat(gardens,footways());
}
// What stands in the yards of the lost sanctuaries and offices, with half sizes.
const solid={hearth:[1,1],axones:[.7,.3],altar:[.95,.65],smallAltar:[.5,.4],siteBench:[1.5,.25],notice:[.8,.15],shields:[1.6,.3],votives:[1.1,.25],
  basin:[.45,.45],parapet:[1.9,1.9],hermStoa:[5.8,2.2],horos:[.2,.12],stele:[.5,.3],measures:[1.1,.6],skiff:[2.6,1],hekate:[.8,.6],tanks:[5.8,2.6],rack:[1.8,.4]};
export function siteThings(){
  return cityPlan().sites.flatMap(s=>[...s.things,...siteGates(s)].flatMap(([what,u,v,turn=0,width])=>{
    const trade=what==='bench'?'siteBench':what==='gateway'?what+width.toFixed(1):what,[x,z]=sitePoint(s,u,v),[w,d]=solid[trade]??[1,.5];
    return [{x,z,yaw:s.yaw+turn,w,d,trade,seed:0,site:s.id}];
  }));
}
// Solid parts, for collisions, plants and footpaths.
export function placeBases(ground){
  const {stalls,benches,crafts}=publicPlaces(),box=(o,id,h)=>{
    const y=ground(o.x,o.z);
    return {id,cx:o.x,cz:o.z,halfW:o.w,halfD:o.d,rotY:o.yaw,minY:y-.3,maxY:y+h};
  };
  const beds=gardenBeds(ground).flatMap((o,i)=>{const t=o.terrace;return t?{...box(o,'garden-terrace-'+i,0),minY:t.top-t.deep,maxY:t.top+.2}:[]});
  const walk=['wrestling','shadedWalk','court','hermStoa'],through=o=>walk.includes(o.trade)||o.trade.startsWith('gateway');
  const lost=cityPlan().sites.flatMap(s=>footprint(sitePlan(s)).map((b,i)=>{
    const y=ground(b.cx,b.cz);return {...b,id:s.id+'-'+i,findId:s.id,minY:y-.4,maxY:y+(i<s.wings.length?4:2.2)};
  })).concat(siteThings().filter(o=>!through(o)).map((o,i)=>box(o,'lost-thing-'+i,o.trade==='parapet'?1.1:o.trade==='siteBench'?.46:1.2)));
  // The rear wall of the portico of the Herms, with its three figures.
  for(const o of siteThings().filter(o=>o.trade==='hermStoa'))lost.push(box({...o,x:o.x-Math.sin(o.yaw)*1.35,z:o.z-Math.cos(o.yaw)*1.35,d:.8},'herm-stoa-wall',3));
  return [...beds,...lost,...stalls.map((s,i)=>box(s,'local-stall-'+i,2.3)),...benches.map((b,i)=>box(b,'local-bench-'+i,.46)),...crafts.filter(b=>b.trade!=='wrestling'&&b.trade!=='shadedWalk').map((b,i)=>box(b,'local-craft-'+i,{pigs:.75,wrestling:.1,training:.4,shadedWalk:3}[b.trade]??1.6))];
}

const wood=[.20,.125,.066],pale=[.37,.265,.155],lime=[.60,.57,.50];
const cloths=[[.56,.49,.36],[.44,.17,.10],[.50,.34,.13],[.33,.36,.33],[.62,.57,.46]];
function booth(s){
  const k=kit('booth/'+s.seed),rng=new RNG('booth/'+s.seed),cloth=rng.pick(cloths);
  for(const x of [-.96,.96]){
    k.rod([x,-.25,-.88],[x,1.94,-.88],.033,wood);k.rod([x,-.25,.90],[x,2.24,.90],.033,wood);
    k.rod([x,1.94,-.9],[x,2.24,.95],.026,pale);
  }
  k.rod([-1.05,2.24,.92],[1.05,2.24,.92],.028,pale);k.rod([-1.05,1.94,-.89],[1.05,1.94,-.89],.028,pale);
  // The awning hangs a little between its poles and over the front.
  const n=5;for(let i=0;i<n;i++){
    const t=(i+.5)/n,sag=.10*Math.sin(Math.PI*t);
    k.box(2.16,.014,1.88/n+.03,cloth,[0,1.965+.3*t-sag,-.9+1.84*t],[-.16+(.5-t)*.33,0,0]);
  }
  k.box(2.16,.17,.014,cloth,[0,2.17,.975]);
  // Trestle table, the counter towards the aisle.
  k.box(1.78,.045,.56,pale,[0,.78,.52]);
  for(const x of [-.72,.72])for(const z of [.32,.72])k.rod([x,-.05,z],[x*.92,.77,.52],.025,wood);
  // What is for sale, in baskets and heaps along the counter.
  const fill=rng.pick([[.33,.125,.045],[.13,.17,.05],[.42,.30,.08],[.16,.022,.045],[.50,.40,.20],[.30,.33,.09]]);
  for(const x of s.bare?[]:[-.62,-.1,.45])if(rng.random()<.85)k.basket(rng.range(.15,.2),.13,[.27,.175,.078],[x+rng.range(-.05,.05),.80,.52],{fill:rng.random()<.7?fill:[.52,.39,.17],lump:.036});
  return k.done();
}
// Dug beds with trodden paths between: cabbage, leeks and onions, beans or a
// vine on canes. Watered by hand, so green in August when all else is straw.
const earth=[.105,.066,.040];
function plot(o){
  const k=kit('plot/'+o.seed),rng=new RNG('plot/'+o.seed),m=builder(),rows=Math.floor(o.d*2/1.5),L=o.w*2;
  let last='';
  for(let r=0;r<rows;r++){
    const v=(r-(rows-1)/2)*1.5,crop=rng.pick(Object.keys(crops).filter(c=>c!==last));last=crop;
    // A mounded bed, raked round and sunk into the ground at its edges.
    k.add(new CylinderGeometry(.56,.60,L,14,Math.ceil(L/.5)),earth,[0,-.10,v],[0,0,Math.PI/2],[.42,1,1],.05);
    const plant=(u,w)=>{const at=new RNG(o.seed+'/'+r+'/'+u+w);crops[crop](m,at,u+rng.range(-.03,.03),v+w)};
    if(crop==='climber')for(let u=-L/2+.45;u<L/2-.2;u+=.85){
      for(const e of [-1,1])k.rod([u,.05,v+e*.32],[u+rng.range(-.04,.04),1.70,v-e*.05],.012,pale,4);
      plant(u,0);
    }else for(const lane of crop==='gourd'?[0]:[-.24,.24])for(let u=-L/2+.25;u<L/2-.12;u+={leek:.17,gourd:.95,salad:.32}[crop]??.46)if(rng.random()>.07)plant(u,lane);
  }
  // Plants grow from the top of the bed.
  const g=m.finish('garden').toNonIndexed();g.translate(0,.13,0);
  return mergeGeometries([k.done(),g]);
}
// A few models of each kind, shared by every place that uses them.
const clothes=4,plots=5;
// On a slope a bed is a level terrace behind dry-stone walls.
export function terrace(o,ground){
  const h=corners(o).map(p=>ground(...p)),top=Math.max(...h),fall=top-Math.min(...h);
  return fall<.4?null:{top:top+.06,fall,deep:fall<.95?1.2:1.9,steep:fall>1.65};
}
// A bed on a steep slope becomes two or four narrower steps, each behind a
// wall no higher than a person can work over.
let steps;
export function gardenBeds(ground){
  if(steps)return steps;
  const split=(o,left)=>{
    const t=terrace(o,ground);
    if(!t||t.fall<1.05||!left)return t?.steep?[]:[{...o,terrace:t}];
    const c=Math.cos(o.yaw),s=Math.sin(o.yaw),at=(u,v)=>ground(o.x+c*u+s*v,o.z-s*u+c*v);
    const across=Math.abs(at(o.w,0)-at(-o.w,0))>Math.abs(at(0,o.d)-at(0,-o.d));
    if((across?o.w:o.d)<1.8)return t.steep?[]:[{...o,terrace:t}];
    return [-1,1].flatMap(e=>{
      const u=across?e*o.w/2:0,v=across?0:e*o.d/2;
      return split({...o,x:o.x+c*u+s*v,z:o.z-s*u+c*v,w:across?o.w/2:o.w,d:across?o.d:o.d/2},left-1);
    });
  };
  return steps=publicPlaces().gardens.flatMap(o=>split(o,2));
}
function terraceWalls(w,d,deep,seed){
  const k=kit('terrace/'+seed+deep),r=k.rng;
  k.box(2*w,.2,2*d,earth,[0,-.09,0]);
  for(const [x,z,L,turn] of [[0,d,w,0],[0,-d,w,0],[w,0,d,1],[-w,0,d,1]])for(let y=.16;y>-deep;y-=.19){
    for(let s=-L-.1;s<L+.05;){
      const l=Math.min(L+.14-s,r.range(.28,.62)),c=s+l/2,v=r.range(.74,1.12),off=r.range(-.03,.03);
      k.box(turn?.36:l-.015,.18,turn?l-.015:.36,[.42*v,.37*v,.29*v],turn?[x+off,y-.09,c]:[c,y-.09,z+off],[0,r.range(-.05,.05),r.range(-.03,.03)]);s+=l;
    }
  }
  return k.done();
}
function model(kind){
  const [what,a,b]=kind.split('/');
  if(what==='bench'){
    const k=kit(kind);
    k.box(1.86,.13,.44,lime,[0,.385,0]);for(const x of [-.66,.66])k.box(.2,.5,.38,lime,[x,.08,0]);
    return k.done();
  }
  if(what==='plot'){const [w,d]=a.split('x').map(Number);return plot({seed:kind,w,d})}
  if(what==='step'){const [w,d]=a.split('x').map(Number),[,,,deep]=kind.split('/');return mergeGeometries([plot({seed:'plot/'+a+'/'+b,w:w-.2,d:d-.2}),terraceWalls(w-.18,d-.18,+deep,a+b)])}
  if(what==='trade')return tradeModel(a,b);
  if(what==='vases')return vaseGroup(vaseSets[a],kind.endsWith('/far'));
  if(what==='booth'&&a==='potter')return booth({seed:kind,bare:true});
  if(what==='flower')return blossomModel(a,+b,kind.endsWith('/far'));
  const goods=trades[a]?tradeModel(a,b).translate(0,0,-.12):smallKitSite(['local/'+kind,0,0,.9,0,[[a,0,-.18,Math.PI]]]);
  goods.scale(.82,.82,.82);
  return mergeGeometries([booth({seed:kind}),goods]);
}
// Where museum pots stand: potters' booths, wine shops, graves, shrines.
export function vasePlaces(){
  const {stalls,crafts}=publicPlaces(),out=[],put=(o,set,u,v,turn=0,near=48)=>{
    const c=Math.cos(o.yaw),s=Math.sin(o.yaw);out.push({x:o.x+c*u+s*v,z:o.z-s*u+c*v,yaw:o.yaw+turn,set,near,lean:o.lean??0});
  };
  stalls.filter(s=>s.trade==='potter').forEach((s,i)=>put({...s,lean:.25},'potter'+i%3,0,0,0,60));
  crafts.filter(c=>c.trade==='wineShop').forEach(c=>put({...c,lean:.6},'wine',0,0));
  crafts.filter(c=>c.trade==='shrine').forEach((c,i)=>{if(i%3<2)put(c,'gift'+i%2,.1,.62)});
  potteryTables.forEach(({x,z,ry,u,v},i)=>put({x,z,yaw:ry},'row'+i%2,0,-Math.sign(v)*1.12,v>0?Math.PI:0,60));
  roadsideMarkers.forEach(([x,z,ry],i)=>{if(i%5!==4)put({x,z,yaw:ry},'grave'+i%3,.05,.42)});
  return out;
}
export function buildPublicPlaces(ground){
  const root=new Group(),{stalls,benches,crafts,doors}=publicPlaces(),models=new Map(),up=new Vector3(0,1,0),n=new Vector3();
  root.name='public places';
  const material=new MeshStandardMaterial({vertexColors:true,roughness:.86,side:DoubleSide});material.name='small-kit';
  const sites=[
    ...stalls.map((o,i)=>({...o,kind:'booth/'+o.trade+'/'+i%clothes,lean:.25})),
    ...benches.map(o=>({...o,kind:'bench',lean:1})),
    ...crafts.map(o=>({...o,kind:'trade/'+o.trade+'/'+o.seed,lean:.6})),
    ...siteThings().map(o=>({...o,kind:'trade/'+o.trade+'/0',lean:o.trade==='court'?1:o.trade==='skiff'?0:.2,...o.trade==='skiff'&&{y:0}})),
    ...vasePlaces().map(o=>({...o,kind:'vases/'+o.set,light:'vases/'+o.set+'/far',turn:22})),
    ...doors.map(o=>({...o,kind:'trade/'+o.trade+'/0',lean:.8,near:58})),
    ...gardenBeds(ground).map((o,i)=>{const t=o.terrace,size=o.w+'x'+o.d+'/'+i%plots;return t?{...o,kind:'step/'+size+'/'+t.deep,lean:0,y:t.top,near:85}:{...o,kind:'plot/'+size,lean:1}}),
    ...blossoms().map(o=>{const kind='flower/'+o.what+'/'+o.seed;return {...o,kind,lean:.4,...climbers.includes(o.what)||o.what.startsWith('arbour')?{light:kind+'/far',near:95,lean:0}:{near:o.what==='pots'?50:95}}}),
  ].map(o=>({...o,far:o.near??(o.kind[0]==='p'?85:130)}));
  let turn=0;
  // Look over a share of the places each frame. Models are made as they are
  // first needed, one a frame, and meshes come and go with distance.
  root.userData.update=(x,z,all=false)=>{
    let made=false;const step=all?1:8;
    for(let i=turn++%step;i<sites.length;i+=step){
      const o=sites[i],d=Math.hypot(o.x-x,o.z-z);
      const kind=o.light&&d>(o.turn??30)+(o.mesh?.userData.kind===o.kind?6:0)?o.light:o.kind;
      if(o.mesh&&d>o.far+15){root.remove(o.mesh);o.mesh=null}
      if(d>o.far||o.mesh?.userData.kind===kind||o.set&&!vasesReady())continue;
      if(!models.has(kind)){if(made&&!all)continue;made=true;models.set(kind,model(kind))}
      if(o.mesh){o.mesh.geometry=models.get(kind);o.mesh.userData.kind=kind;o.mesh.castShadow=kind===o.kind;continue}
      const mesh=new Mesh(models.get(kind),o.set?vaseMaterial():material),g=(u,v)=>ground(o.x+u,o.z+v);
      mesh.name='local-'+o.kind;mesh.userData.kind=kind;mesh.castShadow=o.kind[0]!=='p'&&kind!==o.light;mesh.receiveShadow=true;
      n.set((g(-1.5,0)-g(1.5,0))*o.lean,3,(g(0,-1.5)-g(0,1.5))*o.lean).normalize();
      mesh.position.set(o.x,o.y??g(0,0),o.z);mesh.quaternion.setFromUnitVectors(up,n);mesh.rotateY(o.yaw);
      root.add(mesh);o.mesh=mesh;
    }
  };
  return root;
}
