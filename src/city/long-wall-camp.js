import {Matrix4} from 'three/webgpu';
import {innerHuts} from '../data/inner-fields.js';
import {mulberry32} from '../core/rng.js';
import {atticaGround} from '../world/attica-ground.js';
import {getCoreGrid} from '../world/athens_heightfield.js';
import {residentialPaths} from './residential-paths.js';
import {stands} from './standing-houses.js';
import {gateCarts} from './gate-parking.js';
import {THEMISTOCLEAN_WALL_RING as ring,LONG_WALLS,ANCIENT_ROADS,HISTORIC_GATES,distToPolylineWithTangent,
  queryNearestRoad,isCivicOrWaterExcluded,wallTowers} from './athens_master_plan.js';

// The pitched roofs and individual households are interpretive. Leave
// an open strip beside the Piraeus road and passages to the wall.
export const campRow=[
  [-1268.4,570.6,.94,-2.93],[-1281.2,574.1,1.06,-2.74],
  [-1201.9,549.28,.84,-3.03],[-1210.56,552.98,1.14,-2.62],
  [-1228.03,553.09,1.05,-2.69],[-1237.87,560.94,.88,-2.58],
  [-1250.46,559.14,1.08,-2.97],[-1254.31,570.35,1.07,-2.75],
  [-1295.79,579.41,.92,-2.94],[-1307.36,582.21,1.14,-2.89],
  [-1319.2,583.95,.92,-2.86],[-1330.99,585.11,.95,-2.7],
  [-1352.98,594.22,1.08,-2.72],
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

// These temporary shelters are conjectural. They fill the open strip behind
// the city wall, between the towers, the gates and the roads. Thucydides
// (2.17) has the country people settle along the walls and in the towers.
// Trodden ways to the houses behind the wall stay open.
const trails=residentialPaths.filter(({door,pts})=>stands(door)&&pts.some(([x,z])=>distToPolylineWithTangent(x,z,ring,true).dist<20)).map(p=>p.pts);
// Wagons wait inside the main gates.
const wagons=HISTORIC_GATES.filter(g=>g.major).flatMap(g=>gateCarts(g.id,...ring[g.idx]));
const trodden=(x,z)=>wagons.some(w=>Math.hypot(w.x-x,w.z-z)<8.5)||
  trails.some(pts=>distToPolylineWithTangent(x,z,pts).dist<7);
function* openStrip(){
  const gates=new Map(HISTORIC_GATES.map(g=>[g.idx,g]));
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],l=Math.hypot(u-x,v-z),tx=(u-x)/l,tz=(v-z)/l;
    // The wagons and barrows of a main gate stand up to 40 m along the wall.
    const next=(i+1)%ring.length,yard=k=>!gates.has(k)?8:gates.get(k).major?42:30;
    const from=yard(i),to=l-yard(next),towers=wallTowers(ring,i,0,0);
    let run=null;
    for(let at=from;at<=to;at+=3){
      const a=x+at*tx-9*tz,b=z+at*tz+9*tx;
      const free=!towers.some(t=>Math.abs(t.at-at)<t.half+5)&&queryNearestRoad(a,b).clearance>8&&!isCivicOrWaterExcluded(a,b,2)&&!trodden(a,b);
      if(free)run??=at;
      if((!free||at+3>to)&&run!==null){const end=free?at:at-3;if(end-run>5)yield [i,run,end];run=null}
    }
  }
}
const intervals=[...openStrip()];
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
  site.y=low-(fire?.014:.04+(site.sunk??0));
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
    for(let j=0;j<4000;j++){
      const i=Math.floor(rnd()*3);
      const [x0,z0]=points[i],[x1,z1]=points[i+1];
      const length=Math.hypot(x1-x0,z1-z0);
      const at=23+rnd()*(length-46);
      const offset=9+rnd()*13;
      const t=siteAt(points,i,at,offset*side,.78+rnd()*.44,(rnd()-.5)*.38);
      const {x,z,scale}=t;
      if(x<-1160&&x>-1375&&z>520&&z<620)continue;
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
  // Others live on the open land farther in, among the plots.
  const inner=tents.length;
  for(const [x,z,rotY,scale] of innerHuts){const t={x,z,rotY,scale,sunk:.01};if(seat(t))tents.push(t)}
  return {tents,fires,outer,inner};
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
    // The household lives before its door as well: its washing, jars and
    // cooking stand there, and nothing grows on that ground.
    const yards=campSites().tents.map(t=>{const [cx,cz]=campPoint(t,.5*t.scale,.6*t.scale);return {cx,cz,halfW:3.7*t.scale,halfD:3.3*t.scale,rotY:t.rotY}});
    for(const p of [...campFootprints(),...yards]){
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
    const cloth=(x,z,w,d)=>world._addLocalOBB(t,x*s,z*s,w*s,d*s,y-1,y+2.62*s,'camp:fabric',{blocksCamera:false}); // the cloth parts before the lens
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
    const wall=(u,v,w,d)=>world._addLocalOBB(p,u,v,w,d,y-1,y+peak,'camp:fabric',{blocksCamera:false});
    wall(0,-depth,half,.05);
    for(const side of [-1,1]){
      wall(side*half,0,.052,depth);
      wall(side*(half+.61)/2,depth,(half-.61)/2,.052);
      if(side===shade)for(const v of [-1.1,1.1])
        world._addLocalCyl(p,side*(half+1.34),v,.045,y-1,y+1.5,'camp:post');
    }
  }
}
