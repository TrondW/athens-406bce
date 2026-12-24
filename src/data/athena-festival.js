// What is left in the city of the Great Panathenaia, held some weeks before the
// story opens (third year of the Olympiad: Hekatombaion 406).
//
// THE SHIP. A ship on wheels carried the great robe of Athena as its sail.
// Pausanias (1.29.1) was shown it near the Areopagus in the second century AD;
// Philostratos (Lives of the Sophists 550) has the later one go from the Kerameikos round
// the Eleusinion. A comic line of about 410-400 has the robe hauled up a mast
// with ropes (Strattis, Makedones), so a mast at least is likely for 406. How
// old the ship itself is, scholars dispute. Its form, colours and this resting
// place, at the corner of the Agora below the Areopagus, are ours.
//
// THE HANGINGS. No flag of Athens is known. The owl with the olive sprig is the
// city's own mark on its silver, and public measures carried it too. Woven
// figured hangings are well attested (Eur. Ion 1141-1165). That such cloths
// with the owl hung in public places for the festival is OUR CONJECTURE.
import {MONUMENTS_406BCE as M} from './monuments_406bce.js';
import {square,SQUARE} from '../geo/port-places.js';
import {bearingToRotY} from '../geo/enu.js';

export const festivalShip={id:'panathenaic-ship',at:[-298,-331],yaw:0,halfL:7.1,halfW:2.9};

const local=(m,u,v,turn=0)=>{const a=bearingToRotY(m.bearingDeg),c=Math.cos(a),s=Math.sin(a),[x,z]=m.enu;return {x:x+c*u+s*v,z:z-s*u+c*v,yaw:a+turn}};
// Cloth: 0 indigo ground, 1 saffron ground. `bay`: hung between two columns,
// with the height of its rod above the floor. All others hang on two poles.
const zeus=M.stoa_zeus,pnyx=M.pnyx_phase_1;
export const owlHangings=[
  {place:'stoa-zeus',cloth:0,bay:'zeus',...local(zeus,-7.545,4.65)},
  {place:'stoa-zeus',cloth:1,bay:'zeus',...local(zeus,7.545,4.65)},
  {place:'royal-stoa',cloth:1,x:-368,z:-505,yaw:1.15},
  {place:'way',cloth:0,x:-420,z:-541,yaw:-2.17},
  {place:'way',cloth:1,x:-408,z:-523,yaw:-2.27},
  {place:'dipylon',cloth:1,x:-658.2,z:-777,yaw:-2.2},
  {place:'dipylon',cloth:0,x:-667.6,z:-760.6,yaw:-2.54},
  {place:'council',cloth:0,x:-416,z:-396,yaw:.79},
  {place:'council',cloth:1,x:-422,z:-392,yaw:1.07},
  {place:'tholos',cloth:0,x:-403,z:-364.6,yaw:1.65},
  {place:'mint',cloth:1,x:-229.5,z:-282.5,yaw:-2.57},
  {place:'propylaia',cloth:1,x:-213.5,z:-7,yaw:-1.65},
  {place:'theatre',cloth:1,x:106,z:133.5,yaw:.3},
  {place:'theatre',cloth:0,x:120,z:131,yaw:.35},
  {place:'pnyx',cloth:0,...local(pnyx,-5.2,18.6,Math.PI)},
  {place:'pnyx',cloth:1,...local(pnyx,5.2,18.6,Math.PI)},
  // Either side of the portico on the market square of the Piraeus.
  ...[[-9.5,0],[33,1]].map(([u,cloth])=>{const [x,z]=square(u,-20);return {place:'piraeus',harbour:true,cloth,x,z,yaw:SQUARE.yaw}}),
];
// The signal for the Assembly went up before a meeting (Ar. Thesm. 277). What
// it looked like nobody says: a plain cloth on a mast is our guess.
export const assemblySignal=local(pnyx,8.2,19.4);
