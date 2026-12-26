// The house next door: how a man who owned nothing gets a door of his own.
// Four short tasks, one after another: the ruin, the door, the hearth and the
// men's room. The house itself is kept in src/life/home/index.js.
//
// Flags this pack sets (all are kept in the save, and later stories use them):
//   home:deed    'parts' | 'work'       how he pays Nikostratos for the ground
//   home:claim   'bench' | 'pride'      how he answered the man who called him a slave:
//                                       with a witness from the ship, or by himself
//   home:fig     'older' | 'share'      what became of the quarrel over the fig tree
//   home:hegeso  'home' | 'sold' | 'kept'   she lives with him, sold him the door, or keeps it
//   home:rite    'both' | 'words'       how Mikon came to the hearth
//   home:couch   'smikythion' | 'moschion'  who lay on the first couch
// The plugin sets home:stage, home:choice and home:paid.
//
// Every person and every word here is invented. Facts: `evidence` and
// `lessons`, with their sources, after docs/life/HISTORY.md. Nothing is quoted.
import {homeAt,homeYaw} from '../world/home-site.js';
const p=(x,z)=>homeAt(x,z).map(v=>Math.round(v*10)/10);
const tunic={dress:'tunic'},side=true;
export const spots={gate:p(0,.75),nikostratos:p(1.7,1.15),smikythion:p(-2.1,1.1),moschion:p(-15,1.7),hegeso:p(3.6,1.15),court:p(1.4,-4.4),porch:p(3.3,-7.2),fig:p(-4.6,-7.6),andron:p(1.7,-2.9)};
const S=spots;

export const people={
  nikostratos:{name:'Nikostratos',called:'the man who owns the stones',who:{seed:2203,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0xe9e0c8,border:0x2f6a74,pattern:2,shod:true,tall:1.02}},
  smikythion:{name:'Smikythion',called:'the neighbour',who:{seed:2213,sex:'men',age:'elder',head:'B',dress:'himation',cloth:0xb9603c,border:0xf0dfb4,pattern:1,shod:true,tall:.96}},
  moschion:{name:'Moschion, of the middle bench',called:'the man from the ship',who:{seed:2221,sex:'men',age:'adult',head:'C',...tunic,cloth:0x3f7480,border:0xf0dfb4,pattern:0,bare:true,shod:false,tall:1.04}},
  hegeso:{name:'Hegeso',called:'the woman with the door',who:{seed:2237,sex:'women',age:'adult',cloth:0xd9a441,border:0x7c2f3a,cap:true,tall:1}},
};

export const quests=[
 {id:'h-ruin',side,title:'The stones next door',tale:'Next to Myrto’s house there is a ruin with a fig tree in it. It belongs to somebody, and he might sell.',steps:[
  {id:'look',do:'go',at:S.gate,r:3.2,task:'Look at the ruin beside Myrto’s house',where:'The next plot in her street. The gate has fallen in, so it isn’t hard to see.'},
  {id:'terms',do:'talk',scene:'home-terms',at:S.nikostratos,task:'Speak to the owner',where:'He stands in the street and counts the stones.',reward:{ground:true},note:'Ten parts, one on every old and new day. The stones are included. The fig tree is not mentioned.'},
  {id:'doubt',do:'talk',scene:'home-doubt',at:S.smikythion,task:'Hear what the neighbour wants',where:'An old man in a red cloak has been listening for some time.'},
  {id:'mate',do:'talk',scene:'home-mate',at:S.moschion,only:{'home:claim':'bench'},task:'Fetch somebody who saw you row',where:'Moschion sat behind you. He carries clay up this street now, a little way down towards the gate.'},
  {id:'sworn',do:'talk',scene:'home-sworn',at:S.smikythion,only:{'home:claim':'bench'},task:'Bring Moschion’s word to the neighbour',where:'He hasn’t gone in. He wouldn’t miss this.',reward:{name:{potters:5}},lesson:'h-bench'},
  {id:'begin',do:'life',want:{either:[{building:true},{home:1}]},task:'Begin on the yard',where:'At your gate. Stones and lime, and three days’ work. Neighbours, your own hands, or a labourer.'},
  {id:'yard',do:'life',want:{home:1},task:'Work on the yard until it stands',where:'Your own hands, a labourer for five obols, or “Build at home” before you sleep. It stands the morning after.',note:'A gate that shuts. He opened and shut it four times.'},
 ],reward:{name:{potters:4}},lesson:'h-ground'},

 {id:'h-door',side,title:'A door and no house',tale:'Hegeso has carried a door in from the border. She is standing in the street with it.',needs:['h-ruin'],steps:[
  {id:'fig',do:'talk',scene:'home-fig',at:S.fig,task:'See what the neighbour wants with your fig tree',where:'He’s in your yard, measuring with his feet.',lesson:'h-fig'},
  {id:'start',do:'life',want:{either:[{home:2},{building:true}]},task:'Begin on a room with a roof',where:'At your gate: bricks, stones, timber, tiles, lime. What you carry home yourself, you need not buy.'},
  {id:'lay',do:'work',work:'brick',need:.3,at:S.court,prompt:'Lay the first row',task:'Lay the first row of bricks along the cord',where:'In your yard.',reward:{hands:2},lesson:'h-brick'},
  {id:'roof',do:'life',want:{home:2},task:'Get the room under its roof',where:'Hands: yours, hired ones, and the neighbours when they know you.'},
  {id:'hang',do:'talk',scene:'home-hang',at:S.hegeso,task:'Ask Hegeso about her door',where:'She’s leaned it against your wall, on the street side.',lesson:'h-timber'},
  {id:'pay',do:'life',only:{'home:hegeso':'sold'},want:{obols:62},reward:{obols:-62},task:'Pay Hegeso for the door',where:'Sixty-two obols. That’s half of what a good one fetched at the auctions.'},
 ],reward:{name:{potters:4,land:3}}},

 {id:'h-hearth',side,title:'Figs and nuts',tale:'Mikon sleeps against a kiln. There is a corner by your fire.',needs:['h-door'],when:{home:2},steps:[
  {id:'figs',do:'life',want:{any:{figs:1}},task:'Get a basket of figs for the hearth',where:'Dried or fresh. The Agora has them, and so has anybody with a tree.'},
  {id:'pour',do:'talk',scene:'home-hearth',at:S.porch,task:'Bring Mikon to the hearth',where:'He’s standing in your porch as if it were somebody’s porch.',reward:{lives:'mikon',name:{gods:3}},lesson:'h-hearth',note:'Figs in his hair, figs in the ash. The cat had some.'},
 ]},

 {id:'h-dining',side,title:'Who lies where',tale:'Nikostratos has heard about the painted room. He would like to be asked.',needs:['h-hearth'],when:{home:6},steps:[
  {id:'room',do:'life',want:{home:7},task:'Finish the men’s room',where:'Bricks, lime, a painter, and pebbles for the floor. At your gate.',lesson:'h-men'},
  {id:'wine',do:'life',want:{any:{wine:1}},task:'Have a jar of wine in the house',where:'From the Agora. In your chest or on your back.'},
  {id:'evening',do:'wait',hour:18.5,span:4,at:S.andron,r:9,task:'Wait for your guests at home in the evening',where:'When the lamps are lit.'},
  {id:'dinner',do:'talk',scene:'home-dinner',at:S.andron,task:'Receive your guests',where:'At the door of the painted room.',reward:{goods:{wine:-1},name:{potters:6,hill:6,market:3},thing:'wreath'},note:'Seven people in a room for four couches. The floor was admired. The goat came in once.'},
 ]},
];

// Nobody is asked twice in a day, and a “not now” is not held against him.
// near: [x,z,metres], where the matter lies: one speaks of next door in the street, not at the court.
export const asks=[
  {side:'h-ruin',who:'myrto',scene:'home-ruin-ask',flag:'homeRuin',want:{done:'hinge'},near:[...S.gate,70]},{side:'h-door',who:'hegeso',scene:'home-door-ask',flag:'homeDoor',want:{home:1}},
  {side:'h-hearth',who:'mikon',scene:'home-hearth-ask',flag:'homeHearth',want:{home:2}},{side:'h-dining',who:'nikostratos',scene:'home-dining-ask',flag:'homeDining',want:{home:6}},
];
// Into the plot, out to the street, and up the street.
const inward=homeYaw(Math.PI),outward=homeYaw(0),along=homeYaw(Math.PI/2);
export const cast=[
  {id:'nikostratos',task:'h-ruin',at:S.nikostratos,yaw:inward,clip:'idle',with:['h-ruin','look','sworn']},
  {id:'smikythion',task:'h-ruin',at:S.smikythion,yaw:along,clip:'lean',things:['staff'],with:['h-ruin','terms','begin']},
  {id:'moschion',task:'h-ruin',at:S.moschion,yaw:along,clip:'idle',with:['h-ruin','mate','mate']},
  {id:'hegeso',task:'h-door',at:S.hegeso,yaw:outward,clip:'idle',act:2,want:{home:1,not:{done:'h-door'}}},
  {id:'smikythion',task:'h-door',at:S.fig,yaw:outward,clip:'lean',things:['staff'],with:['h-door','fig','fig']},
  {id:'nikostratos',task:'h-dining',at:S.nikostratos,yaw:inward,clip:'idle',act:2,want:{home:6,not:{done:'h-dining'}}},
  {id:'nikostratos',task:'h-dining',at:S.andron,yaw:outward,clip:'idle',with:['h-dining','dinner','dinner']},
];

export const scenes={
  'home-ruin-ask':{who:['myrto','lykos'],beats:[
    ['myrto','You’re looking at it again.'],['lykos','At what?'],['myrto','At next door. Everybody who sleeps in my kiln yard ends up looking at next door. Then they go and ask what tiles cost, and stop.'],
    ['lykos','Whose is it?'],['myrto','Old Philon’s. He died, and then the roof went. His nephew’s got it now. He comes by in the mornings to count the stones.'],
    ['myrto','That’s a good fig tree, in what used to be the back room. Best figs in the street.'],
    {choose:'homeRuin',options:[
      {say:'I could ask him if he’d sell it.',value:'ask',then:[['myrto','You could. Don’t let him hear you like the fig.']]},
      {say:'What would I pay him with?',value:'money',then:[['myrto','With what you’ve got, and then with whatever you earn next. That’s how I got this yard. It took me nine years.'],['lykos','And if I can’t keep it up?'],['myrto','Then you’ve cleared it for him, and I’ve got a nicer view.']]},
      {say:'I’ve only just got a tunic. Leave me alone.',value:'no',then:[['myrto','I haven’t said a word.']]},
    ]},
  ]},
  'home-terms':{who:['nikostratos','lykos'],beats:[
    ['nikostratos','A hundred and four. It was a hundred and six yesterday.'],['lykos','I didn’t take them.'],['nikostratos','Nobody ever does.',{feel:'wry'}],
    ['lykos','Would you sell?'],['nikostratos','The stones?'],['lykos','The ground. And the stones on it, so you can stop counting.'],{pause:2},
    ['nikostratos','Thirty drachmas. My uncle paid sixty, but he got a roof.'],['lykos','I haven’t got thirty drachmas.'],['nikostratos','No. I’ve seen where you sleep.'],
    {choose:'home:deed',options:[
      {say:'Ten parts, then. One on every old and new day.',value:'parts',then:[['nikostratos','That’s three drachmas each. And it isn’t yours until you’ve paid the tenth. I want somebody to hear me say that.'],['lykos','Who?'],['nikostratos','That old man over there will do. He’s been listening since we started.']]},
      {say:'Two drachmas a part, and I mend your uncle’s wall.',value:'work',then:[['nikostratos','Which wall?'],['lykos','The one that’s leaning on the old man next door.'],['nikostratos','On Smikythion. He’s been shouting at me about that wall since the funeral. Two drachmas it is. From now on he can shout at you.']]},
    ]},
    ['nikostratos','One more thing. When we shake hands on it, give each of your neighbours an obol. That’s how it’s done. Then they’re witnesses.'],['lykos','They’ll remember it, for an obol?'],['nikostratos','They’ll remember it if they don’t get one.'],
  ]},
  'home-doubt':{who:['smikythion','lykos'],beats:[
    ['smikythion','He can’t sell that to you.',{feel:'stern'}],['lykos','He just has.'],['smikythion','Only a citizen can buy land. I’ve lived behind that wall for forty years, and I know who’s a citizen in this street. You used to carry things for one.'],
    ['lykos','I rowed at Arginousai. Every slave who rowed was freed, and written down as a citizen, with the Plataians.'],['smikythion','So says every man with short hair this summer.'],{pause:2.2,say:'He is not shouting. It would be easier if he did.'},
    ['smikythion','Who saw you?'],
    {choose:'home:claim',options:[
      {say:'The man who sat behind me. I’ll bring him.',value:'bench',then:[['smikythion','Then bring him. I’ll be here.']]},
      {say:'A hundred and seventy men saw me. Go and ask them.',value:'pride',then:[['smikythion','Most of them are at the bottom of the sea.'],['lykos','Yes.'],{pause:2.6},['smikythion','That was badly said. I’ll still have to ask around. I’d ask about anybody.']]},
    ]},
  ]},
  'home-mate':{who:['moschion','lykos'],beats:[
    ['moschion','I know that back. I looked at it all the way from Samos to the islands.'],['lykos','Moschion. I thought you’d gone down with her.'],['moschion','So did my mother. She’d cut all her hair off. There were four of us on a spar, and a fishing boat put us off on Chios, and nobody on Chios is ever in a hurry.'],{pause:1.8},['lykos','I need you to tell somebody about that back. That it was mine. That I was on the ship.'],
    ['moschion','Is it for a court?'],['lykos','It’s for a neighbour.'],['moschion','That’s worse.',{feel:'wry'}],
    ['moschion','Tell him I was sick on the third morning, and you caught my oar and pulled for two until noon. Tell him I’ll come and say it to his face, if he wants. And you’ll do the same for me when it’s my turn.'],['lykos','Has somebody asked you?'],['moschion','Not yet.'],
  ]},
  'home-sworn':{who:['smikythion','lykos'],beats:[
    ['lykos','His name’s Moschion, he carries clay for the big kiln. He sat on the middle bench, behind me. He’ll swear to it at any altar you like.'],['smikythion','I know him. He dropped a basket on my foot.'],['lykos','What did he say?'],
    ['smikythion','That I should have looked where I was standing.'],['lykos','So he tells the truth.'],{pause:1.6,say:'Something happens in his face that is not quite a smile.'},
    ['smikythion','Where’s my obol?'],
  ]},
  'home-door-ask':{who:['hegeso','lykos'],beats:[
    {pause:1.4,say:'She is holding on to a door. It is not attached to anything.'},['lykos','Is that for sale?'],['hegeso','No.'],['lykos','Then why are you standing outside my wall with it?'],['hegeso','Because there’s a hole in your wall where a door ought to be. I’ve been looking for one.'],
    ['hegeso','It’s from Oinoe. My father hung it. When the Spartans came we took the furniture, and the roof beams, and this. The beams went for bread. I’ve slept behind the door for three years. You lean it on something, and you’re indoors.'],
    {choose:'homeDoor',options:[
      {say:'Lean it on this. I’m building a room.',value:'room',then:[['hegeso','I can see you’re building. I can’t see a room yet.']]},
      {say:'It’s a good door.',value:'good',then:[['hegeso','I know it is.'],['lykos','It ought to have a room behind it. I’m going to have one, with a roof on.'],['hegeso','People tell me things like that. I’ll wait here and watch you do it.']]},
      {say:'You can’t stand there. I need to get in.',value:'no',then:[['hegeso','Get in, then. I’m not stopping you. There’s no door.']]},
    ]},
  ]},
  'home-fig':{who:['smikythion','lykos'],beats:[
    ['smikythion','Five. Six. Six and a half.'],['lykos','What are you doing in my yard?'],['smikythion','Feet. From my wall to your fig tree. The law says nine for a fig. Nine for an olive, and five for anything else. The roots have got into my store, and they’re drinking my oil.'],
    ['lykos','I didn’t plant it.'],['smikythion','It’s your ground. You were very loud about that.'],
    {choose:'home:fig',options:[
      {say:'The law’s about planting. Nobody planted it.',value:'older',then:[['smikythion','A bird did.'],['lykos','Then go and measure the bird.'],{pause:2},['smikythion','You’ve been talking to somebody who can read.']]},
      {say:'Half the figs are on your side.',value:'share',then:[['smikythion','They fall on my side. That doesn’t make them mine.'],['lykos','Then I’ll say it. They’re yours. Every one that hangs over the wall.'],{pause:2.2},['smikythion','For how long?'],['lykos','As long as the tree’s there.'],['smikythion','Then somebody had better water it. You’re doing it all wrong.']]},
    ]},
    ['smikythion','And when you build against that wall, you build beside it, not on it. It’s mine up to the middle.'],['lykos','Where’s the middle?'],['smikythion','I’ll tell you when you’re over it.'],
  ]},
  'home-hang':{who:['hegeso','lykos'],beats:[
    {pause:2.2,say:'She has gone round the room once and touched the wall in three places.'},['hegeso','It’s straight.'],['lykos','You sound surprised.'],['hegeso','I am. You’ll have to set the bottom hinge a finger lower, though. It drags in winter.'],
    ['hegeso','And there’s no window on the street side. Good. My sister’s husband had one, and people reached in.'],
    {choose:'home:hegeso',options:[
      {say:'Hang it. And stay behind it, when there’s a second room.',value:'home',then:[{pause:2.4},['hegeso','As what?'],['lykos','As somebody who knows how it drags in winter.'],['hegeso','I weave. I’d pay my share. And I’m not your cook.'],['lykos','I’ve been living on barley.'],['hegeso','I said I’m not your cook. I didn’t say I can’t cook.']]},
      {say:'I’ll buy it from you. Sixty-two obols.',value:'sold',then:[['hegeso','That’s fair. It’s more than fair, the hinge is worn.'],['hegeso','Don’t paint it red.'],['lykos','What’s wrong with red?'],['hegeso','Nothing. It was red.']]},
      {say:'Keep it. You’ll have a house again.',value:'kept',then:[['hegeso','And what’ll you do?'],['lykos','I know a carpenter.'],{pause:2},['hegeso','They all say to me, isn’t it heavy? You’re the only one who’s said that.']]},
    ]},
  ]},
  'home-hearth-ask':{who:['mikon','lykos'],beats:[
    ['mikon','You’ve got a roof now.'],['lykos','Yes.'],['mikon','And a door. And there’s a corner by the wood where the wind doesn’t get in.'],['lykos','You’ve looked.'],['mikon','I was looking for the cat.'],
    {choose:'homeHearth',options:[
      {say:'It’s your corner.',value:'yours',then:[['mikon','Mine? Or I can sleep in it?'],['lykos','Yours. We’ll do it properly. At the hearth, with figs.'],{pause:1.6},['mikon','Oh. With figs.',{feel:'wry'}]]},
      {say:'Not yet. The wall’s still wet.',value:'no',then:[['mikon','I don’t mind wet.']]},
    ]},
  ]},
  'home-hearth':{who:['mikon','lykos'],beats:[
    ['lykos','You sit there, by the fire. I tip the figs over your head, and then you belong to the house.'],['mikon','I know how it goes.'],['lykos','Then sit down.'],
    ['mikon','They did it to me at Siphnos’ place. The mistress did it, with nuts, and the others all picked them up off the floor. And in the morning he showed me the strap.',{feel:'sad'}],{pause:2.8},
    ['mikon','It’s what they do when they’ve bought you.'],
    {choose:'home:rite',options:[
      {say:'They do it for brides too. Pour them over me first.',value:'both',then:[{pause:2.2,say:'He takes the basket. He has to stand on the woodpile.'},['mikon','You look stupid.'],['lykos','Now you.'],{pause:2,say:'He sits down. He shuts his eyes, long before anything falls.'},['mikon','And what happens in the morning?'],['lykos','There’s porridge.']]},
      {say:'Then no figs. I’ll just say it, in front of the fire.',value:'words',then:[['mikon','Say what?'],['lykos','That this is Mikon’s house. If he goes away, it’s still his when he comes back.'],{pause:2.6},['mikon','Can we eat the figs?'],['lykos','That’s what they’re for.'],{pause:1.6,say:'He throws one into the ash. He says that it’s for her, and he means the fire.'}]},
    ]},
  ]},
  'home-dining-ask':{who:['nikostratos','lykos'],beats:[
    ['nikostratos','I hear you’re having a floor laid. With pictures in it.'],['lykos','Who told you that?'],['nikostratos','The man who sells pebbles. He was very happy.'],
    ['nikostratos','I thought I was selling you a heap of stones. I’d like to see what I sold. Some evening. Lying down, with a cup in my hand.'],
    {choose:'homeDining',options:[
      {say:'You’re the first I’ll ask, when the room’s done.',value:'first',then:[['nikostratos','Ask the old man too. He’s telling everybody he believed in you from the start.']]},
      {say:'You’d have to get past the goat.',value:'goat',then:[['nikostratos','I’ve dined with worse. I’ll bring a jug.']]},
      {say:'It’s only a room. And it isn’t done.',value:'no',then:[['nikostratos','I can wait. I’ll come by and look at the outside.']]},
    ]},
  ]},
  'home-dinner':{who:['nikostratos','lykos'],beats:[
    ['nikostratos','Your door isn’t in the middle.'],['lykos','No.'],['nikostratos','Was the mason drunk?'],['lykos','Lie down, and count the couches.'],{pause:2.6,say:'He walks round the wall with his eyes, one couch after another, until he gets back to the door.'},
    ['nikostratos','Oh, I see. They wouldn’t fit.'],['nikostratos','Smikythion’s behind me, in his good cloak. So’s that man from your ship, and he’s washed. There’s only one first place. Who gets it?'],
    {choose:'home:couch',options:[
      {say:'Smikythion. He wanted to know who I was. Now he can tell people.',value:'smikythion',then:[['nikostratos','He’ll tell everybody. He’ll say it was his idea.'],['lykos','Let him.']]},
      {say:'Moschion. He’s looked at my back for long enough.',value:'moschion',then:[['nikostratos','An oarsman on the first couch.'],['lykos','Two of them, if you count me.'],['nikostratos','My uncle would have choked. Go on. Bring him in.']]},
    ]},
    {pause:2,say:'Outside, Myrto says that somebody will have to sweep all those pebbles.'},['nikostratos','Isn’t she coming in?'],['lykos','She says it’s the only room in the house where nobody does any work.'],
  ]},
};

export const evidence={
  'h-ruin':{title:'The stones next door',known:[
    ['What the rowers got','Slaves who had rowed at Arginousai were freed and enrolled “as Plataians”. Most scholars take this for citizenship: a deme, a tribe, and the right to own land. Some do not.','Aristophanes, Frogs 33, 190–191, 693–694; Hellanikos, FGrH 323a F25; doubts: Kapparis, GRBS 36 (1995)'],
    ['What ground cost','At the auctions of confiscated goods in 414, one field went for 10 drachmas, another for 105, and so did a house in a coastal village.','IG I³ 421–430; Pritchett, Hesperia 25 (1956)'],
    ['Asked who he was','A man who said that he was a Plataian was asked for his deme and taken to people who would have to know him.','Lysias 23'],
  ],ours:'Nikostratos, Smikythion, Moschion, the price and the ten parts. That neighbours got a coin to remember a sale is told of another Greek city (Theophrastos on Thourioi), and we have lent it to this street. What it costs to build a house is recorded nowhere: every sum in the stages of this house is our own.'},
  'h-door':{title:'A door and no house',known:[
    ['The woodwork came too','When the country people moved into the city in 431 they brought their furniture, and even the woodwork of their houses.','Thucydides 2.14'],
    ['The price of a door','At the auctions of 414 doors were sold by themselves. One seems to have fetched 20 drachmas and 4 obols.','IG I³ 421–430; Pritchett, Hesperia 25 (1956)'],
    ['Nine feet for a fig','Trees had to stand five feet from a neighbour’s ground, figs and olives nine.','Plutarch, Solon 23'],
  ],ours:'Hegeso, her door, and the bird. Whether the rule held for a tree that had sown itself, nobody tells us.'},
  'h-hearth':{title:'Figs and nuts',known:[
    ['Showered at the hearth','A newly bought slave was led to the hearth, and figs, nuts and sweets were poured over him. The same was done for a bridal pair.','Aristophanes, Ploutos 768–799, with the ancient notes'],
  ],ours:'What Mikon remembers, and what Lykos makes of it.'},
  'h-dining':{title:'Who lies where',known:[
    ['The door off the middle','Men’s rooms were measured for couches standing along the walls, so the door sits to one side. Several have a raised border and a floor of pebbles in the middle.','Houses at Olynthos: University of Michigan and MIT project pages; Wikipedia, Andron'],
  ],ours:'The guests. Pictures in pebble are safest for houses a little later than this one. A floor like this in Athens in 405 is possible, not known.'},
};
export const lessons={
  'h-ground':{title:'Whose ground is it',text:'Only citizens could own land at Athens, unless the people voted a man the right. The freed rowers of 406 most probably became citizens. So he can buy, and anybody can ask how.',source:'IG I³ 102; Aristophanes, Frogs 693–694; Hellanikos, FGrH 323a F25',sure:'disputed'},
  'h-bench':{title:'Witnesses',text:'There was no paper to show. Who you were was what other people would swear to. A man with friends from the same bench was rich in witnesses.',source:'Lysias 23',sure:'inferred'},
  'h-fig':{title:'Nine feet',text:'Five feet from the neighbour’s ground for a tree, nine for a fig or an olive, and three hundred between one man’s bees and another’s. A ditch had to be as far off as it was deep.',source:'Plutarch, Solon 23',sure:'attested'},
  'h-brick':{title:'Stone below, mud above',text:'Walls were unbaked brick on a foot of stones, and lime kept the rain out. A thief did not pick the lock. He dug through the wall, and that is what the Greek word for a burglar means.',source:'Aristophanes, Clouds 1327; Wikipedia, Ancient Greek architecture',sure:'attested'},
  'h-timber':{title:'The house one carries',text:'Doors, beams and tiles were property like a bed or a jar. People took them along, sold them alone, and stole them. Walls stayed behind, because they were earth.',source:'Thucydides 2.14; IG I³ 421–430',sure:'attested'},
  'h-hearth':{title:'Belonging to a fire',text:'The hearth was the house. Figs and nuts were poured there over those who were new: brides and grooms, and slaves on the day they were bought.',source:'Aristophanes, Ploutos 768–799, with the ancient notes',sure:'attested'},
  'h-men':{title:'A room that looks away',text:'The living rooms faced the court and the winter sun, and the street saw a wall and a door. The one good room for guests lay near the street, so that they need not walk through the rest.',source:'Xenophon, Memorabilia 3.8.9 and Oikonomikos 9.4; Wikipedia, Olynthus and Andron',sure:'inferred'},
};
