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
  {id:'mat',name:'a rush mat',stage:2,obols:3,from:'the basket weavers',mark:'It’s softer than the floor.',at:['mat',5.45,-7.45,.05]},
  {id:'lamp',name:'a lamp on the wall',stage:2,obols:2,from:'Myrto',mark:'Myrto made it out of what was left over at the end of the month.',at:['walllamp',6.05,-8.17,0]},
  {id:'waterjar',name:'two water jars',stage:2,obols:6,from:'the potters',mark:'You fill them at the Dipylon fountain, and it’s a long way back.',at:['jars',7.45,-5.05,.4]},
  {id:'cup',name:'a painted cup',stage:2,obols:3,from:'the potters',mark:'There’s a runner painted inside. You see him when you’ve finished your wine.',at:['cup',4.62,-5.30,1.2,{lift:1.02}],shelf:[4.62,-5.30]},
  {id:'chest',name:'a wooden chest',stage:2,obols:30,from:'a joiner in the market',mark:'It hasn’t got a lock, just a cord and a seal.',at:['chest',4.86,-7.72,1.5708]},
  {id:'kline',name:'a couch to sleep on',stage:2,obols:40,from:'a joiner in the market',mark:'It’s your own bed. Nobody lent it to you.',at:['kline',7.35,-7.10,-1.5708]},
  {id:'loom',name:'a loom',stage:2,obols:36,from:'a widow in Melite',mark:'It’s standing by the door, where the light’s best.',at:['loom',6.05,-4.86,3.1416]},
  {id:'cloak',name:'a second-hand cloak on its peg',stage:2,obols:48,from:'the cloak seller',mark:'It’s been somebody else’s for years. It’s still warm.',at:['cloak',4.44,-5.75,1.5708]},
  {id:'brazier',name:'a clay brazier',stage:1,obols:9,from:'the potters',mark:'For cooking fish on, and for sitting round when it’s cold.',at:['brazier',2.0,-5.1,-.6]},
  {id:'jars',name:'wine jars in a rack',stage:4,obols:18,from:'the harbour',mark:'One from Mende, one from Kos and one from Thasos.',at:['amphorae',3.62,-8.36,-1.5708]},
  {id:'quern',name:'a hand mill',stage:2,obols:24,from:'a stone cutter',mark:'It makes a dreadful noise in the mornings.',at:['quern',3.45,-4.95,-1.2]},
  {id:'pithos',name:'a great store jar',stage:5,obols:40,from:'the potters',mark:'There’s a whole month’s barley in it.',at:['pithos',7.42,-9.12,.3]},
  {id:'toys',name:'a wooden horse and knucklebones',stage:2,obols:4,from:'a carver at the gate',mark:'Mikon says they’re for the neighbours’ children.',at:['toys',5.75,-7.35,.7,{lift:.012}]},
  {id:'lyre',name:'a lyre with a shell of tortoise',stage:5,obols:60,from:'the lyre maker',mark:'Two of the strings are new. None of you can really play it.',at:['lyre',7.80,-10.55,-1.5708]},
  {id:'cushions',name:'cushions from the loom',stage:5,obols:15,from:'a weaver in Melite',mark:'It’s only madder, not real purple. They look very fine.',at:['cushions',5.15,-11.55,.4]},
  {id:'vase',name:'a mixing bowl with dancers',stage:5,obols:5,from:'the potters',mark:'It would have looked silly in a house with only one room.',at:['vase',7.35,-11.45,0],pot:['aic-84551',.9]},
  {id:'wreath',name:'an olive wreath on the door',stage:2,from:'a gift',mark:'It hangs where everybody can see it when they come in.',at:['wreath',4.2,-6.4,-1.5708]},
  {id:'herm',name:'a herm at the door',stage:7,obols:120,from:'a sculptor near the Agora',mark:'It’s brand new. People touch it on their way past.',at:['herm',1.22,.17,0]},
  {id:'hermlet',name:'a small clay herm',stage:1,from:'an old woman in the street',mark:'It’s so small that you can hold it in one hand. She says it’s very old.',at:['hermlet',2.40,-.76,0]},
  {id:'lampstand',name:'a tall lampstand',stage:7,obols:48,from:'the bronze founders',mark:'You can see everybody’s faces with that, right to the last couch.',at:['lampstand',4.78,-3.95,0]},
];
export const thingById=new Map(things.map(t=>[t.id,t]));
