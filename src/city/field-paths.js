import {roadWidthAt} from './athens_master_plan.js';
// The kerbs end where the modelled street ends. A narrower track
// winds into open country. Keep this interpretive continuation out of
// parcel generation, cart routes, milestones and the kerb builder.
import {ANCIENT_ROADS} from './athens_master_plan.js';

const paths=new Map();
for(const [id,reach,bend] of [
  ['sacred_way',177,-1],['acharnian_road',143,1],
  ['eriai_road',118,1],['northeast_road',126,-1],
]){
  const {pts,width}=ANCIENT_ROADS.find(r=>r.id===id);
  const [a,b]=pts.at(-2),[x,z]=pts.at(-1);
  const length=Math.hypot(x-a,z-b),c=(x-a)/length,s=(z-b)/length;
  const offset=t=>bend*(7*(1-Math.cos(t*4.75))+2.4*(1-Math.cos(t*11)));
  const radius=t=>{
    const d=t*reach;
    const tread=1.48+.17*Math.sin(d*.39)+.098*Math.cos(d*1.74);
    // The cart track gives way to a footpath in the last third.
    const fade=Math.max(0,Math.min(1,(t-.44)/.56));
    return .15+(tread-.15)*(1-fade*fade)+(.5*width-1.58)*Math.exp(-d*d/96);
  };
  paths.set(id,{x,z,c,s,reach,radius,offset});
}

export function nearFieldPath(x,z,padding){
  if(z> -89)return false;
  for(const p of paths.values()){
    const a=x-p.x,b=z-p.z,d=a*p.c+b*p.s;
    if(d<0||d>p.reach+padding)continue;
    const t=Math.min(d/p.reach,1);
    if(Math.abs(b*p.c-a*p.s-p.offset(t))<p.radius(t)+padding)return true;
  }
  return false;
}

export function fieldWidths(rows,road){
  if(road.interurban){
    // Unkerbed gravel has eroded in broad scallops along the outer
    // highway. Keep the traffic centre and the full gate widths.
    const halfWidths=[];
    for(let i=1;i<rows.length-1;i++){
      const [x,z]=rows[i];
      if(x> -1790)continue;
      const wash=.23*Math.sin(.174*x+.052*z)+.175*Math.sin(.43*x-.19*z)+.123*Math.sin(.73*z);
      halfWidths[i]=.5*roadWidthAt(road,x,z)+wash-.14;
    }
    return halfWidths;
  }
  const p=paths.get(road.id);
  if(!p)return;
  const count=Math.ceil(p.reach/1.78),halfWidths=[];
  for(let i=1;i<=count;i++){
    const t=i/count,d=t*p.reach,u=p.offset(t);
    halfWidths[rows.length]=p.radius(t);
    rows.push([p.x+p.c*d-p.s*u,p.z+p.s*d+p.c*u]);
  }
  return halfWidths;
}
