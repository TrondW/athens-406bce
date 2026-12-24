// Nine small matters that begin with an ordinary meeting in the street. The
// people who ask are neighbours (src/life/people/); their bodies are placed by
// that plugin, their names here begin with "p-".
//
// Everybody in these matters is invented, and so is every word. What is
// attested stands in `evidence` with its source, and in the lessons.
import {people as neighbours} from '../life/people/neighbours.js';
import {draw} from '../life/people/drawings.js';

export const people={...neighbours,
  'p-phormion':{name:'Phormion, nine years old',called:'the boy with the wood',who:{seed:2417,sex:'men',age:'child',dress:'tunic',cloth:0x9d8f6d,border:0x4a5a63,shod:false,tall:.74}},
  'p-informer':{name:'A man with a thin beard',called:'the man who has walked past three times',who:{seed:2423,sex:'men',age:'adult',head:'C',dress:'himation',cloth:0x57524a,border:0x2b2925,pattern:0,shod:true,tall:.98}},
};
export const things={
  garlic:{name:'A basket of garlic',text:'Very big. Local, she says.'},
  gutterNail:{name:'A bent nail',text:'It held the gutter. There is a yellow thumb on the head of it.'},
  juryToken:{name:'A token',text:'A letter on one side. It smells of sprats.'},
  savings:{name:'A jar with a cloth in its mouth',text:'Getas’s. It is heavier than it looks, and it does not rattle.'},
};
export const drawings=draw;

const S={
  kleino:[-710.3,-839.1],kleinoLate:[-690,-800],gate:[-672,-774],basket:[-711.1,-840],melinna:[-602.1,-740.3],
  hagne:[-607.1,-794.1],krates:[-610.2,-769.3],lane:[-606,-752],eutychos:[-6640,3860],phaidimos:[-782,-872],lists:[-800,-893],
  euktemon:[-236.7,-427.4],courtBench:[-261.1,-298.8],philokles:[-328,-418],antiphanes:[-301,-464.4],phormion:[-625.6,-741.9],
  autolyke:[640,470],kephisias:[625,545],nausimache:[765,428],phainippos:[560,440],turn:[690,470],
  rhode:[610,480],meidon:[700,455],hides:[750,440],stone:[640,490],
  getas:[-733.8,-514.6],jar:[-758.3,-506.1],bithys:[-6300,3560],skylax:[-378,-498],opsigonos:[-420.6,-395.9],chrysilla:[-622.7,-431.6],
};
export const spots=S;
const side=true;
export const quests=[
 {id:'garlic',side,title:'Local',tale:'Kleino sells garlic that is too big for Attica, and somebody has noticed.',reward:{goods:{onions:2,cheese:1},name:{market:5}},lesson:'megarian-garlic',steps:[
  {id:'lift',do:'find',thing:'garlic-basket',at:S.basket,prompt:'Take the basket',gives:'garlic',task:'Take Kleino’s basket',where:'On the road outside the big gate, beside her.'},
  {id:'gate',do:'talk',scene:'garlic-gate',at:S.gate,hail:4,task:'Carry the garlic in at the big gate',where:'Between the two doors. He will be standing there.'},
  {id:'oven',do:'carry',item:'garlic',thing:'garlic-oven',at:S.melinna,prompt:'Set the basket down',takes:'garlic',task:'Bring the basket to Melinna’s oven',where:'Up the lane inside the gate. Follow the bread.'},
  {id:'back',do:'talk',scene:'garlic-back',at:S.kleinoLate,task:'Tell Kleino that it is in',where:'In the shade of the gate tower, with nothing in her hands.',note:'It is garlic. Whose side the hill is on is a matter of opinion.'},
 ]},
 {id:'gutter',side,title:'The water comes down',tale:'Hagne’s blue goes grey when it rains. Krates lives uphill.',reward:{goods:{cloak:1},name:{potters:6}},lesson:'gutters',steps:[
  {id:'krates',do:'talk',scene:'gutter-krates',at:S.krates,task:'Speak to Krates',where:'At the high end of the lane, outside his workshop.'},
  {id:'look',do:'find',thing:'gutter-board',at:S.lane,prompt:'Feel along the gutter',gives:'gutterNail',task:'Look at the gutter yourself',where:'Where the lane bends, above the corner. It drips even when it does not rain.'},
  {id:'hagne',do:'talk',scene:'gutter-nail',at:S.hagne,task:'Show Hagne what held it',where:'At the low end, by the blue wall.'},
  {id:'settle',do:'talk',scene:'gutter-settle',at:S.krates,takes:'gutterNail',task:'Take her answer up the lane',where:'He will pretend that he has not been waiting.',note:'One man hung the gutter for both of them. They had each been cross with the other for his sake.'},
 ]},
 {id:'letters',side,title:'Seven obols of letters',tale:'Eutychos wants a stone for his brother. He has seven obols and a great deal to say.',reward:{name:{harbour:5,stone:3},skill:{word:1}},lesson:'only-the-name',steps:[
  {id:'price',do:'talk',scene:'letters-price',at:S.phaidimos,task:'Ask Phaidimos what a letter costs',where:'Outside the big gate, among the tombs. Listen for the tapping.'},
  {id:'lists',do:'find',thing:'casualty-list',at:S.lists,prompt:'Read the names',task:'Look how the city does it',where:'A little farther out, where the stones stand in rows.'},
  {id:'words',do:'talk',scene:'letters-words',at:S.eutychos,task:'Tell Eutychos how much seven obols will say',where:'At Zea, by the ship sheds.'},
  {id:'cut',do:'talk',scene:'letters-cut',at:S.phaidimos,task:'Bring Phaidimos the words',where:'He has turned a stone round.',note:'Nobody will ever see the back of it. There is another man’s name there, spelled wrong.'},
 ]},
 {id:'token',side,title:'Three obols',tale:'Euktemon has lost his token, and without it he is only an old man.',reward:{name:{hill:4,market:2},goods:{figs:2}},lesson:'three-obols',steps:[
  {id:'bench',do:'find',thing:'court-bench',at:S.courtBench,prompt:'Look under the bench',task:'Look where he sat yesterday',where:'By the fountain, where he waits for his daughter.'},
  {id:'barber',do:'talk',scene:'token-barber',at:S.skylax,task:'Ask the barber',where:'Skylax, with his stool at the crossroads. Euktemon was shaved.'},
  {id:'fish',do:'talk',scene:'token-fish',at:S.philokles,gives:'juryToken',task:'Ask at the fish',where:'Philokles. He takes anything that is round.'},
  {id:'back',do:'talk',scene:'token-back',at:S.euktemon,takes:'juryToken',task:'Bring Euktemon his token before the court sits',where:'By the door of the court. He has not moved, in case it comes back by itself.',note:'He had paid for sprats with it. He knew. It was the asking that he could not do.'},
 ]},
 {id:'school',side,title:'Nine days absent',tale:'Antiphanes has eleven boys and an empty place on the bench.',reward:{name:{hill:4,potters:3},skill:{word:1}},lesson:'school-hours',steps:[
  {id:'boy',do:'talk',scene:'school-boy',at:S.phormion,task:'Find Phormion',where:'In the lane by the oven. Nine years old, and he will be carrying something.'},
  {id:'oven',do:'talk',scene:'school-melinna',at:S.melinna,task:'Ask Melinna about the boy',where:'She knows who eats and who does not.'},
  {id:'master',do:'talk',scene:'school-master',at:S.antiphanes,task:'Say something to the schoolmaster',where:'At his door, off the great street.',note:'Before sunrise he is not absent. The law says so.'},
 ]},
 {id:'race',side,title:'To the plane tree and back',tale:'Autolyke has one more spring to run in, and nobody will tell her how one wins.',reward:{name:{gods:5,land:2},goods:{figs:3}},lesson:'bears',steps:[
  {id:'trainer',do:'talk',scene:'race-trainer',at:S.kephisias,task:'Ask a trainer how one wins',where:'Kephisias, on the track by Kynosarges.'},
  {id:'cup',do:'talk',scene:'race-cup',at:S.nausimache,task:'Ask at the temple',where:'Nausimache, at Artemis’s, above the Ilissos. She has run this race.'},
  {id:'father',do:'talk',scene:'race-father',at:S.phainippos,task:'Speak to her father',where:'Phainippos, at his garden by the river.'},
  {id:'run',do:'talk',scene:'race-run',at:S.autolyke,task:'Tell Autolyke what you have learned',where:'On the flat ground. She is already standing at the line.',note:'She looked round. She said afterwards that it was only to see whether they were all there.'},
 ]},
 {id:'hides',side,title:'Goat in the river',tale:'Rhode’s linen smells of goat, and the river comes from somewhere.',reward:{name:{market:5,gods:1},goods:{basket:1}},lesson:'hides-in-the-river',steps:[
  {id:'find',do:'find',thing:'hides-root',at:S.hides,prompt:'Pull up what is tied to the root',task:'Follow the smell up the river',where:'Upstream, past the tanner’s, below the temple.'},
  {id:'tanner',do:'talk',scene:'hides-tanner',at:S.meidon,task:'Speak to the tanner',where:'Meidon, by his pits. Breathe through the mouth.'},
  {id:'stone',do:'find',thing:'hides-stone',at:S.stone,prompt:'Read the stone',task:'Read what the stone says',where:'In the bushes, where the linen dries. She hangs sheets on it.'},
  {id:'judge',do:'talk',scene:'hides-swap',at:S.rhode,task:'Tell Rhode what the stone says',where:'At the washing place.',note:'The stone says above. Nobody had asked what happens below.'},
 ]},
 {id:'savings',side,title:'A jar that does not rattle',tale:'Getas has saved for eleven years. The house he belongs to is being sold from under him.',reward:{name:{harbour:6,market:2},skill:{trade:1}},lesson:'paid-to-the-master',steps:[
  {id:'jar',do:'find',thing:'savings-jar',at:S.jar,prompt:'Reach behind the loose stone',gives:'savings',task:'Fetch the jar',where:'By the back door, behind the stone that Getas sits on.'},
  {id:'bithys',do:'talk',scene:'savings-count',at:S.bithys,task:'Take the jar to Bithys',where:'In the Piraeus, by the shrine of Bendis. The Thracians look after their own.'},
  {id:'getas',do:'talk',scene:'savings-told',at:S.getas,takes:'savings',task:'Tell Getas what was in it',where:'On the lane, half way.',note:'Forty of them were copper. The city says that a drachma is a drachma. The city was not selling.'},
 ]},
 {id:'rumour',side,title:'The late Lykos',tale:'It is going round that Lykos is dead. He would like to know since when.',reward:{name:{market:3,hill:3,potters:3}},lesson:'rumour',steps:[
  {id:'skylax',do:'talk',scene:'rumour-barber',at:S.skylax,task:'Ask the barber who told him',where:'Skylax, at the crossroads by the Agora.'},
  {id:'fish',do:'talk',scene:'rumour-fish',at:S.philokles,task:'Ask the fishmonger who told him',where:'Philokles, among the fish.'},
  {id:'clerk',do:'talk',scene:'rumour-clerk',at:S.opsigonos,task:'Ask the Council’s clerk who told him',where:'Opsigonos, outside the Council House.'},
  {id:'home',do:'talk',scene:'rumour-home',at:S.chrysilla,task:'Go back to Chrysilla',where:'At her corner in Melite. She will know before he gets there.',note:'There were two of them on the roll. One came home.'},
 ]},
];
// The people who are only needed for a matter. The neighbours come by themselves.
export const cast=[
  {id:'p-informer',at:[-674.4,-772.2],yaw:-2.4,clip:'folded',with:['garlic','lift','gate']},
  {id:'p-phormion',at:S.phormion,yaw:-.25,clip:'idle',things:[],with:['school','boy','oven']},
];
export const asks=[
  {side:'garlic',who:'p-kleino',scene:'garlic-ask',flag:'garlicJob'},{side:'gutter',who:'p-hagne',scene:'gutter-ask',flag:'gutterJob'},{side:'letters',who:'p-eutychos',scene:'letters-ask',flag:'lettersJob'},
  {side:'token',who:'p-euktemon',scene:'token-ask',flag:'tokenJob'},{side:'school',who:'p-antiphanes',scene:'school-ask',flag:'schoolJob'},{side:'race',who:'p-autolyke',scene:'race-ask',flag:'raceJob'},
  {side:'hides',who:'p-rhode',scene:'hides-ask',flag:'hidesJob'},{side:'savings',who:'p-getas',scene:'savings-ask',flag:'savingsJob'},{side:'rumour',who:'p-chrysilla',scene:'rumour-ask',flag:'rumourJob',want:{met:3}},
].map(a=>({...a,want:{...a.want,asking:a.flag}}));

export const scenes={
 // ---- garlic ----
 'garlic-ask':{who:['p-kleino','lykos'],beats:[
  ['p-kleino','Garlic. Local.'],['lykos','They’re very big.'],['p-kleino','It’s a good year. Locally.'],
  {pause:1.4,say:'She is not looking at him. She is looking past his shoulder.'},
  ['p-kleino','Don’t turn round. Thin beard, dark cloak. He’s gone by three times, and he hasn’t bought anything.',{feel:'afraid'}],
  ['lykos','What does he want?'],['p-kleino','To smell it. If he says it’s from Megara, he goes to the magistrate, and they sell the lot, and he gets his share. He needn’t be right. He only has to be first.'],
  {choose:'garlicJob',options:[
   {say:'Is it from Megara?',value:'asked',then:[{pause:1.2},['p-kleino','It’s from a field. The field’s on a hill. The hill’s got two sides.',{feel:'wry'}],['lykos','Give me the basket.']]},
   {say:'I’ll carry it in for you.',value:'yes',then:[['p-kleino','You haven’t asked where it’s from.'],['lykos','No.'],['p-kleino','You’ve done this before.',{feel:'wry'}]]},
   {say:'I’d rather not be sold with it.',value:'no',then:[['p-kleino','No. I shouldn’t either, if I were you. If I were me, I haven’t any choice.']]},
  ]},
  {if:{garlicJob:['asked','yes']},then:[['p-kleino','To Melinna’s, at the oven. And whatever he asks you, don’t be clever. They love it when you’re clever.']]},
 ]},
 'garlic-gate':{who:['p-informer','lykos'],beats:[
  ['p-informer','That’s a big bulb.'],['lykos','It’s a big basket.'],
  ['p-informer','You don’t see them like that this side of Eleusis. You see them like that at Megara.',{feel:'stern'}],
  {pause:1.2,say:'He takes one out, turns it round and puts it under his nose. He keeps it there rather long.'},
  {choose:'garlicSaid',options:[
   {say:'You know a lot about garlic from Megara.',value:'turn',then:[{pause:1.8},['p-informer','My mother’s from Nisaia.',{feel:'sad'}],['p-informer','She used to hang them over the bed. I haven’t smelt that for, well.'],['lykos','Keep it.'],['p-informer','I can’t keep it. It’d be evidence.'],{pause:1.2},['p-informer','What evidence? It’s a local one. Anybody can see that.',{feel:'wry'}]]},
   {say:'It’s mine. If you want it, you’ll have to say so before a magistrate. So shall I.',value:'stand',then:[['p-informer','And who are you?'],['lykos','Lykos. With a kappa. I rowed at Arginousai. It’s on a list.'],{pause:1.4},['p-informer','They like people like you, this month. In front of a jury.'],['p-informer','Next month they won’t. I can wait.',{feel:'stern'}]]},
   {say:'(Break one open and offer him half.)',value:'share',then:[{pause:2.2,say:'They stand in the biggest gate in Greece and eat raw garlic. It takes a while before either of them can speak.'},['p-informer','That’s from Megara.'],['lykos','Yes.'],['p-informer','I can’t go to a magistrate like this. He’d open a window.',{feel:'wry'}]]},
  ]},
 ]},
 'garlic-back':{who:['p-kleino','lykos'],beats:[
  ['p-kleino','Well?'],['lykos','It’s at Melinna’s. She said, local, and she winked.'],
  {if:{garlicSaid:'turn'},then:[['lykos','His mother’s from Nisaia.'],['p-kleino','Whose?'],['lykos','The one with the beard.'],{pause:1.8},['p-kleino','I know a woman at Nisaia with a son over here. She says that he’s in the law.']],else:[['p-kleino','And him?'],['lykos','He’s gone home. He smells like the rest of us now.']]},
  ['p-kleino','We used to come here every ninth day. My mother, and hers. With a donkey. They’d shout from the bridge, here come the thieves. And then they’d buy the lot.',{feel:'warm'}],
  ['p-kleino','Then somebody passed a decree. After that you came every year and dug up our gardens, with a general. That’s twice a year, some years.'],['lykos','I wasn’t…'],['p-kleino','No. You were in somebody’s kitchen. I know.'],
  {choose:'garlicEnd',options:[
   {say:'How do you go home?',value:'home',then:[['p-kleino','By the hares’ road. Don’t ask me to show you. If you know a road, somebody can ask you about it.']]},
   {say:'What happens when he’s had his next idea?',value:'next',then:[['p-kleino','Then I’m from Salamis, and it’s fennel.',{feel:'wry'}]]},
  ]},
  ['p-kleino','Here. Onions, and a bit of cheese. Those really are local.'],
 ]},
 // ---- the gutter ----
 'gutter-ask':{who:['p-hagne','lykos'],beats:[
  ['p-hagne','What colour’s that?'],['lykos','Blue.'],['p-hagne','Look again.'],['lykos','Greyish.'],
  ['p-hagne','It was blue last night. Then it drizzled. It comes off his roof, along his gutter, round the corner and into my vat, with his sawdust in it.',{feel:'stern'}],
  ['lykos','Whose?'],['p-hagne','Krates’s. Up there. Hear that saw? He does that when I’m talking.'],
  {choose:'gutterJob',options:[
   {say:'Have you told him?',value:'asked',then:[['p-hagne','Every time it rains. For four years.'],['lykos','What does he say?'],['p-hagne','He says, water runs down.'],['lykos','I’ll ask him.']]},
   {say:'I’ll have a word with him.',value:'yes',then:[['p-hagne','Have two. The first one goes in at the ear and comes out as sawdust.',{feel:'wry'}]]},
   {say:'I’m not getting between two neighbours.',value:'no',then:[['p-hagne','Nobody is. That’s where the water is.']]},
  ]},
 ]},
 'gutter-krates':{who:['p-krates','lykos'],beats:[
  ['p-krates','She’s sent you. You’ve a blue elbow.'],['lykos','It’s about the gutter.'],['p-krates','It’s water. It runs down. I didn’t build the hill.'],
  ['lykos','It runs down out of your gutter.'],['p-krates','And if I take the gutter away, it runs into my shop. Do you know what wet oak does? It remembers.'],
  {pause:1.2},['p-krates','I’ll tell you something, so that you don’t hear it from her. There’s a rule. No gutter over the street that drips on people. The ten men who see to the streets can make me take it down. She knows it, and I know that she knows it.',{feel:'tired'}],
  ['lykos','She hasn’t gone to them.'],['p-krates','No.'],
  {choose:'gutterWhy',options:[
   {say:'Why not?',value:'why',then:[['p-krates','Ask her. I’ve been afraid of the answer for four years.']]},
   {say:'Who hung it?',value:'who',then:[['p-krates','It was there. I bought the shop with it on. I’ve never touched it. If I touch it, it’s mine.'],['lykos','It’s hung well.'],['p-krates','It’s hung beautifully. That’s what annoys me.',{feel:'wry'}]]},
  ]},
  ['p-krates','Go and look at it. At the bend. You’ll see that I’m right, and then you’ll get wet.'],
 ]},
 'gutter-nail':{who:['p-hagne','lykos'],beats:[
  ['p-hagne','You’re wet.'],['lykos','This came out of it. Look at the head.'],{pause:2.6,say:'She turns the nail to the light. There is a thumb on it, in yellow. It has lasted better than the iron.',thing:'gutterNail'},
  ['p-hagne','That’s weld. That’s my husband’s yellow. He never washed. I used to find him on the door, on the cups. On me.',{feel:'sad'}],
  ['lykos','He hung Krates’s gutter.'],['p-hagne','He hung it for the man before. For nothing. He came home and said, now that’ll never trouble anybody.'],{pause:1.8},
  ['p-hagne','Four years I’ve been shouting at him, up there. And it’s this one.',{feel:'wry'}],
  {choose:'gutterWay',options:[
   {say:'Do you need water for the vats?',value:'jar',then:[['p-hagne','I carry it from the river. Eleven jars a day. It’s hard water, it grips the wool.'],['lykos','And rain?'],{pause:1.4},['p-hagne','Rain’s soft. Rain’s the best there is. If it came by itself, into a tub, with a lid, and a cloth over it for his sawdust.'],['p-hagne','He’d have thought of that. No. He wouldn’t.']]},
   {say:'It could go straight down, at the bend, into the drain.',value:'drain',then:[['p-hagne','Then it’s the street’s. Yes. That’d be right, and nobody’d have to thank anybody.']]},
   {say:'You could still go to the ten.',value:'law',then:[['p-hagne','And they’d pull it down. With his thumb on it.'],{pause:1.2},['p-hagne','No. Give me that nail. No, you take it. Show it to him.']]},
  ]},
 ]},
 'gutter-settle':{who:['p-krates','lykos'],beats:[
  ['p-krates','What did she say? No. What did she say first?'],['lykos','She said that I was wet.'],{pause:1,thing:'gutterNail'},
  ['lykos','Her husband hung it. That’s his thumb.'],{pause:2.2,say:'Krates looks at the thumb for some time. He puts his own beside it.'},
  ['p-krates','I said to her once, whoever hung that knew what he was doing. She went in and shut the door. I thought that she was being rude.',{feel:'sad'}],
  {if:{gutterWay:'jar'},then:[['lykos','She wants it to run into a tub. With a lid.'],['p-krates','Oak. With a lip. And a grating. I’ve got the boards. I’ve had them for a year, in case.',{feel:'warm'}]],else:[['lykos','It wants a new board at the bend, so that it goes down into the drain.'],['p-krates','I’ve got the board. It’s been leaning there for a year. I was waiting for her to stop shouting, so that it’d look like my own idea.',{feel:'wry'}]]},
  ['p-krates','And the nail goes back in. The same one. I’ll straighten it.'],
  {pause:1.6,say:'Down the lane, somebody has begun to sing. It is not a good voice. Krates picks up his saw, and puts it down again.'},
  ['p-krates','This is for you. She left it with me to be fetched, the winter before last. It’s good wool. She’s never asked for it back, and I’ve never dared to say.'],
 ]},
 // ---- seven obols of letters ----
 'letters-ask':{who:['p-eutychos','lykos'],beats:[
  ['p-eutychos','You’ve sat low. Look at that. You ducked for the beam, and there isn’t a beam.'],['lykos','Where did you sit?'],
  ['p-eutychos','On top. My brother sat under me. Pistias. I dripped on him for two years.'],{pause:1.6},
  ['p-eutychos','They’ll put him on the city’s stone, in the winter. With everybody. But he always wanted something of his own. He had his own spoon.',{feel:'sad'}],
  ['p-eutychos','I’ve got seven obols, and I’ve got it all written. Not written. Here.'],['lykos','Say it.'],
  ['p-eutychos','Pistias, the son of Philon, of Sphettos, the best of brothers, who could whistle with his fingers and never once complained of the drips.'],
  {choose:'lettersJob',options:[
   {say:'That’s a good deal for seven obols.',value:'asked',then:[['p-eutychos','Is it? I don’t know what they cost. Do they cost?'],['lykos','I know a man who cuts them. I’ll ask.']]},
   {say:'I’ll ask what it costs.',value:'yes',then:[['p-eutychos','Ask for a cheap one. No. Ask for a good one, and ask what a cheap one costs.']]},
   {say:'I’m not going up to the city today.',value:'no',then:[['p-eutychos','No. He’s not in a hurry.']]},
  ]},
 ]},
 'letters-price':{who:['p-phaidimos','lykos'],beats:[
  ['p-phaidimos','What did he do?'],['lykos','He rowed. It’s for his brother. He’s got seven obols.'],{pause:1.2},
  ['p-phaidimos','For seven obols I could sharpen the chisel. Say it to me.'],
  ['lykos','Pistias, the son of Philon, of Sphettos, the best of brothers, who could whistle with his fingers and never once complained of the drips.'],
  {pause:2.2,say:'Phaidimos’s lips move. He is not praying. He is counting.'},
  ['p-phaidimos','A hundred and some. I take it by the letter. For seven obols he gets about twenty, if he doesn’t want them deep.'],
  ['p-phaidimos','They all come to me with a speech, and they all go home with a name. Do you know what I think? Go and look how the city does it. A bit farther out, on the left. Read one through. Then come back and tell me what’s missing.'],
 ]},
 'letters-words':{who:['p-eutychos','lykos'],beats:[
  ['p-eutychos','What does it cost?'],['lykos','Seven obols is about twenty letters.'],{pause:1.6},['p-eutychos','That’s only as far as Sphettos.'],
  ['lykos','I went and read the city’s stones. There’s nothing on them. The tribe at the top, and then names. No fathers. No, he was brave. There’s a general in one of them. He’s in the row with the rest.'],
  ['p-eutychos','What’s it like?'],['lykos','It’s like a ship when everybody’s stopped talking.'],{pause:2},
  {choose:'lettersCut',options:[
   {say:'Only his name.',value:'name',then:[['p-eutychos','Pistias. Then a gap. Yes. If somebody wants to know the rest, they can ask me. I’m generally here.',{feel:'sad'}]]},
   {say:'His name, and yours.',value:'both',then:[['p-eutychos','Pistias. Eutychos put it up.'],{pause:1.2},['p-eutychos','Then they’ll know that there was somebody on top of him. He’d say, typical.',{feel:'wry'}]]},
   {say:'His name, and that he could whistle.',value:'whistle',then:[['p-eutychos','Can you say that? On a stone?'],['lykos','It’s nine letters more. He might not cut them deep.'],['p-eutychos','No. It wasn’t very loud.',{feel:'warm'}]]},
  ]},
  ['p-eutychos','Here’s the seven. I’ve counted them so often that they’re thin.'],
 ]},
 'letters-cut':{who:['p-phaidimos','lykos'],beats:[
  ['p-phaidimos','What’s missing?'],['lykos','Nothing.'],['p-phaidimos','No. That’s what I thought, too, when I was cutting them. I thought, somebody’s forgotten something. Then I stood back.'],
  {if:{lettersCut:'whistle'},then:[['lykos','Pistias. He could whistle.'],{pause:1.4},['p-phaidimos','I’ve cut “good” four hundred times. I’ve never cut that.',{feel:'warm'}]],else:[['lykos','This is what he wants. It’s short.'],['p-phaidimos','Then he’s understood it. Most of them want a poem.']]},
  ['lykos','Where will you get a stone for seven obols?'],{pause:2,say:'He walks round a small white slab that is leaning with its face to the wall.'},
  ['p-phaidimos','This one’s cut already. On the other side. It’s the man I spelled wrong. They wouldn’t take it. I’ve been walking round it for eleven years.',{feel:'sad'}],
  ['p-phaidimos','If I set it close to the bank, nobody’ll see the back. They can keep each other company.'],
  {choose:'lettersPaid',options:[
   {say:'Take the seven obols. He’ll want to have paid.',value:'pay',then:[['p-phaidimos','He shall have paid. I’ll take seven, and I’ll owe him one. It’s only right that somebody owes them something.']]},
   {say:'What was the other man called?',value:'who',then:[['p-phaidimos','Lysistratos. I left out the second sigma. You try it, with his mother standing there.'],{pause:1.2},['p-phaidimos','You’re the first one who’s asked.']]},
  ]},
 ]},
 // ---- the juror's token ----
 'token-ask':{who:['p-euktemon','lykos'],beats:[
  {pause:1.4,say:'He has turned his cloak inside out. He shakes it, looks at the ground, and puts it on the wrong way round.'},
  ['p-euktemon','You haven’t trodden on anything? Small? Round?'],['lykos','What is it?'],
  ['p-euktemon','My token. For the court. I show it at the door, they give me my place, and in the evening I hand it back and they give me three obols. Without it I’m an old man with a stick.',{feel:'afraid'}],
  ['lykos','When did you have it last?'],['p-euktemon','Yesterday. I sat by the fountain, I was shaved, I bought supper. It was in my cheek. It’s always in my cheek, with the money.'],
  {choose:'tokenJob',options:[
   {say:'I’ll look. When do they shut the door?',value:'when',then:[['p-euktemon','When the signal goes down. If you’re late, you get nothing, not if you’re Solon. The speakers may come late. They’re paid all the same.',{feel:'wry'}]]},
   {say:'You didn’t swallow it?',value:'joke',then:[{pause:1.4},['p-euktemon','I’ve thought of that. I’d rather that you looked by the fountain first.']]},
   {say:'It’ll turn up.',value:'no',then:[['p-euktemon','That’s what they said about my hair.']]},
  ]},
 ]},
 'token-barber':{who:['p-skylax','lykos'],beats:[
  ['p-skylax','Euktemon? He sat there. Two hairs, and he wanted them both cut. He told me the one with the goat.'],['lykos','Did he drop something? A token?'],
  ['p-skylax','He’d have had to stop talking first. No. He went off that way, with his tongue in his cheek. He could smell sprats.'],
  ['p-skylax','But listen. If he hasn’t got it, he doesn’t sit. And if he doesn’t sit, his daughter hears of it. She counts on that three obols. It’s her barley.',{feel:'tired'}],
  ['p-skylax','I only say it because you looked as if you were laughing.'],
 ]},
 'token-fish':{who:['p-philokles','lykos'],beats:[
  ['p-philokles','Sprats? They’re looking at you.'],['lykos','Did an old man buy some last night? With a stick?'],['p-philokles','Euktemon. An obol’s worth. He put it in my hand all wet, and he went off very quickly.'],
  {pause:1.8,say:'Philokles goes through his own cheek with one finger. He lays them out on a wet board: an obol, an obol, a half, and something that is not an obol.',thing:'juryToken'},
  ['p-philokles','That’s not money.'],['lykos','No.'],['p-philokles','I’ve been had by a juror.',{feel:'stern'}],
  {choose:'tokenPaid',options:[
   {say:'He’ll have been in a hurry. He can’t see well.',value:'eyes',then:[['p-philokles','He can see a bad sprat at ten paces.'],{pause:1.2},['p-philokles','All right. He can’t see well. Take it, before I look at it again.',{feel:'wry'}]]},
   {say:'He hadn’t got an obol.',value:'poor',then:[{pause:1.8},['p-philokles','He could have said.'],['lykos','Would you, to all of them?'],['p-philokles','No. I’d have shouted at the fish.',{feel:'sad'}],['p-philokles','Give it back to him. Say that you found it by the fountain.']]},
   {say:'What’s an obol’s worth of sprats to you?',value:'worth',then:[['p-philokles','An obol. That’s how it works.'],['p-philokles','Tell him that I’ll come before him one day, and then I want to see him remember it.']]},
  ]},
 ]},
 'token-back':{who:['p-euktemon','lykos'],beats:[
  ['lykos','Is this it?'],{pause:1.6,say:'Euktemon looks at it, and smells it, and looks at him.',thing:'juryToken'},['p-euktemon','Where was it?'],
  {choose:'tokenSaid',options:[
   {say:'By the fountain. Under the bench.',value:'fountain',then:[{pause:2},['p-euktemon','Yes. That’s where I’ll have dropped it.'],['p-euktemon','It’s a kindness. I’ve heard so many people lie. I know a good one.',{feel:'warm'}]]},
   {say:'In a fishmonger’s mouth.',value:'fish',then:[{pause:2},['p-euktemon','I’d told my daughter that I’d eaten. She’d told me that she had. There were the two of us, lying across an empty table.',{feel:'sad'}],['p-euktemon','So I bought sprats. They don’t take pebbles.']]},
  ]},
  ['p-euktemon','They were going to try a man today. For hiding corn. He’s guilty, I’ve seen his chin. And I stood here and thought, if somebody asks me what I did last night.'],
  {pause:1.4,say:'Behind the door somebody calls out that they are about to close it.'},
  ['p-euktemon','I’ll be careful with him. I’ll listen right down to the last of the water. Take these figs. They were for the long speech.',{feel:'warm'}],
 ]},
 // ---- the boy who will not go to school ----
 'school-ask':{who:['p-antiphanes','lykos'],beats:[
  ['p-antiphanes','Eleven. Count them. Eleven.'],['lykos','I can only see their backs.'],['p-antiphanes','So can I, mostly. There should be twelve. Phormion. Nine years old, and nine days gone.'],
  ['lykos','Ill?'],['p-antiphanes','His mother paid me yesterday. She said, is he learning? I said, he’s very quiet.',{feel:'wry'}],
  {pause:1.2},['p-antiphanes','I should have told her. But then she’d have asked for the money back, and I’ve eaten it.',{feel:'tired'}],
  {choose:'schoolJob',options:[
   {say:'Do you hit them?',value:'asked',then:[{pause:1.4},['p-antiphanes','One. Once. He’s a general now. No. I shout Homer at them. It’s worse, but it doesn’t leave a mark.'],['lykos','I’ll find him.']]},
   {say:'Where does he live?',value:'yes',then:[['p-antiphanes','By the big gate, up the lane with the oven. His father’s with the ships. He’s a boy with ears. You’ll know him.']]},
   {say:'I’d have stayed away too.',value:'no',then:[['p-antiphanes','Everybody says that. And then they come to me with a letter, and ask me what it says.']]},
  ]},
 ]},
 'school-boy':{who:['p-phormion','lykos'],beats:[
  ['p-phormion','I’m not Phormion.'],['lykos','I haven’t asked.'],['p-phormion','You were going to. They all look at my ears first.',{feel:'afraid'}],
  ['lykos','He says that you’ve been very quiet for nine days.'],{pause:1.4},['p-phormion','I’m working.'],['lykos','At what?'],
  ['p-phormion','I read. For people. There are eleven women in this lane with somebody on the ships. Letters come, or lists. They can’t read them, and they don’t want to ask a man. I stand on the step and I read it. They give me half an obol, or an egg.'],
  ['lykos','And if it’s bad?'],['p-phormion','I read it slower.',{feel:'sad'}],
  {choose:'schoolAsk',options:[
   {say:'Does your mother know?',value:'mother',then:[['p-phormion','She gets the eggs. She thinks that they’re from him.']]},
   {say:'When do they come to you?',value:'when',then:[['p-phormion','Early. Before it’s light, when they fetch water. And then all day, because they talk.']]},
   {say:'Read me something.',value:'read',then:[{pause:1.8,say:'There is a scratched line on the wall behind them. The boy reads it at once, and goes red, and says that it is about a donkey.'},['lykos','That’s quicker than your teacher.'],['p-phormion','He knows more of it by heart. That’s different.']]},
  ]},
  ['p-phormion','If you tell him, he’ll tell her. And if she knows, then there’s nobody to read it to them.'],
 ]},
 'school-melinna':{who:['p-melinna','lykos'],beats:[
  ['p-melinna','Hold this. You’ve been talking to my reader.'],['lykos','You know about it?'],['p-melinna','It’s my step that he stands on. He read me mine, in the spring. Both of them, on one list. He’d seen it before I had, and he said, shall I read it now, or when the bread’s done?',{feel:'sad'}],
  {pause:1.6},['p-melinna','I said, when the bread’s done.'],
  ['lykos','He should be in school.'],['p-melinna','He should. They all come here for water-time. It’s dark still. By the time that the sun’s on that jar, he’s finished. The rest of the day he only stays because nobody’s told him that he can go.'],
  ['p-melinna','When does that school begin?'],['lykos','I don’t know.'],['p-melinna','Well, there’s a law about it. My brothers used to swear by it. Not before it’s light, and shut before it’s dark. So that nobody has children in there with a lamp and no witnesses.'],
  ['p-melinna','Go on. You’re a man who can carry two things. Work it out.',{feel:'wry'}],
 ]},
 'school-master':{who:['p-antiphanes','lykos'],beats:[
  ['p-antiphanes','You’ve found him. He’s run away to sea.'],['lykos','He’s two streets from his mother. He reads people their letters.'],{pause:1.8},['p-antiphanes','Who to?'],['lykos','The women with somebody on the ships.'],
  {pause:1.6},['p-antiphanes','I had them on “sing, goddess, the anger”. And he was out there, doing that.',{feel:'sad'}],
  {choose:'schoolWay',options:[
   {say:'By law you can’t open before sunrise.',value:'law',then:[['p-antiphanes','Of course I can’t. It’s cut in stone.'],['lykos','He’s finished by sunrise.'],{pause:1.8},['p-antiphanes','Then before sunrise he isn’t absent. He’s merely early.',{feel:'warm'}],['p-antiphanes','That’s the first useful thing that anybody’s ever got out of that law.']]},
   {say:'Let him teach the others that.',value:'teach',then:[['p-antiphanes','What? Reading?'],['lykos','Reading slower.'],{pause:1.8},['p-antiphanes','I’ve eleven boys who can shout it. Not one of them’s ever had to look up in between.'],['p-antiphanes','After sunrise, then. It’s the law. Before that, he can do as he likes.']]},
   {say:'You’ve been paid for nine days. Go and get him yourself.',value:'go',then:[{pause:1.4},['p-antiphanes','That’s fair. That’s horribly fair.'],['p-antiphanes','I’ll go before it’s light. I’m not allowed to open before that anyhow. I’ll stand at the back, and hear him.']]},
  ]},
  ['p-antiphanes','What does he do when it’s bad?'],['lykos','He asks if he should read it now, or when the bread’s done.'],{pause:2.2},['p-antiphanes','Homer hasn’t got that.'],
 ]},
 // ---- the girl who runs ----
 'race-ask':{who:['p-autolyke','lykos'],beats:[
  ['p-autolyke','Count!'],{pause:1.8,say:'She has gone to the plane tree and come back before he has thought of a number.'},['p-autolyke','Well?'],['lykos','Eleven.'],['p-autolyke','You count slowly.'],
  ['p-autolyke','There’s the race. For Artemis. In the yellow dress. I’m ten, so it’s my last one. After that you’re not a bear any more, you’re a girl.'],
  ['p-autolyke','Philte’s got longer legs, and she’s stupid, and she always wins. How do you win if your legs are shorter?',{feel:'stern'}],
  {choose:'raceJob',options:[
   {say:'I don’t know. I’ve only ever rowed.',value:'asked',then:[['p-autolyke','Did you win?'],['lykos','Yes.'],['p-autolyke','Then you know. You just don’t know that you know. Go and ask somebody.']]},
   {say:'I’ll ask a trainer.',value:'yes',then:[['p-autolyke','He won’t tell you if it’s for a girl. Say that it’s for a horse.',{feel:'wry'}]]},
   {say:'Ask your father.',value:'no',then:[['p-autolyke','He says, walk.']]},
  ]},
 ]},
 'race-trainer':{who:['p-kephisias','lykos'],beats:[
  ['p-kephisias','Knees.'],['lykos','It isn’t for me. It’s for somebody with short legs.'],['p-kephisias','How old?'],['lykos','Ten.'],['p-kephisias','Boy?'],
  {choose:'raceSaid',options:[
   {say:'A girl. For Artemis.',value:'girl',then:[{pause:1.2},['p-kephisias','I train men. In there, with a roof and a god.'],['p-kephisias','I can’t help it if somebody’s standing here while I shout at that post.',{feel:'wry'}]]},
   {say:'A horse.',value:'horse',then:[['p-kephisias','A ten-year-old horse with short legs.'],['p-kephisias','I’ve seen that horse. She goes past here every morning, and I’ve never been able to catch her on the time.',{feel:'warm'}]]},
  ]},
  ['p-kephisias','Short legs, short steps. Many. And let the long one go in front as far as the turn. Long legs can’t turn. They go out wide, like a cart. You go inside, close, with your hand on the post.'],
  ['p-kephisias','And then don’t look round. Whoever looks round has given away a step. I looked round at Nemea.',{feel:'sad'}],
  ['lykos','What did you see?'],['p-kephisias','Two men. In front of me.'],
 ]},
 'race-cup':{who:['p-nausimache','lykos'],beats:[
  ['p-nausimache','You’ve come about the gardener’s girl. You’ve got her dust on you.'],['lykos','She wants to know how one wins.'],['p-nausimache','Does she? Wait.'],
  {pause:2.4,say:'She comes back with a little cup, no bigger than a fist, with two ears. There are girls on it, running, with short dresses and a palm tree. The paint is poor.'},
  ['p-nausimache','We each had one. You burn something in it. Look. That one’s in front, and that one, and this one here’s turned her head.'],['lykos','She’s looking round.'],
  ['p-nausimache','They paint one like that on nearly all of them. I asked the priestess why. She said, because it’s not a race against each other, silly. You run from something. You’re wild, and then you’re not.',{feel:'warm'}],
  {pause:1.6},['p-nausimache','I came last. I was looking round the whole way. I didn’t want it to be over.'],
  ['p-nausimache','Tell her what you like. But tell her that afterwards they take the yellow dress away, and that nobody ever says so beforehand.',{feel:'sad'}],
 ]},
 'race-father':{who:['p-phainippos','lykos'],beats:[
  ['p-phainippos','Is she with you?'],['lykos','She’s at the line.'],['p-phainippos','She’s always at the line. She’ll be eleven. Then twelve. There’s a man at Agryle who’s asked already. He’s got a well.'],
  ['lykos','What did you say?'],['p-phainippos','I said, she’s a bear. He laughed. I wasn’t joking.',{feel:'tired'}],
  ['p-phainippos','I tell her to walk, so that it won’t be so sudden. When she has to.'],
  {choose:'raceFather',options:[
   {say:'Come and count for her. I count slowly.',value:'count',then:[{pause:1.8},['p-phainippos','I’ve counted. From here, behind the beans. She’s never seen me. It was nine, the day that the wind dropped.',{feel:'warm'}],['p-phainippos','All right. I’ll come round the front.']]},
   {say:'She’s got one more spring.',value:'spring',then:[['p-phainippos','I know how many she’s got. I grow things.']]},
   {say:'Say it to her as you’ve said it to me.',value:'say',then:[['p-phainippos','What? That I’m, what?'],['lykos','That it isn’t the running.'],{pause:1.6},['p-phainippos','She’d ask me what it is, then.']]},
  ]},
 ]},
 'race-run':{who:['p-autolyke','lykos'],beats:[
  ['p-autolyke','Well? What did he say to the horse?'],['lykos','Short steps, and many. Let the long one go in front till the turn. Then inside, with your hand on the tree.'],['p-autolyke','I do touch the tree!'],
  {choose:'raceWord',options:[
   {say:'And don’t look round.',value:'dont',then:[['p-autolyke','Why would I look round? They’re behind me.']]},
   {say:'And there’s a cup with a girl on it who looks round.',value:'cup',then:[['p-autolyke','Does she win?'],['lykos','It doesn’t say. She’s the only one who sees the others.'],{pause:1.4},['p-autolyke','Hm.']]},
   {say:'And afterwards they take the yellow dress away.',value:'dress',then:[{pause:2},['p-autolyke','I know. I’ve sewn a bit of the hem into my other one. Don’t tell.',{feel:'wry'}]]},
  ]},
  {pause:3.6,say:'They run it the next morning, four girls and a dog. The long one is in front as far as the tree. At the tree there is a good deal of dust, and Autolyke comes out of it first.'},
  {pause:3.2,say:'Three steps from the end she looks round. It costs her one. She wins by the other two.'},
  ['p-autolyke','I looked.',{feel:'warm'}],['lykos','I saw.'],['p-autolyke','I wanted to see if they were all there.'],
  {if:{raceFather:'count'},then:[{pause:1.8,say:'By the bean poles a man in a straw hat is holding up eight fingers. He seems to have something in his eye.'}],else:[['p-autolyke','Here. They’re from the temple tree. I ran up.']]},
 ]},
 // ---- hides in the river ----
 'hides-ask':{who:['p-rhode','lykos'],beats:[
  ['p-rhode','Smell that.'],['lykos','It’s a sheet.'],['p-rhode','It’s a bride’s sheet. Smell it.'],{pause:1.2},['lykos','Goat.'],
  ['p-rhode','Goat! I’ve washed it three times, and each time it’s more of a goat.',{feel:'stern'}],['p-rhode','It’s in the water. It comes down in the mornings. By noon it’s gone. I’ve stood here for twelve years, I know this river as you’d know a husband.'],
  {choose:'hidesJob',options:[
   {say:'What’s up there?',value:'asked',then:[['p-rhode','The tanner. Then the temple. Then nothing. I don’t want to say who it is. I only want it to stop.'],['lykos','I’ll walk up.']]},
   {say:'I’ll follow my nose.',value:'yes',then:[['p-rhode','Take it with you, then. Mine’s given up.',{feel:'wry'}]]},
   {say:'The bride might like goats.',value:'no',then:[['p-rhode','The bride’s mother doesn’t.']]},
  ]},
 ]},
 'hides-tanner':{who:['p-meidon','lykos'],beats:[
  ['p-meidon','You’ve got wet hands.'],['lykos','There are nine hides tied to a root, up by the temple.'],{pause:1.8},['p-meidon','Are there?'],['lykos','They’ve got your knot in them.'],
  ['p-meidon','My well’s gone dry. The city wants nine hundred by the new moon. Shields, straps, the leather for the oar-holes. They sent a man with a list, and he held his nose while he read it to me.',{feel:'tired'}],
  ['p-meidon','A hide has to lie in running water. A day, two. I put them in at night, high up, where nobody would see. I can’t smell it. I thought that it’d be gone by the time it got down to her.'],
  ['lykos','You know that it gets down to her.'],{pause:1.6},
  {choose:'hidesTalk',options:[
   {say:'Why didn’t you ask her?',value:'ask',then:[['p-meidon','She stands up-wind when I go by. Everybody does. But she does it kindly. She pretends that she’s looking at something.',{feel:'sad'}]]},
   {say:'It’s forbidden, isn’t it?',value:'law',then:[['p-meidon','There’s a stone about it. She hangs her sheets on it. I’ve never read it. When I come near, people think that I’m going to touch the washing.',{feel:'wry'}]]},
  ]},
  ['p-meidon','I’ll take them out. And then there’ll be nine hundred men with no leather on the oar-hole, and the sea coming in at your elbow. You know what that’s like.'],['lykos','Yes.'],
 ]},
 'hides-swap':{who:['p-rhode','lykos'],beats:[
  ['p-rhode','Well? Who was it?'],['lykos','What does it say on this stone?'],['p-rhode','That? It’s a stone. It’s got a good edge for blankets.'],
  ['lykos','It says that nobody’s to soak hides in the Ilissos above the precinct of Herakles. Nor tan them. Nor throw what’s left in the river.'],{pause:1.4},
  ['p-rhode','I’ve been hanging sheets on the law.',{feel:'wry'}],['p-rhode','So it’s him. And I can have him fined.'],
  {choose:'hidesWay',options:[
   {say:'It says above. It doesn’t say anything about below.',value:'below',then:[{pause:1.8},['p-rhode','Below the precinct. That’s where I am.'],['lykos','Yes.'],['p-rhode','And above it, there’s nobody. With clean water, and a flat stone.'],{pause:1.4},['p-rhode','You mean that we should change places.'],['p-rhode','Twelve years! There’s a hollow here where I kneel.'],['p-rhode','It’s shallow up there, though. And there’s sun. Oh, he’ll have to carry my basins. I’m not carrying them. He can hold his breath.',{feel:'warm'}]]},
   {say:'His well’s dry. He’s ashamed.',value:'shame',then:[['p-rhode','Is he? He always looks so cross.'],['lykos','He says that you’re the only one who stands up-wind kindly.'],{pause:2},['p-rhode','He noticed that.'],['p-rhode','He can lay them in down there, below me. Below the sanctuary nobody’s ever minded. He need only ask. He need only say good morning, first.']]},
   {say:'You can. Then nine hundred oars will leak.',value:'oars',then:[['p-rhode','That’s not my…'],{pause:1.4},['p-rhode','I had one on the ships. I washed for him before he was anything to me. No. He can put them in below me. It isn’t forbidden there. I’ll tell him myself. I’ll stand on whichever side I like.']]},
  ]},
  {pause:1.8,say:'Up by the pits, the tanner is looking very hard at a bucket. Rhode wipes her hands and goes up the path. She does not go round by the windward side.'},
 ]},
 // ---- the savings ----
 'savings-ask':{who:['p-getas','lykos'],beats:[
  ['p-getas','Don’t stop. Stand there as if you were tying your sandal.'],['lykos','I’m tying my sandal.'],
  ['p-getas','They’ve sold the horses. They’ve sold the couches. Next it’s the people. I carry the silver, so I know in what order it goes.',{feel:'tired'}],
  ['p-getas','I’ve got a jar. Four obols in six are his. What’s left over I’ve put by. Eleven years. It comes to a hundred and fifty drachmas, and that’s what I cost.'],
  ['lykos','Then pay him.'],['p-getas','If I say that I’ve got it, it’s his. The jar’s his, the hands that saved it are his. He’s a decent man. He’d be sorry. He’d take it.'],
  {choose:'savingsJob',options:[
   {say:'Where should it go?',value:'yes',then:[['p-getas','To Bithys, in the Piraeus, by our goddess. He’s free. He’s got a lodge there, with a chest and three keys. If he comes to the door with it, and says, I’m buying that one, then it’s a sale.']]},
   {say:'You’d trust me with that?',value:'asked',then:[{pause:1.4},['p-getas','You were given it for rowing. I’d a cold that week, I’ve heard that one, it’s a joke that goes round. I didn’t have a cold. Nobody asked me. So I watch those of you who got through the door. You don’t shut it behind you.',{feel:'sad'}],['p-getas','To Bithys. At the shrine of Bendis.']]},
   {say:'I can’t carry that.',value:'no',then:[['p-getas','No. It’s heavy. Tie the other one, too, then it looks right.']]},
  ]},
 ]},
 'savings-count':{who:['p-bithys','lykos'],beats:[
  ['p-bithys','This is Getas’s.'],['lykos','How do you know?'],['p-bithys','It’s been in here.'],{pause:1.6,say:'He touches the side of his head. Then he pulls out the cloth, and pours the coins on to a goatskin, and begins to bite.',thing:'savings'},
  ['p-bithys','Good. Good. Good. Ah.',{feel:'stern'}],['lykos','What?'],['p-bithys','Copper. This is the new money. The city says that it’s a drachma, and the city pays with it. The city doesn’t like to be paid with it.'],['lykos','He said a hundred and fifty.'],['p-bithys','It is a hundred and fifty. He can count. He didn’t say of what. He was hoping that nobody would ask.'],
  {pause:2.2,say:'He goes on. At the end there are two heaps. One of them is forty.'},
  ['p-bithys','A hundred and ten that are silver. Forty that are a promise. His master will want silver. Everybody who sells a man wants silver.'],
  {choose:'savingsWay',options:[
   {say:'Can the lodge lend it?',value:'lend',then:[{pause:1.4},['p-bithys','There are thirty of us. Each has his own jar, and his own brother. I’ll ask. They’ll say no. Then I’ll tell them about the forty, and they’ll go home and look into their own.'],['p-bithys','And then they’ll come back. We’re like that. We need to be angry first.',{feel:'warm'}]]},
   {say:'What does a man cost, this month?',value:'price',then:[{pause:1.2},['p-bithys','That’s a cold question. It’s a good one. Barley is up. Whoever sells couches can’t feed mouths. A man of forty, with a back? Less than in spring. He was bought for a hundred and fifty. He isn’t a hundred and fifty now.'],['p-bithys','A hundred and ten, in silver, on the table, today. I’ll say that it’s my last word. I’ll sweat.',{feel:'wry'}]]},
  ]},
  ['p-bithys','Take him back the forty. A man should know what he was paid with.'],
 ]},
 'savings-told':{who:['p-getas','lykos'],beats:[
  ['p-getas','Tie your sandal.'],['lykos','Forty of them are copper.'],{pause:2.6,say:'He puts the buckets down. It is the first time that anybody has seen him put them both down.',thing:'savings'},
  ['p-getas','I know. The ones for the night work. They said, it’s the same, it’s the law. I thought, if I put them at the bottom.',{feel:'sad'}],
  {if:{savingsWay:'lend'},then:[['lykos','The lodge will put in the rest. Bithys says that they need to be angry first.'],['p-getas','Then I’d owe thirty men, instead of one.'],['lykos','Is that worse?'],{pause:1.6},['p-getas','No. Thirty, you can look in the eye.']],
   else:[['lykos','Bithys says that you’ve got cheaper.'],{pause:1.6},['p-getas','Have I?'],['lykos','Because of the barley. A hundred and ten.'],['p-getas','I’ve been saving for eleven years for a price, and it’s come down to meet me. It’s the first time that anything ever has.',{feel:'wry'}]]},
  {pause:2.4,say:'Bithys comes on the third day, in his good cloak, and sweats, and says that it is his last word. It is done at the back door, between two deliveries.'},
  ['p-getas','He asked me what I’d do now. I said, I’d go for a walk. He said, but who’ll fetch the water? He really didn’t know.'],
  {choose:'savingsName',options:[
   {say:'What were you called, before?',value:'name',then:[{pause:2.4},['p-getas','I’ll tell you. But not in the street. I’ve got to get used to answering to it.',{feel:'warm'}]]},
   {say:'And who does fetch the water?',value:'water',then:[['p-getas','I do. Till the new moon. Only now he has to say please. He’s learning it. It’s a hard word when you start late.',{feel:'wry'}]]},
  ]},
  ['p-getas','You carried it, and it was all there. Both kinds. I’ll say so, wherever people like me are standing about. There are a lot of us, and we stand about everywhere.'],
 ]},
 // ---- the rumour ----
 'rumour-ask':{who:['p-chrysilla','lykos'],beats:[
  {pause:1.6,say:'She takes a step back, and puts out one finger, and touches him on the arm.'},
  ['p-chrysilla','Warm.'],['lykos','What?'],['p-chrysilla','You’re dead. Didn’t you know? I had it this morning. Drowned at Arginousai, and the man who’s going about in his sandals is somebody else.',{feel:'wry'}],
  ['lykos','Who?'],['p-chrysilla','That’s what they’re asking. A runaway, one says. A Megarian, says another. I said, he turns left at the herm, a dead man wouldn’t bother.'],
  ['lykos','Who told you?'],['p-chrysilla','Skylax. The barber. But he always has it from somebody. It isn’t funny, my dear. If that gets as far as the clerks, you’re nobody’s, and then you’re anybody’s.',{feel:'stern'}],
  {choose:'rumourJob',options:[
   {say:'Then I’ll go and ask who told him.',value:'yes',then:[['p-chrysilla','Ask nicely. Nobody’s ever begun a rumour. They’ve all only passed it on.']]},
   {say:'How do you stop a thing like that?',value:'asked',then:[['p-chrysilla','Stop her? She’s a goddess. Rumour. She’s got an altar here, on the way to the market. You don’t stop her. You find out what she’s eaten.'],['lykos','I’ll begin with the barber.']]},
   {say:'Let them talk.',value:'no',then:[['p-chrysilla','Oh, they will. I only thought that you might like to say something at your own funeral.']]},
  ]},
 ]},
 'rumour-barber':{who:['p-skylax','lykos'],beats:[
  ['p-skylax','Ah! Sit down! How are you? I mean, how are you?'],['lykos','Dead, I hear.'],['p-skylax','I said that it wasn’t true. I told everybody. I must have told forty people that it wasn’t true.',{feel:'wry'}],
  ['lykos','Who told you?'],['p-skylax','I never say who…'],{pause:1.6,say:'Lykos sits down on the stool. He does not say anything. Skylax lasts about as long as it takes to sharpen a razor.'},
  ['p-skylax','Philokles. The fish. But he didn’t say a runaway. That was me. I thought that it wanted something.',{feel:'tired'}],
  ['lykos','What did he say?'],['p-skylax','He said, there’s something not right about Lykos’s name. That was all. You can’t give a customer that. It’s like half a haircut.'],
 ]},
 'rumour-fish':{who:['p-philokles','lykos'],beats:[
  ['p-philokles','You’re looking well!'],['lykos','For a drowned man.'],['p-philokles','Who said drowned? I never said drowned. I said that there was one drowned on the list with your name. That’s quite different.'],
  ['lykos','What list?'],['p-philokles','The clerk was here. The Council’s one. He bought one sprat. He always buys one. He looked at it and said, that’s odd, there’s a Lykos too many.'],['p-philokles','So I said it to Skylax, to have something to say. You feel such a fool, being shaved and not talking.',{feel:'wry'}],
  {choose:'rumourFish',options:[
   {say:'Did he say too many, or two?',value:'two',then:[{pause:1.8},['p-philokles','Two. Too many. There was a mule going by.',{feel:'afraid'}],['p-philokles','Two. He might have said two.']]},
   {say:'And you didn’t ask him what he meant?',value:'ask',then:[['p-philokles','He was looking at the sprat. You don’t like to come between them.']]},
  ]},
 ]},
 'rumour-clerk':{who:['p-opsigonos','lykos'],beats:[
  ['p-opsigonos','If it’s about a list, you’re not on it. Oh. You are. You’re on it twice.'],['lykos','That’s what I’ve come about.'],
  ['p-opsigonos','Two of them. Lykos, freed, of the Halkyone. That’s you, with a kappa. And Lykos, freed, of the, what is it, of the Eleutheria. He’s got a mark beside him. He didn’t come back.',{feel:'sad'}],
  ['p-opsigonos','I only said to the fishmonger, there are two. I’m to cut one name, and I didn’t want to cut the wrong one. I went to buy my sprat, and I was thinking about it.'],
  {pause:1.8},['lykos','Had he anybody?'],['p-opsigonos','It doesn’t say. It says, one Lykos, a miner, Laureion, a hundred drachmas. It’s all we’ve got. I looked in every jar.'],
  {choose:'rumourName',options:[
   {say:'Leave us both on it.',value:'both',then:[['p-opsigonos','One’s dead.'],['lykos','They were both freed.'],{pause:1.8},['p-opsigonos','There’s no rule against it. There’s a rule against nearly everything, but not that. Two, then. One under the other.']]},
   {say:'How did you spell him?',value:'spell',then:[['p-opsigonos','Like you.'],['lykos','Then write, of the Eleutheria, after his. So that somebody can find him.'],['p-opsigonos','Nobody’s asked for him.'],['lykos','I have.'],{pause:1.4},['p-opsigonos','That’s true. I’ll put that down, too. Asked for, once.',{feel:'warm'}]]},
  ]},
 ]},
 'rumour-home':{who:['p-chrysilla','lykos'],beats:[
  ['p-chrysilla','There were two of you.'],['lykos','How do you know that?'],['p-chrysilla','It’s a quick street. And? What shall I say? They’ll be here for water in a moment, all of them. Whatever I say now, by tonight it’s in the Piraeus.'],
  {pause:1.2,say:'It is true. One can hear the jars.'},
  {choose:'rumourSent',options:[
   {say:'Say that there was another Lykos, and that he was a miner, and he rowed.',value:'other',then:[{pause:1.8},['p-chrysilla','That’s not a rumour. That’s only sad.'],['p-chrysilla','I’ll tell it well, though. By the evening he’ll have had red hair and a sweetheart at Sounion. He’d better have. He’s got nobody else to see to it.',{feel:'warm'}]]},
   {say:'Say that a clerk made a slip.',value:'slip',then:[['p-chrysilla','Nobody walks three streets for a clerk.'],['p-chrysilla','I’ll say that the clerk was in love. It comes to the same thing, and they’ll believe it.',{feel:'wry'}]]},
   {say:'Say that I’m warm.',value:'warm',then:[['p-chrysilla','Ha! Yes. That they’ll want to check. You’ll be prodded for a week, my dear. Then they’ll be ashamed, and bring you soup.',{feel:'warm'}]]},
  ]},
  ['p-chrysilla','You asked each of them who told him. Nobody does that. They get such a fright. It’s like turning over a stone and saying good morning.'],
 ]},
};

// What is attested, and what is ours. Laws in the Constitution of the
// Athenians are described there as they stood about 325 BC.
export const evidence={
 garlic:{known:[
   ['Informers denounced garlic, cucumbers, hares and salt as Megarian, and they were sold off the same day.','Aristophanes, Acharnians 519-522 (425 BC)'],
   ['A Megarian in the same play is caught by an informer in the market. The Megarians’ garlic had been dug up in Athenian raids.','Aristophanes, Acharnians 760-763, 818-828'],
   ['Whoever denounced forbidden goods got a share of what was sold. One half is the figure for the fourth century.','[Demosthenes] 58.13']],
  ours:'Kleino, the man with the thin beard and his mother at Nisaia. That Megarian goods were still being denounced in 406 is likely while the war lasted, but no source of that year says so.'},
 gutter:{known:[['Ten overseers of the city kept people from hanging gutters over the street that emptied on to it.','[Aristotle], Constitution of the Athenians 50.2'],
   ['Neighbours went to court about water that ran from one property on to another.','Demosthenes 55 (Against Kallikles)'],['Weld is a yellow dye plant.','Vitruvius 7.14.2, four centuries later']],
  ours:'Hagne, Krates and the thumb on the nail. Whether the overseers’ rule about gutters was in force by 406 is not known. That rain water dyes better than river water is craft knowledge, not an ancient text.'},
 letters:{known:[['The city buried its war dead together and put their names on stone, tribe by tribe, without father or deme.','Thucydides 2.34; Inscriptiones Graecae I3 1144, 1147'],
   ['Generals stand in the same lists as the others, with only their title added.','Inscriptiones Graecae I3 1147, the tribe Erechtheis, about 460 BC'],['On Delos, a century later, stone-cutters were paid by the number of letters.','Accounts of Delos, 302 and 279 BCE: Berti, Historika 3 (2013)']],
  ours:'Eutychos, Pistias and Phaidimos, the price, and the stone with another name on its back. What a private stone cost in 406 is not known. A stone used a second time is common.'},
 token:{known:[['Jurors were paid three obols for a day, and whoever came after the signal got nothing.','Aristophanes, Wasps 689-690 (422 BC)'],['For many old men it was their food for the day.','Aristophanes, Wasps 300-315'],
   ['Each juror was given a token as he went in, and got his pay for it as he went out.','[Aristotle], Constitution of the Athenians 65.2, 68.2, 69.2'],['Small coins were carried in the mouth. A juror in a comedy is given fish scales in place of money.','Aristophanes, Wasps 790-793; Birds 503']],
  ours:'Euktemon and his sprats. The token is described only for the fourth century. That one was used in 406, and that a man could keep it overnight, is our invention.'},
 school:{known:[['By law a school might not open before sunrise, and had to close before sunset.','Aischines 1.9-12, who says that the law is an old one'],['A mean father keeps his sons at home in the month with many feasts, so as not to pay for it.','Theophrastos, Characters 30.14'],
   ['Letters and Homer were taught by a private teacher for a fee.','Plato, Protagoras 325d-326a']],
  ours:'Antiphanes, and Phormion who reads on the step. Letters from the fleet to families are attested by hints only. That many women could not read is likely, but how many could is not known.'},
 race:{known:[['Girls of Athenian families were bears for Artemis at Brauron and wore or shed a saffron dress.','Aristophanes, Lysistrata 641-647'],['Little two-handled cups from Brauron, Mounichia and Athens show girls running, some in short dresses, some without, beside a palm tree or an altar.','Aristophanes, Lysistrata 641–647; Wikipedia, Brauron'],
   ['Runners turned at a post, and the inner side was the shorter way.','Iliad 23.319–325, for chariots']],
  ours:'Autolyke, Nausimache, Kephisias and what the priestess said. That the running was a race, and who won, is a reading of the pictures. No text describes it.'},
 hides:{known:[['It was forbidden to soak hides in the Ilissos above the precinct of Herakles, to tan them there, or to throw the waste into the river.','Inscriptiones Graecae I3 257, about 440-430 BC'],['Leather sleeves closed the lowest oar-holes of a warship.','Aristophanes, Acharnians 97']],
  ours:'Rhode, Meidon and the bride’s sheet. Where on the river the stone stood, and whether anybody washed below it, is not known. The place of the precinct is argued about.'},
 savings:{known:[['Some slaves lived and worked by themselves and paid their owner a fixed sum a day.','Aischines 1.97: two obols a day; [Xenophon], Constitution of the Athenians 1.10-11, 1.17'],['In 406/5 there was bronze money in Athens, and people kept their silver back.','Aristophanes, Frogs 718-737 (early 405). Whether the bronze had a silver skin is disputed'],
   ['Thracians in the Piraeus had their own society around Bendis.','Plato, Republic 327a; Inscriptiones Graecae II2 1283, later'],['Slaves sold in 414 fetched between about 70 and 360 drachmas, the average near 174.','Pritchett, Hesperia 25 (1956) 276–278']],
  ours:'Getas, his jar and the lodge’s chest with three keys. That a slave could be bought free through a third man is attested in the fourth century (Demosthenes 59.29-32). That prices of slaves fell in 406 is a guess.'},
 rumour:{known:[['The Athenians had an altar of Rumour, Pheme, as a goddess.','Aischines 1.128; Pausanias 1.17.1'],['A barber in the Piraeus was the first to hear of the disaster in Sicily. He ran to the city with it, was not believed, and was tortured.','Plutarch, Nikias 30, five centuries later'],
   ['The slaves who rowed at Arginousai were freed and written in like the Plataians.','Aristophanes, Frogs 693-694 with the scholia (Hellanikos)']],
  ours:'The second Lykos and everybody who talked about him. How the freedmen’s names were listed is not known.'},
};
export const lessons={
 'megarian-garlic':{title:'Sold off the same day',text:'Megara lay a day’s walk away, and its goods were forbidden in Athens during the war. Anybody could denounce a basket as Megarian. It was sold off the same day, and by law the informer had his share.',source:'Aristophanes, Acharnians 519-522, 818-828; the share: [Demosthenes] 58.13, later',sure:'attested'},
 gutters:{title:'No gutters over the street',text:'Ten men, five for the city and five for the Piraeus, looked after the streets. They stopped balconies that hung too far out, and gutters that emptied on people’s heads. The rule is recorded about eighty years after Lykos.',source:'[Aristotle], Constitution of the Athenians 50.2',sure:'attested'},
 'only-the-name':{title:'Only the name',text:'Athens burned its war dead and buried them together. The names were cut on stone by tribe: no father, no deme, no praise. A general stands in the row like everybody else.',source:'Thucydides 2.34; Inscriptiones Graecae I3 1144, 1147',sure:'attested'},
 'three-obols':{title:'Three obols for a day in court',text:'A juror got three obols, half of what a mason earned. For an old man it was the day’s food. If he came after the signal, the bar was shut, and there was no pay.',source:'Aristophanes, Wasps 300-315, 689-690, 775',sure:'attested'},
 'school-hours':{title:'Not before sunrise',text:'An old law kept schools closed in the dark: not open before sunrise, shut before sunset. School was private. The father chose the teacher, and paid by the month.',source:'Aischines 1.9-12; Theophrastos, Characters 30.14',sure:'attested'},
 bears:{title:'Bears for Artemis',text:'Some Athenian girls served Artemis as “bears” before they were old enough to marry. Small cups from her sanctuaries show them running. Whether it was a race, a dance or a chase, nobody can say for certain.',source:'Aristophanes, Lysistrata 641–647; Wikipedia, Brauron',sure:'inferred'},
 'hides-in-the-river':{title:'A law for a river',text:'A stone from the time of Perikles forbids soaking hides in the Ilissos above the precinct of Herakles, and throwing the waste into the water. It is one of the oldest known laws against dirtying a river.',source:'Inscriptiones Graecae I3 257',sure:'attested'},
 'paid-to-the-master':{title:'So much a day to the owner',text:'Some slaves worked on their own account. They paid their owner a fixed sum every day and kept what was over. A few saved enough to buy themselves. The law gave them no claim to it.',source:'Aischines 1.97; [Xenophon], Constitution of the Athenians 1.10-11',sure:'attested'},
 rumour:{title:'She had an altar',text:'Athens had no newspapers. It had barbers, fountains and the fish market. The Athenians kept an altar for Rumour. She was a goddess, they said, because no one could say where she came from.',source:'Aischines 1.127-128; Pausanias 1.17.1',sure:'attested'},
};
