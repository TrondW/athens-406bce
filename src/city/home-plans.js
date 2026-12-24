// What stands in each fitted Agora property. Plan coordinates, metres, as in
// agora-layout.js. Room uses are INTERPRETATION: the excavation gives walls.
// Exceptions with evidence: the marble house of Mikion and Menon (marble
// working), the court wells of K and the western NE house.
// Entry: [kind,u,v,turn]. Pots: [museum vase,u,lift,v,turn,scale].
import {setDining} from './dining-rooms.js';

const E=Math.PI/2,W=-Math.PI/2,S=Math.PI; // turn: E back to west wall, W to east, S to south

const shop=(front,x,wares)=>{ // front: +1 shop door on the south side, -1 north
  const turn=front>0?0:S,z=front>0?5.3:2.2;
  return [['counter',x,z,turn],['shelf',x,front>0?3.9:3.9,front>0?0:S],
    [wares,x-.9,front>0?4.3:3.3,turn],['stool',x+.6,z-front*.7,0]];
};

export const homeFittings={
  // Simon's: only the hobnails, bone rings (in the yard) and cup are finds.
  'agora-simon':{items:[
    ['cobbler',-1.35,-5.5],['stool',-1.35,-4.7],['hobnails',-.55,-4.55],['sandals',.55,-5.75],['shelf',1.7,-5.85],
    ['hanging',-2.66,-4.3,E],['jars',2.35,-5.4,W],
    ['hobnails',.35,-2.05],['hobnails',-1.5,-.7],['mat',-1.7,-1.75],['brazier',-2.15,1.7],['pithos',2.2,1.95],
    ['kline',-1.75,5.5,S],['table',-.2,5.15],['cup',-.2,5.15,0,{lift:.515}],['stool',.55,4.5],['chest',1.95,5.75,S],
    ['hanging',2.66,4.3,W],['quern',2.2,3.35,W],
  ],pots:[['aic-87669',1.95,.56,5.75]]},
  'agora-industrial-a':{items:[['hanging',5.7,4.6,W],
    ['kline',5.27,4.7,W],['table',4.25,4.6],['stool',3.6,5.3],['chest',2.6,5.75,S],['mat',3.5,3.3],
    ['shelf',4.4,5.93,S],['brazier',2.4,3.9],['pithos',.8,4.2],['pithos',.8,5.3],['jars',.8,.9,E],['quern',.62,3.1,E],
  ],pots:[['aic-87669',2.35,.56,5.75]]},
  'agora-industrial-b':{items:[['hanging',11.91,19.4,W],['hanging',9.5,21.33,S],
    ['loom',10.3,.42],['basket',9.2,.8],['stool',10,1.35],['kline',11.48,3,W],['chest',6,.56],['mat',8,2.3],['shelf',5.6,.36],
    ['pithos',.72,.72],['pithos',.72,1.65],['jars',2.3,.55],['brazier',2,3.4],['table',3,2.5],['stool',3.5,3.2],
    ['kline',11.46,19.45,W],['kline',11.46,17.4,W],['kline',9.45,20.9,S],['kline',7.45,20.9,S],['kline',9.35,16.7],['table',10.62,19.4],['table',9.4,17.52],['chest',6,20.4,E],['lyre',7.6,21.24,S],
    ['pithos',.75,20.8],['pithos',1.68,20.85],['pithos',.72,19.9],['jars',3.4,20.95,S],['quern',.62,17.3,E],
    ['altar',6.2,9.4],['louterion',2.2,13.2],
  ],pots:[['aic-84551',7.0,0,20.08,.4],['aic-87669',5.75,.56,.56],['aic-65202',2.8,0,12.8]]},
  'agora-industrial-e':{items:[['hanging',.25,2.1,E],
    ['kline',.68,2.1,E],['table',1.75,2.1],['chest',2.6,.56],['loom',4.3,.42],['basket',3.9,1.15],['stool',4.4,1.4],
    ['brazier',4.4,4.6],['pithos',4.75,6.95],['jars',.75,6.9,S],['mat',2.7,3.4],['shelf',5.13,3,W],
  ],pots:[['aic-158',.75,0,4.4,1]]},
  // F is the open plastered work court. Its gear leans outside the trough.
  'agora-industrial-f':{items:[['paddles',-.45,3.6,W]]},
  'agora-industrial-k':{items:[['hanging',.25,6.6,E],
    ['brazier',1,1.05],['pithos',.72,2.25],['quern',2.4,.52],['shelf',1.5,.36],['jars',2.8,2.4,S],
    ['kline',.68,6.6,E],['kline',2.1,7.92,S],['kline',1.5,3.68],['table',1.52,6.95],['chest',3.1,3.55],['lyre',.36,4.5,E],
    ['loom',6.4,7.98,S],['basket',7.3,7.3],['stool',5.8,7.2],['chest',7.85,5.6,W],['mat',6,5.6],
    ['jars',7.7,.55],
  ],pots:[['aic-65202',5.95,0,1.9],['aic-84551',.6,0,5.35,.3,.8]]},
  'agora-industrial-l':{items:[['hanging',5.5,7.35,S],['hanging',7.47,5.1,W],
    ['loom',3,.42],['basket',4,.95],['stool',2.3,1.3],['kline',7.02,5.1,W],['kline',5.5,6.92,S],['table',6.2,4.95],
    ['chest',1.1,7.05,S],['brazier',3.4,4.4],['pithos',6.9,.75],['jars',5.7,.55],['mat',3,5.6],['shelf',2.4,7.23,S],
  ],pots:[['aic-111044',.95,.56,7.05],['met-250545',.62,0,.9]]},
  'agora-ne-west':{items:[['hanging',9.95,5.9,W],['hanging',7,4.53,0],
    // Kitchen, store, small dining room and the weaving room. Court well.
    ['brazier',1.2,1],['quern',.62,2.3,E],['pithos',4.75,.72],['shelf',2.5,.36],['jars',4.6,2.6,W],['stool',1.9,1.6],
    ['pithos',9.45,.75],['pithos',8.45,.75],['pithos',9.45,1.75],['jars',9.55,3.5,W],['chest',6.9,.56],
    ['kline',6.68,4.95,0],['kline',8.62,4.95,0],['kline',9.52,6.36,W],['table',6.6,5.72],['table',8.6,5.72],
    ['loom',8,12.7,S],['basket',9,11.9],['stool',7.2,11.8],['kline',9.52,8.7,W],['chest',7,8],['mat',7.8,10.2],
    ['altar',2.6,8.4],['louterion',.95,12.3],['jars',.72,4.6,E],
  ],pots:[['aic-84551',8.72,0,6.9,0,.8],['aic-65202',3.35,0,12.35],['cma-457392',6.6,.56,8]]},
  'agora-ne-east':{items:[['hanging',9.45,.25,0],['hanging',7.4,.25,0],
    ['brazier',1,1.05],['quern',.62,2.6,E],['pithos',2.85,2.95],['shelf',1.8,.36],['mat',4.9,1.9,E],
    // The long room east of the entry as a men's dining room.
    ['kline',7.4,.7],['kline',9.45,.7],['kline',11.88,1.9,W],['kline',10.3,3.07,S],['kline',8.25,3.07,S],
    ['table',6.95,1.47],['table',10.75,2.28],
    ['pithos',.75,4.6],['pithos',.75,5.6],['jars',.7,7.6,E],
    ['loom',12.14,5.5,W],['basket',11.2,4.5],['stool',11.3,6.4],['chest',11,7.9,S],
    ['kline',.68,10.2,E],['chest',2.5,11.6,S],['kline',12.1,10.3,W],['table',10.9,10.3],['mat',7.5,10.2],['jars',5,11.55,S],
    ['altar',6.2,6],['louterion',4,7.6],
  ],pots:[['aic-84551',11.08,0,1.46,.2],['aic-158',6.7,0,3.05,1],['cma-142277',11,.56,7.9]]},
  // Marble workers: blocks, an unfinished basin and statuette, tools, chips.
  'agora-mikion':{items:[['hanging',.25,-2.6,E],
    ['toolbench',15,-3.66],['stool',15,-2.85],['block',17.6,-3.55],['roughbasin',18.85,-1.25],['statuette',19.15,-3.65,-.7],
    ['chips',16.4,-2.2],['chips',13.4,-2.9],['shelf',13.2,-.36,S],
    ['kline',.68,-2.6,E],['table',1.75,-2.6],['chest',3.4,-4.68],['brazier',5.1,-1.1],['pithos',.75,-.75],['jars',2.9,-.55,S],
    ['statuette',12.8,4.85,3],['block',12.7,1.1,W],['jars',10.45,5,S],
    ['block',9.4,-3.7,.3],['chips',9.5,-2.6],['roughbasin',10.7,-1.3],['block',9.9,-5.8,1.2],['chips',9.6,-5.1],
    ['toolbench',5.2,-5.95],['chips',5.6,-5.9],
  ],pots:[['aic-87669',3.55,.56,-4.68]]},
  'agora-corner-house':{items:[['hanging',.25,2.1,E],
    ['kline',.68,2.1,E],['chest',2.2,.56],['table',1.8,2.1],['jars',.75,5.6,E],['brazier',4,5],['shelf',3.6,.36],['mat',3.4,3],['stool',2.6,2.8],
  ],pots:[['aic-4182',2,.56,.56]]},
  'agora-ne-west-shops':{items:[
    ['counter',1.1,2.3,E],['shelf',2.1,.36],['pithos',3.4,.75],['jars',3.45,2.2,W],
    ['counter',5.25,2.3,E],['shelf',6.2,.36],['pithos',7.5,.75],['pithos',7.5,1.7],
    ['counter',9.35,2.3,E],['shelf',10.3,.36],['basket',11.55,.8],['quern',11.55,1.8,W],
  ],pots:[['aic-84551',3.5,0,3.3],['aic-166',2.9,0,.7],['met-254896',7.5,0,3.3],['aic-158',11.5,0,3.2]]},
  'agora-ne-east-shops':{items:[
    ...shop(1,1.9,'jars'),...shop(1,5.9,'basket'),...shop(1,9.9,'pithos'),
    ...shop(1,13.7,'jars'),...shop(1,17.7,'quern'),...shop(1,21.5,'jars'),
    ['pithos',.75,.8],['pithos',1.7,.8],['jars',5.8,.6],['chest',9,.56],['jars',13,.6],['pithos',17,.8],['jars',21,.6],
  ],pots:[['aic-65202',2.9,0,4.4],['aic-177',14.7,0,4.4],['met-250545',22.6,0,4.5]]},
  'agora-east-first-shops':{items:[
    ...shop(-1,2.1,'jars'),...shop(-1,6.4,'basket'),...shop(-1,10.8,'pithos'),...shop(-1,15.1,'jars'),
    ['pithos',.75,7.7],['jars',3,7.9,S],['chest',6.5,7.95,S],['pithos',9.4,7.7],['jars',12,7.9,S],['pithos',16.4,7.7],
  ],pots:[['aic-84551',3.2,0,3],['aic-166',11.9,0,3]]},
  // Camp 2007: function debated. Plain benches, chests and stores only.
  'agora-strategeion':{items:[
    ...[2.5,7.5,12.5,17.5].flatMap(z=>[['table',22.6,z],['stool',21.8,z,W],['chest',20.5,z-1.2,E],['jars',20.55,z+1.3,E]]),
    ['table',6,2.6],['table',8,2.6],['stool',6,1.8],['stool',8,1.8],['stool',7,3.4],['chest',1,.56],['shelf',14,.36],['pithos',17,.8],['pithos',18,.8],
    ['pithos',5,19.2],['pithos',6,19.2],['jars',8,19.4,S],['kline',15,19.3,S],['kline',17.3,19.3,S],['table',16,18.2],
  ],pots:[['aic-84551',7,0,2.6]]},
};

// Houses C and D (Young, Hesperia 20, 1951), plan coordinates of
// industrial-houses.js. Young reports twenty loomweights and a whorl over the
// floor of C9 (pp. 206-207); they are shown with a loom. The rest of the
// goods are INTERPRETATION. No later smithing or marble floor is restored.
export const industrialGoods={
  C:{items:[
    // C3, the large north room, is set for dining in picture-rooms.js.
    // C9, weaving.
    ['loom',8.4,16.1,S],['weights',7.3,14.6],['basket',9.6,15.2],['stool',8.6,14.6],['chest',6.35,12.5,E],['mat',8.6,12.6],
    ['pithos',12.9,15.9],['pithos',11.5,16],['pithos',13,14.5],['jars',11.3,11.2],
    ['brazier',2.2,13.4],['quern',.65,14.6,E],['pithos',4.9,15],['shelf',2.4,12.53],
    ['jars',.7,7,E],['pithos',.8,11.4],['chest',.6,9,E],
    ['counter',1.5,2.6,E],['shelf',1.6,.3],['pithos',.75,4.4],
    ['louterion',13.9,6.3],['chest',14.9,8.9,W],['jars',13.6,9.6,S],
    ['jars',14.6,.2],['basket',15.5,4],['mat',14.7,3.3],['stool',14,4.3],['shelf',14.7,2.2],
    // The eastern rooms: washing beside the pan line, a couch, stores.
    ['jars',15.1,5.4],['kline',14.3,8.15,0],['stool',13.9,9.7],['shelf',13.3,10.72],
    ['altar',11,9],
    ['amphorae',11.2,14.2,E],['mortar',12.4,12.4],['lampstand',11.15,12.3],
  ],pots:[['aic-65202',11.5,0,5.6],['aic-158',6.35,.55,12.2]]},
  D:{items:[
    // D3 likewise.
    ['loom',17,-10.75,0],['chest',14.4,-10.55],['pithos',17.7,-7],['jars',14.5,-7],
    ['pithos',18.6,-5.4],['pithos',18.6,-3.4],['jars',15,-5.5],
    ['brazier',7,-2.2],
    ['amphorae',16,-6.56,S],['mortar',17.3,-8.5],['mat',16.1,-8.5],['stool',16.7,-9.6],['basket',15.3,-9.9],['lampstand',17.8,-9.6],
    ['amphorae',15.9,-5.58],['mortar',17.3,-3.15],['basket',18.45,-2.98],['mat',16.3,-4.2],['lampstand',14.25,-2.95],['jars',6.4,-1.9,E],['louterion',12.6,-4.9],['altar',10.1,-1.75],
  ],pots:[['aic-4182',14.3,.55,-10.55],['aic-177',9.3,0,-5.4]]},
};

// More of the same kind of life, room by room: a lamp on its bracket, kitchen
// ware on pegs, a hearth, cushions, a cloak by the door. INTERPRETATION, all.
const more={
  'agora-simon':[['walllamp',-.7,5.97,S],['vessels',-2.69,3.5,E],['cloak',1.05,5.97,S],['toys',.6,3.6],['hides',-1.7,-4.0,.25],['walllamp',.3,-5.97],['basket',1.1,-3.5],['firewood',-2.2,.3,E]],
  'agora-industrial-a':[['walllamp',5.71,2.5,W],['vessels',1.78,5.1,E],['hearth',4.4,2.1],['cloak',2.5,.24],['firewood',5.3,.6]],
  'agora-industrial-b':[['walllamp',7.2,.26],['vessels',.26,3.1,E],['cushions',9.5,2.9],['toys',7.3,3.3],['cloak',11.89,1.2,W],['hearth',2.7,2.1],
    ['walllamp',11.89,18.42,W],['cushions',10.72,16.72],['lampstand',11.3,20.8],['cloak',5.74,17.2,E],['firewood',3.6,16.5],['hangbasket',2.2,18.6]],
  'agora-industrial-e':[['walllamp',3.5,.24],['vessels',5.25,1.1,W],['cushions',2.9,5.4],['cloak',.24,5.8,E],['hangbasket',4.2,6.5]],
  'agora-industrial-k':[['walllamp',2.9,8.36,S],['cushions',3.42,7.85],['toys',5.1,6.4],['vessels',.24,1.4,E],['cloak',4.21,7.1,E],['walllamp',8.16,4.4,W],['hangbasket',3.2,1.2]],
  'agora-industrial-l':[['walllamp',4.4,.24],['vessels',3.9,7.36,S],['cushions',3.4,3.0],['cloak',7.48,2.3,W],['hearth',1.4,2.9],['hangbasket',6.3,1.5]],
  'agora-ne-west':[['walllamp',4.1,.24],['vessels',.24,1.35,E],['hearth',3.5,1.9],['firewood',3.4,.5],['walllamp',9.6,1.6,W],
    // The middle room, 4.30 by 2.70 m with its door off centre, set out as a
    // small men's room. The raised border is our guess from the size and door.
    ['walllamp',8.5,4.51],['lampstand',5.9,5.62],
    ['walllamp',9.96,11.2,W],['toys',6.9,10.9],['cloak',8.6,7.61],['vessels',9.96,9.9,W],['firewood',3.4,12.7,S]],
  'agora-ne-east':[['walllamp',.24,1.9,E],['vessels',3.52,1.0,W],['hearth',2.2,1.9],['walllamp',8.4,.24],['walllamp',12.36,2.9,W],['cushions',11.15,.8],['lampstand',6.75,2.9],
    ['walllamp',12.36,7.2,W],['toys',10.5,6.2],['walllamp',.24,9.0,E],['cloak',3.9,9.3,W],['cushions',9.2,10.6],['walllamp',8.7,11.86,S],['vessels',4.34,10.9,E],['firewood',3.6,7.9,W]],
  'agora-mikion':[['walllamp',.24,-3.9,E],['vessels',6.6,-4.96],['cushions',4.1,-2.6],['cloak',4.4,-.24,S],['walllamp',14.1,-4.06],['walllamp',11.8,5.34,S],['hangbasket',6.2,-1.4]],
  'agora-corner-house':[['walllamp',.24,3.9,E],['vessels',5.3,.24],['cushions',5.1,3.0],['loom',5.4,5.95,S],['basket',4.4,5.4],['cloak',2.4,6.14,S],['hangbasket',6.5,1.2]],
};
for(const [id,list] of Object.entries(more))homeFittings[id].items.push(...list);
// The three conjectural neighbours in the wedge behind Simon's.
homeFittings['agora-fork-yard']={items:[['kline',-9.6,.92],['table',-9.4,2],['chest',-10.9,2.7,E],['walllamp',-8.2,.44],['mat',-8.6,2.6],['cloak',-6.4,1.2,W],
  ['hearth',-5,1.6],['vessels',-3.85,1.7,W],['pithos',-5.7,.95],['jars',-4.2,.8],['walllamp',-5.96,2.0,E]],pots:[['aic-87669',-10.9,.56,2.7,E]]};
homeFittings['agora-fork-south']={items:[['hearth',-2.2,-2.3],['vessels',-3.95,-1.9,E],['quern',-1,-2.9],['walllamp',-2.9,-3.16],['pithos',-.7,-.7],
  ['kline',2.3,-2.7],['table',2.4,-1.6],['chest',3.7,-1,W],['walllamp',.9,-3.16],['cushions',1.3,-1.1],
  ['loom',-3.75,3,E],['basket',-2.9,4],['stool',-2.8,2.2],['walllamp',-2.6,5.26,S]],pots:[['aic-84551',1.0,0,-2.8,0,.8]]};
homeFittings['agora-fork-west']={items:[['toolbench',-4.2,-3.6],['stool',-4.2,-2.8],['shelf',-2.6,-3.84],['walllamp',-5.36,-2.4,E],['basket',-1,-3.6],['jars',-1.1,-1.4,W],
  ['counter',1.9,-2.3],['walllamp',3.2,-3.96],['pithos',4.9,-1.4],['amphorae',5.0,-3.4,W],['vessels',.0,-2.4,E]],pots:[['aic-65202',2.2,.91,-2.1,0,.5]]};
industrialGoods.C.items.push(
  ['walllamp',9.55,-.46,.073],['walllamp',5.97,2.75,E],
  ['walllamp',5.97,14.3,E],['vessels',10.44,13.1,W],['toys',7.0,13.7],['hangbasket',9.7,11.7],['cloak',9.6,10.64],['cushions',9.6,13.0],
  ['walllamp',.24,13.3,E],['hearth',3.5,14.2],['vessels',2.5,15.84,S],['firewood',4.0,15.6,S],['hangbasket',4.7,13.2],
  ['walllamp',.24,3.4,E],['cloak',3.04,1.7,W],['walllamp',.24,8.1,E],['vessels',2.0,12.04,S],
  ['walllamp',14.4,8.0],['vessels',15.6,3.2,W],['walllamp',12.2,16.4,S]);
industrialGoods.D.items.push(
  ['walllamp',10.7,-10.86],
  ['walllamp',13.89,-10.0,E],['hangbasket',15.9,-7.8],['cloak',15.6,-10.86],['walllamp',18.0,-8.2,W],
  ['walllamp',18.98,-4.4,W],['firewood',12.6,-5.74],['vessels',9.04,-2.9,E],['walllamp',5.98,-3.1,E]);
export const northExtra=[
  [['walllamp',5.7,.45],['hanging',7.73,2.3,W],['walllamp',10.76,9.2,W],['cloak',9.6,3.68],['hearth',2.2,9.4],['vessels',.26,9.2,E],['firewood',1.2,10.3,S],['cushions',8.9,6.7],['toys',8.4,9.0],['hangbasket',1.7,2.3]],
  [['walllamp',13.6,.45],['vessels',11.26,6.4,E],['walllamp',11.26,9.4,E],['hearth',13.2,9.7],['cushions',11.75,.92],['hanging',11.23,2.3,E],['cloak',18.38,2.2,W],['lampstand',18.1,3.1],['toys',20.3,6.6],['walllamp',21.56,6.6,W]],
  [['walllamp',.44,15.9,E],['walllamp',10.76,14.6,W],['vessels',9.4,18.5,S],['cushions',9.0,14.4],['cloak',8.0,16.4,E],['toys',9.3,17.6],['hearth',5.8,12.6],['hangbasket',1.6,12.5],['walllamp',6.6,22.54,S]],
  [['walllamp',13.4,11.37],['vessels',11.26,20.9,E],['walllamp',11.26,16.8,E],['cushions',13.6,12.6],['hearth',14.2,21.4],['walllamp',21.56,20.5,W],['cloak',18.3,22.54,S],['toys',19.9,20.9],['hangbasket',20.4,12.9]],
];

// The picture floors of the better houses are in picture-rooms.js.
for(const [id,home] of Object.entries(homeFittings))setDining(id,home);
