import {Matrix4} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';
import {atticaGround} from '../world/attica-ground.js';
import {getCoreGrid} from '../world/athens_heightfield.js';
import {THEMISTOCLEAN_WALL_RING as ring,LONG_WALLS,ANCIENT_ROADS,distToPolylineWithTangent,
  queryNearestRoad,isCivicOrWaterExcluded,wallTowers} from './athens_master_plan.js';

// The pitched roofs and individual households are interpretive. Leave
// an open strip beside the Piraeus road and passages to the wall.
export const campRow=[
  [-1217.4,236.9,.94,2.73],[-1225.54,234.46,1.06,2.92],
  [-1234.4,231.3,.84,2.63],[-1243.6,229.28,1.14,3.04],
  [-1257.88,219.22,1.05,2.97],[-1270.45,219.9,.88,3.08],
  [-1279.65,211.12,1.08,2.69],[-1289.3,218,1.07,2.91],
  [-1335.4,226.4,.92,-2.52],[-1344.8,233.7,1.14,-2.47],
  [-1354.88,240.15,.92,-2.44],[-1365.16,246.05,.95,-2.28],
  [-1381.47,263.38,1.08,-2.30],
].map(([x,z,scale,rotY],i)=>({
  x,z,rotY,scale,half:scale*(1.75+.13*(i%4)),depth:scale*(1.92+.12*(i%5)),
  eave:scale*(.89+.085*(i%3)),peak:scale*(2.33+.11*(i%4)),
  shade:i%3===1?-1:i%3===0?1:0,
}));

// Local axes follow the ridge with the doorway on +Z.
export function campPoint({x,z,rotY},u,v){
  const c=Math.cos(rotY),s=Math.sin(rotY);
  return [x+u*c+v*s,z-u*s+v*c];
}

// The shared cook fire stands downwind of the awnings, on the open
// ground between two doorways. Keep the stand clear of the guy ropes.
const [fireX,fireZ]=campPoint(campRow[4],-3.4,9.3);
export const cookSite={x:fireX,z:fireZ,rotY:campRow[4].rotY};

// These temporary shelters are conjectural. The pairs of distances
// along each segment of the city wall mark open ground between tower
// returns and lanes leading to the houses. Use the same strips during
// the layout pass and in the finished scene.
const intervals=[
  [0,69,81,147,160],[1,64,74,125,144],[2,73,83,123,130,150,156],
  [3,52,62,86,89,181,199],[4,20,27,70,75],[5,65,68],
  [6,26,27,182,195,213,217],[7,19,27,45,68,107,138,161,177],
  [8,29,32,63,69,108,128,164,167,192,195,241,257,276,313,332,369],
  [10,86,88,115,144,184,195],[11,45,72,101,139,165,167,191,195,213,223],
  [12,19,31,59,81,110,116,164,183,220,242],[13,19,27,45,81,106,127,157,195,213,227],
  [14,21,27,69,76,101,136,161,195,235,247],[15,19,27,45,83,101,139,166,171,250,262],
  [16,19,30,55,66,163,185],[17,101,110],[18,26,27,157,159],[19,30,34,76,90,109,115,141,146,165,202],
];
// Leave the farm courtyards along the first two approaches open.
const farmyards=[[-1078,269],[-995,-207],[-1217,-66],[-1161,-143],[-1211,203]];
const road=ANCIENT_ROADS.find(r=>r.id==='piraeus_highway');
const distance=(x,z,wall)=>distToPolylineWithTangent(x,z,wall,wall===ring).dist;

// Fit a plane to the slope. Vary the heights of the wooden feet
// while preserving plumb posts and the full height above each foot.
// Refuse a broken ledge that would swallow a jar or lift the canvas.
function seat(site,fire=false){
  const {x,z,rotY,scale}=site;
  const w=fire?1:4,d=fire?1:2.9;
  const m=new Matrix4().makeRotationY(rotY),e=m.elements;
  for(const k of [0,2,5,8,10])e[k]*=scale;
  const height=(u,v)=>atticaGround(x+u*e[0]+v*e[8],z+u*e[2]+v*e[10]);
  const a=height(-w,-d),b=height(w,-d),c=height(-w,d),h=height(w,d);
  e[1]=(b+h-a-c)/(4*w);
  e[9]=(c+h-a-b)/(4*d);
  if(Math.hypot(e[1],e[9])>.18*scale)return false;
  let low=Infinity,high=-Infinity;
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const u=w*i/2,v=d*j/2;
    const y=height(u,v)-u*e[1]-v*e[9];
    low=Math.min(low,y);
    high=Math.max(high,y);
  }
  if(high-low>(fire?.045:.118))return false;
  site.y=low-(fire?.014:.04);
  site.matrix=m.setPosition(x,site.y,z);
  return true;
}

function siteAt(points,i,at,offset,scale,turn){
  const [x,z]=points[i],[u,v]=points[i+1];
  const a=Math.atan2(v-z,u-x),c=Math.cos(a),s=Math.sin(a);
  const rotY=-a+(offset<0?Math.PI:0)+turn;
  return {x:x+c*at-s*offset,z:z+s*at+c*offset,rotY,scale};
}

function layOut(){
  const rnd=mulberry32(4060217);
  const tents=[],fires=[];
  const clear=(x,z,reach)=>!tents.some(t=>(t.x-x)**2+(t.z-z)**2<(reach+t.scale*4.4)**2)
    &&!campRow.some(t=>Math.hypot(t.x-x,t.z-z)<reach+6);
  // Spread the households on both sides of the road. On the first
  // bend the thirteen individually modelled households take precedence.
  for(let k=0;k<257;k++){
    const points=k%2?LONG_WALLS.south:LONG_WALLS.north;
    const side=k%2?1:-1;
    for(let j=0;j<100;j++){
      const i=Math.floor(rnd()*3);
      const [x0,z0]=points[i],[x1,z1]=points[i+1];
      const length=Math.hypot(x1-x0,z1-z0);
      const at=23+rnd()*(length-46);
      const offset=9+rnd()*13;
      const t=siteAt(points,i,at,offset*side,.78+rnd()*.44,(rnd()-.5)*.38);
      const {x,z,scale}=t;
      if(x<-1195&&x>-1400&&z>170&&z<298)continue;
      if(farmyards.some(([u,v])=>Math.hypot(x-u,z-v)<24))continue;
      if(!clear(x,z,scale*4.4+.6)||distance(x,z,road.pts)<15)continue;
      if(distance(x,z,ring)<17||distance(x,z,LONG_WALLS.phaleric)<10)continue;
      if(queryNearestRoad(x,z).clearance<7||isCivicOrWaterExcluded(x,z,4))continue;
      if(offset<10&&wallTowers(points,i,0,0).some(p=>Math.abs(p.at-at)<10))continue;
      if(!seat(t))continue;
      tents.push(t);
      break;
    }
  }
  const outer=tents.length;
  // Vary the spacing, angle and area within the available bays.
  const choices=[];
  for(const [i,...runs] of intervals){
    for(let j=0;j<runs.length;j+=2){
      const start=runs[j],span=runs[j+1]-start;
      const count=1+Math.floor(span/9);
      const margin=(span-(count-1)*9)*.5;
      for(let k=0;k<count;k++){
        const at=start+margin+9*k;
        const t=siteAt(ring,i,at,5.95+1.08*rnd(),.74+.25*rnd(),.2*(rnd()-.5));
        if(seat(t))choices.push(t);
      }
    }
  }
  const count=Math.min(90,choices.length);
  for(let k=0;k<count;k++){
    const index=Math.floor(k*choices.length/count);
    tents.push(choices[index]);
  }
  for(let i=0;i<tents.length&&fires.length<48;i++){
    const tent=tents[(i*37)%tents.length];
    const [x,z]=campPoint(tent,1.8*(rnd()-.5),tent.scale*4.7+1.3);
    if(farmyards.some(([u,v])=>Math.hypot(x-u,z-v)<20))continue;
    if(!clear(x,z,1.21)||distance(x,z,road.pts)<14||queryNearestRoad(x,z).clearance<3)continue;
    if(fires.some(f=>(x-f.x)**2+(z-f.z)**2<7**2))continue;
    const fire={x,z,rotY:rnd()*Math.PI*2,scale:.86+rnd()*.14};
    if(seat(fire,true))fires.push(fire);
  }
  return {tents,fires,outer};
}

const plans=new WeakMap();
export function campSites(){
  const key=getCoreGrid().data;
  if(!key)return layOut();
  if(!plans.has(key))plans.set(key,layOut());
  return plans.get(key);
}

// Share the occupied ground with planting and the dirt contact pass.
export function* campFootprints(){
  const {tents,fires}=campSites();
  for(const t of [...tents,...campRow])yield {
    cx:t.x,cz:t.z,halfW:t.half??2.1*t.scale,halfD:t.depth??2.3*t.scale,
    rotY:t.rotY,exposure:.74,fade:1.18*t.scale,
  };
  for(const f of fires)yield {
    cx:f.x,cz:f.z,halfW:.48,halfD:.48,rotY:f.rotY,exposure:.93,fade:.69,
  };
  yield {
    cx:cookSite.x,cz:cookSite.z,halfW:1.08,halfD:1.67,rotY:cookSite.rotY,exposure:.93,fade:.92,
  };
}

const planting=new WeakMap();
const cell=(x,z)=>Math.floor(x/16)*2048+Math.floor(z/16);
export function clearCampPlants(spots,pad){
  const plan=campSites();
  let cells=planting.get(plan);
  if(!cells){
    cells=new Map();
    for(const p of campFootprints()){
      // Every padded footprint fits in an eight metre radius.
      for(const dx of [-8,8])for(const dz of [-8,8]){
        const key=cell(p.cx+dx,p.cz+dz);
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(p);
      }
    }
    planting.set(plan,cells);
  }
  for(let i=spots.length-1;i>=0;i--){
    const {x,z}=spots[i];
    const plots=cells.get(cell(x,z));
    if(!plots)continue;
    for(const {cx,cz,halfW,halfD,rotY} of plots){
      const c=Math.cos(rotY),s=Math.sin(rotY);
      if(Math.abs((x-cx)*c-(z-cz)*s)>halfW+pad||
         Math.abs((x-cx)*s+(z-cz)*c)>halfD+pad)continue;
      spots.splice(i,1);
      break;
    }
  }
}

export function campClearance(world,ground){
  const {tents,fires}=campSites();
  for(const t of tents){
    const {scale:s,y}=t;
    const cloth=(x,z,w,d)=>world._addLocalOBB(t,x*s,z*s,w*s,d*s,y-1,y+2.62*s,'camp:fabric');
    cloth(0,-2.3,2.1,.05);
    for(const side of [-1,1]){
      cloth(side*2.1,0,.052,2.3);
      cloth(side*1.41,2.3,.69,.05);
    }
    cloth(2.96,2.04,.82,.77);
    cloth(-2.72,1.9,.48,.24);
  }
  for(const f of fires)world._addLocalCyl(f,0,0,.83*f.scale,f.y-.4,f.y+1.4,'camp:hearth');
  const fireY=atticaGround(cookSite.x,cookSite.z);
  world._addLocalCyl(cookSite,0,0,.78,fireY-.3,fireY+1.71,'camp:hearth');
  for(const p of campRow){
    const {half,depth,peak,shade}=p;
    const y=ground(p.x,p.z);
    const wall=(u,v,w,d)=>world._addLocalOBB(p,u,v,w,d,y-1,y+peak,'camp:fabric');
    wall(0,-depth,half,.05);
    for(const side of [-1,1]){
      wall(side*half,0,.052,depth);
      wall(side*(half+.61)/2,depth,(half-.61)/2,.052);
      if(side===shade)for(const v of [-1.1,1.1])
        world._addLocalCyl(p,side*(half+1.34),v,.045,y-1,y+1.5,'camp:post');
    }
  }
}
