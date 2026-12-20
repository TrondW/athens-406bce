// Limestone chips on the exposed approaches and sheltered colonies
// of grass, perennial leaves and small flowers at the foot of the walls.
import {hashString,mulberry32} from '../core/rng.js';
import {ANCIENT_ROADS,isCivicOrWaterExcluded} from './athens_master_plan.js';
import {originX,originZ,planSpan,streetSegments} from './house-approaches.js';
import {clearDoorsteps} from './threshold-crafts.js';
import {isInsideKerameikosFarmOrKilns} from '../world/field-reserves.js';
import {alleyPlanting,shadeAtFoot} from './alley-planting.js';

const routes=streetSegments(ANCIENT_ROADS);
export function streetSide(cx,cz,rotY){
  let near=Infinity,dx,dz;
  for(const r of routes){
    if(cx<r.minX||cx>r.maxX||cz<r.minZ||cz>r.maxZ)continue;
    const a=r.x-cx,b=r.z-cz;
    const f=Math.min(1,Math.max(0,-(a*r.dx+b*r.dz)*r.inv));
    const x=a+f*r.dx,z=b+f*r.dz,gap=Math.hypot(x,z)-r.radius;
    if(gap<near){near=gap;dx=x;dz=z}
  }
  if(near>16)return null;
  const c=Math.cos(rotY),s=Math.sin(rotY);
  return {u:dx*c-dz*s,v:dx*s+dz*c};
}

export function terraceMargins(terraces,socles,stairs,{data,width},soil,obstacles=[]){
  const candidates=[],scale=width/planSpan;
  const bases=socles.concat(terraces.map(t=>({
    cx:t.x,cz:t.z,rotY:t.rotY,halfW:t.scaleX*.518,halfD:t.scaleZ*.518,
  })));
  for(const {cx,cz,rotY,halfW,halfD} of bases){
    if(Math.abs(cx)>740||Math.abs(cz)>910||Math.hypot(cx,cz)<175)continue;
    // Most loose grit collects on street faces. In back lanes use
    // one sheltered flank of an occasional house, away from the doors.
    const lane=streetSide(cx,cz,rotY);
    const random=mulberry32(hashString('toe:'+cx.toFixed(2)+','+cz.toFixed(2)));
    if(!lane&&random()>.04)continue;
    const c=Math.cos(rotY),s=Math.sin(rotY);
    const {u,v}=lane??{u:random()<.5?-1:1,v:0};
    const street=Math.abs(u)>Math.abs(v);
    const first=random()<.5?-1:1;
    for(let i=0;i<(lane?3:1);i++){
      if(random()<(i===0 ? .06 : i===1 ? .23 : .45))continue;
      // Run a short drift along one face, stopping shy of the corner.
      const side=i===2?!street:street;
      const sign=i===2?first:Math.sign(side?u:v);
      const half=side?halfW:halfD;
      const edge=side?halfD:halfW;
      const drift=(i===2?Math.sign(street?u:v):i===0?first:-first)*(edge-1.2-random()*edge*.43);
      // Small weeds disappear against the pale grit at walking distance.
      // A sheltered drift spreads farther from the wall and supports
      // larger leaves. Bound each crown to the 40 cm separation radius.
      const vigor=.74+random()*.26,n=5+Math.floor(random()*7);
      const spread=.46+.35*(vigor-.74)/.26;
      for(let j=0;j<n;j++){
        const herb=random()<.59;
        const size=vigor*(herb ? .53+random()*.27 : .29+random()*.34);
        const radius=herb ? .49*size : .29*size;
        const along=drift+random()*3.2-1.6;
        const outward=sign*(half+radius+.035+random()**2*spread);
        const a=side?outward:along,b=side?along:outward;
        const x=cx+c*a+s*b,z=cz-s*a+c*b;
        const u=Math.floor((x-originX)*scale),v=Math.floor((z-originZ)*scale);
        const k=2*(u+v*width);
        // The green channel records worn paths to the solved landings.
        // Preserve sweeps in front of doors, including turned flights.
        if(data[k+1]>13||data[k]>232||isCivicOrWaterExcluded(x,z,1))continue;
        candidates.push({x,z,scale:size,radius,kind:herb?'herb':'stone',
          rotY:random()*Math.PI*2,light:.66+.44*random()});
      }
    }
  }
  // Even a plot deep in the back lanes has shady corners. Sample the
  // fitted stone footprint, so bare foundations and terraced houses
  // both have a root zone. Let an entire pocket flourish or dry out
  // together, with the tallest leaves nearest the masonry.
  function sheltered({cx,cz,rotY,halfW,halfD},flight){
    if(cx<originX-15||cx>originX+planSpan+15||cz<originZ-15||cz>originZ+planSpan+15)return;
    const c=Math.cos(rotY),s=Math.sin(rotY);
    const random=mulberry32(hashString('root:'+cx.toFixed(2)+','+cz.toFixed(2)));
    const seep=.5+.26*Math.sin(.087*cx+.11*cz)+.24*Math.cos(.048*cz-.034*cx);
    function sprout(a,b,kind,size,radius,vigor){
      const x=cx+c*a+s*b,z=cz-s*a+c*b;
      const col=Math.floor((x-originX)*scale),row=Math.floor((z-originZ)*scale);
      if(col<1||col>=width-1||row<1||row>=width-1)return;
      const p=2*(col+row*width);
      if(data[p]>232||data[p+1]>13||isCivicOrWaterExcluded(x,z,1))return;
      candidates.push({x,z,kind,radius,scale:size,rotY:2*Math.PI*random(),
        light:.80+.34*random(),vigor});
    }
    for(let k=0;k<(flight?2:4);k++){
      const side=k<2,sign=k%2?1:-1;
      const shade=shadeAtFoot(sign*(side?-s:c));
      const vigor=.44*shade+.32*seep+.24*random();
      if(random()>(flight?.16:.51)+.39*vigor)continue;
      const span=side?halfD:halfW,depth=side?halfW:halfD;
      const mid=(random()-.5)*span*(flight?1.34:1.79);
      const extent=flight?Math.min(.8,span*.75):.86+1.15*random()+.54*shade;
      const flowering=random()<.11+.17*vigor;
      const count=(flight?2:4+Math.floor(3.3*shade))+Math.floor(4*random());
      for(let i=0;i<count;i++){
        const kind=i===0&&flowering?'mallow':i===0||random()<.22+.36*vigor?'herb':'grass';
        const size=(kind==='grass'?.47+.45*random():.68+.37*random())*(.81+.33*vigor);
        const radius=(kind==='grass'?.40:.49)*size;
        const along=mid+extent*(random()-.5)*(i===0?.27:2);
        const across=sign*(depth+radius+.026+random()**2*(i===0?.12:flight?.37:.72));
        sprout(side?across:along,side?along:across,kind,size,radius,vigor);
      }
    }
    if(flight)return;
    // A short second generation at the north wall. Small, closely
    // spaced offsets can fit where the mature crowns fail the alley
    // clearance. Always submit them to the same sweep and spacing pass.
    const side=Math.abs(s)>Math.abs(c),sign=side?Math.sign(s):-Math.sign(c);
    const edge=side?halfD:halfW,depth=side?halfW:halfD;
    if(edge>1.6&&random()<.44+.48*seep){
      const mid=(random()-.5)*1.53*edge;
      const vigor=.49+.32*seep+.19*random();
      for(let i=0;i<5;i++){
        const along=mid+(i-2)*(.39+.18*random());
        const size=(.42+.37*random())*(1-.15*Math.abs(i-2));
        const radius=.4*size;
        const across=sign*(depth+radius+.038+.36*random()**2);
        sprout(side?across:along,side?along:across,'grass',size,radius,vigor);
      }
    }
    // Water gathers around the returns at the ends of the eaves.
    // Give the longer fronts a broad, low mound close to the corner,
    // with satellite tufts spilling a little way round the side.
    // Narrow alleys can retain just the short grass on the inside.
    for(const end of [-1,1])for(const sign of [-1,1]){
      const vigor=.18+.36*seep+.46*random();
      const run=.44+.52*random(),k=.65+.34*vigor;
      const kind=random()<.126?'mallow':'herb';
      sprout(end*(halfW-run),sign*(halfD+.49*k+.10),kind,k,.49*k,vigor);
      const tuft=.38+.22*random(),r=.4*tuft;
      sprout(end*(halfW-run-.56-.32*random()),sign*(halfD+r+.048),'grass',tuft,r,vigor);
      if(random()<.46+.4*vigor){
        const side=.55+.29*random();
        sprout(end*(halfW+.4*side+.086),sign*(halfD-.53*random()),'grass',side,.4*side,vigor);
      }
    }
    // Around the outside corner itself space can narrow to a single
    // strip between wall and curb. On broad plots, carry the pockets
    // further under the eaves, missing the protected landings.
    for(const end of [-1,1])for(const sign of [-1,1]){
      const vigor=.21+.51*seep+.28*random();
      if(halfW<6){
        const r=.113+.045*vigor;
        sprout(end*(halfW-.32-.53*random()),sign*(halfD+r+.028),'grass',r/.4,r,vigor);
        continue;
      }
      const size=.57+.29*vigor;
      sprout(end*(halfW+.13),sign*(halfD+.52+.28*random()),'grass',size,.4*size,vigor);
      const d=halfW*(.255+.068*random()),r=.321+.075*vigor;
      sprout(end*(halfW-d),sign*(halfD+r+.106),'herb',r/.49,r,vigor);
    }
  }
  for(const b of bases)sheltered(b,false);
  for(const b of stairs)sheltered(b,true);
  const sites={herb:[],stone:[],grass:[],mallow:[],bases};
  const placed=[];
  const open=clearDoorsteps(candidates,bases.concat(stairs,obstacles),[],ANCIENT_ROADS);
  // The socle can protrude through the terrace at an oven or work
  // bench. Separate neighbouring drifts after checking both outlines.
  open.sort((a,b)=>a.x-b.x);
  const maxRadius=open.reduce((r,q)=>Math.max(r,q.radius),0);
  const room=alleyPlanting(bases);
  next: for(const spot of open){
    const {x,z}=spot;
    if(isInsideKerameikosFarmOrKilns(x,z,spot.radius))continue;
    if(spot.kind!=='stone'){
      const limit=room(x,z);
      if(!limit)continue;
      if(limit<spot.radius){
        spot.kind='grass';
        spot.radius=limit;
        spot.scale=limit/.40;
      }
    }
    const {radius}=spot;
    for(let i=placed.length-1;i>=0&&x-placed[i].x<radius+maxRadius;i--){
      const q=placed[i];
      if((x-q.x)**2+(z-q.z)**2<(radius+q.radius)**2)continue next;
    }
    const y=soil(x,z);
    if(!Number.isFinite(y)||y<=0)continue;
    spot.y=y;
    placed.push(spot);
    sites[spot.kind].push(spot);
  }
  return sites;
}
