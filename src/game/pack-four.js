// Book Four, "The Grain Road": Mounichion to Boedromion, 405 BCE. A share in a
// ship; what is in a measure; a friend who goes with the fleet; a story that
// somebody made up; a lamp on the mole; the night the Paralos came in; and
// who stands at the door afterwards.
//
// Flags (all in the save; book five and the town use them):
//   g:share    'silver' | 'hands'            what he put into the ship
//   g:name     'partridge' | 'grace'         what he painted on her stern
//   g:clause   'caught' | 'missed'           whether he heard the wrong sentence in the paper
//   g:measure  'officer' | 'quiet' | 'open'  what became of the short measure
//   g:oar      'sworn' | 'stay'              Moschion went with the fleet, or the carter’s son in his place
//   g:rumour   'aloud' | 'price' | 'silent'  what he did with the man who made up the news
//   g:payout   'silver' | 'grain' | 'again'  what he did with his share
//   g:night    'up' | 'down' | 'with'        where he went on the night of the Paralos
//   g:door     'all' | 'friend' | 'yard'     whom he let in
//
// The night itself (the voices, the lamps on the walls) is played by
// src/life/grain/. Every person here is invented, and nothing is quoted; what
// is known stands in `evidence` and `lessons`. The home may not have been
// built, and books two and three may not have been played: nothing here needs them.
import {place} from '../life/grain/gap.js';
import {homeAt,homeYaw} from '../world/home-site.js';
import {hutAt} from '../life/grain/hut.js';
import {people as houseFolk} from './pack-home.js';
import {dear} from '../life/grain/queue.js';
import {keepsakes} from '../life/works-art/bag.js';
const p=(x,z)=>homeAt(x,z).map(v=>Math.round(v*10)/10),tunic={dress:'tunic'};
export const spots={
  quay:[-7262,2985],nauson:[-7281,3030],seam:[-7279,3033],archias:[-7265,2965],kteson:[-7259,2990],heap:[-7257,2993],chrysis:[-7245,3000],sotades:[-7250,2975],
  slip:[-6652,3862],rope:[-6655,3866],lists:[-6652,3844.5],shed:[-6637,3852],keel:[-6659,3872],barber:[-6964,3281],stool:[-6966,3283],mole:[-7284,3024],
  portGate:[-6560,2745],road:[-2700,1158],bend:[-2590,1112],hut:hutAt(.15,.9),fire:hutAt(-1.0,2.3),runner:[-2440,1050],old:[-2255,973],well:[-1960,700],last:[-1700,490],gate:[-1190,418],mend:place(104,-3.0),
  crying:[-7225,2968],crew:[-7276,3018],helm:[-7281,3024],door:p(0,1.6),hers:[-615.6,-788.5],lane:p(1.9,1.5),lane2:p(3.1,1.9),lane3:p(-1.7,1.7),agora:[-395.5,-522],
};
const S=spots;
// Which way a man stands (toward b), and which way the player looks who is set down at a.
const to=(a,b)=>+Math.atan2(b[0]-a[0],b[1]-a[1]).toFixed(2),eyes=(a,b)=>[...a,+Math.atan2(a[0]-b[0],a[1]-b[1]).toFixed(2),0];
const down=eyes([-7258,2981],S.nauson),home=eyes(p(8.5,2.1),S.lane),up=eyes([-614.5,-780.9],S.hers);

export const people={
  'g-nauson':{name:'Nauson of Byzantion',called:'the man who shouts at his ship',who:{seed:4103,sex:'men',age:'elder',head:'B',...tunic,cloth:0x4a6a6e,border:0xe4c68a,pattern:1,shod:false,tall:.97}},
  'g-archias':{name:'Archias, who lends on hulls',called:'the man with the tablets',who:{seed:4111,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0xefe6d0,border:0x4c2f5a,pattern:3,shod:true,tall:1.03}},
  'g-kteson':{name:'Kteson, who keeps the measures',called:'the man who counts',who:{seed:4127,sex:'men',age:'elder',head:'C',dress:'himation',cloth:0x8f9a6a,border:0x3a4526,pattern:2,shod:true,tall:.95}},
  'g-chrysis':{name:'Chrysis',called:'the woman with the bowl',who:{seed:4133,sex:'women',age:'adult',cloth:0xc9713a,border:0xf3e3bd,cap:true,tall:.98}},
  'g-sotades':{name:'Sotades, grain dealer',called:'the man who is always eating',who:{seed:4139,sex:'men',age:'adult',head:'B',dress:'himation',cloth:0x7d3f4a,border:0xe9cf96,pattern:3,shod:true,tall:1.01}},
  'g-moschion':{name:'Moschion, of the middle bench',called:'the man from the ship',who:houseFolk.moschion.who},
  'g-thallos':{name:'Thallos, the carter’s son',called:'the carter’s son',who:{seed:4153,sex:'men',age:'youth',head:'C',...tunic,cloth:0x9c7b45,border:0x4e3a20,pattern:0,shod:false,tall:1.03}},
  'g-meidon':{name:'Meidon, barber',called:'the barber',who:{seed:4157,sex:'men',age:'adult',head:'C',...tunic,cloth:0xd6cba8,border:0x2f5c66,pattern:1,shod:true,tall:.99}},
  'g-errand':{name:'A man with a new belt',called:'the man with the new belt',who:{seed:4159,sex:'men',age:'youth',head:'A',...tunic,cloth:0xb2552f,border:0x33221a,pattern:0,shod:true}},
  'g-ampelis':{name:'Ampelis, from Acharnai',called:'the woman by the wall',who:{seed:4177,sex:'women',age:'adult',cloth:0x5d6f8c,border:0xe0c48c,cap:true,tall:1}},
  'g-phanes':{name:'Phanes',called:'her boy',who:{seed:4201,sex:'men',age:'child',...tunic,cloth:0xa9905e,border:0x5b4526,pattern:0,shod:false}},
  'g-boy':{name:'A boy',called:'the boy',who:{seed:4207,sex:'men',age:'child',...tunic,cloth:0x7f8a72,border:0x3c4433,pattern:0,shod:false,tall:1.05}},
  'g-oarsman':{name:'A man from the Paralos',called:'the man who ran',who:{seed:4211,sex:'men',age:'adult',head:'C',...tunic,cloth:0x6d7b80,border:0x2c3a40,bare:true,shod:false,tall:1.02}},
  'g-old':{name:'An old man with a stick',called:'the old man',who:{seed:4217,sex:'men',age:'elder',head:'A',dress:'himation',cloth:0x7a6a55,border:0x4a3d2d,pattern:0,shod:false,tall:.95}},
  'g-water':{name:'A woman at her door',called:'the woman at the door',who:{seed:4219,sex:'women',age:'elder',cloth:0x6e5a52,border:0xc9b28a,cap:false}},
  'g-watch':{name:'A guard on the wall road',called:'the guard',who:{seed:4229,sex:'men',age:'youth',head:'A',...tunic,cloth:0x8a4f35,border:0xe2cb98,pattern:1,shod:true}},
  'g-helm':{name:'Phainippos, helmsman of the Paralos',called:'the helmsman',who:{seed:4231,sex:'men',age:'elder',head:'B',dress:'himation',cloth:0x3f5660,border:0xd8c08a,pattern:1,shod:false,tall:1.02}},
  'g-crew-1':{name:'A man of the crew',called:'an oarsman',who:{seed:4241,sex:'men',age:'adult',head:'A',...tunic,cloth:0x6b7f86,bare:true,shod:false}},
  'g-crew-2':{name:'A man of the crew',called:'an oarsman',who:{seed:4243,sex:'men',age:'youth',head:'C',...tunic,cloth:0x9a8a6a,bare:true,shod:false}},
  'g-crew-3':{name:'A man of the crew',called:'an oarsman',who:{seed:4253,sex:'men',age:'adult',head:'B',...tunic,cloth:0x57656a,shod:false}},
};
export const things={
  'g-strap':{name:'A leather loop',text:'It holds the oar to its pin. A rower brings his own, or he borrows his neighbour’s, and hears about it all summer.'},
  'g-cup':{name:'A cup with one handle',text:'It belongs to somebody who is coming back for it. He said so.'},
  'g-onion':{name:'An onion, tied in a rag',text:'From the market at Sestos. It has come two thousand stades to be eaten in Athens.'},
};
export const drawings=keepsakes({'g-strap':'A leather loop','g-cup':'A cup with one handle','g-onion':'An onion in a rag'});

// ---- the quests ----
const Y=1; // the year of Alexias, 405/4
const day=(m,d,y=0)=>({day:[m,d,y]});
const toQuay={to:down,card:'He went down to the harbour between the Long Walls. He knew every hole in that road by now.'};
export const quests=[
 {id:'g-ship',title:'A share in a ship',tale:'In spring the sea is open again. A man from Byzantion has a ship with a hole in her, and one share left.',needs:['bier'],when:day('Mounichion',12),
  open:[{text:'In Mounichion the wind turned, and the sea was open.'},{text:'Two thirds of what the city ate came by ship. Everybody knew that, and hardly anybody ever said it.'},{small:'Book Four',title:'The Grain Road',foot:'Piraeus · Spring, 405 BCE'}],steps:[
  {id:'quay',do:'go',at:S.quay,r:16,jump:{...toQuay,hour:9},task:'Go down to the trading harbour',where:'At Piraeus, where the round ships lie. You can hear the man from here.'},
  {id:'hear',do:'talk',scene:'g-terms',at:S.nauson,task:'Find out why he shouts at his ship',where:'By the water, next to a small round hull with her mast down.',lesson:'g-hull'},
  {id:'seam',do:'work',work:'g-caulk',need:.3,at:S.seam,prompt:'Pitch the seam',again:'It still weeps along the top. Once more.',task:'Pitch the open seam',where:'Along her side. Tow first, and pitch while it’s hot.',reward:{skill:{sea:1}},note:'Tow, then pitch, then a thumb. His hands smelled of it until the summer.'},
  {id:'paper',do:'talk',scene:'g-paper',at:S.archias,task:'Listen to the contract being read',where:'The man with the tablets is lending Nauson the money. He wants two witnesses, and you’re the second.'},
  {id:'pay',do:'life',only:{'g:share':'silver'},want:{obols:30},at:S.nauson,r:30,reward:{obols:-30},task:'Bring thirty obols for your share',where:'To Nauson, on the quay.'},
  {id:'stern',do:'talk',scene:'g-stern',at:S.nauson,task:'Paint the name on her stern',where:'Nauson has a pot of red, and can’t decide.'},
  {id:'dusk',do:'wait',hour:18.8,span:3,at:S.quay,r:40,pass:true,prompt:'Wait for the evening',meanwhile:'They pushed her out in the afternoon. She sat on the water like a duck, and she did not leak.',task:'Be on the quay when the lamps are lit',where:'The women of Mounichia are bringing cakes to Artemis.'},
  {id:'cakes',do:'talk',scene:'g-cakes',at:S.chrysis,task:'Buy a cake with lights on it',where:'The woman with the bowl has put her meal away, and she’s selling them tonight.',note:'A round cheesecake with little torches stuck in it. Mikon ate the moon from the outside in.'},
 ],reward:{name:{harbour:4}},lesson:'g-cakes'},

 {id:'g-short',title:'The bottom of the measure',tale:'The first grain is in, and somebody’s measure is too small. People are shouting at the wrong person.',needs:['g-ship'],when:day('Thargelion',6),steps:[
  {id:'count',do:'talk',scene:'g-count',at:S.kteson,jump:{...toQuay,hour:8},task:'See what the man with the measures wants',where:'On the quay at the trading harbour, beside a heap of barley.',lesson:'g-choinix'},
  {id:'pour',do:'work',work:'g-measure',with:{rounds:6},need:.4,at:S.heap,prompt:'Measure the grain',again:'Kteson pours it back on the heap. “Again. And look at the rim, not at me.”',task:'Fill the measure, and strike it level',where:'At the heap. Not heaped, not hollow: level.',reward:{obols:4,skill:{trade:1}}},
  {id:'shout',do:'talk',scene:'g-shout',at:S.chrysis,task:'Find out why they’re shouting at the woman with the bowl',where:'A few steps up from the water.'},
  {id:'try',do:'work',work:'g-measure',with:{compare:true},need:.5,at:S.heap,prompt:'Pour one measure into the other',again:'Two of them agree. Try the third.',task:'Find out which measure is short',where:'Hers, the dealer’s, and the city’s bronze one. Pour, and see what is left over.',note:'Wax. Two fingers of it, in the bottom, with chaff pressed on top.'},
  {id:'wax',do:'talk',scene:'g-wax',at:S.sotades,task:'Show the dealer what you found',where:'He’s having something to eat.'},
  {id:'after',do:'talk',scene:'g-bowl',at:S.chrysis,task:'Tell Chrysis how it ended',where:'With her bowl, up from the water.'},
 ],reward:{name:{harbour:3,market:4}}},

 {id:'g-bench',title:'When it’s my turn',tale:'The fleet is being manned. Somebody has asked Moschion who he is.',needs:['g-short'],when:day('Skirophorion',6),steps:[
  {id:'asked',do:'talk',scene:'g-asked',at:S.slip,jump:{to:eyes([-6646,3868],S.slip),card:'The list was read out at Zea. Half the city had gone down to hear it, and the other half to be on it.',hour:9},task:'Find Moschion at Zea',where:'On the beach by the ship sheds, where you first came ashore.'},
  {id:'swear',do:'talk',scene:'g-list',at:S.lists,only:{'g:oar':'sworn'},task:'Swear for Moschion before the clerk',where:'The same clerk, at the same table.',lesson:'g-sworn'},
  {id:'place',do:'talk',scene:'g-instead',at:S.shed,only:{'g:oar':'stay'},task:'Hear what the carter has to say',where:'He’s stopped by the sheds. His son is with him.',lesson:'g-sworn'},
  {id:'launch',do:'work',work:'g-haul',need:.3,at:S.rope,prompt:'Take the rope',again:'She has moved a hand’s breadth, and stopped. The man with the pipe wipes it and looks at you all.',task:'Help to bring the ship down to the water',where:'On the long rope, with sixty others. Pull when the pipe does.',reward:{skill:{body:1},name:{harbour:2}}},
  {id:'loop',do:'find',thing:'g-loop',at:S.shed,prompt:'Pick up the leather loop',gives:'g-strap',task:'Somebody has left his oar loop behind',where:'By the sheds, on the shaft of the cart. She’s afloat already.'},
  {id:'run',do:'carry',item:'g-strap',takes:'g-strap',thing:'g-ladder',at:S.keel,prompt:'Throw it up to him',task:'Run. Bring it to the ship',where:'At the water’s edge. The ladder is still down.'},
  {id:'mine',do:'talk',scene:'g-away-m',at:S.slip,only:{'g:oar':'sworn'},hail:7,gives:'g-cup',task:'Say goodbye to Moschion',where:'By the water.',note:'Moschion left him his cup. He said that a man has to come back for his cup.'},
  {id:'his',do:'talk',scene:'g-away-t',at:S.slip,only:{'g:oar':'stay'},hail:7,gives:'g-cup',task:'Say goodbye to the carter’s son',where:'By the water.',note:'Thallos left him his cup. He said that a man has to come back for his cup.'},
 ],lesson:'g-kit'},

 {id:'g-rumour',title:'Who told you?',tale:'All the grain ships are lost. Everybody knows it. Nobody knows who said it first.',needs:['g-bench'],when:day('Hekatombaion',12,Y),steps:[
  {id:'dear',do:'talk',scene:'g-dear',at:S.agora,task:'Hear why meal has doubled since breakfast',where:'In the Agora, by the ribbon stalls. Chrysis has come up from the harbour.'},
  {id:'shave',do:'talk',scene:'g-barber',at:S.barber,jump:{to:eyes([-6957.5,3281],S.barber),card:'She had it from a man who had it at the barber’s. So he went down to be shaved.',hour:11},task:'Ask the barber in Piraeus who told him',where:'On the square that Hippodamos laid out. One stool, and a queue of people listening.',lesson:'g-told'},
  {id:'belt',do:'trail',who:'g-errand',at:[-6985,3272],path:[[-6994,3244],[-7022,3188],[-7064,3104],[-7106,3023],[-7109,3018.5],[-7116,3017.5],[-7146,3026],[-7174,2992],[-7202,3002],[-7210,3006],[-7238,2970]],task:'Follow the man with the new belt',where:'He has just had a shave that somebody else paid for.'},
  {id:'who',do:'talk',scene:'g-source',at:S.sotades,task:'Speak to the man who pays for the shaves',where:'On the quay. He’s having something to eat.'},
  {id:'told',do:'talk',scene:'g-again',at:S.kteson,task:'Tell Kteson what you’ve found out',where:'Beside his measures.'},
 ],reward:{name:{harbour:3,market:3}}},

 {id:'g-mole',sky:'gale',title:'A lamp on the mole',tale:'The ship should have been back by the new moon. Archias has stopped making jokes.',needs:['g-rumour'],when:day('Metageitnion',12,Y),steps:[
  {id:'late',do:'talk',scene:'g-late',at:S.archias,jump:{...toQuay,to:eyes([-7258,2981],S.archias),hour:17},task:'Look for your ship',where:'At the trading harbour. Archias is there already.'},
  {id:'wait',do:'wait',hour:20.2,span:4,at:S.mole,r:30,pass:true,prompt:'Wait by the water',meanwhile:'It got dark, and the wind got up. Then somebody saw a sail that had no business to be out there.',task:'Wait at the water’s edge',where:'At the end of the quay.'},
  {id:'lamp',do:'work',work:'g-lamp',need:.25,at:S.mole,prompt:'Take the lamp',again:'She has put her nose out again. They will try once more. Hold it where the water is.',task:'Bring her in',where:'She steers for your light. Stand where you want her to go.',reward:{skill:{sea:2},name:{harbour:4}},note:'She came in so close to the mole that he could have shaken somebody’s hand.'},
  {id:'news',do:'talk',scene:'g-news',at:S.nauson,gives:'g-onion',task:'Speak to Nauson',where:'He’s jumped ashore, and he’s patting her.',lesson:'g-beach'},
  {id:'share',do:'talk',scene:'g-share',at:S.archias,task:'Settle your share',where:'Archias has a lamp, and a table, and a smile.'},
  {id:'coin1',do:'find',thing:'g-coin',at:S.archias,prompt:'Take the silver',only:{'g:payout':'silver','g:share':'silver'},reward:{obols:38},task:'Take your share',where:'On Archias’ table.'},
  {id:'coin2',do:'find',thing:'g-coin2',at:S.archias,prompt:'Take the silver',only:{'g:payout':'silver','g:share':'hands'},reward:{obols:26},task:'Take your share',where:'On Archias’ table.'},
  {id:'sack1',do:'find',thing:'g-sack',at:S.heap,prompt:'Shoulder the sacks',only:{'g:payout':'grain','g:share':'silver'},reward:{stash:{wheat:8}},task:'Take your share home',where:'By Kteson’s heap. Eight bags, struck level.'},
  {id:'sack2',do:'find',thing:'g-sack2',at:S.heap,prompt:'Shoulder the sacks',only:{'g:payout':'grain','g:share':'hands'},reward:{stash:{wheat:6}},task:'Take your share home',where:'By Kteson’s heap. Six bags, struck level.'},
  {id:'mark',do:'find',thing:'g-mark',at:S.archias,prompt:'Put your seal on it',only:{'g:payout':'again'},reward:{obols:6},task:'Leave your share in the ship',where:'On Archias’ table. The wax is warm.'},
 ]},

 {id:'g-paralos',title:'The night the Paralos came in',tale:'He was on the road between the Long Walls, going home.',needs:['g-mole'],when:day('Boedromion',6,Y),steps:[
  {id:'evening',do:'talk',scene:'g-evening',at:S.portGate,jump:{to:eyes([-6552,2744],S.portGate),card:'The day before they had taken ribbons to their dead. That day he was in Piraeus until the evening. Later he could not have said why.',hour:20},leap:{to:eyes(S.road,S.bend),card:'By the time the moon went down he was alone on the road, with a wall on either side.',hour:23.6},task:'Go home before they shut the gate',where:'The carter is at the harbour gate, looking at his ox.'},
  {id:'road',alone:true,do:'go',at:S.bend,r:16,task:'Walk home',where:'Up the road. There’s a wall on your left and a wall on your right, and you can’t go wrong.'},
  {id:'still',alone:true,do:'stay',at:S.bend,r:60,seconds:16,task:'Stand still',where:'You heard something. It’s behind you, and a long way off.'},
  {id:'what',alone:true,do:'talk',scene:'g-what',at:S.hut,task:'There’s a light in the hut by the wall',where:'A little way on.'},
  {id:'ran',alone:true,do:'talk',scene:'g-ran',at:S.runner,hail:9,task:'Somebody is running',where:'Up the road, out of the dark.',lesson:'g-crying'},
  // Up, ahead of it.
  {id:'old',alone:true,do:'choose',key:'g:old',only:{'g:night':'up'},at:S.old,task:'An old man is standing in the road',where:'Further up. He’s heard it too.',options:[{at:S.old,prompt:'Tell him',value:'told'},{at:[S.old[0]-1.6,S.old[1]+1.2],prompt:'Take his arm',value:'arm'}]},
  {id:'well',alone:true,do:'choose',key:'g:well',only:{'g:night':'up'},at:S.well,task:'A woman has come out with a lamp',where:'Where the two walls bend towards the city.',options:[{at:S.well,prompt:'Tell her',value:'told'},{at:[S.well[0]+1.8,S.well[1]+.8],prompt:'Set her lamp down for her',value:'lamp'}]},
  {id:'gate',alone:true,do:'talk',scene:'g-gate',at:S.gate,only:{'g:night':'up'},hail:7,task:'Bring it to the gate',where:'The Piraeus Gate, at the top of the road.',leap:{to:up,card:'He went through the streets and knocked. After a while he did not need to knock.',hour:2.5}},
  {id:'myrto',alone:true,do:'talk',scene:'g-myrto',at:S.hers,only:{'g:night':'up'},hail:8,task:'Go to your own street',where:'Her lamp is lit.'},
  {id:'dawn1',alone:true,do:'stay',at:S.hers,r:14,seconds:26,hour:5.9,only:{'g:night':'up'},task:'Sit in the street with them',where:'Nobody goes in.'},
  // Down, against it.
  {id:'boy',alone:true,do:'choose',key:'g:boy',only:{'g:night':'down'},at:S.crying,jump:{to:eyes([-7196,2952],S.crying),card:'He went down against it. The people who came up looked at him as if he were walking into the sea.',hour:1.2},task:'A boy is sitting in the road',where:'Before the quay. Everybody walks round him.',options:[{at:S.crying,prompt:'Sit down beside him',value:'sat'},{at:[S.crying[0]-1.5,S.crying[1]+1.2],prompt:'Put your cloak round him',bare:'Put your arm round him',value:'cloak'}]},
  {id:'crew',alone:true,do:'talk',scene:'g-crew',at:S.helm,only:{'g:night':'down'},task:'Go to the ship',where:'She lies at the end of the quay, and her crew is standing beside her. Nobody goes near them.'},
  {id:'dawn2',alone:true,do:'stay',at:S.crew,r:14,seconds:26,hour:5.9,only:{'g:night':'down'},task:'Stand with the crew',where:'Somebody should.'},
  // Where he is.
  {id:'child',alone:true,do:'choose',key:'g:child',only:{'g:night':'with'},at:S.hut,task:'Go back to the hut by the wall',where:'The boy is awake now.',options:[{at:S.fire,prompt:'Put wood on the fire',value:'fire'},{at:hutAt(1.05,.55),prompt:'Hold the boy',value:'held'}]},
  {id:'names',alone:true,do:'talk',scene:'g-names',at:S.hut,only:{'g:night':'with'},task:'Sit down with them',where:'More people have come. It’s the only fire on this part of the road.'},
  {id:'dawn3',alone:true,do:'stay',at:S.hut,r:14,seconds:26,hour:5.9,only:{'g:night':'with'},task:'Stay until it gets light',where:'By the fire.'},
 ],close:[{text:'Nobody slept that night. They wept for the men they had lost, and even more for themselves. They remembered what they had done to other cities.'},{text:'In the morning they met on the hill. They would block the harbours, all but one, and mend the walls, and set a watch.'},{text:'The bakers baked. It was noticed.'}],reward:{name:{harbour:3,potters:3}}},

 {id:'g-home',title:'Who comes to it',tale:'Every ship brings Athenians home. The Spartans are sending them. They have worked out how much so many people eat.',needs:['g-paralos'],when:day('Boedromion',24,Y),steps:[
  {id:'knock',do:'talk',scene:'g-knock-m',at:S.lane,only:{'g:oar':'sworn'},takes:'g-cup',hour:9,task:'Somebody is standing in your street',where:'In front of the house. He hasn’t knocked.',lesson:'g-mouths'},
  {id:'knock2',do:'talk',scene:'g-knock-t',at:S.lane,only:{'g:oar':'stay'},takes:'g-cup',hour:9,task:'Somebody is standing in your street',where:'In front of the house. He hasn’t knocked.',lesson:'g-mouths'},
  {id:'hut',do:'talk',scene:'g-hut',at:S.lane3,task:'Speak to the woman with the bundle',where:'She’s stopped a few steps away, so that nobody can say she asked.'},
  {id:'wall',do:'work',work:'brick',need:.25,at:S.mend,prompt:'Lay a row',again:'The man in charge of this stretch looks along it, and then at you.',jump:{to:eyes(place(100,-13),S.mend),card:'Every street had its stretch of wall that week. Theirs was on the Long Wall, a little below the Piraeus Gate.',hour:11},task:'Mend your stretch of the wall',where:'At the foot of the Long Wall. Everybody who has hands is there.',reward:{name:{potters:3},skill:{stone:1}},lesson:'g-block'},
  {id:'last',do:'talk',scene:'g-last',at:S.gate,hail:7,task:'Hear what the guard has seen',where:'At the gate, up along the wall.',leap:{to:home,card:'They walked home with lime in their hair.',hour:18}},
  {id:'table',do:'talk',scene:'g-table-m',at:S.lane,only:{'g:oar':'sworn'},task:'Measure out the supper',where:'At home. They’re all looking at the jar.'},
  {id:'table2',do:'talk',scene:'g-table-t',at:S.lane,only:{'g:oar':'stay'},task:'Measure out the supper',where:'At home. They’re all looking at the jar.'},
 ],reward:{name:{potters:5,harbour:3}},close:[{text:'By the time the rain came there were a hundred and fifty ships before the harbour. They were not ours.'},{text:'He had a door. He had learned what a door is for. There are two sides to it.'}]},
];

export const asks=[];
const with_=(q,a,b)=>({with:[q,a,b??a]});
const near=(a,x,z)=>[+(a[0]+x).toFixed(1),+(a[1]+z).toFixed(1)],byTable=(x,z)=>({at:near(S.archias,x,z),yaw:to(near(S.archias,x,z),S.archias),clip:'idle'});
export const cast=[
  // the quay, on ordinary days
  {id:'g-kteson',task:'g-short',at:S.kteson,yaw:to(S.kteson,S.quay),clip:'idle',want:{done:'g-short'}},{id:'g-chrysis',task:'g-short',at:S.chrysis,yaw:to(S.chrysis,S.quay),clip:'idle',want:{done:'g-ship',not:{done:'g-paralos'}}},{id:'g-sotades',task:'g-short',at:S.sotades,yaw:to(S.sotades,S.quay),clip:'idle',want:{done:'g-short',not:{done:'g-paralos'}}},
  {id:'g-meidon',task:'g-rumour',at:S.barber,yaw:to(S.barber,[-6957.5,3281]),clip:'idle',want:{done:'g-rumour'}},
  // a share in a ship
  {id:'g-nauson',at:S.nauson,yaw:to(S.nauson,S.quay),clip:'idle',...with_('g-ship','quay','cakes')},{id:'g-archias',at:S.archias,yaw:to(S.archias,S.quay),clip:'idle',...with_('g-ship','quay','cakes')},{id:'g-kteson',at:S.kteson,yaw:to(S.kteson,S.quay),clip:'idle',...with_('g-ship','hear','cakes')},{id:'g-chrysis',at:S.chrysis,yaw:to(S.chrysis,S.quay),clip:'idle',...with_('g-ship','quay','cakes')},
  // whoever has something to say about the paper stands at the table
  {id:'g-nauson',...byTable(1.5,-.4),...with_('g-ship','paper')},{id:'g-kteson',...byTable(-.6,-1.6),...with_('g-ship','paper')},
  // the measure
  {id:'g-kteson',at:S.kteson,yaw:to(S.kteson,S.quay),clip:'idle',...with_('g-short','count','after')},{id:'g-kteson',at:near(S.chrysis,-1.4,-1.2),yaw:to(near(S.chrysis,-1.4,-1.2),S.chrysis),clip:'idle',...with_('g-short','shout')},{id:'g-chrysis',at:S.chrysis,yaw:to(S.chrysis,S.quay),clip:'idle',...with_('g-short','count','after')},{id:'g-sotades',at:S.sotades,yaw:to(S.sotades,S.quay),clip:'idle',...with_('g-short','count','after')},
  // the bench
  {id:'g-moschion',at:S.slip,yaw:to(S.slip,[-6646,3868]),clip:'idle',...with_('g-bench','asked','launch')},{id:'g-moschion',at:S.slip,yaw:to(S.slip,[-6646,3868]),clip:'idle',only:{'g:oar':'sworn'},...with_('g-bench','loop','mine')},{id:'g-thallos',at:[S.shed[0]+1.6,S.shed[1]+1.2],yaw:-1.4,clip:'idle',...with_('g-bench','asked','launch')},
  {id:'g-thallos',at:S.slip,yaw:to(S.slip,[-6646,3868]),clip:'idle',only:{'g:oar':'stay'},...with_('g-bench','loop','his')},{id:'carter',at:S.shed,yaw:-1.6,clip:'idle',...with_('g-bench','asked','his')},{id:'clerk',at:S.lists,yaw:.4,clip:'idle',...with_('g-bench','asked','his')},
  {id:'g-moschion',at:near(S.lists,1.5,1.0),yaw:to(near(S.lists,1.5,1.0),S.lists),clip:'idle',only:{'g:oar':'sworn'},...with_('g-bench','swear')},{id:'carter',at:near(S.slip,1.7,-.9),yaw:to(near(S.slip,1.7,-.9),S.slip),clip:'idle',only:{'g:oar':'stay'},...with_('g-bench','his')},
  // the rumour
  ...['g-chrysis','g-ampelis','g-phanes'].map(id=>({id,...dear.places[id],...with_('g-rumour','dear')})),{id:'g-meidon',at:S.barber,yaw:to(S.barber,[-6957.5,3281]),clip:'idle',...with_('g-rumour','shave','belt')},{id:'g-errand',at:[-6985,3272],yaw:-2.6,clip:'idle',...with_('g-rumour','shave','belt')},{id:'g-errand',at:[-7242.5,2970.5],yaw:-1,clip:'idle',...with_('g-rumour','who')},
  {id:'g-sotades',at:S.sotades,yaw:to(S.sotades,S.quay),clip:'idle',...with_('g-rumour','shave','told')},{id:'g-kteson',at:S.kteson,yaw:to(S.kteson,S.quay),clip:'idle',...with_('g-rumour','shave','told')},
  // the lamp
  {id:'g-archias',at:S.archias,yaw:to(S.archias,S.quay),clip:'idle',...with_('g-mole','late','mark')},{id:'g-kteson',at:S.kteson,yaw:to(S.kteson,S.quay),clip:'idle',...with_('g-mole','late','mark')},{id:'g-nauson',at:S.nauson,yaw:to(S.nauson,S.quay),clip:'idle',...with_('g-mole','news','mark')},
  {id:'g-nauson',...byTable(1.5,-.4),...with_('g-mole','share')},{id:'g-kteson',...byTable(-.6,-1.6),...with_('g-mole','share')},
  // the night
  {id:'carter',at:S.portGate,yaw:to(S.portGate,[-6552,2744]),clip:'idle',...with_('g-paralos','evening')},
  {id:'g-ampelis',at:S.hut,yaw:to(S.hut,S.bend),clip:'idle',...with_('g-paralos','road','dawn3')},{id:'g-phanes',at:hutAt(1.05,.55),yaw:to(hutAt(1.05,.55),S.bend),clip:'idle',...with_('g-paralos','what','dawn3')},
  {id:'g-oarsman',at:S.runner,yaw:to(S.runner,S.hut),clip:'lean',...with_('g-paralos','what','ran')},{id:'g-oarsman',at:hutAt(-2.3,2.0),yaw:to(hutAt(-2.3,2.0),S.fire),clip:'ground',only:{'g:night':'with'},...with_('g-paralos','child','dawn3')},
  {id:'g-old',at:S.old,yaw:to(S.old,S.runner),clip:'lean',things:['staff'],only:{'g:night':'up'},...with_('g-paralos','ran','gate')},{id:'g-water',at:S.well,yaw:to(S.well,S.old),clip:'idle',only:{'g:night':'up'},...with_('g-paralos','old','gate')},{id:'g-watch',at:S.last,yaw:to(S.last,S.well),clip:'idle',things:['spear'],only:{'g:night':'up'},...with_('g-paralos','well','gate')},
  {id:'guard',at:S.gate,yaw:to(S.gate,S.last),clip:'idle',only:{'g:night':'up'},...with_('g-paralos','ran','gate')},{id:'myrto',at:S.hers,yaw:-1.27,clip:'ground',only:{'g:night':'up'},...with_('g-paralos','myrto','dawn1')},
  {id:'g-old',at:hutAt(-1.5,3.5),yaw:to(hutAt(-1.5,3.5),S.fire),clip:'ground',only:{'g:night':'with'},...with_('g-paralos','names','dawn3')},{id:'g-water',at:hutAt(.4,2.9),yaw:to(hutAt(.4,2.9),S.fire),clip:'ground',only:{'g:night':'with'},...with_('g-paralos','names','dawn3')},
  {id:'g-boy',at:S.crying,yaw:to(S.crying,[-7196,2952]),clip:'ground',only:{'g:night':'down'},...with_('g-paralos','boy','dawn2')},{id:'g-helm',at:S.helm,yaw:to(S.helm,[-7196,2952]),clip:'idle',only:{'g:night':'down'},...with_('g-paralos','boy','dawn2')},
  {id:'g-crew-1',at:[S.helm[0]-1.5,S.helm[1]-1.3],yaw:1.4,clip:'idle',only:{'g:night':'down'},...with_('g-paralos','boy','dawn2')},{id:'g-crew-2',at:[S.helm[0]-.2,S.helm[1]+2],yaw:1.6,clip:'ground',only:{'g:night':'down'},...with_('g-paralos','boy','dawn2')},{id:'g-crew-3',at:[S.helm[0]+1.1,S.helm[1]-2.3],yaw:.9,clip:'idle',only:{'g:night':'down'},...with_('g-paralos','boy','dawn2')},
  // the door
  {id:'myrto',...(at=>({at,yaw:to(at,S.lane)}))(p(3.2,2.4)),clip:'idle',...with_('g-home','table','table2')},
  {id:'g-moschion',at:S.lane,yaw:homeYaw(Math.PI),clip:'idle',only:{'g:oar':'sworn'},...with_('g-home','knock','table')},{id:'g-thallos',at:S.lane,yaw:homeYaw(Math.PI),clip:'idle',only:{'g:oar':'stay'},...with_('g-home','knock2','table2')},
  {id:'g-ampelis',at:S.lane3,yaw:homeYaw(Math.PI/2),clip:'idle',...with_('g-home','knock','table2')},{id:'g-phanes',at:[S.lane3[0]+.9,S.lane3[1]-.8],yaw:homeYaw(Math.PI/2),clip:'idle',...with_('g-home','knock','table2')},
  {id:'guard',at:S.gate,yaw:to(S.gate,S.last),clip:'idle',...with_('g-home','wall','last')},
  {id:'g-chrysis',task:'g-home',at:S.agora,yaw:to(S.agora,[-404,-512]),clip:'idle',want:{done:'g-paralos',before:['Mounichion',30,1]}},
];

// ---- the words ----
const L='lykos',by=(flag,cases,other=[])=>Object.entries(cases).reduceRight((rest,[v,then])=>[{if:{[flag]:v},then,else:rest}],other);
export const scenes={
  'g-terms':{who:['g-nauson',L],beats:[
    {pause:1.4,say:'A man is standing up to his knees in the harbour, shouting at a ship.'},
    ['g-nauson','I’ve scraped you! I’ve tarred you! I’ve said nice things about you to strangers! And you go and open up for a wave that wouldn’t wet a cat!'],[L,'Does she ever answer?'],['g-nauson','She leaks. That’s her answer.',{feel:'wry'}],
    ['g-nauson','Nauson, from Byzantion. I go up to the Pontos empty, and I come back with wheat, and in between I don’t sleep. You’ve rowed, haven’t you? I can tell from the neck.'],[L,'Last summer.'],['g-nauson','Then you know which end’s the front. Listen, I’ve sold nine shares in her, and I need ten, or I’m not going anywhere.'],
    [L,'What do you get for a share?'],['g-nauson','If she comes home, your money and a quarter more. If she doesn’t, nothing. But then I don’t get anything either, and I’m on her.'],{pause:1.8},
    [L,'So a tenth of her would be mine.'],['g-nauson','A tenth, yes.'],[L,'Which tenth?'],['g-nauson','The one that leaks!',{feel:'warm'}],
    {choose:'g:share',options:[
      {say:'I can find thirty obols.',value:'silver',then:[['g-nauson','That’s not much of a share.'],[L,'It’s not much of a ship.'],{pause:1.4},['g-nauson','She heard that.',{feel:'wry'}]]},
      {say:'I haven’t got any silver. I’ve got two hands.',value:'hands',then:[['g-nauson','Can they pitch a seam?'],[L,'They can hold what they’re told to hold.'],['g-nauson','That’s more than she can! Done.']]},
    ]},
    ['g-nauson','Show me, then. There’s the seam. First you stuff it with tow, and then the pitch goes on, while it’s so hot you’re sorry you started.'],
  ]},
  'g-paper':{who:['g-archias','g-nauson','g-kteson',L],beats:[
    ['g-archias','A thousand drachmas, lent by me, Archias, to Nauson of Byzantion, on the ship and what’s in her. I need two witnesses who’ve heard every word. So I’ll read it slowly.'],{pause:1.2},
    ['g-archias','First. He sails to the Pontos and back to Athens, and to no other harbour.'],['g-archias','Second. He pays me back twelve hundred and fifty. If he starts for home after Arktouros has risen, it’s thirteen hundred, because of the storms.'],
    ['g-archias','Third. If anything’s thrown into the sea to save her, everybody with a share bears it together.'],['g-archias','Fourth. If the ship is lost, the silver is owed on the last day of the month.'],['g-archias','Kteson here is the one witness, and you’re the other. Is that how you heard it?'],
    {pause:2,say:'Nauson nods. He has been nodding since the first sentence. He is listening to the wind.'},
    {choose:'g:clause',options:[
      {say:'Not the fourth. If she’s lost, he doesn’t owe you anything.',value:'caught',then:[{pause:2.2},['g-archias','Did I say owed?'],['g-kteson','You did. I was counting the words.'],['g-archias','It’s my eyes. It’s the light down here.'],['g-nauson','You’d have had me pay you from the bottom of the sea!',{feel:'stern'}],['g-archias','I’ll write it out again. How lucky that you were listening.']]},
      {say:'Not the second. Thirteen hundred? That’s robbery!',value:'missed',then:[['g-archias','That’s what the stars cost. Ask anybody.'],['g-kteson','The second’s the way it always is. It’s the fourth.'],{pause:1.8},['g-nauson','What’s wrong with the fourth?'],['g-kteson','If you drown, you owe him the money.'],{pause:1.6},['g-archias','It’s my eyes. It’s the light down here.'],[L,'I never heard it.',{feel:'sorry'}],['g-kteson','No. You were busy being angry.']]},
      {say:'Yes. I’ll witness that.',value:'missed',then:[['g-kteson','I won’t.'],['g-archias','No?'],['g-kteson','Read me the fourth again.'],{pause:2.2,say:'He reads it again. It is shorter this time, and it says something else.'},['g-kteson','Listen to the last sentence, young man. That’s where they put it.']]},
    ]},
    ['g-nauson','A thousand drachmas! And I was nodding! Come on, let’s get some paint on her before he finds a fifth.'],
  ]},
  'g-stern':{who:['g-nauson',L],beats:[
    ['g-nauson','She did have a name. It’s been under the pitch so long, I’ve forgotten how it’s spelt. Can you write?'],[L,'No. But if you scratch it on a board, I can paint it.'],['g-nauson','The thing is, my wife wants Grace. That’s a proper name for a ship. And my brother’s always called her the Partridge. She’s round, and she sits low, and she makes a noise when you get too close.'],
    {choose:'g:name',options:[
      {say:'The Partridge.',value:'partridge',then:[['g-nauson','You haven’t met my wife.'],[L,'You’ve said it twice, and you laughed both times.'],{pause:1.6},['g-nauson','Paint it, then. And put some wings on it, in case the wind can’t read.']]},
      {say:'Grace. Your wife’s going to ask.',value:'grace',then:[['g-nauson','She is! She’ll go round the back and look at the stern before she looks at me.'],{pause:1.6},['g-nauson','Paint it big. She doesn’t see well.']]},
    ]},
    ...by('g:share',{hands:[['g-nauson','You’ve got pitch behind your ear. That’s your share. I’d leave it on.']],silver:[['g-nauson','Thirty obols, and he can paint! I should have asked for forty.']]}),
  ]},
  'g-cakes':{who:['g-chrysis','mikon',L],beats:[
    ['g-chrysis','Moons! Get your moons! Take it while it’s burning!'],{pause:1.8,say:'It is a flat round cake with a ring of little torches stuck in it. There are others, all along the water.'},
    ['mikon','Why’s it on fire?'],['g-chrysis','Because it’s for Artemis, and the moon’s hers. Tonight the sun goes down on that side, and she comes up on this one, and for a bit it’s light all the way round. So the cake is too.'],['mikon','Can you eat the fire?'],['g-chrysis','You can try.',{feel:'wry'}],
    [L,'Whose are those boats, out there?'],['g-chrysis','Boys from the garrisons. They race round the point for her. The ones who win get a prize, and the ones who lose get wet.'],{pause:2},
    ...by('g:name',{partridge:[['g-chrysis','And there goes a fat one! Who calls a ship the Partridge?'],['mikon','He does!'],['g-chrysis','Well, I hope she’s good at hiding.']],grace:[['g-chrysis','And that’s the Grace, with the new letters. Somebody’s hand shook on the last one.'],['mikon','It was his!'],['g-chrysis','No, I like it. It looks as if she’s moving already.']]}),
    {pause:2.6,say:'She goes out with the last of the light. For a long time they can hear Nauson telling her what to do.'},[L,'A tenth of that’s mine.',{feel:'warm'}],['mikon','What if she doesn’t come back?'],[L,'Then I pitched it badly.'],['mikon','Is that how it works?'],[L,'I don’t know how it works. Eat your moon, it’s dripping.'],
  ]},

  'g-count':{who:['g-kteson',L],beats:[
    ['g-kteson','Two hundred and eleven. Two hundred and eleven. Don’t talk to me. Two hundred and eleven.'],{pause:2},[L,'I didn’t say anything.'],['g-kteson','You were going to.'],
    ...by('g:clause',{caught:[['g-kteson','You’re the one who heard the fourth sentence. Good. So you can stand still, and you can listen. Most people can’t do either.']],missed:[['g-kteson','You’re the one who missed the fourth sentence. Never mind. Today you only have to look.']]}),
    ['g-kteson','This is barley, the first of the year, and my man’s gone off to the ships, so I need somebody to pour. One of these is what a man eats in a day. Forty-eight of them fill the big one. If you pour it badly, somebody gets up from his table hungry, and he doesn’t know why.'],
    [L,'How full?'],['g-kteson','Full. Then you take the stick, and you draw it over the top. Once! What’s above the rim goes back, and what’s below it goes home.'],[L,'And who checks it?'],['g-kteson','I do. After me there isn’t anybody. So do it properly.'],
  ]},
  'g-shout':{who:['g-chrysis','g-kteson',L],beats:[
    {pause:1.4,say:'Two women are walking away from her, talking loudly.'},['g-chrysis','Short! She says I sell short! She’s known me since I was a girl! My mother sold to her mother!'],[L,'And is it short?'],['g-chrysis','It’s this bowl. It’s always been this bowl! I buy ten of his, and I sell ten of mine, and since the new year there’s never ten in it.'],
    {pause:1.6},['g-chrysis','I thought it was me. I thought I was spilling it.',{feel:'sad'}],[L,'Who do you buy from?'],['g-chrysis','Sotades. He’s a nice man. He always asks after my knee.'],
    ['g-kteson','Give me that bowl. No, give it to him. I work for the officers. If I find a short measure, I have to shut everybody who’s sold out of it. Ten days. Her too.'],['g-chrysis','Me? What have I done? Ten days is thirty obols!'],['g-kteson','Nothing. Ten days.'],[L,'And if I find something?'],['g-kteson','You? You’re a man who pours barley.',{feel:'wry'}],
  ]},
  'g-wax':{who:['g-sotades',L],beats:[
    ['g-sotades','Have an olive. No? Forgive me, I think better when I’m chewing.'],[L,'There’s wax in your measure.'],['g-sotades','Is there? They leak, you know. You have to stop them up.'],[L,'It’s two fingers deep.'],{pause:2,say:'He looks into it with interest, like a man who has been shown his own birthmark.'},
    ['g-sotades','Two fingers. That’d be about one part in twelve. One loaf in every twelve loaves! My friend, they won’t even have noticed.'],[L,'Chrysis noticed. She thought she was spilling it.'],{pause:2.4},
    ['g-sotades','What do you want? People who stand there with their arms like that always want something.'],
    {choose:'g:measure',options:[
      {say:'I want Kteson to see it. And the officers.',value:'officer',then:[['g-sotades','They’ll fine me fifty drachmas! And they’ll shut her for ten days, because it’s my barley she’s been selling. I’m sure she’ll thank you.'],{pause:1.6},[L,'I know. I’ll sit with her.']]},
      {say:'Scrape it out. And give her back what you took.',value:'quiet',then:[['g-sotades','And nobody gets to hear of it?'],[L,'You’ll hear of it. Every time I walk past you with a stick.'],{pause:2},['g-sotades','Three sacks, then. I’ll say I owed them to her mother.']]},
      {say:'Tip it out. Here, on the stones, where they can all see.',value:'open',then:[{pause:2.6,say:'He tips it out. First comes the barley, and then the wax, all in one piece, like a cheese. The whole quay has gone quiet.'},['g-sotades','You could have asked me for money.',{feel:'stern'}],[L,'I thought about it.']]},
    ]},
  ]},
  'g-bowl':{who:['g-chrysis',L],beats:[
    ...by('g:measure',{
      officer:[['g-chrysis','They’ve put a seal on my basket! A man with a very small voice came and told me I’m a witness. And I’m also shut.'],[L,'For ten days.'],['g-chrysis','I heard. I was standing behind the barrels.'],{pause:2},['g-chrysis','Well, sit down, then! You said you would. And tell me something that isn’t about barley.']],
      quiet:[['g-chrysis','I’ve had three sacks from Sotades! Because of my mother, he says! He couldn’t stand my mother!'],[L,'Perhaps he remembered something.'],['g-chrysis','Somebody did.'],{pause:2,say:'She has tied the bowl back on her belt. She has polished it.'},['g-chrysis','So I wasn’t spilling.'],[L,'No.']],
      open:[['g-chrysis','A piece of wax as big as my hand! They’re passing it round! Somebody’s bitten it!'],[L,'Did those two women come back?'],['g-chrysis','They came back. They didn’t say sorry. They bought twice what they need.'],{pause:1.8},['g-chrysis','And he was watching you, when you walked off. He’d stopped chewing. I’d be careful, if I were you.']]}),
  ]},

  'g-asked':{who:['g-moschion',L],beats:[
    ['g-moschion','They’ve asked me!'],
    ...by('home:claim',{bench:[[L,'You said they would.'],['g-moschion','You only had a neighbour asking. I’ve got a clerk, with a table!']],pride:[[L,'Asked you what?'],['g-moschion','What they asked you, up in that street of yours. Who says so? I heard about that. You told them to go and ask the drowned.']]},[[L,'Asked you what?'],['g-moschion','Who I am! You sat in front of me from Samos to the islands. You’d think it would show!']]),
    ['g-moschion','They’re manning everything that floats. A hundred and eighty ships, they say. Citizens on the one list, hired men on the other. I said, I’m on the first. And he said, who says so?'],
    ['g-moschion','I’ll row either way. But I want to go as what I am. I don’t want to go as something they’ve paid for.'],{pause:2.2,say:'He has rowed for two years, and he has brought his own cushion.'},
    {if:{'b3:sea':'row'},then:[['g-moschion','And where are you? You said you’d sit in front of me!'],[L,'I had my name down. I’ve been to the table and told them to strike it out.',{feel:'sorry'}],['g-moschion','You told them?'],[L,'Kteson needs somebody on the measures who can’t be bought. He asked me, and I said yes.'],{pause:1.8},['g-moschion','And when were you going to tell me?'],[L,'Now.'],['g-moschion','For barley!']],else:[{if:{'b3:sea':'wait'},then:[['g-moschion','And you? Is it still not yet? I said I’d ask you every time.'],[L,'Still not yet.']]}]},
    {choose:'g:oar',options:[
      {say:'I’ll swear to it. Come to the table.',value:'sworn',then:[{pause:1.4},['g-moschion','You’ll have to say it loudly. He’s had four hundred of us since this morning.']]},
      {say:'Don’t go. I’m not losing another one.',value:'stay',then:[{pause:2.4},['g-moschion','You’re not losing one? It’s me who’d be drowned!'],{pause:2},['g-moschion','And who sits on my bench?'],[L,'Somebody will.'],['g-moschion','Yes. Somebody.'],{pause:2},['g-moschion','There’s work for me up at the kiln until the winter. She’d keep me on. Is that what you want me to say?'],[L,'Yes.'],['g-moschion','Then you go over there and look at him. Whoever he is. The one who’s getting my cushion.',{feel:'stern'}]]},
    ]},
  ]},
  'g-list':{who:['clerk','g-moschion',L],beats:[
    ['clerk','Name.'],[L,'It’s not for me. It’s for him.'],['clerk','I know you. I owe you something.'],[L,'Half my pay.'],['clerk','When there’s silver. Who is he?'],
    [L,'Moschion. He sat behind me, on the middle bench. He was sick for three days off Samos, and he rowed for two of them.'],['clerk','That’s not a father’s name.'],[L,'They wrote us down with the Plataians. Both of us, on the same morning. If I’m on your list, he is.'],
    {pause:2.2,say:'The clerk looks at one of them, and then at the other. Then he looks at his list, which is easier.'},['clerk','And you’ll swear to that?'],[L,'By Zeus, and Poseidon, and Demeter.'],['clerk','You needn’t shout.'],['g-moschion','I told him to.'],
    {pause:1.6},['clerk','Moschion. First list, middle bench. You bring your own loop and your own cushion. The oar’s ours, and we want it back.'],['g-moschion','He’s written it down.',{feel:'warm'}],[L,'Yes.'],['g-moschion','No, but look! That’s what it looks like!'],
  ]},
  'g-instead':{who:['carter','g-thallos',L],beats:[
    ['carter','You remember my boy. I told you he came home last summer and slept.'],[L,'I remember.'],['carter','Well, he’s awake.',{feel:'tired'}],
    ['g-thallos','There was a place going! On the middle bench! Somebody’s even left his cushion on it.'],{pause:2.2},[L,'It belongs to a friend of mine.'],['g-thallos','I’ll look after it. Is he ill?'],[L,'No.'],
    {pause:1.8},['carter','He’s eighteen. I said, wait a year. He said, that’s what you said last year. Stand still, you! Not you. Him.'],['g-thallos','It’s only until the autumn, father. We go and look at them, and they come and look at us.'],['carter','You talk to him. You’ve been in the water.'],
    [L,'Don’t keep your loop in your belt. Keep it round your neck.'],['g-thallos','Why?'],[L,'Your hands get cold. And what’s in your belt gets lost.'],{pause:1.8},['carter','That’s not what I meant.'],[L,'I know what you meant.',{feel:'sorry'}],
  ]},
  'g-away-m':{who:['g-moschion',L],beats:[
    ['g-moschion','I’d have rowed without a loop! I’d have used my belt!'],[L,'And what would have held your tunic up?'],['g-moschion','It’s dark down there. Nobody looks.',{feel:'wry'}],{pause:1.8},
    ['g-moschion','Listen. The man I’ve got in front of me now has a neck like an ox. I can’t tell what he’s thinking. You, I always could.'],[L,'What was I thinking?'],['g-moschion','Onions, mostly.'],
    ['g-moschion','Keep this for me. It’s my cup. A man has to come back for his cup.'],[L,'It’s cracked.'],['g-moschion','That’s how I’ll know it.'],{pause:3,say:'The pipe has begun. A hundred and seventy men breathe in.'},
  ]},
  'g-away-t':{who:['g-thallos','carter',L],beats:[
    ['g-thallos','Round my neck! I know! I did have it round my neck, and I took it off to show him!'],{pause:1.6},['carter','He did show me.'],
    ['g-thallos','Your friend came. The one with the cushion. He didn’t say anything. He sat down on it, and got up again, and turned it round, and said, it goes this way.'],{pause:2},
    ['g-thallos','Will you keep this for me? It’s only a cup. My father says a man has to come back for his cup.'],['carter','I never said that.'],['g-thallos','You did! When I was six!'],{pause:3,say:'The pipe has begun. The carter is looking very hard at his ox.'},
  ]},

  'g-dear':{who:['g-chrysis','g-ampelis','g-phanes',L],round:'dear',beats:[
    {pause:2.4,shot:'wide',say:'A woman with a boy has got to the front of the queue. She looks into her hand, and shuts it again.'},['g-ampelis','Half a measure, then.'],['g-chrysis','Two obols for a half! I know! It was two for a whole one at breakfast! I’m not making a crumb on it, Ampelis.'],['g-ampelis','He had a cough. Only he hasn’t got it any more. It’s that we live down by the Long Wall, you see, and they’d sold out there. So we walked.'],['g-phanes','Is half enough, mother?'],['g-ampelis','Say good morning to the man, Phanes.'],{pause:1.6},[L,'What’s happened?'],
    ['g-chrysis','They’re lost! All the grain ships! On the Rocks, at the mouth of the Pontos, all in one night. Forty of them! I came all the way up here because I thought they mightn’t have heard yet, and they’d heard before I had!'],
    ...by('g:name',{partridge:[['g-chrysis','And your fat bird with them.',{feel:'sad'}]],grace:[['g-chrysis','And your Grace with them.',{feel:'sad'}]]}),[L,'And Nauson.'],{pause:2.4},[L,'Who told you?'],['g-chrysis','Everybody!'],[L,'Who told you first?'],
    {pause:1.6},['g-chrysis','A man who’d just been shaved. He was still wet. He’d got it at the barber’s, down on that square with the straight streets.'],
    ...by('g:measure',{officer:[['g-chrysis','You sat with me for ten days, and I never once heard you ask anything that quietly.']],quiet:[['g-chrysis','You’ve got that look again. Like the time somebody remembered my mother.']],open:[['g-chrysis','You’re going to make somebody tip something out again, aren’t you?']]}),
  ]},
  'g-barber':{who:['g-meidon',L],beats:[
    ['g-meidon','Sit down. Chin up. I don’t tell news.'],[L,'You told somebody the grain ships are lost.'],['g-meidon','I told nobody! It was said in here. I was holding a razor. I do the holding, and they do the saying.'],{pause:1.6},
    ['g-meidon','This was my uncle’s stool. And eight summers ago a stranger sat down on it and started talking about Sicily, as if we all knew. The army gone, the ships gone, everybody. My uncle ran straight up to the city, with the cloth still in his hand.'],
    ['g-meidon','And they said, who told you? Well, he couldn’t say. A stranger. So they thought he’d made it up, and they tied him to a wheel, until the messengers came.'],{pause:2.4},[L,'And it was true.'],['g-meidon','Every word. He went on shaving for six more years, and he never opened his mouth again.'],
    ['g-meidon','So I ask. When a man tells me something, I ask who told him, and then I know what it’s worth. And this one hadn’t got it from anybody. He looked at the ceiling.'],[L,'Which one?'],
    ['g-meidon','The one with the new belt. He’s been in three times since yesterday, and nobody’s beard grows like that. He’s across the square. No, don’t look!'],
  ]},
  'g-source':{who:['g-sotades','g-errand',L],beats:[
    ['g-sotades','Ah! A fig?'],[L,'Four obols a measure.'],['g-sotades','It’s terrible. I hardly like to sell.'],
    [L,'Your man there has been shaved three times. Forty ships, he says. I asked him who told him. He looked at the ceiling. There isn’t a ceiling here, so now he’s looking at you.'],{pause:2.2},['g-errand','I only said what I was …'],['g-sotades','Go and see to the donkey.'],
    ...by('g:measure',{officer:[['g-sotades','You’ve already cost me fifty drachmas!']],quiet:[['g-sotades','I’ve been honest since Thargelion! You’ve no idea how it adds up.']],open:[['g-sotades','They still call it the cheese, did you know that? Pass the cheese, they say, when I walk by.']]}),
    [L,'There’s a friend of mine on one of those ships.'],['g-sotades','Then you should hope I’m lying.'],{pause:2},
    ['g-sotades','It could be true, you know. In ten days it may be true. And then people will thank me for the warning.'],
    {choose:'g:rumour',options:[
      {say:'I’m going to say it out loud. Here. With your name in it.',value:'aloud',then:[['g-sotades','They’ll throw me in the harbour!'],[L,'It’s warm.'],{pause:2.2,say:'He climbs on to a barrel. His knees are shaking, and he hopes that nobody can see it from down there.'},[L,'Listen, all of you! The grain ships. Nobody’s seen them sink. Nobody!',{feel:'afraid'}],[L,'Myrrhine had it from the oil-seller, and she told Kallias. The oil-seller had it from him there, with the new belt.',{feel:'afraid'}],[L,'And he got it from Sotades. With a shave.'],{pause:1.6},[L,'It was two obols yesterday, and now it’s four. That’s all. I’d like to get down now.',{feel:'afraid'}],{pause:1.6,say:'They do not throw him in. They stand round him, and buy. At two obols.'}]},
      {say:'Two obols, until the ships are in. And I’ll keep my mouth shut.',value:'price',then:[['g-sotades','And if they are lost?'],[L,'Then you’ll have sold cheaply to hungry people. You’ll get over it.'],{pause:2},['g-sotades','Two obols. They’re going to love me. It’s very expensive.',{feel:'wry'}]]},
      {say:'I can’t prove it. I only wanted to see your face.',value:'silent',then:[['g-sotades','And that’s all?'],[L,'That’s all.'],{pause:2.2},['g-sotades','I’d rather you shouted.']]},
    ]},
  ]},
  'g-again':{who:['g-kteson',L],beats:[
    ['g-kteson','Well?'],...by('g:rumour',{aloud:[['g-kteson','I heard it. I was standing on a barrel. You named five people, and only one of them wasn’t sorry.']],price:[['g-kteson','He’s selling at two! He says it’s for love of the city! I had to sit down.']],silent:[[L,'Somebody made it up.'],['g-kteson','Who?'],[L,'I know who. I can’t prove it, so I let it go.'],['g-kteson','Then the price comes down by itself. Three days, I’d say. That’s three days without bread, for some of them.'],[L,'I didn’t think of that.',{feel:'sorry'}]]}),
    {pause:1.6},['g-kteson','Fifty-one ships went up this spring. I counted. Until I’ve counted one missing, they’re late. That’s all. Late is a number.'],[L,'One of them’s got Nauson on it.'],['g-kteson','Then he’s late.'],
  ]},

  'g-late':{who:['g-archias',L],beats:[
    ['g-archias','There you are! I was just thinking how much nicer it is to worry in company.'],
    ...by('g:name',{partridge:[['g-archias','They’re all in, except the Partridge. The others came home on the new moon. They saw her off Lemnos, with her sail down.']],grace:[['g-archias','They’re all in, except the Grace. The others came home on the new moon. They saw her off Lemnos, with her sail down.']]}),
    [L,'I pitched that seam.',{feel:'afraid'}],['g-archias','Please don’t tell me that.'],
    ...by('g:clause',{caught:[['g-archias','You’ll remember the fourth sentence. If she’s lost, he owes me nothing. It was you who pointed that out.'],[L,'It’s always been that way.'],['g-archias','Yes. A thousand drachmas. I do think of you, at night.',{feel:'wry'}]],missed:[['g-archias','You’ll remember the fourth sentence. Kteson made me change it. I’ve been wishing him a long life ever since, and I nearly mean it.']]}),
    ...by('g:rumour',{aloud:[['g-archias','And I can’t even spread a rumour about it! Not since you!']],price:[['g-archias','Barley’s still at two obols, down there. Sotades weeps when he sells it. People come to look.']],silent:[['g-archias','They say you know who started that story last month. They say you walk past him very slowly.']]}),
    {pause:2.2,say:'He is holding his tablets against his chest, with both arms, like a child who has got too heavy to carry.'},['g-archias','I’m cold. Isn’t that silly? In this heat.'],
  ]},
  'g-news':{who:['g-nauson',L],beats:[
    ['g-nauson','Did you see her? Did you see that? She went through there sideways!'],[L,'I saw. I was the lamp.'],{pause:1.6},['g-nauson','That was you? You were running about like a hen!'],[L,'You steered like one.'],['g-nauson','She steers! I only make suggestions.',{feel:'warm'}],
    ['g-nauson','The fleet’s up there. We lay next to them for a night, across from Lampsakos. A hundred and eighty ships, on an open beach! No harbour, no town. They have to walk to Sestos for their bread, fifteen stades there and fifteen back.'],[L,'And the Spartans?'],['g-nauson','Across the water, in a harbour, with a market. Every morning ours row out and shout at them, and they just sit there. And then ours go shopping.'],{pause:2.4},
    ['g-nauson','I’m a trader. What do I know about war? But I wouldn’t leave a ship like that.'],
    ...by('g:oar',{sworn:[['g-nauson','There was a man going along the beach, asking if anybody was for Athens. Moschion. He sends you this.'],{pause:2,say:'It is an onion, tied up in a rag.'},[L,'What did he say?'],['g-nauson','That you’d know. That you’d be thinking of one anyway.']],stay:[['g-nauson','There was a boy going along the beach, asking if anybody was for Athens. Thallos. He’s got something round his neck. He sends you this.'],{pause:2,say:'It is an onion, tied up in a rag.'},[L,'What did he say?'],['g-nauson','Half’s for his father. And the other half’s for the man whose cushion it is. He was very exact about it.']]}),
  ]},
  'g-share':{who:['g-archias','g-nauson','g-kteson',L],beats:[
    ['g-archias','Twelve hundred and fifty! I love you both. I’ve always said so.'],['g-nauson','He’s crying on my money.'],['g-archias','It’s my money.'],{pause:1.6},
    ...by('g:share',{silver:[['g-archias','Thirty obols, and a quarter on top. That’s thirty-seven and a half. I’m giving you thirty-eight. Don’t tell anybody.']],hands:[['g-archias','Two hands, one seam. It held. Nauson says twenty-six obols, and I say I didn’t see it.']]}),
    ['g-nauson','Or take it in wheat. It’s good wheat, I’ve slept on it. Or leave it in her! I’m going up once more, before the storms.'],['g-archias','Once more! After Arktouros! That’s thirteen hundred!'],{pause:1.8},
    {choose:'g:payout',options:[
      {say:'The silver. I like the noise it makes.',value:'silver',then:[['g-archias','A man after my own heart! Bite it, if you like. Everybody does.']]},
      {say:'The wheat. You can’t eat silver.',value:'grain',then:[['g-nauson','That’s what my mother used to say! She kept hers under the bed. The mice were enormous.'],['g-kteson','Struck level?'],[L,'Struck level.']]},
      {say:'Leave it in her. She came back once.',value:'again',then:[{pause:1.8},['g-nauson','You’re as mad as I am!'],[L,'I pitched her.'],['g-nauson','You did! I told her so, off Lemnos. I said, he did that with his own hands, you miserable tub, and you’re going home to say thank you!',{feel:'warm'}]]},
    ]},
  ]},

  // ---- the night ---- as few words as it can bear
  'g-evening':{who:['carter',L],beats:[
    ['carter','They’re shutting up. If you want to sleep in your own bed, you’d better go now. I’d take you, but he’s picked up a stone.'],[L,'Is it bad?'],['carter','He’s an ox. He stands on it and looks at me.'],
    ...by('g:oar',{sworn:[['carter','You’ve got somebody up there too, haven’t you? With the ships. My boy’s stayed at home this year. I don’t say that too loudly.']],stay:[['carter','I ate that onion. My half. I gave your friend the other one, the way he said. We stood there in the road and ate it, the two of us. We must have looked like idiots.']]}),
    ...by('g:payout',{again:[['carter','And your Nauson’s gone up again, with your money. I heard the two of you laughing about it. I didn’t laugh.']],grain:[['carter','I took your wheat up for you, remember? It’s the only sensible thing I’ve ever had on this cart.']],silver:[['carter','You took the silver, I hear. So would I have. And then I’d have lain awake.']]}),
    {pause:1.8},['carter','There’s no moon later on. Mind the holes.'],
  ]},
  'g-what':{who:['g-ampelis','g-phanes',L],beats:[
    ['g-ampelis','Who’s that?'],[L,'Somebody going home.'],['g-ampelis','Oh. It’s you, from the queue.'],{pause:2.6},['g-ampelis','Do you hear it?'],[L,'Yes.'],['g-phanes','Is it an animal, mother?'],{pause:2.8},['g-ampelis','Go inside, Phanes.'],
  ]},
  'g-ran':{who:['g-oarsman',L],beats:[
    {pause:2.4,say:'He has no shoes on. He has run all the way from the harbour, and he only stops because he has nearly run into somebody.'},[L,'What is it?'],{pause:3},['g-oarsman','All of them.'],{pause:3},[L,'Who told you?'],['g-oarsman','Nobody told me. I was there. I’m off the Paralos.',{feel:'tired'}],
    {pause:2.6},['g-oarsman','They were ashore. They’d gone for bread. I don’t know how many got up into the hills. I don’t know. There’s nine ships. There were a hundred and eighty.'],{pause:2.6,say:'Behind him it is coming up the road. There are no words in it yet. It goes from one door to the next.'},
    ['g-oarsman','Somebody’s got to tell the gate. I can’t. I can’t feel my feet.'],
    {choose:'g:night',options:[
      {say:'I’ll go. Sit down.',value:'up',then:[['g-oarsman','Say who told you. They’ll ask.']]},
      {say:'I’m going down to the ship.',value:'down',then:[{pause:1.4},['g-oarsman','There’s nothing to see. We’re just standing there.']]},
      {say:'There’s a fire back there. Come on.',value:'with',then:[{pause:2.2,say:'He lets himself be led. He weighs hardly anything.'}]},
    ]},
  ]},
  'g-gate':{who:['guard',L],beats:[
    ['guard','Stand there! What is that? What’s that noise?'],{pause:1.8},[L,'The fleet. At the Hellespont. All but nine.'],['guard','Who told you?'],[L,'A man off the Paralos. He was there. She came in tonight. He ran as far as the hut by the wall, and I’ve run the rest.'],
    ...by('g:rumour',{aloud:[['guard','You’re the one from the quay. The one who says who told him.'],{pause:2.4},['guard','Then it’s true.']],price:[['guard','You know what they do to people who …'],[L,'I know.'],{pause:2.2},['guard','Then it’s true.']],silent:[['guard','You know what they do to people who …'],[L,'I know. My barber told me.'],{pause:2.2},['guard','Then it’s true.']]}),
    {pause:2.8,say:'He leans his spear against the wall very carefully, so that it does not make a noise.'},['guard','My brother’s on the Aigle.'],{pause:2.4},[L,'Open the gate.'],['guard','Yes.'],
  ]},
  'g-myrto':{who:['myrto',L],beats:[
    {pause:2.6,say:'She is sitting on the ground in front of her door, with her knees up, like a girl. Everybody in the street is.'},['myrto','You needn’t say it. It came over the roofs. It was quicker than you.'],{pause:2.6},
    ['myrto','I sold them their water jars. Three hundred, in the spring. I put my mark on the bottom of every one.'],{pause:3},[L,'Move over.'],{pause:2.4,say:'She moves over.'},
  ]},
  'g-crew':{who:['g-helm',L],beats:[
    {pause:2.8,say:'They are standing in a row, as if they were waiting to be counted. Nobody has told them to do anything else.'},['g-helm','You can come closer. We’re not ill.',{feel:'tired'}],{pause:2.2},
    ...by('g:oar',{sworn:[[L,'I’m looking for a man. Moschion. Middle bench.'],['g-helm','Which ship?'],[L,'I don’t know. I never asked.',{feel:'sad'}]],stay:[[L,'I’m looking for a boy. Thallos. He’s got a loop round his neck.'],['g-helm','Which ship?'],[L,'I don’t know. I never asked.',{feel:'sad'}]]}),
    {pause:2.6},['g-helm','I’ll tell you what I saw. The market’s fifteen stades away. The ones who were still at the market saw it from the hill. I saw them, up there. Hundreds of them. They were just standing there with their baskets.'],{pause:2.6},['g-helm','Would he have been at the market?'],
    {pause:1.8},[L,'He’d have been buying onions.'],{pause:2.4},['g-helm','Then hold on to that.'],
  ]},
  'g-names':{who:['g-ampelis','g-oarsman','g-phanes','g-old',L],beats:[
    {pause:2.8,say:'Somebody has put a blanket round the oarsman. Nobody asks him anything.'},['g-old','My wife was from Melos. We starved them out, and then we killed the men, and sold the rest.'],{pause:3},['g-ampelis','Not now, grandfather.'],['g-old','When, then?'],{pause:3.2},
    ['g-oarsman','Aigle. Thetis. Kharis. Nike. Salpinx.'],{pause:2.4},['g-phanes','What’s he saying?'],[L,'The ships.'],{pause:2.2},['g-phanes','Is he going to say all of them?'],['g-ampelis','Yes.'],{pause:3.2,say:'He says all of them. When he can’t go on, somebody in the dark says the next one.'},
  ]},

  // ---- the door ----
  'g-knock-m':{who:['g-moschion',L],beats:[
    {pause:2.6,say:'He has got thinner. He looks at the door, and at his hand, and does not knock.'},[L,'It’s open.'],{pause:2.2},['g-moschion','I’ve come for my cup.'],{pause:3.2},[L,'It’s cracked.'],['g-moschion','That’s how I’ll know it.',{feel:'warm'}],
    {pause:2},['g-moschion','I was buying onions.'],[L,'I hoped you were.'],['g-moschion','I stood on that hill with a basket, Lykos. I had the onions in it.',{feel:'sad'}],{pause:2.2},['g-moschion','They took us at Sestos, and they didn’t keep us. They put us on ships, and said, Athens and nowhere else. They even gave us bread for the journey! I thought, that’s decent of them. And then I saw how many ships they were filling.'],{pause:1.8},['g-moschion','More mouths. That’s what we’re for. The more of us there are in here, the sooner it’s all eaten.'],
    ['g-moschion','There was a woman by the walls, looking for you. She says you know her.'],
  ]},
  'g-knock-t':{who:['g-thallos',L],beats:[
    {pause:2.6,say:'He has got thinner. He looks at the door, and at his hand, and does not knock. The loop is still round his neck.'},[L,'It’s open.'],{pause:2.2},['g-thallos','I’ve come for my cup.'],{pause:3.2},[L,'Have you been to your father’s?'],['g-thallos','He wasn’t there. The ox was. I told the ox.',{feel:'warm'}],
    {pause:2},['g-thallos','I was at the market. It wasn’t even my turn. The man behind me said, you go, you’re young, you’ve got the legs.'],{pause:3},['g-thallos','They took us at Sestos, and they didn’t keep us. They were quite nice about it, the Spartans. One of them gave me half a cheese. He said, eat up, we’re sending all the rest of you home as well.'],['g-thallos','He thought it was funny. I didn’t get it till I saw the queue at your gate. It’s so there’ll be too many of us.',{feel:'sad'}],
    ['g-thallos','Father’s cart’s been hired for the wall. And there’s no room at home, with my aunt there and all of hers. I only thought I’d sit here until he comes by.'],['g-thallos','There’s a woman, too. She says you know her.'],
  ]},
  'g-hut':{who:['g-ampelis','g-phanes',L],beats:[
    ['g-ampelis','They’ve pulled down the huts. They need the stones for the wall. And they’re right. I’d have pulled it down myself, if they’d asked.'],
    ...by('g:night',{up:[['g-ampelis','You ran past us, that night. He still talks about it. Everybody else stood still, he says, and there was one man running.']],down:[['g-ampelis','You went down to them, that night. He says you walked into the noise.']],with:[['g-ampelis','He remembers the fire. He’s forgotten all the rest. I’ve got you to thank for that.']]}),
    {pause:2},['g-ampelis','My husband built that hut when we came in from Acharnai. He said, it’s only until the autumn. That’s nine years now.'],['g-phanes','Is this the house with the fig tree?'],{pause:1.8},
    {choose:'g:door',options:[
      {say:'Come in. All of you.',value:'all',then:[{pause:2.2},['g-ampelis','You haven’t asked how much he eats.'],[L,'I’ve seen how much he eats.'],['g-ampelis','I can bake on a stone. I can sleep sitting up. You won’t hear us.'],['g-phanes','You’ll hear me.',{feel:'wry'}]]},
      {say:'I’ve only got room for one. And I gave him my word.',value:'friend',then:[{pause:2.4},['g-ampelis','Yes. That’s how it is.'],[L,'Myrto’s neighbour’s got a loft. I’ll come with you. I’ll do the asking.',{feel:'sorry'}],{pause:1.8},['g-ampelis','I can do my own asking. I wanted to ask you first, that’s all.']]},
      {say:'Myrto’s kiln is still warm. Give me that bundle.',value:'yard',then:[['g-ampelis','Does she know?'],[L,'She will when she opens it.'],{pause:1.6},['g-phanes','Does it glow?'],[L,'At night.']]},
    ]},
  ]},
  'g-last':{who:['guard',L],beats:[
    ['guard','That’s straight. For a potter.'],
    ...by('g:night',{up:[['guard','I’ve thought about that night. If you’d just stood there and cried, I wouldn’t have opened. But you said who told you. So I knew what to do.'],[L,'And your brother?'],{pause:2.4},['guard','When the third ship came in, there was a man walking up that road just the way he walks. I had the gate open before he was halfway. He thanked me very much. He was from Rhamnous.',{feel:'sad'}]],down:[['guard','They say you went and stood with that crew, the night it came in. I went down there too, afterwards. I asked them about the Aigle. My brother’s on the Aigle. They said she wasn’t one of the nine.'],[L,'Some of them got ashore.'],['guard','Yes. So I look at everybody who comes up that road. They think I’m being thorough.',{feel:'sad'}]],with:[['guard','They say you had a fire going, the night it came in, and that oarsman sat there and said all the ships. Was the Aigle one of them? My brother’s on the Aigle.'],[L,'She was the first one he said.'],{pause:2.4},['guard','Well. He had to start somewhere.',{feel:'sad'}]]}),
    {pause:1.8},['guard','They’ve sunk the hulks. Both the small harbours. So there’s one way in now, and one way out.'],
    ...by('g:payout',{again:[['guard','There’s one still outside. A fat one. She’s put in at Salamis, they say, and she won’t say what’s in her.'],[L,'What do they call her?'],['guard','They only said she makes a noise when you get too close.']],grain:[['guard','I hear you’ve got wheat. No, don’t say yes. I mean, don’t let me hear it again.']],silver:[['guard','What’s silver worth today? I’ve been asking everybody. It’s less than it was yesterday.']]}),{pause:1.8},['guard','And I’ve got orders to count.'],[L,'Count what?'],['guard','Mouths. In through the gate, and up on the board, every evening. I put down one more than there are. He’ll want something to eat when he gets here.'],
  ]},
  ...Object.fromEntries([['m','g-moschion'],['t','g-thallos']].map(([k,who])=>['g-table-'+k,{who:[who,'g-ampelis','myrto','mikon',L],beats:[
    {pause:2,say:'He has set the measure on the table, and the stick beside it.'},['mikon','We’ve never done that before.'],['myrto','Forty-eight in the big one. And one’s what a man eats in a day.'],['mikon','Am I a man?'],{pause:1.6},['myrto','You’re three quarters of one. Hold the bowl.',{feel:'wry'}],
    ...by('g:door',{all:[[who,'And those two?'],[L,'One, and a half.'],['g-ampelis','He doesn’t need a half.'],[L,'He does. Sit down.']],friend:[['g-ampelis','I’ve only come to say we’ve found something. Under some stairs. He likes it. He says it’s a cave.'],[L,'Sit down. It’s already poured.']],yard:[['g-ampelis','It’s still warm in there. She’s given us the thick blankets, and a lamp, and a jug.'],['mikon','Those are my blankets!'],['myrto','And tonight they’re Phanes’. Sit down, Ampelis, there’s room next to me.']]}),['mikon','There’s never been this many of us!'],[L,'I used to wish for that.',{feel:'tired'}],
    {pause:2},...(k==='t'?[['myrto','Moschion won’t be coming. I give him his by the measure, for the clay he carries, and he takes it home to his mother.']]:[]),...by('g:measure',{officer:[['myrto','That woman from the harbour’s been, the one you sat with. She’s left a bowl of barley. She says there’s no wax in it.']],quiet:[['myrto','That woman from the harbour’s been. She’s left a bowl of barley. She says it’s from her mother.']],open:[['myrto','That woman from the harbour’s been. She’s left a bowl of barley, and a lump of wax. She said you’d laugh.']]}),
    {pause:2.2,say:'He draws the stick over the top, once. What is above the rim goes back into the jar. They all watch it go.'},[who,'How many days have we got?'],[L,'I’ve counted it twice.'],[who,'And?'],{pause:2.4},[L,'It’s struck level. Eat.'],
  ]}])),
  // ---- once each, afterwards ----
  'g-say-kteson':{who:['g-kteson',L],beats:[['g-kteson','Fifty-one went up, and fifty-one are back. I’ve written it down.'],...by('g:payout',{again:[['g-kteson','And one’s gone up again. After Arktouros! With your silver in her! I’ve left a space.']],grain:[['g-kteson','You took yours in wheat, struck level. I told my wife about it.']],silver:[['g-kteson','You took yours in silver. Well, it doesn’t get mice.']]})]},
  'g-say-barber':{who:['g-meidon',L],beats:[...by('g:night',{up:[['g-meidon','I heard about the gate, everybody’s heard about the gate, I’ve had four men in here who were standing next to you. He asked who told you, and you could say. So I went out to my uncle’s grave and told him. It took quite a time. I put in the four men.']],down:[['g-meidon','You stood with that crew all night, and do you know, the next day nobody came in, not one man in the whole of Piraeus wanted a shave, so I shaved myself, and then I did the boy who sweeps, and then I just talked to the stool.']],with:[['g-meidon','That oarsman’s been in, the one you put by the fire, and he can’t remember your name, and I said I couldn’t tell him, I don’t tell news. And then I thought, that isn’t news, that’s a name! And I ran out after him, and he’d gone.']]})]},
  'g-say-chrysis':{who:['g-chrysis',L],beats:[['g-chrysis','I sell up here now. There’s nothing coming in down there, so I may as well not sell it in better company.'],...by('g:rumour',{aloud:[['g-chrysis','They still say it, when somebody comes running up with a story. Who told you? And they do your voice!']],price:[['g-chrysis','Sotades sold at two obols right up to the day. People blessed him in the street! Now he’s at six, and he doesn’t dare eat where they can see him.']],silent:[['g-chrysis','That time in the summer, when they said the ships were lost. You knew who it was, and you never told me. I’d like to have known that you knew.']]}),{pause:1.6},['g-chrysis','I’ve still got the bowl.']]},
  'g-say-guard':{who:['guard',L],beats:[...by('g:door',{all:[['guard','You’re the one with the full house. They laugh about you, up here. It’s a nice sort of laugh.']],friend:[['guard','You got that woman a place under some stairs. You went from door to door with her. My aunt was one of the doors.']],yard:[['guard','Somebody told me there’s a boy living in a kiln. I said, whose idea was that? They said, whose do you think?']]})]},
};
export const later=[
  {who:'g-kteson',scene:'g-say-kteson',after:'g-mole'},{who:'g-meidon',scene:'g-say-barber',after:'g-paralos'},{who:'g-chrysis',scene:'g-say-chrysis',after:'g-paralos'},{who:'guard',scene:'g-say-guard',after:'g-home'},
];

export const evidence={
  'g-ship':{title:'A share in a ship',known:[
    ['Silver lent on a ship','When Diodotos went to the war about 409 he had more than seven talents out in loans on ships. The full text of such a contract survives from the next century: the route, 225 on every thousand, 300 for a late start, witnesses, and nothing owed if the ship is lost.','Lysias 32.6; Demosthenes 35.10–13 (later evidence)'],
    ['Cakes with lights','On the sixteenth of Mounichion Artemis received round cakes with little torches set about them, and took them to the crossroads too. Philochoros gives a reason for their name, which means lit on both sides: on that day the moon was going down in the west when the sun came up. It is an ancient guess. The ring of little torches may be reason enough.','Philochoros, in Athenaios 14.53, 645a; Plutarch, On the Glory of the Athenians 7, 349f'],
  ],ours:'That the cakes are sold at dusk on the quay, while the full moon comes up, is ours: Philochoros speaks of the morning. Nauson, Archias and the trick in the fourth sentence. That a share could be paid for by pitching a seam is our idea.'},
  'g-short':{title:'The bottom of the measure',known:[
    ['A day’s grain','One choinix of wheat was a man’s food for a day, and forty-eight made a medimnos.','Herodotos 7.187; Thucydides 4.16'],
    ['Wardens of the grain','Officers watched over the price of grain, the price of bread and the weight of loaves, and others over the measures.','Aristotle, Constitution of the Athenians 51 (later evidence); Lysias 22'],
  ],ours:'Everybody here, and the wax. The size of the fine is a guess. Public measures of bronze and clay have been found in the Agora; whether they all stood there in 405 is not certain.'},
  'g-bench':{title:'When it’s my turn',known:[
    ['What a rower brought','Every man carried his oar, his cushion and the leather loop for the oar.','Thucydides 2.93'],
    ['The last fleet','At the end the Athenians had 180 ships at the Hellespont. The year before, they had already called everybody of age, free and slave.','Xenophon, Hellenika 2.1.20 and 1.6.24'],
    ['Witnesses, not papers','A man who said that he was a Plataian had to find people who knew him.','Lysias 23'],
  ],ours:'Thallos, the cup, the cushion, and that the lists were read in this way.'},
  'g-rumour':{title:'Who told you?',known:[
    ['The barber who knew too much','In 413 a barber in Piraeus heard of the disaster in Sicily from a stranger, and ran to the city with it. He could not say who had told him, and was tortured until the messengers came.','Plutarch, Nikias 30'],
    ['Bad news and good prices','Grain dealers were accused in court of making up disasters: ships lost in the Pontos, harbours closed, a truce about to be broken.','Lysias 22.14 (386 BCE, later evidence)'],
  ],ours:'Sotades, the new belt, and the barber’s nephew. The story of the barber is told five hundred years later, and may have grown.'},
  'g-mole':{title:'A lamp on the mole',known:[
    ['The open beach','The fleet lay at Aigospotamoi, opposite Lampsakos, with no harbour and no town. It fetched its food from Sestos, about fifteen stades away. Alkibiades told the generals to move, and was sent off.','Xenophon, Hellenika 2.1.21–26'],
    ['Four days running','Each morning the Athenians rowed out and offered battle, and each afternoon they went ashore and scattered.','Xenophon, Hellenika 2.1.22–24, 27'],
  ],ours:'The lamp. That ships were lit in like this is likely, but nobody describes it. The onion is ours too.'},
  'g-paralos':{title:'The night the Paralos came in',known:[
    ['The crying','The Paralos came in at night. The news was told, and the wailing ran from Piraeus along the Long Walls to the city, one man passing it to the next. Nobody slept. They mourned the lost, and still more themselves: they thought of what they had done to the Melians and others.','Xenophon, Hellenika 2.2.3'],
    ['The next day','The Assembly decided to block the harbours except one, to repair the walls and to set guards.','Xenophon, Hellenika 2.2.4'],
    ['People between the walls','When the country moved into the city many settled along the Long Walls and in the towers.','Thucydides 2.17'],
  ],ours:'Where Lykos was, and whom he met. The date in Boedromion is a guess: the battle was at the end of summer, and we do not know the day. The names of the ships are good Athenian names for ships, but not a list of those that were lost.'},
  'g-home':{title:'Who comes to it',known:[
    ['Sent home to be hungry','Lysandros sent every Athenian he found to Athens, and gave them safe passage nowhere else. He knew that the more people were in the city, the sooner the food would run out.','Xenophon, Hellenika 2.2.2; Plutarch, Lysandros 13–14'],
    ['A hundred and fifty ships','He then anchored before Piraeus with 150 ships and kept the merchantmen out.','Xenophon, Hellenika 2.2.9'],
  ],ours:'Who knocked. Of the men taken with the ships many were put to death; those who reached Sestos were let go later under a truce, and we have sent this one home with them. That huts were pulled down for stones is likely, and not recorded.'},
};
export const lessons={
  'g-hull':{title:'Silver on the water',text:'Whoever lent on a ship carried the danger. If she came home he got his silver and a fifth or a quarter more. If she was lost, nothing was owed. That is why it cost so much, and why people listened to every sentence.',source:'Lysias 32.6; Demosthenes 35.10–13 (later evidence)',sure:'attested'},
  'g-cakes':{title:'Lit all the way round',text:'At the Mounichia they brought Artemis round cakes set with little torches. They were called lit on both sides. An ancient writer guessed why: early on that day the full moon was still setting when the sun came up. Perhaps it was only the torches.',source:'Philochoros, FGrH 328 F 86, in Athenaios 14, 645a',sure:'attested'},
  'g-choinix':{title:'A man’s day',text:'One choinix, a good litre of grain, was one man’s food for one day. Forty-eight of them made a medimnos. A mean man struck it off level, and hard. Whoever wanted to know how long a jar would last had only to divide.',source:'Herodotos 7.187; Thucydides 4.16; Theophrastos, Characters 30.11',sure:'attested'},
  'g-sworn':{title:'Two lists',text:'Citizens, resident foreigners and hired men rowed side by side, and so did slaves when it was bad enough. Which list a man was on depended on who would swear for him.',source:'IG I³ 1032; Lysias 23',sure:'inferred'},
  'g-kit':{title:'Oar, cushion, loop',text:'A rower’s own things: a cushion, because he slides, and a leather loop that holds the oar to its pin. In 429 whole crews carried theirs across the Isthmos on foot.',source:'Thucydides 2.93; Aristophanes, Knights 785',sure:'attested'},
  'g-told':{title:'Who told you?',text:'News had no paper. It was worth as much as the man who brought it, and whoever could not say from whom he had it was in danger. Say first who saw it. Then say what.',source:'Plutarch, Nikias 30; Lysias 22.14',sure:'attested'},
  'g-beach':{title:'No harbour, no market',text:'A warship carried hardly any food or water, and nobody slept on board. Twice a day her two hundred men had to eat on land. A fleet without a market nearby was a crowd walking about in search of bread.',source:'Xenophon, Hellenika 2.1.25–27; Thucydides 4.26',sure:'inferred'},
  'g-crying':{title:'From mouth to mouth',text:'Forty stades of wall, about seven kilometres, and people lived all along it. The news of the lost fleet needed no messenger. It was passed up the road by those who heard it.',source:'Xenophon, Hellenika 2.2.3; Thucydides 2.13, 2.17',sure:'attested'},
  'g-mouths':{title:'Sent home to dinner',text:'Lysandros let the garrisons and settlers go, on one condition: to Athens, and nowhere else. A full city starves sooner than an empty one.',source:'Xenophon, Hellenika 2.2.2',sure:'attested'},
  'g-block':{title:'One way in',text:'Piraeus had three harbours. After the news two of them were blocked, and the third was kept open for the grain. It was the only door the city had left.',source:'Xenophon, Hellenika 2.2.4',sure:'inferred'},
};
