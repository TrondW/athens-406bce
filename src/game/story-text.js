// "The Meal Tub": the words of the story. Plain data, no code. After the
// lead's story bible (briefs/STORY.md).
//
// After the sea battle at Arginousai (summer 406 BCE) a storm stopped the
// rescue of the shipwrecked. A man whose name is not recorded told the Athenian
// Assembly that he had been saved on a meal tub, and that the drowning had told
// him to report that the generals did not pick them up (Xenophon, Hellenika
// 1.7.11). The player is that man. His name, his past, three of the four dead
// men, the families and every word spoken here are our invention. Simias,
// Kerdon and Sannion are names from the building accounts of the Erechtheion
// (IG I³ 476): they fluted the column "next to the altar". What they say here,
// and that Sannion rowed and drowned, is ours.
//
// Lines follow talk-script.js. Nothing here is quoted from an ancient text or
// a translation.

// ---- who speaks ----
// who: see folk-wardrobe.js. name is what the player is shown.
const extra=(seed,sex,age,more={})=>({name:sex==='women'?'A woman':'A man',who:{seed,sex,age,...more}});
export const people={
  // What he looks like stands in src/living/lykos.js, for him who walks and for him who sits in a scene.
  lykos:{name:'Lykos',who:{seed:41,sex:'men',age:'youth'}},
  'zea-woman':{name:'A woman on the beach',who:{seed:143,sex:'women',age:'adult',cloth:0x3f3a35,border:0x8a7350,cap:true}},
  'women-1':extra(88,'women','elder',{cloth:0x5d6a5a,border:0xcfc4a2}),
  'women-2':extra(211,'women','adult',{cloth:0x93402c,border:0xe0cfa4}),
  'women-3':extra(377,'women','youth',{cloth:0x3f5570,border:0xd8cba6}),
  'women-4':extra(402,'women','elder',{cloth:0x6b5a44,border:0xb79c6c,tall:.94}),
  'rower-1':extra(301,'men','adult',{dress:'tunic',bare:true}),
  'rower-2':extra(322,'men','youth',{dress:'tunic',bare:true}),
  'rower-3':extra(347,'men','adult',{dress:'tunic'}),
  'rower-4':extra(361,'men','elder',{dress:'tunic'}),
  clerk:{name:'Clerk of the dockyards',who:{seed:512,sex:'men',age:'adult',head:'C',dress:'himation',cloth:0xe0d6bd,border:0x2f425f,pattern:2,shod:true}},
  mikon:{name:'Mikon',who:{seed:19,sex:'men',age:'child',dress:'tunic',cloth:0x7b766c,border:0x5a564e,pattern:0,shod:false}},
  carter:{name:'Carter',who:{seed:74,sex:'men',age:'elder',head:'B',dress:'tunic',cloth:0x54392a,border:0x8c7653,pattern:0,shod:false,tall:.95}},
  guard:{name:'Guard at the gate',who:{seed:619,sex:'men',age:'adult',head:'A',dress:'tunic',cloth:0x8f3a2a,border:0xe0cfa4,pattern:1,shod:true,wears:['helmet','corslet']}},

  myrto:{name:'Myrto',who:{seed:376,sex:'women',age:'adult',cloth:0x8c4a33,border:0xe0d2ae,cap:true}},
  doorkeeper:{name:'Doorkeeper',who:{seed:733,sex:'men',age:'elder',head:'C',dress:'tunic',cloth:0x3d5063,border:0xcdbf9f,shod:true}},
  pamphilos:{name:'Pamphilos',who:{seed:808,sex:'men',age:'elder',head:'A',dress:'himation',cloth:0xefe8d8,border:0x5b2333,pattern:3,shod:true,tall:1}},
  philinna:{name:'Philinna, ribbon-seller',who:{seed:91,sex:'women',age:'adult',cloth:0x3e5468,border:0xd3b878,cap:true,tall:.95}},
  sneerer:{name:'A man in a good cloak',who:{seed:450,sex:'men',age:'adult',head:'B',dress:'himation',cloth:0x7c2f3a,border:0xe4d4a8,pattern:3,shod:true}},
  'customer-1':extra(515,'women','adult',{cloth:0x5f6f4f,border:0xe0cfa4}),
  'customer-2':extra(533,'women','youth',{cloth:0xd9cdb0,border:0x93402c}),
  'customer-3':extra(561,'men','elder',{dress:'himation',cloth:0x8d8064}),
  simias:{name:'Simias, stone-worker',who:{seed:455,sex:'men',age:'elder',head:'B',dress:'himation',cloth:0x5d4632,border:0xa88d63,shod:true}},
  kerdon:{name:'Kerdon',who:{seed:567,sex:'men',age:'adult',head:'C',dress:'tunic',cloth:0xd3cfc4,border:0x7a6a4c,bare:true,shod:false}},
  baker:{name:'A woman with loaves',who:{seed:623,sex:'women',age:'elder',cloth:0x8a3b2e,border:0xe0cfa4,cap:true}},
  bencher:{name:'A man on the bench',who:{seed:689,sex:'men',age:'elder',head:'A',dress:'himation',cloth:0x8b8780,border:0x3e5468}},
  shipwatch:{name:'A man by the rope',who:{seed:701,sex:'men',age:'adult',head:'B',dress:'tunic',cloth:0x6f5a3c,border:0x3a4f6b}},
  runner:{name:'A boy with long legs',who:{seed:714,sex:'men',age:'youth',dress:'tunic',cloth:0xc9b98f,border:0x7a2f2a,shod:false}},
  // Act 3. Theramenes himself is never met, only men who speak for him.
  'cloak-1':{name:'A man in a good cloak',who:{seed:842,sex:'men',age:'adult',head:'C',dress:'himation',cloth:0x2f3f58,border:0xe4d4a8,pattern:3,shod:true}},
  'cloak-2':{name:'His friend',who:{seed:861,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0x6d2c34,border:0xd8cba6,pattern:2,shod:true}},
  friend:{name:'A cousin of one of the generals',who:{seed:877,sex:'men',age:'adult',head:'B',dress:'himation',cloth:0x6f7468,border:0x2f425f,shod:true}},
  eukles:{name:'Eukles, a pilot',who:{seed:903,sex:'men',age:'elder',head:'B',dress:'tunic',cloth:0x3f5a6b,border:0xcfc4a2,pattern:1,shod:false}},
  samian:{name:'Dexion of Samos',who:{seed:925,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0x7c4a2c,border:0xe0cfa4,pattern:2,shod:true}},
  manes:{name:'Dromon, an oarsman',who:{seed:946,sex:'men',age:'adult',head:'C',dress:'tunic',cloth:0x6a6259,border:0x4b443c,bare:true,shod:false}},
  nikarete:{name:'Aristylla',who:{seed:968,sex:'women',age:'adult',cloth:0x55704f,border:0xe0d2ae,cap:true}},
  'black-1':{name:'A mother in black',who:{seed:981,sex:'women',age:'elder',cloth:0x1f1d1c,border:0x1f1d1c,pattern:0,cap:false}},
  'black-2':{name:'A woman in black',who:{seed:994,sex:'women',age:'adult',cloth:0x232021,border:0x232021,pattern:0,cap:false}},
  'black-3':{name:'A man in black',who:{seed:1007,sex:'men',age:'elder',head:'C',dress:'himation',cloth:0x211f1f,border:0x211f1f,pattern:0}},
  hired:{name:'The man at the end',who:{seed:1021,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0x242122,border:0x242122,pattern:0}},
  // Act 4. Sokrates has few and plain words, and all of them are ours.
  server:{name:'A man at the door',who:{seed:1034,sex:'men',age:'adult',head:'B',dress:'tunic',cloth:0x7d6a4c,border:0x4f3f2a,pattern:0,shod:false}},
  sokrates:{name:'Sokrates',who:{seed:1047,sex:'men',age:'elder',head:'C',dress:'himation',cloth:0x7f745f,border:0x6b6150,pattern:0,shod:false,tall:.96}},
  // Act 5. The living men of the record are seen from a way off.
  'rope-1':{name:'An archer',who:{seed:1060,sex:'men',age:'adult',head:'A',dress:'tunic',cloth:0x7d5a30,border:0x2f425f,pattern:2,trousers:true,wears:['scythian','quiver'],shod:true}},
  'rope-2':{name:'An archer',who:{seed:1073,sex:'men',age:'adult',head:'C',dress:'tunic',cloth:0x6e3a26,border:0x2f425f,pattern:2,trousers:true,wears:['scythian','quiver'],shod:true}},
  neighbour:{name:'A charcoal-burner',who:{seed:1086,sex:'men',age:'elder',head:'B',dress:'himation',cloth:0x6f5a3e,border:0x4a3a28,pattern:0,shod:true}},
  stick:{name:'A man with a stick',who:{seed:689,sex:'men',age:'elder',head:'A',dress:'himation',cloth:0x8b8780,border:0x3e5468}},
  herald:{name:'The herald',who:{seed:1099,sex:'men',age:'adult',head:'B',dress:'himation',cloth:0xe6dcc4,border:0x7a2f2a,pattern:3,shod:true}},
  stranger:{name:'A man nobody knows',who:{seed:1112,sex:'men',age:'youth',head:'C',dress:'tunic',cloth:0x9a8a66,border:0x5e4630,pattern:0,shod:false}},
  euryptolemos:{name:'Euryptolemos',who:{seed:1125,sex:'men',age:'adult',head:'C',dress:'himation',cloth:0xcfc6b0,border:0x2f425f,pattern:3,shod:true}},
  menekles:{name:'Menekles',who:{seed:1138,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0x6a3f2e,border:0xd8cba6,pattern:2,shod:true}},
  'goer-1':extra(1359,'men','elder',{dress:'himation',cloth:0xb9a27a}),'goer-2':extra(1372,'men','adult',{dress:'tunic',cloth:0x5f6b52}),
  'goer-3':extra(1385,'men','adult',{dress:'himation',cloth:0x8a5a3a}),'goer-4':extra(1398,'men','elder',{dress:'himation',cloth:0x7f8790,border:0x3e5468}),
  'goer-5':extra(1411,'men','adult',{dress:'himation',cloth:0xcabd9c}),'goer-6':extra(1424,'men','elder',{dress:'himation',cloth:0x6a4a3a}),'goer-7':extra(1437,'men','adult',{dress:'tunic',cloth:0xa58d63}),
  'president-1':extra(1151,'men','elder',{dress:'himation',cloth:0xbfb294}),
  'president-2':extra(1164,'men','adult',{dress:'himation',cloth:0x7d3b30}),
  'president-3':extra(1177,'men','elder',{dress:'himation',cloth:0x55686f}),
  'general-1':extra(1190,'men','adult',{dress:'himation',cloth:0x8c2f2a}),
  diomedon:{name:'Diomedon',who:{seed:1203,sex:'men',age:'elder',head:'B',dress:'himation',cloth:0xb9ab8c,border:0x5b2333,shod:true,tall:1.04}},
  'general-3':extra(1216,'men','adult',{dress:'himation',cloth:0x3f5a6b}),
  'general-4':extra(1229,'men','adult',{dress:'himation',cloth:0xd9cfb4}),
  'general-5':extra(1242,'men','elder',{dress:'himation',cloth:0x6f7468}),
  'general-6':extra(1255,'men','adult',{dress:'himation',cloth:0x8d6a3a}),
  passer:{name:'A woman going home',who:{seed:1268,sex:'women',age:'adult',cloth:0x6c5a72,border:0xd8cba6,cap:true}},
  'bearer-1':extra(1281,'men','adult',{dress:'tunic',cloth:0xb7a988}),
  'bearer-2':extra(1294,'men','youth',{dress:'tunic',cloth:0x8e7f66}),
  'bearer-3':extra(1307,'men','adult',{dress:'tunic',cloth:0xa39272}),
  'bearer-4':extra(1320,'men','adult',{dress:'tunic',cloth:0x9a8a66}),
  'mourner-1':extra(981,'women','elder',{cloth:0x2b2726,border:0x2b2726,pattern:0}),
  'mourner-2':extra(1333,'women','adult',{cloth:0x3a3230,border:0x3a3230,pattern:0}),
  'mourner-3':extra(1346,'men','elder',{dress:'himation',cloth:0x4a443e}),
  // Voices in the water.
  sosias:{name:'Sosias',who:{seed:1033,sex:'men',age:'adult'}},theodoros:{name:'Theodoros',who:{seed:1040,sex:'men',age:'youth'}},
  timon:{name:'Timon',who:{seed:1047,sex:'men',age:'youth'}},sannion:{name:'Sannion',who:{seed:1054,sex:'men',age:'adult'}},
  boat:{name:'Somebody in a boat',who:{seed:1061,sex:'men',age:'adult'}},
  big:{name:'A big man',who:{seed:1068,sex:'men',age:'adult',head:'B',dress:'tunic',cloth:0x5a2b28,border:0x3a2020,hair:0x1c1511,tall:1.06}},
};

// ---- the four things, and what is carried besides ----
export const things={
  foot:{name:'The foot of a cup',of:'Sosias',text:'Sosias broke the cup himself and kept the foot. His mark is scratched underneath. “My door is the one with the wrong hinge. She has asked me for three years.”'},
  ring:{name:'A ring with a running horse',of:'Theodoros',text:'Theodoros was a horseman and sold his place for an oar. “My father talks to the horse. He used to talk to me.” In Melite, he said. A house with a stable.'},
  strigil:{name:'A bronze strigil',of:'Timon',text:'Timon was a wrestler, nineteen. It is a better one than he could afford. “She sells ribbons by the Herms. Tell people she is a citizen. She likes it said.”'},
  knucklebone:{name:'A knucklebone',of:'Sannion',text:'Sannion cut stone on the Acropolis, for his owner’s wages. “Mine is the fourth flute from the left. I cut it a hair too deep. Nobody saw.”'},
  coins:{name:'Half his pay',of:'Lykos',text:'The other half when the city has silver.'},
  ribbon:{name:'A victor’s ribbon',of:'Timon',text:'Red wool. He won once, and she never went to see it.'},
  pot:{name:'A jug, not yet fired',of:'Sosias',text:'Still only clay. It weighs less than it looks.'},
  wood:{name:'Olive prunings',of:'Myrto',text:'For the kiln.'},
};

// ---- conversations ----
export const scenes={
// ==== Act 1. Ashore ====
'zea-line':{who:['zea-woman','lykos'],beats:[
  {pause:1.5,shot:'zea-woman'},
  ['zea-woman','Which ship?'],
  ['lykos','It has no number now.',{shot:'lykos'}],
  {pause:2.4,shot:'zea-woman',say:'She looks him over. The belt, the feet, the shoulders.'},
  ['zea-woman','You had an owner.'],
  ['lykos','I had.',{shot:'two'}],
  ['zea-woman','Lucky.',{shot:'over',feel:'stern'}],
  {pause:2.4,shot:'two',look:{'zea-woman':'rower-1'},say:'She has already turned to the next man.'},
]},

'zea-clerk':{who:['clerk','lykos'],beats:[
  ['clerk','You. With the bag. Are you paid?',{shot:'two'}],
  ['lykos','No.'],
  ['clerk','Ship?'],
  ['lykos','Halkyone. Middle bench, left side.',{shot:'lykos'}],
  {pause:2.2,shot:'clerk'},
  ['clerk','Halkyone. Hull, lost. Mast, lost. Two cables, lost. A hundred and seventy oars, lost.'],
  ['lykos','There were two hundred men.',{shot:'lykos'}],
  ['clerk','This is the gear list.',{shot:'over'}],
  {pause:2,shot:'lykos'},
  ['clerk','Half your pay now. Half when there is silver.',{shot:'clerk'}],
  ['lykos','When is that?'],
  ['clerk','If you have nothing to eat, there is a table in the city. Two obols a day. Say you were on the ships, and don’t say which one.'],
  ['clerk','Hold out your hands. Both.',{shot:'two'}],
  {pause:2.6,shot:'wide',say:'He puts the bag down to hold out his hands.',bag:'down'},
  ['clerk','Is that your boy?',{shot:'clerk'}],
  ['lykos','What boy?',{shot:'lykos'}],
]},

'mikon-bag':{who:['mikon','lykos'],beats:[
  {pause:1.6,shot:'mikon'},
  ['mikon','It isn’t even food.'],
  ['lykos','No.',{shot:'two',bag:'back'}],
  ['mikon','It was heavy like food.'],
  {pause:1.8,shot:'two',say:'He has laid the things out in a row, smallest first.'},
  ['mikon','This is off a dog.',{shot:'mikon',thing:'knucklebone'}],
  ['lykos','A sheep. It’s Sannion’s. He cut stone on the rock.',{thing:'knucklebone'}],
  ['mikon','This one’s broken.',{thing:'foot'}],
  ['lykos','Sosias broke it. He makes cups.',{thing:'foot'}],
  ['mikon','And this is for scraping rich people.',{thing:'strigil'}],
  ['lykos','Timon wasn’t rich. He was nineteen.',{thing:'strigil'}],
  ['mikon','I’d have kept the ring.',{thing:'ring'}],
  ['lykos','That’s Theodoros.',{thing:'ring',shot:'lykos'}],
  {pause:2.4,shot:'mikon'},
  ['mikon','Why have you got them? Why haven’t they?'],
  {pause:3.6,shot:'lykos'},
  ['mikon','Oh.',{shot:'mikon',feel:'sad'}],
  ['mikon','How did you get out?'],
  ['lykos','A meal tub came up beside me. It floats, if you hold on to it.',{shot:'lykos'}],
  ['lykos','They gave me these, and one thing to say. To the city. I promised.'],
  ['mikon','Say it, then.',{shot:'mikon'}],
  {pause:2.4,shot:'lykos'},
  ['lykos','Not today.'],
  {pause:1.6,shot:'two'},
  ['mikon','I know the way to everything. You can ask anybody. Don’t ask them about anything else.'],
  ['lykos','What’s your name?'],
  ['mikon','Mikon. My father has a ship.',{shot:'mikon',feel:'wry'}],
  ['lykos','Has he?'],
  ['mikon','No.',{feel:'sad'}],
]},

// The first choice. The woman of Zea is in the crowd on the Pnyx in Act 5.
'zea-women':{who:['zea-woman','lykos'],beats:[
  {pause:2.4,shot:'wide',say:'The line has not moved. There are no more ships.'},
  ['zea-woman','You’re still here.',{shot:'zea-woman'}],
  ['zea-woman','They tell us the wind. Every man who comes up says it: the wind.',{feel:'stern'}],
  {choose:'zea',options:[
    {say:'There was a wind. But we were alive when it came, and nobody had come.',value:'truth',then:[
      {pause:3.2,shot:'zea-woman'},
      ['zea-woman','How long?'],
      ['lykos','Until it was dark. Some of them longer.',{shot:'lykos'}],
      {pause:3,shot:'wide',say:'Along the line, one after another, they stop looking at the sea.'},
      ['zea-woman','You are the first who has told us anything.',{shot:'zea-woman'}]]},
    {say:'I was on the Halkyone.',value:'ship',then:[
      ['zea-woman','Mine was on the Thetis.'],
      ['lykos','I didn’t see her.'],
      {pause:2.4,shot:'zea-woman'},
      ['zea-woman','No. That’s what they say.']]},
    {say:'Walk on.',value:'silent',then:[
      {pause:2.6,shot:'over'},
      ['zea-woman','That’s all right. You’ve got the look of it. That’s answer enough.',{shot:'zea-woman'}]]}]},
  {pause:2,shot:'two'},
]},

'zea-carter':{who:['carter','lykos'],beats:[
  ['carter','I bring them down full and take them up empty. Get on, if you like.',{shot:'two'}],
  {pause:2.6,shot:'lykos',say:'Tubs. The staves are white with barley meal.'},
  ['carter','What? They’re clean.',{shot:'carter'}],
  {choose:'way',options:[
    {say:'I’ll ride. At the front.',value:'cart',then:[
      ['carter','Nobody asked you to sit in one.']]},
    {say:'I’ll walk.',value:'foot',then:[
      ['carter','It’s forty stades.'],
      ['lykos','I’ve been sitting down all summer.'],
      {pause:1.2,shot:'carter'},
      ['carter','Ha. Keep between the walls, then. You can’t get lost. That was the idea of them.']]}]},
]},

// Spoken on the cart, over the moving picture.
'ride':{who:['carter','lykos','mikon'],ride:true,beats:[
  {pause:4},
  ['mikon','How far is it?'],
  ['carter','You said you knew the way to everything.'],
  ['mikon','I know the way. I don’t know how far.'],
  {pause:7},
  ['carter','There used to be people along here, the whole length of it. In huts. In storage jars, some of them.'],
  ['carter','Then the sickness came in at the harbour and walked up this road like anybody else.'],
  {pause:4},
  ['lykos','And now?'],
  ['carter','Now it’s good for onions.'],
  {pause:7},
  ['carter','I had a boy on the ships.'],
  {pause:4},
  ['lykos','Which one?'],
  ['carter','He’s home. He’s asleep. He’s been asleep for two days.'],
  {pause:5},
  ['carter','I keep going in to look.'],
  {pause:4},
]},

'city-gate':{who:['guard','lykos','mikon'],beats:[
  ['guard','Stop there. Name.',{shot:'two'}],
  ['lykos','Lykos.'],
  ['guard','Whose?'],
  {pause:2,shot:'lykos'},
  {choose:'whose',options:[
    {say:'My own.',value:'own',then:[
      {pause:1.4,shot:'guard'},
      ['guard','Since when?'],
      ['lykos','Nine days.']]},
    {say:'I’m to be written in with the Plataians.',value:'plataian',then:[
      ['guard','One sea battle, and he’s a Plataian. I’ve been a citizen all my life. Look what I got.'],
      {pause:1.6,shot:'guard',say:'He means the spear, the gate, the sun.'}]},
    {say:'Say nothing.',value:'silent',then:[
      ['guard','A father’s name or a master’s. One or the other.'],
      ['lykos','Neither.']]}]},
  ['guard','You were out there, then.',{shot:'over'}],
  ['lykos','Yes.',{shot:'lykos'}],
  {pause:2.2,shot:'guard'},
  ['guard','The boy with you?'],
  ['mikon','I’m his cousin.',{shot:'two',feel:'afraid'}],
  {pause:1.8,shot:'lykos'},
  ['guard','Go in.',{shot:'guard'}],
]},

'front-way':{who:['mikon','lykos'],marks:{lykos:[-356,260,2.24],mikon:[-356.55,259.05,2.5]},beats:[
  {pause:5.5,shot:'rock',hold:3},
  ['mikon','What? It’s only the rock.',{shot:'rock'}],
  ['lykos','I’ve never come in this way.',{shot:'lykos'}],
  ['mikon','How did you come in, then?'],
  ['lykos','Behind somebody.'],
  {pause:2.6,shot:'wide',say:'He has turned toward the side street without noticing it.'},
  {choose:'street',options:[
    {say:'Turn back. Go up the middle of the road.',value:'front',then:[
      {pause:2,shot:'wide'},
      ['mikon','You’re walking funny.',{shot:'mikon'}],
      ['lykos','I know.']]},
    {say:'Take the side street. It’s quicker.',value:'side',then:[
      ['mikon','It isn’t quicker.',{shot:'mikon'}],
      ['lykos','No.']]}]},
  {pause:1.6,shot:'rock'},
]},

// ==== Act 2. The wrong hinge ====
'myrto-door':{who:['myrto','lykos'],beats:[
  ['myrto','If it’s about the clay, he isn’t back.',{shot:'two'}],
  {pause:2.4,shot:'lykos'},
  ['myrto','He said ten days. I’ve had the men here twice, wanting their money, and what do I tell them? He’s rowing.',{shot:'myrto'}],
  {pause:4,shot:'myrto',thing:'foot',clip:{myrto:'hold'}},
  ['myrto','Look at your feet.',{shot:'over',feel:'stern'}],
  ['lykos','What?',{shot:'lykos'}],
  ['myrto','I washed that step this morning. Look at the mud on you. Who comes to a door like that?',{shot:'myrto'}],
  {pause:3.4,shot:'two'},
  ['myrto','Three years I asked him to see to that hinge.',{shot:'myrto',feel:'sad'}],
  ['lykos','He told me. It’s how I found you.',{shot:'lykos'}],
  {pause:3.4,shot:'myrto'},
  ['myrto','The kiln is half stacked. Out past the gate. You had better come and carry something.',{shot:'two'}],
]},
'myrto-kiln':{who:['myrto','lykos'],beats:[
  ['myrto','These are his. The last ones. He turned them the night before he went.',{shot:'two'}],
  {pause:2.4,shot:'over'},
  ['myrto','If I fire them, they’re his. If I don’t, he’s late.',{shot:'myrto',feel:'sad'}],
  {pause:3,shot:'two'},
  {choose:'kiln',options:[
    {say:'Then he’s late. Leave them.',value:'late',then:[
      {pause:2,shot:'myrto'},
      ['myrto','That’s what I did yesterday.'],
      ['myrto','No. The clay won’t wait, whatever I do. Bring me the jug.']]},
    {say:'Show me how they go in.',value:'stack',then:[
      ['myrto','You’ve carried pots before.'],
      ['lykos','I’ve carried everything before.']]},
    {say:'Say nothing.',value:'silent',then:[
      {pause:1.8,shot:'lykos'},
      ['myrto','Good. He talked the whole time.']]}]},
  ['myrto','Both hands. Foot down. Nothing may touch.',{shot:'myrto'}],
]},
'myrto-night':{who:['myrto','lykos'],bench:'kiln',beats:[
  {pause:3.4,shot:'wide'},
  ['myrto','Did he say anything?',{shot:'myrto',feel:'sad'}],
  {choose:'sosias',options:[
    {say:'He said the hinge was his fault.',value:'hinge',then:[
      {pause:2.4,shot:'myrto'},
      ['myrto','He never.'],
      ['lykos','He said you’d say that.']]},
    {say:'He asked us to tell the city that the generals left us there.',value:'charge',then:[
      {pause:2,shot:'myrto'},
      ['myrto','That’s for the city. I meant for me.']]},
    {say:'He was cold. He talked the whole time.',value:'talked',then:[
      {pause:2.6,shot:'myrto'},
      ['myrto','What about?'],
      ['lykos','Handles.']]}]},
  {pause:3.4,shot:'two'},
  ['myrto','Did it take long?',{shot:'myrto',feel:'afraid'}],
  ['lykos','I counted for a while.',{shot:'lykos'}],
  {pause:4,shot:'two'},
  ['myrto','You can sleep against the wall there. It stays warm till morning. He always said it was the best bed in Athens.'],
  ['myrto','It isn’t.',{shot:'myrto',feel:'warm'}],
]},
'myrto-morning':{who:['myrto','lykos'],beats:[
  ['myrto','Eleven good.',{shot:'two'}],
  {pause:2.2,shot:'lykos'},
  ['lykos','There were twelve.'],
  {pause:3,shot:'myrto',say:'She turns the twelfth in her hands. The crack runs from the lip to the shoulder.'},
  ['myrto','The men can have those. They’ll get their money’s worth.'],
  ['lykos','And that one?',{shot:'over'}],
  ['myrto','That one leaks.',{shot:'myrto'}],
  {pause:3.2,shot:'myrto',clip:{myrto:'hold'}},
  ['myrto','I’m keeping it.',{feel:'sad'}],
  {pause:2,shot:'two'},
  ['myrto','Wipe your feet, next time. I didn’t say don’t come.',{feel:'warm'}],
]},

// ==== The father and the horse ====
'melite-door':{who:['doorkeeper','lykos'],beats:[
  ['doorkeeper','Round the back.',{shot:'two'}],
  ['lykos','I’m not a delivery.'],
  {pause:1.8,shot:'doorkeeper'},
  ['doorkeeper','What are you, then?'],
  {choose:'door',options:[
    {say:'I have something from Theodoros.',value:'front',then:[
      {pause:3,shot:'doorkeeper'},
      ['doorkeeper','You had better come through the front.']]},
    {say:'I know the way round the back.',value:'back',then:[
      ['doorkeeper','I expect you do.'],
      ['doorkeeper','He’s with the horse.']]}]},
]},
'pamphilos':{who:['pamphilos','lykos'],beats:[
  ['pamphilos','You are from the ships. I have given already. My steward has the list.',{shot:'two'}],
  ['lykos','It ain’t money I come about.',{shot:'lykos'}],
  ['pamphilos','It is not about money that I have come.',{shot:'pamphilos'}],
  {pause:2.2,shot:'lykos'},
  ['lykos','It’s not about money.'],
  {pause:3.8,shot:'pamphilos',thing:'ring',clip:{pamphilos:'hold'}},
  ['pamphilos','Where did you get this?'],
  ['lykos','He put it in my hand.',{shot:'lykos'}],
  ['pamphilos','He put it into my hand. Into.',{shot:'pamphilos',feel:'stern'}],
  {pause:3.6,shot:'over'},
  ['pamphilos','Forgive me. I corrected him too.',{shot:'pamphilos',feel:'sad'}],
  {pause:2.6,shot:'two'},
  ['pamphilos','He sold his place in the cavalry for an oar. I told him that nobody would ever paint that on a cup.'],
  ['pamphilos','The horse has not been out since spring. The groom is afraid of him. Would you be so good.',{shot:'pamphilos'}],
  ['pamphilos','His name is Korax. He bites.'],
]},
'korax':{who:['lykos'],target:'horse',beats:[
  {pause:2.6,shot:'over',say:'The horse puts his ears back, and waits to see what sort of man this is.'},
  ['lykos','He used to talk to you. I know.',{shot:'two'}],
  {pause:2.2,shot:'over',say:'Teeth. Not hard.'},
  ['lykos','That’s fair.',{shot:'lykos'}],
]},
'two-chairs':{who:['pamphilos','lykos'],seated:['pamphilos'],beats:[
  {pause:3,shot:'wide',say:'The old man has carried two chairs into the shade himself.'},
  ['pamphilos','Sit down.',{shot:'two'}],
  {pause:2.4,shot:'wide',sit:'lykos',say:'Nobody in a house like this has ever said that to him.'},
  ['pamphilos','I shall ask you one thing. Did he row well?',{shot:'pamphilos',feel:'afraid'}],
  {choose:'theodoros',options:[
    {say:'Badly, for a month. Then very well.',value:'both',then:[
      {pause:3,shot:'pamphilos'},
      ['pamphilos','A month.'],
      ['lykos','His hands bled. He wouldn’t change places.',{shot:'lykos'}],
      {pause:2.6,shot:'pamphilos'},
      ['pamphilos','No. He would not.']]},
    {say:'Very well.',value:'well',then:[
      {pause:2.4,shot:'pamphilos'},
      ['pamphilos','He cannot have rowed well at first. Nobody does.'],
      ['lykos','No. At first he was terrible.'],
      {pause:1.8,shot:'pamphilos'},
      ['pamphilos','Thank you.']]},
    {say:'He told us about the horse.',value:'horse',then:[
      ['pamphilos','What did he say?'],
      ['lykos','That you talk to him.'],
      {pause:3.4,shot:'pamphilos'},
      ['pamphilos','He knew that.']]}]},
  {pause:2.8,shot:'two'},
  ['pamphilos','Korax will need to go out again. Tomorrow, or when you like.',{shot:'pamphilos'}],
  ['pamphilos','Use the front.',{feel:'warm'}],
]},

// ==== Ribbons ====
'philinna-busy':{who:['philinna','lykos'],marks:{lykos:[-395.76,-519.96,-1.355]},beats:[
  ['philinna','Red, two obols. White, one. No, my dear, that is the red. The white is the white one.',{shot:'two'}],
  ['lykos','Are you Philinna?'],
  ['philinna','I’m five people. Which one do you want?',{shot:'philinna',feel:'wry'}],
  ['lykos','I’ve come about Timon.',{shot:'lykos'}],
  {pause:1.8,shot:'philinna',clip:{philinna:'listen'}},
  ['philinna','There’s a queue.'],
  ['philinna','You see the lady there? She is before you. And the gentleman. And her.',{shot:'over'}],
]},
'philinna':{who:['philinna','lykos','sneerer'],marks:{lykos:[-395.76,-519.96,-1.355]},beats:[
  ['sneerer','Ribbons. In the Agora, all day. And she’ll tell you she’s a citizen.',{shot:'wide'}],
  {pause:2.2,shot:'philinna'},
  {choose:'sneer',options:[
    {say:'She is a citizen. Her son rowed at Arginousai.',value:'spoke',then:[
      {pause:2,shot:'wide'},
      ['sneerer','And who are you?',{shot:'lykos'}],
      ['lykos','I rowed next to him.'],
      {pause:2.2,shot:'wide',say:'The man looks for somebody to agree with him, and goes.'},
      ['philinna','I can do my own shouting.',{shot:'philinna'}],
      ['philinna','You said it well, though.']]},
    {say:'Keep still.',value:'still',then:[
      ['philinna','And a citizen’s daughter. And I’ve sold your wife three cubits of the cheap blue, so go home and look at it.',{shot:'philinna'}],
      {pause:2,shot:'wide',say:'The man goes. Somebody laughs.'},
      ['philinna','You might have said something.',{shot:'philinna'}],
      ['lykos','He told me you like to say it yourself.']]}]},
  {pause:3,shot:'two'},
  ['philinna','He’s the last one. There’s nobody else before you.',{shot:'philinna',feel:'stern'}],
  {pause:4.2,shot:'philinna',thing:'strigil',clip:{philinna:'hold'}},
  ['philinna','That was six days’ takings. I told him I’d found it.'],
  ['lykos','He knew what it cost.',{shot:'lykos'}],
  {pause:3,shot:'philinna'},
  ['philinna','He won once. At the wrestling ground, down in Limnai. Boys’ class. He ran all the way here to tell me, and I had a customer.'],
  ['philinna','I never went to see it.',{feel:'sad'}],
  {pause:3,shot:'two',thing:'ribbon'},
  ['philinna','There’s a herm there, where they tie them. Winners. I can’t leave the table.',{shot:'philinna'}],
  ['lykos','I’ll take it.'],
  ['philinna','A bow. Not a knot. A knot is for parcels.'],
]},
'ribbon-tied':{who:['lykos','mikon'],marks:{lykos:[42.35,420.75,2.43]},beats:[
  {pause:3,shot:'herm'},
  ['lykos','A bow. Not a knot.',{shot:'lykos'}],
  {pause:3,shot:'herm'},
  ['mikon','Did he win?',{shot:'two'}],
  ['lykos','Once.'],
  {pause:3.2,shot:'herm'},
]},
'philinna-after':{who:['philinna','lykos'],marks:{lykos:[-395.76,-519.96,-1.355]},beats:[
  ['philinna','A bow?',{shot:'two'}],
  ['lykos','A bow.'],
  ['philinna','Did anybody see it?',{shot:'philinna',feel:'afraid'}],
  ['lykos','A man sweeping the sand. He asked who it was for.'],
  {pause:2.6,shot:'philinna'},
  ['philinna','Good. Mind the red ones, they run.',{feel:'warm'}],
]},

// ==== The fourth flute ====
'simias':{who:['simias','lykos'],beats:[
  ['simias','Sannion? You’ve come from Sannion? Is he working?',{shot:'two'}],
  {pause:3,shot:'lykos'},
  ['simias','Ah.',{shot:'simias',feel:'sad'}],
  ['simias','A drachma a day he brought in. Good days and bad. You can read it on the stone: so much for me, so much for him. I had the both.'],
  {pause:2.6,shot:'lykos'},
  ['simias','I’ll not replace him under three hundred.',{shot:'simias',feel:'tired'}],
  {pause:3.4,shot:'over'},
  ['simias','Listen to me. Listen to what I say.',{shot:'simias',feel:'sad'}],
  {choose:'simias',options:[
    {say:'Did he have anybody?',value:'anybody',then:[
      ['simias','He had us.'],
      {pause:2,shot:'simias'},
      ['simias','He had this crew. I never asked if there was more.']]},
    {say:'They freed him. Before the battle. Did you know?',value:'freed',then:[
      {pause:2.6,shot:'simias'},
      ['simias','Then I’m not owed anything.'],
      ['simias','That’s a relief. Gods forgive me, that’s the first thing I thought.']]},
    {say:'Will his name be put up?',value:'name',then:[
      ['simias','On the graves? With the citizens?'],
      {pause:2.2,shot:'simias'},
      ['simias','You’d have to ask somebody who carves them.']]}]},
  {pause:2,shot:'two'},
  ['simias','Kerdon will show you. The one next to the altar. We did that one together, five of us.'],
]},
'kerdon':{who:['kerdon','lykos'],beats:[
  ['kerdon','Next to the altar. This one. Five men, twenty-four flutes.',{shot:'two'}],
  ['lykos','He said his was the fourth from the left.',{shot:'lykos'}],
  ['kerdon','Everybody’s was the fourth from the left. We moved round.',{shot:'kerdon'}],
  {pause:2,shot:'two'},
  ['lykos','He cut it a hair too deep. He said nobody saw.'],
  {pause:2.4,shot:'kerdon'},
  ['kerdon','Did he.'],
  ['kerdon','You won’t see it. Not in any light. Shut your eyes and use your hand. That’s how we check them.'],
]},
'whose-bone':{who:['kerdon','lykos'],beats:[
  ['lykos','It’s there.',{shot:'lykos'}],
  {pause:2.4,shot:'kerdon'},
  ['kerdon','I know. I saw it the day he did it.'],
  ['lykos','Did you tell him?',{shot:'two'}],
  ['kerdon','He was so pleased with it.',{shot:'kerdon',feel:'warm'}],
  {pause:3.4,shot:'two',thing:'knucklebone'},
  ['lykos','Who do I give it to?',{shot:'lykos',thing:'knucklebone'}],
  {pause:4,shot:'wide',say:'Simias looks at the ground. Kerdon looks at the column. Somebody is hammering, on the other side.'},
  ['kerdon','Keep it dry.',{shot:'kerdon',feel:'sad'}],
]},

// ==== between them ====
'loaf':{who:['baker','lykos'],beats:[
  ['baker','You’re off the ships.',{shot:'two'}],
  ['lykos','How do you know?'],
  ['baker','You’re standing like the ground is going to move. Here.',{shot:'baker'}],
  ['lykos','How much?'],
  {pause:2,shot:'baker'},
  ['baker','Eat it while it’s hot.'],
  {pause:2,shot:'two',say:'She will not look at the coin.'},
]},
'dry-ship':{who:['shipwatch','lykos'],beats:[
  ['shipwatch','Don’t lean on her. Everybody leans on her.',{shot:'two'}],
  ['lykos','Does she leak?',{shot:'lykos'}],
  ['shipwatch','Nobody’s ever asked her.',{shot:'shipwatch'}],
  {pause:3.4,shot:'shipwatch',say:'Lykos looks at the planks, low down, where the water would be. They are dry. They have always been dry.'},
  ['lykos','I saw her go by once. I was holding a door.',{shot:'lykos'}],
  ['shipwatch','Then you saw more than I did. I was under her, with the grease.',{shot:'shipwatch'}],
  ['shipwatch','One day in four years they cheer her up the street. The rest of the time it’s me, and a rope, and other people’s boys.'],
  {choose:'dryship',options:[
    {say:'I rowed one. She did leak.',value:'rowed',then:[
      ['shipwatch','Which one?'],
      ['lykos','The Halkyone.',{shot:'lykos'}],
      {pause:2.6,shot:'shipwatch'},
      ['shipwatch','Lean on her, if you like.']]},
    {say:'They could have sent this one.',value:'sent',then:[
      ['shipwatch','They came and looked. In the summer, when they were counting hulls.'],
      ['shipwatch','They looked at the wheels. Then they looked at the oars. Nobody laughed.',{shot:'shipwatch'}]]},
    {say:'(Say nothing.)',value:'nothing',then:[
      {pause:3,shot:'shipwatch',say:'The eye on the bow looks over both of them, at the hill.'}]},
  ]},
]},
'last-torch':{who:['runner','lykos'],beats:[
  ['runner','Is anybody coming?',{shot:'two'}],
  ['lykos','No.'],
  ['runner','Good. Then I’m not hiding. I’m standing under a tree.',{shot:'runner'}],
  {pause:1.6,shot:'lykos'},
  ['runner','I ran with the torch, at the feast. You’ll have heard. I was the last one in at the gate.',{shot:'runner'}],
  ['lykos','I was at sea.',{shot:'lykos'}],
  ['runner','They stand on both sides, and they slap you as you go through. With the flat hand. My uncle was one of them.',{shot:'runner'}],
  ['lykos','Did it go out?',{shot:'lykos'}],
  {pause:1.8,shot:'runner'},
  ['runner','No.'],
  {choose:'torch',options:[
    {say:'Then you brought it in.',value:'in',then:[['runner','Last.'],['lykos','In.',{shot:'lykos'}],{pause:2.2,shot:'runner'}]},
    {say:'Do they still slap you?',value:'still',then:[['runner','No. Now they’re kind about it.'],['runner','I liked the slapping better.']]},
    {say:'(Stand under the tree with him.)',value:'stand',then:[{pause:3.2,shot:'wide',say:'It is cool here. Water is running somewhere in the grass. Far off, somebody is counting laps.'}]},
  ]},
  ['runner','I come out before it gets hot. Nobody stands on both sides here. Only the trees.',{shot:'two'}],
]},
'bench':{who:['bencher','lykos'],beats:[
  {pause:2.4,shot:'wide',say:'There is room for two. The man looks at the space, and then at Lykos.'},
  ['bencher','One of the new Plataians.',{shot:'bencher'}],
  {pause:2,shot:'lykos'},
  ['bencher','My father went to Marathon for it. I don’t say you didn’t row.'],
  {choose:'bench',options:[
    {say:'Did he drown?',value:'answer',then:[
      {pause:2.8,shot:'bencher'},
      ['bencher','No.'],
      ['bencher','No, he came home.']]},
    {say:'Stay standing.',value:'silent',then:[
      {pause:2.4,shot:'two',say:'After a while the man gets up, and takes his stick, and goes.'}]}]},
]},

// ==== the end of the second act ====
'the-word':{who:['mikon','lykos'],beats:[
  ['mikon','Everybody knows.',{shot:'mikon'}],
  ['lykos','Knows what?',{shot:'two'}],
  ['mikon','That a man came home on a meal tub. The barber says it was a wine jar. I told him.'],
  ['lykos','You told him what?',{shot:'lykos'}],
  ['mikon','That it was a tub.',{shot:'mikon'}],
  {pause:2.6,shot:'lykos'},
  ['mikon','There are two men at Myrto’s. Good cloaks. They wiped their feet.',{shot:'mikon'}],
  ['lykos','What do they want?'],
  ['mikon','They said they want to help you keep a promise.'],
  {pause:4,shot:'lykos'},
]},
// ==== Act 3. What the sea said ====
'cloaks':{who:['cloak-1','lykos','cloak-2'],beats:[
  ['cloak-1','You are the man who came home on the tub.',{shot:'two'}],
  ['lykos','I’m carrying clay.',{shot:'lykos'}],
  ['cloak-1','Then we shall be short. We have a friend who commanded one of the ships that were sent to fetch you.',{shot:'cloak-1'}],
  {pause:2.4,shot:'lykos'},
  ['lykos','Nobody fetched me.'],
  ['cloak-1','No. He would like the city to know why not.',{shot:'over'}],
  ['cloak-2','You made a promise, we hear. To men in the water.',{shot:'cloak-2'}],
  ['lykos','Who told you that?'],
  ['cloak-2','A boy. He was proud of you.'],
  {pause:2.2,shot:'lykos'},
  ['cloak-1','We don’t ask you to say anything that isn’t so. We only ask you to keep it.',{shot:'cloak-1'}],
  {choose:'cloaks',options:[
    {say:'What do I get for it?',value:'price',then:[
      ['cloak-1','Nothing. You should be glad of that.'],
      {pause:1.8,shot:'lykos'}]},
    {say:'Keep it where?',value:'where',then:[
      ['cloak-1','On the hill, when the Assembly meets. The herald asks who wishes to speak. He asks everybody.']]},
    {say:'Go on carrying clay.',value:'silent',then:[
      {pause:2.6,shot:'wide'},
      ['cloak-1','Think about it. We are in no hurry. Other people may be.']]}]},
  {pause:3,shot:'wide',say:'They step round the wet pots, and touch nothing.'},
]},
'after-cloaks':{who:['myrto','lykos'],beats:[
  ['myrto','They were very polite.',{shot:'two'}],
  ['lykos','Yes.'],
  ['myrto','So was the man who sold us that hinge.',{shot:'myrto'}],
  {pause:2.2,shot:'two'},
  ['myrto','Another one came yesterday. By himself. He sat on the wall and forgot what he’d come for. He said he’d be at the Painted Stoa.'],
]},
'friend':{who:['friend','lykos'],beats:[
  {pause:3,shot:'wide',say:'He is looking at the battle on the wall. In a painting the generals always come home.'},
  ['friend','You’re him. You look as tired as I am.',{shot:'friend',feel:'tired'}],
  ['lykos','Whose friend are you?',{shot:'two'}],
  ['friend','A cousin of one of the eight. It doesn’t matter which. They’ve all got cousins.'],
  ['friend','I’m not going to tell you that they’re good men. Mine owes me money.',{shot:'friend'}],
  {pause:2,shot:'lykos'},
  ['friend','Forty-seven ships were told off for the wrecks. Ask who had them.',{shot:'over'}],
  ['lykos','Who had them?'],
  {pause:2,shot:'friend'},
  ['friend','You’ve met their friends. Did they wipe their feet?'],
  {choose:'friend',options:[
    {say:'The men in the water said it was the generals.',value:'men',then:[
      ['friend','I know what they said. Could they see?'],
      {pause:3.6,shot:'lykos'}]},
    {say:'They were dying.',value:'dying',then:[
      {pause:2.2,shot:'friend'},
      ['friend','Yes. That makes it hard to ask. I’m asking.']]},
    {say:'Say nothing.',value:'silent',then:[
      {pause:2.6,shot:'two'},
      ['friend','No. I wouldn’t either.']]}]},
  ['friend','There are four people in this city who saw a piece of it. A pilot, by the altar. A Samian, at the south end. An oarsman, up where the smiths are. A woman at the fountain, whose brother came home.',{shot:'friend'}],
  ['friend','Ask all four. Not just the one you like.',{shot:'two'}],
]},
'pilot':{who:['eukles','lykos'],beats:[
  ['eukles','Thirty years I’ve steered. Ask.',{shot:'two'}],
  ['lykos','Could they have come?',{shot:'lykos'}],
  ['eukles','When?',{shot:'eukles'}],
  ['lykos','After.'],
  ['eukles','After the fighting, yes. It was as flat as a dish. After the wind, no. No man living.'],
  {pause:2.2,shot:'lykos'},
  ['lykos','How long was it between?'],
  ['eukles','Long enough to eat.',{shot:'eukles'}],
  {pause:3.8,shot:'two'},
  ['eukles','We ate.',{shot:'eukles',feel:'sad'}],
  {pause:3.4,shot:'lykos'},
  ['eukles','We didn’t know that it was going to blow.',{shot:'over'}],
  ['lykos','Didn’t you?'],
  {pause:2.6,shot:'eukles'},
  ['eukles','I said it might. Nobody writes down might.'],
]},
'samian':{who:['samian','lykos'],beats:[
  ['samian','You want the beach. I was on the beach.',{shot:'two'}],
  ['samian','All eight of them, in a ring. They were quarrelling. You could tell, because nobody sat down.',{shot:'samian'}],
  ['lykos','What did they say?',{shot:'lykos'}],
  ['samian','I’m from Samos. When they don’t want us to follow, they say it fast.',{shot:'samian'}],
  {pause:1.8,shot:'two'},
  ['samian','One pointed at the wrecks. One pointed the other way, at Mytilene. So they did both. You know what both means.',{shot:'samian'}],
  ['lykos','What?'],
  ['samian','Half.'],
  {pause:2.4,shot:'lykos'},
  ['lykos','They didn’t want to go.',{shot:'lykos'}],
  ['samian','That’s what I think. It isn’t what I saw. I saw eight men and two hands.',{shot:'over'}],
]},
'oarsman':{who:['manes','lykos'],beats:[
  ['manes','Which bench?',{shot:'two'}],
  ['lykos','Middle. Left side.'],
  ['manes','Top. Right.',{shot:'manes'}],
  {pause:2.2,shot:'two'},
  ['manes','Then you were in it.'],
  ['lykos','Yes.',{shot:'lykos'}],
  {pause:3,shot:'manes'},
  ['manes','We were sent for you.'],
  {pause:4,shot:'lykos'},
  ['manes','We got as far as the point. Then one came in over the side and filled her to the benches. The captain said, go on.',{shot:'manes'}],
  ['manes','We stopped rowing.',{shot:'two'}],
  ['lykos','Who said to stop?'],
  ['manes','Nobody. A hundred and seventy men. You feel it in the oar.',{shot:'manes'}],
  {choose:'manes',options:[
    {say:'I’d have stopped too.',value:'too',then:[
      {pause:2.4,shot:'manes'},
      ['manes','Would you?'],
      ['lykos','I don’t know.',{shot:'lykos'}]]},
    {say:'We called out. For a long time.',value:'called',then:[
      {pause:3.4,shot:'manes'},
      ['manes','I know.']]},
    {say:'Say nothing.',value:'silent',then:[
      {pause:3,shot:'two'},
      ['manes','You can hit me, if you want. I’d sooner that.',{feel:'sad'}]]}]},
  {pause:2.2,shot:'two'},
  ['manes','Nobody asks the rowers. You’re the first.',{shot:'manes'}],
]},
'sister':{who:['nikarete','lykos'],beats:[
  ['nikarete','He’s home. I’m not going to be sorry about it, if that’s what you’ve come for.',{shot:'two'}],
  ['lykos','It isn’t.',{shot:'lykos'}],
  ['nikarete','A boat had him. A little one, off the island, with a lamp.',{shot:'nikarete'}],
  {pause:3.4,shot:'lykos'},
  ['lykos','A lamp.'],
  ['nikarete','There was a big man in it already. Somebody. He had a ring on. He kept telling them to go back, there were more.',{shot:'nikarete'}],
  {pause:4,shot:'lykos'},
  ['nikarete','What is it?',{shot:'over'}],
  ['lykos','Did they go back?',{shot:'lykos'}],
  ['nikarete','He was asleep by then. He only knows what he was told, and I only know what he told me.',{shot:'nikarete'}],
  {pause:2.4,shot:'two'},
  ['nikarete','You’ve gone white.'],
  ['lykos','It’s the sun.',{shot:'lykos'}],
  ['nikarete','Then hold this. Mind, it’s full.',{shot:'two'}],
]},
'in-black':{who:['black-1','lykos'],beats:[
  {pause:3,shot:'wide',say:'People in black. They are standing where the Council will have to pass them.'},
  ['black-1','My son. He was on the Thetis.',{shot:'black-1'}],
  {pause:2.2,shot:'lykos'},
  ['black-1','They say that if we stand here, somebody will have to look at us.'],
  ['lykos','Who says?',{shot:'lykos'}],
  ['black-1','A gentleman. He gave me the cloak. Mine was brown.',{shot:'black-1'}],
  {pause:2.4,shot:'two'},
  ['black-1','The one at the end has a lovely voice. He cries better than any of us. I asked him what ship.'],
  ['lykos','What did he say?'],
  ['black-1','He asked me what ship I’d said.',{shot:'black-1'}],
  {pause:2.6,shot:'over'},
]},
'hired':{who:['hired','lykos','cloak-2'],beats:[
  {pause:3.4,shot:'wide',say:'Three obols, counted into his hand. The man who counts them has a good cloak, and does not stay.'},
  ['hired','You followed me. You’re not very good at it.',{shot:'two'}],
  ['lykos','Who did you lose?',{shot:'lykos'}],
  ['hired','A brother.',{shot:'hired'}],
  ['lykos','Which ship?'],
  {pause:3,shot:'hired'},
  ['hired','No ship. Syracuse. Seven years ago.'],
  {pause:2.4,shot:'lykos'},
  ['hired','A man who got out of the quarries told us. There wasn’t a day for them. There were too many, and people didn’t like to talk about it.',{shot:'hired'}],
  ['hired','Nobody came to me with a black cloak then.',{shot:'over'}],
  ['hired','So they say, cry, and I think of him. It isn’t difficult.',{shot:'hired'}],
  {choose:'hired',options:[
    {say:'The others should know who pays you.',value:'expose',then:[
      {pause:2.8,shot:'hired'},
      ['hired','Tell them, then. You’ll be right.'],
      ['hired','It’s the old woman who’ll mind.']]},
    {say:'What was his name?',value:'name',then:[
      {pause:3.4,shot:'hired'},
      ['hired','Euphron.',{feel:'sad'}],
      {pause:2,shot:'two'},
      ['hired','You’re the first who’s asked.']]},
    {say:'Leave him there.',value:'leave',then:[
      {pause:3,shot:'wide'},
      ['hired','That’s what I’d do.',{shot:'hired'}]]}]},
  {pause:2.4,shot:'two'},
]},
'sherds':{who:['mikon','lykos'],beats:[
  ['mikon','Can you write?',{shot:'two'}],
  ['lykos','No.'],
  ['mikon','Nor can I. I can draw.',{shot:'mikon'}],
  {pause:2.8,shot:'wide',say:'He has a lapful of Myrto’s broken pots. He scratches a picture on each piece.'},
  ['lykos','Two rows. This one is what I saw. That one is what I was told.',{shot:'lykos'}],
  ['mikon','What’s the difference?',{shot:'mikon',feel:'wry'}],
  {pause:2.6,shot:'lykos'},
  ['lykos','I’m finding out.'],
]},
'sherds-after':{who:['mikon','lykos'],beats:[
  ['mikon','That row’s got very short.',{shot:'two'}],
  ['lykos','Yes.',{shot:'lykos'}],
  ['mikon','You had more in it when we started.',{shot:'mikon'}],
  {pause:3.4,shot:'lykos'},
  ['mikon','Did you lie?',{feel:'afraid'}],
  ['lykos','I believed it.',{shot:'two',feel:'sad'}],
]},

// ==== Act 4. The presidents ====
'singing':{who:['mikon','lykos'],beats:[
  {pause:3.6,shot:'wide',say:'There is singing in the houses. In one of them somebody is cutting a boy’s hair, and the boy minds.'},
  ['mikon','They’re putting the children in.',{shot:'two'}],
  ['lykos','In what?'],
  ['mikon','The brotherhood. Your father says that you’re his, and they write you down, and there’s meat.',{shot:'mikon'}],
  {pause:2.2,shot:'lykos'},
  ['mikon','Are you written down?'],
  ['lykos','With the Plataians. I’ve never been to Plataia.',{shot:'lykos'}],
  ['mikon','Is there meat?',{shot:'mikon'}],
  ['lykos','No.'],
  {pause:3,shot:'two'},
  ['mikon','Can I be your cousin? I’ve already said it. At the gate.',{shot:'mikon',feel:'afraid'}],
  {choose:'cousin',options:[
    {say:'What does a cousin do?',value:'what',then:[
      ['mikon','He says you’re his.',{shot:'mikon'}],
      ['lykos','Is that all?'],
      ['mikon','They swear it on a sheep. We haven’t got a sheep.',{feel:'wry'}],
      {pause:2,shot:'lykos'},
      ['lykos','You’re mine, then.',{shot:'two',feel:'warm'}]]},
    {say:'You’re my cousin.',value:'yes',then:[
      {pause:2.6,shot:'mikon'},
      ['mikon','You have to say it in front of somebody.',{feel:'warm'}],
      {pause:2.6,shot:'wide',say:'He says it again, louder. In the nearest house they stop singing to listen.'}]},
    {say:'I’ve nobody to swear to.',value:'nobody',then:[
      ['mikon','Swear to me. I’m somebody.',{shot:'mikon',feel:'stern'}],
      {pause:2.4,shot:'lykos'},
      ['lykos','You’re my cousin.',{shot:'two',feel:'warm'}]]}]},
  {pause:2.4,shot:'two'},
  ['mikon','The one who wiped his feet was here. The hill is tomorrow. They want you to sleep well.',{shot:'mikon'}],
  {pause:2.4,shot:'lykos'},
  ['lykos','What do I have to do, on the hill?'],
  ['mikon','I don’t know. I’m nine. Ask the ones who run it. They’re in the Round House. They’re always in the Round House.',{shot:'two'}],
]},
'round-house':{who:['server','lykos'],beats:[
  ['server','If you’re one of the fifty, you’re late. If you’re not, there’s nothing left.',{shot:'two'}],
  ['lykos','I only want to ask something.'],
  ['server','They eat in turns. Then a third of them stay the night, in case anything happens. It’s mostly snoring.',{shot:'server'}],
  ['lykos','I may have to speak tomorrow.',{shot:'lykos'}],
  ['server','You go up the hill. The herald asks who wishes to speak. You walk forward. That’s all there is to it.',{shot:'server'}],
  ['lykos','Anybody can?'],
  ['server','Any citizen. Are you one?'],
  {pause:2.2,shot:'lykos'},
  ['lykos','They’re still arguing about it.',{feel:'tired'}],
  ['server','Then go up before they’ve finished.',{shot:'over'}],
  {pause:1.8,shot:'two'},
  ['server','Mind the old man on the bench. He’s one of them. He won’t sit inside.',{shot:'server'}],
]},
'old-man':{who:['sokrates','lykos'],bench:'tholos',beats:[
  {pause:3.6,shot:'wide',say:'He has no shoes on, in October. He is not doing anything.'},
  ['sokrates','It’s cooler out here.',{shot:'two'}],
  ['lykos','You’re one of the presidents.'],
  ['sokrates','For thirty-six days. My tribe has its turn.',{shot:'sokrates'}],
  {pause:2.2,shot:'two'},
  ['sokrates','You’re the man with the tub.'],
  ['lykos','Are you going to tell me what to say, too?',{shot:'lykos',feel:'tired'}],
  ['sokrates','I should not like to help you. I should like to know what you saw.',{shot:'sokrates'}],
  {pause:2.8,shot:'two'},
  ['sokrates','Was it dark?',{shot:'sokrates'}],
  ['lykos','Yes.',{shot:'lykos'}],
  ['sokrates','How far off can you know another man’s voice, in a storm?',{shot:'sokrates'}],
  {pause:2.4,shot:'lykos'},
  ['lykos','Not as far as that wall.'],
  ['sokrates','When they said, the generals. Did they know? Or were they cold?',{shot:'over'}],
  {pause:4.6,shot:'lykos'},
  ['lykos','They were cold.',{feel:'sad'}],
  {pause:3.2,shot:'wide',say:'Inside, somebody laughs. A dish is put down.'},
  {choose:'told',options:[
    {say:'There was another man on the plank.',value:'told',then:[]},
    {say:'I’ve left something out. I’ve left it out every time.',value:'left',then:[
      {pause:2.4,shot:'sokrates'}]},
    {say:'Say nothing.',value:'silent',then:[
      {pause:4,shot:'two',say:'The old man waits. He seems to have the whole night.'},
      ['lykos','There was another man on the plank.',{shot:'lykos'}]]}]},
  ['lykos','A big man. He had the other end. A boat came with a lamp, and he told them to take us first.',{shot:'lykos'}],
  ['lykos','They took him. He told them to come back for us. I heard him tell them.',{shot:'lykos',feel:'sad'}],
  {pause:2.4,shot:'sokrates'},
  ['sokrates','Who was he?'],
  ['lykos','He had a ring. I think he was one of the eight.',{shot:'lykos'}],
  ['sokrates','You think.',{shot:'sokrates'}],
  {pause:1.8,shot:'lykos'},
  ['lykos','I saw a ring. The rest I was told.'],
  {pause:2.4,shot:'two'},
  ['sokrates','Will you say that tomorrow?',{shot:'sokrates'}],
  ['lykos','It would sound as if I were defending him.',{shot:'lykos',feel:'afraid'}],
  ['sokrates','Would it be true?',{shot:'over'}],
  ['lykos','Yes.',{shot:'lykos'}],
  ['sokrates','Then it will only sound like it.',{shot:'sokrates'}],
  {pause:4.6,shot:'wide',say:'Somebody calls him from the door. He takes a while to get up.'},
]},

// ==== Act 5. The hill ====
'zea-hill':{who:['zea-woman','lykos'],names:{'zea-woman':'The woman from Zea'},beats:[
  {if:{zea:'truth'},then:[
    ['zea-woman','You. You told us how long it was.',{shot:'zea-woman'}],
    ['lykos','You’re a long way from Zea.',{shot:'two'}],
    ['zea-woman','I walked. We can’t come in. We can stand here and see who looks at us.',{shot:'zea-woman'}],
    {pause:2,shot:'lykos'},
    ['zea-woman','Tell them how long it was.',{shot:'over',feel:'stern'}]],
   else:[
    ['zea-woman','I know you. You’re the one who didn’t say.',{shot:'zea-woman'}],
    {pause:2,shot:'lykos'},
    ['zea-woman','They let you in there, and not me. So look at me now, while you’re out here.',{shot:'zea-woman',feel:'stern'}],
    {pause:3.4,shot:'over'}]},
]},
'make-room':{who:['neighbour','lykos','stick'],beats:[
  {pause:2.8,shot:'hill',stage:'low',say:'Every man on the hill seems to know where he sits.'},
  ['stick','This is for citizens.',{shot:'stick',feel:'stern'}],
  ['lykos','They wrote me down.',{shot:'lykos'}],
  ['stick','As a Plataian. My father went to Marathon to be what he was.'],
  {if:{bench:'answer'},then:[['lykos','You told me. He came home.',{shot:'lykos'}],{pause:2,shot:'stick'}]},
  ['neighbour','This one rowed. What did you do this summer? Move your stick.',{shot:'neighbour'}],
  {pause:2,shot:'two'},
  ['neighbour','Sit down here. It’s warm, somebody’s just moved.',{shot:'neighbour',feel:'warm'}],
  {if:{rope:true},then:[['neighbour','You’ve got paint on you.'],['lykos','I was walking slowly.',{shot:'lykos'}]]},
]},
'who-wishes':{who:['neighbour','lykos','herald'],place:'seat',beats:[
  ['neighbour','There they are. Six. The other two had the sense not to come home.',{shot:'generals'}],
  {pause:3.2,shot:'generals',say:'You cannot see their faces from here. One of them is a big man.'},
  {pause:2,shot:'platform',stage:'still'},
  ['herald','Who wishes to speak?',{shot:'platform'}],
  {pause:3.6,shot:'cloak-1',say:'In the third row a man in a good cloak has turned round. He is looking for somebody.'},
  ['neighbour','He asks everybody. It’s a long way down, though.',{shot:'two'}],
]},
// His own story in a stranger's mouth, if he stays where he is.
'word-for-word':{who:['stranger','lykos','neighbour'],partner:'neighbour',place:'seat',beats:[
  {pause:3,shot:'platform',stage:'still',say:'Another man goes up. He is about the same age. He has even taken off his shoes.'},
  ['stranger','I came home on a meal tub.',{shot:'platform'}],
  {pause:3,shot:'lykos'},
  ['stranger','They were drowning beside me. They said: if you get home, say it to the city. The generals left us there.',{shot:'platform'}],
  {pause:3.4,shot:'crowd',stage:'roar',say:'It is his own story. Even the pause is in the right place.'},
  ['neighbour','Do you know that man?',{shot:'two'}],
  ['lykos','No.',{shot:'lykos'}],
  {pause:3.4,shot:'cloak-1',say:'The man in the good cloak does not look round again.'},
  ['lykos','He knows me.',{shot:'lykos'}],
]},
'trial':{who:['neighbour','lykos','herald','sokrates','euryptolemos','menekles','diomedon'],place:'seat',beats:[
  {if:{said:'charge'},then:[['neighbour','That was well said.',{shot:'two'}],['lykos','They said it. I only carried it.',{shot:'lykos'}]]},
  {if:{said:'all'},then:[['neighbour','I heard the first part.',{shot:'two'}],['lykos','There was more.',{shot:'lykos'}],['neighbour','I’m sure there was.']]},
  {pause:2,shot:'platform',stage:'low'},
  ['herald','The Council proposes one vote, on all of them together. Two jars to each tribe.',{shot:'platform'}],
  ['neighbour','That isn’t lawful. It’s one trial to a man. It always was.',{shot:'neighbour'}],
  {pause:4,shot:'hill',stage:'roar',say:'Somebody stands up and says so. They shout that he can be judged along with the six.'},
  {pause:4.4,shot:'presidents',say:'The presidents have to put the question, and they will not. Then people begin to shout their names.'},
  {pause:4.6,shot:'presidents',hold:2,stage:'yield',say:'One gets up. Then the next. One by one they give way.'},
  {pause:4.6,shot:'sokrates',stage:'still',say:'One man stays sitting. He has no shoes on.'},
  ['neighbour','Who’s that?',{shot:'two'}],
  ['lykos','He asks questions.',{shot:'lykos'}],
  {pause:2.4,shot:'platform',stage:'low'},
  ['euryptolemos','Give each of them his own trial, and a whole day for it. If you’re right, you’ve lost six days.',{shot:'platform'}],
  {pause:2.6,shot:'crowd'},
  ['euryptolemos','If you’re wrong, you can’t have them back.',{shot:'platform'}],
  ['herald','Those who are for Euryptolemos, hands.',{shot:'platform'}],
  {choose:'hand1',options:[
    {say:'Put up your hand.',value:'up',then:[{pause:1.1,shot:'lykos',stage:'hands1',clip:{lykos:'groundHand'}}]},
    {say:'Keep your hands on your knees.',value:'down',then:[{pause:1.4,shot:'lykos',stage:'hands1'}]}]},
  {pause:5.4,shot:'hands',hold:2.6,stage:'hands1'},
  {if:{hand1:'up'},then:[{pause:3,hold:1.4,shot:'beside',clip:{lykos:'groundHand'}}]},
  ['herald','For Euryptolemos. A trial for each.',{shot:'platform',stage:'low'}],
  {pause:3.8,shot:'lykos',clip:{lykos:'ground'},say:'He finds that he has been holding his breath.'},
  ['menekles','I object. On my oath.',{shot:'platform'}],
  {pause:3,shot:'crowd',stage:'low'},
  ['herald','Then again. Hands.',{shot:'platform'}],
  {choose:'hand2',options:[
    {say:'Put up your hand.',value:'up',then:[{pause:1.1,shot:'lykos',stage:'hands2',clip:{lykos:'groundHand'}}]},
    {say:'Keep your hands on your knees.',value:'down',then:[{pause:1.4,shot:'lykos',stage:'hands2'}]}]},
  {pause:5.8,shot:'hands',hold:2.6,stage:'hands2',say:'The same hands. Fewer.'},
  ['herald','For the Council. One vote, for all.',{shot:'platform',stage:'still'}],
  {pause:4.4,shot:'hill',clip:{lykos:'ground'},stage:'low',say:'The jars go round, tribe by tribe. The sun moves off the platform.'},
  ['herald','Perikles. Diomedon. Lysias. Aristokrates. Thrasyllos. Erasinides.',{shot:'platform',stage:'still'}],
  {pause:4.4,shot:'generals',stage:'leave',say:'They are led off. One of them stops, and asks if he may speak.'},
  {pause:4,shot:'far',stage:'silent',say:'The hill is quiet. It has not been quiet all day.'},
  ['diomedon','I hope it turns out well for you, what you have decided.',{shot:'far'}],
  ['diomedon','Before the battle we made vows. To Zeus, to Apollo, to the goddesses under the rock.',{shot:'far'}],
  ['diomedon','They gave us what we asked for. Now we can’t pay them.',{shot:'far'}],
  ['diomedon','Would you see to it.',{shot:'far'}],
  {pause:7,shot:'far',stage:'gone'},
  {pause:3.4,shot:'lykos'},
]},
// A thing that nobody asks for.
'vow':{who:['lykos','passer'],altar:true,beats:[
  {pause:6.5,shot:'altar',clip:{lykos:'libate'}},
  {pause:3,shot:'altar',clip:{lykos:'idle'}},
  ['passer','Whose vow was it?',{shot:'passer'}],
  ['lykos','Six men’s.',{shot:'lykos'}],
  {pause:2.6,shot:'two'},
  ['passer','Did they get what they asked for?',{shot:'passer'}],
  ['lykos','Yes.',{shot:'lykos'}],
  {pause:4.4,shot:'altar'},
]},

// ==== Epilogue. The empty bier ====
'beside':{who:['myrto','lykos','mikon'],beats:[
  {pause:3.4,shot:'wide',say:'Ten chests of cypress, one for every tribe. And one bier with nothing on it but a good cloth.'},
  ['myrto','They’ve left one empty.',{shot:'myrto'}],
  ['lykos','That’s for the ones they didn’t find.',{shot:'two'}],
  {pause:3,shot:'myrto'},
  ['myrto','That’s his, then.',{shot:'myrto',feel:'sad'}],
  {pause:2.6,shot:'two'},
  ['mikon','It’s for all of them. It’s wide.',{shot:'mikon'}],
  ['myrto','I brought the pot that cracked. It isn’t any use for anything else.',{shot:'myrto'}],
]},
'beside-pamphilos':{who:['pamphilos','lykos'],beats:[
  ['pamphilos','I thought that he should walk behind it. He was bought for that boy.',{shot:'two'}],
  {pause:2.4,shot:'lykos',say:'Korax stands with his nose against the old man’s shoulder.'},
  ['pamphilos','He has not bitten anybody. I have asked him to behave.',{shot:'pamphilos'}],
  {pause:2,shot:'two'},
  ['pamphilos','You will come tomorrow, as usual.',{feel:'warm'}],
]},
'beside-philinna':{who:['philinna','lykos'],beats:[
  ['philinna','I’ve shut the table. First time in nineteen years.',{shot:'philinna'}],
  ['philinna','There’s a ribbon on the bier. On the far side, underneath. Don’t look, they’ll have it off.',{shot:'two',feel:'wry'}],
  ['lykos','A bow?',{shot:'lykos'}],
  ['philinna','A bow.',{shot:'philinna',feel:'sad'}],
]},
'beside-zea':{who:['zea-woman','lykos'],names:{'zea-woman':'The woman from Zea'},beats:[
  ['zea-woman','The Thetis is on the stone. I had somebody read it to me.',{shot:'zea-woman'}],
  {pause:2.4,shot:'two'},
  ['zea-woman','He’s between two men I don’t know. I’d like to have known them.',{shot:'zea-woman',feel:'sad'}],
]},
'one-name':{who:['kerdon','lykos'],beats:[
  ['kerdon','You asked who carves them. It’s a man I know. He said he’d gone to eat.',{shot:'two'}],
  {pause:2.6,shot:'kerdon'},
  ['kerdon','There’s room at the bottom. What was his father called?'],
  ['lykos','He never said.',{shot:'lykos'}],
  ['kerdon','Just the one name, then. It’s a good stone. I’ll go a hair too deep.',{shot:'kerdon',feel:'warm'}],
  {pause:5.5,shot:'wide',clip:{kerdon:'chisel'}},
]},
'last-door':{who:['myrto','lykos'],beats:[
  {pause:3,shot:'myrto',say:'It opens without a sound.'},
  ['lykos','Somebody’s seen to it.',{shot:'lykos'}],
  ['myrto','I did. It took as long as boiling an egg.',{shot:'myrto'}],
  {pause:3.4,shot:'two'},
  ['myrto','You came to the front.',{shot:'myrto',feel:'warm'}],
  ['lykos','You washed the step.',{shot:'lykos',feel:'warm'}],
  {pause:2.6,shot:'two'},
  ['myrto','Then wipe your feet.',{shot:'myrto',feel:'warm'}],
  {pause:4.4,shot:'two'},
]},
};

// ---- what he can say on the platform ----
// The pieces that he sorted in Act 3, and one that he gained in Act 4. say:
// how he puts it. then: what the hill does. The first of them is in Xenophon
// (Hellenika 1.7.11), and is said on every path.
export const pieces=[
  {id:'asked',row:'saw',draw:'mouth',text:'What the drowning asked me',say:'Men were drowning beside me. They said: if you get home, say it to the city. The generals left us there.',then:[
    {pause:3,shot:'crowd',stage:'silent',say:'Nobody coughs.'},{pause:3.2,shot:'crowd',stage:'roar',say:'Then all of them, at once.'}]},
  {id:'dark',row:'saw',draw:'eye',text:'It was dark',say:'I could not see who left us. It was dark. They could not see either.',then:[{pause:3,shot:'crowd',stage:'low',say:'Somebody shouts: “Then what are you doing up there?”'}]},
  {id:'big',row:'saw',draw:'plank',text:'The man on the plank',say:'There was a big man on my plank. A boat took him. He told them to come back for us. I heard him.',then:[{pause:3.2,shot:'generals',stage:'low',say:'Down by the wall, one of the six has lifted his head.'}]},
  {id:'wind',row:'saw',draw:'wind',text:'The wind came afterwards',say:'There was a wind. It came after the fighting. I was in it.',then:[{pause:2.8,shot:'crowd',stage:'low',say:'They have heard about the wind.'}]},
  {id:'ate',row:'told',draw:'dish',text:'Eukles: they ate',say:'A pilot told me that there was time before the wind. They ate.',then:[{pause:3,shot:'crowd',stage:'roar',say:'That goes up the hill from row to row.'}]},
  {id:'hands',row:'told',draw:'hands',text:'Dexion: they pointed two ways',say:'A Samian saw the eight of them on the beach. They pointed two ways. I was not there.',then:[{pause:3,shot:'generals',stage:'low',say:'Heads turn toward the six.'}]},
  {id:'stopped',row:'told',draw:'oar',text:'Dromon: the rowers stopped',say:'Forty-seven ships were sent for us. One of the rowers told me that they stopped.',then:[{pause:3.2,shot:'cloak-1',stage:'low',say:'In the third row a man in a good cloak has stopped smiling.'}]},
  {id:'lamp',row:'told',draw:'lamp',text:'Aristylla: a boat with a lamp',say:'I said that no ship came near. One did. It had a lamp. It picked up a woman’s brother.',then:[{pause:3,shot:'crowd',stage:'low',say:'His voice has got smaller. Or the hill has got larger.'}]},
];
export const speech={
  open:[{pause:3.4,shot:'crowd',stage:'still',say:'From down here it is one thing, with six thousand faces.'},['lykos','I was on the Halkyone. I came home on a meal tub.',{shot:'lykos'}],{pause:2.4,shot:'crowd',say:'Somebody laughs, and stops.'}],
  ask:[{pause:2.6,shot:'crowd',stage:'low',say:'Somebody calls out: “What did they say to you? The ones who drowned?”'}],
  charge:[{pause:4,shot:'cloak-1',say:'In the third row somebody smiles. He writes nothing down.'}],
  all:[{pause:4,shot:'crowd',stage:'roar',say:'They are shouting before he has finished. He goes on. Nobody hears the rest of it.'},{pause:3,shot:'lykos',say:'What they will remember is the tub.'}],
  enough:'That is all.',
};
// Cut in the stone, for the last act. The names at the top are ours.
export const slab={title:'These died in the war',lines:['of Erechtheis','AMEINIAS · KEPHISODOROS · THEODOROS','of Akamantis','SOSIAS · NIKOSTRATOS · PHILON','of Kekropis','TIMON · LYSIMACHOS','in the ships, at Arginousai'],one:'SANNION',
  note:'Lists like this one survive, tribe by tribe, without fathers’ names or trades. Slaves who fell had been named with the citizens before. These names are ours.'};
// ---- the night in the water ----
// Pieces, in the dark between them nothing. Heard more than seen.
export const water=[
  {count:3,beats:[['timon','Is that the shore?'],['sosias','That’s a cloud.'],{pause:2.5}]},
  {count:0,beats:[['theodoros','Talk, somebody.'],['sannion','I’ve told you the flute.'],['theodoros','Tell it again.'],{pause:2.5}]},
  {count:0,beats:[['sosias','If you get home, say it to the city. Say they left us here. The generals.'],['lykos','I’ll say it.'],['sosias','Say it as if you were angry. You never sound angry.'],{pause:3}]},
  {count:0,big:true,beats:[{pause:2.5,say:'Somebody has hold of the other end of the plank.'},['big','Which ship?'],['lykos','Halkyone.'],['big','Mine’s gone too.'],{pause:2.5},['big','How many are you?'],['lykos','Five.'],{pause:4.5},['lykos','Four.']]},
  {count:0,big:true,lamp:'near',beats:[{pause:2.5},['boat','Here! There’s one here!'],['big','There are more of them. Take them first.'],['boat','We’ve got you, sir. Give me your arm.'],['big','Come back for them. Do you hear me? You’re to come back.'],{pause:2.5}]},
  {count:0,lamp:'gone',beats:[{pause:5,say:'A lamp can be seen for a long time, on the water.'},{pause:4}]},
  {count:7,beats:[{pause:3}]},
  {still:true,beats:[{pause:4.5,say:'It did not come back.'},{pause:4,say:'He has not told anybody about the big man.'}]},
];

// Seen in passing, or said to himself. Shown as a quiet caption.
export const asides={
  line:'Each of them looks at his face, and then at the next.',
  chase:'The boy with your bag goes along the beach like a hare.',
  stopped:'He has stopped. The bag is as big as he is.',
  wall:'He is counting his steps. He makes himself stop.',
  halfway:'Halfway. A few huts, a row of onions, a dog that does not get up.',
  round:'“Over here. No, come round.”',
  swears:'Mikon: “Listen for the one that swears.”',
  lane:'Three doors. Somebody has just washed one of the steps.',
  lead:'He walks beside the horse. After a while the horse walks beside him.',
  'flute-in':'Shut your eyes.',
  looks:'He looks round. You find something to look at.',
  'sing-1':'From every house, singing. Nobody is singing outside.',
  'sing-2':'A door opens, and there is a table, and a great many people who know each other.',
  lamps:'There is a light in the Round House. There is always a light in the Round House.',
  rope:'Two archers are walking through the square with a rope between them. It is wet, and it is red.',
  goers:'An old man stops to get his breath. Another old man goes past him, and looks pleased.',
  waits:'Mikon sits down by the wall with the woman from Zea. “I’m not allowed,” he says. “Tell me who shouts.”',
  jug:'“Somebody’s left a jug on that altar,” says Mikon. “On Zeus’s step. They’ll lose it.”',
  painted:'It has touched his cloak. Now everybody will know that he was late.',
  altar:'An altar of Zeus. Somebody has left a jug and a dish on the step.',
  owl:'“It’s looking at me,” says Mikon. He walks round to the other side of the cloth. “It’s still looking.”',
  robe:'“That giant has six fingers,” says Mikon. He counts them again. “They were nine months weaving it. Somebody must have seen.”',
  chests:'People come up, one by one, and put something down.',
  ahead:'He is behind you now. Look at something, and let him go by.',
  loses:'He has stopped to do up a sandal that is not undone.',
  swims:'“I said I would not do this again.”',
  far:'“Far enough. Last time I had a tub.”',
  arms:'His arms remember the last time.',
  goat:'“You swim like a goat,” says Mikon. He has seen goats swim.',
};
// Three doors in the potters' street. The wrong one is right.
export const hinges=[
  {text:'It swings without a sound. Somebody here owns oil.'},
  {text:'It grinds, stops, and then drops a finger’s width.',right:true},
  {text:'A squeak, like any door.'},
];
// What a hand finds, from the left.
export const flutes=['Smooth. The edge is sharp enough to cut.','The same. You could not tell them apart.','The same again.','The edge is the same. The bottom comes later. A hair later.','Smooth. As it should be.','Smooth.'];
// What Myrto says while the kiln burns. An Attic firing goes red, then black
// with the vents shut and green wood on the fire, then red again where the
// clay is bare. The three stages are known from the pots themselves.
export const firing={
  feed:'More. It wants to be the colour of an egg yolk.',warm:'That’s only red. More.',hot:'There. Now green wood, and shut the vent.',
  smoke:'Let it smoke. This is where it goes black.',early:'Not yet. Leave it shut.',open:'Now. Open it. The black stays, the rest comes back red.',late:'You nearly slept through it. Open it.',done:'That’s all. Nobody can do anything now.',
};

// ---- two columns, for Act 3 ----
// What Lykos carries about the storm. true: he saw or heard it himself. The
// player sorts them; two of them he has in the wrong column (put).
export const testimony={
  asked:{text:'Drowning men asked me to tell the city.',saw:true,put:'saw',draw:'mouth'},
  left:{text:'The generals left us there.',saw:false,put:'saw',draw:'helmet'},
  wind:{text:'The wind came after the fighting.',saw:true,put:'saw',draw:'wind'},
  nobody:{text:'No ship came anywhere near.',saw:false,put:'saw',draw:'ship'},
  ate:{text:'There was time before the wind. They ate.',saw:false,put:'told',draw:'dish',from:'Eukles'},
  hands:{text:'Eight men on a beach pointed two ways.',saw:false,put:'told',draw:'hands',from:'Dexion'},
  stopped:{text:'The rowers who were sent stopped rowing.',saw:false,put:'told',draw:'oar',from:'Dromon'},
  lamp:{text:'A boat with a lamp picked men up.',saw:false,put:'told',draw:'lamp',from:'Aristylla'},
};
// What Mikon asks when the rows are not right yet. He does not know which.
export const doubts={
  left:'“Did you see them do that?”',nobody:'“How far can you see, at night?”',
  over:'“You said you were there for that one.”',done:'Two pieces in one row, and six in the other.',
};
