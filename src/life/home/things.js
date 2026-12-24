// Things that can stand in the house, each with one prepared place. Plain
// data: the page reads the words and the price, world/home-plot.js the place.
//
// id      name in a save, never to be changed
// stage   the house must stand this far (see stages.js)
// obols   price when bought; none: only as a gift or from a quest (gives:{thing})
// from    who sells or makes it. mark: what it reminds him of, for the page
// at      [kind of home-fittings.js, x, z, turn, options] in the frame of the plot
//
// Prices: a red-figured cup or jar cost from under one to a few drachmas
// (trademarks, A. W. Johnston); a plain couch in the sale of 414 BC 40 obols
// (Attic Stelai, IG I3 421-430; Pritchett). A new cloak cost 96 obols or more, so
// this one is second hand, at a price of ours. The other prices are our estimates.
export const things=[
  {id:'mat',name:'a rush mat',stage:2,obols:3,from:'the basket weavers',mark:'The floor is yours to sit on now.',at:['mat',5.45,-7.45,.05]},
  {id:'lamp',name:'a lamp on the wall',stage:2,obols:2,from:'Myrto',mark:'Myrto turned it from the last clay of the month.',at:['walllamp',6.05,-8.17,0]},
  {id:'waterjar',name:'two water jars',stage:2,obols:6,from:'the potters',mark:'Water from the Dipylon fountain, carried on the shoulder.',at:['jars',7.45,-5.05,.4]},
  {id:'cup',name:'a painted cup',stage:2,obols:3,from:'the potters',mark:'A runner on the inside, seen when the wine is gone.',at:['cup',4.62,-5.30,1.2,{lift:1.02}],shelf:[4.62,-5.30]},
  {id:'chest',name:'a wooden chest',stage:2,obols:30,from:'a joiner in the market',mark:'It has a cord and a seal instead of a lock.',at:['chest',4.86,-7.72,1.5708]},
  {id:'kline',name:'a couch to sleep on',stage:2,obols:40,from:'a joiner in the market',mark:'The first bed that nobody lent you.',at:['kline',7.35,-7.10,-1.5708]},
  {id:'loom',name:'a loom',stage:2,obols:36,from:'a widow in Melite',mark:'Set up where the light from the door falls on it.',at:['loom',6.05,-4.86,3.1416]},
  {id:'cloak',name:'a second-hand cloak on its peg',stage:2,obols:48,from:'the cloak seller',mark:'It had another man\'s shoulders in it. By winter it has yours.',at:['cloak',4.44,-5.75,1.5708]},
  {id:'brazier',name:'a clay brazier',stage:1,obols:9,from:'the potters',mark:'For fish, and for the evenings of Gamelion.',at:['brazier',2.0,-5.1,-.6]},
  {id:'jars',name:'wine jars in a rack',stage:4,obols:18,from:'the harbour',mark:'Mendaian, Koan and one from Thasos.',at:['amphorae',3.62,-8.36,-1.5708]},
  {id:'quern',name:'a hand mill',stage:2,obols:24,from:'a stone cutter',mark:'You hear it before the cocks.',at:['quern',3.45,-4.95,-1.2]},
  {id:'pithos',name:'a great store jar',stage:5,obols:40,from:'the potters',mark:'It holds the barley of a whole month.',at:['pithos',7.42,-9.12,.3]},
  {id:'toys',name:'a wooden horse and knucklebones',stage:2,obols:4,from:'a carver at the gate',mark:'Mikon says that they are for the neighbours\' children.',at:['toys',5.75,-7.35,.7,{lift:.012}]},
  {id:'lyre',name:'a lyre with a shell of tortoise',stage:5,obols:60,from:'the lyre maker',mark:'Two strings are new. The others know older songs.',at:['lyre',7.80,-10.55,-1.5708]},
  {id:'cushions',name:'cushions from the loom',stage:5,obols:15,from:'a weaver in Melite',mark:'Purple that is not purple but madder, and nobody minds.',at:['cushions',5.15,-11.55,.4]},
  {id:'vase',name:'a mixing bowl with dancers',stage:5,obols:5,from:'the potters',mark:'Too good for a house with one room. Good for this one.',at:['vase',7.35,-11.45,0],pot:['aic-84551',.9]},
  {id:'wreath',name:'an olive wreath on the door',stage:2,from:'a gift',mark:'It hangs where everybody sees it who comes in.',at:['wreath',4.2,-6.4,-1.5708]},
  {id:'herm',name:'a herm at the door',stage:7,obols:120,from:'a sculptor near the Agora',mark:'New, and whole. People touch it as they pass.',at:['herm',1.22,.17,0]},
  {id:'hermlet',name:'a small clay herm',stage:1,from:'an old woman in the street',mark:'It fits in one hand, and it has seen more doors than you.',at:['hermlet',2.40,-.76,0]},
  {id:'lampstand',name:'a tall lampstand',stage:7,obols:48,from:'the bronze founders',mark:'Its light reaches the faces on the last couch.',at:['lampstand',4.78,-3.95,0]},
];
export const thingById=new Map(things.map(t=>[t.id,t]));
