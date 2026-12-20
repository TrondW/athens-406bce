// Mount secondary roof structures on a real bay of the parent house.
// A courtyard may be several metres below either of its flanking wings.
import {pitchedBays} from './house-tiles.js';
import {terraceSection} from './hillside-terraces.js';

// Unoccupied portions of flat terraces. Values are in the local house
// frame, before the independent street-width and depth adjustments.
// Each entry gives centre, top, clear spans and direction of the beams.
const decks={
  12:[[-3.54,4.2,4.57,1.89,2.48,1]],
  16:[[.12,3.92,3.82,5.12,1.8,0],[-3.52,4.2,-.98,1.83,1.62,1]],
  17:[[-4.1,4.11,.34,2.06,4.16,1],[-1.58,6.93,-4.69,2.7,1.4,0]],
};

export function pitchedHeight(bays){
  return (x,z)=>{
    let top=-Infinity;
    for(const {origin:o,u,v,width,length,inset} of bays){
      const a=x-o.x,b=z-o.z;
      const s=a*u.x+b*u.z,t=(a*v.x+b*v.z)/(v.x*v.x+v.z*v.z);
      const cut=inset*t/length;
      if(t<-.001||t>length+.001||s<cut-.001||s>width-cut+.001)continue;
      top=Math.max(top,o.y+v.y*t);
    }
    return top;
  };
}

export function roofSites(arch,index){
  const bays=pitchedBays(arch.roof);
  const sites={pergola:[],dovecote:[],chimney:[]};
  for(const [x,y,z,w,d,turn] of decks[index]??[]){
    const seat={x,y,z,w,d,turn};
    sites.pergola.push(seat);
    sites.dovecote.push(seat);
    sites.chimney.push(seat);
  }
  // Place the two flues side by side along a slope and straddle the
  // ridge with the loft. Stay off the small hoods over shop doors.
  for(const {width,length,origin,u,v} of bays){
    if(width<3.6||length<1.56||origin.y<3.2)continue;
    const turn=Number(Math.abs(u.z)>.5);
    for(const fraction of [.32,.68,.5]){
      const p=origin.clone().addScaledVector(u,width*fraction);
      const seat=t=>({x:p.x+v.x*t,z:p.z+v.z*t,turn});
      sites.dovecote.push(seat(length));
      sites.chimney.push(seat(length*.56));
    }
  }
  // Parapets, flues and other fittings are not part of the bearing
  // surface. Reserve the space they already occupy above the tiles.
  const height=pitchedHeight(bays);
  const reserved=[];
  for(const g of [arch.roof,arch.wood,arch.wall,arch.socle]){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      if(y<=3.3||y<=height(x,z)+.24)continue;
      reserved.push({x,y,z});
      // Long arbor rails can cross the entire site without a vertex
      // over the footprint. Include the intervening length too.
      if(g!==arch.wood)continue;
      const j=i%3===2?i-2:i+1;
      const dx=p.getX(j)-x,dz=p.getZ(j)-z,dy=p.getY(j)-y;
      const count=Math.ceil(Math.hypot(dx,dz)/.32);
      for(let k=1;k<count;k++){
        const u=x+dx*k/count,v=z+dz*k/count,h=y+dy*k/count;
        if(h>height(u,v)+.24)reserved.push({x:u,y:h,z:v});
      }
    }
  }
  // The two sides of a courtyard can have different storey counts.
  // Keep the full span of each solid wall, even on the joined houses.
  const sides=[];
  const {position:p,normal:n}=arch.wall.attributes;
  for(let i=0;i<p.count;i+=3){
    const side=n.getX(i);
    if(Math.abs(side)<.9999)continue;
    const pts=[i,i+1,i+2];
    const Y=pts.map(k=>p.getY(k)),Z=pts.map(k=>p.getZ(k));
    const lo=Math.min(...Z),hi=Math.max(...Z);
    if(hi-lo<1.8)continue;
    sides.push({side,x:p.getX(i),lo,hi,bottom:Math.min(...Y),top:Math.max(...Y)});
    i+=3;
  }
  const windows=[];
  const {position:points,normal,uv}=arch.recess.attributes;
  for(let i=0;i+5<points.count;i+=6){
    if(uv.getX(i)<1.5||Math.abs(normal.getX(i))<.9999)continue;
    const z0=points.getZ(i),z1=points.getZ(i+2),sill=points.getY(i);
    if(sill<3.55)continue;
    windows.push({x:points.getX(i),z:(z0+z1)*.5,sill,width:Math.abs(z1-z0)});
  }
  return {sites,height,reserved,sides,windows};
}

// The same order as appendHouseColliders. Leave room for the projecting
// eaves and reserve the accepted upper works against the next household.
export function upperClearance(placements,colliders,terraces=[]){
  const cells=new Map(),cell=x=>Math.floor(x/20);
  function insert(house,x,z,rotY,w,d,min,max){
    const s=Math.sin(rotY),c=Math.cos(rotY),b={house,x,z,c,s,w,d,min,max};
    const u=Math.abs(w*c)+Math.abs(d*s)+4,v=Math.abs(w*s)+Math.abs(d*c)+4;
    for(let i=cell(x-u);i<=cell(x+u);i++)for(let j=cell(z-v);j<=cell(z+v);j++){
      const key=i+256*j;
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(b);
    }
  }
  placements.flat().forEach((house,i)=>{
    const b=colliders[i];
    insert(house,b.cx,b.cz,b.rotY,b.halfW+.48,b.halfD+.48,b.minY,b.maxY+1.65);
  });
  // On steep streets the retaining wall below an uphill house can
  // stand across the upper windows of its neighbour. Include its
  // battered foot and projecting coping in the same spatial index.
  const {bottom,foot}=terraceSection;
  for(const t of terraces)insert(t,t.x,t.z,t.rotY,bottom*t.scaleX,bottom*t.scaleZ,t.y+foot*t.scaleY,t.y);
  return (house,x,z,rotY,w,d,min,max)=>{
    const c=Math.cos(rotY),s=Math.sin(rotY);
    for(const t of cells.get(cell(x)+256*cell(z))??[]){
      if(t.house===house||t.max<min||t.min>max)continue;
      const u=x-t.x,v=z-t.z,a=Math.abs(c*t.c+s*t.s),b=Math.abs(c*t.s-s*t.c);
      if(Math.abs(u*c-v*s)<w+t.w*a+t.d*b&&Math.abs(v*c+u*s)<d+t.d*a+t.w*b&&
         Math.abs(u*t.c-v*t.s)<t.w+w*a+d*b&&Math.abs(v*t.c+u*t.s)<t.d+d*a+w*b)return false;
    }
    insert(house,x,z,rotY,w+.12,d+.12,min,max);
    return true;
  };
}

function fitBalcony(survey,p,spot,clear){
  const c=Math.cos(p.rotY),s=Math.sin(p.rotY);
  const start=(spot.x-p.x)*c-(spot.z-p.z)*s,side=Math.sign(start);
  // These narrow drying platforms are reached through an upper opening.
  // Put the boards just beneath its sill and leave both shutters free.
  for(const sign of [side,-side])for(const bay of survey.windows){
    if(Math.abs(bay.x*p.scaleX-sign*Math.abs(start))>.25)continue;
    const r=Math.max(spot.scale,(bay.width+.075)*p.scaleZ/1.29);
    const y=p.y+(bay.sill-.158)*p.scaleY-.08*r,low=y-.91*r,high=y+1.21*r;
    const half=(1.43*r+.05)/p.scaleZ;
    for(const b of survey.sides){
      if(b.side*sign<0||Math.abs(b.x-bay.x)>.03||b.lo>bay.z-half||b.hi<bay.z+half)continue;
      if(low<p.y+b.bottom*p.scaleY||high>p.y+b.top*p.scaleY)continue;
      const u=b.x*p.scaleX-sign*.055,v=bay.z*p.scaleZ;
      const x=p.x+u*c+v*s,z=p.z-u*s+v*c,rotY=p.rotY+sign*Math.PI*.5;
      if(clear(p,x+.6*r*Math.sin(rotY),z+.6*r*Math.cos(rotY),rotY,1.47*r,.66*r,low,high))
        return {...spot,x,y,z,rotY,scale:r};
    }
  }
}

export function fitRoofwork(survey,house,kind,proposal,occupied,clear){
  if(kind==='balcony')return fitBalcony(survey,house,proposal,clear);
  const sites=survey.sites[kind],{scaleX:sx,scaleY:sy,scaleZ:sz}=house;
  const arbor=kind==='pergola',loft=kind==='dovecote';
  if(!sites.length)return;
  const hw=arbor?2.14:loft?1.07:.61,hd=arbor?1.02:loft?1.02:.29;
  const start=Math.floor(Math.abs(proposal.x*113+proposal.z*317))%sites.length;
  for(let i=0;i<sites.length;i++){
    const {x,z,y,w,d,turn}=sites[(start+i)%sites.length];
    const scale=proposal.scale;
    let span=scale;
    if(arbor){
      span=Math.min(scale,(turn?d*sz:w*sx)/(2*hw),(turn?w*sx:d*sz)/(2*hd));
      if(span<.54)continue;
    }
    const a=(turn?hd:hw)*span/sx,b=(turn?hw:hd)*span/sz;
    if(w&&(a>w/2+.001||b>d/2+.001))continue;
    if(occupied.some(t=>Math.abs(x-t.x)<a+t.a+.15&&Math.abs(z-t.z)<b+t.b+.15))continue;
    let low=y,high=y;
    if(y===undefined){
      // Each corner of the base needs bearing, including the downhill
      // edge. Reject a pitch that would bury the openings or rain caps.
      low=Infinity;
      high=-Infinity;
      const u=a*(loft?.83:.95),v=b*(loft?.82:.86);
      for(const dx of [-u,0,u])for(const dz of [-v,0,v]){
        const h=survey.height(x+dx,z+dz);
        low=Math.min(low,h);
        high=Math.max(high,h);
      }
      if(!Number.isFinite(low)||(high-low)*sy>(loft?.78:.38)*scale)continue;
    }
    if(survey.reserved.some(p=>p.y>low+.14&&Math.abs(p.x-x)<a+.13&&Math.abs(p.z-z)<b+.13))continue;
    const c=Math.cos(house.rotY),s=Math.sin(house.rotY);
    const spot={...proposal,x:house.x+x*sx*c+z*sz*s,z:house.z-x*sx*s+z*sz*c,
      y:house.y+low*sy-(arbor?.018:.052),rotY:house.rotY+turn*Math.PI/2,
      span};
    if(!clear(house,spot.x,spot.z,spot.rotY,hw*span,hd*span,spot.y,spot.y+(arbor?2.52:loft?1.97:1.24)*scale))continue;
    occupied.push({x,z,a,b});
    return spot;
  }
}
