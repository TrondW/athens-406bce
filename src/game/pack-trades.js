// Seven side matters from the trades, and the people who teach them. Plain
// data, like story-side.js. Each has a person with a wish, a turn, and one
// thing that is true and that he needs with his hands (src/life/trades).
//
// Every person and every word is invented. The facts stand in `evidence` and
// `lessons` with their sources. Nothing is quoted from an ancient text or a
// translation: where one is used, it is told in other words.
import {places} from '../life/trades/places.js';
const at=Object.fromEntries(places.map(p=>[p.id,p.at]));
const tunic={dress:'tunic'},man=(seed,age,head,cloth,border,more={})=>({seed,sex:'men',age,head,...tunic,cloth,border,...more}),woman=(seed,age,cloth,border,more={})=>({seed,sex:'women',age,cloth,border,cap:true,...more});
export const people={
  menon:{name:'Menon, potter',called:'the potter',who:man(2011,'adult','B',0x7a5a44,0x4c2f20,{shod:false,tall:.99})},
  melitta:{name:'Melitta, painter',called:'the woman with the brush',who:woman(2017,'adult',0x8a3f33,0xe3d2a8,{tall:.97})},
  pistias:{name:'Pistias, who watches kilns',called:'the man by the kiln',who:man(2027,'elder','C',0x4e4238,0x8a4a2c,{shod:false,wears:['pilos']})},
  phormis:{name:'Phormis, rowing-master',called:'the rowing-master',who:man(2029,'elder','A',0xb9aa88,0x2f4658,{shod:true,tall:1.02})},
  hegesias:{name:'Hegesias, grain clerk',called:'the clerk with the tablet',who:man(2039,'adult','C',0xd6c9a6,0x5b2333,{dress:'himation',pattern:1,shod:true})},
  euthydikos:{name:'Euthydikos, letter-cutter',called:'the letter-cutter',who:man(2053,'elder','B',0xc9bea2,0x6b5f4a,{shod:true,tall:.96})},
  timarete:{name:'Timarete, of the press',called:'the woman at the press',who:woman(2063,'elder',0x66703f,0xd8cba6,{tall:1.0})},
  dexios:{name:'Dexios, bronze-smith',called:'the smith',who:man(2069,'adult','A',0x3f3a36,0x9a5a2c,{bare:true,shod:true,tall:1.05})},
  habro:{name:'Habro, weaver',called:'the weaver',who:woman(2081,'adult',0x6b2f45,0xe8d9a8,{tall:1.01})},
  kallisto:{name:'Kallisto, bread-woman',called:'the bread-woman',who:woman(2083,'adult',0xb08a4e,0x6e3a22,{tall:1.03})},
  // who want something
  nikarete:{name:'Nikarete',called:'the woman with the sherds',who:woman(2087,'adult',0x3f4a57,0xcdbf9f,{tall:.98})},
  strymon:{name:'The new boy at Menon’s',called:'the new boy',who:man(2089,'youth','B',0x8c7653,0x5f4630,{shod:false,tall:.9})},
  philoxena:{name:'Philoxena',called:'the woman in front of the stone',who:woman(2099,'elder',0x2f3438,0x9a8f78,{tall:.94})},
  getas:{name:'Getas, mason',called:'the man with the plumb line',who:man(2111,'adult','C',0x7d6f5a,0x4b3b2a,{bare:true,shod:false,tall:1.03})},
  chairestrate:{name:'Chairestrate',called:'the woman on the slip',who:woman(2113,'elder',0x55604f,0xe0cfa4,{tall:.96})},
  daos:{name:'Daos, porter',called:'the porter who counts on his fingers',who:man(2129,'adult','A',0x6a4a44,0x3b2a22,{shod:false,tall:1.0})},
  kleobis:{name:'Kleobis',called:'the man with two baskets',who:man(2131,'elder','B',0x8a7f5c,0x3d5063,{shod:true,wears:['strawHat']})},
};
export const spots={nikarete:[-632.4,-819],sherds:[-634,-815.8],strymon:[-650.9,-817.6],philoxena:[-480.4,-203.2],stone:[-481.6,-204.6],getas:[-488.8,-203.1],chairestrate:[-6648.6,3857.6],daos:[-7285.6,3039.6],kleobis:[-1043.2,-1016.4],baskets:[-1044.4,-1015]};
const S=spots,side=true;
export const quests=[
 {id:'load',side,title:'A whole load, brown',tale:'Nikarete’s kiln has given her forty brown cups, and somebody has to be to blame.',when:{trade:'kiln'},steps:[
  {id:'heap',do:'find',thing:'wasters',at:S.sherds,scene:'load-heap',prompt:'Look through the sherds',task:'Look at what came out of the kiln',where:'On the heap beside her. Nobody has swept it up.'},
  {id:'ask',do:'talk',scene:'load-pistias',at:at.kiln,task:'Ask Pistias what turns black into brown',where:'By the kiln, from the afternoon on. In the morning he sleeps.',lesson:'three-fires'},
  {id:'fire',do:'work',work:'Kiln',at:at.kiln,need:.5,with:{who:'Pistias',title:'Nikarete’s second load',note:'Air: red. No air: black. Air again: red, but only where it has not closed.'},prompt:'Fire her second load',task:'Fire what she has left',where:'At the same kiln, by night.',again:'“Not that,” says Pistias. “She has had that already.”'},
  {id:'word',do:'talk',scene:'load-word',at:S.nikarete,task:'Tell Nikarete what went wrong',where:'She is by the heap, in the daytime.',note:'Opened too soon. Black that has not closed goes brown again. She had known since the first cup.',reward:{obols:4,name:{potters:4}}},
 ]},
 {id:'nuts',side,title:'Figs over the new one',tale:'Menon has a new boy, and has not asked what he is called.',steps:[
  {id:'buy',do:'life',want:{goods:{figs:1}},task:'Get a string of dried figs',where:'In the market, or from anybody who has a tree.',note:'Figs, nuts, and a hearth to stand by.'},
  {id:'hearth',do:'talk',scene:'nuts-hearth',at:at.wheel,task:'Bring the figs to Menon',where:'At the wheel, in the daytime.',lesson:'welcome',reward:{goods:{figs:-1}}},
  {id:'cup',do:'work',work:'Wheel',at:at.wheel,need:.5,with:{who:'Menon',title:'A cup for the new boy',kind:'skyphos',note:'His own cup. It does not have to be pretty. It has to be his.'},prompt:'Throw him a cup',task:'Throw a cup for the boy',where:'On Menon’s wheel.',again:'The boy looks at it politely. Once more.'},
  {id:'name',do:'talk',scene:'nuts-name',at:S.strymon,task:'Give the boy his cup',where:'He is by the clay tub.',note:'A master gives a name as he gives a tunic. There was another one under it.',reward:{name:{potters:3,gods:1}}},
 ]},
 {id:'nine',side,title:'Eight, and there ought to be nine',tale:'Philoxena has ordered a stone for her son, and cannot find him on it. She cannot read.',steps:[
  {id:'stone',do:'find',thing:'list',at:S.stone,scene:'nine-stone',prompt:'Read down the stone',task:'Look for the name on the stone',where:'The narrow one, leaning on the wall. Red paint, not cut yet.',lesson:'stoichedon'},
  {id:'mason',do:'talk',scene:'nine-mason',at:at.stele,task:'Show Euthydikos where the row is short',where:'At his bench, a few steps on.'},
  {id:'cut',do:'work',work:'Stele',at:at.stele,need:.5,with:{who:'Euthydikos',title:'The row that was short',text:'grave',note:'Count the painted letters against the row above. If one is missing, say so before you cut past the place.'},prompt:'Take the chisel',task:'Cut the row as it ought to be',where:'At Euthydikos’ bench.',again:'“She can’t read,” says Euthydikos. “But she’ll put her hand on it. Again.”'},
  {id:'show',do:'talk',scene:'nine-show',at:S.philoxena,task:'Show Philoxena where he stands',where:'She has not gone away.',note:'Second row, fourth from the left. She counts it with her finger now.',reward:{name:{stone:4,gods:2}}},
 ]},
 {id:'same',side,title:'The same line, the same six obols',tale:'Getas earns what a citizen earns. Then he goes home, and does not have it any more.',needs:['nine'],steps:[
  {id:'cut',do:'work',work:'Stele',at:at.stele,need:.5,with:{who:'Euthydikos',title:'The building accounts',text:'names',note:'Citizens, foreigners and slaves, one below the other. The stone makes no difference between them.'},prompt:'Cut the names',task:'Cut the names for the building accounts',where:'At Euthydikos’ bench.',again:'“They’ll all come and look for their own,” says Euthydikos. “So.”',lesson:'same-pay',reward:{obols:5}},
  {id:'told',do:'talk',scene:'same-told',at:S.getas,task:'Tell Getas that he is on the stone',where:'By the wall, with the plumb line.',note:'Six obols on the stone. What is not on it: into whose hand.',reward:{name:{stone:3}}},
 ]},
 {id:'bench',side,title:'The third bench',tale:'Chairestrate asks every crew that comes in the same question.',when:{trade:'row'},steps:[
  {id:'list',do:'talk',scene:'bench-list',at:at.row,task:'Ask Phormis about the lists',where:'On the slip, where the crews come in.',lesson:'benches'},
  {id:'pull',do:'work',work:'Row',at:at.row,need:.55,with:{who:'Phormis',title:'Behind the third bench',note:'The man in front of him has rowed there for eleven years. Follow his back.'},prompt:'Sit down behind the third bench',task:'Row with the old hands',where:'At Zea, before the afternoon wind.',again:'“He won’t talk to a man who rows like that,” says Phormis.'},
  {id:'tell',do:'talk',scene:'bench-tell',at:S.chairestrate,task:'Tell Chairestrate what he heard',where:'Farther along the water.',note:'On the bench nobody had asked whose man he was. They had asked if he could keep time.',reward:{name:{harbour:4}}},
 ]},
 {id:'short',side,title:'Always one short',tale:'Daos carries as much as the others, and every evening the tablet says one less.',when:{trade:'quay'},steps:[
  {id:'carry',do:'work',work:'Quay',at:at.quay,need:.62,with:{who:'Hegesias',title:'Daos’ load',note:'He carries for Daos today, and counts for himself. It is the number that matters.'},prompt:'Carry in Daos’ place',task:'Carry, and count for yourself',where:'On the quay, while there is a ship.',again:'He has lost count somewhere. So he cannot say anything.'},
  {id:'clerk',do:'talk',scene:'short-clerk',at:at.quay,task:'Speak to Hegesias about the number',where:'He is sitting on yesterday’s sacks.',lesson:'pebbles'},
  {id:'tell',do:'talk',scene:'short-tell',at:S.daos,task:'Tell Daos about the pebble',where:'At the end of the quay.',note:'One pebble at the bottom of the jar, for luck. It had cost Daos an obol a week.',reward:{obols:3,name:{harbour:4}}},
 ]},
 {id:'hers',side,title:'Two baskets',tale:'Kleobis has olives in two baskets, and will only talk about one of them.',when:{trade:'press'},steps:[
  {id:'look',do:'find',thing:'olives',at:S.baskets,scene:'hers-look',prompt:'Look into the baskets',task:'Look at the olives',where:'Beside him. One of them is covered with a cloak.'},
  {id:'ask',do:'talk',scene:'hers-tree',at:at.press,task:'Ask Timarete whose olives those are',where:'At the press.',lesson:'her-trees'},
  {id:'press',do:'work',work:'Press',at:at.press,need:.5,with:{who:'Timarete',title:'The basket that is his',note:'His own go through first. The other basket stays covered.'},prompt:'Press his own olives',task:'Press what belongs to Kleobis',where:'At the press.',again:'“He has little enough,” says Timarete. “Don’t give half of it to the floor.”'},
  {id:'say',do:'talk',scene:'hers-say',at:S.kleobis,task:'Give Kleobis his oil',where:'He is standing in front of the other basket.',note:'She had grown up through his wall. He had not planted her, and he had not told anybody.',reward:{goods:{oil:1},name:{land:4,gods:1}}},
 ]},
];
export const asks=[
  {side:'load',who:'nikarete',scene:'load-ask',flag:'loadJob',want:{trade:'kiln'}},{side:'nuts',who:'strymon',scene:'nuts-ask',flag:'nutsJob',want:{worked:{wheel:1}}},{side:'nine',who:'philoxena',scene:'nine-ask',flag:'nineJob'},
  {side:'same',who:'getas',scene:'same-ask',flag:'sameJob'},{side:'bench',who:'chairestrate',scene:'bench-ask',flag:'benchJob',want:{trade:'row'}},{side:'short',who:'daos',scene:'short-ask',flag:'shortJob',want:{trade:'quay'}},{side:'hers',who:'kleobis',scene:'hers-ask',flag:'hersJob',want:{trade:'press'}},
];
export const cast=[
  {id:'menon',task:'nuts',at:at.wheel,yaw:1.1,clip:'idle',act:2},{id:'melitta',task:'paint',at:at.paint,yaw:1.4,clip:'idle',act:2},
  // He is there by night, and only then awake.
  {id:'pistias',at:at.kiln,yaw:.9,clip:'lean',things:['staff'],act:2},
  {id:'phormis',task:'bench',at:at.row,yaw:.6,clip:'idle',act:2,want:{trade:'row'}},{id:'hegesias',task:'short',at:at.quay,yaw:1.3,clip:'write',things:['tablet','stylus'],act:2,want:{trade:'quay'}},
  {id:'euthydikos',task:'nine',at:at.stele,yaw:.53,clip:'chisel',things:['mallet','chisel'],act:2},{id:'timarete',task:'hers',at:at.press,yaw:2.8,clip:'idle',act:2,want:{trade:'press'}},
  {id:'dexios',task:'bowl',at:at.bowl,yaw:.5,clip:'idle',act:2},{id:'habro',task:'band',at:at.band,yaw:2.3,clip:'spin',things:['spindle','distaff'],act:2},{id:'kallisto',task:'bread',at:at.bread,yaw:.45,clip:'knead',act:2},
  {id:'nikarete',task:'load',at:S.nikarete,yaw:-1.9,clip:'idle',act:2},{id:'strymon',task:'nuts',at:S.strymon,yaw:2.2,clip:'idle',act:2,want:{worked:{wheel:1}}},
  {id:'philoxena',task:'nine',at:S.philoxena,yaw:-2.4,clip:'idle',act:2},{id:'getas',task:'same',at:S.getas,yaw:1.7,clip:'idle',act:2},
  {id:'chairestrate',task:'bench',at:S.chairestrate,yaw:.4,clip:'idle',act:2,want:{trade:'row'}},{id:'daos',task:'short',at:S.daos,yaw:-2,clip:'idle',act:2,want:{trade:'quay'}},
  {id:'kleobis',task:'hers',at:S.kleobis,yaw:-.8,clip:'idle',act:2,want:{trade:'press'}},
];
const no=(who,text,say='Not today.')=>({say,value:'no',then:[[who,text]]});
export const scenes={
  // ---- the kiln ----
  'load-ask':{who:['nikarete','lykos'],beats:[
    ['nikarete','Black, I said. Forty cups, black. What would you call that?',{feel:'stern'}],['lykos','Brown.'],['nikarete','So you see it, too. I thought it was me.'],
    ['nikarete','It’s the clay. The clay man has cheated me. Or it’s Pistias, who sat at the fire. My husband never had a brown load.'],['lykos','Where is he?'],['nikarete','In the ships.'],
    {choose:'loadJob',options:[
      {say:'Let me see the sherds.',value:'look',then:[['nikarete','They’re there. Take your time. They won’t get any blacker.']]},
      {say:'Who opened the kiln?',value:'who',then:[{pause:1.4},['nikarete','It was opened when it was opened. Look at the sherds, if you want to do something.']]},
      no('nikarete','No. Everybody has their own brown.'),
    ]},
  ]},
  'load-heap':{who:['lykos'],beats:[
    {pause:2.6,say:'Red clay, as it should be. The paint sits where it was put, sharp at the edges. Only it is brown.'},
    {pause:2.6,say:'He finds two that stood at the very back, close to the fire. They are black, and one can see a face in them.'},
    {pause:2.2,say:'The same clay, then, and the same paint. Something else was not the same.'},
  ]},
  'load-pistias':{who:['pistias','lykos'],beats:[
    ['pistias','You have a sherd in your hand. Nobody brings me a sherd because he’s happy.'],['lykos','The ones at the back are black. All the others are brown.'],
    ['pistias','Then it’s not the clay. Listen. First she gets air, and everything is red. Then I shut her up and give her green wood, and everything is black. The whole cup, foot and all.'],
    ['lykos','And then?'],['pistias','Then I wait. In the heat the paint closes, like an eye. And when I let the air in again, the clay goes red, and the paint doesn’t notice. It’s shut.'],
    ['lykos','And if one opens too early?'],['pistias','Then it notices.'],{pause:1.6},['pistias','I said, another hour. She said, it’s dark enough. I sit at the fire. It’s not my kiln.',{feel:'tired'}],
  ]},
  'load-word':{who:['nikarete','lykos'],beats:[
    ['nikarete','They’re black.'],['lykos','They’re black.'],{pause:1.8,say:'She turns the first one over, and then the next, until there is none left to turn over.'},
    {choose:'loadTold',options:[
      {say:'It was opened too early.',value:'plain',then:[['nikarete','I know.'],{pause:1.4},['nikarete','It was so quiet. He always whistled, when he waited. I couldn’t stand it any longer, and I took the stone away.',{feel:'sad'}]]},
      {say:'The fire has its moods.',value:'kind',then:[['nikarete','You’re a bad liar. That’s a good thing to know about somebody.',{feel:'wry'}],['nikarete','I took the stone away. It was too quiet.']]},
      {say:'The clay man didn’t cheat you.',value:'clay',then:[['nikarete','No. And I’ve told everybody he did. So I have a walk in front of me.',{feel:'tired'}]]},
    ]},
    ['nikarete','Next time you sit there with me. You don’t have to whistle.',{feel:'warm'}],
  ]},
  // ---- the wheel ----
  'nuts-ask':{who:['strymon','lykos'],beats:[
    ['strymon','I’m Strymon. Since yesterday.'],['lykos','And before?'],['strymon','That’s a river. I’m not from there. He said, all the good ones come from there.'],
    ['lykos','Did they throw anything over you?'],['strymon','What?'],['lykos','Figs. Nuts. At the hearth, when you came in.'],['strymon','No. Is that bad?',{feel:'afraid'}],
    {choose:'nutsJob',options:[
      {say:'It’s sticky. But it ought to be done.',value:'yes',then:[['strymon','Did they do it with you?'],['lykos','Twice.']]},
      {say:'I’ll speak to Menon.',value:'speak',then:[['strymon','Don’t say that I asked.'],['lykos','You didn’t.']]},
      no('strymon','No. I have to stir, anyway.'),
    ]},
    {if:{nutsJob:['yes','speak']},then:[{pause:1.6,say:'A string of figs is an obol. Menon will have nuts. Menon has nuts in every pocket.'}]},
  ]},
  'nuts-hearth':{who:['menon','lykos'],beats:[
    ['menon','Figs. For me?'],['lykos','For the boy. Over his head.'],['menon','Ah.',{feel:'tired'}],{pause:1.4},['menon','My wife always did that. I bought him, I showed him the tub, and I thought there was something else.'],
    {pause:3,say:'They stand him by the hearth. Menon throws too hard, and Lykos too carefully. A nut rolls under the wheel, and the boy, before he can think, goes after it.'},
    ['menon','He’s keeping it. Good. That’s how it ought to be. They’re for picking up.',{feel:'warm'}],['lykos','He needs a cup of his own.'],['menon','There is the wheel. I haven’t got all day, but I have a piece of it.'],
  ]},
  'nuts-name':{who:['strymon','lykos'],beats:[
    {pause:1.8,say:'He takes the cup with both hands, as one takes something that belongs to somebody else.'},['strymon','It isn’t fired.'],['lykos','No. It goes in with the next load. You’ll know it.'],
    {choose:'nutsName',options:[
      {say:'What did your mother call you?',value:'asked',then:[{pause:2},['strymon','Sitas.'],['lykos','Sitas.'],['strymon','You say it wrong. But it’s all right.',{feel:'warm'}]]},
      {say:'I’ve had three names. One gets used to it.',value:'three',then:[['strymon','Which one is the right one?'],['lykos','The one I turn round for.']]},
      {say:'(Scratch a line under the foot, and hand him the point.)',value:'mark',then:[{pause:2.6,say:'He thinks for a while. Then he scratches something, and holds his thumb over it.'}]},
    ]},
    ['strymon','I still have the nut.'],['lykos','Eat it.'],['strymon','No.'],
  ]},
  // ---- the stone ----
  'nine-ask':{who:['philoxena','lykos'],beats:[
    ['philoxena','Can you read?'],['lykos','Slowly.'],['philoxena','That’s enough. My son is on this one, they say. Show me where.'],
    ['lykos','What was he called?'],['philoxena','Soterides. The painter read it all out to me, very fast. I didn’t hear him. I said thank you.',{feel:'sad'}],
    {choose:'nineJob',options:[
      {say:'I’ll look for him.',value:'yes',then:[['philoxena','I’ll stand here. I’m good at that.']]},
      {say:'When did he read it to you?',value:'when',then:[['philoxena','This morning. And yesterday. I thought, perhaps I’d missed it.'],['lykos','I’ll look.']]},
      no('philoxena','No. I’ve time. Somebody else will come.','I have to go on.'),
    ]},
  ]},
  'nine-stone':{who:['lykos'],beats:[
    {pause:2.4,say:'The letters stand in rows and in columns, each under another, like men on parade. No gaps between the words.'},
    {pause:2.6,say:'He runs a finger down the right-hand edge. Nine letters, nine, nine. Only in the second row the finger finds nothing. Eight.'},
    {pause:2.6,say:'He reads it aloud. Here lies Sotrides. There is a letter missing in the middle, and there is nobody of that name.'},
  ]},
  'nine-mason':{who:['euthydikos','lykos'],beats:[
    ['euthydikos','Not now.'],['lykos','The second row has eight.'],['euthydikos','They have nine. They all have nine. That’s what they’re for.'],{pause:2.4,say:'He goes over and counts. He counts with the chisel, without touching the stone.'},
    ['euthydikos','Eight.',{feel:'tired'}],['euthydikos','Do you know what I would have cut there? A man who has never existed. And hers would have been gone twice.'],
    ['lykos','She’s standing out there.'],['euthydikos','I know. I thought that she was somebody’s mother.'],{pause:1.6},['euthydikos','He paints it in again, and you cut. You found him.'],
  ]},
  'nine-show':{who:['philoxena','lykos'],beats:[
    ['lykos','Here. From the edge, four across. This one, like a bent twig. That’s where he starts.'],{pause:3,say:'He puts her finger into the first letter. The edges are still sharp, and there is dust in it.'},
    {choose:'nineSaid',options:[
      {say:'It was painted wrong. Now it’s right.',value:'truth',then:[['philoxena','So he really wasn’t there.'],['lykos','No.'],['philoxena','Good. I thought it was my ears.']]},
      {say:'He was there all the time.',value:'kind',then:[['philoxena','You’ve got dust on your hands.',{feel:'wry'}],{pause:1.4},['philoxena','Thank you.']]},
      {say:'(Say nothing, and count the letters with her.)',value:'count',then:[{pause:2.6,say:'Six in this row, and three in the next. She does it again alone.'}]},
    ]},
    ['philoxena','It’s cold. He was always cold.'],{pause:1.6},['philoxena','I’ll come in the evening. The sun is on this side then.'],
  ]},
  // ---- the accounts ----
  'same-ask':{who:['getas','lykos'],beats:[
    ['getas','You’re the one who counts. There’s a stone coming with the building accounts. Who worked, and what he got.'],['lykos','Are you on it?'],
    ['getas','I flute columns. On the left of me a man from the deme of Kollytos, on the right one from Miletos who pays the foreigners’ tax. We finish on the same evening, and we get the same. To the half-obol.'],
    ['lykos','That’s fair.'],['getas','Isn’t it? Then we go home.'],
    {choose:'sameJob',options:[
      {say:'And who has it then?',value:'who',then:[['getas','The man I go home to.'],{pause:1.4},['getas','But it’s on the stone with my name. I’d like that to be cut properly.']]},
      {say:'I’ll cut it myself.',value:'yes',then:[['getas','Three strokes for the A. Not two and a hope.',{feel:'wry'}]]},
      no('getas','No. The stone can wait. That’s what it’s good at.'),
    ]},
  ]},
  'same-told':{who:['getas','lykos'],beats:[
    ['lykos','You’re on it. Between Kollytos and Miletos.'],['getas','What size?'],['lykos','The same.'],{pause:2,say:'He pulls the plumb line up and winds it round his hand, slowly.'},
    {choose:'sameWord',options:[
      {say:'I was at that kind of table. The money goes past.',value:'own',then:[['getas','And then?'],['lykos','Then they needed rowers.'],['getas','They don’t need fluters that badly.',{feel:'wry'}]]},
      {say:'Can you put something by?',value:'save',then:[['getas','He leaves me one obol in six. I’m buying myself. I’ve got as far as the left foot.',{feel:'wry'}]]},
      {say:'In a hundred years nobody will know who took it home.',value:'years',then:[['getas','No. They’ll think that I was paid.'],{pause:1.6},['getas','Let them. I’d like somebody to think so.']]},
    ]},
    ['getas','Did you do the A with three?'],['lykos','With three.'],
  ]},
  // ---- the ship ----
  'bench-ask':{who:['chairestrate','lykos'],beats:[
    ['chairestrate','Were you in the ships?'],['lykos','One of them.'],['chairestrate','Third bench from the stern, on the side where the sun goes down. A big man. Laughs when he shouldn’t.'],
    ['lykos','Your son?'],['chairestrate','I brought him up. He belonged to the house. So did I, once.'],{pause:1.6},['chairestrate','I go to the clerks, and they ask whose man he was. I want to know if he was there. They want to know whose.',{feel:'tired'}],
    {choose:'benchJob',options:[
      {say:'I’ll ask the rowing-master.',value:'yes',then:[['chairestrate','He knows me. He goes into the shed when I come.']]},
      {say:'What was he called?',value:'name',then:[['chairestrate','On the list, Manes. Half of them are called that. I called him Tibi.'],['lykos','I’ll ask.']]},
      no('chairestrate','No. There’s another crew coming at noon.','I can’t help you.'),
    ]},
  ]},
  'bench-list':{who:['phormis','lykos'],beats:[
    ['phormis','She’s sent you.',{feel:'tired'}],['lykos','What do you have on the lists?'],
    ['phormis','Everybody. First the officers. Then the citizens, by their demes. Then the foreigners who live here. Then the others, and with each of them, whose he is.'],
    ['lykos','On one list?'],['phormis','One ship, one list. On the water you can’t tell. Try it: put a rich man behind an oar for an hour, and look at him from behind.'],
    ['phormis','Ask old Sime, on the third bench. He was two seats away from half the fleet. But he doesn’t talk on land. You’ll have to row with him.'],
  ]},
  'bench-tell':{who:['chairestrate','lykos'],beats:[
    ['lykos','Third bench. There’s a man who sat behind him.'],['chairestrate','What did he say?'],
    {choose:'benchSaid',options:[
      {say:'That he kept good time.',value:'time',then:[{pause:1.8},['chairestrate','Tibi? He couldn’t clap to a song.'],['lykos','He said, after the first month.'],['chairestrate','After the first month.',{feel:'warm'}]]},
      {say:'That he laughed when a wave came in.',value:'laugh',then:[['chairestrate','Yes.'],{pause:1.6},['chairestrate','Yes. That’s him.',{feel:'warm'}]]},
      {say:'That he changed ships before the battle. More he didn’t know.',value:'more',then:[['chairestrate','Which ship?'],['lykos','He didn’t know.'],['chairestrate','Then he’s in one that I haven’t asked.']]},
    ]},
    ['lykos','Nobody asked him whose man he was. Not on the bench.'],['chairestrate','No. What did they ask?'],['lykos','If he could keep time.'],
  ]},
  // ---- the quay ----
  'short-ask':{who:['daos','lykos'],beats:[
    ['daos','How many is this?'],['lykos','Nine fingers.'],['daos','That’s right. One is in Byzantion. So I count to nine, and then I start again, and I remember that I have. And every evening the tablet says one less.'],
    ['lykos','Did you tell him?'],['daos','I said, I have eleven. He said, on what?',{feel:'stern'}],
    {choose:'shortJob',options:[
      {say:'I’ll carry for you today. And count.',value:'yes',then:[['daos','He gives everybody pebbles. Watch the jar.']]},
      {say:'Perhaps you do forget one.',value:'doubt',then:[['daos','Perhaps. Every day the same one?'],{pause:1.2},['lykos','I’ll carry a load. Then we’ll see.']]},
      no('daos','No. It’s only an obol. A week.'),
    ]},
  ]},
  'short-clerk':{who:['hegesias','lykos'],beats:[
    ['lykos','My number is one more than yours.'],['hegesias','Everybody’s number is one more than mine. I take that into account.'],['lykos','Tip out the jar.'],
    {pause:3,say:'He lays the pebbles on the board, in rows, from the right to the left. When the jar is empty, he knocks on the bottom. One more falls out, flat and white.'},
    ['hegesias','That one doesn’t count. That one was in it before. For luck.'],['lykos','So you take one off.'],['hegesias','Of course I take one off. I’m an honest man.'],{pause:1.6},['lykos','And when you wash the jar?'],
    {pause:2.4,say:'Hegesias looks at the white pebble. One can see him going back through the summer, evening by evening.'},
    {choose:'shortHow',options:[
      {say:'You owe Daos some obols.',value:'plain',then:[['hegesias','Eleven weeks.',{feel:'tired'}],['hegesias','I’ll write it down. No. I’ll give it to him. If I write it down, somebody will ask.']]},
      {say:'You could have asked him why he was angry.',value:'ask',then:[['hegesias','I thought he was from Phrygia.'],['lykos','He is from Phrygia.'],['hegesias','Yes. I see what you mean.']]},
      {say:'Put the lucky one in your shoe.',value:'joke',then:[['hegesias','Then I’d limp.'],['lykos','Then you’d remember.',{feel:'wry'}]]},
    ]},
  ]},
  'short-tell':{who:['daos','lykos'],beats:[
    ['lykos','It was a pebble. He put one in for luck, and took it off again every evening. Even when it wasn’t there.'],['daos','For luck.'],['lykos','Yes.'],{pause:2},['daos','Whose?'],
    {pause:1.8,say:'He laughs first. It takes a while before it is over.'},['daos','He came by. He put eleven obols into my hand, one after the other, and counted out loud. I let him do it twice.',{feel:'warm'}],
    ['daos','Three of them are yours. No. A count is work.'],
  ]},
  // ---- the press ----
  'hers-ask':{who:['kleobis','lykos'],beats:[
    ['kleobis','Two baskets. One is for pressing.'],['lykos','And the other?'],['kleobis','Is a basket.'],{pause:1.4},['kleobis','You’re the one who hangs on the beam. Then you’ll be careful. Some of these have grown on my land, and some have grown on my land and aren’t mine.'],
    {choose:'hersJob',options:[
      {say:'Whose are they?',value:'whose',then:[['kleobis','Look at them. Then ask her at the press. I don’t want to have said it.']]},
      {say:'I’ll press what you give me.',value:'yes',then:[['kleobis','That’s what I’m afraid of. Look at them first.']]},
      no('kleobis','No. I’ll stand here until I know, then.'),
    ]},
  ]},
  'hers-look':{who:['lykos'],beats:[
    {pause:2.4,say:'In the open basket, olives as one knows them: green, violet, some with a hole.'},{pause:2.6,say:'Under the cloak they are small, all alike, and nearly black. There is a twig with them, and somebody has tied a thread round it.'},
    {pause:2.2,say:'He puts the cloak back the way it was.'},
  ]},
  'hers-tree':{who:['timarete','lykos'],beats:[
    ['lykos','He has two baskets. One of them has a cloak on.'],['timarete','So he has come after all.'],{pause:1.4},['timarete','They’re from her tree. There are some of those about, in the middle of people’s fields. The city writes them down, and somebody goes round every month and looks if they are still standing.'],
    ['lykos','And the olives?'],['timarete','They go into her oil. The winners at the great festival get it in jars. It isn’t his, and it isn’t mine.'],
    ['lykos','And if one had pressed it by mistake?'],['timarete','People used to die for that. Now one is only asked about it, in front of everybody.',{feel:'stern'}],
    ['timarete','His own first. And the beam doesn’t need to know what’s in the other one.'],
  ]},
  'hers-say':{who:['kleobis','lykos'],beats:[
    ['lykos','Yours. One jar and a half.'],{pause:1.6,say:'He holds it against the light. Then he looks at the other basket again.'},['kleobis','She came up through my wall nine years ago. I thought, a wild one. Then the leaves turned, and I thought, oh.'],
    {choose:'hersSaid',options:[
      {say:'Tell the warden. He counts them anyway.',value:'warden',then:[['kleobis','Then there’ll be a fence, and a man every month.'],['lykos','Yes.'],['kleobis','He could help me with the wall.',{feel:'wry'}]]},
      {say:'Bring them to her. On the hill.',value:'hill',then:[['kleobis','A basket? With my knees?'],{pause:1.4},['kleobis','Yes. One could do that. One would be out of the house.',{feel:'warm'}]]},
      {say:'Nobody has asked you yet.',value:'quiet',then:[['kleobis','No. That’s what I tell myself in the evenings.'],{pause:1.4},['kleobis','It has never yet helped.',{feel:'tired'}]]},
    ]},
    ['kleobis','She bears every year, you know. Mine only every other.'],
  ]},
};
export const later=[
  {after:'nuts',act:3,who:'menon',scene:'menon-later'},{after:'short',act:3,who:'hegesias',scene:'hegesias-later'},
];
Object.assign(scenes,{
  'menon-later':{who:['menon','lykos'],beats:[['menon','He turns for me now, the boy. He counts under his breath. I don’t know in which language.'],['lykos','Did you ask?'],['menon','I listen. It’s a good language for turning.',{feel:'warm'}]]},
  'hegesias-later':{who:['hegesias','lykos'],beats:[['hegesias','I wash the jar every evening now. In front of all of them.'],['lykos','And?'],['hegesias','They applaud.',{feel:'tired'}]]},
});
export const evidence={
  load:{title:'Black, and then not',known:[
    ['One firing, three changes of air','The clay and the gloss are the same clay, one of them finer. Air turns both red, smoke turns both black, and when air is let in again only the coarse clay goes back to red. The gloss has sealed itself in the heat.','Wikipedia, Three-phase firing'],
    ['Going wrong','Vases with brown or red patches where black was meant are common. Whether good pots went through one firing or several is argued about.','World History Encyclopedia, Greek Pottery; Wikipedia, Three-phase firing'],
    ['The enemies of a kiln','An old poem wishes goblins on the kilns of potters who do not pay the singer.','Pseudo-Homer, Epigram 14'],
  ],ours:'Nikarete, Pistias, the forty cups, and that a stone was taken away too soon.'},
  nuts:{title:'Figs, nuts and a name',known:[
    ['At the hearth','A newly bought slave was brought to the hearth, and dried figs, nuts and small sweet things were poured over him. The others picked them up.','Aristophanes, Wealth 768 with the ancient notes; Demosthenes 45.74'],
    ['A new name','Masters gave names as they liked. Many slaves were called after the place that they came from, or were thought to come from.','Plato, Cratylus 384d; Strabo 7.3.12'],
  ],ours:'The boy, both his names, Menon’s pockets, and the cup.'},
  nine:{title:'Letters in ranks',known:[
    ['Stoichedon','In many Athenian inscriptions of this time every letter stands exactly under another, with the same number in each line and no gaps between words. So a line that is one letter short shows at once.','Wikipedia, Stoichedon'],
    ['Paint first','Red paint has been found in the letters of many stones. That the text was also painted on before cutting is likely, and not certain.','Corinth VIII 1, on several stones; the painting beforehand is inferred'],
  ],ours:'Philoxena, her son, Euthydikos, the words on the stone and the missing letter.'},
  same:{title:'Six obols a head',known:[
    ['The building accounts','The accounts of the temple on the Acropolis for 408/7 name citizens, resident foreigners and slaves, and pay them alike for the same work. Several of the men who fluted the columns were slaves, working beside their masters.','IG I³ 476'],
    ['Whose money it was','A slave’s pay belonged by law to his master. Some lived on their own and handed over a fixed part.','Xenophon, Ways and Means 4.14; Aischines 1.97'],
  ],ours:'Getas, his arrangement, and that he is on this stone. The real stone has other names.'},
  bench:{title:'One ship, one list',known:[
    ['Who was in a crew','A long list of crews from the end of the fifth century names officers, citizens by deme, foreigners, and slaves with their owners. Its exact date is disputed.','IG I³ 1032'],
    ['Paid, not chained','Rowers were free men or slaves who were paid. Slaves who had rowed at Arginousai were given their freedom, and Aristophanes says on the stage that this was right.','Aristophanes, Frogs 686–705; Thucydides 8.45'],
  ],ours:'Chairestrate, Tibi, old Sime and what was said on the bench.'},
  short:{title:'Counting with pebbles',known:[
    ['Pebbles','People counted on their fingers and with pebbles, on a board or from hand to hand. Several marble counting boards have survived.','Herodotos 2.36; Aristophanes, Wasps 656; Wikipedia, Salamis Tablet'],
    ['Grain by sea','The city lived to a great part on grain from overseas, much of it through the Hellespont.','Demosthenes 20.31–32, for the next century; Xenophon, Hellenika 1.1.35'],
  ],ours:'Daos, Hegesias, the jar, and the lucky pebble. How sacks were tallied at the quay we do not know.'},
  hers:{title:'The goddess’s trees',known:[
    ['Sacred olives','Some olive trees on private land belonged to Athena. To dig one out was a crime. Inspectors were sent out, and they were looked at every month.','Lysias 7'],
    ['Where the oil went','It was given in jars to the winners at the Great Panathenaia. In older days, the man who cut one down could be put to death.','Aristotle, Constitution of the Athenians 60'],
  ],ours:'Kleobis, his wall, his basket, and Timarete.'},
};
export const lessons={
  'three-fires':{title:'Three airs, one fire',text:'With air the whole pot fires red. With the vents shut and green wood it turns black all over, and the fine gloss melts shut. Let the air back in, and only the bare clay turns red again. Open too early, and the black goes with it.',source:'Wikipedia, Three-phase firing',sure:'attested'},
  'attic-cup':{title:'A foot of its own',text:'Potters threw larger shapes in pieces, joined them when the clay was leather-hard, and turned the foot separately. A helper kept the heavy wheel going by hand. One sees him at it on painted pots.',source:'G. M. A. Richter, The Craft of Athenian Pottery (1923)',sure:'attested'},
  'left-alone':{title:'The background is the painting',text:'In red-figure the figure is what one leaves. The painter draws the outline, puts in the inner lines, and then fills in everything around it with gloss. One vase shows a woman painting among the men of a workshop.',source:'The Caputi hydria: Journal of Hellenic Studies, abstract, and the Beazley Archive',sure:'disputed'},
  stoichedon:{title:'Each under the other',text:'Letters on Attic stones often stand in files as well as in rows, the same number in every line, without gaps. A line that comes out short means that something was left out, even to somebody who cannot read a word of it.',source:'Wikipedia, Stoichedon',sure:'attested'},
  'same-pay':{title:'The same for the same',text:'On the Erechtheion citizens, foreigners and slaves were paid the same rate for the same work: six obols a day for labourers, and for much else by the piece. The stone does not say who kept the money at home. A slave’s pay was his master’s.',source:'IG I³ 476 (408/7 BCE)',sure:'attested'},
  benches:{title:'Who rowed the ships',text:'Citizens, resident foreigners and slaves rowed in the same crews, and they were paid: three obols a day in these years, when there was money. Nobody was chained to an oar. That belongs to galleys two thousand years later.',source:'IG I³ 1032; Thucydides 8.45',sure:'attested'},
  pebbles:{title:'Pebbles that count',text:'Sums were done with pebbles on a marked board, where the place of a pebble says what it is worth. The Greek word for reckoning comes from the word for pebble.',source:'Herodotos 2.36; Aristophanes, Wasps 656; Wikipedia, Salamis Tablet',sure:'attested'},
  'her-trees':{title:'A tree that isn’t yours',text:'Some olive trees belonged to Athena, wherever they stood. The city listed them, inspected them every month, and could try a man who dug one out. The oil went in painted jars to the winners at the Great Panathenaia.',source:'Lysias 7; Aristotle, Constitution of the Athenians 60',sure:'attested'},
  'first-oil':{title:'A beam and a stone',text:'Crushed olives were stacked in flat bags under a long beam fixed in the wall. Weights hung on the far end, and on one cup men hang there too. Water and oil ran out together, and the oil was taken off the top.',source:'Attic skyphos, Boston 99.525',sure:'attested'},
  annealing:{title:'Soft again',text:'Beaten bronze turns hard and then cracks. Heated until it glows and cooled, it is soft again. So a bowl is made of many short rounds, between the hammer and the fire.',source:'Wikipedia, Raising (metalworking)',sure:'attested'},
  sheds:{title:'The upright loom',text:'The warp hung from a beam, stretched by weights of clay, of which thousands have been found in Athens. Weaving went from the top downwards. Men wove too, but mostly for pay; in houses it was the women’s work.',source:'Wikipedia, Warp-weighted loom; lekythos, New York 31.11.10',sure:'attested'},
  'bell-oven':{title:'Bread under a lid',text:'Small loaves were baked under a clay lid with hot coals heaped on and around it, or in a standing oven. Women sold bread in the market, and comedy gives them loud voices.',source:'Aristophanes, Wasps 1388–1414, Frogs 857–858; Houses and Households in Ancient Greece, on food',sure:'attested'},
  welcome:{title:'Poured over his head',text:'A new slave was led to the hearth of the house, and figs and nuts were poured over his head, for luck to the house. Brides were given the same welcome. The others scrambled for what fell.',source:'Aristophanes, Wealth 768 and the ancient notes on it; Demosthenes 45.74',sure:'attested'},
};
