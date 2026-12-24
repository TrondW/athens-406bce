// Finished floors for the houses built round a columned court: cobbles in the
// open middle, a paved walk about it to the foot of the walls, and in the
// raised hall a picture with its borders. House of Nikias and the house of the
// sponsor of plays are rich; the weaver's floors are good and plain.
// Floors, pictures and which house had them: OUR CONJECTURE. Courts of cobbles
// or cement, and pebble pictures in halls, anterooms and courts, are known from
// Olynthos (Robinson and Graham, Olynthus VIII, 1938).
import {FloorWork,box} from '../arch/floor-work.js';
import {pebbleBands,pebbleSizes} from '../data/pebbles/index.js';
import {portico} from './workshop-layout.js';

// hall: picture, borders about it, plain stones, border along the walls.
// walk: plain stones and border of the covered walk. step: picture in the open
// court before the step of the hall.
const sets={
  'house-of-nikias':{hall:{picture:'nikias-griffins',rings:['meander'],plain:'field-pale',edge:'laurel-pale'},
    walk:{plain:'field-pale',edge:'wave-pale'},step:'nikias-nereid',door:'roses'},
  'choragos-house-south':{hall:{picture:'choregos-vine',rings:['ivy'],plain:'field-dark',edge:'teeth'},
    walk:{plain:'court',edge:'teeth-pale'},door:'ivies'},
};
const plain={hall:{plain:'court'},walk:{plain:'court'}};
export const paved=spec=>!!portico[spec.archetype];
// Depth the old floor is let down, so that these lie at its former height.
export const LOWER=.014;
const Y=.020;

// Plain stones in a rectangle with a border along all four sides.
function bordered(work,[l,n,r,s],stones,edge,lift=0){
  if(!edge)return work.field(stones,box(l,n,r,s),null,{lift});
  const h=pebbleBands[edge][2],inner=[l+h,n+h,r-h,s-h];
  work.frame(inner,edge,{lift});work.field(stones,box(...inner),null,{lift});
}
// Metres of the house, y=0 its floor. `under`: the floors whose shading is
// taken over, {court,hall}.
export function courtFloors(spec,under={}){
  const set=sets[spec.id]??plain,{inset,depth,rise,border}=portico[spec.archetype],hw=spec.w/2-.455,hd=spec.d/2-.455;
  const front=-spec.d/2+.05+depth+.11,kx=spec.w*.225,kz=spec.d*.21,out=[];
  // The hall.
  const hall=new FloorWork(rise+.010),half=(spec.w-inset)/2-border,north=-spec.d/2+.05+border,south=-spec.d/2+.05+depth-border;
  {const {picture,rings=[],plain:stones,edge}=set.hall;let rect=[-half,north,half,south];
    if(edge){const h=pebbleBands[edge][2];rect=[-half+h,north+h,half-h,south-h];hall.frame(rect,edge,{lift:0})}
    let hole=null;
    if(picture){const [w,d]=pebbleSizes[picture],about=rings.reduce((t,b)=>t+pebbleBands[b][2],0),z=rect[3]-.10-about-d/2;
      hall.picture(picture,[0,z],{lift:0});hole=[-w/2,z-d/2,w/2,z+d/2];for(const b of rings)hole=hall.frame(hole,b,{lift:0})}
    hall.field(stones,box(...rect),hole,{lift:0});}
  out.push(...hall.meshes(spec.id+':hall',{under:under.hall,indoor:.6}));
  // The court: the walk lies outside the kerb between the columns.
  const court=new FloorWork(Y),K=.275;
  for(const s of [-1,1]){const a=[s*(kx+K),s*hw].sort((p,q)=>p-q);bordered(court,[a[0],front,a[1],kz+K],set.walk.plain,set.walk.edge)}
  bordered(court,[-hw,kz+K,hw,hd],set.walk.plain,set.walk.edge);
  let from=front;const l=-kx+K,r=kx-K,s=kz-K;
  if(set.step){const [w,d]=pebbleSizes[set.step],to=front+d+.12,z=front+.06+d/2;
    court.picture(set.step,[0,z],{lift:0});court.field('field-dark',box(l,front,r,to),[-w/2,z-d/2,w/2,z+d/2],{lift:0});from=to}
  court.field('cobble',box(l,from,r,s),null,{lift:0});
  if(set.door)court.panel(set.door,[0,spec.d/2-.23],1.86,.40,[0,1],{lift:.001});
  out.push(...court.meshes(spec.id+':court',{under:under.court}));
  return out;
}
