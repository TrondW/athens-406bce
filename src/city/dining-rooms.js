// Rooms where a household receives guests, set for dining by one rule: couches
// end to end round the walls, everybody's head towards the same hand, a table
// before each, wine by the door (banquet.js). Rooms with a picture floor are in
// picture-rooms.js.
//
// The walls and doors follow the plans of the houses. That these rooms served
// for dining is OUR CONJECTURE from their size, their place by the court and a
// door off the middle (for the type: Bergquist in O. Murray, Sympotica, 1990;
// Agora XIV, 1972, 180-182). `plain`: striped wool of a modest house.
import {box,inRoom} from '../arch/floor-work.js';
import {banquet} from './banquet.js';

const E=Math.PI/2,W=-Math.PI/2,S=Math.PI;
export const diningRooms={
  'agora-industrial-b':{poly:box(5.665,16.245,11.91,21.355),doors:[{edge:0,s:1.34,w:1.1},{edge:3,s:3.13,w:.92}],middle:[8.9,18.75,.4],seed:21,
    more:[['hanging',11.91,18.8,W],['lyre',8.6,21.33,S],['cupwall',9.9,16.245],['garland',10.7,21.355,S],['garland',7.2,21.355,S],['lampstand',6.75,17.2],['walllamp',11.89,20.3,W]]},
  'agora-industrial-k':{poly:box(.225,3.225,3.865,8.375),doors:[{edge:1,s:1.73,w:.92}],middle:[2.05,5.2,.1],seed:31,plain:true,
    more:[['hanging',.25,6.6,E],['lyre',.24,4.3,E],['garland',2.1,8.375,S],['lampstand',3.45,6.3]]},
  'agora-ne-west':{poly:box(5.675,4.495,9.975,7.195),doors:[{edge:3,s:.79,w:.98}],seats:[1,1,0,0],middle:[6.75,6.72,.1],seed:43,plain:true,
    more:[['hanging',9.95,5.85,W],['garland',7.6,4.495,0,{w:1.3}],['lampstand',7.85,5.95]]},
  'agora-ne-east':{poly:box(6.315,.225,12.375,3.545),doors:[{edge:3,s:1.92,w:.92}],middle:[7.35,2.95,.2],seed:55,
    more:[['hanging',9.45,.25],['lyre',10.6,3.52,S],['garland',7.4,.225,0,{w:1.3}],['garland',11.3,.225,0,{w:1.3}],['cupwall',8.6,3.545,S],['lampstand',9.2,1.9]]},
  'agora-north-nw':{poly:box(3.715,.44,7.735,3.335),doors:[{edge:2,s:2.14,w:1.05}],seats:[1,1,0,1],middle:[6.85,2.75,.2],seed:61,plain:true,
    more:[['hanging',5.7,.465],['garland',7.735,1.6,W,{w:1.2}],['lampstand',5.75,2.1]]},
  'agora-north-ne':{poly:box(11.225,.44,18.385,3.335),doors:[{edge:2,s:1.79,w:1.05}],seats:[1,1,0,1],middle:[15.45,2.75,.2],seed:73,
    more:[['hanging',14.8,.465],['garland',12.7,.44],['garland',16.9,.44],['lyre',11.25,2.2,E],['cupwall',13.4,3.335,S],['lampstand',14.8,1.95]]},
  // The door is in the corner, so the wall beside it has no couch and the wine stands there.
  'east-z2':{poly:box(-7.58,-7.38,-3.97,-3.24),doors:[{edge:2,s:2.93,w:1.0}],seats:[1,1,1,0],middle:[-7.28,-5.1,E],seed:87,
    more:[['garland',-5.75,-7.38],['lyre',-3.98,-5.6,W],['walllamp',-7.56,-5.4,E],['lampstand',-5.7,-5.0]]},
};
// What the household keeps in such a room apart from the dinner itself.
const kept=new Set(['cloak']);
export function setDining(id,home){
  const room=diningRooms[id];if(!room||room.set)return home;
  const inside=(x,z)=>inRoom(room.poly,x,z)||[[.12,0],[-.12,0],[0,.12],[0,-.12]].some(([a,b])=>inRoom(room.poly,x+a,z+b));
  home.items=[...home.items.filter(([kind,x,z])=>kept.has(kind)||!inside(x,z)),...banquet(room)];
  home.pots=(home.pots??[]).filter(([,x,,z])=>!inRoom(room.poly,x,z));
  room.set=true;
  return home;
}
