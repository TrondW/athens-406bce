// What grows between the shrubs on the hills inside and beside the walls, and on
// the waste ground outside them: the
// south slope of the Acropolis, Areopagus, Pnyx, Mouseion and the hill of the
// Nymphs. Thyme cushions on the dry shoulders, asphodel stalks gone to seed in
// drifts, capers where rock shows, tall herbs in the gullies. Hymettian thyme
// and the asphodel of poor ground are both proverbial; the drifts are invented.
import {RNG} from '../core/rng.js';
import {fbmPatch} from '../plants/patches.js';
import {untrodden} from '../city/trodden.js';
import {onTilledLand} from './tilled-land.js';
import {atFold,atFloor,grazed,onTrack,pastureSward} from './pasture-plan.js';
import {ANCIENT_STREAMS,LONG_WALLS,THEMISTOCLEAN_WALL_RING,distToPolylineWithTangent,isCivicOrWaterExcluded,isInsideThemistocleanWall,queryNearestRoad} from '../city/athens_master_plan.js';
import {nearFieldPath} from '../city/field-paths.js';
import {touchesBurialPlot} from '../city/kerameikos-plots.js';

export const hills=[
  {id:'south slope',x:-20,z:105,rx:230,rz:105},{id:'areopagus',x:-310,z:-108,rx:105,rz:85},
  {id:'pnyx',x:-640,z:0,rx:150,rz:135},{id:'nymphs',x:-600,z:-190,rx:90,rz:75},{id:'mouseion',x:-610,z:460,rx:210,rz:190},{id:'kolonos agoraios',x:-462,z:-456,rx:64,rz:62},
];
export const onHill=(x,z)=>hills.some(h=>((x-h.x)/h.rx)**2+((z-h.z)/h.rz)**2<1);
/** Above zero where ground gathers water, below on a rib. */
export const hollow=(at,x,z,r=6)=>(at(x+r,z)+at(x-r,z)+at(x,z+r)+at(x,z-r))/4-at(x,z);

// Waste ground between the city wall and the farther fields, and the pasture.
const BELT=[11,185];
export const waste=(x,z,pad=0)=>{
  if(x<-1420||x>1000||z<-1420||z>1240||isInsideThemistocleanWall(x,z))return false;
  const d=distToPolylineWithTangent(x,z,THEMISTOCLEAN_WALL_RING,true).dist;return d>BELT[0]-pad&&d<BELT[1]+pad||grazed(x,z)>-pad/80;
};
/** Drifts of what goats leave: thistle and fennel by the roads, asphodel, thyme, squill in flower. */
export function planWasteTile(ix,iz,size,at){
  const out=[],cx=(ix+.5)*size,cz=(iz+.5)*size;
  if(!waste(cx,cz)||onHill(cx,cz))return out;
  const rng=new RNG(`waste ground/${ix}/${iz}`),n=Math.round(size/.95),road=queryNearestRoad(cx,cz).clearance,streams=Object.values(ANCIENT_STREAMS).filter(s=>distToPolylineWithTangent(cx,cz,s.pts).dist<s.width/2+20),longs=Object.values(LONG_WALLS).some(w=>distToPolylineWithTangent(cx,cz,w).dist<22),herd=grazed(cx,cz)>-.2;
  if(isCivicOrWaterExcluded(cx,cz,0)&&!streams.length)return out;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=(ix+(i+rng.random())/n)*size,z=(iz+(j+rng.random())/n)*size,chance=rng.random(),draw=rng.random(),plant={x,z,size:rng.range(.75,1.35),yaw:rng.range(0,6.283),tone:rng.range(.8,1.14)};
    if(chance>.62)continue;
    const thyme=fbmPatch(x*.071+19,z*.071-8),tall=fbmPatch(x*.052-13,z*.052+41),bulb=fbmPatch(x*.083+53,z*.083+27),edge=road<24?queryNearestRoad(x,z).clearance:road;
    let kind=null;
    if(edge<4.5)kind=chance<.17?(draw<.42?'fennel':draw<.75?'thistle':draw<.9?'mullein':null):null;
    else if(bulb>.60)kind=chance<.105?'squill':null;
    else if(thyme>.55)kind=chance<.24?'cushion':null;
    else if(tall>.55)kind=chance<.15?'asphodel':chance<.20?'thistle':null;
    else if(tall<.38)kind=chance<.05?'fennel':chance<.10?'thistle':chance<.115?'mullein':null;
    // Tufts of straw and wall barley between them, bitten down on the pasture.
    kind??=edge>2&&chance>.30&&fbmPatch(x*.11+3,z*.11-61)>.46?(draw<.62?'straw':'barley'):null;
    if(!kind||edge<1.3||longs)continue;
    if(streams.some(s=>distToPolylineWithTangent(x,z,s.pts).dist<s.width/2+2.5)||nearFieldPath(x,z,.6)||touchesBurialPlot(x,z,1)||isCivicOrWaterExcluded(x,z,0))continue;
    if(herd&&grazed(x,z)>0){if(onTrack(x,z,.35)||atFold(x,z,2)||atFloor(x,z,9)||!pastureSward(x,z))continue}
    else if(onTilledLand(x,z,.4))continue;
    out.push({...plant,kind,size:plant.size*(kind==='cushion'?1.45:1)});
  }
  return out;
}

export function planHillTile(ix,iz,size,at){
  const out=[],cx=(ix+.5)*size,cz=(iz+.5)*size;
  if(!onHill(cx,cz))return out;
  const rng=new RNG(`hill-herbs/${ix}/${iz}`),n=Math.round(size/.8);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=(ix+(i+rng.random())/n)*size,z=(iz+(j+rng.random())/n)*size,chance=rng.random(),draw=rng.random();
    const plant={x,z,size:rng.range(.75,1.4),yaw:rng.range(0,6.283),tone:rng.range(.8,1.14)};
    const thyme=fbmPatch(x*.085+7,z*.085),stalk=fbmPatch(x*.047-31,z*.047+5);
    if(Math.max(thyme,stalk)<.44||chance>.75)continue;
    if(queryNearestRoad(x,z).clearance<.9||onTilledLand(x,z,.3)||untrodden(x,z)<.7)continue;
    const steep=Math.hypot(at(x+1,z)-at(x-1,z),at(x,z+1)-at(x,z-1))/2,damp=hollow(at,x,z);
    if(steep<.05)continue;
    let kind=null;
    // Broad rosettes are trodden out long before the grass is.
    const quiet=queryNearestRoad(x,z).clearance>2.4&&untrodden(x,z)>.94;
    if(damp>.12&&draw<.30&&!quiet)continue;
    if(damp>.12&&draw<.30)kind=draw<.10?'mallow':draw<.18?'mullein':draw<.24?'cucumber':'thistle';
    else if(steep>.42&&draw<.09)kind='caper';
    else if(thyme>.52)kind=chance<.36?'cushion':null;
    else if(stalk>.53)kind=chance<.20?'asphodel':chance<.25?'thistle':null;
    if(kind)out.push({...plant,kind,size:plant.size*(kind==='cushion'?1.45:kind==='caper'?1.7:1)});
  }
  return out;
}
