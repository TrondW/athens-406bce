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
  {id:'back',do:'talk',scene:'garlic-back',at:S.kleinoLate,task:'Tell Kleino that it’s in',where:'In the shade of the gate tower, with nothing in her hands.',note:'It is garlic. Whose side the hill is on is a matter of opinion.'},
 ]},
 {id:'gutter',side,title:'The water comes down',tale:'Hagne’s blue goes grey when it rains. Krates lives uphill.',reward:{garment:'m-hagne',name:{potters:6}},lesson:'gutters',steps:[
  {id:'krates',do:'talk',scene:'gutter-krates',at:S.krates,task:'Speak to Krates',where:'At the high end of the lane, outside his workshop.'},
  {id:'look',do:'find',thing:'gutter-board',at:S.lane,prompt:'Feel along the gutter',gives:'gutterNail',task:'Look at the gutter yourself',where:'Where the lane bends, above the corner. It drips even when it doesn’t rain.'},
  {id:'hagne',do:'talk',scene:'gutter-nail',at:S.hagne,task:'Show Hagne what held it',where:'At the low end, by the blue wall.'},
  {id:'settle',do:'talk',scene:'gutter-settle',at:S.krates,takes:'gutterNail',task:'Take her answer up the lane',where:'He’ll pretend that he hasn’t been waiting.',note:'One man hung the gutter for both of them. They had each been cross with the other for his sake.'},
 ]},
 {id:'letters',side,title:'Seven obols of letters',tale:'Eutychos wants a stone for his brother. He has seven obols and a great deal to say.',reward:{name:{harbour:5,stone:3},skill:{word:1}},lesson:'only-the-name',steps:[
  {id:'price',do:'talk',scene:'letters-price',at:S.phaidimos,task:'Ask Phaidimos what a letter costs',where:'Outside the big gate, among the tombs. Listen for the tapping.'},
  {id:'lists',do:'find',thing:'casualty-list',at:S.lists,prompt:'Read the names',task:'Look how the city does it',where:'A little farther out, where the stones stand in rows.'},
  {id:'words',do:'talk',scene:'letters-words',at:S.eutychos,task:'Tell Eutychos how much seven obols will say',where:'At Zea, by the ship sheds.'},
  {id:'cut',do:'talk',scene:'letters-cut',at:S.phaidimos,task:'Bring Phaidimos the words',where:'He’s turned a stone round.',note:'Nobody will ever see the back of it. There is another man’s name there, spelled wrong.'},
 ]},
 {id:'token',side,title:'Three obols',tale:'Euktemon has lost his token, and without it he is only an old man.',reward:{name:{hill:4,market:2},goods:{figs:2}},lesson:'three-obols',steps:[
  {id:'bench',do:'find',thing:'court-bench',at:S.courtBench,prompt:'Look under the bench',task:'Look where he sat yesterday',where:'By the fountain, where he waits for his daughter.'},
  {id:'barber',do:'talk',scene:'token-barber',at:S.skylax,task:'Ask the barber',where:'Skylax, with his stool at the crossroads. Euktemon was shaved.'},
  {id:'fish',do:'talk',scene:'token-fish',at:S.philokles,gives:'juryToken',task:'Ask at the fish',where:'Philokles. He takes anything that’s round.'},
  {id:'back',do:'talk',scene:'token-back',at:S.euktemon,takes:'juryToken',task:'Bring Euktemon his token before the court sits',where:'By the door of the court. He hasn’t moved, in case it comes back by itself.',note:'He had paid for sprats with it. He knew. It was the asking that he could not do.'},
 ]},
 {id:'school',side,title:'Nine days absent',tale:'Antiphanes has eleven boys and an empty place on the bench.',reward:{name:{hill:4,potters:3},skill:{word:1}},lesson:'school-hours',steps:[
  {id:'boy',do:'talk',scene:'school-boy',at:S.phormion,task:'Find Phormion',where:'In the lane by the oven. Nine years old, and he will be carrying something.'},
  {id:'oven',do:'talk',scene:'school-melinna',at:S.melinna,task:'Ask Melinna about the boy',where:'She knows who eats and who doesn’t.'},
  {id:'master',do:'talk',scene:'school-master',at:S.antiphanes,task:'Say something to the schoolmaster',where:'At his door, off the great street.',note:'Before sunrise he is not absent. The law says so.'},
 ]},
 {id:'race',side,title:'To the plane tree and back',tale:'Autolyke has one more spring to run in, and nobody will tell her how one wins.',reward:{name:{gods:5,land:2},goods:{figs:3}},lesson:'bears',steps:[
  {id:'trainer',do:'talk',scene:'race-trainer',at:S.kephisias,task:'Ask a trainer how one wins',where:'Kephisias, on the track by Kynosarges.'},
  {id:'cup',do:'talk',scene:'race-cup',at:S.nausimache,task:'Ask at the temple',where:'Nausimache, at Artemis’s, above the Ilissos. She’s run this race.'},
  {id:'father',do:'talk',scene:'race-father',at:S.phainippos,task:'Speak to her father',where:'Phainippos, at his garden by the river.'},
  {id:'run',do:'talk',scene:'race-run',at:S.autolyke,task:'Tell Autolyke what you’ve learned',where:'On the flat ground. She’s already standing at the line.',note:'She looked round. She said afterwards that it was only to see whether they were all there.'},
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
  ['p-kleino','Garlic! Fresh garlic, all local!'],['lykos','They’re very big, for local.'],['p-kleino','We’ve had a good year. Locally.'],
  {pause:1.4,say:'She is not looking at him. She is looking past his shoulder.'},
  ['p-kleino','Don’t turn round. There’s a man with a thin beard and a dark cloak. That’s three times he’s gone past, and he hasn’t bought anything.',{feel:'afraid'}],
  ['lykos','What does he want?'],['p-kleino','To smell it. If he can say it’s from Megara, then it’s the enemy’s. He runs to the magistrate, they sell the lot, and he gets his share. He doesn’t have to be right. He only has to be first.'],
  {choose:'garlicJob',options:[
   {say:'Is it from Megara?',value:'asked',then:[{pause:1.2},['p-kleino','It’s from a field. The field’s on a hill. The hill’s got two sides.',{feel:'wry'}],['lykos','Give me the basket.']]},
   {say:'I’ll carry it in for you.',value:'yes',then:[['p-kleino','You haven’t asked me where it’s from.'],['lykos','No.'],['p-kleino','You’ve done this before.',{feel:'wry'}]]},
   {say:'I’d rather not be sold along with it.',value:'no',then:[['p-kleino','No. In your place I wouldn’t either. In mine there isn’t much choice.']]},
  ]},
  {if:{garlicJob:['asked','yes']},then:[['p-kleino','Take it to Melinna, at the oven, up the lane inside the gate. And whatever he asks you, don’t be clever. They love it when you’re clever.']]},
 ]},
 'garlic-gate':{who:['p-informer','lykos'],beats:[
  ['p-informer','That’s big garlic you’ve got there.'],['lykos','It’s a big basket.'],
  ['p-informer','I’ve never seen it that size this side of Eleusis. I’ve seen it like that at Megara.',{feel:'stern'}],
  {pause:1.2,say:'He takes one out, turns it round and puts it under his nose. He keeps it there rather long.'},
  {choose:'garlicSaid',options:[
   {say:'You know a lot about garlic from Megara.',value:'turn',then:[{pause:1.8},['p-informer','My mother’s from Nisaia.',{feel:'sad'}],['p-informer','She used to hang it over the bed. I haven’t smelt that since I was a boy.'],['lykos','Keep it.'],['p-informer','I can’t keep it! It’s evidence.'],{pause:1.2},['p-informer','Evidence of what? That’s a local one. Anybody can see that.',{feel:'wry'}]]},
   {say:'It’s mine. If you want it, you’ll have to say so before a magistrate. So will I.',value:'stand',then:[['p-informer','And who are you?'],['lykos','Lykos. With a kappa. I rowed at Arginousai. It’s on a list.'],{pause:1.4},['p-informer','Yes, a jury would like you. This month.'],['p-informer','Next month they won’t. I can wait.',{feel:'stern'}]]},
   {say:'(Break one open and offer him half.)',value:'share',then:[{pause:2.2,say:'They stand in the biggest gate in Greece and eat raw garlic. It takes a while before either of them can speak.'},['p-informer','That’s from Megara.'],['lykos','Yes.'],['p-informer','And I can’t go to the magistrate like this. He’d never let me finish the sentence.',{feel:'wry'}]]},
  ]},
 ]},
 'garlic-back':{who:['p-kleino','lykos'],beats:[
  ['p-kleino','Did you get it in?'],['lykos','It’s at Melinna’s. She said “local”, and winked at me.'],
  {if:{garlicSaid:'turn'},then:[['lykos','His mother’s from Nisaia.'],['p-kleino','Whose is?'],['lykos','The one with the beard.'],{pause:1.8},['p-kleino','I know a woman at Nisaia with a son over here. She tells everybody he’s in the law.']],else:[['p-kleino','And him?'],['lykos','He’s gone home. He had his nose in it for long enough.']]},
  ['p-kleino','I used to come here every ninth day when I was little, with my mother and the donkey. They’d shout at us from the bridge, here come the thieves! And then they’d buy the lot.',{feel:'warm'}],
  ['p-kleino','Then somebody here got a law passed against us. After that it was you who came to us, every year, with a general, and dug up our gardens. Twice, some years.'],['lykos','I wasn’t …'],['p-kleino','No, not you. You were in somebody’s kitchen. I know that.'],
  {choose:'garlicEnd',options:[
   {say:'How will you get home?',value:'home',then:[['p-kleino','By the hares’ road. Don’t ask me to show you. If you know a road, somebody can make you say where it is.']]},
   {say:'And when he comes back?',value:'next',then:[['p-kleino','Then I’m from Salamis, and it’s fennel.',{feel:'wry'}]]},
  ]},
  ['p-kleino','Here, for your trouble. Onions, and a bit of cheese. And those really are local.'],
 ]},
 // ---- the gutter ----
 'gutter-ask':{who:['p-hagne','lykos'],beats:[
  ['p-hagne','Tell me what colour that is.'],['lykos','Blue.'],['p-hagne','Look at it properly.'],['lykos','Greyish.'],
  ['p-hagne','It was blue last night! And then it drizzled. The rain comes off his roof, along his gutter, round the corner and straight into my dye, with his sawdust in it.',{feel:'stern'}],
  ['lykos','Whose roof?'],['p-hagne','Krates’s, up there. Do you hear that saw? He always starts sawing when I’m talking.'],
  {choose:'gutterJob',options:[
   {say:'Have you told him?',value:'asked',then:[['p-hagne','Every time it rains. For four years.'],['lykos','What does he say?'],['p-hagne','He says, water runs down.'],['lykos','I’ll ask him.']]},
   {say:'I’ll have a word with him.',value:'yes',then:[['p-hagne','Have several. The first one goes in at his ear and comes out as sawdust.',{feel:'wry'}]]},
   {say:'I’m not getting between two neighbours.',value:'no',then:[['p-hagne','No. Nobody will. I’ll just go on dyeing things grey.']]},
  ]},
 ]},
 'gutter-krates':{who:['p-krates','lykos'],beats:[
  ['p-krates','She’s sent you. You’ve got blue on your elbow.'],['lykos','It’s about the gutter.'],['p-krates','It’s water. It runs down. I didn’t build the hill.'],
  ['lykos','It runs down out of your gutter.'],['p-krates','And if I take the gutter away, it runs into my shop! I’ve got seasoned oak in there. You can’t dry oak twice.'],
  {pause:1.2},['p-krates','I’d better tell you something, or you’ll hear it from her. There’s a rule. You’re not allowed a gutter that drips on people in the street, and the ten men who see to the streets can make me take it down. She knows that. And I know that she knows.',{feel:'tired'}],
  ['lykos','She hasn’t gone to them.'],['p-krates','No.'],
  {choose:'gutterWhy',options:[
   {say:'Why not?',value:'why',then:[['p-krates','I don’t know. Ask her. I’ve been wanting to for four years.']]},
   {say:'Who hung it?',value:'who',then:[['p-krates','It was up there when I bought the shop. I’ve never touched it. Once I touch it, it’s mine.'],['lykos','It’s hung well.'],['p-krates','It’s hung beautifully! That’s what annoys me.',{feel:'wry'}]]},
  ]},
  ['p-krates','Go and look at it yourself, down where the lane bends. You’ll see I’m right, and then you’ll get wet.'],
 ]},
 'gutter-nail':{who:['p-hagne','lykos'],beats:[
  ['p-hagne','You’re wet.'],['lykos','This came out of the gutter. Look at the head of it.'],{pause:2.6,say:'She turns the nail to the light. There is a thumb on it, in yellow. It has lasted better than the iron.',thing:'gutterNail'},
  ['p-hagne','That’s our yellow. That’s my husband’s thumb. He never would wash his hands. I used to find him on the door, and on all the cups. On me.',{feel:'sad'}],
  ['lykos','So it was him who hung Krates’s gutter.'],['p-hagne','For the man who had the shop before. He did it for nothing. He came home and he said, there, now that’ll never bother anybody.'],{pause:1.8},
  ['p-hagne','Four years I’ve been shouting up that hill at Krates. And it was this one.',{feel:'wry'}],
  {choose:'gutterWay',options:[
   {say:'Do you need water for the dyeing?',value:'jar',then:[['p-hagne','Do I! Fourteen jars a day, and I carry them up from the river. And it’s hard water, the wool hates it.'],['lykos','What about rain?'],{pause:1.4},['p-hagne','Rain’s soft. Rain’s the best there is. If it ran into a tub all by itself, and there was a lid on it, against his sawdust …'],['p-hagne','He should have thought of that himself. He won’t have.']]},
   {say:'It could go straight down at the bend, into the drain.',value:'drain',then:[['p-hagne','Then it’s not his water and it’s not mine. It’s the street’s. Yes. And nobody would have to thank anybody.']]},
   {say:'You could still go to the ten men.',value:'law',then:[['p-hagne','And they’d come and pull it down, with his thumb on it.'],{pause:1.2},['p-hagne','No. Give me that nail. No, you take it. Go and show it to Krates.']]},
  ]},
 ]},
 'gutter-settle':{who:['p-krates','lykos'],beats:[
  ['p-krates','What did she say? No. What did she say first?'],['lykos','She said I was wet.'],{pause:1,thing:'gutterNail'},
  ['lykos','It was her husband who hung it. That’s his thumb.'],{pause:2.2,say:'Krates looks at the thumb for some time. He puts his own beside it.'},
  ['p-krates','I said to her once, whoever hung that gutter knew what he was doing. And she went in and shut the door. I thought she was being rude.',{feel:'sad'}],
  {if:{gutterWay:'jar'},then:[['lykos','She’d like it to run into a tub. With a lid.'],['p-krates','In oak. With a lip, and a grating over it. I’ve got the boards for that. I’ve had them put by for a year.',{feel:'warm'}]],else:[['lykos','It needs a new board at the bend, so that it goes down into the drain.'],['p-krates','I’ve got the board! It’s been leaning there for a year. I was waiting for her to stop shouting, so that it’d look like my own idea.',{feel:'wry'}]]},
  ['p-krates','And the nail goes back in. The same one. I’ll straighten it.'],
  {pause:1.6,say:'Down the lane, somebody has begun to sing. It is not a good voice. Krates picks up his saw, and puts it down again.'},
  ['p-krates','Here, you’d better have this. She left it with me for somebody to fetch, the winter before last, and nobody ever came. It’s good wool. I’ve been wanting to tell her, but we weren’t speaking.'],
 ]},
 // ---- seven obols of letters ----
 'letters-ask':{who:['p-eutychos','lykos'],beats:[
  ['p-eutychos','You rowed down below, didn’t you? You ducked just now, for the beam. There isn’t a beam.'],['lykos','Where did you sit?'],
  ['p-eutychos','On top. My brother sat under me. Pistias. I dripped on him for two years.'],{pause:1.6},
  ['p-eutychos','They’ll put him on the city’s stone this winter, along with everybody. But he always wanted something that was only his. He had his own spoon.',{feel:'sad'}],
  ['p-eutychos','So I’m having one made. I’ve got seven obols, and I’ve got the words. Not written down. In here.'],['lykos','Say it.'],
  ['p-eutychos','Pistias, the son of Philon, of Sphettos, the best of brothers, who could whistle with his fingers and never once complained of the drips.'],
  {choose:'lettersJob',options:[
   {say:'That’s a lot, for seven obols.',value:'asked',then:[['p-eutychos','Is it? I don’t know what letters cost. Do they cost?'],['lykos','I know a man who cuts them. I’ll ask him.']]},
   {say:'I’ll find out what it costs.',value:'yes',then:[['p-eutychos','Ask him for a cheap one. No! Ask for a good one, and then ask what a cheap one costs.']]},
   {say:'I’m not going up to the city today.',value:'no',then:[['p-eutychos','That’s all right. He’s not in a hurry.']]},
  ]},
 ]},
 'letters-price':{who:['p-phaidimos','lykos'],beats:[
  ['p-phaidimos','Who’s it for?'],['lykos','A man who rowed. His brother’s sent me. He’s got seven obols.'],{pause:1.2},
  ['p-phaidimos','For seven obols I could sharpen the chisel. What does he want on it?'],
  ['lykos','Pistias, the son of Philon, of Sphettos, the best of brothers, who could whistle with his fingers and never once complained of the drips.'],
  {pause:2.2,say:'Phaidimos’s lips move. He is not praying. He is counting.'},
  ['p-phaidimos','That’s a hundred and something. I charge by the letter. For seven obols he gets about twenty, and they won’t be deep.'],
  ['p-phaidimos','They all come to me with a speech. Do me a favour. Go and look how the city does it, a bit farther out, on the left. Read one of the stones right through. Then come back and tell me what’s missing.'],
 ]},
 'letters-words':{who:['p-eutychos','lykos'],beats:[
  ['p-eutychos','What does it cost?'],['lykos','Seven obols is about twenty letters.'],{pause:1.6},['p-eutychos','That only gets me as far as Sphettos!'],
  ['lykos','I went and read the city’s stones. There’s nothing on them. The tribe at the top, and then names. No fathers. Nobody was brave.'],['lykos','There’s even a general on one of them. He’s in the row with all the rest.'],
  ['p-eutychos','What’s it like?'],['lykos','It’s like a ship when everybody’s stopped talking.'],{pause:2},
  {choose:'lettersCut',options:[
   {say:'I’d just put his name.',value:'name',then:[['p-eutychos','Pistias. And then nothing. Yes. If somebody wants to know the rest they can ask me. I’m nearly always here.',{feel:'sad'}]]},
   {say:'I’d put his name, and yours.',value:'both',then:[['p-eutychos','Pistias. Eutychos put it up.'],{pause:1.2},['p-eutychos','So even there he’s got me sitting on top of him. He’d say, typical.',{feel:'wry'}]]},
   {say:'I’d put his name, and that he could whistle.',value:'whistle',then:[['p-eutychos','Can you say that? On a stone?'],['lykos','It’s nine letters more. He might not cut them deep.'],['p-eutychos','That’s all right. It wasn’t very loud.',{feel:'warm'}]]},
  ]},
  ['p-eutychos','Here’s the seven. I’ve counted them so often I’ve worn them thin.'],
 ]},
 'letters-cut':{who:['p-phaidimos','lykos'],beats:[
  ['p-phaidimos','So what’s missing?'],['lykos','Nothing.'],['p-phaidimos','No. When I was cutting them I kept thinking, they’ve forgotten something. Then I stood back and looked at it.'],
  {if:{lettersCut:'whistle'},then:[['lykos','He wants: Pistias. He could whistle.'],{pause:1.4},['p-phaidimos','I must have cut “good” four hundred times. I’ve never cut that.',{feel:'warm'}]],else:[['lykos','This is what he wants. It’s short.'],['p-phaidimos','Then you’ve talked to him. Most of them still want the poem.']]},
  ['lykos','Where will you get a stone for seven obols?'],{pause:2,say:'He walks round a small white slab that is leaning with its face to the wall.'},
  ['p-phaidimos','This one. It’s been cut already, on the other side. It was for a man I spelled wrong, and they wouldn’t have it. I’ve been walking round it ever since.',{feel:'sad'}],
  ['p-phaidimos','If I set it close up to the bank, nobody’ll see the back. They can keep each other company.'],
  {choose:'lettersPaid',options:[
   {say:'Take his seven obols. He’ll want to have paid.',value:'pay',then:[['p-phaidimos','Then he’ll have paid. I’ll say it only came to six, and I owe him one. He’ll come by for it. I’d like to hear about the whistling.']]},
   {say:'What was he called, the other man?',value:'who',then:[['p-phaidimos','Lysistratos. I left out the second sigma. His mother can’t read. She ran her finger along it and said, isn’t it short?'],{pause:1.2},['p-phaidimos','I should have told her then.']]},
  ]},
 ]},
 // ---- the juror's token ----
 'token-ask':{who:['p-euktemon','lykos'],beats:[
  {pause:1.4,say:'He has turned his cloak inside out. He shakes it, looks at the ground, and puts it on the wrong way round.'},
  ['p-euktemon','Stand still! Lift your foot. No. I’ve lost something, small and round, and I thought you might be standing on it.'],['lykos','What is it?'],
  ['p-euktemon','My token, for the court. I show it at the door and they give me my place, and in the evening I hand it in and they give me three obols. Without it I’m only an old man with a stick.',{feel:'afraid'}],
  ['lykos','When did you last have it?'],['p-euktemon','Yesterday. I sat by the fountain, I had a shave, I bought supper. I had it in my cheek. I always keep it in my cheek, with the money.'],
  {choose:'tokenJob',options:[
   {say:'I’ll look. When do they shut the door?',value:'when',then:[['p-euktemon','When the signal goes down, and after that they wouldn’t open it for Solon. The speakers can come as late as they like. They get paid all the same!',{feel:'wry'}]]},
   {say:'You didn’t swallow it?',value:'joke',then:[{pause:1.4},['p-euktemon','I have thought of that. I’d rather you looked by the fountain first.']]},
   {say:'It’ll turn up.',value:'no',then:[['p-euktemon','That’s what they told me about my hair.']]},
  ]},
 ]},
 'token-barber':{who:['p-skylax','lykos'],beats:[
  ['p-skylax','Euktemon? He sat right there. He’s got two hairs, and he wanted them both cut. And then he told me the one with the goat.'],['lykos','Did he drop anything? A token?'],
  ['p-skylax','He’d have had to stop talking first! No, he went off that way. He could smell sprats.'],
  ['p-skylax','But listen. If he hasn’t got it, he doesn’t sit, and if he doesn’t sit, there’s no three obols, and his daughter hears of it. That’s her barley.',{feel:'tired'}],
  ['p-skylax','I only mention it because you looked as if you were going to laugh.'],
 ]},
 'token-fish':{who:['p-philokles','lykos'],beats:[
  ['p-philokles','Sprats, lovely sprats! They’re looking at you!'],['lykos','Did an old man buy some last night? With a stick?'],['p-philokles','Euktemon. An obol’s worth. He put it in my hand all wet, and went off in a great hurry.'],
  {pause:1.8,say:'Philokles goes through his own cheek with one finger. He lays them out on a wet board: an obol, an obol, a half, and something that is not an obol.',thing:'juryToken'},
  ['p-philokles','That’s not money.'],['lykos','No.'],['p-philokles','I’ve been cheated! By a juror!',{feel:'stern'}],
  {choose:'tokenPaid',options:[
   {say:'He’ll have been in a hurry. He can’t see well.',value:'eyes',then:[['p-philokles','He can see a bad sprat at ten paces.'],{pause:1.2},['p-philokles','All right. He can’t see well. Take it, before I change my mind.',{feel:'wry'}]]},
   {say:'He hadn’t got an obol.',value:'poor',then:[{pause:1.8},['p-philokles','He could have said so.'],['lykos','Would you? With all of them listening?'],['p-philokles','No. I’d have said the fish was off.',{feel:'sad'}],['p-philokles','Give it back to him. Tell him you found it by the fountain.']]},
   {say:'It’s an obol’s worth of sprats. What’s that to you?',value:'worth',then:[['p-philokles','It’s an obol! That’s what it is to me!'],['p-philokles','You can tell him from me, one of these days I’ll be up in front of him, and then I hope he remembers it.']]},
  ]},
 ]},
 'token-back':{who:['p-euktemon','lykos'],beats:[
  ['lykos','Is this it?'],{pause:1.6,say:'Euktemon looks at it, and smells it, and looks at him.',thing:'juryToken'},['p-euktemon','Where was it?'],
  {choose:'tokenSaid',options:[
   {say:'By the fountain. Under the bench.',value:'fountain',then:[{pause:2},['p-euktemon','Yes. That’s where I must have dropped it.'],['p-euktemon','That was kind of you. I listen to people lying all day long, and that was kindly done.',{feel:'warm'}]]},
   {say:'In a fishmonger’s mouth.',value:'fish',then:[{pause:2},['p-euktemon','I’d told my daughter I’d eaten. And she told me she had. So there we sat, the two of us, with nothing on the table.',{feel:'sad'}],['p-euktemon','I went out and got sprats. I knew what I was paying with. I couldn’t bring myself to ask him.']]},
  ]},
  ['p-euktemon','There’s a man on trial today for hiding grain. He did it, you only have to look at him. And I’ve been standing here thinking, what if somebody asks me what I did last night?'],
  {pause:1.4,say:'Behind the door somebody calls out that they are about to close it.'},
  ['p-euktemon','I’m coming! I’ll be careful with him. I’ll listen right down to the last of the water. Here, take these figs. They were for the long speech.',{feel:'warm'}],
 ]},
 // ---- the boy who will not go to school ----
 'school-ask':{who:['p-antiphanes','lykos'],beats:[
  ['p-antiphanes','You, are you any good at counting? How many boys do you see?'],['lykos','Eleven.'],['p-antiphanes','So do I. There ought to be twelve. Phormion’s missing. Nine years old, and he hasn’t been here for nine days.'],
  ['lykos','Is he ill?'],['p-antiphanes','His mother came and paid me yesterday. She asked me, is he learning? And I said, he’s very quiet.',{feel:'wry'}],
  {pause:1.2},['p-antiphanes','I should have told her. But then she’d have wanted the money back, and I’ve eaten it.',{feel:'tired'}],
  {choose:'schoolJob',options:[
   {say:'Do you hit them?',value:'asked',then:[{pause:1.4},['p-antiphanes','One of them, once. He’s a general now. No, I shout Homer at them. It’s worse, but it doesn’t leave a mark.'],['lykos','I’ll find him.']]},
   {say:'I’ll look for him. Where does he live?',value:'yes',then:[['p-antiphanes','By the big gate, up the lane with the oven. His father’s with the ships. Look for the ears. You can’t miss him.']]},
   {say:'I’d have stayed away too.',value:'no',then:[['p-antiphanes','Everybody tells me that. And then one day they come to me with a letter, and want to know what’s in it.']]},
  ]},
 ]},
 'school-boy':{who:['p-phormion','lykos'],beats:[
  ['p-phormion','I’m not Phormion.'],['lykos','I haven’t asked.'],['p-phormion','You were going to! They all look at my ears first.',{feel:'afraid'}],
  ['lykos','Your teacher says you’ve been very quiet for nine days.'],{pause:1.4},['p-phormion','I’m working.'],['lykos','What at?'],
  ['p-phormion','I read for people. Half the women in this lane have got somebody on the ships. They get letters, or there’s a list up, and they can’t read it, and they don’t want to ask a man. So I stand on the step and read it to them. They give me half an obol. Or an egg.'],
  ['lykos','And if it’s bad news?'],['p-phormion','I read it slower.',{feel:'sad'}],
  {choose:'schoolAsk',options:[
   {say:'Does your mother know?',value:'mother',then:[['p-phormion','She gets the eggs. She thinks the teacher’s got hens.']]},
   {say:'When do they come to you?',value:'when',then:[['p-phormion','Early, before it’s light, when they go for water. And then I stay all day, because they talk.']]},
   {say:'Read me something.',value:'read',then:[{pause:1.8,say:'There is a scratched line on the wall behind them. The boy reads it at once, and goes red, and says that it is about a donkey.'},['lykos','That’s quicker than your teacher.'],['p-phormion','He knows more of it by heart. That’s different.']]},
  ]},
  ['p-phormion','Don’t tell him! He’ll tell my mother, and she’ll make me go back, and then who’s going to read it to them?'],
 ]},
 'school-melinna':{who:['p-melinna','lykos'],beats:[
  ['p-melinna','Hold this for me, it’s hot. So you’ve been talking to my reader.'],['lykos','You know about it?'],['p-melinna','It’s my step he stands on. He read me mine, in the spring. I had two, and they were both on the one list. He’d seen it before I had. He said, shall I read it now, or when the bread’s done?',{feel:'sad'}],
  {pause:1.6},['p-melinna','I said, when the bread’s done.'],
  ['lykos','He should be in school.'],['p-melinna','Of course he should. They come to him when they fetch their water, and it’s still dark then. By the time the sun’s on that jar over there he’s finished. He only stays on because nobody’s told him he can go.'],
  ['p-melinna','When does that school begin?'],['lykos','I don’t know.'],['p-melinna','There’s a law about it. My brothers used to thank the gods for it. They can’t open before it’s light, and they have to shut before it’s dark. It’s so that nobody has children in there by lamplight, with no one looking on.'],
  ['p-melinna','Well, there you are. Think it over, and give me back my tray.',{feel:'wry'}],
 ]},
 'school-master':{who:['p-antiphanes','lykos'],beats:[
  ['p-antiphanes','You’ve found him! He’s run away to sea. Tell me he hasn’t run away to sea.'],['lykos','He’s two streets from his mother. He reads people their letters.'],{pause:1.8},['p-antiphanes','Which people?'],['lykos','The women with somebody on the ships.'],
  {pause:1.6},['p-antiphanes','I had the other eleven chanting about the anger of Achilles. And he was out there, doing that.',{feel:'sad'}],
  {choose:'schoolWay',options:[
   {say:'You can’t open before sunrise. It’s the law.',value:'law',then:[['p-antiphanes','Of course I can’t. It’s cut in stone somewhere.'],['lykos','By sunrise he’s finished.'],{pause:1.8},['p-antiphanes','Then until sunrise he isn’t absent! He’s merely early.',{feel:'warm'}],['p-antiphanes','Thirty years I’ve cursed that law, and look at that. It’s good for something.']]},
   {say:'Let him teach the others that.',value:'teach',then:[['p-antiphanes','Teach them what? Reading?'],['lykos','Reading slower.'],{pause:1.8},['p-antiphanes','I’ve got eleven boys who can shout it. Not one of them’s ever looked up to see how you’re taking it.'],['p-antiphanes','He can come after sunrise. I’m not allowed to open before that. What he does till then is his own business.']]},
   {say:'You’ve been paid for nine days. Go and get him yourself.',value:'go',then:[{pause:1.4},['p-antiphanes','That’s fair. That’s horribly fair.'],['p-antiphanes','I’ll go before it’s light. I’m not allowed to open till sunrise anyway. I’ll stand at the back and listen to him.']]},
  ]},
  ['p-antiphanes','What does he do when it’s bad news?'],['lykos','He asks if he should read it now, or when the bread’s done.'],{pause:2.2},['p-antiphanes','There’s nothing like that in Homer.'],
 ]},
 // ---- the girl who runs ----
 'race-ask':{who:['p-autolyke','lykos'],beats:[
  ['p-autolyke','Count for me! Now!'],{pause:1.8,say:'She has gone to the plane tree and come back before he has thought of a number.'},['p-autolyke','How many?'],['lykos','Eleven.'],['p-autolyke','You count slowly.'],
  ['p-autolyke','It’s for the race. For Artemis, in the yellow dress. I’m ten, so it’s my last one. After that you’re not a bear any more, you’re only a girl.'],
  ['p-autolyke','Philte always wins. She’s stupid, but she’s got longer legs. How do you win if your legs are shorter?',{feel:'stern'}],
  {choose:'raceJob',options:[
   {say:'I don’t know. I’ve only ever rowed.',value:'asked',then:[['p-autolyke','Did you win?'],['lykos','Yes.'],['p-autolyke','Then you do know! You just don’t know you know. Go and ask somebody.']]},
   {say:'I’ll ask a trainer.',value:'yes',then:[['p-autolyke','He won’t tell you if it’s for a girl. Say it’s for a horse.',{feel:'wry'}]]},
   {say:'Ask your father.',value:'no',then:[['p-autolyke','He says I should walk.']]},
  ]},
 ]},
 'race-trainer':{who:['p-kephisias','lykos'],beats:[
  ['p-kephisias','Knees up! Knees! Not you. What do you want?'],['lykos','How do you win if you’ve got short legs? It isn’t for me.'],['p-kephisias','How old?'],['lykos','Ten.'],['p-kephisias','Boy?'],
  {choose:'raceSaid',options:[
   {say:'A girl. It’s for Artemis.',value:'girl',then:[{pause:1.2},['p-kephisias','I train men. In there, with a roof and a god.'],['p-kephisias','Now, I’m going to shout at that post. If you happen to be standing here, I can’t help it.',{feel:'wry'}]]},
   {say:'It’s for a horse.',value:'horse',then:[['p-kephisias','A ten-year-old horse with short legs.'],['p-kephisias','I know that horse. She comes past here every morning. I’ve tried to count her, and she’s always gone before I’ve started.',{feel:'warm'}]]},
  ]},
  ['p-kephisias','Short legs, short steps, and a lot of them. Let the long one go in front as far as the turn. Long legs can’t turn, they swing out wide like a cart. That’s when you go inside, close, with your hand on the post.'],
  ['p-kephisias','And don’t look round! You look round, you’ve given away a step. I looked round at Nemea.',{feel:'sad'}],
  ['lykos','What did you see?'],['p-kephisias','Nothing. The other two were in front of me.'],
 ]},
 'race-cup':{who:['p-nausimache','lykos'],beats:[
  ['p-nausimache','You’ve come about the gardener’s girl. You’ve got her dust all over you.'],['lykos','She wants to know how you win.'],['p-nausimache','Does she? Wait there.'],
  {pause:2.4,say:'She comes back with a little cup, no bigger than a fist, with two ears. There are girls on it, running, with short dresses and a palm tree. The paint is poor.'},
  ['p-nausimache','We each got one, to burn something in. Look, that one’s in front, and that one’s second, and this one here has turned her head.'],['lykos','She’s looking round.'],
  ['p-nausimache','They paint one like that on nearly all of them. I asked the priestess why. She said, because you’re not running against each other, silly. You’re running away from being wild. And when you get there, you’re not wild any more.',{feel:'warm'}],
  {pause:1.6},['p-nausimache','I came last. I looked round the whole way. I didn’t want it to be over.'],
  ['p-nausimache','Tell her whatever you like about winning. But tell her they take the yellow dress away afterwards. Somebody should have told me.',{feel:'sad'}],
 ]},
 'race-father':{who:['p-phainippos','lykos'],beats:[
  ['p-phainippos','You’ve been with my daughter. Is she still at the line?'],['lykos','Yes.'],['p-phainippos','She’s always at the line. She’ll be eleven soon, and then twelve. There’s a man at Agryle who’s asked me about her already, for his son. They’ve got a well.'],
  ['lykos','What did you say?'],['p-phainippos','I said, she’s a bear. He laughed. I wasn’t joking.',{feel:'tired'}],
  ['p-phainippos','That’s why I tell her to walk. So that it won’t be so sudden, when she has to.'],
  {choose:'raceFather',options:[
   {say:'Come and count for her. I count too slowly.',value:'count',then:[{pause:1.8},['p-phainippos','I do count. From here, behind the beans, where she can’t see me. She did it in nine, the day the wind dropped.',{feel:'warm'}],['p-phainippos','All right. I’ll come round the front.']]},
   {say:'She’s got one more spring.',value:'spring',then:[['p-phainippos','I know how many she’s got. I’m a gardener.']]},
   {say:'Tell her what you’ve just told me.',value:'say',then:[['p-phainippos','Tell her what? That I’m, that I …'],['lykos','That it isn’t the running you mind.'],{pause:1.6},['p-phainippos','Then she’ll ask me what it is.']]},
  ]},
 ]},
 'race-run':{who:['p-autolyke','lykos'],beats:[
  ['p-autolyke','What did he say to the horse?'],['lykos','Short steps, and a lot of them. Let the long one go in front till the turn. Then inside, with your hand on the tree.'],['p-autolyke','I do touch the tree!'],
  {choose:'raceWord',options:[
   {say:'And don’t look round.',value:'dont',then:[['p-autolyke','Why would I look round? They’ll all be behind me.']]},
   {say:'And there’s a cup with a girl on it who looks round.',value:'cup',then:[['p-autolyke','Does she win?'],['lykos','You can’t tell. But she’s the only one who sees the others.'],{pause:1.4},['p-autolyke','Hm.']]},
   {say:'And afterwards they take the yellow dress away.',value:'dress',then:[{pause:2},['p-autolyke','I know. I’ve cut a bit off the hem and sewn it into my other one. Don’t tell.',{feel:'wry'}]]},
  ]},
  {pause:1.6,say:'They run it the next morning, four girls and a dog. The long one is in front as far as the tree.'},{pause:3.6,say:'At the tree there is a good deal of dust, and Autolyke comes out of it first.'},
  {pause:3.2,say:'Three steps from the end she looks round. It costs her one. She wins by the other two.'},
  ['p-autolyke','I looked.',{feel:'warm'}],['lykos','I saw you.'],['p-autolyke','I wanted to see if they were all there.'],
  {if:{raceFather:'count'},then:[{pause:1.8,say:'By the bean poles a man in a straw hat is holding up eight fingers. He seems to have something in his eye.'}],else:[['p-autolyke','These are for you. They’re off the temple tree. I ran up and got them!']]},
 ]},
 // ---- hides in the river ----
 'hides-ask':{who:['p-rhode','lykos'],beats:[
  ['p-rhode','Come here and smell this.'],['lykos','It’s a sheet.'],['p-rhode','It’s a bride’s sheet. Smell it!'],{pause:1.2},['lykos','Goat.'],
  ['p-rhode','Goat! I’ve washed it three times, and every time there’s more goat in it.',{feel:'stern'}],['p-rhode','It’s the water. It comes down like that in the mornings, and by noon it’s gone. Twelve years I’ve knelt here. I know this river like a husband.'],
  {choose:'hidesJob',options:[
   {say:'Who’s up there?',value:'asked',then:[['p-rhode','The tanner. Then the temple, and then nobody. I’m not saying who it is. I only want it to stop.'],['lykos','I’ll walk up and look.']]},
   {say:'I’ll follow my nose.',value:'yes',then:[['p-rhode','Good, because mine’s given up.',{feel:'wry'}]]},
   {say:'Perhaps the bride likes goats.',value:'no',then:[['p-rhode','The bride’s mother doesn’t!']]},
  ]},
 ]},
 'hides-tanner':{who:['p-meidon','lykos'],beats:[
  ['p-meidon','You’ve got wet hands.'],['lykos','There are nine hides tied to a root, up by the temple.'],{pause:1.8},['p-meidon','Are there?'],['lykos','It’s your knot.'],
  ['p-meidon','My well’s dry. And the city wants nine hundred by the new moon, for shields, and straps, and the leather for the oar ports. They sent a man with a list. He held his nose while he read it to me.',{feel:'tired'}],
  ['p-meidon','A hide has to lie in running water for a day or two. So I put them in at night, high up, where nobody would see. I can’t smell it any more, myself. I thought it’d be gone by the time it got down to her.'],
  ['lykos','So you did think of her.'],{pause:1.6},
  {choose:'hidesTalk',options:[
   {say:'Why didn’t you ask her?',value:'ask',then:[['p-meidon','She stands up-wind when I go by. Everybody does. But she’s kind about it. She pretends she’s looking at something.',{feel:'sad'}]]},
   {say:'It’s forbidden, isn’t it?',value:'law',then:[['p-meidon','There’s a stone about it down there. She hangs her sheets on it. I’ve never got near enough to read it. They think I’m going to touch the washing.',{feel:'wry'}]]},
  ]},
  ['p-meidon','I’ll take them out. But then that’s nine hundred oar ports with no leather on, and the sea coming in at your elbow. You know what that’s like.'],['lykos','Yes.'],
 ]},
 'hides-swap':{who:['p-rhode','lykos'],beats:[
  ['p-rhode','Who is it, then?'],['lykos','What does it say on this stone?'],['p-rhode','On that? No idea. It’s a good height for blankets.'],
  ['lykos','It says nobody’s to soak hides in the Ilissos above the precinct of Herakles. Or tan them there. Or throw what’s left in the river.'],{pause:1.4},
  ['p-rhode','I’ve been hanging my sheets on the law!',{feel:'wry'}],['p-rhode','So it’s the tanner. And I can have him fined.'],
  {choose:'hidesWay',options:[
   {say:'It says above. It doesn’t say anything about below.',value:'below',then:[{pause:1.8},['p-rhode','Below the precinct. That’s here. That’s me.'],['lykos','Yes.'],['p-rhode','And above it there’s nobody, and the water’s clean, and there’s a flat stone.'],{pause:1.4},['p-rhode','You want us to change places!'],['p-rhode','After twelve years! There’s a hollow here from my knees.'],['p-rhode','It’s shallow up there, though. And you get the sun. But he’s carrying my basins. I’m not carrying them. He can hold his breath.',{feel:'warm'}]]},
   {say:'His well’s dry. And he’s ashamed of it.',value:'shame',then:[['p-rhode','Is he? He always looks so cross.'],['lykos','He says you’re the only one who stands up-wind kindly.'],{pause:2},['p-rhode','He noticed that.'],['p-rhode','He can put them in down there, below me. Nobody minds, below the sanctuary. All he has to do is ask. And say good morning first.']]},
   {say:'You can. Then nine hundred oar ports will leak.',value:'oars',then:[['p-rhode','That’s not my …'],{pause:1.4},['p-rhode','I had one on the ships. I did his washing before he was anything to me.'],['p-rhode','No. He can put them in below me, it isn’t forbidden there. I’ll go and tell him myself. And I’ll stand on whichever side of him I like.']]},
  ]},
  {pause:1.8,say:'Up by the pits, the tanner is looking very hard at a bucket. Rhode wipes her hands and goes up the path. She does not go round by the windward side.'},
 ]},
 // ---- the savings ----
 'savings-ask':{who:['p-getas','lykos'],beats:[
  ['p-getas','Don’t look at me. Bend down, as if you were tying your sandal.'],['lykos','I’m tying my sandal.'],
  ['p-getas','My master’s sold the horses. He’s sold the couches. Next it’ll be us. I carry the silver to market for him, so I know what order it goes in.',{feel:'tired'}],
  ['p-getas','I’ve got a jar hidden. When I’m hired out, four obols in six are his. The other two I’ve put by, for eleven years. It comes to a hundred and fifty drachmas. That’s what I cost.'],
  ['lykos','Then pay him.'],['p-getas','I can’t. If I tell him I’ve got it, it’s his. The jar’s his, and so are the hands that filled it. He’s a decent man. He’d say how sorry he was, and he’d take it.'],
  {choose:'savingsJob',options:[
   {say:'Where do you want it to go?',value:'yes',then:[['p-getas','To Bithys, in the Piraeus, by our goddess’s shrine. He’s free. They’ve got a lodge there, with a chest and three keys. If he comes to the door with the money and says, I’m buying that one, then it’s a sale.']]},
   {say:'You’d trust me with that?',value:'asked',then:[{pause:1.4},['p-getas','They let you out for rowing. People say to me, where were you that week, did you have a cold? I didn’t have a cold. Nobody asked me.',{feel:'sad'}],['p-getas','So I watch the ones who did get through the door. You don’t shut it behind you. Take it to Bithys, at the shrine of Bendis, in the Piraeus.']]},
   {say:'I can’t carry that.',value:'no',then:[['p-getas','No. It’s heavy. Do the other sandal as well, then, so that it looks right.']]},
  ]},
 ]},
 'savings-count':{who:['p-bithys','lykos'],beats:[
  ['p-bithys','That’s Getas’s jar.'],['lykos','How do you know?'],['p-bithys','He’s told me about it often enough.'],{pause:1.6,say:'He pulls out the cloth, pours the coins on to a goatskin, and begins to bite.',thing:'savings'},
  ['p-bithys','Good. Good. Good. Ah.',{feel:'stern'}],['lykos','What?'],['p-bithys','Copper. It’s the new money. The city says it’s a drachma, and pays people with it. But go and try to pay the city with it!'],['lykos','He said there were a hundred and fifty.'],['p-bithys','There are a hundred and fifty. He can count. What he didn’t tell you is what they are. He was hoping nobody would ask.'],
  {pause:2.2,say:'He goes on. At the end there are two heaps. One of them is forty.'},
  ['p-bithys','A hundred and ten in silver, and forty in promises. His master’s going to want silver. Everybody who sells a man wants silver.'],
  {choose:'savingsWay',options:[
   {say:'Can the lodge lend it to him?',value:'lend',then:[{pause:1.4},['p-bithys','There are thirty of us, and everybody’s got a jar of his own, and a brother of his own. They’ll say no. Then I’ll tell them about the forty, and they’ll go home and look in their own jars.'],['p-bithys','And then they’ll come back and say yes. We’re like that. We have to be angry first.',{feel:'warm'}]]},
   {say:'What does a man cost, this month?',value:'price',then:[{pause:1.2},['p-bithys','That’s a cold question. It’s a good one, though. Barley’s gone up. If you’re selling your couches, you can’t feed mouths. A man of forty, with a back like that? He cost a hundred and fifty when they bought him. He doesn’t now.'],['p-bithys','I’ll put down a hundred and ten, in silver, on the table. I’ll say it’s my last word. I’ll sweat.',{feel:'wry'}]]},
  ]},
  ['p-bithys','Take him back the forty. He ought to know what they’ve been paying him with.'],
 ]},
 'savings-told':{who:['p-getas','lykos'],beats:[
  ['p-getas','Your sandal. Tie your sandal.'],['lykos','Forty of them are copper.'],{pause:2.6,say:'He puts the buckets down. It is the first time that anybody has seen him put them both down.',thing:'savings'},
  ['p-getas','I know. They’re from the night work. They told me it’s the same, it’s the law. I thought, if I put them at the bottom …',{feel:'sad'}],
  {if:{savingsWay:'lend'},then:[['lykos','The lodge will put in the rest. Bithys says they have to be angry first.'],['p-getas','Then I’d owe thirty men, instead of one.'],['lykos','Is that worse?'],{pause:1.6},['p-getas','No. Those thirty I can look in the eye.']],
   else:[['lykos','Bithys says you’ve got cheaper.'],{pause:1.6},['p-getas','Have I?'],['lykos','Because of the barley. A hundred and ten.'],['p-getas','Eleven years I’ve been saving for a price, and it’s come down to meet me! Nothing’s ever done that before.',{feel:'wry'}]]},
  {pause:2.4,say:'Bithys comes on the third day, in his good cloak, and sweats, and says that it is his last word. It is done at the back door, between two deliveries.'},
  ['p-getas','He asked me what I was going to do now. I said, go for a walk. And he said, but who’s going to fetch the water? He wasn’t being unkind. He really didn’t know.'],
  {choose:'savingsName',options:[
   {say:'What were you called, before?',value:'name',then:[{pause:2.4},['p-getas','I’ll tell you. But not here in the street. I’ll have to get used to answering to it.',{feel:'warm'}]]},
   {say:'And who does fetch the water?',value:'water',then:[['p-getas','I do, till the new moon. Only now he has to say please. He’s learning it. It’s a hard word when you start late.',{feel:'wry'}]]},
  ]},
  ['p-getas','You carried it all that way, and nothing was missing, good or bad. I’ll tell people that. There are a lot of us, and we’re always standing about somewhere.'],
 ]},
 // ---- the rumour ----
 'rumour-ask':{who:['p-chrysilla','lykos'],beats:[
  {pause:1.6,say:'She takes a step back, and puts out one finger, and touches him on the arm.'},
  ['p-chrysilla','You’re warm!'],['lykos','What?'],['p-chrysilla','You’re dead, my dear. Didn’t you know? I heard it this morning. You drowned at Arginousai, and the man who’s walking about in your sandals is somebody else.',{feel:'wry'}],
  ['lykos','Who is he?'],['p-chrysilla','They can’t agree. A runaway, one of them says. Another one says a Megarian. I said, he turns left at the herm every morning, a dead man wouldn’t bother.'],
  ['lykos','Who told you?'],['p-chrysilla','Skylax, the barber. But he always has it from somebody. And it isn’t funny. If that gets as far as the clerks, then you’re nobody, and once you’re nobody, anybody can come along and say you’re his.',{feel:'stern'}],
  {choose:'rumourJob',options:[
   {say:'Then I’ll go and ask who told him.',value:'yes',then:[['p-chrysilla','Ask nicely. Nobody’s ever started a rumour. They’ve all only passed it on.']]},
   {say:'How do you stop a thing like that?',value:'asked',then:[['p-chrysilla','Stop her? She’s a goddess! Rumour. She’s got an altar here, on the way to the market. You don’t stop her. You find out who’s been feeding her.'],['lykos','I’ll begin with the barber.']]},
   {say:'Let them talk.',value:'no',then:[['p-chrysilla','Oh, they will. I only thought you might want to say a few words at your own funeral.']]},
  ]},
 ]},
 'rumour-barber':{who:['p-skylax','lykos'],beats:[
  ['p-skylax','Lykos! Sit down, sit down! How are you? No, I mean it. How are you?'],['lykos','Dead, I hear.'],['p-skylax','I said it wasn’t true! I told everybody. I must have told half the city it wasn’t true.',{feel:'wry'}],
  ['lykos','Who told you?'],['p-skylax','I never say who …'],{pause:1.6,say:'Lykos sits down on the stool. He does not say anything. Skylax lasts about as long as it takes to sharpen a razor.'},
  ['p-skylax','Philokles. The fishmonger. But the runaway wasn’t him. That was me. I thought the story needed something.',{feel:'tired'}],
  ['lykos','What did he say?'],['p-skylax','That there’s something not right about Lykos’s name. That was all! You can’t send a customer away with that. It’s like half a haircut.'],
 ]},
 'rumour-fish':{who:['p-philokles','lykos'],beats:[
  ['p-philokles','Lykos! You’re looking well!'],['lykos','For a drowned man.'],['p-philokles','Who said you’d drowned? I never said you’d drowned! I said there was somebody drowned on the list, with your name. That’s quite different.'],
  ['lykos','What list?'],['p-philokles','The Council’s. Their clerk was here. He bought his one sprat, he only ever buys one, and he looked at it and he said, that’s odd, there’s a Lykos too many.'],['p-philokles','So I said it to Skylax, for something to say. You feel such a fool, sitting there being shaved and not talking.',{feel:'wry'}],
  {choose:'rumourFish',options:[
   {say:'Did he say too many, or two?',value:'two',then:[{pause:1.8},['p-philokles','Two. Too many. There was a mule going past!',{feel:'afraid'}],['p-philokles','He might have said two.']]},
   {say:'And you didn’t ask him what he meant?',value:'ask',then:[['p-philokles','He was talking to the sprat. I didn’t like to interrupt.']]},
  ]},
 ]},
 'rumour-clerk':{who:['p-opsigonos','lykos'],beats:[
  ['p-opsigonos','If it’s about a list, you’re not on it. Oh. You are. You’re on it twice.'],['lykos','That’s what I’ve come about.'],
  ['p-opsigonos','There are two of them, do you see? Lykos, freed, of the Halkyone. That’s you, with a kappa. And here, Lykos, freed, of the, what is that, of the Eleutheria. There’s a mark against him. He didn’t come back.',{feel:'sad'}],
  ['p-opsigonos','I’m supposed to strike one of them out, and I didn’t want to strike out the wrong one. I was still thinking about it when I went to buy my sprat. I must have said it aloud.'],
  {pause:1.8},['lykos','Did he have anybody?'],['p-opsigonos','It doesn’t say. It only says, one Lykos, a miner, Laureion, a hundred drachmas. That’s all we’ve got. I looked in every jar.'],
  {choose:'rumourName',options:[
   {say:'Leave us both on it.',value:'both',then:[['p-opsigonos','But one of you’s dead.'],['lykos','You freed us both.'],{pause:1.8},['p-opsigonos','There’s no rule against it. There’s a rule against nearly everything, but I don’t know of one against that. Two, then. One under the other.']]},
   {say:'How did you spell him?',value:'spell',then:[['p-opsigonos','The same as you.'],['lykos','Then write “of the Eleutheria” after his. So that somebody can find him.'],['p-opsigonos','Nobody’s asked for him.'],['lykos','I have.'],{pause:1.4},['p-opsigonos','That’s true. I’ll put that down, too. Asked for, once.',{feel:'warm'}]]},
  ]},
 ]},
 'rumour-home':{who:['p-chrysilla','lykos'],beats:[
  ['p-chrysilla','So there were two of you!'],['lykos','How do you know that?'],['p-chrysilla','It’s a quick street. Now, what do you want me to say? They’ll all be here for water any moment, and whatever I tell them now, by tonight it’s in the Piraeus.'],
  {pause:1.2,say:'It is true. The jars can be heard already, coming down the lane.'},
  {choose:'rumourSent',options:[
   {say:'Say there was another Lykos. He was a miner, and he rowed.',value:'other',then:[{pause:1.8},['p-chrysilla','That’s not a rumour. That’s only sad.'],['p-chrysilla','I’ll tell it well, though. By this evening he’ll have red hair, and a sweetheart at Sounion. He hasn’t got anybody else to see to it, has he?',{feel:'warm'}]]},
   {say:'Say a clerk made a mistake.',value:'slip',then:[['p-chrysilla','Nobody walks three streets to hear about a clerk.'],['p-chrysilla','I’ll say the clerk was in love. Then he’s allowed to make mistakes.',{feel:'wry'}]]},
   {say:'Say I’m warm.',value:'warm',then:[['p-chrysilla','Ha! They’ll all want to feel for themselves. You’ll be prodded for a week, my dear. And then they’ll be ashamed, and bring you soup.',{feel:'warm'}]]},
  ]},
  ['p-chrysilla','And you went round and asked every one of them who’d told him? Nobody does that! They must have had such a fright.'],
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
