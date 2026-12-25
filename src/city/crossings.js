// Every place where a way crosses water or a wall: bridges, fords, footbridges
// and gates, in the city, along the Long Walls and at Piraeus. Nothing is
// listed by hand. The crossings are found from the lines of the roads, waters
// and walls, and from the builders of the bridges that stand off the roads, so
// a new road or bridge appears here by itself. test/crossings.test.mjs walks
// and rides all of them.
import {ANCIENT_ROADS,ANCIENT_STREAMS,DIPYLON,LONG_WALLS,RING_CROSSING,THEMISTOCLEAN_WALL_RING,dipylonLane,roadTrace,roadWidthAt} from './athens_master_plan.js';
import {agraiCrossing,eastRingCrossing,ilissosCrossings,timberFootbridge} from './agrai.js';
import {ATTIC_WATER_REACHES} from '../geo/attic-waters.js';
import {streetFootbridges,streetSpans} from './street-footbridges.js';
import {cityPlan} from './city-plan.js';
import {PORT_FEATURES,PORT_STREETS} from '../geo/port-layout.js';
import {PORT_CIRCUIT,HILL_ROAD} from '../geo/port-town.js';
import {FORD_X} from '../world/ilissos-ford.js';
import {coveredChannel} from '../world/eridanos-bed.js';

const ring=[...THEMISTOCLEAN_WALL_RING,THEMISTOCLEAN_WALL_RING[0]];
const ways=()=>[
  ...ANCIENT_ROADS.map(r=>({id:r.id,pts:roadTrace(r),cart:!r.stepped&&r.id!=='peripatos',width:(x,z)=>roadWidthAt(r,x,z)})),
  ...streetSpans().map(o=>cityPlan().streets.find(s=>s.id===o.street)).map(s=>({id:'street-'+s.id,pts:s.pts,cart:true,width:()=>s.width})),
  ...PORT_STREETS.map(f=>({id:'port-'+f.id,pts:f.pts,cart:true,width:()=>f.width})),
  {id:'port-hill-road',pts:HILL_ROAD.pts,cart:true,width:()=>HILL_ROAD.width},
];
const waters=()=>[
  ...ATTIC_WATER_REACHES.map(r=>({id:r.id,pts:r.pts,width:r.width})),
  {id:'great-drain',pts:ANCIENT_STREAMS.greatDrain.pts,width:ANCIENT_STREAMS.greatDrain.width},
];
const walls=()=>[
  {id:'city',pts:ring},
  ...Object.entries(LONG_WALLS).map(([id,pts])=>({id:'long-'+id,pts})),
  ...PORT_CIRCUIT.map(w=>({id:w.id,pts:w.pts})),
  ...PORT_FEATURES.filter(f=>f.kind==='gate'||f.kind==='curtain').map(f=>({id:f.id,pts:f.pts})),
];

const lengths=pts=>{const s=[0];for(let i=1;i<pts.length;i++)s.push(s[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return s};
/** Stations along `way` where it meets `other`, each place once. */
function meetings(way,other){
  const s=lengths(way),out=[];
  for(let i=1;i<way.length;i++)for(let j=1;j<other.length;j++){
    const [a,b]=way[i-1],[c,d]=way[i],[e,f]=other[j-1],[g,h]=other[j],D=(c-a)*(h-f)-(d-b)*(g-e);
    if(Math.abs(D)<1e-9)continue;
    const t=((e-a)*(h-f)-(f-b)*(g-e))/D,u=((e-a)*(d-b)-(f-b)*(c-a))/D;
    if(t<-1e-6||t>1+1e-6||u<-1e-6||u>1+1e-6)continue;
    const at=s[i-1]+t*(s[i]-s[i-1]);
    if(!out.some(o=>Math.abs(o-at)<2))out.push(at);
  }
  return out;
}
/** The stretch of a line between two stations, with its own bends. */
export function stretch(pts,from,to){
  const s=lengths(pts),at=q=>{let i=1;while(i<pts.length-1&&s[i]<q)i++;const t=Math.max(0,Math.min(1,(q-s[i-1])/(s[i]-s[i-1])));return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*t,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*t]};
  from=Math.max(0,from);to=Math.min(s.at(-1),to);
  return [at(from),...pts.filter((p,i)=>s[i]>from+.01&&s[i]<to-.01),at(to)];
}
/** A line beside another, `off` metres to its right. */
export function beside(pts,off){
  return pts.map(([x,z],i)=>{
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],n=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return [(q[0]-p[0])/l,(q[1]-p[1])/l]};
    const u=n(a,i?pts[i]:b),v=n(i<pts.length-1?pts[i]:a,b),tx=u[0]+v[0],tz=u[1]+v[1],l=Math.hypot(tx,tz)||1,k=off/Math.max(.6,(u[0]*tx+u[1]*tz)/l);
    return [x-tz/l*k,z+tx/l*k];
  });
}

const DIPYLON_AT=THEMISTOCLEAN_WALL_RING.reduce((b,p,i,all)=>Math.hypot(p[0]-DIPYLON.x,p[1]-DIPYLON.z)<Math.hypot(all[b][0]-DIPYLON.x,all[b][1]-DIPYLON.z)?i:b,0);
// The crowd's own lane through the inner gate: down the middle of one pair of
// doors, and outside them clear of the foot of the eastern tower, which stands
// askew in the way. side: 1 for the eastern doors, -1 for the western.
const throughDipylon=side=>[-26,-12,-10,-8,-6,-4,0,4,6,8,10,12,20].map(v=>DIPYLON.point(dipylonLane(DIPYLON.distance+v,side*1.54),v));
const spans=()=>[RING_CROSSING,eastRingCrossing,...ilissosCrossings,...streetSpans()];
/**
 * All crossings: {id, kind, way, over, x, z, cart, half, line}. `line` is the
 * way itself over the crossing with an approach on both sides, `half` is how
 * far from it people walk. `ford` names the crossing a horse takes instead of
 * a footbridge.
 */
export function crossings(height,{approach=24}={}){
  const out=[],roads=ways();
  const add=(way,over,kind,at,clear)=>{
    let line=stretch(way.pts,at-clear-approach,at+clear+approach);const [x,z]=stretch(way.pts,at,at+.01)[0];
    // A road that ends at the gate goes on in the street behind it.
    for(const turn of [0,1]){
      if(turn)line.reverse();
      const end=line.at(-1);
      if(Math.hypot(end[0]-x,end[1]-z)<16){
        const next=roads.filter(r=>r!==way).flatMap(r=>[r.pts,[...r.pts].reverse()]).map(pts=>({pts,d:Math.hypot(pts[0][0]-end[0],pts[0][1]-end[1])}))
          .filter(o=>o.d<22&&(o.pts[1][0]-x)*(line[0][0]-x)+(o.pts[1][1]-z)*(line[0][1]-z)<0).sort((p,q)=>p.d-q.d)[0];
        if(next)line.push(...stretch(next.pts,next.d<1?1:0,clear+approach));
      }
      if(turn)line.reverse();
    }
    // Nobody cuts the corner of a gate: he goes straight through it, whichever way the road came.
    if(kind==='gate'){
      const w=walls().find(w=>w.id===over),q=w&&meetings(w.pts,way.pts).map(t=>stretch(w.pts,t-1,t+1)).find(p=>Math.hypot((p[0][0]+p.at(-1)[0])/2-x,(p[0][1]+p.at(-1)[1])/2-z)<2);
      if(q){
        const l=Math.hypot(q.at(-1)[0]-q[0][0],q.at(-1)[1]-q[0][1]),n=[-(q.at(-1)[1]-q[0][1])/l,(q.at(-1)[0]-q[0][0])/l],side=Math.sign((line[0][0]-x)*n[0]+(line[0][1]-z)*n[1])||1,DEEP=6;
        const far=p=>Math.abs((p[0]-x)*n[0]+(p[1]-z)*n[1])>DEEP+1,before=line.filter((p,k)=>far(p)&&((p[0]-x)*n[0]+(p[1]-z)*n[1])*side>0),after=line.filter(p=>far(p)&&((p[0]-x)*n[0]+(p[1]-z)*n[1])*side<0);
        if(before.length&&after.length)line=[...before,[x+n[0]*side*DEEP,z+n[1]*side*DEEP],[x-n[0]*side*DEEP,z-n[1]*side*DEEP],...after];
      }
    }
    // The middle of the Dipylon's inner gate is a pier: people keep to one side. Of the two ways that meet here each takes its own doors.
    const pier=kind==='gate'&&Math.hypot(x-THEMISTOCLEAN_WALL_RING[DIPYLON_AT][0],z-THEMISTOCLEAN_WALL_RING[DIPYLON_AT][1])<2;
    out.push({id:`${kind}:${way.id}/${over}`+(out.some(o=>o.id===`${kind}:${way.id}/${over}`)?'@'+Math.round(at):''),kind,way:way.id,over,x,z,cart:way.cart,half:pier?.3:way.width(x,z)/2,line:pier?throughDipylon(way.id==='panathenaic_way'?1:-1):line});
  };
  for(const way of roads){
    for(const w of waters())for(const at of meetings(way.pts,w.pts)){
      const [x,z]=stretch(way.pts,at,at+.01)[0];
      add(way,w.id,spans().some(s=>Math.hypot(s.x-x,s.z-z)<4)?'bridge':w.id==='eridanos-city'&&coveredChannel(x,z)?'covered':'ford',at,w.width/2+10);
    }
    for(const w of walls())for(const at of meetings(way.pts,w.pts)){
      // Several builders draw a stretch of the same wall at a harbour gate.
      const [x,z]=stretch(way.pts,at,at+.01)[0];
      if(out.some(o=>o.kind==='gate'&&o.way===way.id&&Math.hypot(o.x-x,o.z-z)<12))continue;
      add(way,w.id,'gate',at,14);
    }
  }
  // Footbridges and the ford lie off the roads, on their own axes.
  const river=ANCIENT_STREAMS.ilissos.pts,k=river.findIndex(([x],i)=>i&&(river[i-1][0]-FORD_X)*(x-FORD_X)<=0),[a,b]=river[k-1],[c,d]=river[k],t=(FORD_X-a)/(c-a),l=Math.hypot(c-a,d-b);
  const fz=b+(d-b)*t,nx=(d-b)/l,nz=-(c-a)/l;
  out.push({id:'ford:agrai',kind:'ford',way:'agrai',over:'ilissos-city',x:FORD_X,z:fz,cart:false,half:.35,horse:true,line:[-14,14].map(v=>[FORD_X+nx*v,fz+nz*v])});
  const agrai=agraiCrossing(height),timber=timberFootbridge(height);
  for(const [id,over,p,end] of [['agrai','ilissos-city',agrai,Math.max(...agrai.steps.map(s=>Math.abs(s.v)),agrai.span)],['kerameikos','eridanos-city',timber,timber.end+7*timber.tread],...streetFootbridges(height).map(b=>['street-'+b.street,'eridanos-city',b,b.end+7*b.tread])])
    out.push({id:'footbridge:'+id,kind:'footbridge',way:id,over,x:p.x,z:p.z,cart:false,half:p.half,line:[p.point(0,-end-6),p.point(0,end+6)]});
  for(const o of out)if(o.kind==='footbridge'){
    const other=out.filter(q=>q.kind!=='footbridge'&&q.over===o.over&&(q.cart||q.horse)).sort((p,q)=>Math.hypot(p.x-o.x,p.z-o.z)-Math.hypot(q.x-o.x,q.z-o.z))[0];
    o.ford=other?.id;
  }
  return out;
}
