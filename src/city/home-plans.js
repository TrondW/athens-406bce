// What stands in each fitted Agora property. Plan coordinates, metres, as in
// agora-layout.js. Room uses are INTERPRETATION: the excavation gives walls.
// Exceptions with evidence: the marble house of Mikion and Menon (marble
// working), the court wells of K and the western NE house.
// Entry: [kind,u,v,turn]. Pots: [museum vase,u,lift,v,turn,scale].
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
    ['kline',11.48,19.4,W],['kline',9.5,20.9,S],['table',10.1,19.7],['chest',6,20.4,E],['mat',8.3,18.9],['lyre',7.6,21.24,S],
    ['pithos',.75,20.8],['pithos',1.68,20.85],['pithos',.72,19.9],['jars',3.4,20.95,S],['quern',.62,17.3,E],
    ['altar',6.2,9.4],['louterion',2.2,13.2],
  ],pots:[['aic-84551',9.2,0,19.3,.4],['aic-87669',5.75,.56,.56],['aic-65202',2.8,0,12.8]]},
  'agora-industrial-e':{items:[['hanging',.25,2.1,E],
    ['kline',.68,2.1,E],['table',1.75,2.1],['chest',2.6,.56],['loom',4.3,.42],['basket',3.9,1.15],['stool',4.4,1.4],
    ['brazier',4.4,4.6],['pithos',4.75,6.95],['jars',.75,6.9,S],['mat',2.7,3.4],['shelf',5.13,3,W],
  ],pots:[['aic-158',.75,0,4.4,1]]},
  // F is the open plastered work court. Its gear leans outside the trough.
  'agora-industrial-f':{items:[['paddles',-.45,3.6,W]]},
  'agora-industrial-k':{items:[['hanging',.25,6.6,E],
    ['brazier',1,1.05],['pithos',.72,2.25],['quern',2.4,.52],['shelf',1.5,.36],['jars',2.8,2.4,S],
    ['kline',.68,6.6,E],['kline',2.1,7.92,S],['table',1.75,6.8],['chest',3.1,3.55],['lyre',.36,4.5,E],
    ['loom',6.4,7.98,S],['basket',7.3,7.3],['stool',5.8,7.2],['chest',7.85,5.6,W],['mat',6,5.6],
    ['jars',7.7,.55],
  ],pots:[['aic-65202',5.95,0,1.9],['aic-84551',1.4,0,5.4,.3,.8]]},
  'agora-industrial-l':{items:[['hanging',5.6,7.35,S],['hanging',7.47,2.3,W],
    ['loom',3,.42],['basket',4,.95],['stool',2.3,1.3],['kline',7.04,2.3,W],['kline',5.6,6.92,S],['table',5.9,5.8],
    ['chest',1.1,7.05,S],['brazier',3.4,4.4],['pithos',6.9,.75],['jars',5.7,.55],['mat',3,5.6],['shelf',2.4,7.23,S],
  ],pots:[['aic-111044',.95,.56,7.05],['met-250545',.62,0,.9]]},
  'agora-ne-west':{items:[['hanging',9.95,5.9,W],['hanging',7,4.53,0],
    // Kitchen, store, small dining room and the weaving room. Court well.
    ['brazier',1.2,1],['quern',.62,2.3,E],['pithos',4.75,.72],['shelf',2.5,.36],['jars',4.6,2.6,W],['stool',1.9,1.6],
    ['pithos',9.45,.75],['pithos',8.45,.75],['pithos',9.45,1.75],['jars',9.55,3.5,W],['chest',6.9,.56],
    ['kline',7.05,4.93,0],['kline',9.52,6.1,W],['table',7.1,5.9],['table',8.55,5.7],['mat',7.7,6.6],
    ['loom',8,12.7,S],['basket',9,11.9],['stool',7.2,11.8],['kline',9.52,8.7,W],['chest',7,8],['mat',7.8,10.2],
    ['altar',2.6,8.4],['louterion',.95,12.3],['jars',.72,4.6,E],
  ],pots:[['aic-84551',8.3,0,6.6,0,.8],['aic-65202',3.35,0,12.35],['cma-457392',6.6,.56,8]]},
  'agora-ne-east':{items:[['hanging',9.45,.25,0],['hanging',7.4,.25,0],
    ['brazier',1,1.05],['quern',.62,2.6,E],['pithos',2.85,2.95],['shelf',1.8,.36],['mat',4.9,1.9,E],
    // The long room east of the entry as a men's dining room.
    ['kline',7.4,.7],['kline',9.45,.7],['kline',11.88,1.9,W],['kline',10.3,3.07,S],['kline',8.25,3.07,S],
    ['table',7.6,1.85],['table',9.6,1.85],
    ['pithos',.75,4.6],['pithos',.75,5.6],['jars',.7,7.6,E],
    ['loom',12.14,5.5,W],['basket',11.2,4.5],['stool',11.3,6.4],['chest',11,7.9,S],
    ['kline',.68,10.2,E],['chest',2.5,11.6,S],['kline',12.1,10.3,W],['table',10.9,10.3],['mat',7.5,10.2],['jars',5,11.55,S],
    ['altar',6.2,6],['louterion',4,7.6],
  ],pots:[['aic-84551',10.7,0,1.85,.2],['aic-158',6.7,0,3.05,1],['cma-142277',11,.56,7.9]]},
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
    // C3, the large north room, set for dining.
    ['kline',6.95,.3,0],['kline',9,.15,0],['kline',11.05,0,0],['kline',6.45,2.2,E],
    ['table',7.7,1.5],['table',9.6,1.4],['hanging',13.05,.7,W],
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
  ],pots:[['aic-84551',9.4,0,2.8,0,.8],['aic-65202',11.5,0,5.6],['aic-158',6.35,.55,12.2]]},
  D:{items:[
    ['kline',9.3,-10.55,0],['kline',11.3,-10.55,0],['table',10.3,-9.3],['hanging',8.3,-8.6,E],
    ['loom',17,-10.75,0],['chest',14.4,-10.55],['pithos',17.7,-7],['jars',14.5,-7],
    ['pithos',18.6,-5.4],['pithos',18.6,-3.4],['jars',15,-5.5],
    ['brazier',7,-2.2],
    ['amphorae',16,-6.56,S],['mortar',17.3,-8.5],['mat',16.1,-8.5],['stool',16.7,-9.6],['basket',15.3,-9.9],['lampstand',17.8,-9.6],
    ['amphorae',15.9,-5.58],['mortar',17.3,-3.15],['basket',18.45,-2.98],['mat',16.3,-4.2],['lampstand',14.25,-2.95],['jars',6.4,-1.9,E],['louterion',12.6,-4.9],['altar',10.1,-1.75],
  ],pots:[['aic-4182',14.3,.55,-10.55],['aic-177',9.3,0,-5.4]]},
};
