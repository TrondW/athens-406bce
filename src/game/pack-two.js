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
  timokles:{name:'Timokles',called:'the man in the clean cloak',who:{seed:3109,sex:'men',age:'adult',head:'C',dress:'himation',cloth:0xe6dcc0,border:0x3c5a52,pattern:2,shod:true,tall:.95}},
  'b2-witness':{name:'His witness',called:'one of his two witnesses',who:{seed:3119,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0x7a6a55,border:0x3a322a,pattern:0,shod:true,tall:1.05}},
  'krates-b2':{name:'Krates',called:'the potter from uphill',who:{seed:3187,sex:'men',age:'adult',head:'B',dress:'tunic',cloth:0xa4683f,border:0x4a2f22,pattern:0,shod:false,tall:1.02}},
  'karion-b2':{name:'Karion, who sells sponges',called:'a man who rowed',who:{seed:3121,sex:'men',age:'adult',head:'B',dress:'tunic',cloth:0x8a7a4e,border:0x4e4632,pattern:0,shod:false,tall:.98}},
  phanias:{name:'Phanias, who tunes harps',called:'the arbitrator',who:{seed:3137,sex:'men',age:'elder',head:'A',dress:'himation',cloth:0x56707c,border:0xe8dcc0,pattern:3,shod:true,tall:.99}},
  'b2-clerk':{name:'The clerk of the court',called:'the clerk with a cold',who:{seed:3163,sex:'men',age:'adult',head:'C',dress:'himation',cloth:0xb7a888,border:0x6b3b32,pattern:1,shod:true,tall:.97}},
  'b2-guard':{name:'The woman who keeps the key',called:'the priestess’s helper',who:{seed:3167,sex:'women',age:'adult',cloth:0xe9e2d0,border:0x7a2f3c,cap:true,tall:.99}},
  'b2-treasurer':{name:'A treasurer of the goddess',called:'a man in one sandal',who:{seed:3181,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0xeee6d2,border:0x2f425f,pattern:3,shod:true,tall:1.01}},
};
export const things={
  b2coal:{name:'A pot of live coals',text:'Under ash, with a lid on. You can hear it ticking.'},
  b2list:{name:'A copied line from the ship’s list',text:'“Lykos, of Kleomedes.” It was written down before the ship went out, and it has never been crossed out.'},
  b2box:{name:'A box of tablets',text:'What the city has borrowed from the goddess, in very small letters.'},
  b2cloth:{name:'The old robe',text:'Saffron and dark blue. Two girls and a great many women had nine months’ work in it.'},
};
export const drawings=keepsakes('b2coal','b2list','b2box','b2cloth');

export const quests=[
 {id:'b2-wall',sky:'after',title:'What fell down',tale:'A storm in the month of storms, and the yard wall is lying in the street.',needs:['bier'],when:day('Maimakterion',12),
  open:[{text:'In Maimakterion it rains sideways. The month is named after Zeus the Raging, and everybody can see why.'},{title:'The House Next Door',small:'Book two',foot:'Athens · Maimakterion, winter'}],steps:[
  {id:'heap',do:'talk',scene:'b2-heap',at:S.heap,hail:5,task:'See what has happened at Myrto’s',where:'In the potters’ street, between her door and the next plot. Half of it’s lying in the road.'},
  {id:'ask',do:'choose',key:'b2:hands',at:S.krates,options:[{value:'krates',at:S.krates,prompt:'Ask Krates and his men'},{value:'gate',at:S.hire,prompt:'Ask the men who wait for work'}],task:'Fetch hands before it rains again',where:'Krates has a workshop at the top of the lane, and four men. Or there are the men who stand outside the big gate and wait for somebody to hire them.'},
  {id:'chain',do:'work',work:'Chain',with:{kind:'brick'},need:.25,at:S.heap,prompt:'Stand in the line',again:'The bricks are coming down the street again. “From the hips”, says Smikythion, who is sitting.',task:'Stand in the line and pass the bricks',where:'At the heap. Everybody has an opinion.',lesson:'b2-hand',reward:{name:{potters:6}}},
  {id:'soup',do:'talk',scene:'b2-soup',at:S.heap,hour:17.2,meanwhile:'By the time the last brick was in, the light had gone yellow.',task:'Eat what there is',where:'On the new wall, with everybody else.',note:'The wall is up. A stranger in a clean cloak asked for his father’s name.'},
 ]},

 {id:'b2-fire',sky:'blow',title:'Fire from a neighbour',tale:'The rain has come in through the kiln roof, and there is not a warm coal in the house.',needs:['b2-wall'],when:day('Maimakterion',18),steps:[
  {id:'cold',do:'talk',scene:'b2-cold',at:S.myrto,task:'Find out why there’s no smoke',where:'At Myrto’s door. There’s smoke over every other roof in the street.'},
  {id:'askS',do:'talk',scene:'b2-coal-s',only:{'b2:coal':'smikythion'},at:S.smikythion,gives:'b2coal',task:'Ask Smikythion for fire',where:'The man in the red cloak, on the other side of the plot. It’s thirty steps.'},
  {id:'askP',do:'talk',scene:'b2-coal-p',only:{'b2:coal':'philinna'},at:S.philinna,gives:'b2coal',task:'Ask Philinna for fire',where:'By the Herms, at the corner of the Agora. She keeps a pan of coals under the table for her feet.'},
  {id:'walk',do:'go',r:4.2,at:S.myrto,hour:18.2,late:true,only:{'b2:coal':'philinna'},there:[...S.corner,.785,0],hearth:[...S.corner,.785,0],meanwhile:'She had eleven ribbons to finish first. By then they were lighting the lamps. She walked with him as far as the corner, on the windy side.',again:'The coals had gone grey right through, and he had to go all the way back. Philinna filled the pot again. She did not say a word, and it was the loudest thing in the square.',task:'Carry the fire up the great street',where:'To Myrto’s door. You can’t run with it. When the wind comes out of a lane, turn your back to it.',leap:{to:TO_KILN,hour:18.4,late:true,card:'She was not in the house. She had gone out to the kiln while the gate was still open, and was lying on her stomach in front of it, putting in straw.'},lesson:'b2-ember'},
  {id:'walkS',do:'go',r:4.2,at:S.kiln,only:{'b2:coal':'smikythion'},hearth:[...S.second,homeYaw(-1.2),0],again:'“Out already?” says Smikythion. He has been watching from his door, with the tongs. He fills it again.',night:'“They’ve shut the gate,” said Smikythion. He kept the coals warm until it was light.',task:'Carry the fire out to the kiln',where:'Out by the gate, to Myrto’s yard. You can’t run with it. When the wind comes, turn your back to it.',leap:{to:TO_KILN,hour:18.4,late:true,card:'The straw was wet as well. They dried it on the neighbour’s kiln, one handful after another, and by the time they had enough it was dark.'},lesson:'b2-ember'},
  {id:'light',do:'talk',scene:'b2-light',at:S.kiln,hail:6,hour:18.4,late:true,takes:'b2coal',task:'Bring the fire to Myrto',where:'At the mouth of her kiln, with straw.',reward:{name:{gods:3}}},
  {id:'scrawl',do:'find',thing:'b2-scrawl',work:'Scrawl',at:S.scrawl,hour:7.6,there:[...S.wall,homeYaw(0),.02],meanwhile:'They sat up with the fire until they were sure of it. When they came back in through the gate it was morning.',prompt:'Read what somebody has written',task:'Look at the wall next door',where:'Beside the gate of the next plot, on the plaster. Mikon says it wasn’t there the day before.',note:'Somebody had written on the wall in charcoal, in a good hand: “You, Lykos. Whose are you?” He rubbed it off with his sleeve.'},
 ]},

 {id:'b2-claim',title:'Whose man are you',tale:'The man in the clean cloak has been asking the neighbours about Lykos.',needs:['b2-fire'],when:day('Maimakterion',24),steps:[
  {id:'knock',do:'talk',scene:'b2-knock',at:S.knock,hail:2.9,hour:16.8,there:[...S.yard,homeYaw(Math.PI),0],sound:'knock',meanwhile:'Nobody came all day. Towards evening he was in the yard next door, moving stones, when somebody knocked.',task:'See who is at the gate',where:'At the front, in the potters’ street.'},
  {id:'juror',do:'talk',scene:'b2-juror',at:S.smikythion,task:'Ask Smikythion what a summons is',where:'He’s sat on juries for nineteen years. He says he does it for the three obols.',lesson:'b2-summons'},
  {id:'board',do:'find',thing:'b2-board',at:S.board,prompt:'Read the whitened board',task:'Read what he has written down against you',where:'Where the lawsuits are put up, at the south-west corner of the square. White boards, black letters.',note:'“Timokles, for the heirs of Kleomedes, against Lykos, who rowed: a slave’s hire for three months, 54 drachmas.” If the court believes it, he was never freed.'},
 ]},

 {id:'b2-bench',title:'People who were there',tale:'Nothing in writing says that Lykos is free. He will need people who can say it.',needs:['b2-claim'],when:day('Maimakterion',30),steps:[
  {id:'cheese',do:'talk',scene:'b2-cheese',at:S.karion,task:'Go to the fresh cheese on the last day of the month',where:'In the square, near the fish. The men who were written down as Plataians have begun to meet there.',lesson:'b2-plataians'},
  {id:'owner',do:'talk',scene:'b2-owner',at:S.simias,task:'Ask Simias for the thing he least wants to say',where:'On the Acropolis, at the new temple. He owned a man who rowed.'},
  {id:'list',do:'talk',scene:'b2-list',at:S.clerk,gives:'b2list',task:'Ask to see the ship’s list',where:'The clerk from the dockyard has been sent up to the Council house with his baskets.'},
  {id:'oar',do:'talk',scene:'b2-oar',at:S.moschion,task:'Find somebody who heard your oar',where:'Moschion had the bench behind yours. He carries clay up the potters’ street these days.',note:'A man who paid, a man who was robbed, one line of writing and a loud friend. They will all come.'},
 ],reward:{name:{harbour:6,stone:3}}},

 {id:'b2-table',title:'A man who tunes harps',tale:'Before it goes to court, the two of them sit down with somebody they can both put up with.',needs:['b2-bench'],when:day('Poseideon',6),steps:[
  {id:'sit',do:'talk',scene:'b2-sit',at:S.table,task:'Meet Timokles before the arbitrator',where:'In front of the Painted Stoa. Look for a man with his ear against something.',lesson:'b2-arbiter'},
  {id:'words',do:'work',work:'Court',with:{case:'table'},need:0,at:S.table,prompt:'Sit down across from him',again:'Phanias waits with his hands on his knees. He has all morning.',task:'Say it to Phanias',where:'Three questions. He taps when he doesn’t believe it.'},
  {id:'half',do:'talk',scene:'b2-half',at:S.table,task:'Hear what Phanias makes of it',where:'He’s winding a string back on.',note:'So it will be the court, on the twelfth. Two hundred and one men.'},
 ]},

 {id:'b2-court',title:'As long as the water runs',tale:'Two hundred and one men are going to decide whose man he is. He may speak until a jar of water has run out.',needs:['b2-table'],when:day('Poseideon',12),steps:[
  {id:'cloak',do:'talk',scene:'b2-cloak',at:S.myrto,hour:8,meanwhile:'He had not slept much. At first light she was already on the step.',task:'Go past Myrto’s before you go',where:'She wants to look at you first.'},
  {id:'gate',do:'go',at:S.gate,r:3.5,task:'Go down to the court',where:'The walled yard at the north-east corner of the square. You will hear it before you see it.'},
  {id:'trial',do:'work',work:'Court',with:{case:'court'},need:0,at:S.stand,reach:4,prompt:'Step up on the stone',again:'The herald calls the case again. It is still yours.',task:'Speak for yourself',where:'The left-hand stone, in front of the benches. The other one is his.',lesson:'b2-water'},
  {id:'won',do:'talk',scene:'b2-won',only:{'b2:verdict':'won'},at:S.after,task:'Come out',where:'Through the gate. They’re all standing there.',reward:{name:{potters:12,harbour:10,market:6},skill:{word:2}},note:'They found for him. He is from here, and two hundred and one men have heard it said.'},
  {id:'lost',do:'talk',scene:'b2-lost',only:{'b2:verdict':'lost'},at:S.after,task:'Come out',where:'Through the gate. They’re all standing there.',reward:{name:{potters:14,harbour:6},skill:{word:1}},note:'They found against him. The street has put the fifty-four drachmas together, and he owes it to them now.'},
 ]},

 {id:'b2-temple',sky:'gale',title:'The old temple',tale:'Something is burning on the rock.',needs:['b2-court'],when:day('Poseideon',24),steps:[
  {id:'wake',do:'talk',scene:'b2-wake',at:S.myrto,hail:8,jump:{to:[...p(5.4,2.6),homeYaw(-.99),0],hour:1.6,card:'He dreamt that somebody was hammering planks on to a ship. Then he was awake, and somebody was hammering on the gate.'},task:'Find out who is hammering',where:'In the street. The sky over the roofs is the wrong colour.'},
  {id:'door1',do:'find',thing:'b2-door1',at:S.smikythion,prompt:'Hammer on Smikythion’s door',task:'Wake the street',where:'Smikythion first. He’s nearest, and he’s the loudest.',note:'“Which wall?” shouted Smikythion, before he had the door open.'},
  {id:'door2',do:'find',thing:'b2-door2',at:S.krates,prompt:'Hammer on Krates’ door',task:'Wake Krates, who has buckets',where:'At the high end of the lane.',note:'He came out with nine buckets on a pole.'},
  {id:'spring',do:'work',work:'Chain',with:{kind:'water'},need:.2,at:S.spring,reach:6,jump:{to:[-181,-69,-.8,.02],hour:2.2,card:'Afterwards nobody could remember the way there. Only that they had all been running.'},prompt:'Take a place in the line',again:'“Again!” The next bucket is already there.',task:'Get into the line below the gate',where:'Hand to hand from the Klepsydra, up the ramp. You’ve done this before, with bricks.',lesson:'b2-spring'},
  {id:'up',do:'go',at:S.fire,r:7,task:'Follow the buckets up',where:'Through the great gate and past the bronze Athena. You can’t miss it.'},
  {id:'who',do:'talk',scene:'b2-inside',at:S.fire,task:'Ask what is still inside',where:'Ask the two people who are shouting at each other.'},
  {id:'inC',do:'find',thing:'b2-west',only:{'b2:save':'cloth'},gives:'b2cloth',at:S.west,prompt:'Reach in for the robe',task:'Get the robe from beside the west door',where:'The low door on this side. Along the wall, on the left.',note:'It was not dark in there. That was the worst of it.'},
  {id:'inB',do:'find',thing:'b2-west',only:{'b2:save':'boxes'},gives:'b2box',at:S.west,prompt:'Drag the boxes out',task:'Get the boxes from beside the west door',where:'The low door on this side. Along the wall, on the right.',note:'It was not dark in there. That was the worst of it.'},
  {id:'cloth',do:'carry',thing:'b2-down',only:{'b2:save':'cloth'},at:S.down,prompt:'Lay it down',task:'Carry the robe out of the smoke',where:'Back towards the bronze Athena, out of the wind.',item:'b2cloth',takes:'b2cloth',note:'The old robe of Athena, singed along one side. It weighed as much as a child.'},
  {id:'boxes',do:'carry',thing:'b2-down',only:{'b2:save':'boxes'},at:S.down,prompt:'Set it down',task:'Carry the boxes out of the smoke',where:'Back towards the bronze Athena, out of the wind.',item:'b2box',takes:'b2box',note:'The accounts of the goddess: eight hundred talents that the city owes her.'},
  {id:'wind',do:'talk',scene:'b2-wind',at:S.fire,task:'Look at the sparks',where:'They’ve been going out over the wall. Something has changed.'},
  {id:'last',do:'work',work:'Chain',with:{kind:'fire'},need:.15,at:S.fire,reach:9,prompt:'Take the front of the line',again:'Somebody has pulled him back by the belt. He goes forward again.',task:'Hold the front of the line',where:'The last pair of hands before the fire. Watch your feet.',lesson:'b2-burnt',reward:{name:{gods:10,stone:8,potters:6}}},
  {id:'dawn',do:'talk',scene:'b2-dawn',at:S.dawn,hour:6.6,sky:'dawnrain',meanwhile:'Towards morning it began to rain.',task:'Sit down with the others',where:'On the old foundations. They’re warm.'},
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
  {pause:2.4,shot:'wide',say:'Between Myrto’s yard and the next plot there used to be a wall. It is lying in the street.'},
  ['myrto','That wall was here before I was! I sneezed, and it was standing, and I sneezed again, and it wasn’t.'],
  ['smikythion','I said it would come down. I’ve been saying it since the plague.',{shot:'smikythion'}],
  ['myrto','You’ve been saying it, and you’ve been leaning on it.'],
  ['myrto','I had ninety cups drying behind that wall. Now I’ve got ninety cups drying in the road. It has to go up again today, before it rains.',{feel:'tired'}],{if:{'home:claim':['bench','pride']},then:[],else:[['myrto','And don’t stand there like a visitor, Lykos! Since you and the boy moved into old Philon’s ruin, half of that wall’s yours.'],['lykos','Which half?'],['myrto','The half that’s in the road.']]},
  ['myrto','So. Do we build it the way it was, or do we leave a gap?'],
  ['lykos','What do we want a gap for?'],
  ['myrto','For walking through! You’re over that wall six times a day, you and the boy. You’ve had the top off it.',{feel:'wry'}],
  ['smikythion','A door between two houses? That’s how it starts. I’ve had that in court.',{feel:'stern'}],
  {choose:'b2:gap',options:[
    {say:'Leave a gap. I’ll find a door to go in it.',value:'door',then:[['myrto','It needn’t be a good one.'],['smikythion','And which side does the bolt go on?'],{pause:1.8},['myrto','There isn’t going to be a bolt.']]},
    {say:'Build it up. You need something to put your shelves against.',value:'wall',then:[['myrto','That’s the first sensible thing anybody’s said all morning.'],['myrto','You’ll have to come round by the front, though.'],['lykos','I always come round by the front.']]},
  ]},
  ['myrto','We’ll never get it done by ourselves. Krates up the lane has four men, but he likes to be asked nicely. Or go down to the gate. There’s always somebody standing there who’ll work for soup.'],
]},
'b2-soup':{who:['myrto','lykos','smikythion','timokles'],beats:[
  {pause:2.6,shot:'wide',say:'Eleven people are sitting on a wall that was not there this morning. It is still wet, and so are they.'},
  {if:{'b2:hands':'krates'},then:[['smikythion','Krates says his end’s the straight end.',{shot:'smikythion'}],['myrto','Krates’ end runs downhill.']],
    else:[['myrto','That tall one from the gate hasn’t said a word all day. He’s had three bowls.'],['smikythion','Four. I’ve been counting.',{shot:'smikythion'}]]},
  {if:{'b2:gap':'door'},then:[['smikythion','It’s a good wall, apart from the hole.',{shot:'smikythion',feel:'wry'}],['myrto','The hole’s the best bit.']],else:[['smikythion','Now that is a wall. If that wall took me to court, I’d settle.',{shot:'smikythion'}]]},
  ['lykos','I’ve built plenty of walls. Down on the quay. They always sent us home before the soup.'],
  ['myrto','Where was home?'],{pause:2.2,shot:'lykos'},['lykos','The other end of the quay.'],
  {pause:2,shot:'timokles',say:'A man in a clean cloak has stopped in the road to look at them. He is smiling.'},
  ['timokles','What a pleasant sight! Forgive me, which of you is the master of the house?',{shot:'timokles'}],
  ['myrto','I am.',{shot:'myrto',feel:'stern'}],
  ['timokles','Of course. And this young man?',{shot:'timokles'}],['lykos','I’m from next door.'],
  ['timokles','Next door. It’s Lykos, isn’t it? And what was your father’s name?',{shot:'timokles'}],{pause:2.4,shot:'two',say:'Somebody puts down a spoon.'},
  ['smikythion','His soup’s getting cold.',{shot:'smikythion',feel:'stern'}],
  ['timokles','Forgive me. I’ve a memory for names, that’s all. If there’s one missing, it bothers me.',{shot:'timokles'}],
]},
// ---- Fire from a neighbour ----
'b2-cold':{who:['myrto','lykos'],beats:[
  ['myrto','Don’t come in. There’s nothing to come in for.',{feel:'tired'}],
  ['lykos','What’s happened?'],
  ['myrto','The rain got in where the kiln roof meets the wall. It came down the flue, and through the kiln, and along the floor, and straight into the hearth. You’d think it had been shown the way! The fire’s out.'],
  ['lykos','All of it?'],['myrto','Every coal. I walked into this house behind my mother’s torch, and we lit that fire from it, and it’s never been out since.'],{pause:2.6,shot:'myrto'},
  ['myrto','Well, there it is. We’ll have to ask somebody for theirs.'],
  {choose:'b2:coal',options:[
    {say:'I’ll ask Smikythion. It’s thirty steps.',value:'smikythion',then:[['myrto','He’ll tell the whole street!'],['lykos','What will he tell them?'],['myrto','That you came to him. He’ll be unbearable until spring. Go on, go.',{feel:'wry'}]]},
    {say:'I’ll ask Philinna. She’ll have to laugh at us first.',value:'philinna',then:[['myrto','That’s all the way down at the square! In this wind?'],['lykos','She keeps a pan of coals under the table.'],['myrto','I know she does. It’s my pan. She’s had it since the winter both our boys were coughing.']]},
  ]},
  ['myrto','Take the lid. And if anybody tells you they’ve none to spare, remember who it was. You don’t say good morning to a house that won’t give you fire.'],
]},
'b2-coal-s':{who:['smikythion','lykos'],beats:[
  ['smikythion','Yes?'],['lykos','Myrto’s fire’s gone out. Could you let us have some of yours?'],{pause:2.2,say:'He looks at the pot, and then at Lykos, and then at the pot.'},
  ['smikythion','You came to me.'],['lykos','You’re the neighbour.'],
  ['smikythion','I was born in this street, and I’ve been asked for fire once. That was Philon, and he only wanted to see if I had any.'],
  {if:{'home:claim':['bench','pride']},then:[['smikythion','And I told you that you couldn’t buy that ground!'],['lykos','You did.'],['smikythion','I tell everybody that. It keeps the street quiet.',{feel:'wry'}]]},
  ['smikythion','Here. Hold it lower. The wind gets in at the top.'],
  ['smikythion','I couldn’t have refused you, by the way. There’s a curse on it. They read it out every year at the holy ploughing, in front of the oxen. Anybody who won’t give fire, or water, or tell a man the way.'],
  ['lykos','Would you have refused me?'],
  ['smikythion','I’d have let you stand there a bit longer.'],
]},
'b2-coal-p':{who:['philinna','lykos'],beats:[
  ['philinna','No.'],['lykos','I haven’t said anything yet.'],['philinna','You’ve got a pot in your hand and a face like a wet dog. Hers has gone out.',{feel:'wry'}],
  ['lykos','The rain got in.'],
  ['philinna','And didn’t I tell her about that roof? Didn’t I say? Not that one, that’s my good one, take these. And put ash on it. More! Like a blanket.'],
  ['philinna','She came to me, you know, when Timon had his cough, in the middle of the night, right through the snow with a pot of coals, and I said, you’re mad, and she said, it’s only fire, I’ve got more at home, and he sat up, and he …',{feel:'sad'}],
  {pause:2.4,shot:'philinna'},['philinna','So you can tell her that’s hers she’s getting back.'],
  ['philinna','And don’t run with it! Walk as if it’s a full cup, and somebody’s watching. Well, go on!'],
]},
'b2-light':{who:['myrto','lykos','mikon'],marks:{lykos:mouth.lykos,myrto:mouth.myrto,mikon:mouth.mikon},beats:[
  {pause:2,fire:1,shot:'wide',say:'Straw, then twigs, then the coals. For some time nothing happens.'},
  ['mikon','Is it dead?'],['myrto','It’s thinking.'],{pause:2.6,fire:2,shot:'wide',say:'It decides.'},
  {if:{'b2:coal':'smikythion'},then:[['myrto','So that’s Smikythion’s fire. Now I’ll have to say good morning to him for the rest of my life.'],['lykos','He told me to hold it lower.'],['myrto','He would. Was he right?'],['lykos','Yes.'],['myrto','Don’t tell him.']],
    else:[['myrto','What did she say?'],['lykos','She says it’s yours. From the night you came to her through the snow.'],{pause:2.6,shot:'myrto'},['myrto','It wasn’t snow. It was hail. She always makes it prettier.',{feel:'warm'}]]},
  {if:{'home:rite':['both','words']},then:[['mikon','When we moved into his, they tipped figs all over me. I’ve still got one.']],else:[['mikon','Does it know me? I used to sleep next to the other one.'],['myrto','Put a stick on it. There. Now you’ve met.']]},
  ['mikon','There’s something written on the wall next door, by the gate. It wasn’t there this morning. I can read the first word.'],
  ['lykos','What’s the first word?'],['mikon','You.'],
]},
// ---- Whose man are you ----
'b2-knock':{who:['timokles','lykos','myrto','b2-witness'],beats:[
  ['timokles','Ah, he answers the door himself. Good evening. I do dislike shouting through wood.'],
  ['lykos','You were here when we built the wall.'],
  ['timokles','I was. I’ve been thinking about you ever since.',{feel:'warm'}],
  ['timokles','There was a man called Kleomedes, of Kollytos. He had a small house and nine slaves, and he hired them out. To the quay, to the mines, to the ships. He died this autumn, poor man, of a pear. He’s left a widow, and a nephew, and a list.'],
  {pause:2,shot:'lykos'},['timokles','You’re the fourth name on it.'],
  ['lykos','I rowed at Arginousai. They freed everybody who rowed.'],
  ['timokles','So people say. But did Kleomedes say so? In front of anybody? Because if he didn’t, that was his slave sitting on that bench, and your pay for the summer belongs to his widow. I make it fifty-four drachmas.'],
  ['myrto','The nerve of the man!',{shot:'myrto',feel:'stern'}],
  ['timokles','I’ve a family to feed. Of course, I might forget about it. I’ve forgotten about it for several others who rowed. For twenty drachmas I’ve a dreadful memory.'],
  {choose:'b2:hush',options:[
    {say:'Fifty-four. Is that with the pear?',value:'laugh',then:[{pause:1.4,shot:'b2-witness',say:'One of the witnesses coughs. It is not a cough.'},['timokles','Oh, very good. The jury will like that. They’ll like it for about as long as it takes to say.']]},
    {say:'What if it was ten? I could find ten.',value:'price',then:[['timokles','Twenty. And I couldn’t swear to next month. My memory comes and goes.'],{pause:1.6,shot:'lykos'},['lykos','I’ve been sold before. I know what it sounds like.'],['timokles','Dear me. And in front of witnesses.']]},
    {say:'Then prove it.',value:'proof',then:[['timokles','I? I don’t have to prove anything. I only have to ask. It’s you who’ll need an answer.',{feel:'wry'}]]},
  ]},
  ['timokles','Then I summon you, Lykos, before the magistrate, and these two are witnesses that I’ve done it. We’ll sit down with an arbitrator first. It’s cheaper.'],
  {pause:2,shot:'two'},['myrto','What does that mean, if he wins? What can he do to you?',{shot:'myrto'}],['lykos','I don’t know. I was going to put in beans, behind the house.'],['myrto','What have beans got to do with it?'],['lykos','You have to be there in the spring, for beans.'],{pause:2.6,shot:'myrto'},['myrto','Smikythion will know. Go over and ask him. And you’ll have to let him talk.'],
]},
'b2-juror':{who:['smikythion','lykos'],beats:[
  ['smikythion','A summons! A proper one? With witnesses? How many?'],['lykos','Two.'],['smikythion','Two! And did he say your name? Then it’s a good one. Come in, sit down. I was just having a bit of cheese.',{feel:'warm'}],
  ['lykos','You’re enjoying this.'],
  ['smikythion','I’ve sat in that yard for nineteen years. I’ve heard a man sue his own brother over a hen, and the hen was dead! Three obols a day, and you’re out of the rain, and there’s no trick I don’t know. I’ve fallen for them all.'],
  ['lykos','I could lose, though.'],
  ['smikythion','Then you pay up. Fifty-four drachmas. That isn’t the bad part. If it was Kleomedes’ slave who rowed, then it was Kleomedes’ slave who came home. This year they want your pay. Next year they’ll come for you.'],
  {pause:2.4,shot:'lykos'},
  {if:{'b2:hush':'laugh'},then:[['smikythion','I hear you made a joke. About the pear. Good! They like a joke. Make one. If you make two, they’ll want a third.']]},
  {if:{'b2:hush':'price'},then:[['smikythion','And he named you a price, in front of his own witnesses! Twenty drachmas! Hang on to that. You’ll want it.']]},
  {if:{'b2:hush':'proof'},then:[['smikythion','And you told him to prove it! He won’t prove it. He’ll just say it beautifully.']]},
  ['lykos','I can’t make a speech. I’ve never made one in my life.'],
  ['smikythion','Well, nobody else is going to. A friend can say a word or two afterwards, if they let him. Or you can buy a speech from a man who writes them, and then you stand up there and sound like him. We always know.'],
  ['lykos','What do they want to hear?'],
  ['smikythion','Three things. Who are you, who says so, and what’s it got to do with us? Anything else, and we start talking to each other.'],
  {if:{'b2:coal':'smikythion'},then:[['smikythion','And keep it low. Your voice, I mean. Like the pot.']],else:[['smikythion','And don’t shout. It’s the ones with no witnesses who shout.']]},
  ['lykos','Will you be there?'],
  ['smikythion','I might get your court, and I might get the one about the drains. If I get yours, I don’t know you. I’ve sworn an oath on it, by Zeus and Poseidon and Demeter. I’ve never seen you before in my life.',{feel:'wry'}],
  ['smikythion','Now go and read the board, down in the square. See what it is you’re supposed to have done.'],
]},
// ---- People who were there ----
'b2-cheese':{who:['karion-b2','lykos'],beats:[
  {pause:1.6,shot:'wide',say:'On the last day of the month the Plataians meet by the fresh cheese, and talk about a town that is not there any more.'},{pause:2,shot:'wide',say:'A little way off there is a second group. That one is looking at the cheese.'},
  ['karion-b2','You’re off the Halkyone.'],['lykos','How can you tell?'],['karion-b2','It’s the way you stand. I was on the Dikaia. We stand like this.'],
  ['lykos','Do they let you stand here?'],['karion-b2','They asked us which gate you go out of to get to the river. In Plataia. Well, we didn’t know, did we? Then one old man said, oh, leave them alone, it’s been pulled down anyway.'],
  ['lykos','Has a man called Timokles been to see you?'],{pause:2.6,shot:'karion-b2',say:'He looks over his shoulder before he answers.'},
  ['karion-b2','Twenty drachmas. That was at ploughing time. And ten more last month. He says my list got lost, only he says he might find it again.',{feel:'afraid'}],
  ['karion-b2','I sell sponges! I haven’t got thirty drachmas. I had to borrow it. My wife thinks I drink.'],
  {choose:'b2:karion',options:[
    {say:'You paid him! That’s why he came on to me. You can come and say so in court.',value:'speak',then:[['karion-b2','I was frightened.',{feel:'afraid'}],{pause:2.4},['lykos','So am I. Come anyway.',{feel:'sorry'}],['karion-b2','Me? I can’t say good morning to three people at once!'],['lykos','There’ll be two hundred and one.'],['karion-b2','Is that supposed to help?'],{pause:1.8},['karion-b2','Could I stand next to you?'],['lykos','They make me stand on a stone.'],['karion-b2','Near the stone, then.']]},
    {say:'I’ll say it for you. I won’t tell them your name.',value:'rest',then:[['karion-b2','Would you do that?'],['lykos','A man who sells something soft. That’s all they’ll get out of me.'],['karion-b2','They’ll think it’s the baker.',{feel:'wry'}],['karion-b2','It’s not worth as much, though, is it? If I’m not there.'],['lykos','No.']]},
  ]},
  ['karion-b2','You know, they told us we were free, and everybody cheered, and then they all went home. And I stood there. I didn’t know where you were supposed to go.'],
]},
'b2-owner':{who:['simias','lykos'],beats:[
  ['simias','Oh, it’s you.'],
  {if:{simias:'anybody'},then:[['simias','You asked me whether Sannion had anybody. It turns out he did. There’s a woman in Melite who used to wait for him at the well. She’d brought him an onion.',{feel:'sad'}],['simias','So I took her up to that stone of yours. There was a knucklebone lying on the ledge. She knew it straight away. She’s got it in her belt now, with a knot in the end.'],{pause:2,shot:'lykos'}]},
  ['lykos','I need you to say something in court. It’s about Sannion.'],
  ['lykos','When they freed the rowers, did anybody pay you for him?',{shot:'lykos'}],
  ['simias','Pay me? Nobody so much as asked me! A man read it out down at the harbour, and I went along with a large friend to get my money, and they laughed at us. I had three men on those ships!',{shot:'simias',feel:'stern'}],
  ['lykos','And his wages, after that? Did you get those?'],['simias','What wages? He was free! They were all free, that’s what I’m telling you! Three hundred drachmas gone in one morning, by a show of hands!'],
  {pause:2.6,shot:'lykos'},['lykos','That’s what I need you to say.'],['simias','What, that I was robbed?'],['lykos','Yes. As loudly as you like.'],
  ['simias','You want me to stand up in front of two hundred people and complain that the city set you free.'],['lykos','They’ll believe it from you. You’re the one it cost.'],
  {if:{simias:'name'},then:[['simias','They’ve put his name on the stone. I went and had a look. There’s no father next to it. It just says Sannion.'],['simias','I’ll come.',{feel:'sad'}]],else:[['simias','I’ve been complaining about it since the summer, and at last somebody wants to hear! Of course I’ll come.',{feel:'wry'}]]},
]},
'b2-list':{who:['clerk','lykos'],beats:[
  ['clerk','If it’s a name you want, get in the queue. Everybody wants a name. I’ve had to bring seven baskets of them up from the harbour, on a mule, and now they ask me why it’s taking so long.',{feel:'tired'}],
  ['lykos','It’s the Halkyone. The crew, as it was before she sailed.'],{pause:2.2,shot:'clerk',say:'He does not have to ask which basket.'},
  ['clerk','“Officers. Citizens. Foreigners. Servants.” That’s how we set it out. The first three have the place they come from after the name. The servants have the owner.'],
  ['clerk','I paid you out, didn’t I? On the beach. You had no idea where your bag was.'],['lykos','That was me.'],['clerk','“Lykos, of Kleomedes.” Third from the bottom.'],{pause:3,shot:'lykos'},
  ['lykos','Can you copy that out for me?'],['clerk','That? It’s the last thing I’d want read out, if I were you.'],
  ['lykos','It says I was a slave.'],['clerk','It does.'],['lykos','And it says I was on board.'],{pause:2.4,shot:'clerk'},
  ['clerk','It’s the same line.'],['lykos','It’s the only one I’ve got.'],['clerk','I’ll use the good ink.',{feel:'warm'}],
]},
'b2-oar':{who:['moschion','lykos'],beats:[
  {if:{'home:claim':'bench'},then:[['moschion','You again! Who is it this time, another neighbour?'],['lykos','It’s a court this time.'],['moschion','Oh, that’s better. A court goes home at night!',{feel:'wry'}]],
    else:[['moschion','I know that back! I looked at nothing else all the way to Samos. Knot in the left shoulder, I could draw it for you!'],['lykos','Moschion. I thought you’d gone down with her.'],['moschion','So did my mother! She’d cut all her hair off. There were four of us on a spar, and a fishing boat put us off on Chios, and nobody on Chios is ever in a hurry.']]},
  ['lykos','I need somebody who saw me row.'],['moschion','Saw you? I never saw your face till we were swimming! But I heard you. You’re the only man on that ship who breathed out at the wrong end of the stroke. I used to curse you for it in my sleep.'],
  ['lykos','Will you say that in court?'],['moschion','To two hundred men? I’ll do the breathing for them!'],
  ['moschion','Has he been asking about me, this Timokles?'],['lykos','No.'],['moschion','He will. I’ll be on somebody’s list as well. So I stand up for you, and then you know how it’s done, and you stand up for me.'],
  ['lykos','And if I lose?'],['moschion','Then we’ll both know how not to do it. Here, take the other end of this basket, will you? It’s killing me.'],
]},
// ---- A man who tunes harps ----
'b2-sit':{who:['phanias','lykos','timokles'],beats:[
  {pause:2,say:'An old man has his ear against the arm of a harp. He plucks a string, and pulls a face at it.'},
  ['phanias','Sit down, the two of you. Not there, that’s the glue. And mind the basket, there’s a quail in it.'],
  ['timokles','We’ve agreed on Phanias because he hears everything and repeats nothing.',{shot:'timokles',feel:'warm'}],
  {if:{'b2:hush':'laugh'},then:[['timokles','He’ll like you. You’re amusing.',{shot:'timokles'}]],else:[['timokles','You were a little sharp with me, at your door. I haven’t mentioned it to him.',{shot:'timokles',feel:'wry'}]]},
  {pause:1.8,shot:'phanias',say:'Something in the basket calls, three short notes. The old man beams at it.'},['phanias','That’s a fighter, that is. He’s never fought. I’m waiting until he’s ready.',{feel:'warm'}],['phanias','I’m deaf on the left, by the way. If it matters, sit on the right.'],
  ['lykos','What do you do, if we can’t agree?'],
  ['phanias','First I listen. That’s nothing, that’s an old man on a chair. If you both still want me after that, I go over to the altar there and swear an oath, and then whatever I say is final. You can’t take it to a court any more.'],
  ['phanias','People like the first part. They get fidgety about the altar.'],
  ['phanias','I’ll ask you three things each. One at a time, please. When you both talk at once, I can’t hear which of you is flat.'],
]},
'b2-half':{who:['phanias','lykos','timokles'],beats:[
  {pause:2.2,shot:'phanias',say:'Phanias has stopped tapping. He tightens one string by the breadth of a hair.'},
  {if:{'b2:table':'fair'},then:[['phanias','I believe Lykos. His answers were shorter. If I get up and go to that altar now, Timokles, you’ll go home with nothing.'],{pause:2,shot:'timokles'},['timokles','Then please don’t get up. You haven’t sworn anything yet.']],
    else:[['phanias','You’re both a little flat. If I had to settle it today, I’d cut it down the middle. Twenty-seven drachmas, and nobody mentions it again.'],['timokles','Half! You see what a generous man he is?',{feel:'warm'}]]},
  {if:{'b2:hush':'price'},then:[['timokles','You asked me once if I’d take ten. I’ve slept on it. Ten drachmas, here, today, and I lose the list.']],else:[['timokles','I’ll say this once, because I like you. Ten drachmas. Here, today, and I lose the list.']]},{pause:1.8,shot:'lykos',say:'It would be over. He could find ten.'},
  {choose:'b2:offer',options:[
    {say:'No. I want the city to say it.',value:'city',then:[['phanias','Say what?'],['lykos','What I am. Out loud, so that everybody’s heard it.'],{pause:2.4,shot:'timokles'},['timokles','Then they’ll hear all of it. Whose you were, and what he gave for you. I’d hoped to spare you that.'],['phanias','That’s an expensive thing to want. I’ve wanted it myself.']]},
    {say:'Either I owe you all of it or I owe you nothing. You’re not getting ten.',value:'whole',then:[['phanias','You’d better be sure of that, young man. I’ve known people go in there for the principle of the thing, and walk home without a cloak.'],['timokles','Listen to him. Ten, or fifty-four.'],['lykos','Nothing, or fifty-four.']]},
  ]},
  {pause:1.8,shot:'timokles',say:'Timokles is already on his feet. He has not looked at the altar once.'},
  ['timokles','The twelfth, then. Do bring your friends, if you have any. And I’m afraid the clerk has a cold.'],
  ['phanias','You haven’t asked me for any advice. They usually do.'],
  ['phanias','Watch him when he’s being kind. And shut the door after you. The bird feels the cold.'],
]},
// ---- As long as the water runs ----
'b2-cloak':{who:['myrto','lykos'],beats:[
  ['myrto','Turn round. No, there’s nothing to be done about the hair.',{feel:'wry'}],
  ['lykos','It ought to be you up there. You know more about it than any of them.'],['myrto','They don’t let us speak. If I’ve got something to say, a man has to go and say it for me. I had my father for that, and then I had Sosias.'],{pause:2.2,shot:'myrto'},
  ['myrto','So I told it to the clay last night. I said, he came round to the front, and he said it to my face, and he could have lied. That’s it. That’s all I’d say.'],
  {if:{'b2:table':'fair'},then:[['myrto','And that old man with the harps believed you, and he only asked you three things.']],else:[['myrto','That old man with the harps couldn’t make up his mind about you. So say it plainer! Say it the way you’d say it to me.']]},
  ['myrto','Pamphilos has sent a man round with a cloak for you. It’s white. It’s got a border on it!'],
  {choose:'b2:cloak',options:[
    {say:'I’ll go in my own.',value:'own',then:[['myrto','It’s got clay all over it!'],['lykos','It’s your clay.'],{pause:2.2,shot:'myrto'},['myrto','Hold still, then, and let me get the lumps off.',{feel:'warm'}]]},
    {say:'I’ll wear it. He means it kindly.',value:'lent',then:[['myrto','It smells of the chest. And of the boy, a bit.'],{pause:2.4,shot:'lykos'},['lykos','It was Theodoros’s.'],['myrto','Yes. So stand up straight in it.',{feel:'sad'}]]},
  ]},
  ['myrto','And when the water’s run out, you stop! Even if you’re halfway through a word. My father went on talking, and they laughed at him, and he’d been right.'],
]},
'b2-won':{who:['smikythion','lykos','myrto','phanias'],beats:[
  {pause:2,shot:'wide',say:'It is very bright outside, and somebody is selling chickpeas.'},
  ['smikythion','I was in the third row!'],['lykos','I know. I saw you.'],['smikythion','You did not. I looked straight through you. I was magnificent!',{feel:'wry'}],
  {if:{'b2:cloak':'lent'},then:[['smikythion','The man next to me said, whose son is that? I said, ssh, I’m listening.']],else:[['smikythion','The man next to me said, he’s come in his working clothes. I said, so have I.']]},
  {if:{'b2:karion':'speak'},then:[['phanias','Your friend with the sponges is sitting behind the wall. He says he’ll come out when his knees have stopped.',{shot:'phanias'}]],else:[['phanias','There were three bakers in there. They’re still looking at each other.',{shot:'phanias',feel:'wry'}]]},
  ['myrto','Well? I’ve been standing at that wall like a goat! I heard them laugh, and then I heard them stop laughing, and then I couldn’t hear a thing. What did they say?',{shot:'myrto'}],['lykos','They said I’m from here.'],{pause:3,shot:'myrto'},
  ['myrto','I could have told them that for nothing.',{feel:'warm'}],
]},
'b2-lost':{who:['smikythion','lykos','myrto','phanias'],beats:[
  {pause:2,shot:'wide',say:'It is very bright outside, and somebody is selling chickpeas.'},
  ['smikythion','I put mine in the right jar. I’m not supposed to tell you that. There weren’t enough of us.',{feel:'sad'}],
  ['lykos','Fifty-four drachmas.'],['phanias','For one summer. They say you owe him the summer. They never said you were his now. I listened for that.',{shot:'phanias'}],
  {if:{'b2:cloak':'lent'},then:[['phanias','I think it was the cloak. They were all wondering who’d lent it to you.']],else:[['phanias','You did it well. You looked at your feet when you ought to have looked at them, that’s all.']]},
  {pause:2.2,shot:'myrto'},['myrto','Here. Hold this.'],['lykos','What is it?'],['myrto','It’s the pot off the shelf by my door. It’s been round the whole street while you were in there talking. I took it round myself.'],
  ['myrto','Krates put in for four men, and he’s only got three now. The baker put in. Even the ones who owe me money put in!',{shot:'myrto'}],
  {if:{'b2:gap':'door'},then:[['smikythion','I came through the hole in the wall with mine. It’s quicker. I still say that’s how it starts.',{shot:'smikythion'}]],else:[['smikythion','I put mine in, too. I went all the way round by the front.',{shot:'smikythion'}]]},
  ['lykos','There’s too much in here.'],['myrto','I know there is. Philinna put in twice. She said she couldn’t remember if she had.',{feel:'warm'}],
  ['phanias','There’s another way of having it said out loud, you know. In spring, in the theatre. Come and ask me in spring.',{shot:'phanias'}],
]},
// ---- The old temple ----
'b2-wake':{who:['myrto','lykos','mikon'],beats:[
  {pause:2.4,shot:'wide',say:'You can see the edge of the Acropolis from here, over the roofs. It is orange.'},
  ['mikon','It’s the goddess’s house! The old one! I saw it from the wall!',{feel:'afraid'}],
  ['lykos','Is anybody up there?'],['myrto','Everybody will be, by now, and not one of them will have thought to bring a bucket!',{shot:'myrto'}],
  {if:{'b2:gap':'door'},then:[['myrto','I came straight through the gap to get you. I never even stopped to think. So that’s what it’s for!',{shot:'myrto'}]],else:[['myrto','I’ve hurt my hand on that gate of yours. When this is over, we’re putting a door in that wall!',{shot:'myrto'}]]},
  ['lykos','We’ll need a line. Like we did with the bricks.'],['myrto','Get Smikythion up. And Krates, he’s got the buckets. I’ll bring wet sacks. Mikon, you hold on to my belt, and if you let go of it I’ll sell you!',{shot:'myrto',feel:'stern'}],
  {if:{'b2:hands':'krates'},then:[['myrto','Krates’ men know how it’s done, at least. They’ve still got the blisters.',{shot:'myrto'}]],else:[['myrto','And take that long fellow from the gate, he’s asleep in my shed. He never did go home.',{shot:'myrto'}]]},
  ['mikon','You wouldn’t get much for me.'],
]},
'b2-inside':{who:['b2-guard','lykos','b2-treasurer'],beats:[
  ['b2-guard','The goddess is out! She’s next door, she’s been next door since the autumn! Will you all please stop asking me!',{shot:'b2-guard',feel:'stern'}],
  ['b2-treasurer','But the boxes aren’t out!',{shot:'b2-treasurer'}],['b2-guard','He wants to go in there for his boxes.'],['b2-treasurer','It’s eight hundred talents!'],['b2-guard','It’s wood!'],
  ['lykos','What’s in them?'],['b2-treasurer','What the city owes her! Everything we’ve borrowed from the goddess for the war, it’s all written down. If that burns, we’ll never know how much it was!',{shot:'b2-treasurer'}],
  ['b2-guard','We’re never going to pay it! The old robe’s in there, just inside the west door. Forty years old. My mother worked on that. So did yours, for all I know.',{shot:'b2-guard'}],
  ['lykos','I can get to one of them. There isn’t time for both.'],
  {choose:'b2:save',options:[
    {say:'The robe.',value:'cloth',then:[['b2-treasurer','For a piece of cloth!'],['lykos','You can write yours out again.'],['b2-guard','By the door, on the left! And don’t breathe in!']]},
    {say:'The boxes. We ought to know what we owe her.',value:'boxes',then:[['b2-guard','She knows what we owe her!'],['lykos','We don’t.'],['b2-treasurer','At last, a man who thinks! By the door, on the right! I’d go myself, but I’ve only got the one sandal.']]},
  ]},
]},
'b2-wind':{who:['timokles','lykos','b2-guard'],beats:[
  {pause:2.4,shot:'wide',say:'The sparks have been going out over the wall. Now they stop in the air, all of them, and come back.'},
  ['b2-guard','The wind’s turned! It’ll have the new temple! There’s still scaffolding on it!',{shot:'b2-guard',feel:'afraid'}],
  ['timokles','You there. Bucket.',{shot:'timokles'}],['lykos','What are you doing here?'],['timokles','I live down there! Did you think it would ask whose roof it was?'],
  {pause:2,shot:'lykos',say:'The new temple is forty steps away. On the near corner stands the column with a flute that is a hair too deep.'},
  ['timokles','Where do you want it? There’s enough water for one place! There isn’t enough for two!',{shot:'timokles',feel:'afraid'}],
  {choose:'b2:line',options:[
    {say:'On the old roof! Kill it where it lives!',value:'roof',then:[['timokles','We’d have to go right up to it.'],['lykos','Yes.'],['timokles','I was afraid you’d say that.']]},
    {say:'On the new one! The scaffolding, and that column!',value:'column',then:[['timokles','Why that column?'],['lykos','I know who made it.'],['timokles','Is he here?'],['lykos','No.'],['timokles','Right. That column.']]},
  ]},
  ['b2-guard','I want somebody at the front, to stamp on what comes down! Who’s going at the front?',{shot:'b2-guard'}],
]},
'b2-dawn':{who:['simias','lykos','timokles','b2-guard'],beats:[
  {pause:3,shot:'wide',say:'Two hundred people are sitting on stones that have not been warm since the Persians. They are all the same colour.'},
  {if:{'b2:line':'column'},then:[['simias','They tell me you kept the water on my column all night.',{shot:'simias'}],['lykos','It’s his.'],{pause:2.4},['simias','It’s gone black at the foot. I shan’t have it cleaned. Let people ask.',{feel:'sad'}]],
    else:[['simias','A plank came down on Sannion’s column. It’s cracked the base. Only at the edge, I’ve been over it with my hand.',{shot:'simias'}],['lykos','And the flute?'],['simias','Still a hair too deep.',{feel:'warm'}]]},
  {if:{'b2:save':'cloth'},then:[['b2-guard','It’s singed, all down the one side. But you can still see where my mother changed the thread. Thank you.',{shot:'b2-guard',feel:'warm'}]],else:[['b2-guard','He’s been sitting on those boxes adding up ever since you carried them out. He’s found a mistake. I’ve never seen a man so happy.',{shot:'b2-guard',feel:'wry'}]]},
  {pause:1.8,shot:'timokles',say:'Timokles is holding a bucket with no bottom in it. He has not noticed.'},
  ['timokles','You handed me two hundred of these.'],['lykos','You handed them on.'],['timokles','Somewhere in the middle of it I thought, I still don’t know this man’s father’s name. And I couldn’t think why I’d wanted it.',{feel:'tired'}],{pause:2.2},
  {if:{'b2:said':'was'},then:[['timokles','You said it before I could, you know. In court. “I was a slave.” I had four more sentences about that. I’ve still got them.']],else:[['timokles','You kept telling them you’re a free man. I thought, that isn’t for them, he’s telling himself. I do that too. With other things.']]},
  {if:{'b2:verdict':'lost'},then:[['timokles','I shan’t come for the money before spring. Don’t tell anybody. I’ve a name to lose.']],else:[['timokles','It won’t last. By the new moon I expect I’ll be at somebody else’s door.']]},
  ['simias','Did anybody see how it started?',{shot:'simias'}],['b2-guard','It was a lamp. Or a brazier. Or it was a man with a lamp, or it was me! By midday there’ll be nine people who saw it. Go home, all of you. Go to bed. I’ve got to find out what the key still fits.',{shot:'b2-guard'}],
  {pause:2.4,shot:'wide',say:'One after another they get up. Nobody has the strength to say goodbye.'},
]},
// ---- what people say afterwards, once ----
'b2-after-karion':{who:['karion-b2','lykos'],beats:[
  {if:{'b2:karion':'speak'},then:[['karion-b2','I told my wife I’d stood up and spoken in court. She said, so you do drink!'],['karion-b2','He hasn’t been back. I still listen for him, every time there’s somebody at the door.']],else:[['karion-b2','You kept my name out of it. I was behind the wall. I heard you.'],['karion-b2','I wish I’d been in front of it. Not very much. But I do.',{feel:'sad'}]]},
]},
'b2-after-phanias':{who:['phanias','lykos'],beats:[
  {if:{'b2:offer':'city'},then:[['phanias','You wanted it said out loud. I couldn’t get that out of my head. So I went and stood in the street, and I told everybody that this quail’s a champion. He’s never fought. But now it’s been said.']],else:[['phanias','All of it or nothing! I tried that on a man who’d brought me half a harp. He cried.']]},
  {if:{'b2:line':'column'},then:[['phanias','And I hear you let the old roof burn, to save one column. I’d have been ashamed of that. I’d have done it, too.']],else:[['phanias','And I hear you put out the old roof first and let the new one take its chance. Everybody’s got an opinion about it. I tell them I’m deaf on that side.']]},
]},
'b2-after-smikythion':{who:['smikythion','lykos'],beats:[
  {if:{'b2:gap':'door'},then:[['smikythion','I do use it, you know. The hole. When it’s raining. There’s a path worn on your side already, and it isn’t only me.']],else:[['smikythion','That wall’s stood up to a storm and a fire. I leaned on it this morning. I’m not saying I approve of it.']]},
  {if:{'b2:save':'boxes'},then:[['smikythion','They tell me you went into a burning temple and came out with the accounts! I’ve never been so proud of a neighbour.',{feel:'wry'}]],else:[['smikythion','They tell me you carried the old robe out. My wife spun for that one. She had a cold at the time. It’ll be in there somewhere.']]},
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
  'b2-court':{title:'As long as the water runs',known:[['The clock','A clay jar from the Agora holds two choes and has a small spout at the foot. Filled again and timed, it runs for six minutes.','Agora P 2084; S. Young, Hesperia 8 (1939)'],['Two hundred and one','Smaller private cases went before 201 jurors, so that the votes could not be equal. Three obols a day, men over thirty.','Aristotle, Ath. Pol. 53.3 and 63; the numbers are fourth-century'],['Pebbles, not bronze','In the fifth century votes were cast with pebbles or shells into two urns. The bronze ballots, and the machines that drew the jurors, are later.','Aristophanes, Wasps 94–99, 349, 987–994; Boegehold, The Lawcourts at Athens (1995)'],['Those who could not speak','A woman could not address a court. Somebody spoke for her.','Lysias 32.11–18, where a speaker reports a widow’s words']],ours:'The case, the speeches and the count. The place of the court north-east of the square rests on walls and finds under a later building.'},
  'b2-temple':{title:'The old temple',known:[['One sentence','In the next year, in which the moon was eclipsed one evening, the old temple of Athena in Athens was set on fire. That is all we are told.','Xenophon, Hellenika 1.6.1'],['Which temple?','Some think of what still stood of the building that the Persians burnt in 480, whose foundations lie beside the Erechtheion. Others think of the Erechtheion itself, or of its forerunner.','D’Ooge, The Acropolis of Athens (1909); Wikipedia, Old Temple of Athena'],['Is it his sentence?','Many editors hold that the lines on years and omens in this part of the Hellenika were put in later.','Brownson’s notes on 1.2.1, 1.3.1 and 1.6.1, Loeb Xenophon I (1918)'],['What the city owed','Athens borrowed from the treasury of Athena for the war, and it was written down with interest.','IG I³ 369']],ours:'The night, the wind, the buckets, who was there and how it began. The year named is 406/5, but the eclipse was in April 406. We have put the fire in the winter between. The patched west rooms that burn here are a guess. By day the city shows the bare foundations.'},
};
export const lessons={
  'b2-hand':{title:'Hand to hand',text:'A line of people moves a heap faster than the same people walking. Take it when it comes, turn, and give it when the next pair of hands is open. Too soon and it falls. Too late and everybody behind you is holding a brick.',source:'Our own; no ancient text describes it',sure:'inferred'},
  'b2-ember':{title:'Carrying fire',text:'There were no matches. You kept a coal alive under ash, and if it died you went to a neighbour with a pot. Shield it from the wind, and breathe on it only when it greys. Whoever refused fire was cursed in public.',source:'Lysias 1.14; Homer, Odyssey 5.488–491; Diphilos, fragment 62',sure:'attested'},
  'b2-summons':{title:'Two witnesses and your name',text:'A lawsuit began in the street. The accuser went to the man himself, with witnesses, and told him the day. Then the charge was written down for a magistrate. Everybody spoke for himself. No judge explained the law, and there were no lawyers, only people who sold speeches.',source:'Aristophanes, Clouds 1218–1221, Wasps 1406–1408',sure:'attested'},
  'b2-plataians':{title:'Written down as Plataians',text:'Thebes and Sparta destroyed Plataia in 427, and Athens made its people citizens. In 406 the freed rowers were given the same standing. Were they citizens in full? Probably. An owner of slaves would have asked who paid.',source:'Demosthenes 59.104–106; Aristophanes, Frogs 693–694',sure:'disputed'},
  'b2-arbiter':{title:'Before the altar and after it',text:'An arbitrator whom both sides chose first tried to make peace. If he could not, he swore an oath, and his word was final. Until he had sworn, either man could still get up and go.',source:'Demosthenes 21.94, 36.15–16; Isaios 5.31–32',sure:'attested'},
  'b2-water':{title:'When the water stands',text:'Each side had the same amount of water. In a private case somebody stopped the spout while the clerk read a law or a witness was heard. So a short speaker with good witnesses had longer than a long one with none.',source:'Aristotle, Ath. Pol. 67.2–3; Lysias 23.4, 8, 11',sure:'attested'},
  'b2-spring':{title:'Water under the rock',text:'The Klepsydra is a spring in a cleft below the north-west corner of the Acropolis. Around 460 it got a stone basin and a paved court. Its name means “the one that steals water”. The clock in the courts has the same name.',source:'Parsons, Hesperia 12 (1943); Aristophanes, Lysistrata 911–913',sure:'attested'},
  'b2-burnt':{title:'Burnt twice',text:'The Persians burnt the old temple of Athena in 480. In 406/5, a line in Xenophon says, it burnt again. How much of it had been left standing for seventy years, and whether he really wrote that line, nobody can say for certain.',source:'Herodotos 8.53; Xenophon, Hellenika 1.6.1',sure:'disputed'},
};
