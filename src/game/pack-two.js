// Book two of the main story: "The House Next Door".
// A wall falls down, a fire goes out, and somebody asks whose man he is.
//
// Seven missions, Maimakterion to Poseideon. They begin by themselves, one
// after another, once "The empty bier" is over and their day has come. They
// use the house (home:*) when there is one and get by when there is none.
// The flags, the people and what later books may call back are listed in
// docs/life/CALLBACKS-TWO-THREE.md. The court (src/life/court/) sets
// b2:table, b2:verdict, b2:votes and b2:said; everything else is chosen here.
//
// The people and the words are invented. What is known stands in `evidence`
// and `lessons`, after docs/life/HISTORY.md. Nothing is quoted.
import {homeAt,homeYaw} from '../world/home-site.js';
import {mouth} from './story-kiln.js';
import {court,courtYaw} from '../life/court/place.js';
import {keepsakes} from '../life/works-art/bag.js';
const p=(x,z)=>homeAt(x,z).map(v=>Math.round(v*10)/10),c=(u,v)=>court(u,v).map(x=>Math.round(x*10)/10);
export const spots={
  heap:p(6.2,1.5),myrto:p(7.4,1.3),smikythion:p(4.4,1.5),mikon:p(8.6,2.0),passer:p(2.0,2.6),door:p(6.0,2.2),second:p(3.6,2.9),
  krates:[-610.2,-769.3],hire:[-690,-800],philinna:[-397.4,-519.6],coal:[-399,-522],corner:[-483,-588],scrawl:p(6.9,.9),wall:p(6.6,2.1),kiln:mouth.stand,knock:p(0,1.55),behind:p(1.15,2.3),step:p(-1.15,1.75),yard:p(.35,-2.9),
  board:[-374,-289.8],cheese:[-331,-424],karion:[-333.4,-425.4],simias:[-7.5,-55.5],clerk:[-418.5,-392.5],moschion:p(-15,1.7),
  phanias:[-361,-533],table:[-359,-531],timokles:[-363.2,-531.4],
  gate:c(9,17),stand:c(6.95,9.75),clerkSeat:c(9.4,13.72),foe:c(10.9,9.75),after:c(8.4,16.8),
  spring:[-176,-74.5],fire:[-62,-39],guard:[-64.5,-37],treasurer:[-60,-36.4],down:[-78,-34],west:[-51.4,-44.7],dawn:[-60,-33],
};
const S=spots,in_=homeYaw(Math.PI),out=homeYaw(0),up=homeYaw(Math.PI/2),down=homeYaw(-Math.PI/2);
const TO_KILN=[-645.6,-818.1,Math.atan2(-645.6-mouth.at[0],-818.1-mouth.at[1]),0];
const day=(m,d)=>({day:[m,d]});

export const people={
  timokles:{name:'Timokles',called:'the man who remembers for money',who:{seed:3109,sex:'men',age:'adult',head:'C',dress:'himation',cloth:0xe6dcc0,border:0x3c5a52,pattern:2,shod:true,tall:.95}},
  'b2-witness':{name:'His witness',called:'one of his two witnesses',who:{seed:3119,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0x7a6a55,border:0x3a322a,pattern:0,shod:true,tall:1.05}},
  'krates-b2':{name:'Krates',called:'the potter from uphill',who:{seed:3187,sex:'men',age:'adult',head:'B',dress:'tunic',cloth:0xa4683f,border:0x4a2f22,pattern:0,shod:false,tall:1.02}},
  'karion-b2':{name:'Karion, who sells sponges',called:'a man who rowed',who:{seed:3121,sex:'men',age:'adult',head:'B',dress:'tunic',cloth:0x8a7a4e,border:0x4e4632,pattern:0,shod:false,tall:.98}},
  phanias:{name:'Phanias, who tunes harps',called:'the arbitrator',who:{seed:3137,sex:'men',age:'elder',head:'A',dress:'himation',cloth:0x56707c,border:0xe8dcc0,pattern:3,shod:true,tall:.99}},
  'b2-clerk':{name:'The clerk of the court',called:'the clerk with a cold',who:{seed:3163,sex:'men',age:'adult',head:'C',dress:'himation',cloth:0xb7a888,border:0x6b3b32,pattern:1,shod:true,tall:.97}},
  'b2-guard':{name:'The woman who keeps the key',called:'the priestess’s helper',who:{seed:3167,sex:'women',age:'adult',cloth:0xe9e2d0,border:0x7a2f3c,cap:true,tall:.99}},
  'b2-treasurer':{name:'A treasurer of the goddess',called:'a man in one sandal',who:{seed:3181,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0xeee6d2,border:0x2f425f,pattern:3,shod:true,tall:1.01}},
};
export const things={
  b2coal:{name:'A pot of live coals',text:'Under ash, with a lid. It ticks.'},
  b2list:{name:'A copied line from the ship’s list',text:'“Lykos, of Kleomedes.” Somebody wrote it down before the ship went out. Nobody struck it through.'},
  b2box:{name:'A box of tablets',text:'What the city has borrowed from the goddess, in very small letters.'},
  b2cloth:{name:'A folded cloth',text:'Saffron and dark blue. Two girls and a great many women had nine months’ work in it.'},
};
export const drawings=keepsakes('b2coal','b2list','b2box','b2cloth');

export const quests=[
 {id:'b2-wall',sky:'after',title:'What fell down',tale:'A storm in the month of storms, and the yard wall is lying in the street.',needs:['bier'],when:day('Maimakterion',12),
  open:[{text:'In Maimakterion it rains sideways. The month is named after the god who does it.'},{title:'The House Next Door',small:'Book two',foot:'Athens · Maimakterion, winter'}],steps:[
  {id:'heap',do:'talk',scene:'b2-heap',at:S.heap,hail:5,task:'See what has happened at Myrto’s',where:'In the potters’ street, between her door and the next plot. It is lying in the road.'},
  {id:'ask',do:'choose',key:'b2:hands',at:S.krates,options:[{value:'krates',at:S.krates,prompt:'Ask Krates and his men'},{value:'gate',at:S.hire,prompt:'Ask the men who wait for work'}],task:'Fetch hands before it rains again',where:'Krates has a workshop at the high end of the lane. Or there are the men who wait outside the big gate for somebody to hire them.'},
  {id:'chain',do:'work',work:'Chain',with:{kind:'brick'},need:.25,at:S.heap,prompt:'Stand in the line',again:'The bricks are coming down the street again. “From the hips”, says Smikythion, who is sitting.',task:'Stand in the line and pass the bricks',where:'At the heap. Everybody has an opinion.',lesson:'b2-hand',reward:{name:{potters:6}}},
  {id:'soup',do:'talk',scene:'b2-soup',at:S.heap,hour:17.2,meanwhile:'By the time the last brick was in, the light had gone yellow.',task:'Eat what there is',where:'On the new wall, with everybody else.',note:'A man in a clean cloak was counting the people on the wall. He was not counting them to be polite.'},
 ]},

 {id:'b2-fire',sky:'blow',title:'Fire from a neighbour',tale:'The rain has come in through the kiln roof, and there is not a warm coal in the house.',needs:['b2-wall'],when:day('Maimakterion',18),steps:[
  {id:'cold',do:'talk',scene:'b2-cold',at:S.myrto,task:'Find out why there is no smoke',where:'At Myrto’s door. Every other roof in the street has some.'},
  {id:'askS',do:'talk',scene:'b2-coal-s',only:{'b2:coal':'smikythion'},at:S.smikythion,gives:'b2coal',task:'Ask Smikythion for fire',where:'The man in the red cloak, on the other side of the plot. You could be there and back before she has swept.'},
  {id:'askP',do:'talk',scene:'b2-coal-p',only:{'b2:coal':'philinna'},at:S.philinna,gives:'b2coal',task:'Ask Philinna for fire',where:'By the Herms, at the corner of the Agora. She keeps a pan of coals under the table for her feet.'},
  {id:'walk',do:'go',r:4.2,at:S.myrto,hour:18.2,late:true,only:{'b2:coal':'philinna'},there:[...S.corner,.785,0],hearth:[...S.corner,.785,0],meanwhile:'She had eleven ribbons to finish first. They were lighting the lamps when she walked with him as far as the corner, on the side of the wind.',again:'It was grey right through. He went all the way back. Philinna filled the pot once more and said nothing, loudly.',task:'Carry the fire up the great street',where:'To Myrto’s door. You can’t run with it. When the wind comes out of a lane, turn your back to it.',leap:{to:TO_KILN,hour:18.4,late:true,card:'She was not at the hearth. She had gone out to the kiln while the gate was open, and lay on her stomach before it, laying straw.'},lesson:'b2-ember'},
  {id:'walkS',do:'go',r:4.2,at:S.kiln,only:{'b2:coal':'smikythion'},hearth:[...S.second,homeYaw(-1.2),0],again:'“Out already?” says Smikythion. He has been watching from his door, with the tongs. He fills it again.',night:'“They’ve shut the gate”, said Smikythion. He kept the coals warm for him until it was light.',task:'Carry the fire out to the kiln',where:'Out by the gate, to Myrto’s yard. You can’t run with it. When the wind comes, turn your back to it.',leap:{to:TO_KILN,hour:18.4,late:true,card:'The straw was wet as well. They dried it handful by handful, on the neighbour’s kiln, and it got dark over it.'},lesson:'b2-ember'},
  {id:'light',do:'talk',scene:'b2-light',at:S.kiln,hail:6,hour:18.4,late:true,takes:'b2coal',task:'Bring the fire to Myrto',where:'At the mouth of her kiln, with straw.',reward:{name:{gods:3}}},
  {id:'scrawl',do:'find',thing:'b2-scrawl',work:'Scrawl',at:S.scrawl,hour:7.6,there:[...S.wall,homeYaw(0),.02],meanwhile:'They sat with it until they were sure of it. When they came in by the gate, it was morning.',prompt:'Read what somebody has written',task:'Look at the wall next door',where:'Beside the gate of the next plot, on the plaster. Mikon says it was not there the day before.',note:'Charcoal, in a good hand: “Lykos. Whose?” He wiped it off with his sleeve. It was still on the sleeve in spring.'},
 ]},

 {id:'b2-claim',title:'Whose man are you',tale:'A man in a clean cloak has been asking the neighbours for a name.',needs:['b2-fire'],when:day('Maimakterion',24),steps:[
  {id:'knock',do:'talk',scene:'b2-knock',at:S.knock,hail:2.9,hour:16.8,there:[...S.yard,homeYaw(Math.PI),0],sound:'knock',meanwhile:'Nobody came all day. Towards evening he was in the yard next door, moving stones from one side to the other. Then somebody knocked.',task:'See who is at the gate',where:'At the front, in the potters’ street.'},
  {id:'juror',do:'talk',scene:'b2-juror',at:S.smikythion,task:'Ask Smikythion what a summons is',where:'He has sat in the courts for nineteen years. He says it is for the three obols.',lesson:'b2-summons'},
  {id:'board',do:'find',thing:'b2-board',at:S.board,prompt:'Read the whitened board',task:'Read what he has written down against you',where:'Where the lawsuits are put up, at the south-west corner of the square. White boards, black letters.',note:'“Timokles, for the heirs of Kleomedes, against Lykos, who rowed: a slave’s hire for three months, 54 drachmas.” Next to it somebody was suing for a goose.'},
 ]},

 {id:'b2-bench',title:'People who were there',tale:'There is no paper that says who he is. There are only people.',needs:['b2-claim'],when:day('Maimakterion',30),steps:[
  {id:'cheese',do:'talk',scene:'b2-cheese',at:S.karion,task:'Go to the fresh cheese on the last day of the month',where:'In the square, near the fish. The men who were written down as Plataians have begun to meet there.',lesson:'b2-plataians'},
  {id:'owner',do:'talk',scene:'b2-owner',at:S.simias,task:'Ask Simias for the thing he least wants to say',where:'On the Acropolis, at the new temple. He owned a man who rowed.'},
  {id:'list',do:'talk',scene:'b2-list',at:S.clerk,gives:'b2list',task:'Ask to see the ship’s list',where:'The dockyard’s clerk has been sent up to the Council house with his baskets.'},
  {id:'oar',do:'talk',scene:'b2-oar',at:S.moschion,task:'Find somebody who heard your oar',where:'Moschion had the bench behind yours. He carries clay up the potters’ street these days.',note:'That made four. None of them would have chosen each other.'},
 ],reward:{name:{harbour:6,stone:3}}},

 {id:'b2-table',title:'A man who tunes harps',tale:'Before a court, one sits down with somebody whom both can stand.',needs:['b2-bench'],when:day('Poseideon',6),steps:[
  {id:'sit',do:'talk',scene:'b2-sit',at:S.table,task:'Meet Timokles before the arbitrator',where:'In front of the Painted Stoa. Look for a man with his ear against something.',lesson:'b2-arbiter'},
  {id:'words',do:'work',work:'Court',with:{case:'table'},need:0,at:S.table,prompt:'Sit down across from him',again:'Phanias waits with his hands on his knees. He has all morning.',task:'Say it to Phanias',where:'Three questions. He taps when he does not believe it.'},
  {id:'half',do:'talk',scene:'b2-half',at:S.table,task:'Hear what Phanias makes of it',where:'He is winding the string back on.',note:'So it would be the court. Two hundred and one men, and the pigeons.'},
 ]},

 {id:'b2-court',title:'Six minutes of water',tale:'Two hundred and one men, two jars, and as long as it takes one to run into the other.',needs:['b2-table'],when:day('Poseideon',12),steps:[
  {id:'cloak',do:'talk',scene:'b2-cloak',at:S.myrto,hour:8,meanwhile:'He had not slept much. At first light she was already on the step.',task:'Go past Myrto’s before you go',where:'She has washed the step again.'},
  {id:'gate',do:'go',at:S.gate,r:3.5,task:'Go down to the court',where:'The walled yard at the north-east corner of the square. One hears it before one sees it.'},
  {id:'trial',do:'work',work:'Court',with:{case:'court'},need:0,at:S.stand,reach:4,prompt:'Step up on the stone',again:'The herald calls the case again. It is still yours.',task:'Speak for yourself',where:'The left-hand stone, in front of the benches. The other one is his.',lesson:'b2-water'},
  {id:'won',do:'talk',scene:'b2-won',only:{'b2:verdict':'won'},at:S.after,task:'Come out',where:'Through the gate. They are all standing there.',reward:{name:{potters:12,harbour:10,market:6},skill:{word:2}},note:'He had thought that it would feel like landing. It felt like being hungry.'},
  {id:'lost',do:'talk',scene:'b2-lost',only:{'b2:verdict':'lost'},at:S.after,task:'Come out',where:'Through the gate. They are all standing there.',reward:{name:{potters:14,harbour:6},skill:{word:1}},note:'Two hundred and one men had weighed him. Then a street did it again, and got a different sum.'},
 ]},

 {id:'b2-temple',sky:'gale',title:'The old temple',tale:'Something is burning on the rock.',needs:['b2-court'],when:day('Poseideon',24),steps:[
  {id:'wake',do:'talk',scene:'b2-wake',at:S.myrto,hail:8,jump:{to:[...p(5.4,2.6),homeYaw(-.99),0],hour:1.6,card:'He dreamt that somebody was hammering planks on to a ship. Then he was awake, and it was the gate.'},task:'Find out who is hammering',where:'In the street. The sky over the roofs is the wrong colour.'},
  {id:'door1',do:'find',thing:'b2-door1',at:S.smikythion,prompt:'Hammer on Smikythion’s door',task:'Wake the street',where:'Smikythion first. He is nearest, and he is the loudest.',note:'“Which wall?” shouted Smikythion, before he had the door open.'},
  {id:'door2',do:'find',thing:'b2-door2',at:S.krates,prompt:'Hammer on Krates’ door',task:'Wake Krates, who has buckets',where:'At the high end of the lane.',note:'He came out with nine buckets on a pole. He had been awake since the first shout, and had counted them.'},
  {id:'spring',do:'work',work:'Chain',with:{kind:'water'},need:.2,at:S.spring,reach:6,jump:{to:[-181,-69,-.8,.02],hour:2.2,card:'Afterwards nobody remembered the road. Only that all of them had been running, and that nobody had said a word.'},prompt:'Take a place in the line',again:'“Again!” The bucket is already there. It is always already there.',task:'Get into the line below the gate',where:'Hand to hand from the Klepsydra, up the ramp. You have done this before, with bricks.',lesson:'b2-spring'},
  {id:'up',do:'go',at:S.fire,r:7,task:'Follow the buckets up',where:'Through the great gate and past the bronze Athena. Then you will see it.'},
  {id:'who',do:'talk',scene:'b2-inside',at:S.fire,task:'Ask what is still inside',where:'The two people who are shouting at each other.'},
  {id:'inC',do:'find',thing:'b2-west',only:{'b2:save':'cloth'},gives:'b2cloth',at:S.west,prompt:'Reach in for the cloth',task:'Get the cloth from beside the west door',where:'The low door on this side. Along the wall, on the left.',note:'It was not dark in there. That was the worst of it.'},
  {id:'inB',do:'find',thing:'b2-west',only:{'b2:save':'boxes'},gives:'b2box',at:S.west,prompt:'Drag the boxes out',task:'Get the boxes from beside the west door',where:'The low door on this side. Along the wall, on the right.',note:'It was not dark in there. That was the worst of it.'},
  {id:'cloth',do:'carry',thing:'b2-down',only:{'b2:save':'cloth'},at:S.down,prompt:'Lay it down',task:'Carry the cloth out of the smoke',where:'Back towards the bronze Athena, out of the wind.',item:'b2cloth',takes:'b2cloth',note:'It weighed as much as a child. He carried it like one.'},
  {id:'boxes',do:'carry',thing:'b2-down',only:{'b2:save':'boxes'},at:S.down,prompt:'Set it down',task:'Carry the boxes out of the smoke',where:'Back towards the bronze Athena, out of the wind.',item:'b2box',takes:'b2box',note:'It is not often that one runs out of a fire with eight hundred talents of debt.'},
  {id:'wind',do:'talk',scene:'b2-wind',at:S.fire,task:'Look at the sparks',where:'They were going over the wall. Now they are not.'},
  {id:'last',do:'work',work:'Chain',with:{kind:'fire'},need:.15,at:S.fire,reach:9,prompt:'Take the front of the line',again:'Somebody has pulled him back by the belt. He goes forward again.',task:'Hold the front of the line',where:'The last pair of hands before the fire. Watch your feet.',lesson:'b2-burnt',reward:{name:{gods:10,stone:8,potters:6}}},
  {id:'dawn',do:'talk',scene:'b2-dawn',at:S.dawn,hour:6.6,sky:'dawnrain',meanwhile:'Towards morning it began to rain. Everybody looked up at it. Nobody said thank you.',task:'Sit down with the others',where:'On the old foundations. They are warm.'},
 ],close:[{text:'The roof was gone, and the west end was black. The new temple beside it had a scorched corner, and stood.'},{text:'They counted the buckets. There was one more than there had been.'}]},
];

// ---- who stands where ----
const at=(quest,a,b,list)=>list.map(([id,at,yaw,clip='idle',more])=>({id,at,yaw,clip,with:[quest,a,b],...more}));
const toFire=(x,z)=>Math.atan2(-46-x,-47-z),stick={things:['staff']};
export const cast=[
  ...at('b2-wall','heap','soup',[['myrto',S.myrto,down,'hip'],['smikythion',S.smikythion,up,'lean',stick]]),
  ...at('b2-wall','soup','soup',[['krates-b2',S.second,in_,'idle',{only:{'b2:hands':'krates'}}],['timokles',S.passer,in_,'idle']]),
  ...at('b2-fire','cold','walkS',[['myrto',S.myrto,out,'hip'],['smikythion',S.smikythion,out,'lean',stick]]),
  ...at('b2-fire','walkS','light',[['myrto',mouth.myrto.slice(0,2),mouth.myrto[2],'idle',{only:{'b2:coal':'smikythion'}}]]),
  ...at('b2-fire','light','light',[['myrto',mouth.myrto.slice(0,2),mouth.myrto[2],'idle'],['mikon',mouth.mikon.slice(0,2),mouth.mikon[2],'idle']]),
  ...at('b2-fire','askP','walk',[['philinna',S.philinna,-.9,'hip']]),
  ...at('b2-claim','knock','knock',[['timokles',S.knock,in_,'idle'],['b2-witness',S.behind,in_,'folded'],['myrto',S.step,up,'folded']]),
  ...at('b2-claim','juror','juror',[['smikythion',S.smikythion,out,'lean',stick]]),
  ...at('b2-bench','cheese','cheese',[['karion-b2',S.karion,.9,'folded']]),
  ...at('b2-bench','owner','owner',[['simias',S.simias,2.6,'idle']]),
  ...at('b2-bench','list','list',[['clerk',S.clerk,.8,'write']]),
  ...at('b2-bench','oar','oar',[['moschion',S.moschion,up,'idle']]),
  ...at('b2-table','sit','half',[['phanias',S.phanias,.6,'idle'],['timokles',S.timokles,1.2,'folded']]),
  ...at('b2-court','cloak','gate',[['myrto',S.myrto,out,'hip']]),
  ...at('b2-court','gate','trial',[['timokles',S.foe,courtYaw+Math.PI,'idle'],['b2-clerk',S.clerkSeat,courtYaw+Math.PI,'write']]),
  ...at('b2-court','won','lost',[['smikythion',c(10,17.3),courtYaw+Math.PI,'lean',stick],['phanias',c(6.1,17.2),courtYaw+1.9,'idle'],['myrto',c(7.3,17.5),courtYaw+2.6,'hip']]),
  ...at('b2-temple','wake','door2',[['myrto',S.myrto,out,'idle'],['mikon',S.mikon,out,'idle']]),
  ...at('b2-temple','up','last',[['b2-guard',S.guard,toFire(...S.guard),'idle'],['b2-treasurer',S.treasurer,-1.9,'talk'],['timokles',[-66.5,-41],toFire(-66.5,-41),'idle']]),
  ...at('b2-temple','dawn','dawn',[['simias',[-57.6,-33.3],-1.9,'idle'],['timokles',[-61.8,-31],2.5,'idle'],['b2-guard',[-58.2,-35.6],-.9,'folded']]),
  {id:'smikythion',at:p(-2.1,1.1),yaw:up,clip:'lean',things:['staff'],after:'b2-court'},
  {id:'phanias',at:S.phanias,yaw:.6,clip:'idle',after:'b2-court'},
  {id:'karion-b2',at:S.karion,yaw:.9,clip:'idle',after:'b2-bench'},
];

export const scenes={
// ---- What fell down ----
'b2-heap':{who:['myrto','lykos','smikythion'],beats:[
  {pause:2.4,shot:'wide',say:'Between Myrto’s yard and the next plot there used to be a wall. It has lain down in the street like a dog.'},
  ['myrto','It held for forty years. It fell between two sneezes.'],
  ['smikythion','I said it would. I said it in the year of the plague.',{shot:'smikythion'}],
  ['lykos','What did you say?'],
  ['smikythion','That it would fall down.'],{pause:1.6},
  ['myrto','I’ve got ninety cups drying behind that, and now I’ve got ninety cups drying in the street. It goes up today.',{feel:'tired'}],
  ['myrto','The question is, how. As it was, or with a gap.'],
  ['lykos','A gap for what?'],
  ['myrto','For going through. You’re forever climbing over it. So is the boy, so is the cat.',{feel:'wry'}],
  ['smikythion','A door between two houses. That’s how it begins.',{feel:'stern'}],
  {choose:'b2:gap',options:[
    {say:'Leave a gap. I’ll find a door for it.',value:'door',then:[['myrto','It needn’t be a good one.'],['smikythion','And who bolts it? From which side?'],{pause:1.8},['myrto','Nobody’s thought of that, have they. We’ll have to not bolt it.']]},
    {say:'Build it shut. You need a wall to lean things on.',value:'wall',then:[['myrto','That’s true. That’s the first sensible thing anybody has said about it.'],{pause:1.4},['myrto','You’ll come round by the front, then.'],['lykos','I always come round by the front.']]},
  ]},
  ['myrto','Two of us can’t do it before the rain. Krates has four men, and he’ll want to be asked. Or there’s always somebody waiting at the gate who’ll do it for soup.'],
]},
'b2-soup':{who:['myrto','lykos','smikythion','timokles'],beats:[
  {pause:2.6,shot:'wide',say:'Eleven people are sitting on a wall that was not there this morning. It is still wet, and so are they.'},
  {if:{'b2:hands':'krates'},then:[['smikythion','Krates says that his end is straighter.',{shot:'smikythion'}],['myrto','Krates’ end is downhill.']],
    else:[['myrto','The tall one from the gate hasn’t said a word all day. He’s eaten for three.'],['smikythion','He’s built for four. I counted.',{shot:'smikythion'}]]},
  {if:{'b2:gap':'door'},then:[['smikythion','It’s a good wall. Except for the hole.',{shot:'smikythion',feel:'wry'}],['myrto','The hole is the best part of it.']],else:[['smikythion','Now that’s a wall. You could have an argument with that.',{shot:'smikythion'}]]},
  ['lykos','I never built one that stayed mine. We built them on the quay, for other people. In the evening they sent us home.'],
  ['myrto','Where was home?'],{pause:2.2,shot:'lykos'},['lykos','The other side of the quay.'],
  {pause:2,shot:'timokles',say:'A man in a clean cloak has stopped in the road. He is smiling, and his lips are moving.'},
  ['timokles','What a pleasant sight. And which of you is the master of the house?',{shot:'timokles'}],
  ['myrto','I am.',{shot:'myrto',feel:'stern'}],
  ['timokles','Of course. And he?'],['lykos','I’m from next door.'],
  ['timokles','Next door. Lykos, isn’t it. And your father’s name?',{shot:'timokles'}],{pause:2.4,shot:'two',say:'Somebody puts down a spoon.'},
  ['smikythion','His supper’s getting cold.',{shot:'smikythion',feel:'stern'}],
  ['timokles','Forgive me. I’ve a memory for names. When one is missing it itches.'],
]},
// ---- Fire from a neighbour ----
'b2-cold':{who:['myrto','lykos'],beats:[
  ['myrto','Don’t come in. There’s nothing to come in to.',{feel:'tired'}],
  ['lykos','What happened?'],
  ['myrto','The rain found the place where the kiln roof meets the wall. It went down the flue, through the kiln, along the floor and into the hearth. As if somebody had told it the way.'],
  ['lykos','All of it?'],['myrto','I came into this house behind my mother’s torch. It’s been the same fire ever since.'],{pause:2.6,shot:'myrto'},
  ['myrto','Well. One asks a neighbour.'],
  {choose:'b2:coal',options:[
    {say:'I’ll ask Smikythion. It’s thirty steps.',value:'smikythion',then:[['myrto','He’ll tell everybody.'],['lykos','What will he tell them?'],['myrto','That you came and asked him. He’ll be unbearable. Go on.',{feel:'wry'}]]},
    {say:'I’ll ask Philinna. She’ll laugh, and then she’ll give me some.',value:'philinna',then:[['myrto','That’s right down at the square. In this wind.'],['lykos','She keeps a pan under the table.'],['myrto','I know she does. She’s had it since the winter that both our boys had coughs.']]},
  ]},
  ['myrto','Take the lid. And don’t let anybody tell you that they’ve none to spare. A house that won’t give fire is a house one doesn’t greet.'],
]},
'b2-coal-s':{who:['smikythion','lykos'],beats:[
  ['smikythion','Yes?'],['lykos','Myrto’s fire is out. I’ve come to ask for some.'],{pause:2.2,say:'He looks at the pot, and at the man behind it.'},
  ['smikythion','You’ve come to me.'],['lykos','You’re the neighbour.'],
  ['smikythion','Forty years I’ve lived here, and the last one who asked me for fire was Philon, and he only wanted to see whether I had any.'],
  {if:{'home:claim':['bench','pride']},then:[['smikythion','I told you that you couldn’t buy that ground.'],['lykos','You did.'],['smikythion','I tell everybody that. It keeps the street quiet.',{feel:'wry'}]]},
  ['smikythion','Hold it lower. The wind takes it from the top.'],{pause:1.6},
  ['smikythion','You can’t say no to it, you know. They curse people for that, at the holy ploughing. Out loud, with the oxen listening. Fire, water, and showing the way.'],
  ['lykos','Would you have said no?'],['smikythion','I’d have said, wipe your feet.'],
]},
'b2-coal-p':{who:['philinna','lykos'],beats:[
  ['philinna','No.'],['lykos','I haven’t said anything.'],['philinna','You’ve got a pot and a face like that. Hers has gone out.',{feel:'wry'}],
  ['lykos','The rain got in.'],['philinna','Nineteen years I’ve told her about that roof.'],{pause:1.6},
  ['philinna','Here. Not that one, that’s the one I’m fond of. These. Ash on top, like a blanket.'],
  ['philinna','When Timon had his cough she came at midnight with a pot of coals, through the snow. I said, you’re mad. She said, it’s only fire, I’ve got more at home.',{feel:'sad'}],
  {pause:2.4,shot:'philinna'},['philinna','So tell her that she’s had it back.'],
  ['philinna','And walk like a man with a full cup. Not like a man with a letter.'],
]},
'b2-light':{who:['myrto','lykos','mikon'],marks:{lykos:mouth.lykos,myrto:mouth.myrto,mikon:mouth.mikon},beats:[
  {pause:2,fire:1,shot:'wide',say:'Straw, then twigs, then the coals, and then for some time nothing.'},
  ['mikon','Is it dead?'],['myrto','It’s thinking.'],{pause:2.6,fire:2,shot:'wide',say:'It decides.'},
  {if:{'b2:coal':'smikythion'},then:[['myrto','So now Smikythion’s fire is boiling my beans. I’ll be greeting him until I die.'],['lykos','He told me to hold it lower.'],['myrto','He would. Was he right?'],['lykos','He was right.'],['myrto','Don’t tell him.']],
    else:[['myrto','What did she say?'],['lykos','That you’ve had it back.'],{pause:2.6,shot:'myrto'},['myrto','There wasn’t any snow. It was hail. She always makes it nicer.',{feel:'warm'}]]},
  {if:{'home:rite':['both','words']},then:[['mikon','They poured figs on me at his. I’ve still got one.']],else:[['mikon','Does it know me? I slept next to the other one.'],['myrto','Put a stick on it. There. Now it’s met you.']]},
  {pause:1.6},['mikon','There’s something on the wall next door, by the gate. It wasn’t there this morning. I can read the first word.'],
  ['lykos','What’s the first word?'],['mikon','You.'],
]},
// ---- Whose man are you ----
'b2-knock':{who:['timokles','lykos','myrto','b2-witness'],beats:[
  ['timokles','He answers it himself. Good. I dislike shouting through wood.'],
  ['lykos','You were here when we built the wall.'],['timokles','I was. I’ve thought about you since.',{feel:'warm'}],
  ['timokles','There was a man called Kleomedes, of Kollytos. He had a small house and nine slaves, and he hired them out, to the quay, to the mines, to the ships. He died in the autumn, poor man, of a pear. He left a widow, a nephew, and a list.'],
  {pause:2,shot:'lykos'},['timokles','You’re the fourth name on it.'],
  ['lykos','I rowed at Arginousai. All of us who rowed were freed.'],
  ['timokles','So one hears. By whom? Was it Kleomedes who said so? In front of anybody? Because if it wasn’t, then somebody owes his widow three months of your hire. I make it fifty-four drachmas.'],
  ['myrto','He’s got a nerve.',{shot:'myrto',feel:'stern'}],
  ['timokles','I’ve a family. Now, I could also forget it. I’ve forgotten things for others who rowed. For twenty drachmas I’ve a dreadful memory.'],
  {choose:'b2:hush',options:[
    {say:'Fifty-four. Is that with the pear?',value:'laugh',then:[{pause:1.4,shot:'b2-witness',say:'One of the witnesses coughs. It is not a cough.'},['timokles','You’re witty. The benches like that, for about as long as it takes to draw a breath.']]},
    {say:'And next month it’s twenty again.',value:'price',then:[['timokles','You think badly of me.'],['lykos','I’ve been sold before. I know what it sounds like.'],{pause:2.2,shot:'myrto'},['timokles','Well. There it is. You’ve said it, and I’ve two people who heard it.']]},
    {say:'Then prove it.',value:'proof',then:[['timokles','I? I needn’t prove anything. I ask. It’s you who’ll have to have an answer.',{feel:'wry'}]]},
  ]},
  ['timokles','Then I summon you, Lykos, before the magistrate, and these two are witnesses that I’ve done it. We’ll meet first before some honest man. It’s cheaper.'],
  {pause:2,shot:'two'},['myrto','He knocked at the front.',{shot:'myrto'}],['lykos','Yes.'],['myrto','I washed that step.',{feel:'stern'}],
]},
'b2-juror':{who:['smikythion','lykos'],beats:[
  ['smikythion','A summons! With witnesses? Two? Did he say your name?'],['lykos','Yes.'],['smikythion','Then it’s a good one.',{feel:'warm'}],
  ['lykos','You’re pleased.'],['smikythion','I’ve sat in that yard for nineteen years. I’ve heard a man sue his brother over a hen that was dead. Three obols a day and one is out of the rain. I know every trick there is. I’ve fallen for them all.'],
  {if:{'b2:hush':'laugh'},then:[['smikythion','And you made a joke, I hear. About the pear. One joke is good. After the second one they want a third.']]},
  {if:{'b2:hush':'price'},then:[['smikythion','And he offered you a price, and you said it back to him, out loud. Good. Remember that he did.']]},
  {if:{'b2:hush':'proof'},then:[['smikythion','And you told him to prove it! He doesn’t have to prove it. He only has to say it nicely.']]},
  ['lykos','Who speaks for me?'],['smikythion','You do. A friend can say a few words afterwards, if they let him. You can buy a speech from a man who writes them, and then you stand there and sound like him. We always know.'],
  ['lykos','What do they want to hear?'],
  ['smikythion','We’ve two pebbles each and no time. So we want to know three things. Who are you, who says so, and what is it to us. If you talk about anything else we talk to each other.'],
  {if:{'b2:coal':'smikythion'},then:[['smikythion','And hold it lower. Your voice. Like the pot.']],else:[['smikythion','And don’t shout. The ones who shout have got nobody with them.']]},
  ['lykos','Will you be there?'],['smikythion','It might be your court they send me to, it might be the one about the drains. If it’s yours I shan’t know you.'],{pause:2},['smikythion','I swore that. By Zeus, by Poseidon and by Demeter. I shan’t know you at all.',{feel:'wry'}],
  ['smikythion','Go and read the board. A man should know what he’s supposed to have done.'],
]},
// ---- People who were there ----
'b2-cheese':{who:['karion-b2','lykos'],beats:[
  {pause:2,shot:'wide',say:'On the last day of the month the real Plataians stand by the fresh cheese and talk about a town that is no longer there. A little way off there is a second group. They look at the cheese.'},
  ['karion-b2','You’re from the Halkyone.'],['lykos','How do you know?'],['karion-b2','You stand like it. I was on the Dikaia. We stand like this.'],
  ['lykos','They let you stand here?'],['karion-b2','They asked us which gate one took to the river. We didn’t know. One old man said, well, it doesn’t matter, it’s been pulled down.'],{pause:2},
  ['lykos','Has a man called Timokles been to see you?'],{pause:2.6,shot:'karion-b2',say:'He looks round before he answers. It is a habit that takes longer than freedom.'},
  ['karion-b2','Twenty drachmas. In the month of the ploughing. And ten last month. He says that my list has got lost, but that he might find it again.',{feel:'afraid'}],
  ['karion-b2','I sell sponges. I don’t have it. I’ve got a wife who thinks that I drink.'],
  {choose:'b2:karion',options:[
    {say:'Come and say that in front of the court.',value:'speak',then:[{pause:2.4,shot:'karion-b2'},['karion-b2','I can’t say a thing in front of three people.'],['lykos','It’s two hundred and one.'],['karion-b2','Is that supposed to help?'],{pause:1.8},['karion-b2','Would you stand next to me?'],['lykos','They make me stand on a stone.'],['karion-b2','Near me, then.']]},
    {say:'I’ll say it for you. I won’t say your name.',value:'rest',then:[['karion-b2','You’d do that?'],['lykos','A man who sells something soft. That’s all they’ll hear.'],{pause:2},['karion-b2','They’ll think that it’s the baker.',{feel:'wry'}],['karion-b2','It’s not worth as much, though, is it? If nobody’s there.'],['lykos','No.']]},
  ]},
  ['karion-b2','They said that we were free, and then everybody went home. Nobody told us what one does in the morning.'],
]},
'b2-owner':{who:['simias','lykos'],beats:[
  ['simias','You again.'],
  {if:{simias:'anybody'},then:[['simias','You asked me if he’d anybody. There was a woman in Melite who waited for him at the well. She’d brought him an onion.',{feel:'sad'}]]},
  ['lykos','I need you to say something in court.'],['simias','For you?'],['lykos','About Sannion.'],{pause:2.2,shot:'simias'},
  ['lykos','When they freed the rowers, did anybody pay you for him?'],['simias','Pay me? Nobody asked me. A man read it out at the harbour, and I went down with a stout friend to get what I was owed, and they laughed at me. I had three on those ships.',{feel:'stern'}],
  ['lykos','Did you get his hire, afterwards?'],['simias','For what? He was free. They were all free. That’s what I’m telling you. I lost three hundred drachmas in one morning by a show of hands.'],
  {pause:2.6,shot:'lykos'},['lykos','That’s what I need you to say.'],['simias','That I was robbed?'],['lykos','Yes. As loudly as you like.'],{pause:2},
  ['simias','You want me to stand up and complain that the city set you free.'],['lykos','Nobody else will have thought of it.'],
  {if:{simias:'name'},then:[['simias','His name’s on the stone. I went and looked. It’s got no father next to it. Just him.'],{pause:1.6},['simias','I’ll come.',{feel:'sad'}]],else:[['simias','I’ve complained about it for half a year, and you’re the first who wanted to hear it. I’ll come.',{feel:'wry'}]]},
]},
'b2-list':{who:['clerk','lykos'],beats:[
  ['clerk','No.'],['lykos','You don’t know what I want.'],['clerk','A name. Everybody wants a name. They’ve had me bring eleven baskets of names up from the harbour, on a mule, and now they want to know why it’s taking so long.',{feel:'tired'}],
  ['lykos','The Halkyone. The crew, before she sailed.'],{pause:2.2,shot:'clerk',say:'He knows exactly which basket.'},
  ['clerk','“Officers. Citizens. Foreigners. Servants.” That’s how it’s written. The first three have a deme or a town after the name. The last have an owner.'],
  ['clerk','You were the man with the tub.'],['lykos','Yes.'],['clerk','“Lykos, of Kleomedes.” Third from the bottom.'],{pause:3,shot:'lykos'},
  ['lykos','Can you copy that?'],['clerk','You want it? That’s the last thing I’d want read out, if I were you.'],
  ['lykos','It says that I was a slave.'],['clerk','It does.'],['lykos','And that I was on board.'],{pause:2.4,shot:'clerk'},
  ['clerk','It’s the same line.'],['lykos','It’s the only line there is.'],
  ['clerk','I’ll use good ink.',{feel:'warm'}],
]},
'b2-oar':{who:['moschion','lykos'],beats:[
  {if:{'home:claim':'bench'},then:[['moschion','You again. Is it another neighbour?'],['lykos','It’s a court this time.'],['moschion','That’s better. A court goes home at night.',{feel:'wry'}]],
    else:[['moschion','You’ve still got the knot in your left shoulder. I could have drawn it.'],['lykos','Moschion.'],['moschion','I had it in front of me all the way from Samos.']]},
  ['lykos','I need somebody who saw me row.'],['moschion','I never saw you row. I saw you be in the way. I heard you, though. You’re the only man on that ship who breathed out at the wrong end of the stroke.'],
  ['lykos','Will you say that?'],['moschion','To two hundred men? I’ll do it for them.'],
  {pause:1.8},['moschion','Has he asked for me yet, your Timokles?'],['lykos','No.'],['moschion','He will. I’m seventh on some list. So I’ll stand up for you, and then you know how it’s done, and you stand up for me.'],
  ['lykos','And if I lose?'],{pause:2.2,shot:'moschion'},['moschion','Then we’ll both have learnt how it’s not done.'],
]},
// ---- A man who tunes harps ----
'b2-sit':{who:['phanias','lykos','timokles'],beats:[
  {pause:2,say:'An old man has his ear on the arm of a harp. He is not playing it. He is asking it something.'},
  ['phanias','Sit, both of you. Not there, that’s the glue.'],
  ['timokles','We’ve agreed on Phanias because he’s heard everything and repeats nothing.',{shot:'timokles',feel:'warm'}],
  {if:{'b2:hush':'laugh'},then:[['timokles','He’ll like you. You’re amusing.',{shot:'timokles'}]],else:[['timokles','You were rather short with me, at your door. He doesn’t mind that. He’s deaf to it.',{shot:'timokles',feel:'wry'}]]},
  ['phanias','I’m deaf on the left. Sit on the right if it matters.',{feel:'wry'}],
  ['lykos','What do you do, if we don’t agree?'],['phanias','I listen first. As a man on a chair. Then, if you both still want it, I go over to that altar and swear, and after that what I say is so. Nobody can go to a court with it any more.'],
  ['phanias','People like the first part. They get fidgety at the altar.'],
  {pause:1.4},['phanias','Two strings can both be wrong and still sound well together. So I shall ask each of you by himself. Three questions. Don’t play me a tune.'],
]},
'b2-half':{who:['phanias','lykos','timokles'],beats:[
  {pause:2.2,shot:'phanias',say:'Phanias has stopped tapping. He tightens one string by the breadth of a hair.'},
  {if:{'b2:table':'fair'},then:[['phanias','I believe the one who gave me the shorter answers. If I get up now and go to the altar, Timokles, you’ll go home with nothing.'],{pause:2,shot:'timokles'},['timokles','Then don’t get up. Nobody has sworn anything yet.']],
    else:[['phanias','You’re both a little flat. If I had to do it today I’d cut it in two. Twenty-seven drachmas, and nobody mentions it again.'],['timokles','Half! You see, he’s generous.',{feel:'warm'}]]},
  ['timokles','I’ll say this once, because I like the man. Ten drachmas. Today, here, and I lose the list.'],
  {choose:'b2:offer',options:[
    {say:'No. I want the city to say it.',value:'city',then:[['phanias','Say what?'],['lykos','Whatever it thinks. But out loud.'],{pause:2.4,shot:'phanias'},['phanias','That’s an expensive thing to want. I’ve wanted it myself.']]},
    {say:'If I owe it I owe all of it. If I don’t, I owe nothing.',value:'whole',then:[['phanias','That one rings.'],['timokles','It rings very well. It’ll ring for fifty-four drachmas.']]},
  ]},
  {pause:1.8,shot:'timokles',say:'Timokles is already on his feet. He has not looked at the altar once.'},
  ['timokles','Then the twelfth. Bring your friends, if you have any. The clerk will read the laws for you. He reads badly.'],
  ['phanias','You didn’t ask me for advice.'],['lykos','No.'],['phanias','He’s never sharp when he’s angry. He’s sharp when he’s kind. Listen for that.'],
]},
// ---- Six minutes of water ----
'b2-cloak':{who:['myrto','lykos'],beats:[
  ['myrto','Turn round.'],{pause:1.8},['myrto','You can’t do anything about the hair.',{feel:'wry'}],
  ['lykos','You know more about it than any of them. You should be saying it.'],['myrto','They don’t let us in to speak. If I’ve something to say, a man says it for me. I’ve buried two of the men who used to.'],{pause:2.2,shot:'myrto'},
  ['myrto','So I’ve told it to the clay. It’s a good listener. I said, he came round to the front, and he said it to my face, and he could have lied. That’s all I’d say.'],
  {if:{'b2:table':'fair'},then:[['myrto','And that old man with the harps believed you, after three questions. Then two hundred can do it after five.']],else:[['myrto','And that old man with the harps couldn’t decide. So say it more plainly. To him you talked as if he were a door.']]},
  ['myrto','Pamphilos has sent his man with a cloak. White. It’s got a border.'],
  {choose:'b2:cloak',options:[
    {say:'I’ll go in my own.',value:'own',then:[['myrto','It’s got clay on it.'],['lykos','It’s your clay.'],{pause:2.2,shot:'myrto'},['myrto','Then at least let it be clean clay.',{feel:'warm'}]]},
    {say:'I’ll wear it. He meant it well.',value:'lent',then:[['myrto','It smells of the chest. And of the boy, a little.'],{pause:2.4,shot:'lykos'},['lykos','He’s sent me Theodoros’ cloak.'],['myrto','Stand up straight in it, then.',{feel:'sad'}]]},
  ]},
  ['myrto','When the water’s run out you stop. Even if you’re in the middle. My father talked on, and they laughed at him, and he’d been right.'],
]},
'b2-won':{who:['smikythion','lykos','myrto','phanias'],beats:[
  {pause:2,shot:'wide',say:'Outside the light is very bright, and somebody is selling chickpeas.'},
  ['smikythion','I was in the third row.'],['lykos','I saw you.'],['smikythion','You did not. I looked straight through you. I was magnificent.',{feel:'wry'}],
  {if:{'b2:cloak':'lent'},then:[['smikythion','The man beside me said, whose son is that? I said, watch the case.']],else:[['smikythion','The man beside me said, he’s come in his work. I said, so have I.']]},
  {if:{'b2:karion':'speak'},then:[['phanias','Your friend with the sponges has sat down behind the wall. He says that he’ll come out when his knees do.',{shot:'phanias'}]],else:[['phanias','Three bakers were looking at each other, all through it.',{shot:'phanias',feel:'wry'}]]},
  {pause:1.6},['myrto','Well? I stood at the wall like a goat. I heard them laugh, and I heard them stop.',{shot:'myrto'}],['lykos','They said that I’m from here.'],{pause:3,shot:'myrto'},
  ['myrto','I could have told them that for nothing.',{feel:'warm'}],
]},
'b2-lost':{who:['smikythion','lykos','myrto','phanias'],beats:[
  {pause:2,shot:'wide',say:'Outside the light is very bright, and somebody is selling chickpeas.'},
  ['smikythion','I put it in the right jar. I’m not supposed to say so. I heard mine go in. It sounded alone.',{feel:'sad'}],
  ['lykos','Fifty-four drachmas.'],['phanias','They found that you owe a dead man for the summer. They didn’t find that you’re his. That was the bit that made the clerk look up.',{shot:'phanias'}],
  {if:{'b2:cloak':'lent'},then:[['phanias','It was the cloak, I think. They wondered who had lent it.']],else:[['phanias','You were a good string. Somebody had wound you too tight.']]},
  {pause:2.2,shot:'myrto'},['myrto','Hold this.'],['lykos','What is it?'],['myrto','It’s the pot from the shelf by the door. It’s been round the street while you were talking. I went myself.'],
  ['myrto','Krates put in for four men, and he only has three now. The oven gave. Even the ones who owe me.',{shot:'myrto'}],
  {if:{'b2:gap':'door'},then:[['smikythion','I came through the hole in the wall to put mine in. It’s quicker. I still say that it’s how things begin.',{shot:'smikythion'}]],else:[['smikythion','I’ve put mine in as well. I went round by the front.',{shot:'smikythion'}]]},
  ['lykos','I can’t take this.'],['myrto','You’re not taking it. You’re owing it. That’s what people do who live somewhere.',{feel:'warm'}],
  {pause:2.6},['phanias','There’s another way to have it said out loud, you know. Not today. In spring, in the theatre. Ask me in spring.',{shot:'phanias'}],
]},
// ---- The old temple ----
'b2-wake':{who:['myrto','lykos','mikon'],beats:[
  {pause:2.4,shot:'wide',say:'Over the roofs the rock has an edge, and the edge is orange.'},
  ['mikon','It’s the goddess’s house. The old one. I saw it from the wall.',{feel:'afraid'}],
  ['lykos','Is anybody up there?'],['myrto','Everybody will be up there, in a moment, and none of them will have thought of a bucket.',{shot:'myrto'}],
  {if:{'b2:gap':'door'},then:[['myrto','I came through the wall for you. I didn’t stop to think. There, that’s what it’s for.']],else:[['myrto','I’ve bruised my hand on your gate. Next time we’re building a door in that wall.']]},
  ['lykos','We’ll need a line. Like the bricks.'],['myrto','Smikythion. And Krates has the buckets. I’ll bring the wet sacks. Mikon, you hold on to my belt, and if you let go I’ll sell you.',{shot:'myrto',feel:'stern'}],
  {if:{'b2:hands':'krates'},then:[['myrto','Krates’ men know how. They’ve still got the blisters.',{shot:'myrto'}]],else:[['myrto','The long fellow from the gate is sleeping in my shed. He never did go home. Take him.',{shot:'myrto'}]]},
  ['mikon','You wouldn’t get much.'],
]},
'b2-inside':{who:['b2-guard','lykos','b2-treasurer'],beats:[
  ['b2-guard','The goddess is out! She’s out, she’s next door, she’s been out since the autumn. Stop asking me!',{feel:'stern'}],
  ['b2-treasurer','The boxes aren’t.',{shot:'b2-treasurer'}],['b2-guard','He wants to go in for his boxes.'],['b2-treasurer','It’s eight hundred talents!'],['b2-guard','It’s wood!'],
  ['lykos','What’s in them?'],['b2-treasurer','What the city owes her. Everything we’ve borrowed for the war. If that burns, nobody will ever know what we owe.',{shot:'b2-treasurer'}],{pause:2.2,shot:'b2-guard'},
  ['b2-guard','Nobody will ever pay it, either way. The old robe’s in there, by the west door. Forty winters old. My mother had a hand in it, and yours, for all I know.',{shot:'b2-guard'}],
  ['lykos','There’s time for one.'],
  {choose:'b2:save',options:[
    {say:'The cloth.',value:'cloth',then:[['b2-treasurer','A cloth!'],['lykos','You can write the other thing again. You’ll be asked to.'],['b2-guard','By the door. On the left. Don’t breathe in.']]},
    {say:'The boxes. She should know what she’s owed.',value:'boxes',then:[['b2-guard','She knows.'],['lykos','Then we should.'],{pause:1.6},['b2-treasurer','Bless you. I’ve only got one sandal.']]},
  ]},
]},
'b2-wind':{who:['timokles','lykos','b2-guard'],beats:[
  {pause:2.4,shot:'wide',say:'The sparks have been going out over the wall like a flock. Now they stop in the air, all of them, and come back.'},
  ['b2-guard','It’s turned! It’ll have the new one! There’s scaffolding on it still!',{shot:'b2-guard',feel:'afraid'}],
  ['timokles','You. Bucket.',{shot:'timokles'}],['lykos','You’re here?'],['timokles','I live down there. Do you suppose it asks whose roof it is?'],
  {pause:2,shot:'lykos',say:'The new temple is forty steps off. On its near corner there is a column, and on the column there is a flute that is a hair too deep.'},
  ['timokles','Where do you want them? There’s water for one place, not for two!',{feel:'afraid'}],
  {choose:'b2:line',options:[
    {say:'On the old roof. Kill it where it lives.',value:'roof',then:[['timokles','Then we’ll have to go close.'],['lykos','Yes.'],['timokles','I was afraid that you’d say that.']]},
    {say:'On the new one. The scaffolding, and that column.',value:'column',then:[['timokles','Why that one?'],['lykos','I know who made it.'],{pause:1.4},['timokles','Is he here?'],['lykos','No.'],['timokles','No. All right. That column.']]},
  ]},
  ['b2-guard','The first man stands in front, and he stamps on whatever comes down! Who’s the first man?'],
]},
'b2-dawn':{who:['simias','lykos','timokles','b2-guard'],beats:[
  {pause:3,shot:'wide',say:'Two hundred people are sitting on stones that have not been warm since the Persians. All of them are the same colour.'},
  {if:{'b2:line':'column'},then:[['simias','They tell me that you kept them on my column. All night.',{shot:'simias'}],['lykos','It’s his.'],{pause:2.4},['simias','It’s got a black foot. I shan’t clean it. Let them ask.',{feel:'sad'}]],
    else:[['simias','A plank came down on Sannion’s column. It’s cracked the edge of the base. I put my hand on it. It’s only the edge.',{shot:'simias'}],['lykos','And the flute?'],['simias','Still a hair too deep.',{feel:'warm'}]]},
  {if:{'b2:save':'cloth'},then:[['b2-guard','It’s singed along one side. You can see where my mother changed the thread. Thank you.',{shot:'b2-guard',feel:'warm'}]],else:[['b2-guard','He’s been sitting on his boxes since you put them down, adding up. He’s found a mistake. He’s so happy.',{shot:'b2-guard',feel:'wry'}]]},
  {pause:1.8,shot:'timokles',say:'Timokles is holding a bucket with no bottom in it. He has not noticed.'},
  ['timokles','You passed me two hundred of those.'],['lykos','You passed them on.'],['timokles','I thought, half way through: I don’t know this man’s father’s name, and I don’t mind.',{feel:'tired'}],{pause:2.2},
  {if:{'b2:said':'was'},then:[['timokles','You said it before I could. “I was a slave.” I had four more sentences about that. I’ve still got them.']],else:[['timokles','“I’m a free man”, you kept saying. I thought, he’s saying it to himself. I do that too, with other things.']]},
  {if:{'b2:verdict':'lost'},then:[['timokles','I shan’t come for the money before spring. Don’t tell anybody. I’ve a name to lose.']],else:[['timokles','It’ll pass. I expect I’ll be asking somebody else by the new moon.']]},
  ['simias','Did anybody see how it began?'],['b2-guard','A lamp. Or a brazier. Or a man with a lamp, or her, or the moon. By noon there’ll be nine people who saw it.'],
  {pause:2.4,shot:'lykos'},['lykos','Leave it at a lamp.'],
]},
// ---- what people say afterwards, once ----
'b2-after-karion':{who:['karion-b2','lykos'],beats:[
  {if:{'b2:karion':'speak'},then:[['karion-b2','I told my wife that I’d stood up in court. She said, so you do drink.'],['karion-b2','He hasn’t come again. I keep listening for him. It’s a waste of an ear.']],else:[['karion-b2','You kept my name out of it. I heard. I was behind the wall.'],{pause:1.8},['karion-b2','I wish that I’d been in front of it. Not much. But I do.',{feel:'sad'}]]},
]},
'b2-after-phanias':{who:['phanias','lykos'],beats:[
  {if:{'b2:offer':'city'},then:[['phanias','You wanted it said out loud. I’ve been thinking about that, and I’ve snapped two strings.']],else:[['phanias','All of it or nothing. I’ve told that to a man with half a harp. He wept.']]},
  {if:{'b2:line':'column'},then:[['phanias','And you left an old roof to burn, for the sake of one column. I’d have done that. I’d have been ashamed of it, and I’d have done it.']],else:[['phanias','And you put out the old roof before you looked after the new one. People have opinions on that. I’ve told them that I’m deaf on that side.']]},
]},
'b2-after-smikythion':{who:['smikythion','lykos'],beats:[
  {if:{'b2:gap':'door'},then:[['smikythion','I use it, you know. The hole. When it rains. Somebody has worn a path on your side, and it isn’t only my feet.']],else:[['smikythion','That wall’s stood through a storm and a fire. I leant on it this morning. I’m not saying that I approve.']]},
  {if:{'b2:save':'boxes'},then:[['smikythion','They say that you went into a burning temple and came out with the accounts. I’ve never been so proud of a neighbour.',{feel:'wry'}]],else:[['smikythion','They say that you carried the old robe out. My wife spun for that one. She’d a cold. It’s in there somewhere.']]},
]},
};
export const later=[
  {after:'b2-court',act:6,who:'karion-b2',scene:'b2-after-karion'},
  {after:'b2-temple',act:6,who:'phanias',scene:'b2-after-phanias'},
  {after:'b2-temple',act:6,who:'smikythion',scene:'b2-after-smikythion'},
];

export const evidence={
  'b2-wall':{title:'What fell down',known:[['Walls of earth','Town houses had walls of unbaked brick on a stone foot. Kept dry they lasted. Left open to the rain they went back to earth.','Aristophanes, Clouds 1327; Wikipedia, Ancient Greek architecture'],['The stormy month','Maimakterion, about November, took its name from Zeus Maimaktes, the raging one.','Harpokration, under Maimakterion']],ours:'The wall, the storm and everybody on it.'},
  'b2-fire':{title:'Fire from a neighbour',known:[['A lamp that had gone out','A wife explains a door that creaked in the night: the lamp by the baby went out, and she had it lit again at the neighbours’.','Lysias 1.14'],['What one may not refuse','Public curses were spoken at Athens on those who would not show a lost man the way, or let him light a fire, or who spoilt the water.','Cicero, On Duties 3.54–55; Diphilos, in Athenaios 6.35, 238f'],['The bride’s torch','A bride’s mother carried torches to the new house.','Euripides, Phoenician Women 344–346']],ours:'The hail, the pan under Philinna’s table, and the charcoal on the gate.'},
  'b2-claim':{title:'Whose man are you',known:[['Freed after the battle','Slaves who rowed at Arginousai were freed and written down like the Plataians. What that made them in law has been argued about ever since.','Aristophanes, Frogs 33, 693–694; Hellanikos, FGrH 323a F25; doubts: Kapparis, GRBS 36 (1995)'],['People who accuse for a living','Some men lived from bringing cases, or from being paid not to. A rich man was told to keep a watchdog against them.','Xenophon, Memorabilia 2.9'],['Put up in public','Pending cases were written on boards at the statues of the tribal heroes.','Isaios 5.38; Demosthenes 21.103; Agora III, on the Eponymoi']],ours:'Timokles, Kleomedes, the pear and the sum. No such claim against a rower of Arginousai is recorded. That owners lost money by it is a fair guess.'},
  'b2-bench':{title:'People who were there',known:[['The last day of the month','Some years later a man who called himself a Plataian was looked for at the fresh cheese, where the Plataians met on the last day of every month. Nobody there knew him, except one, as a runaway slave.','Lysias 23.5–8'],['A list of crews','A great stone lists the crews of eight ships: officers, citizens, foreigners, and servants with their owners’ names.','IG I³ 1032']],ours:'Karion, the second group at the cheese, and Simias as a witness. The date of the stone is uncertain, and it names no Halkyone.'},
  'b2-table':{title:'A man who tunes harps',known:[['Somebody whom both can stand','Two people in a quarrel could choose an arbitrator. He tried to reconcile them first. If that failed he took an oath, and what he then decided was binding.','Demosthenes 36.15–16; Isaios 5.31–32; the law in Demosthenes 21.94']],ours:'Phanias and his harps. That a man could still walk away before the oath is how we read these cases.'},
  'b2-court':{title:'Six minutes of water',known:[['The clock','A clay jar from the Agora holds two choes and has a small spout at the foot. Filled again and timed, it runs for six minutes.','Agora P 2084; S. Young, Hesperia 8 (1939)'],['Two hundred and one','Smaller private cases went before 201 jurors, so that the votes could not be equal. Three obols a day, men over thirty.','Aristotle, Ath. Pol. 53.3 and 63; the numbers are fourth-century'],['Pebbles, not bronze','In the fifth century votes were cast with pebbles or shells into two urns. The bronze ballots, and the machines that drew the jurors, are later.','Aristophanes, Wasps 94–99, 349, 987–994; Boegehold, The Lawcourts at Athens (1995)'],['Those who could not speak','A woman could not address a court. Somebody spoke for her.','Lysias 32.11–18, where a speaker reports a widow’s words']],ours:'The case, the speeches and the count. The place of the court north-east of the square rests on walls and finds under a later building.'},
  'b2-temple':{title:'The old temple',known:[['One sentence','In the next year, in which the moon was eclipsed one evening, the old temple of Athena in Athens was set on fire. That is all we are told.','Xenophon, Hellenika 1.6.1'],['Which temple?','Some think of what still stood of the building that the Persians burnt in 480, whose foundations lie beside the Erechtheion. Others think of the Erechtheion itself, or of its forerunner.','D’Ooge, The Acropolis of Athens (1909); Wikipedia, Old Temple of Athena'],['Is it his sentence?','Many editors hold that the lines on years and omens in this part of the Hellenika were put in later.','Brownson’s notes on 1.2.1, 1.3.1 and 1.6.1, Loeb Xenophon I (1918)'],['What the city owed','Athens borrowed from the treasury of Athena for the war, and it was written down with interest.','IG I³ 369']],ours:'The night, the wind, the buckets, who was there and how it began. The year named is 406/5, but the eclipse was in April 406. We have put the fire in the winter between. The patched west rooms that burn here are a guess. By day the city shows the bare foundations.'},
};
export const lessons={
  'b2-hand':{title:'Hand to hand',text:'A line of people moves a heap faster than the same people walking. Take it when it comes, turn, and give it when the next pair of hands is open. Too soon and it falls. Too late and everybody behind you is holding a brick.',source:'Our own; no ancient text describes it',sure:'inferred'},
  'b2-ember':{title:'Carrying fire',text:'There were no matches. One kept a coal alive under ash, and if it died one went to a neighbour with a pot. Shield it from the wind, and breathe on it only when it greys. Whoever refused fire was cursed in public.',source:'Lysias 1.14; Homer, Odyssey 5.488–491; Diphilos, fragment 62',sure:'attested'},
  'b2-summons':{title:'Two witnesses and your name',text:'A lawsuit began in the street. The accuser went to the man himself, with witnesses, and told him the day. Then the charge was written down for a magistrate. Everybody spoke for himself. No judge explained the law, and there were no lawyers, only people who sold speeches.',source:'Aristophanes, Clouds 1218–1221, Wasps 1406–1408',sure:'attested'},
  'b2-plataians':{title:'Written down as Plataians',text:'Thebes and Sparta destroyed Plataia in 427, and Athens made its people citizens. In 406 the freed rowers were given the same standing. Were they citizens in full? Probably. An owner of slaves would have asked who paid.',source:'Demosthenes 59.104–106; Aristophanes, Frogs 693–694',sure:'disputed'},
  'b2-arbiter':{title:'Before the altar and after it',text:'An arbitrator whom both sides chose first tried to make peace. If he could not, he swore an oath, and his word was final. Until he had sworn, either man could still get up and go.',source:'Demosthenes 21.94, 36.15–16; Isaios 5.31–32',sure:'attested'},
  'b2-water':{title:'When the water stands',text:'Each side had the same amount of water. In a private case somebody stopped the spout while the clerk read a law or a witness was heard. So a short speaker with good witnesses had longer than a long one with none.',source:'Aristotle, Ath. Pol. 67.2–3; Lysias 23.4, 8, 11',sure:'attested'},
  'b2-spring':{title:'Water under the rock',text:'The Klepsydra is a spring in a cleft below the north-west corner of the Acropolis. Around 460 it got a stone basin and a paved court. Its name means “the one that steals water”. The clock in the courts has the same name.',source:'Parsons, Hesperia 12 (1943); Aristophanes, Lysistrata 911–913',sure:'attested'},
  'b2-burnt':{title:'Burnt twice',text:'The Persians burnt the old temple of Athena in 480. In 406/5, a line in Xenophon says, it burnt again. How much of it had been left standing for seventy years, and whether he really wrote that line, nobody can say for certain.',source:'Herodotos 8.53; Xenophon, Hellenika 1.6.1',sure:'disputed'},
};
