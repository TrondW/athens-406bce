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
  sneerer:{name:'A loud man',who:{seed:450,sex:'men',age:'adult',head:'B',dress:'himation',cloth:0x7c2f3a,border:0xe4d4a8,pattern:3,shod:true}},
  'customer-1':extra(515,'women','adult',{cloth:0x5f6f4f,border:0xe0cfa4}),
  'customer-2':extra(533,'women','youth',{cloth:0xd9cdb0,border:0x93402c}),
  'customer-3':extra(561,'men','elder',{dress:'himation',cloth:0x8d8064}),
  simias:{name:'Simias, stone-worker',who:{seed:455,sex:'men',age:'elder',head:'B',dress:'himation',cloth:0x5d4632,border:0xa88d63,shod:true}},
  kerdon:{name:'Kerdon',who:{seed:567,sex:'men',age:'adult',head:'C',dress:'tunic',cloth:0xd3cfc4,border:0x7a6a4c,bare:true,shod:false}},
  baker:{name:'A woman with loaves',who:{seed:623,sex:'women',age:'elder',cloth:0x8a3b2e,border:0xe0cfa4,cap:true}},
  bencher:{name:'A man with a stick',who:{seed:689,sex:'men',age:'elder',head:'A',dress:'himation',cloth:0x8b8780,border:0x3e5468}},
  shipwatch:{name:'A man by the rope',who:{seed:701,sex:'men',age:'adult',head:'B',dress:'tunic',cloth:0x6f5a3c,border:0x3a4f6b}},
  runner:{name:'A boy with long legs',who:{seed:714,sex:'men',age:'youth',dress:'tunic',cloth:0xc9b98f,border:0x7a2f2a,shod:false}},
  // Act 3. Theramenes himself is never met, only men who speak for him.
  'cloak-1':{name:'A man in a good cloak',who:{seed:842,sex:'men',age:'adult',head:'C',dress:'himation',cloth:0x2f3f58,border:0xe4d4a8,pattern:3,shod:true}},
  'cloak-2':{name:'The other man in a cloak',who:{seed:861,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0x6d2c34,border:0xd8cba6,pattern:2,shod:true}},
  friend:{name:'A general’s cousin',who:{seed:877,sex:'men',age:'adult',head:'B',dress:'himation',cloth:0x6f7468,border:0x2f425f,shod:true}},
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
  // The cousin again, at the altar on the evening of the vote.
  passer:{name:'A general’s cousin',who:{seed:877,sex:'men',age:'adult',head:'B',dress:'himation',cloth:0x6f7468,border:0x2f425f,shod:true}},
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
  foot:{name:'The foot of a cup',of:'Sosias',text:'Sosias broke the cup himself and kept the foot. His mark is scratched underneath. “My door’s the one with the wrong hinge. She’s been asking me to mend it for three years.”'},
  ring:{name:'A ring with a running horse',of:'Theodoros',text:'Theodoros was a horseman and sold his place for an oar. “My father talks to the horse. He used to talk to me.” He said to look for a house with a stable, in Melite.'},
  strigil:{name:'A bronze strigil',of:'Timon',text:'Timon was a wrestler, nineteen. It’s a better one than he could afford. “She sells ribbons by the Herms. Tell people she’s a citizen. She likes to hear it said.”'},
  knucklebone:{name:'A knucklebone',of:'Sannion',text:'Sannion cut stone on the Acropolis, for his owner’s wages. “There’s a column by the altar. The fourth groove from the left is mine. I cut it a hair too deep. Nobody saw.”'},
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
  ['zea-woman','You there. Which ship were you on?'],
  ['lykos','One that went down. These people picked me up.',{shot:'lykos'}],
  {pause:2.4,shot:'zea-woman',say:'She looks him over. The sacking, the cord he has for a belt, the rower’s shoulders.'},
  ['zea-woman','Are you somebody’s slave?'],
  ['lykos','I was. They’ve freed everybody who rowed.',{shot:'two'}],
  ['zea-woman','How old are you?',{shot:'over'}],
  ['lykos','Twenty-two.',{shot:'lykos'}],
  ['zea-woman','He’s twenty-four.',{shot:'zea-woman',feel:'stern'}],
  {pause:2.4,shot:'two',look:{'zea-woman':'rower-1'},say:'She has already turned to the next man. “You there. Which ship?”'},
]},

'zea-clerk':{who:['clerk','lykos'],beats:[
  ['clerk','You, with the bag! Have you had your pay?',{shot:'two'}],
  ['lykos','No. I didn’t know there was any.'],
  ['clerk','There is. Which ship, and where did you sit?'],
  ['lykos','The Halkyone. Middle bench, left side.',{shot:'lykos'}],
  ['clerk','Halkyone, Halkyone … here we are. Hull, lost. Mast, lost. Two cables, lost. A hundred and seventy oars, all lost.',{shot:'clerk'}],
  ['lykos','There were two hundred men on her.',{shot:'lykos'}],
  ['clerk','This is the gear list.',{shot:'over'}],
  {pause:2,shot:'lykos'},
  ['clerk','Right. You get half your pay now, and the other half when the city has silver again.',{shot:'clerk'}],
  ['lykos','When will that be?'],
  ['clerk','They haven’t told us. If you run short, there’s a table up in the city that gives two obols a day to people who have nothing.'],
  ['clerk','Tell them you were with the fleet. I wouldn’t say which ship, though. You’d be there all day answering questions.'],
  ['clerk','Now hold out your hands. Both of them, or it’ll be all over the beach.',{shot:'two'}],
  {pause:2.6,shot:'wide',say:'He puts the bag down to hold out his hands.',bag:'down'},
  ['clerk','Is that your boy, over there with your bag?',{shot:'clerk'}],
  ['lykos','What boy?',{shot:'lykos'}],
]},

'mikon-bag':{who:['mikon','lykos'],beats:[
  {pause:1.6,shot:'mikon'},
  ['mikon','It isn’t even food!'],
  ['lykos','No. I could have told you that.',{shot:'two',bag:'back'}],
  ['mikon','Well, it was heavy. I thought it was bread.'],
  {pause:1.8,shot:'two',say:'He has already laid everything out on the sand in a row, smallest first.'},
  ['mikon','This one’s a knucklebone. I had one of those, but mine was off a dog.',{shot:'mikon',thing:'knucklebone'}],
  ['lykos','That one’s off a sheep. It’s Sannion’s. He cut stone, up on the Acropolis.',{thing:'knucklebone'}],
  ['mikon','And what’s this? It’s only the bottom of a cup.',{thing:'foot'}],
  ['lykos','Sosias made it. He’s a potter. His wife will know the mark.',{thing:'foot'}],
  ['mikon','I know what this is. It’s for scraping the oil off rich people.',{thing:'strigil'}],
  ['lykos','Timon wasn’t rich. He was a wrestler. He was nineteen.',{thing:'strigil'}],
  ['mikon','The ring’s the best. If I’d run faster I’d have kept the ring.',{thing:'ring'}],
  ['lykos','That’s Theodoros’s.',{thing:'ring',shot:'lykos'}],
  ['mikon','So why have you got it all? Why haven’t they?',{shot:'mikon'}],
  {pause:3.6,shot:'lykos'},
  ['mikon','Oh.',{shot:'mikon',feel:'sad'}],
  ['mikon','Why didn’t you drown?'],
  ['lykos','There was a plank, to begin with. Then a meal tub came floating past, and I got hold of that.',{shot:'lykos'}],
  ['lykos','They each gave me something to take home for them. And there’s a message, for the whole city. I promised I’d pass it on.'],
  ['mikon','What’s the message?',{shot:'mikon'}],
  ['lykos','Not today.',{shot:'lykos'}],
  ['mikon','You’ll need somebody who knows the way, though. I know the way to everywhere. Ask anybody! Only don’t ask them anything else about me.',{shot:'two'}],
  ['lykos','What’s your name?'],
  ['mikon','Mikon. My father’s got a ship.',{shot:'mikon',feel:'wry'}],
  ['lykos','Has he?'],
  ['mikon','No.',{feel:'sad'}],
]},

// The first choice. The woman of Zea is in the crowd on the Pnyx in Act 5.
'zea-women':{who:['zea-woman','lykos'],beats:[
  {pause:2.4,shot:'wide',say:'No more ships are coming in. The women have not gone home.'},
  ['zea-woman','You again. Yours went down, you said.',{shot:'zea-woman'}],
  ['zea-woman','I’ve asked thirty-eight men today. It was the wind, they say, and then they look at their feet. Was it the wind?',{feel:'stern'}],
  {choose:'zea',options:[
    {say:'There was a wind. But we were alive when it came, and nobody had come for us.',value:'truth',then:[
      {pause:3.2,shot:'zea-woman'},
      ['zea-woman','How long were you in the water?'],
      ['lykos','All of us, until dark. Some of them a good while after that.',{shot:'lykos'}],
      {pause:3,shot:'wide',say:'Along the line, one after another, the women stop watching the sea and look at him.'},
      ['zea-woman','My husband was on the Thetis. Until dark. Why couldn’t one of them have told me that?',{shot:'zea-woman'}]]},
    {say:'I was on the Halkyone. I can’t tell you about the others.',value:'ship',then:[
      ['zea-woman','And the Thetis? Did you see her?'],
      ['lykos','No. I’m sorry.'],
      ['zea-woman','My husband’s on the Thetis. If you meet somebody who saw her, will you ask him?',{shot:'zea-woman'}],
      ['lykos','Yes.']]},
    {say:'It was the wind.',value:'silent',then:[
      {pause:2.6,shot:'over',say:'He finds that he is looking at his feet.'},
      ['zea-woman','Thirty-nine.',{shot:'zea-woman'}]]}]},
]},

'zea-carter':{who:['carter','lykos'],beats:[
  ['carter','Going up to the city? Stand still, you two! I bring meal down for the ships and I go home empty. You can get on, the pair of you. I won’t charge.',{shot:'two'}],
  {pause:2.6,shot:'lykos',say:'The cart is stacked with meal tubs. The staves are white with barley.'},
  ['carter','What’s the matter? They’re clean.',{shot:'carter'}],
  {choose:'way',options:[
    {say:'I’ll ride, thank you. Up at the front, with you.',value:'cart',then:[
      ['carter','Up you get, then. Give the boy a hand. And don’t talk loudly, they stop to listen.']]},
    {say:'Thank you, but I’d sooner walk.',value:'foot',then:[
      ['carter','Walk? It’s forty stades!'],
      ['lykos','I’ve been sitting down all summer.'],
      ['carter','Ha! So you have. Well, keep between the two walls and you can’t go wrong. Walk on, you two! No, not you. Them.']]}]},
]},

// Spoken on the cart, over the moving picture.
'ride':{who:['carter','lykos','mikon'],ride:true,beats:[
  {pause:4},
  ['mikon','Is it far?'],
  ['carter','I thought you knew the way to everywhere.'],
  ['mikon','I do know the way. I just don’t know how long it is.'],
  {pause:7},
  ['carter','You should have seen this road when the war started. People in from the farms, all the way along. They lived in huts. There was one family in a storage jar.'],
  ['carter','Then the sickness came in at the harbour, and it had them all in a row.'],
  {pause:4},
  ['lykos','And now?'],
  ['carter','Now it’s onions. They do very well here.'],
  {pause:7},
  ['carter','I had a boy out with the fleet, you know.'],
  {pause:4},
  ['lykos','Which ship?'],
  ['carter','Oh, he’s home. He came in two days ago and lay down, and he’s been asleep ever since.'],
  {pause:5},
  ['carter','I keep going in to look at him. My wife says, leave the boy alone. Then she goes in herself.'],
  {pause:4},
]},

'city-gate':{who:['guard','lykos','mikon'],beats:[
  ['guard','Stop there, you two. Name.',{shot:'two'}],
  ['lykos','Lykos.'],
  ['guard','Lykos. Whose?'],
  {pause:2,shot:'lykos',say:'They ask everybody that. A free man gives his father’s name, and a slave gives his master’s.'},
  {choose:'whose',options:[
    {say:'My own.',value:'own',then:[
      ['guard','Since when?',{shot:'guard'}],
      ['lykos','Nine days.'],
      ['guard','You want to practise saying it. You looked at the ground.']]},
    {say:'I was a slave, and I rowed at Arginousai. They’ve freed us all.',value:'plataian',then:[
      ['guard','So I hear. You’re the fourth today.',{shot:'guard'}]]},
    {say:'Why? Who’s asking?',value:'silent',then:[
      ['guard','I am. And there’s a cart behind you. Whose?',{shot:'guard'}],
      ['lykos','Nobody’s. I rowed at the islands.'],
      ['guard','There. That didn’t hurt, did it?']]}]},
  ['guard','I was born in this city. So was my father, and so was his. And what do I get for it? A spear, and this spot, in the sun. You row one battle, and they make a Plataian of you!',{shot:'guard'}],
  ['lykos','They said that on the ship. What is a Plataian?'],
  ['guard','Somebody whose town’s gone. Plataia. They stuck by us, and they lost it for that, so we made them citizens. Now you lot are going down on the same list.'],
  ['guard','The boy. Is he with you?'],
  ['mikon','I’m his cousin!',{shot:'two',feel:'afraid'}],
  ['guard','Yes, I can see the likeness. In you go. Next! You with the cart!',{shot:'guard'}],
]},

'front-way':{who:['mikon','lykos'],marks:{lykos:[-356,260,2.24],mikon:[-356.55,259.05,2.5]},beats:[
  {pause:5.5,shot:'rock',hold:3},
  ['mikon','What have we stopped for? It’s only the Acropolis. It’s always there.',{shot:'rock'}],
  ['lykos','I’ve never come in this way before.',{shot:'lykos'}],
  ['mikon','But you’ve lived here for years. Which way did you come in?'],
  ['lykos','Round the back, with a load on. You see a lot of somebody else’s heels.'],
  {pause:2.6,shot:'wide',say:'He has turned off towards the side street without noticing it.'},
  {choose:'street',options:[
    {say:'No. Come on, let’s go up the middle.',value:'front',then:[
      ['mikon','Why are you walking like that?',{shot:'mikon'}],
      ['lykos','I’m not used to the room.']]},
    {say:'Let’s take the side street. It’s quicker.',value:'side',then:[
      ['mikon','It isn’t quicker. It’s longer, and there’s a dog.',{shot:'mikon'}],
      ['lykos','I know. Come on.']]}]},
]},

// ==== Act 2. The wrong hinge ====
'myrto-door':{who:['myrto','lykos'],beats:[
  ['myrto','If it’s about the money for the clay, my husband’s not home. He’s rowing with the fleet, and I can’t pay anybody until he’s back.',{shot:'two'}],
  {pause:2.4,shot:'lykos'},
  ['myrto','He told me ten days. Ten days! The clay men have been here twice, and I’m running out of things to say to them. Well? What is it you want?',{shot:'myrto'}],
  ['lykos','My name’s Lykos. I rowed with Sosias. He asked me to bring you this.',{shot:'lykos'}],
  {pause:4,shot:'myrto',thing:'foot',clip:{myrto:'hold'},say:'The foot of a cup. She turns it over and finds the mark.'},
  ['myrto','Look at your feet.',{shot:'over',feel:'stern'}],
  ['lykos','What?',{shot:'lykos'}],
  ['myrto','I washed that step this morning. On my knees. And here you are with half the road on your sandals. Who does that? Who comes to somebody’s door like that?',{shot:'myrto'}],
  ['lykos','I’m sorry.',{shot:'lykos'}],
  {pause:3.4,shot:'two'},
  ['myrto','Three years I’ve been asking him to mend that hinge.',{shot:'myrto',feel:'sad'}],
  ['lykos','He told me. That’s how I found you. I went down the street listening to doors.',{shot:'lykos'}],
  {pause:3.4,shot:'myrto'},
  ['myrto','There’s a kiln of his out past the gate, half stacked, and I can’t lift on my own. You look as if you can carry. Come on, then. Don’t just stand there on my step.',{shot:'two'}],
]},
'myrto-kiln':{who:['myrto','lykos'],beats:[
  ['myrto','There. These are the last ones he made. He sat up and threw them the night before he went.',{shot:'two'}],
  ['myrto','I keep coming out here to fire them, and then I don’t. As long as they’re standing there he’s only late. Do you see? Once they’re fired, that’s all of them. There won’t be any more.',{shot:'myrto',feel:'sad'}],
  {choose:'kiln',options:[
    {say:'Then leave them. Let him be late.',value:'late',then:[
      {pause:2,shot:'myrto'},
      ['myrto','That’s what I said yesterday.'],
      ['myrto','No. I can’t have them crumbling on the shelf, he’d never forgive me. Bring me that jug from the rack.']]},
    {say:'Show me how they go in.',value:'stack',then:[
      ['myrto','You’ve handled pots before.'],
      ['lykos','I was hired out by the day. I’ve carried everything there is.'],
      ['myrto','Good. Then I needn’t shout.']]},
    {say:'The clay men won’t wait for ever.',value:'silent',then:[
      ['myrto','Listen to him! One hour in my yard, and he’s doing my accounts!'],
      ['myrto','No. They won’t.',{feel:'tired'}]]}]},
  ['myrto','Both hands, foot down, and don’t let anything touch. If they touch, they stick.',{shot:'myrto'}],
]},
'myrto-night':{who:['myrto','lykos'],bench:'kiln',beats:[
  {pause:3.4,shot:'wide'},
  ['myrto','Did he say anything? At the end, I mean.',{shot:'myrto',feel:'sad'}],
  {choose:'sosias',options:[
    {say:'He said the hinge was his fault.',value:'hinge',then:[
      {pause:2.4,shot:'myrto'},
      ['myrto','He never did!'],
      ['lykos','He said you’d say that.'],
      ['myrto','All these years, and he goes and tells it to somebody on a ship.']]},
    {say:'He asked us to tell the city that the generals left us there.',value:'charge',then:[
      ['myrto','That’s for the city. I meant, was there anything for me?'],
      ['lykos','He told me to look for the door with the wrong hinge. He said it twice, so I’d be sure to get it right.']]},
    {say:'He was cold. He talked the whole time.',value:'talked',then:[
      ['myrto','What about?'],
      ['lykos','Handles. How you put one on a jug so it doesn’t come off.'],
      ['myrto','Oh, that. I’ve heard that one. You poor boys.'],
      ['lykos','We kept asking him to go on.']]}]},
  {pause:3.4,shot:'two'},
  ['myrto','Did it take long?',{shot:'myrto',feel:'afraid'}],
  ['lykos','I don’t know. I was counting, and then I stopped.',{shot:'lykos'}],
  {pause:4,shot:'two'},
  ['myrto','You can sleep there, up against the kiln. It stays warm till morning. He always said it was the best bed in Athens.'],
  ['myrto','It isn’t. But nobody will send you away.',{shot:'myrto',feel:'warm'}],
]},
'myrto-morning':{who:['myrto','lykos'],beats:[
  ['myrto','You’re awake.',{shot:'two'}],
  ['lykos','I’ve been awake since before it was light. I was waiting for somebody to tell me to get up.',{shot:'lykos'}],
  ['myrto','And did they?'],
  ['lykos','No.'],
  {pause:2.2,shot:'myrto'},
  ['myrto','Well, get up, then! Come and look. Eleven good ones. That’s better than he usually did.',{shot:'two'}],
  ['lykos','There were twelve.',{shot:'lykos'}],
  {pause:3,shot:'myrto',say:'She turns the twelfth in her hands. The crack runs from the lip to the shoulder.'},
  ['myrto','The clay men can have the eleven, and then they’re paid, and I needn’t see them again until spring.'],
  ['lykos','And that one?',{shot:'over'}],
  ['myrto','It’s cracked. It would leak all over the table. I couldn’t give it away.',{shot:'myrto'}],
  {pause:3.2,shot:'myrto',clip:{myrto:'hold'}},
  ['myrto','I’m keeping it.',{feel:'sad'}],
  ['myrto','Have you got somewhere to go today? Go on, then. And next time you come, wipe your feet. I didn’t say don’t come.',{shot:'two',feel:'warm'}],
]},

// ==== The father and the horse ====
'melite-door':{who:['doorkeeper','lykos'],beats:[
  ['doorkeeper','Deliveries go round the back.',{shot:'two'}],
  ['lykos','I’m not a delivery.'],
  ['doorkeeper','What are you, then?',{shot:'doorkeeper'}],
  {choose:'door',options:[
    {say:'I’m a free man. Open the door.',value:'front',then:[
      ['doorkeeper','Are you? I’m not.'],
      {pause:2.6,shot:'lykos'},
      ['lykos','I’ve brought something from Theodoros.',{feel:'sorry'}],
      {pause:2,shot:'doorkeeper'},
      ['doorkeeper','From the young master? Come in. No, not that way. Through here, by the front.']]},
    {say:'All right. I know the way round the back.',value:'back',then:[
      ['doorkeeper','I expect you do.'],
      ['doorkeeper','You’ll find the master with the horse. He’s always with the horse now.']]}]},
]},
'pamphilos':{who:['pamphilos','lykos'],beats:[
  ['pamphilos','You are one of the men from the ships. I am afraid I have given already. My steward has the list, if you would like to see it.',{shot:'two'}],
  ['lykos','I haven’t come about money.',{shot:'lykos'}],
  {pause:3.8,shot:'pamphilos',thing:'ring',clip:{pamphilos:'hold'},say:'A ring, with a running horse on it.'},
  ['pamphilos','Where did you get this?'],
  ['lykos','From Theodoros. Me and him shared a bench.',{shot:'lykos'}],
  ['pamphilos','He and I. He and I shared a bench.',{shot:'pamphilos',feel:'stern'}],
  {pause:3.6,shot:'over'},
  ['pamphilos','I beg your pardon. I used to do that to him, too.',{shot:'pamphilos',feel:'sad'}],
  ['pamphilos','He had a place in the cavalry, and he sold it for an oar. I told him that nobody would ever paint that on a cup. I believe it was the last thing I said to him.',{shot:'two'}],
  ['lykos','I’m sorry.',{shot:'lykos'}],
  ['pamphilos','His horse has not been out since the spring. The groom is afraid of him, and I am too old. I wonder whether you would take him. He ought to run.',{shot:'pamphilos'}],
  ['pamphilos','His name is Korax. I should tell you that he bites.'],
]},
'korax':{who:['lykos'],target:'horse',beats:[
  {pause:2.6,shot:'over',say:'The horse puts his ears back, and waits to see what sort of man this is.'},
  ['lykos','He used to talk to you. I know. He told us.',{shot:'two'}],
  {pause:2.2,shot:'over',say:'Teeth. Not hard.'},
  ['lykos','That’s fair. I’m not him.',{shot:'lykos'}],
]},
'two-chairs':{who:['pamphilos','lykos'],seated:['pamphilos'],beats:[
  {pause:3,shot:'wide',say:'The old man has carried two chairs into the shade himself.'},
  ['pamphilos','Please. Sit down.',{shot:'two'}],
  {pause:2.4,shot:'wide',sit:'lykos',say:'Nobody in a house like this has ever said that to him.'},
  ['pamphilos','There is something I should like to ask you, and I would rather have the truth than a kindness. My son. Did he row well?',{shot:'pamphilos',feel:'afraid'}],
  {choose:'theodoros',options:[
    {say:'Badly, for the first month. After that, very well.',value:'both',then:[
      {pause:3,shot:'pamphilos'},
      ['pamphilos','A whole month.'],
      ['lykos','His hands bled. Me and Timon told him to change places, and he wouldn’t hear of it.',{shot:'lykos'}],
      {pause:2.6,shot:'pamphilos',say:'The old man opens his mouth to correct that, and lets it go.'},
      ['pamphilos','No. He was just the same when he learned to ride. I had to have him carried in to supper.']]},
    {say:'Very well. You’d have been proud of him.',value:'well',then:[
      {pause:2.4,shot:'pamphilos'},
      ['pamphilos','That is kind of you. But nobody can row well at first, and he had never lifted anything heavier than a bridle.'],
      ['lykos','No. At first he was terrible. The man in front of him used to duck.'],
      {pause:1.8,shot:'pamphilos'},
      ['pamphilos','Thank you. Now I can see him.']]},
    {say:'He used to talk about you. You and the horse.',value:'horse',then:[
      ['pamphilos','Did he? What did he say?'],
      ['lykos','That you talk to the horse. And that you used to talk to him.'],
      {pause:3.4,shot:'pamphilos'},
      ['pamphilos','Yes. It is easier, with a horse. I had hoped he did not notice.']]}]},
  ['pamphilos','Korax will want to go out again. Tomorrow, if you have time, or whenever it suits you.',{shot:'pamphilos'}],
  {if:{door:'front'},then:[['pamphilos','You need not knock. I shall tell the porter that you are expected.',{feel:'warm'}]],else:[['pamphilos','And do come in by the front.',{feel:'warm'}]]},
]},

// ==== Ribbons ====
'philinna-busy':{who:['philinna','lykos'],marks:{lykos:[-395.76,-519.96,-1.355]},beats:[
  ['philinna','Red’s two obols, white’s one. No, my darling, that’s the red you’ve got there. The white one is the one that’s white.',{shot:'two'}],
  ['lykos','Are you Philinna?'],
  ['philinna','I’m five people this morning. Which of us do you want?',{shot:'philinna',feel:'wry'}],
  ['lykos','I’ve come about Timon.',{shot:'lykos'}],
  {pause:1.8,shot:'philinna',clip:{philinna:'listen'}},
  ['philinna','There’s a queue.'],
  ['philinna','That lady there was before you. And the gentleman. And her, behind him. You’ll have to wait till I’ve done.',{shot:'over'}],
]},
'philinna':{who:['philinna','lykos','sneerer'],marks:{lykos:[-395.76,-519.96,-1.355]},beats:[
  ['sneerer','Two obols? For a bit of ribbon? And you go round telling people you’re a citizen!',{shot:'wide'}],
  {pause:2.2,shot:'philinna'},
  {choose:'sneer',options:[
    {say:'She is a citizen. And her son rowed at Arginousai.',value:'spoke',then:[
      ['sneerer','And who might you be?',{shot:'lykos'}],
      ['lykos','I rowed next to him.'],
      {pause:2.2,shot:'wide',say:'The man looks for somebody to agree with him. He puts the ribbon down and goes.'},
      ['philinna','I can do my own shouting, thank you! You’ve got a good voice, though. You ought to be selling fish.',{shot:'philinna'}]]},
    {say:'(Keep still.)',value:'still',then:[
      ['philinna','A citizen, and a citizen’s daughter! And your wife had three cubits of the blue off me last week and paid two obols for it, and she never told you, did she? Go home and ask her!',{shot:'philinna'}],
      {pause:2,shot:'wide',say:'The man goes. Somebody laughs.'},
      ['philinna','And you just stood there! You might have said something.',{shot:'philinna'}],
      ['lykos','Timon told me you like to say it yourself.']]}]},
  ['philinna','Right, who’s next? You’re next. You said Timon, and I said wait, and I’ve measured this same ribbon three times since. So.',{shot:'philinna',feel:'stern'}],
  {pause:4.2,shot:'philinna',thing:'strigil',clip:{philinna:'hold'},say:'A bronze strigil. It is a good one, and it has hardly been used.'},
  ['philinna','Oh, by the Two. That was six days’ takings, that was. I told him I’d found it in the road. As if you’d find a thing like that in the …'],
  ['lykos','He knew what it cost.',{shot:'lykos'}],
  {pause:3,shot:'philinna'},
  ['philinna','He won once, did he tell you? The boys’ wrestling, down in Limnai. And he ran all the way up here with the sand still on him, and I had a customer, and I said, just a moment, darling, and then there was another one behind her, and …'],
  ['philinna','Red. Red’s for a winner.',{feel:'sad'}],
  {pause:3,shot:'two',thing:'ribbon'},
  ['philinna','There’s a herm down there where they all tie theirs. He never had his up. And I can’t leave the table, you turn your back here and they’ll have the …',{shot:'philinna'}],
  ['lykos','I’ll take it.'],
  ['philinna','In a bow, mind! A knot’s for parcels. Next! Yes, my darling, which was it, the yellow?'],
]},
'ribbon-tied':{who:['lykos','mikon'],marks:{lykos:[42.35,420.75,2.43]},beats:[
  {pause:3,shot:'herm'},
  ['lykos','A bow. Not a knot.',{shot:'lykos'}],
  ['mikon','Did he win a lot?',{shot:'two'}],
  ['lykos','Once.'],
  {pause:2.4,shot:'herm'},
  ['lykos','Come on. She’ll want to know if it held.',{shot:'two'}],
]},
'philinna-after':{who:['philinna','lykos'],marks:{lykos:[-395.76,-519.96,-1.355]},beats:[
  ['philinna','Is it up? Did it hold? It ought to hold, that’s good wool, that’s not what I sell to just …',{shot:'two'}],
  ['lykos','It’s up.'],
  ['philinna','And did anybody see it?',{shot:'philinna',feel:'afraid'}],
  ['lykos','A man was sweeping the sand. He asked who it was for, so I told him. Timon, Philinna’s son.'],
  {pause:3,shot:'philinna',say:'She takes two ribbons off the tray without looking at them, winds them round his hand and ties them.'},
  ['philinna','There, those are for you, and don’t get the red one wet, it runs. Now go on, you’re standing in front of the table.',{feel:'warm'}],
]},

// ==== The fourth flute ====
'simias':{who:['simias','lykos'],beats:[
  ['simias','You’ve come from Sannion? Where’s he got to? I need him back on the columns.',{shot:'two'}],
  {pause:3,shot:'lykos'},
  ['simias','Ah.',{shot:'simias',feel:'sad'}],
  ['simias','He was mine, you see. A drachma a day he brought me, good days and bad. He did the cutting, and I went and stood in the queue for the money.'],
  ['simias','A man who can do that costs three hundred. I won’t find another one under three hundred.',{shot:'simias',feel:'tired'}],
  {pause:3.4,shot:'over',say:'Behind him a mallet has stopped.'},
  {choose:'simias',options:[
    {say:'Did he have anybody?',value:'anybody',then:[
      ['simias','A family? He had us. If there was anybody else, he never said.',{shot:'simias'}],
      ['lykos','Did you ask him?'],
      ['simias','No. Ought I to have?']]},
    {say:'They freed him before the battle. He wasn’t yours any more.',value:'freed',then:[
      ['simias','Wasn’t he? They might have sent me word of it!',{shot:'simias'}],
      ['simias','Then I haven’t lost anything.'],
      {pause:2.6,shot:'simias',say:'He says it quite brightly. Then he hears it.'}]},
    {say:'Will they put his name up?',value:'name',then:[
      ['simias','Up where? On the graves? With the citizens?',{shot:'simias'}],
      ['simias','You’d have to ask the man who carves them. Kerdon knows him.']]}]},
  ['simias','Go and see Kerdon. He’ll show you the column, the one next to the altar. And tell him I want my good mallet back.',{shot:'two'}],
]},
'kerdon':{who:['kerdon','lykos'],beats:[
  ['kerdon','This one. By the altar. Five of us on it. Twenty-four flutes. That’s the grooves, all the way down. Flutes, we call them.',{shot:'two'}],
  ['lykos','He said his was the fourth from the left.',{shot:'lykos'}],
  ['kerdon','Hm. Everybody’s was the fourth from the left. You do a bit, and you move round.',{shot:'kerdon'}],
  ['lykos','He told us he’d cut it a hair too deep, and nobody ever saw.',{shot:'two'}],
  {pause:2.4,shot:'kerdon'},
  ['kerdon','Said that, did he.'],
  ['kerdon','You won’t see it. Not in any light. Shut your eyes. Hand on the stone, and then down. Slow. Like so.'],
]},
'whose-bone':{who:['kerdon','lykos'],beats:[
  ['lykos','It’s there. I can feel it.',{shot:'lykos'}],
  {pause:2.4,shot:'kerdon'},
  ['kerdon','I know. I saw it the day he did it.'],
  ['lykos','Did you tell him?',{shot:'two'}],
  ['kerdon','No. He was so pleased with it.',{shot:'kerdon',feel:'warm'}],
  {pause:3.4,shot:'two',thing:'knucklebone'},
  ['lykos','This was his. Who do I give it to?',{shot:'lykos',thing:'knucklebone'}],
  {pause:4,shot:'wide',say:'Simias looks at the ground. Kerdon looks at the column. Somebody is hammering, on the other side.'},
  ['kerdon','I think it’s yours now. Keep it dry.',{shot:'kerdon',feel:'sad'}],
]},

// ==== between them ====
'loaf':{who:['baker','lykos'],beats:[
  ['baker','You’re off the ships, aren’t you?',{shot:'two'}],
  ['lykos','How do you know?'],
  ['baker','You’re standing as if the ground was going to move. Here, take this.',{shot:'baker'}],
  ['lykos','How much is it?'],
  ['baker','Eat it while it’s hot.',{shot:'baker'}],
  {pause:2,shot:'two',say:'He holds out the coin. She has become very busy with the other loaves.'},
]},
'dry-ship':{who:['shipwatch','lykos'],beats:[
  ['shipwatch','Don’t lean on her, please. Everybody leans on her.',{shot:'two'}],
  ['lykos','Is she a real one? Does she leak?',{shot:'lykos'}],
  ['shipwatch','How would I know? She’s never been in the water. She’s got wheels. Not on the rope either, please.',{shot:'shipwatch'}],
  {pause:3.4,shot:'shipwatch',say:'Lykos looks at the planks, low down, where the water would be. They are dry. They have always been dry.'},
  ['lykos','I saw her in the procession once. She had the goddess’s new robe up for a sail. I only saw the top half, I was holding a door for somebody.',{shot:'lykos'}],
  ['shipwatch','That’s more than I’ve seen. I was underneath with the grease.',{shot:'shipwatch'}],
  ['shipwatch','One day in four years they pull her up the street with that robe on, and everybody cheers. The rest of the time it’s me, and other people’s boys climbing on her.'],
  {choose:'dryship',options:[
    {say:'I rowed a real one. She did leak.',value:'rowed',then:[
      ['shipwatch','Which one was that?'],
      ['lykos','The Halkyone.',{shot:'lykos'}],
      {pause:2.6,shot:'shipwatch'},
      ['shipwatch','Go on, then. You can lean on her.']]},
    {say:'We were short of ships. They could have sent this one.',value:'sent',then:[
      ['shipwatch','They came and looked at her! This summer, when they were scraping up every hull there was.'],
      ['shipwatch','They looked at the wheels, and then they looked at the oars, and not one of them laughed. I really thought they’d take her.',{shot:'shipwatch'}]]},
    {say:'Can I see the wheels?',value:'nothing',then:[
      ['shipwatch','The wheels? Come round this side! I greased them this morning. Mind your head, please.',{feel:'warm'}],
      {pause:3,shot:'shipwatch',say:'He is on his knees already, holding up the cloth. The eye on the bow looks over both of them, at the hill.'}]},
  ]},
]},
'last-torch':{who:['runner','lykos'],beats:[
  ['runner','Is there anybody coming?',{shot:'two'}],
  ['lykos','No. Who are you hiding from?'],
  ['runner','If there’s nobody coming then I’m not hiding. I’m standing under a tree.',{shot:'runner'}],
  ['runner','I ran with the torch, at the festival, and I came in last. You must have heard about it. Everybody has.'],
  ['lykos','I was at sea.',{shot:'lykos'}],
  ['runner','When you’re last they stand on both sides of the gate and slap you as you go through. With the flat hand. It’s supposed to be funny. One of them was my uncle.',{shot:'runner'}],
  ['lykos','Did it go out? The torch?',{shot:'lykos'}],
  ['runner','No.',{shot:'runner'}],
  {choose:'torch',options:[
    {say:'Then you brought it in.',value:'in',then:[['runner','I was last.'],['lykos','But it was still burning.',{shot:'lykos'}],{pause:2.2,shot:'runner'}]},
    {say:'Do they still slap you?',value:'still',then:[['runner','No. Now they’re nice about it.'],['runner','I liked the slapping better.']]},
    {say:'(Stand under the tree with him.)',value:'stand',then:[{pause:3.2,shot:'wide',say:'It is cool here. Water is running somewhere in the grass. Far off, somebody is counting laps.'}]},
  ]},
  ['runner','I come out here early now, before it gets hot, and run on my own. I’m getting quite fast. Shall I show you? Say when.',{shot:'two'}],
  ['lykos','When.'],
]},
'bench':{who:['bencher','lykos'],beats:[
  {pause:2.4,shot:'wide',say:'There is room for two. The man looks at the space, and then at Lykos.'},
  ['bencher','You’re one of these new Plataians, I suppose. One battle, and they make citizens of you.',{shot:'bencher'}],
  ['bencher','My father stood at Marathon, with a shield he’d paid for himself. That’s what a citizen was. I’m not saying you didn’t row.'],
  {choose:'bench',options:[
    {say:'And did he come home, your father?',value:'answer',then:[
      {pause:2.8,shot:'bencher'},
      ['bencher','Yes.'],
      ['bencher','Yes, he did. He came home.']]},
    {say:'That was your father. What did you do?',value:'silent',then:[
      {pause:2.4,shot:'two',say:'The man takes his stick and goes. Halfway across the square he turns round to say something, and cannot think of it.'}]}]},
]},

// ==== the end of the second act ====
'the-word':{who:['mikon','lykos'],beats:[
  ['mikon','Everybody knows about you now!',{shot:'mikon'}],
  ['lykos','Knows what?',{shot:'two'}],
  ['mikon','That a man came home on a meal tub. The barber was telling people it was a wine jar, so I put him right.'],
  ['lykos','You told the barber? What did you tell him?',{shot:'lykos'}],
  ['mikon','Only that it was a tub. And what the drowned men said. And that I know you.',{shot:'mikon'}],
  ['lykos','I told you that. I didn’t tell the barber.',{shot:'lykos'}],
  ['mikon','He gave me a fig for it!',{shot:'mikon'}],
  ['mikon','And there are two men waiting for you at Myrto’s. They’ve got good cloaks on. They wiped their feet!'],
  ['lykos','What do they want?'],
  ['mikon','They want to help you keep it. The promise. Come on, they’ve been waiting since noon!'],
]},
// ==== Act 3. What the sea said ====
'cloaks':{who:['cloak-1','lykos','cloak-2'],beats:[
  ['cloak-1','You’re the man who came home on the meal tub.',{shot:'two'}],
  ['lykos','I’m carrying clay. It’s heavy.',{shot:'lykos'}],
  ['cloak-1','Then we’ll be brief. We have a friend who commanded one of the ships that were sent to fetch you.',{shot:'cloak-1'}],
  ['lykos','Nobody fetched me.',{shot:'lykos'}],
  ['cloak-1','No. And he’d like the city to know why not.',{shot:'over'}],
  ['cloak-2','We hear you made a promise, to the men who were in the water with you.',{shot:'cloak-2'}],
  ['lykos','Who told you that?'],
  ['cloak-2','A boy. He’s very proud of you.'],
  ['cloak-1','They asked you to tell the city that the generals left them there. We wouldn’t want you to say anything that isn’t true. Only that.',{shot:'cloak-1'}],
  {choose:'cloaks',options:[
    {say:'What do I get for it?',value:'price',then:[
      ['cloak-1','Nothing. Be glad of that. If we paid you, who’d believe you?']]},
    {say:'Who would I have to say it to?',value:'where',then:[
      ['cloak-1','To everybody, on the hill, when the Assembly meets. The herald asks who wishes to speak. Any citizen may answer.']]},
    {say:'I’ve got work to do. You’re standing in it.',value:'silent',then:[
      ['cloak-1','Forgive us. It’s only that there are a great many widows in this city, and one of them is bound to hear that you know something and won’t say it.']]}]},
  {pause:3,shot:'wide',say:'They step round the wet pots, and touch nothing.'},
]},
'after-cloaks':{who:['myrto','lykos'],beats:[
  ['myrto','They were very polite.',{shot:'two'}],
  ['lykos','They asked for me by name.'],
  ['myrto','So did the clay men, the first time.',{shot:'myrto'}],
  ['lykos','Nobody’s ever come to a house and asked for me. Not for me.',{shot:'lykos'}],
  ['myrto','And you liked it.'],
  ['lykos','Yes.',{feel:'sorry'}],
  ['myrto','Of course you did. That’s what they came in their good cloaks for. What do they want?',{shot:'myrto'}],
  ['lykos','They want me to get up on the hill and say it was the generals.',{shot:'lykos'}],
  ['myrto','And if the city believes you, it’ll put those generals to death. Did they mention that?'],
  ['lykos','No.'],
  ['myrto','No. And don’t you ask me whether I’d mind. Yesterday I’d have done it myself, with the kiln rake.',{shot:'myrto',feel:'stern'}],
  ['myrto','There was another one here before them, all by himself. He looked as if he hadn’t slept since the spring. He’s at the Painted Stoa, and please would you come. He said please twice.',{shot:'two'}],
]},
'friend':{who:['friend','lykos'],beats:[
  {pause:3,shot:'wide',say:'He is standing in front of the painting of Marathon, and not looking at it.'},
  ['friend','Lykos? Thank you for coming. I was afraid the other two would get to you first.',{shot:'friend',feel:'tired'}],
  ['lykos','They did. Whose friend are you?',{shot:'two'}],
  ['friend','I’m a cousin of one of the eight generals. It doesn’t matter which. They’ve all got cousins, and we’re all running about.'],
  ['friend','I’m not going to tell you they’re good men. Mine owes me money. But if the city decides they left you there, it’ll put them to death.',{shot:'friend'}],
  ['lykos','Somebody left us there.',{shot:'lykos'}],
  ['friend','They sent forty-seven ships to pick you up. Forty-seven! And one of the men they put in charge of those was Theramenes. He was told to get you out of the water, and he didn’t.',{shot:'over'}],
  ['friend','He says it was the storm, and it may have been. But if it wasn’t the storm, then it was him, or it was the generals. So he’s going round telling people it was the generals. Those two in the good cloaks are friends of his.',{shot:'friend'}],
  ['friend','One of the eight lost his own ship that night, did you know that? He was nearly drowned himself! Somebody had to come and save him. And now he’s to die for not saving the others.'],
  {pause:3,shot:'lykos'},
  ['lykos','Which one was that?',{shot:'lykos'}],
  ['friend','They won’t say. I think he’s ashamed of it. Why?',{shot:'friend'}],
  ['lykos','No reason.',{shot:'lykos'}],
  {choose:'friend',options:[
    {say:'The men in the water said it was the generals.',value:'men',then:[
      ['friend','Could they see that, from where they were?']]},
    {say:'They were dying when they said it.',value:'dying',then:[
      ['friend','It’s a terrible thing to have to ask about. I’m still asking.']]},
    {say:'Forty-seven ships, and I didn’t see one!',value:'silent',then:[
      ['friend','In your place I’d be shouting too. I only want you to shout at the right man.']]}]},
  ['friend','There are four people in the city who saw a piece of it. Start with the pilot, he’s over there by the altar. He doesn’t want to talk about it, so be patient with him.',{shot:'friend'}],
  ['friend','And then ask the others. All four of them, please. Not just the one you like best.',{shot:'two'}],
]},
'pilot':{who:['eukles','lykos'],beats:[
  ['eukles','I steered one of them, yes. What do you want to know?',{shot:'two'}],
  ['lykos','Could they have come?',{shot:'lykos'}],
  ['eukles','When?',{shot:'eukles'}],
  ['lykos','After the fighting.'],
  ['eukles','Straight after it, yes. Light wind, off the land, and the sea as flat as a dish. Once it went round to the north, no. You couldn’t have stood on a deck in that.'],
  ['lykos','How long was it, in between?',{shot:'lykos'}],
  ['eukles','Long enough to eat.',{shot:'eukles'}],
  {pause:3.8,shot:'two'},
  ['eukles','We ate.',{shot:'eukles',feel:'sad'}],
]},
'samian':{who:['samian','lykos'],beats:[
  ['samian','You want to hear about the beach? Sit down, sit down! I tell it every night. I was there when the generals were deciding what to do. I was as close as that column.',{shot:'two'}],
  ['samian','All eight of them, in a ring. They’ve just won the biggest sea battle anybody’s ever seen, and they’re going at each other like fishwives!',{shot:'samian'}],
  ['lykos','What did they say?',{shot:'lykos'}],
  ['samian','They all said it at once, so I couldn’t tell you. But one of them kept pointing at the wrecks, and one kept pointing the other way, to Mytilene, where the rest of the Spartans were.',{shot:'samian'}],
  ['lykos','And in the end?'],
  ['samian','They did a bit of both. Forty-seven ships to the wrecks, and all the others to Mytilene. Then the wind got up, and that was that.'],
  ['lykos','So they didn’t want to go out for us.',{shot:'lykos'}],
  ['samian','That’s what I think! But I didn’t hear it, mind. I saw eight men, and two hands pointing.',{shot:'over'}],
  ['samian','You should have been there.',{shot:'samian'}],
  ['lykos','I was in the water.',{shot:'lykos'}],
  ['samian','Oh, then you’ll have missed the best of it!',{shot:'samian'}],
]},
'oarsman':{who:['manes','lykos'],beats:[
  ['manes','Am I in your way? I can get up.',{shot:'two'}],
  ['lykos','No. Stay there.'],
  ['manes','Which bench were you?'],
  ['lykos','Middle. Left side.'],
  ['manes','I’m top bench. Right side.',{shot:'manes'}],
  ['manes','You were in the water, then.',{shot:'two'}],
  ['lykos','Yes.',{shot:'lykos'}],
  {pause:3,shot:'manes'},
  ['manes','We were one of the ships they sent for you.'],
  {pause:4,shot:'lykos'},
  ['manes','We got as far as the point. Then a sea came in over the side and filled her to the benches. The captain said, go on.',{shot:'manes'}],
  ['manes','And we stopped rowing.',{shot:'two'}],
  ['lykos','Who said to stop?'],
  ['manes','Nobody. That’s what I keep telling people. There’s a hundred and seventy of you, and nobody says a word, and you feel it in the oar.',{shot:'manes'}],
  {choose:'manes',options:[
    {say:'I’d have stopped too.',value:'too',then:[
      {pause:2.4,shot:'manes'},
      ['manes','Would you?'],
      ['lykos','I don’t know.',{shot:'lykos'}]]},
    {say:'We were calling out to you. For a long time.',value:'called',then:[
      {pause:3.4,shot:'manes'},
      ['manes','I know.']]},
    {say:'(Say nothing.)',value:'silent',then:[
      {pause:3,shot:'two'},
      ['manes','You can hit me, if you want. I’d rather you did.',{feel:'sad'}]]}]},
]},
'sister':{who:['nikarete','lykos'],beats:[
  ['nikarete','My brother came home. And I’m not going to say sorry for it, so if that’s what you’ve come about, you can go away again.',{shot:'two'}],
  ['lykos','It isn’t. I want to know how he got out.',{shot:'lykos'}],
  ['nikarete','A boat picked him up. And it was only a little one, from the island, with a lamp in it.',{shot:'nikarete'}],
  {pause:3.4,shot:'lykos'},
  ['lykos','A lamp.'],
  ['nikarete','And there was a big man in it already. Somebody important, he had a ring on, and they all called him sir. And he kept telling them to go back, because there were more people out there.',{shot:'nikarete'}],
  {pause:4,shot:'lykos'},
  ['nikarete','What is it?',{shot:'over'}],
  ['lykos','Did they go back?',{shot:'lykos'}],
  ['nikarete','He’d fallen asleep by then. He only knows what they told him, and I only know what he told me.',{shot:'nikarete'}],
  ['nikarete','And you’ve gone white.',{shot:'two'}],
  ['lykos','It’s the sun.',{shot:'lykos'}],
  ['nikarete','Then hold this for me. It’ll give you something to do. And be careful, it’s full.',{shot:'two'}],
]},
'in-black':{who:['black-1','lykos'],beats:[
  {pause:3,shot:'wide',say:'People in black. They are standing where the Council will have to pass them.'},
  ['black-1','It’s my son I’m here for. He was on the Thetis.',{shot:'black-1'}],
  ['black-1','They said, if we all stand here together, somebody will have to look at us.'],
  ['lykos','Who said that?',{shot:'lykos'}],
  ['black-1','A gentleman. He gave me the cloak as well. Mine’s brown.',{shot:'black-1'}],
  ['black-1','That man at the end has a lovely voice. He cries better than any of us. I asked him which ship his was on.',{shot:'two'}],
  ['lykos','What did he say?'],
  ['black-1','He asked me which one I’d said.',{shot:'black-1'}],
]},
'hired':{who:['hired','lykos','cloak-2'],beats:[
  {pause:3.4,shot:'wide',say:'Three obols, counted into his hand. The man who counts them has a good cloak, and does not stay.'},
  ['hired','Two. Three. Yesterday he was one short.',{shot:'two'}],
  ['lykos','Who did you lose?',{shot:'lykos'}],
  ['hired','My brother.',{shot:'hired'}],
  ['lykos','Which ship was he on?'],
  {pause:3,shot:'hired'},
  ['hired','He wasn’t on a ship. He was at Syracuse. It’s seven years ago.'],
  ['hired','A man who’d got out of the quarries came and told us. That was all we ever had. The city didn’t hold a day for them. There were too many, and people didn’t like to talk about it.',{shot:'hired'}],
  ['hired','There’s a way of doing it, you know. You let the breath catch, and then you don’t fight it. I’ve never needed that. They say cry, and I think of him.',{shot:'over'}],
  {choose:'hired',options:[
    {say:'My friends are dead. And you get three obols for them!',value:'expose',then:[
      {pause:3.4,shot:'two',say:'The man holds out the three obols. Lykos does not take them. After a while the man puts them away.'}]},
    {say:'What was his name?',value:'name',then:[
      {pause:3.4,shot:'hired'},
      ['hired','Euphron.',{feel:'sad'}]]},
    {say:'Three obols. I got that for a day’s rowing.',value:'leave',then:[
      ['hired','Then you know how far it goes.',{shot:'hired'}],
      ['hired','I’ve got to give the cloak back. Good night.']]}]},
]},
'sherds':{who:['mikon','lykos'],beats:[
  ['mikon','Can you write?',{shot:'two'}],
  ['lykos','No.'],
  ['mikon','Nor can I. But I can draw.',{shot:'mikon'}],
  {pause:2.8,shot:'wide',say:'He has a lapful of Myrto’s broken pots. He scratches a picture on each piece.'},
  ['mikon','That’s you on the tub. It’s the best one. It can go here, with the things you saw.',{shot:'mikon'}],
  ['lykos','But you drew it, and you didn’t see it.',{shot:'lykos'}],
  ['mikon','I know all about it!'],
  ['lykos','You know because I told you. That’s a different row. Put it over there.',{shot:'two'}],
  ['mikon','That isn’t fair. All right. And this is the generals, these are their helmets, going away and leaving you. That goes here. You did see that.',{shot:'mikon'}],
  {pause:3.4,shot:'lykos'},
  ['lykos','Give me that one. I’ll do this myself.',{shot:'lykos'}],
]},
'sherds-after':{who:['mikon','lykos'],beats:[
  ['mikon','That row’s got very short. The one with what you saw.',{shot:'two'}],
  ['lykos','I’ve been telling people that the generals left us there. I never saw who it was. Sosias said it, and I believed him.',{shot:'lykos'}],
  {pause:3.4,shot:'mikon'},
  ['mikon','So did you tell a lie?',{feel:'afraid'}],
  ['lykos','No. I believed it.',{shot:'two',feel:'sad'}],
  ['mikon','What are you going to tell them on the hill, then?'],
  ['lykos','I don’t know. Go to sleep.'],
]},

// ==== Act 4. The presidents ====
'singing':{who:['mikon','lykos'],beats:[
  {pause:3.6,shot:'wide',say:'There is singing in the houses. In one of them somebody is cutting a boy’s hair, and the boy minds.'},
  ['mikon','They’re putting the children in tonight. Into the brotherhoods.',{shot:'two'}],
  ['lykos','I know. They used to hire me to bring the sheep.'],
  ['mikon','Did you get any?',{shot:'mikon'}],
  ['lykos','No.'],
  ['mikon','You can smell it right down to the gate. All you need is a father. He stands up and says, this one’s mine, and they write it down, and then you get meat. As much as you want!',{shot:'mikon'}],
  ['mikon','Are you written down anywhere?'],
  ['lykos','With the Plataians. I’ve never been to Plataia.',{shot:'lykos'}],
  ['mikon','Is there meat?',{shot:'mikon'}],
  ['lykos','No.'],
  {pause:2.6,shot:'lykos'},
  ['lykos','I’d like the other part, though. Somebody standing up in front of people and saying, that one’s ours. They used to say it about me all the time. It wasn’t the same.',{shot:'lykos',feel:'sad'}],
  {pause:2.4,shot:'mikon'},
  ['mikon','Can I be your cousin? I’ve already said I am. At the gate.',{shot:'mikon',feel:'afraid'}],
  {choose:'cousin',options:[
    {say:'What does a cousin do?',value:'what',then:[
      ['mikon','Nothing. He only has to say you’re his.',{shot:'mikon'}],
      ['lykos','Is that all?'],
      ['mikon','Really they swear it on a sheep. But we haven’t got a sheep.',{feel:'wry'}],
      {pause:2,shot:'lykos'},
      ['lykos','You’re mine, then.',{shot:'two',feel:'warm'}]]},
    {say:'You’re my cousin.',value:'yes',then:[
      {pause:2.6,shot:'mikon'},
      ['mikon','You have to say it in front of somebody, or it doesn’t count.',{feel:'warm'}],
      {pause:2.6,shot:'wide',say:'He says it again, louder. In the nearest house they stop singing to listen.'}]},
    {say:'I’ve got nobody to swear it to.',value:'nobody',then:[
      ['mikon','Swear it to me. I’m somebody.',{shot:'mikon',feel:'stern'}],
      {pause:2.4,shot:'lykos'},
      ['lykos','You’re my cousin.',{shot:'two',feel:'warm'}]]}]},
  ['mikon','One of those men in the cloaks was here again. He says it’s tomorrow, on the hill, and they hope you sleep well.',{shot:'mikon'}],
  {if:{cloaks:'price'},then:[['mikon','And there’s still no money in it. He said you’d want to know.']]},
  ['lykos','What does Myrto say?',{shot:'lykos'}],
  ['mikon','She says you’re not to go. She says killing some generals won’t bring him back. And then she said, but he did promise. And then she burnt the lentils.',{shot:'mikon'}],
  ['mikon','Do you want to?'],
  ['lykos','I want it to be the day after tomorrow.',{shot:'lykos'}],
  ['lykos','I don’t even know how it’s done. Do you just get up?',{shot:'two'}],
  ['mikon','I don’t know, I’m nine! Ask the ones who run it. They’re in the Round House, down there, where the light is.'],
]},
'round-house':{who:['server','lykos'],beats:[
  ['server','If you’re one of the fifty, you’re late, and it’s lentils. If you’re not, there aren’t any.',{shot:'two'}],
  ['lykos','I only want to ask something.'],
  ['server','Quietly, then. It’s their month to run the Assembly, and they’ve hardly touched their food.',{shot:'server'}],
  ['lykos','I may have to speak tomorrow. I don’t know how it’s done.',{shot:'lykos'}],
  ['server','You go up the hill. The herald asks who wishes to speak. You walk to the front, and you speak. And eat something first.',{shot:'server'}],
  ['lykos','And anybody can?'],
  ['server','Any citizen. Are you one?'],
  ['lykos','They’re still arguing about that.',{shot:'lykos',feel:'tired'}],
  ['server','I’d go up before they’ve finished, then.',{shot:'over'}],
  ['server','You’ll have heard what the Council’s sending up? One vote, on all six of the generals who came home. If it goes against them, all six are dead.',{shot:'server'}],
  ['lykos','Can they do that? With one vote?',{shot:'lykos'}],
  ['server','He says they can’t. Him on the bench out there, with no shoes on. He’s one of the fifty too. Take him this bread, would you? He forgot it.',{shot:'server'}],
]},
'old-man':{who:['sokrates','lykos'],bench:'tholos',beats:[
  {pause:3.6,shot:'wide',say:'He has no shoes on, in October. He is not doing anything.'},
  ['sokrates','Ah, bread. Thank you. Sit down, if you like. It’s cooler out here.',{shot:'two'}],
  ['sokrates','I heard you asking. You may have to speak tomorrow.'],
  ['lykos','Are you going to tell me what to say, too?',{shot:'lykos',feel:'tired'}],
  ['sokrates','No, I’d be no help to you there.',{shot:'sokrates'}],
  ['lykos','That’s a pity. All my life there’s been somebody telling me what to do. Tonight I’d have liked it.',{shot:'lykos'}],
  ['sokrates','What did you see, that night? Was it dark?',{shot:'sokrates'}],
  ['lykos','Yes.',{shot:'lykos'}],
  ['sokrates','And in a storm like that, how far away can you still tell whose voice it is?',{shot:'sokrates'}],
  {pause:2.4,shot:'lykos'},
  ['lykos','Not as far as that wall.'],
  ['sokrates','Then who told them it was the generals?',{shot:'over'}],
  {pause:4.6,shot:'lykos'},
  ['lykos','Nobody told them. They were cold. You want it to be somebody.',{feel:'sad'}],
  {pause:3.2,shot:'wide',say:'Inside, somebody laughs. A dish is put down.'},
  {choose:'told',options:[
    {say:'There was another man on the plank with me.',value:'told',then:[]},
    {say:'There’s a bit I always leave out.',value:'left',then:[
      ['sokrates','Which bit?',{shot:'sokrates'}],
      ['lykos','There was another man on the plank with me.',{shot:'lykos'}]]},
    {say:'That’s all of it. I’ve told you everything.',value:'silent',then:[
      {pause:4,shot:'two',say:'The old man nods. He does not get up, and he does not say anything.'},
      ['lykos','No, I haven’t. There was another man on the plank with me.',{shot:'lykos'}]]}]},
  ['lykos','It was before I had the tub. A big man. He was holding on to the other end.',{shot:'lykos'}],['lykos','Then a boat came, with a lamp, and he told them to take us first.',{shot:'lykos'}],
  ['lykos','They took him. He told them to come back for us. I heard him say it.',{shot:'lykos',feel:'sad'}],
  ['sokrates','Who was he?',{shot:'sokrates'}],
  ['lykos','He said his ship was gone too. And they called him sir. There’s one of the generals who lost his ship that night.',{shot:'lykos'}],
  ['sokrates','And you think that was him.',{shot:'sokrates'}],
  ['lykos','I saw a ring. The rest I was told.',{shot:'lykos'}],
  {pause:2.4,shot:'two'},
  ['sokrates','Will you say that tomorrow?',{shot:'sokrates'}],
  ['lykos','It’ll sound as if I’m defending him.',{shot:'lykos',feel:'afraid'}],
  ['sokrates','But would it be true?',{shot:'over'}],
  ['lykos','Yes.',{shot:'lykos'}],
  {pause:3.4,shot:'wide',say:'Somebody calls him from the door. He takes a while to get up, and he takes the bread with him.'},
  ['sokrates','Get some sleep. Bring something to sit on, it’s all rock up there. Good night.',{shot:'sokrates'}],
]},

// ==== Act 5. The hill ====
'zea-hill':{who:['zea-woman','lykos'],names:{'zea-woman':'The woman from Zea'},beats:[
  {if:{zea:'truth'},then:[
    ['zea-woman','You’re the one who told me how long. Until dark, you said.',{shot:'zea-woman'}],
    ['lykos','You’re a long way from Zea.',{shot:'two'}],
    ['zea-woman','Forty stades. They don’t let women in. Can they stop me standing here?',{shot:'zea-woman'}],
    ['lykos','I don’t think so.'],
    ['zea-woman','Will you tell them? How long it was?',{shot:'over',feel:'stern'}]],
   else:[{if:{zea:'ship'},then:[
    ['zea-woman','The Thetis. Did you ask?',{shot:'zea-woman'}],
    ['lykos','I asked. I haven’t met anybody who saw her.',{shot:'lykos'}],
    ['zea-woman','How many men are there in there?',{shot:'zea-woman'}],
    ['lykos','Six thousand.'],
    ['zea-woman','Will you ask them?',{shot:'over',feel:'stern'}]],
   else:[
    ['zea-woman','You were thirty-nine. You said it was the wind, and you looked at your feet. Was it the wind?',{shot:'zea-woman'}],
    {pause:3.4,shot:'over'},
    ['lykos','Not at first.',{shot:'lykos'}],
    ['zea-woman','They won’t let me in there. Will you tell them that?',{shot:'zea-woman',feel:'stern'}]]}]},
]},
'make-room':{who:['neighbour','lykos','stick'],beats:[
  {pause:2.8,shot:'hill',stage:'low',say:'Every man on the hill seems to know where he sits.'},
  {if:{bench:'silent'},then:[['stick','Oh, no. Not you. Not here.',{shot:'stick',feel:'stern'}]],else:[['stick','Not here. This is for citizens.',{shot:'stick',feel:'stern'}]]},
  ['lykos','I am one. They wrote me down.',{shot:'lykos'}],
  ['stick','With the Plataians! My father stood at Marathon.',{shot:'stick'}],
  {if:{bench:'answer'},then:[['lykos','You told me about him. He came home.',{shot:'lykos'}],{pause:2,shot:'stick'}]},
  ['neighbour','This lad rowed! And what did you do all summer, count pigeons? By Herakles, move your stick or I’ll move it for you.',{shot:'neighbour'}],
  ['neighbour','You come and sit by me, it’s still warm, the fellow’s only just got up. I’m from Acharnai. Charcoal. It doesn’t come off, my wife’s given up, so don’t lean on me if that’s your good tunic.',{shot:'two',feel:'warm'}],
  {if:{rope:true},then:[['neighbour','And that’s the red off the rope, on your back. So they had to chase you! My brother-in-law’s got a whole cloak that colour.'],['lykos','I was walking slowly.',{shot:'lykos'}]]},
]},
'who-wishes':{who:['neighbour','lykos','herald'],place:'seat',beats:[
  ['neighbour','That’s them, down there. Six of them. There were eight, but two had the sense not to come home.',{shot:'generals'}],
  ['neighbour','I’ll tell you how it goes. The Council wants one vote on the lot of them. If that goes the wrong way they’re dead, by Herakles, all six, before my donkey’s had his supper.'],
  {pause:3.2,shot:'generals',say:'You cannot see their faces from here. One of them is a big man.'},
  ['lykos','The big one. What’s he called?',{shot:'lykos'}],
  ['neighbour','No idea, lad. Not from up here.',{shot:'two'}],
  ['lykos','I think he held the other end of my plank. He told the boat to go back for us.',{shot:'lykos'}],
  ['neighbour','Did he, by Herakles! Then somebody ought to tell them that.',{shot:'neighbour'}],
  {pause:2,shot:'platform',stage:'still'},
  ['herald','Who wishes to speak?',{shot:'platform'}],
  {pause:3.6,shot:'cloak-1',say:'In the third row a man in a good cloak has turned round. He is looking for somebody. So is the tired man, standing over by the wall.'},
  ['neighbour','It’s a long way down, that. Thirty years I’ve been coming up here, and I’ve never once gone down there. Go on, if you’re going. I’ll keep your place.',{shot:'two'}],
]},
// His own story in a stranger's mouth, if he stays where he is.
'word-for-word':{who:['stranger','lykos','neighbour'],partner:'neighbour',place:'seat',beats:[
  {set:{plank:'kept'}},
  {pause:3,shot:'platform',stage:'still',say:'Another man goes up. He is about the same age. He has even taken off his shoes.'},
  ['stranger','I came home on a meal tub.',{shot:'platform'}],
  {pause:3,shot:'lykos'},
  ['stranger','Men were drowning beside me. They said: if you get home, say it to the city. The generals left us there.',{shot:'platform'}],
  {pause:3.4,shot:'crowd',stage:'roar',say:'It is his own story. Even the pause is in the right place.'},
  ['neighbour','Do you know him? Was he on your ship?',{shot:'two'}],
  ['lykos','No.',{shot:'lykos'}],
  {pause:3.4,shot:'cloak-1',say:'The man in the good cloak does not look round again.'},
  ['lykos','But he knows me.',{shot:'lykos'}],
]},
'trial':{who:['neighbour','lykos','herald','sokrates','euryptolemos','menekles','diomedon'],place:'seat',beats:[
  {if:{said:'charge'},then:[['neighbour','That was well said. That’ll finish them, that will.',{shot:'two'}],['lykos','They said it. I only carried it.',{shot:'lykos'}]]},
  {if:{said:'all'},then:[['neighbour','I got the first part. Then they all started shouting, and a fat man stood up in front of me. Sit down, lad, you’re shaking.',{shot:'two'}]]},
  {pause:2,shot:'platform',stage:'low'},
  ['herald','The Council proposes one vote, on all six together. Two jars to each tribe, one for guilty, one for not guilty. If they are guilty, the penalty is death.',{shot:'platform'}],
  ['neighbour','All six at once? They can’t do that! Steal a cloak in this city and you get a trial of your own. That’s the law, everybody knows that’s the law!',{shot:'neighbour'}],
  {pause:4,shot:'hill',stage:'roar',say:'Somebody stands up and says so. “Then judge him along with them!” they shout, and he sits down again.'},
  ['neighbour','Now look at the benches there. Those are the fifty, the presidents. If they don’t put it to the vote, there’s no vote. And there’s some of them won’t do it!',{shot:'presidents'}],
  {pause:4.4,shot:'presidents',say:'The crowd has begun to shout the presidents’ names. “Judge them as well! All of them together!”'},
  {pause:4.6,shot:'presidents',hold:2,stage:'yield',say:'One gets up. Then the next. One by one they give way.'},
  {pause:4.6,shot:'sokrates',stage:'still',say:'One man stays sitting. He has no shoes on.'},
  ['lykos','I took him his bread last night.',{shot:'lykos'}],
  ['neighbour','Now this one’s on their side. Euryptolemos. He’s family to one of them, to young Perikles.',{shot:'platform',stage:'low'}],
  ['euryptolemos','Give each of them his own trial, and a whole day for it. If you’re right, you’ve lost six days.',{shot:'platform'}],
  {pause:2.6,shot:'crowd'},
  ['euryptolemos','If you’re wrong, you can’t have them back.',{shot:'platform'}],
  ['herald','Those who are for Euryptolemos, for six trials, put up your hands.',{shot:'platform'}],
  {choose:'hand1',options:[
    {say:'(Put up your hand, for six trials.)',value:'up',then:[{pause:1.1,shot:'lykos',stage:'hands1',clip:{lykos:'groundHand'}}]},
    {say:'(Keep your hands on your knees.)',value:'down',then:[{pause:1.4,shot:'lykos',stage:'hands1'}]}]},
  {pause:5.4,shot:'hands',hold:2.6,stage:'hands1'},
  {if:{hand1:'up'},then:[{pause:3,hold:1.4,shot:'beside',clip:{lykos:'groundHand'}}]},
  ['herald','It is for Euryptolemos. A trial for each of them.',{shot:'platform',stage:'low'}],
  {pause:3.8,shot:'lykos',clip:{lykos:'ground'},say:'He finds that he has been holding his breath.'},
  ['menekles','I object! I’ll take my oath on it.',{shot:'platform'}],
  ['lykos','What’s he doing? It’s decided!',{shot:'lykos'}],
  ['neighbour','That’s Menekles, I don’t know him. He’s swearing it’s against the law, what we’ve just voted. And once a man’s sworn that, it doesn’t count. We’ve got to do it all again!',{shot:'two'}],
  {pause:3.6,shot:'crowd',stage:'low',say:'All over the hill there are men in good cloaks on their feet, leaning over, talking along the rows.'},
  ['herald','There is an objection, on oath. We vote again. Those who are for Euryptolemos. Hands.',{shot:'platform'}],
  {choose:'hand2',options:[
    {say:'(Put up your hand, for six trials.)',value:'up',then:[{pause:1.1,shot:'lykos',stage:'hands2',clip:{lykos:'groundHand'}}]},
    {say:'(Keep your hands on your knees.)',value:'down',then:[{pause:1.4,shot:'lykos',stage:'hands2'}]}]},
  {pause:5.8,shot:'hands',hold:2.6,stage:'hands2',say:'In front of them a man puts up his hand, looks along the row, and takes it down again. He is not the only one.'},
  ['herald','It is for the Council. One vote, for all six.',{shot:'platform',stage:'still'}],
  {if:{plank:'said'},then:[
    ['lykos','I told them! I stood down there and I told them he sent the boat back! What did they think I was talking about?',{shot:'lykos',feel:'stern'}],
    {pause:3,shot:'crowd',say:'It is loud, and it is angry. Three rows turn round to look at him.'},
    ['neighbour','I heard you, lad. I’ve only got the one pebble.',{shot:'two'}]],
   else:[
    ['lykos','One of those men told the boat to come back for us! He’s down there! He told them to come back!',{shot:'lykos',feel:'stern'}],
    {pause:3,shot:'crowd',say:'It is loud, and it is angry. Three rows turn round to look at him.'},
    ['neighbour','That wanted saying down there, lad. While they were still asking.',{shot:'two'}]]},
  {pause:4,shot:'hill',clip:{lykos:'ground'},stage:'low',say:'The jars go round, tribe by tribe. They stand well apart, and everybody can see which one a man goes to.'},
  ['neighbour','Here they come. The first jar’s guilty, the second’s not guilty. Don’t get them mixed up.',{shot:'neighbour'}],
  {choose:'jar',options:[
    {say:'(Put your pebble in the second jar: not guilty.)',value:'free',then:[{pause:3,shot:'lykos',say:'He can hear it fall. There are not many in there.'}]},
    {say:'(Put your pebble in the first jar: guilty.)',value:'guilty',then:[{pause:3,shot:'lykos',say:'It falls on a great many others. Behind him somebody says, “That’s right.”'}]},
    {say:'(Keep the pebble in your hand.)',value:'kept',then:[{pause:3,shot:'lykos',say:'He walks past both of them with his hand shut. The man at the jars has already looked at the next in the row.'}]}]},
  {pause:4.4,shot:'hill',stage:'low',say:'While they count, the sun moves off the platform.'},
  ['herald','Guilty. Perikles. Diomedon. Lysias. Aristokrates. Thrasyllos. Erasinides.',{shot:'platform',stage:'still'}],
  ['lykos','Which of those is the big one?',{shot:'lykos'}],
  ['neighbour','I couldn’t tell you.',{shot:'two'}],
  {pause:4.4,shot:'generals',stage:'leave',say:'They are led off. One of them stops, and asks if he may speak.'},
  {pause:4,shot:'far',stage:'silent',say:'The hill is quiet. It has not been quiet all day.'},
  ['diomedon','I hope it turns out well for you, what you’ve decided.',{shot:'far'}],
  ['diomedon','Before the battle we made vows. To Zeus, to Apollo, to the goddesses under the rock.',{shot:'far'}],
  ['diomedon','They gave us what we asked for. Now we can’t pay them.',{shot:'far'}],
  ['diomedon','Will you see to it for us?',{shot:'far'}],
  {pause:7,shot:'far',stage:'gone'},
  {pause:3.4,shot:'lykos'},
]},
// A thing that nobody asks for.
'vow':{who:['lykos','passer'],altar:true,beats:[
  {pause:6.5,shot:'altar',clip:{lykos:'libate'},say:'There is still wine in the jug. He pours it out for Zeus, slowly, all of it, as he has seen it done.'},
  {pause:3,shot:'altar',clip:{lykos:'idle'}},
  ['passer','Is that for them? What Diomedon asked?',{shot:'passer'}],
  ['lykos','Somebody had to.',{shot:'lykos'}],
  ['passer','Mine still owes me forty drachmas. I’ve been standing here trying to be angry about it.',{shot:'passer',feel:'sad'}],
  {pause:3,shot:'altar'},
  ['passer','Did you ask them? All four?'],
  ['lykos','Yes.',{shot:'lykos'}],
  ['passer','Thank you. I’ve got to go and tell his mother.',{shot:'passer'}],
  {pause:3.4,shot:'altar'},
]},

// ==== Epilogue. The empty bier ====
'mikon-told':{who:['mikon','lykos'],beats:[
  {if:{said:['all','charge']},then:[
    ['mikon','I heard you! I could hear you right outside the wall!',{shot:'mikon'}],
    ['mikon','And when you got to the tub, all the people round me said it as well. A meal tub, a meal tub! They knew it already!'],
    ['lykos','Yes. I noticed.',{shot:'lykos'}]],
   else:[
    ['mikon','That wasn’t you! I was listening outside the wall. The one who said about the tub, that wasn’t your voice!',{shot:'mikon'}],
    ['lykos','No. I’d never seen him before.',{shot:'lykos'}],
    ['mikon','He said all of it! He even said it the way you say it!',{shot:'mikon'}]]},
  ['mikon','How did they know?'],
  {pause:3.4,shot:'mikon'},
  ['mikon','I told the barber.',{shot:'mikon',feel:'sad'}],
  {choose:'boast',options:[
    {say:'You told everybody! You can’t keep your mouth shut, can you?',value:'angry',then:[
      {pause:3,shot:'two',say:'Mikon shuts it.'},
      ['lykos','Are you hungry?',{shot:'lykos',feel:'sorry'}],
      {pause:3,shot:'mikon',say:'He shakes his head. He has never done that before.'}]},
    {say:'It wasn’t yours to tell.',value:'mine',then:[
      ['mikon','I know. I haven’t got one of my own.',{shot:'mikon'}],
      ['lykos','You’ve got one now. Come on, let’s find something to eat.',{shot:'two'}]]},
    {say:'It’s a good story. I’d have told somebody too.',value:'kind',then:[
      ['mikon','I won’t tell this one. About today.',{shot:'mikon'}],
      ['lykos','No. Come on, let’s find something to eat.',{shot:'two'}]]}]},
]},
'beside':{who:['myrto','lykos','mikon'],beats:[
  {pause:3.4,shot:'wide',say:'Ten chests of cypress, one for every tribe. And one bier with nothing on it but a good cloth.'},
  ['myrto','They’ve left that one empty.',{shot:'myrto'}],
  ['lykos','That’s for the ones they didn’t find.',{shot:'two'}],
  {pause:3,shot:'myrto'},
  ['myrto','Then that’s his.',{shot:'myrto',feel:'sad'}],
  ['mikon','It’s for all of them. Look how wide it is.',{shot:'mikon'}],
  ['myrto','I’ve brought him the pot that cracked. It’s no use for anything else.',{shot:'myrto'}],
  {if:{boast:'angry'},then:[['mikon','I went to the barber’s. I didn’t tell him anything. I only asked him something.',{shot:'mikon',feel:'afraid'}]]},
  ['mikon','The barber says he put his pebble in for the generals. So does the olive man. I’ve asked the whole street, and they all did. So who didn’t?',{shot:'mikon'}],
  {if:{jar:'free'},then:[['lykos','I put mine in for them. It was nearly empty, that jar.',{shot:'lykos'}]],
   else:[{if:{jar:'guilty'},then:[
     ['lykos','I didn’t. Mine went in with the guilty ones.',{shot:'lykos'}],
     ['mikon','For all six?',{shot:'mikon'}],
     ['lykos','You couldn’t do it for five.',{shot:'lykos',feel:'sorry'}]],
    else:[{if:{jar:'kept'},then:[
      ['lykos','I’ve still got mine.',{shot:'lykos'}],
      {pause:2.4,shot:'two',say:'He opens his hand. It is a small pebble, and rather flat.'},
      ['myrto','That’s no good to anybody now. Put it away.',{shot:'myrto'}]],
     else:[['lykos','I didn’t. I kept my hands on my knees.',{shot:'lykos'}]]}]}]},
  {if:{plank:'said'},then:[
    ['myrto','And the big one, who held your plank? They say you told them about him.',{shot:'myrto'}],
    ['lykos','They were shouting by then.',{shot:'lykos'}]],
   else:[
    ['lykos','One of them held the other end of my plank. He sent the boat back for us. I only said so when it was over.',{shot:'lykos'}]]},
  ['myrto','What was he called?',{shot:'myrto'}],
  ['lykos','I don’t know. They read out six names.',{shot:'lykos'}],
  {pause:3,shot:'myrto'},
  ['myrto','Then the pot can be for the two of them. Come on, we’re holding people up.',{shot:'myrto',feel:'warm'}],
]},
'beside-pamphilos':{who:['pamphilos','lykos'],beats:[
  ['pamphilos','I thought that the horse should walk behind it. I bought him for the boy, after all.',{shot:'two'}],
  {pause:2.4,shot:'lykos',say:'Korax stands with his nose against the old man’s shoulder.'},
  ['pamphilos','He has not bitten anybody today. I asked him to behave.',{shot:'pamphilos'}],
  ['pamphilos','You will come tomorrow, as usual? I should not like it to stop.',{shot:'two',feel:'warm'}],
]},
'beside-philinna':{who:['philinna','lykos'],beats:[
  ['philinna','I’ve shut the table. That’s the first time in nineteen years.',{shot:'philinna'}],
  ['philinna','There’s a ribbon on the bier. On the far side, underneath. Don’t look at it! They’ll have it off.',{shot:'two',feel:'wry'}],
  ['lykos','In a bow?',{shot:'lykos'}],
  ['philinna','In a bow.',{shot:'philinna',feel:'sad'}],
]},
'beside-zea':{who:['zea-woman','lykos'],names:{'zea-woman':'The woman from Zea'},beats:[
  ['zea-woman','He’s on the stone. The Thetis, and then him. Somebody read it to me.',{shot:'zea-woman'}],
  ['zea-woman','There’s a name above his, and a name below. Did you know them?',{shot:'two'}],
  ['lykos','No.'],
  ['zea-woman','He’ll have sat between them all summer. Who were they?',{shot:'zea-woman',feel:'sad'}],
]},
'one-name':{who:['kerdon','lykos'],beats:[
  ['kerdon','Simias says you asked who carves the names. Friend of mine. He’s gone to eat. He’ll be a good long while eating.',{shot:'two'}],
  ['kerdon','Room at the bottom, look. What was his father called?',{shot:'kerdon'}],
  ['lykos','He never said.',{shot:'lykos'}],
  ['kerdon','Just the one, then. Good stone, this. I’ll go a hair too deep.',{shot:'kerdon',feel:'warm'}],
  {pause:5.5,shot:'wide',clip:{kerdon:'chisel'}},
]},
'last-door':{who:['myrto','lykos'],beats:[
  {pause:3,shot:'myrto',say:'It opens without a sound.'},
  ['lykos','Somebody’s mended the hinge.',{shot:'lykos'}],
  ['myrto','I did. All that shouting, and it took as long as boiling an egg.',{shot:'myrto'}],
  {pause:3.4,shot:'two'},
  ['myrto','You knocked.',{shot:'myrto',feel:'warm'}],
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
  {id:'dark',row:'saw',draw:'eye',text:'It was dark',say:'I couldn’t see who left us. It was dark. They couldn’t see either.',then:[{pause:3,shot:'crowd',stage:'low',say:'Somebody shouts: “Then what are you doing up there?”'}]},
  {id:'big',row:'saw',draw:'plank',text:'The man on the plank',say:'There was a big man on my plank. A boat took him, and he told them to come back for us. I heard him. I think he’s one of those six.',then:[{set:{plank:'said'}},{pause:3.2,shot:'generals',stage:'low',say:'Down by the wall, one of the six has lifted his head.'}]},
  {id:'wind',row:'saw',draw:'wind',text:'The wind came afterwards',say:'There was a wind, but it came after the fighting. I was in it.',then:[{pause:2.8,shot:'crowd',stage:'low',say:'They have heard about the wind.'}]},
  {id:'ate',row:'told',draw:'dish',text:'Eukles: they ate',say:'A pilot told me there was time before the wind got up. They ate.',then:[{pause:3,shot:'crowd',stage:'roar',say:'That goes up the hill from row to row.'}]},
  {id:'hands',row:'told',draw:'hands',text:'Dexion: they pointed two ways',say:'A man from Samos saw the eight of them on the beach, pointing two ways. I wasn’t there.',then:[{pause:3,shot:'generals',stage:'low',say:'Heads turn towards the six.'}]},
  {id:'stopped',row:'told',draw:'oar',text:'Dromon: the rowers stopped',say:'Forty-seven ships were sent for us. One of the rowers told me they stopped.',then:[{pause:3.2,shot:'cloak-1',stage:'low',say:'In the third row a man in a good cloak has stopped smiling.'}]},
  {id:'lamp',row:'told',draw:'lamp',text:'Aristylla: a boat with a lamp',say:'I’ve told people that nobody came. Somebody did. It was a boat with a lamp, and it picked up a woman’s brother.',then:[{pause:3,shot:'crowd',stage:'low',say:'His voice has got smaller. Or the hill has got larger.'}]},
];
export const speech={
  open:[{set:{plank:'kept'}},{pause:3.4,shot:'crowd',stage:'still',say:'From down here it is one thing, with six thousand faces.'},['lykos','I was on the Halkyone. I came home on a meal tub.',{shot:'lykos'}],{pause:2.4,shot:'crowd',say:'Somebody laughs, and stops.'}],
  ask:[{pause:2.6,shot:'crowd',stage:'low',say:'Somebody calls out: “What did they say to you? The ones who drowned?”'}],
  charge:[{pause:4,shot:'cloak-1',say:'In the third row somebody smiles. He writes nothing down.'}],
  all:[{pause:4,shot:'crowd',stage:'roar',say:'They are shouting before he has finished. He goes on. Nobody hears the rest of it.'},{pause:3,shot:'lykos',say:'What they will remember is the tub.'}],
  enough:'That’s all.',
};
// Cut in the stone, for the last act. The names at the top are ours.
export const slab={title:'These died in the war',lines:['of Erechtheis','AMEINIAS · KEPHISODOROS · THEODOROS','of Akamantis','SOSIAS · NIKOSTRATOS · PHILON','of Kekropis','TIMON · LYSIMACHOS','in the ships, at Arginousai'],one:'SANNION',
  note:'Lists like this one survive, tribe by tribe, without fathers’ names or trades. Slaves who fell had been named with the citizens before. These names are ours.'};
// ---- the night in the water ----
// Pieces, in the dark between them nothing. Heard more than seen.
export const water=[
  {count:3,beats:[['timon','Is that the shore?'],['sosias','That’s a cloud.'],{pause:2.5}]},
  {count:0,beats:[['theodoros','Talk, somebody.'],['sannion','I’ve told you all about my column.'],['theodoros','Tell us again.'],{pause:2.5}]},
  {count:0,beats:[['sosias','If you get home, say it to the city. Say they left us here. The generals.'],['lykos','I’ll say it.'],['sosias','Say it as if you were angry. You never sound angry.'],{pause:3}]},
  {count:0,big:true,beats:[{pause:2.5,say:'Somebody has hold of the other end of the plank.'},['big','Which ship are you?'],['lykos','Halkyone.'],['big','Mine’s gone too.'],{pause:2.5},['big','How many are you?'],['lykos','Five.'],{pause:4.5},['lykos','Four.']]},
  {count:0,big:true,lamp:'near',beats:[{pause:2.5},['boat','Here! There’s one here!'],['big','There are more of them. Take them first.'],['boat','We’ve got you, sir. Give me your arm.'],['big','Come back for them. Do you hear me? You’re to come back.'],{pause:2.5}]},
  {count:0,lamp:'gone',beats:[{pause:5,say:'A lamp can be seen for a long time, on the water.'},{pause:4}]},
  {count:7,beats:[{pause:3}]},
  {still:true,beats:[{pause:4.5,say:'It did not come back.'},{pause:4,say:'He has not told anybody about the big man.'}]},
];

// Seen in passing, or said to himself. Shown as a quiet caption.
export const asides={
  line:'The women look at his face, one after the other, and then at the next man’s.',
  chase:'The boy with your bag goes along the beach like a hare.',
  stopped:'He has stopped running. The bag is as big as he is.',
  wall:'He is counting his steps. He makes himself stop.',
  halfway:'Halfway. A few huts, a row of onions, a dog that does not get up.',
  round:'“Over here. No, come round.”',
  swears:'Mikon: “Listen for the one that swears.”',
  lane:'Three doors. Somebody has just washed one of the steps.',
  lead:'He walks beside the horse, on the side away from the teeth.',
  'flute-in':'Shut your eyes.',
  looks:'He looks round. You find something to look at.',
  'sing-1':'From every house, singing. Nobody is singing outside.',
  'sing-2':'A door opens, and there is a table, and a great many people who know each other.',
  lamps:'There is a light in the Round House. There is always a light in the Round House.',
  rope:'Two archers are walking through the square with a rope between them. It is wet, and it is red.',
  goers:'An old man stops to get his breath. Another old man goes past him, and looks pleased.',
  waits:'Mikon sits down by the wall with the woman from Zea. “I’m not allowed,” he says. “Tell me who shouts.”',
  jug:'“Somebody’s left a jug on that altar,” says Mikon. “On Zeus’s step. They’ll lose it.”',
  painted:'It has touched him. Now everybody will know that he was late.',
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
