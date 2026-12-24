// What stands in the larger houses, room by room: [kind, x, z, turn, options],
// the pieces of home-fittings.js in `items`, those of grand-house.js in
// `special`, vases as [id, x, lift, z, turn, scale]. Metres of the house (see
// grand-plots.js). ALL OF IT IS CONJECTURE. The house of Kallias follows Plato's
// scene (Protagoras 314c-316a): the porter's stool within reach of the street
// door, two walks kept clear for people strolling in rows, a high chair among
// benches, and beds in a store room that was emptied for guests. Forms of
// furniture: Attic vases and the sale lists of 414 (the Attic Stelai).
import {standingPlots,grandPoint} from './grand-plots.js';
import {kitchenItems} from './kitchen-goods.js';
const N=0,S=Math.PI,W=Math.PI/2,E=-Math.PI/2;
const pi=Math.PI;
const slave={sex:'men',dress:'tunic',bare:true,shod:false},citizen={sex:'men',dress:'himation'};
export const goodsOf={
  'melite-kallias':{
    herm:{x:-.62,z:14.62,yaw:.12},
    // Before the house: seats for people who wait, a step to mount from, rings.
    front:[['seat',3.95,14.50,0,{length:1.7}],['seat',-2.65,14.50,0,{length:1.7}],['mount',7.3,14.70,0],['ring',8.5,14.31,0,{lift:.66}],['ring',9.9,14.31,0,{lift:.66}]],
    // A youth in his cloak, small, on a base. In the fifth century bronzes stood in
    // sanctuaries; one in a private court is our guess, for the richest man of all.
    bronze:{figure:'young',x:1.3,z:-4.75,lift:.88,yaw:0,scale:.58},
    rooms:{
      way:{items:[['walllamp',-.2,8.1,W]],special:[['bench',2.55,9.3,E,{length:2.6}]]},
      porter:{items:[['stool',-1.15,12.35,W],['mat',-2.1,7.6,W],['cloak',-2.8,11.6,W],['walllamp',-2.8,10.2,W],['jars',-2.35,13.3,S],['chest',-2.45,9.5,W,{scale:.8}]]},
      ante:{items:[['walllamp',3.19,11.2,W],['chest',3.62,12.3,W],['stool',3.7,8.0,W]],
        pots:[['aic-84551',7.25,0,11.2,-1.4],['aic-65202',7.4,0,7.0,-1.2]]},
      // Couches, tables, wine, lamps on stands and garlands of the two dining
      // rooms come with their floors (picture-rooms.js, floor-sets.js).
      dining:{items:[['walllamp',12.35,13.74,S],['walllamp',12.35,6.19,N],['walllamp',14.74,11.0,E]],
        pots:[['aic-84551',8.65,0,10.45,1.5,1.05],['met-250545',8.55,0,11.9,1.4]]},
      small:{items:[['walllamp',14.74,-1.2,E],['walllamp',10.6,-5.81,N]],
        pots:[['met-247961',9.62,0,-.85,1.2]]},
      exedra:{items:[['walllamp',14.74,1.35,E],['walllamp',14.74,4.65,E],['lampstand',14.35,5.4,E]],
        special:[['throne',13.9,3,E],['bench',12.3,.62,N,{length:3.6}],['bench',12.3,5.38,S,{length:3.6}],['bench',10.75,1.75,.5,{length:1.5}],
          // Two different cloths, their right side to the walk, without letters.
          ['curtain',9.0,1.05,E,{top:3.02,w:1.14,ties:8,deep:.045,cloth:'tall-torches',seed:4}],['curtain',9.0,4.95,E,{top:3.02,w:1.14,ties:8,deep:.045,cloth:'tall-maenad',seed:9}]],
        pots:[['aic-166',14.3,0,1.2,-1.4]]},
      guest:{items:[['kline',-14.25,2.5,W],['kline',-14.25,4.9,W],['kline',-14.25,7.0,W],['shelf',-12.4,1.19,N],['walllamp',-14.74,3.7,W],['walllamp',-14.74,5.95,W],['basket',-10.6,1.7,N],['lampstand',-13.4,3.7,W]],
        special:[['pallet',-11.9,2.6,.10,{seed:2}],['pallet',-12.0,6.9,-.08+pi,{seed:5}]],
        pots:[['met-254896',-10.55,0,2.4,.3]]},
      store:{items:[['pithos',-14.2,.2,W],['pithos',-14.2,-.9,W],['pithos',-14.2,-2.1,W],['pithos',-14.2,-3.3,W],['amphorae',-12.6,.55,S],['amphorae',-11.4,.55,S],['shelf',-12.4,-5.81,N],['basket',-13.8,-5.2,N],['jars',-10.75,-5.3,N]]},
      cellar:{items:[['pithos',-14.2,13.2,W],['pithos',-14.2,12.0,W],['pithos',-14.2,10.8,W],['amphorae',-13.0,8.55,N],['amphorae',-11.7,8.55,N],['amphorae',-9.0,13.35,S],['amphorae',-10.2,13.35,S],['firewood',-14.3,9.3,W]]},
      side:{items:[['chest',-7.4,12.2,W],['table',-5.4,13.2,S],['shelf',-7.81,10,W],['stool',-3.7,10.4,E],['lyre',-3.19,12.3,E],['walllamp',-3.19,9.3,E],['mat',-5.6,10.6,0]],pots:[['aic-158',-3.6,0,8.7,-1]]},
      bath:{items:[['louterion',-10.75,-12.6,E],['jars',-14.3,-6.7,W],['walllamp',-14.74,-10,W],['hearth',-11.0,-7.2,0]],special:[['tub',-13.7,-12.6,0],['tub',-13.7,-8.9,0],['bench',-14.4,-10.8,W,{length:1.5}]],pots:[['aic-65202',-10.6,0,-11.7,-1.2]]},
      // Set out from its walls, doors and window. Wine has its own cellar here, so
      // barley and wheat stand by the door; smoke has blackened the wall behind each fire.
      kitchen:{items:[...kitchenItems({rect:[-9.81,-13.74,-4.19,-8.39],doors:[{at:[-7,-8.2],w:1.10,into:true},{at:[-10,-10],w:.92}],windows:[[-7,-14]],skip:['wine','pound','firewood']}),['walllamp',-4.18,-12.6,E]],
        special:[['soot',-8.69,-13.735,N,{wide:1.7,from:.35,high:3.25}],['soot',-9.805,-11.6,W,{wide:1.5,from:.45,high:3.25}],['grain',-8.62,-8.80,S],['herbs',-7.2,-11.6,0,{length:1.8}]]},
      loom:{items:[['loom',-2.4,-13.3,N],['loom',.2,-13.3,N],['loom',2.6,-13.3,N],['stool',-2.2,-12.2,S],['stool',.6,-12.1,S],['basket',1.6,-12.3,0],['basket',-3.3,-12.4,0],['chest',-3.3,-9.6,W],['weights',1.4,-11.0,0],['hanging',3.81,-10.9,E],['walllamp',-3.81,-11.2,W],['mat',0,-10.2,0],['shelf',-2.4,-8.39,S]]},
      women:{items:[['kline',5.3,-13.27,N],['chest',8.3,-12.0,E],['chest',8.3,-10.4,E,{scale:.8}],['stool',5.0,-10.6,W],['table',5.0,-11.6,W],['toys',6.7,-10.4,.4],['hanging',4.19,-10.2,W],['walllamp',8.81,-13.0,E],['mat',6.6,-11.8,W]],pots:[['aic-87669',8.25,.44,-10.3,-1.3,.8]]},
      // Shut: the rooms above are not made.
      stair:{items:[]},
      walks:{items:[['walllamp',-9.81,-.5,W],['walllamp',-9.81,6.2,W],['walllamp',8.81,-4.6,E]],
        special:[['bench',-9.45,-4.35,W,{length:1.5}],['bench',-9.45,2.0,W,{length:2.0}],['bench',-2.4,-7.72,N,{length:2.2}],['bench',3.0,-7.72,N,{length:2.2}],['curtain',6.8,6.2,0,{top:2.17,w:1.0,cloth:'cloak-red',seed:6}],['curtain',6.5,-8.2,0,{top:2.02,w:.8,cloth:'cover-plain',seed:8}]],
        pots:[['met-250545',-9.4,0,.4,1.4]]},
      court:{items:[['lampstand',-5.55,3.05,W]],special:[['base',1.3,-4.75,0,{h:.86}],['chair',-4.95,3.75,1.2,{pillow:'pillow-blue',seed:3}],['chair',-3.35,3.95,-1.0,{pillow:'pillow-gold',seed:5}],['sidetable',-4.15,3.85,0],
        ['cage',-3.0,5.05,.3],['bench',4.6,5.45,S,{length:1.5}]],pots:[['aic-65202',4.55,0,-4.4,-.8]]},
    },
    plants:{
      tubs:[{x:-5.55,z:-5.05,r:.36,h:.52},{x:4.55,z:4.75,r:.33,h:.5},{x:-5.6,z:4.9,r:.36,h:.52},{x:-1.25,z:5.25,r:.27,h:.42},{x:4.75,z:.2,r:.30,h:.46},{x:-5.6,z:.0,r:.30,h:.46}],
      arbors:[{x:-4.15,z:4.0,wide:1.06,deep:1.12,high:1.10,seed:0}],
      grown:[
        {kind:'myrtle',shape:'cushion',x:-5.55,z:-5.05,lift:.44,s:1.15,high:1.7,seed:1},
        {kind:'myrtle',shape:'cushion',x:-5.6,z:4.9,lift:.44,s:1.1,high:1.6,seed:2},
        {kind:'myrtle',shape:'cushion',x:4.55,z:4.75,lift:.42,s:.95,high:1.35,seed:3},
        {kind:'myrtle',shape:'cushion',x:4.75,z:.2,lift:.38,s:.80,high:1.0,seed:1},
        {kind:'myrtle',shape:'cushion',x:-5.6,z:0,lift:.38,s:.80,high:1.0,seed:3},
        {kind:'rose',shape:'wall',x:-1.7,z:5.62,yaw:pi,s:.70,high:.86},
        {kind:'mallow',shape:'cushion',x:-1.25,z:5.25,lift:.34,s:.55,high:.9,seed:2},
        {kind:'vine',shape:'wall',x:3.9,z:5.62,yaw:pi,s:.78,high:.98},
      ],
    },
    // Who is at home, and when (living/house-folk.js). Each group: the hours, a
    // table of folk-life.js; its people [x, z, turn, act, who, things, lift].
    // The scene is Plato's; which woman spins and which boy holds the lamp is ours.
    cast:[
      // 314c-e: the porter, on his stool within reach of the leaf.
      {when:'watch',people:[[-1.15,12.35,W,'sit',{...slave,age:'elder'},[],-.05]]},
      // 314e-315b: men who walk and talk; here they have stopped at a turn.
      {when:'forenoon',talk:true,people:[[-8.35,-.9,.7,'idle',citizen],[-7.55,-.35,-2.4,'idle',{...citizen,age:'elder'}],[-8.5,.25,2.3,'cloak',{...citizen,age:'youth'}]]},
      // 315c: Hippias in the high chair answers questions about the sky.
      {when:'forenoon',talk:true,people:[[13.94,3,E,'sit',{...citizen,age:'elder',rich:true},[],.06],[11.5,.66,.25,'sit',{...citizen,age:'youth'},[],-.04],[12.9,.66,0,'sit',citizen,[],-.04],[12.0,5.34,S,'sit',{...citizen,age:'youth'},[],-.04]]},
      // 315d: Prodikos still in bed in the store room, and those who came with him.
      {when:'abed',people:[[-14.22,2.5,S,'sleep',{...citizen,age:'elder'},[],.50],[-14.22,7.0,S,'sleep',citizen,[],.50],[-11.9,2.6,W+.10,'sleep',{...citizen,age:'youth'},[],.13]]},
      {when:'daylight',talk:true,people:[[-2.4,-12.86,S,'show',{sex:'women',wears:['veil']}],[1.35,-11.7,2.7,'spin',{sex:'women'},['spindle','distaff']]]},
      {when:'daylight',people:[[6.75,-9.6,2.9,'idle',{sex:'women',age:'elder'}],[6.6,-10.95,.2,'squat',{sex:'men',age:'child',dress:'tunic'}]]},
      {when:'daylight',people:[[-8.62,-12.10,S,'squat',{...slave,age:'adult'}],[-4.85,-10.25,E,'pound',{sex:'women',dark:true},['pestle','mortar']]]},
      {when:'daylight',people:[[3.1,1.7,-2.2,'squat',{sex:'men',age:'child',dress:'tunic'},['bones']]]},
      // Evening: drinking in the great room, boys with wine and a lamp.
      {when:'evening',talk:true,people:[[9.35,12.93,S,'sit',{...citizen,rich:true},[],.05],[12.75,12.93,S,'sit',{...citizen,age:'elder'},[],.05],[13.93,10.95,E,'sit',{...citizen,age:'youth'},[],.05],[13.93,8.6,E,'sit',citizen,[],.05],[10.95,7.0,N,'sit',citizen,[],.05]]},
      {when:'evening',people:[[9.55,11.25,1.9,'lyre',{sex:'men',age:'youth',dress:'tunic'},['stool','lyre']],[9.35,8.25,.9,'idle',{...slave,age:'youth'},['hand-jug']]]},
      {when:'evening',people:[[8.25,4.9,-2.5,'hold',{...slave,age:'youth'},['handLamp']]]},
      {when:'evening',talk:true,people:[[13.94,3,E,'sit',{...citizen,age:'elder',rich:true},[],.06],[12.4,.66,.2,'sit',citizen,[],-.04],[10.4,4.45,1.9,'hold',{sex:'men',age:'youth',dress:'tunic'},['handLamp']]]},
      {when:'evening',people:[[6.35,10.6,-1.9,'hold',{...slave,age:'youth'},['handLamp']]]},
    ],
    // Rock doves on the paving and by the well: [x, z, turn, pecking].
    doves:[[-.35,-1.3,.6,1],[.15,-1.85,2.4,0],[2.55,-2.15,-1.1,1],[-.9,.35,1.7,1],[-2.0,-3.6,-2.3,0]],
  },
};

export const houseDoves=()=>standingPlots.flatMap(p=>(goodsOf[p.id].doves??[]).map(([u,v,turn,peck],i)=>{const [x,z]=grandPoint(p,u,v);return {x,z,yaw:turn+p.yaw,peck:!!peck,tint:[0xffffff,0xeeeae4,0xe6e8ec][i%3],sc:1.02}}));
