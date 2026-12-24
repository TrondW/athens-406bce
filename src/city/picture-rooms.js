// Dining rooms with a finished floor in the excavated houses: the raised border
// for the couches, a pebble picture with its borders, plain pebbles up to the
// platform and a panel in the doorway. The floors are made by floor-work.js,
// the couches are set by banquet.js.
//
// Only rooms large enough for guests have one. House C, room 3, about 7 by 5 m,
// and house D, room 3, 5.2 by 4.6 m, are the largest rooms of their houses by
// the court (Young, Hesperia 20, 1951, 187-215). The excavator found no such
// floor there: border, picture and couches are OUR CONJECTURE, after Olynthos,
// Eretria and Corinth.
//
// Plan metres of the house. poly: the faces of the walls, clockwise. doors:
// edge of the wall, distance along it, width, depth of the opening.
import {FloorWork,box,doorsOf,inRoom,inset,paints,roomAt} from '../arch/floor-work.js';
import {banquet} from './banquet.js';
import {floorSet} from './floor-sets.js';

const PI=Math.PI;
export const pictureRooms={
  'house-C':[{poly:[[5.945,-.215],[13.09,-.735],[13.09,1.76],[10.68,3.90],[10.68,4.735],[5.945,4.735]],
    doors:[{edge:4,s:2.04,w:1.1,t:.43,panel:'ivies'}],seats:[.93,.93,.93,0,0,.93],coat:paints.yellow,edge:{pattern:3,ink:1},
    picture:{file:'house-sphinxes',at:[8.64,1.87]},rings:['laurel'],plain:'field-dark',middle:[10.02,4.05,.2],
    more:[['garland',8.2,-.345,.073],['garland',10.9,-.545,.073],['cupwall',13.09,.6,-PI/2],['lyre',5.945,3.6,PI/2],['lampstand',12.2,1.5],['kottabos',7.2,4.2],['garland',5.945,1.5,PI/2]],seed:3}],
  'house-D':[{poly:box(8.22,-10.895,13.435,-6.275),
    doors:[{edge:1,s:2.495,w:.94,t:.43},{edge:2,s:2.355,w:1.05,t:.44,panel:'stars'}],seats:.92,coat:paints.red,edge:{pattern:5,ink:2},
    picture:{file:'corinth-wheel',at:[10.83,-8.585]},plain:'field-pale',middle:[9.15,-6.72,PI],
    more:[['garland',9.6,-10.895],['garland',11.8,-10.895],['cupwall',8.22,-8.6,PI/2],['lyre',13.435,-10.2,-PI/2],['lampstand',12.95,-7.25],['garland',12.75,-6.275,PI,{w:1.0,sag:.12}]],seed:11}],
};
// The house of Kallias in Melite (grand-plots.js): its floors as one set. The
// plan is conjectural, and so is every floor. Doors here have sills of stone.
Object.assign(pictureRooms,floorSet('melite-kallias','kallias',{
  way:{poly:box(-.22,6.18,2.82,13.75),at:[1.3,12.75]},
  walks:{walls:[-9.82,-8.02,8.82,7.82],open:[-6.5,-6,5.5,6],parts:[[-9.82,-8.02,-3.18,7.82],[-3.18,-8.02,8.82,5.82]]},
  ante:{poly:box(3.18,6.18,7.82,13.75)},
  dining:{poly:box(8.18,6.18,14.75,13.75),doors:[{edge:3,s:4.75,w:1.34}],middle:[9.72,7.98,.35],
    more:[['garland',9.7,6.18],['garland',13.0,6.18],['garland',14.75,8.4,-PI/2],['garland',14.75,11.6,-PI/2],['garland',9.7,13.75,PI],['garland',12.9,13.75,PI],['cupwall',11.35,6.18],['lyre',14.75,10.0,-PI/2],['lampstand',13.45,7.45],['lampstand',9.55,12.45],['kottabos',13.4,12.4]]},
  small:{poly:box(9.18,-5.82,14.75,-.18),doors:[{edge:3,s:2.02,w:1.20}],middle:[10.42,-3.4,PI/2],
    more:[['garland',12.0,-5.82],['garland',12.0,-.18,PI],['lyre',14.75,-3.9,-PI/2],['cupwall',14.75,-2.2,-PI/2],['lampstand',13.45,-4.5]]},
  // Before the high chair, upright for him who comes from the walk.
  exedra:{poly:box(8.82,.18,14.75,5.82),at:[12,3],turn:PI/2},
}));
const LIFT=.012,HIGH=.05,FIELD=.006;
const seats=r=>r.poly.map((_,i)=>Array.isArray(r.seats)?r.seats[i]:r.seats);
const within=(r,x,z)=>r.walk?r.walk.parts.some(([l,n,e,s])=>x>=l&&x<=e&&z>=n&&z<=s):inRoom(r.poly,x,z);
// True on the raised border.
export function onBorder(r,x,z){
  if(!r.seats)return false;
  if(!inRoom(r.poly,x,z)||inRoom(inset(r.poly,seats(r)),x,z))return false;
  for(const d of r.doors){const a=r.poly[d.edge],b=r.poly[(d.edge+1)%r.poly.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),e=[(b[0]-a[0])/l,(b[1]-a[1])/l],s=(x-a[0])*e[0]+(z-a[1])*e[1],o=(z-a[1])*e[0]-(x-a[0])*e[1];
    if(Math.abs(s-d.s)<d.w/2+.08&&o<seats(r)[d.edge]+.01)return false}
  return true;
}
// These floors are level; each lies on the highest point of the bed under it.
export function pictureLevels(id,bed){
  return (pictureRooms[id]??[]).map(r=>{
    if(r.walk)return bed(...r.walk.walls.slice(0,2))+LIFT;
    let top=-Infinity;const xs=r.poly.map(p=>p[0]),zs=r.poly.map(p=>p[1]),l=Math.min(...xs),n=Math.min(...zs),w=Math.max(...xs)-l,d=Math.max(...zs)-n;
    for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){const x=l+w*i/12,z=n+d*j/12;if(inRoom(r.poly,x,z))top=Math.max(top,bed(x,z))}
    return top+LIFT;
  });
}
// The level a thing stands on, or null outside these rooms.
export function pictureLevel(id,levels,x,z){
  const i=(pictureRooms[id]??[]).findIndex(r=>within(r,x,z));
  return i<0?null:(levels[i]?.top??levels[i])+(onBorder(pictureRooms[id][i],x,z)?HIGH:FIELD);
}
export const pictureGoods=id=>(pictureRooms[id]??[]).filter(r=>r.seats).flatMap(r=>banquet(r));
export const inPictureRoom=(id,x,z)=>(pictureRooms[id]??[]).some(r=>within(r,x,z));
export function pictureFloors(id,levels){
  return (pictureRooms[id]??[]).flatMap((r,i)=>{
    const work=new FloorWork(levels[i]);
    if(r.walk)work.walk(r.walk);else if(r.paved)work.paved({...r,skirt:null});else work.dining({...r,seats:r.seats?seats(r):0,high:HIGH,skirt:null});
    return work.meshes(`${id}:fittings:${r.seats?'dining':'floor'}${i||''}`,{indoor:r.indoor??1});
  });
}

// Plain floors of the four court houses on the north slope of the Areopagus.
// Smooth lime with a coloured line in the better rooms, rammed clay in stores
// and kitchens, pebbles bedded in the courts. Cobbled courts are known in the
// group; the rest is conjectural.
const lime=(at,line,more={})=>({at,kind:'lime',line,...more}),court=(l,n,r,s)=>({poly:box(l,n,r,s),doors:[],kind:'pebble',tile:'cobble',lift:.012});
export const plainFloors={
  'agora-north-nw':[lime([5.7,1.9],paints.red,{second:paints.dark}),lime([2,2],paints.dark),lime([9.5,2],paints.red),lime([9.4,5.6],paints.dark),court(3.715,3.665,7.735,7.635)],
  'agora-north-ne':[lime([14.8,1.9],paints.red,{second:paints.dark}),{kind:'lime',line:paints.red,poly:[[18.715,.44],[21.56,.44],[21.56,5.085],[19.265,5.085],[19.265,3.5],[18.715,3.5]]},
    lime([20.4,6.6],paints.dark),court(14.2,3.665,18.935,7.885)],
  'agora-north-sw':[lime([9.4,16.4],paints.red),court(3.515,14.265,7.635,18.535)],
  'agora-north-se':[lime([13.4,12.9],paints.red),lime([20.6,21],paints.red),court(15.515,14.865,19.435,19.685)],
};
export function layPlain(work,rooms,walls){
  for(const {at,poly=roomAt(at,walls),panels,...room} of rooms)work.plain({...room,poly,doors:room.doors??doorsOf(poly,walls,panels)});
  return work;
}
