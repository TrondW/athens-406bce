// How every street door, rear door and yard gate of the city meets the ground
// outside it: the height of the sill over the ground that is drawn and walked,
// what stands in the way, and whether a wall foot floats or is buried.
// node pipeline/door-audit.mjs [--list 40] [--json FILE]
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import {cityLayout} from './residential-paths.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {yardWalls,gateAt} from '../src/city/planned-quarter.js';

export const REACH=[.4,.8,1.4],STEP=.22,FREE=.9;
const CELL=8;
export function boxIndex(boxes,box=b=>b){
  const cells=new Map(),out=boxes.map(o=>{const b=box(o);return {...b,own:o,c:Math.cos(b.rotY),s:Math.sin(b.rotY)}});
  for(const b of out){
    const r=Math.hypot(b.halfW,b.halfD);
    for(let i=Math.floor((b.cx-r)/CELL);i<=Math.floor((b.cx+r)/CELL);i++)for(let j=Math.floor((b.cz-r)/CELL);j<=Math.floor((b.cz+r)/CELL);j++){
      const k=i+','+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(b);
    }
  }
  const near=(x,z)=>cells.get(Math.floor(x/CELL)+','+Math.floor(z/CELL))??[];
  const inside=(b,x,z,pad=0)=>{const u=x-b.cx,v=z-b.cz;return Math.abs(u*b.c-v*b.s)<=b.halfW+pad&&Math.abs(u*b.s+v*b.c)<=b.halfD+pad};
  return {near,inside,at:(x,z,pad)=>near(x,z).filter(b=>inside(b,x,z,pad)),all:out};
}
// The top of a flight of steps under a point, or null.
export function treads(layout){
  const list=[];
  for(const {nSteps,sideAccess,placements} of layout.stairTiers){
    const extra=sideAccess?Math.min(.38,.032*(nSteps-1)):0,landing=.36+extra,tread=.31-extra/Math.max(1,nSteps-1),run=.36+(nSteps-1)*.31;
    for(const p of placements)list.push({p,nSteps,landing,tread,run,cx:p.x+Math.sin(p.rotY)*run*p.scaleZ/2,cz:p.z+Math.cos(p.rotY)*run*p.scaleZ/2,rotY:p.rotY,halfW:.94*p.scaleX,halfD:run*p.scaleZ/2+.14});
  }
  const index=boxIndex(list),pads=boxIndex(layout.doorPads??[],p=>({cx:p.x,cz:p.z,rotY:p.yaw,halfW:p.w/2,halfD:p.d/2}));
  return Object.assign((x,z)=>{
    let top=null;
    for(const b of index.at(x,z)){
      const {p,landing,tread,nSteps}=b.own,d=((x-p.x)*Math.sin(p.rotY)+(z-p.z)*Math.cos(p.rotY))/p.scaleZ;
      const i=d<=landing?0:Math.min(nSteps-1,Math.ceil((d-landing)/tread)),y=p.y-i*.185*p.scaleY;
      if(top===null||y>top)top=y;
    }
    for(const b of pads.at(x,z))if(top===null||b.own.y>top)top=b.own.y;
    return top;
  },{index});
}
// Every new flight and landing of a street door: the free width of the lane
// beyond its outer edge, to the next house, wall or other flight.
export function narrowLanes(layout,solids){
  const all=boxIndex([...layout.stairBases]),out=[];
  const flights=new Set(layout.plannedDoors.filter(d=>!d.rear&&d.flight).map(d=>d.flight));
  for(const f of flights){
    const own=[f.base,f.pad&&{cx:f.pad.x,cz:f.pad.z}].filter(Boolean),b=f.side?{cx:f.pad?.x??f.base.cx,cz:f.pad?.z??f.base.cz,yaw:f.stair.rotY-f.side*Math.PI/2,w:(f.pad?.w??1.4)/2,d:(f.pad?.d??f.base.halfW*2)/2}:{cx:f.base.cx,cz:f.base.cz,yaw:f.base.rotY,w:f.base.halfW-.18,d:f.base.halfD};
    const s=Math.sin(b.yaw),c=Math.cos(b.yaw);let free=6;
    for(const u of [-b.w,0,b.w])for(let t=.05;t<free;t+=.05){
      const x=b.cx+s*(b.d+t)+c*u,z=b.cz+c*(b.d+t)-s*u,y=atticaGround(x,z);
      if(solids.at(x,z).some(q=>q.minY<y+1.7&&q.maxY>y+.35)||all.at(x,z).some(q=>!own.some(o=>Math.hypot(o.cx-q.cx,o.cz-q.cz)<.35))){free=t;break}
    }
    out.push({x:b.cx,z:b.cz,free});
  }
  return out;
}
export async function doorAudit(){
  await cityLayout(false);
  const layout=prepareNeighborhoodPlan(),{placements,archetypes,specs,houseColliders,siteBases,basementSpots}=layout;
  const solids=boxIndex([...houseColliders,...siteBases.filter(b=>b.halfW)]),caps=boxIndex(basementSpots.filter(b=>!b.sunk),b=>({cx:b.x,cz:b.z,rotY:b.rotY,halfW:b.scaleX*.518,halfD:b.scaleZ*.518})),step=treads(layout);
  const drawn=(x,z)=>atticaGround(x,z);
  // The highest thing a foot can stand on here, no higher than the sill.
  const stand=(x,z,sill)=>{
    let y=drawn(x,z);const s=step(x,z);if(s!==null&&s<=sill+.03&&s>y)y=s;
    for(const b of caps.at(x,z))if(b.own.y-.02<=sill+.03&&b.own.y-.02>y)y=b.own.y-.02;
    return y;
  };
  const doors=[],walls=[];
  const measure=(d,n)=>{
    const {x,z,yaw,sill}=d,dx=Math.sin(yaw),dz=Math.cos(yaw),at=t=>[x+dx*t,z+dz*t];
    d.over=REACH.map(t=>+(sill-drawn(...at(t))).toFixed(2));d.plan=REACH.map(t=>+(sill-heightAt(...at(t))).toFixed(2));
    // Free space in front, for a body 60 cm wide.
    d.free=6;
    for(let t=.12;t<6;t+=.12){
      const hit=[-.3,0,.3].flatMap(u=>solids.at(x+dx*t+dz*u,z+dz*t-dx*u)).find(b=>b.own!==n&&b.minY<sill+1.6&&b.maxY>sill+.3);
      if(hit){d.free=+t.toFixed(2);d.before=hit.own.id??'house';break}
    }
    // Walk out: straight, or turned along the wall, to the ground.
    d.up=Infinity;
    for(const path of [[[0,1]],...(d.planned?[.72,.45,.3]:[.72,.45,.3,1.2,1.5,1.8,2.1]).flatMap(v=>[1,-1].map(s=>[[0,v],[s,0]]))]){
      let y=sill,p=[0,0],most=0,landed=false;
      const go=(u,v)=>{
        const X=x+dx*v+dz*u,Z=z+dz*v-dx*u,h=stand(X,Z,sill+.02);
        most=Math.max(most,Math.abs(h-y));y=h;
        if(Math.abs(h-drawn(X,Z))<.02&&step(X,Z)===null&&v>=.3)landed=true;
      };
      if(path.length===1)for(let t=.2;t<Math.min(d.free,7)&&!landed;t+=.1)go(0,t);
      else{const s=path[1][0],v=path[0][1];for(let t=.2;t<=v+.03;t+=.1)go(0,t);landed=false;for(let t=.1;t<11&&!landed;t+=.1)go(s*t,v)}
      if(landed&&most<d.up)d.up=most;
    }
    d.up=Number.isFinite(d.up)?+d.up.toFixed(2):9;
    const over=d.over[0],high=Math.max(...REACH.map(t=>drawn(...at(t))-sill));
    // Galleries with a stair and boarded leaves are counted on their own lines.
    const same=q=>Math.hypot(q.x-d.x,q.z-d.z)<.02;
    d.way=layout.doorGalleries?.some(q=>same(q.leaf??q))?'gallery':layout.doorBoards?.some(same)?'window':'';
    d.fault=d.way?'':d.free<FREE?(d.kind==='front'?'blocked':'gap'):over< -.05?'buried':over>STEP&&d.up>STEP+.03?'nosteps':'';
    if(!d.fault&&high>.12&&d.kind==='front')d.fault='bank';
    doors.push(d);
  };
  let n=0;
  placements.forEach((list,arch)=>{
    const spec=specs[arch];
    for(const h of list){
      const own=houseColliders[n++],c=Math.cos(h.rotY),s=Math.sin(h.rotY);
      const put=(kind,k,u,v,y,w)=>measure({id:h.id+'/'+kind+k,kind,arch,planned:!!h.planned,x:h.x+u*c+v*s,z:h.z-u*s+v*c,yaw:h.rotY+(kind==='rear'?Math.PI:kind==='side'?Math.PI/2:0),sill:h.y+y*h.scaleY,w:w*Math.min(1.12,h.scaleX)},own);
      const half=spec.L*h.scaleZ/2+.06;
      spec.frontDoors.forEach((d,k)=>put('front',k,d.x*h.scaleX,half+(d.zOff||0)*h.scaleZ,d.y,d.w));
      spec.rearDoors.forEach((d,k)=>put('rear',k,d.x*h.scaleX,-half-(d.zOff||0)*h.scaleZ,d.y,d.w));
      spec.sideDoors?.forEach((d,k)=>put('side',k,d.x*h.scaleX,d.z*h.scaleZ,d.y,d.w));
      // The four walls: how far the ground stands over the floor line, and
      // whether anything solid still reaches down to it.
      const {min,max}=archetypes[arch].wall.boundingBox,floor=h.y+spec.doorLocalY*h.scaleY,cap=basementSpots.some(b=>!b.sunk&&b.x===h.x&&b.z===h.z);
      const foot=cap?floor-7.6:h.y+(archetypes[arch].socle.boundingBox??(archetypes[arch].socle.computeBoundingBox(),archetypes[arch].socle.boundingBox)).min.y*h.scaleY;
      let buried=0,floats=0,where;
      for(const [a,b] of [[0,1],[1,1],[2,1],[3,1]])for(let t=0;t<=1;t+=.125){
        const X0=min.x*h.scaleX,X1=max.x*h.scaleX,Z0=min.z*h.scaleZ,Z1=max.z*h.scaleZ;
        const [u,v]=a===0?[X0+(X1-X0)*t,Z1+.2]:a===1?[X1+.2,Z0+(Z1-Z0)*t]:a===2?[X0+(X1-X0)*t,Z0-.2]:[X0-.2,Z0+(Z1-Z0)*t];
        const X=h.x+u*c+v*s,Z=h.z-u*s+v*c,g=drawn(X,Z);
        if(solids.at(X,Z).some(q=>q.own!==own))continue;
        if(g-floor>buried){buried=g-floor;where=[X,Z]}
        if(foot-g>floats){floats=foot-g;where=[X,Z]}
      }
      if(buried>.15||floats>.15)walls.push({id:h.id,arch,planned:!!h.planned,buried:+buried.toFixed(2),floats:+floats.toFixed(2),x:where[0],z:where[1]});
    }
  });
  for(const {a,c,length,low,gone} of yardWalls()){
    const g=gone?null:gateAt(a,c,low);if(g===null)continue;
    const x=a[0]+(c[0]-a[0])*g/length,z=a[1]+(c[1]-a[1])*g/length;
    doors.push({id:'gate:'+x.toFixed(1)+':'+z.toFixed(1),kind:'gate',x,z,yaw:0,sill:drawn(x,z),over:[0,0,0],plan:[0,0,0],free:6,up:0,fault:''});
  }
  const count={};
  for(const d of doors){const k=d.kind+(d.kind==='gate'?'':d.planned?'':' (old plot)');(count[k]??={all:0});count[k].all++;for(const f of [d.fault,d.way])if(f)count[k][f]=(count[k][f]??0)+1}
  return {doors,walls,count,layout,lanes:narrowLanes(layout,solids),wallCount:{buried:walls.filter(w=>w.buried>.15).length,floats:walls.filter(w=>w.floats>.15).length,houses:n}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const a=process.argv.slice(2),opt=(k,d)=>{const i=a.indexOf('--'+k);return i<0?d:a[i+1]},{doors,walls,count,wallCount,lanes}=await doorAudit();
  console.table(count);console.log('walls',JSON.stringify(wallCount));console.log('lanes beside new flights',lanes.length,'under 1.4 m',lanes.filter(l=>l.free<1.35).length);
  const bad=doors.filter(d=>d.fault&&d.fault!=='gap').sort((p,q)=>Math.abs(q.over[0])-Math.abs(p.over[0]));
  const byFault=Object.groupBy(bad,d=>d.kind+' '+d.fault);
  for(const [k,v] of Object.entries(byFault)){console.log('--',k,v.length,'median over',v.map(d=>d.over[0]).sort((a,b)=>a-b)[v.length>>1]);for(const d of v.slice(0,+opt('list',6)))console.log(d.id,'arch',d.arch,'at',d.x.toFixed(1),d.z.toFixed(1),'yaw',d.yaw.toFixed(2),'over',d.over.join('/'),'plan',d.plan.join('/'),'up',d.up,'free',d.free,d.before??'')}
  for(const w of walls.sort((p,q)=>Math.max(q.buried,q.floats)-Math.max(p.buried,p.floats)).slice(0,+opt('list',6)))console.log('wall',w.id,'arch',w.arch,'buried',w.buried,'floats',w.floats,w.x.toFixed(1),w.z.toFixed(1));
  if(opt('json'))writeFileSync(opt('json'),JSON.stringify({count,wallCount,doors,walls}));
}
