// Complete floors for the large houses, one set to a house: the panel at the
// street door, the walk about the court, the anteroom, the great dining room,
// with the couches and what else is wanted for guests. A set has no size: a
// picture lies in the middle, borders go round it, plain pebbles fill the rest
// to the foot of the platform or of the walls.
//
//   Object.assign(pictureRooms,floorSet('melite-b','stag',{
//     way:{poly,doors,at}, walks:{walls,open,parts}, ante:{poly,doors},
//     dining:{poly,doors,middle,more}, small:{…}, exedra:{poly}, bath:{poly}}));
//
// gives one entry a room, 'melite-b:dining' and so on, and furnish() of
// home-fittings.js with that name lays the floor and sets the couches.
//
// Plan metres of the house, x to the right, z towards the viewer. poly: faces
// of the walls. doors: {edge,s,w}: edge i from corner i to i+1 clockwise, s
// along it, w wide; with `t`, the depth of the opening, the floor runs into it.
// walls: the faces about a court, open: the edge of the walk, both [l,n,r,s];
// parts: the rectangles of the walk where other rooms cut into it.
//
// Floors tell the rank of a room: earth or lime where people work, a bordered
// pebble floor where guests pass, a figured one where they lie down. Pebble
// floors of houses in dining rooms, anterooms, courts and porches: Olynthos
// (Robinson and Graham, Olynthus VIII, 1938), some decades later than 406; in
// Corinth from the last quarter of the fifth century (Hesperia 45, 1976).
// That rich houses of Athens had them already is OUR CONJECTURE.
import {box,clockwise,paints} from '../arch/floor-work.js';
import {pebbleBands,pebbleSizes} from '../data/pebbles/index.js';

const PI=Math.PI;
export const grandSets={
  // Kallias, son of Hipponikos, the richest man of the city: Bellerophon and a
  // revel of sixteen for eleven couches, the horse-cock in the smaller room.
  kallias:{
    way:{picture:'entry-owl',edge:'wave-pale',plain:'field-pale'},
    walks:{plain:'field-pale',edge:'meander-pale',inner:'wave-pale'},
    ante:{carpet:['carpet-squares',.62],rings:['plait'],plain:'field-dark'},
    dining:{picture:'grand-bellerophon',rings:['meander','wave'],plain:'field-dark',coat:paints.red,edge:{pattern:3,ink:2},mat:'ivies'},
    small:{picture:'small-horsecock',rings:['teeth'],plain:'field-dark',coat:paints.yellow,edge:{pattern:5,ink:1},mat:'dolphins'},
    exedra:{picture:'exedra-swans',edge:'wave-pale',plain:'field-pale'},seed:101},
  // Seven to eleven couches: a stag at bay, running beasts about it.
  stag:{
    way:{picture:'entry-cup',edge:'laurel-pale',plain:'field-pale'},
    walks:{plain:'field-pale',edge:'laurel-pale'},
    ante:{carpet:['carpet-rosettes',.50],rings:['laurel'],plain:'field-dark'},
    dining:{picture:'grand-stag',rings:['tongues'],plain:'field-dark',coat:paints.yellow,edge:{pattern:5,ink:0},mat:'wheel'},
    exedra:{edge:'laurel-pale',plain:'field-pale'},seed:131},
  // Seven couches: the hunt.
  hunt:{
    way:{picture:'entry-hare',edge:'teeth-pale',plain:'field-pale'},
    walks:{plain:'field-pale',edge:'teeth-pale'},
    ante:{carpet:['carpet-lozenges',.50],rings:['teeth'],plain:'field-dark'},
    dining:{picture:'grand-hunt',rings:['ivy'],plain:'field-dark',coat:paints.red,edge:{pattern:7,ink:2},mat:'cocks'},
    exedra:{edge:'teeth-pale',plain:'field-pale'},seed:151},
  // Seven couches: the sun; dolphins in the bath.
  star:{
    way:{edge:'wave-pale',plain:'field-pale'},
    walks:{plain:'field-pale',edge:'wave-pale'},
    ante:{carpet:['carpet-lozenges',.50],rings:['plait'],plain:'field-dark'},
    dining:{picture:'grand-star',rings:['flowers'],plain:'field-dark',coat:paints.yellow,edge:{pattern:2,ink:0},mat:'palms'},
    bath:{picture:'bath-dolphins',plain:'field-pale'},
    exedra:{edge:'wave-pale',plain:'field-pale'},seed:171},
};
const bounds=p=>[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))];
const middleOf=p=>{const [l,n,r,s]=bounds(p);return [(l+r)/2,(n+s)/2]};
// Depth of the platform: a couch and a hand's breadth.
const PLATFORM=.94;
// As many borders as go round the picture and still leave a strip of plain stones.
function borders(list,free){let left=free-.10;const out=[];for(const b of list){left-=pebbleBands[b][2];if(left<0)break;out.push(b)}return out}

function guests(style,room,seed){
  const poly=clockwise(room.poly),[l,n,r,s]=bounds(poly),D=PLATFORM,[w,h]=pebbleSizes[style.picture],on=room.seats??1,use=i=>Array.isArray(on)?on[i]:on;
  // The picture stands upright for him who enters by the first door.
  const turn=room.turn??[PI,-PI/2,0,PI/2][room.doors?.[0]?.edge??2],across=Math.abs(Math.sin(turn))>.5,[a,b]=across?[h,w]:[w,h],rect=poly.length===4;
  const field=[l+(rect&&use(3)?D:0),n+(rect&&use(0)?D:0),r-(rect&&use(1)?D:0),s-(rect&&use(2)?D:0)];
  return {...room,poly,doors:(room.doors??[]).map(d=>({mat:style.mat,...d,sill:d.t?d.sill:false})),seats:poly.map((_,i)=>use(i)?D:0),coat:style.coat,edge:style.edge,ringed:style.ringed??paints.cream,
    picture:{file:style.picture,at:room.at??middleOf(box(...field)),turn},rings:borders(style.rings??[],Math.min(field[2]-field[0]-a,field[3]-field[1]-b)/2),plain:style.plain,more:room.more??[],seed};
}
// A carpet of whole motifs, a quarter of the sheet each, with its border.
function carpet(style,room){
  const poly=clockwise(room.poly),[l,n,r,s]=bounds(poly),[file,margin]=style.carpet,[w,h]=pebbleSizes[file],step=[w/2,h/2];
  const fit=(a,b,u)=>{const half=Math.max(1,Math.floor((b-a-2*margin)/u))*u/2,c=(a+b)/2;return [c-half,c+half]},[x0,x1]=fit(l,r,step[0]),[z0,z1]=fit(n,s,step[1]);
  return {...room,poly,doors:closed(room),carpet:{file,rect:[x0,z0,x1,z1],step},rings:style.rings,plain:style.plain};
}
const closed=room=>(room.doors??[]).map(d=>d.t?d:{...d,t:.01,sill:false});
function paved(style,room){
  const poly=clockwise(room.poly),[l,n,r,s]=bounds(poly),size=style.picture&&pebbleSizes[style.picture],fits=size&&size[0]<r-l-.6&&size[1]<s-n-.6;
  return {...room,poly,paved:true,doors:closed(room),edge:Math.min(r-l,s-n)>1.2?style.edge:undefined,plain:style.plain,indoor:room.indoor??.8,
    picture:fits?{file:style.picture,at:room.at??middleOf(poly),turn:room.turn??0}:undefined};
}
const makers={dining:guests,small:guests,ante:carpet,way:paved,exedra:paved,bath:paved,
  walks:(style,room)=>({walk:{...style,...room,parts:room.parts??[room.walls]},indoor:.5})};
export function floorSet(id,set,rooms){
  const styles=grandSets[set];
  return Object.fromEntries(Object.entries(rooms).map(([name,room],i)=>{
    const style=styles[name]??grandSets.kallias[name];if(!style)throw new Error('no floor in the sets for '+name);
    return [`${id}:${name}`,[makers[name](style,room,styles.seed+i*7)]];
  }));
}
