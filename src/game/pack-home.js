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
  {id:'look',do:'go',at:S.gate,r:3.2,task:'Look at the ruin beside Myrto’s house',where:'The next plot in her street. The gate has fallen in, so it is not hard to see.'},
  {id:'terms',do:'talk',scene:'home-terms',at:S.nikostratos,task:'Speak to the owner',where:'He stands in the street and counts the stones.',reward:{ground:true},note:'Ten parts, one on every old and new day. The stones are included. The fig tree is not mentioned.'},
  {id:'doubt',do:'talk',scene:'home-doubt',at:S.smikythion,task:'Hear what the neighbour wants',where:'An old man in a red cloak has been listening for some time.'},
  {id:'mate',do:'talk',scene:'home-mate',at:S.moschion,only:{'home:claim':'bench'},task:'Fetch somebody who saw you row',where:'Moschion sat behind you. He carries clay up this street now, a little way down towards the gate.'},
  {id:'sworn',do:'talk',scene:'home-sworn',at:S.smikythion,only:{'home:claim':'bench'},task:'Bring Moschion’s word to the neighbour',where:'He has not gone in. He would not miss this.',reward:{name:{potters:5}},lesson:'h-bench'},
  {id:'begin',do:'life',want:{either:[{building:true},{home:1}]},task:'Begin on the yard',where:'At your gate. Stones and lime, and three days’ work. Neighbours, your own hands, or a labourer.'},
  {id:'yard',do:'life',want:{home:1},task:'Work on the yard until it stands',where:'Your own hands, a labourer for five obols, or “Build at home” before you sleep. It stands the morning after.',note:'A gate that shuts. He opened and shut it four times.'},
 ],reward:{name:{potters:4}},lesson:'h-ground'},

 {id:'h-door',side,title:'A door and no house',tale:'Hegeso has carried a door in from the border. She is standing in the street with it.',needs:['h-ruin'],steps:[
  {id:'fig',do:'talk',scene:'home-fig',at:S.fig,task:'See what the neighbour wants with your fig tree',where:'He is in your yard, measuring with his feet.',lesson:'h-fig'},
  {id:'start',do:'life',want:{either:[{home:2},{building:true}]},task:'Begin on a room with a roof',where:'At your gate: bricks, stones, timber, tiles, lime. What you carry home yourself, you need not buy.'},
  {id:'lay',do:'work',work:'brick',need:.3,at:S.court,prompt:'Lay the first row',task:'Lay the first row of bricks along the cord',where:'In your yard.',reward:{hands:2},lesson:'h-brick'},
  {id:'roof',do:'life',want:{home:2},task:'Get the room under its roof',where:'Hands: yours, hired ones, and the neighbours when they know you.'},
  {id:'hang',do:'talk',scene:'home-hang',at:S.hegeso,task:'Ask Hegeso about her door',where:'She has leaned it against your wall, on the street side.',lesson:'h-timber'},
  {id:'pay',do:'life',only:{'home:hegeso':'sold'},want:{obols:62},reward:{obols:-62},task:'Pay Hegeso for the door',where:'Sixty-two obols. That is half of what a good one fetched at the auctions.'},
 ],reward:{name:{potters:4,land:3}}},

 {id:'h-hearth',side,title:'Figs and nuts',tale:'Mikon sleeps against a kiln. There is a corner by your fire.',needs:['h-door'],when:{home:2},steps:[
  {id:'figs',do:'life',want:{any:{figs:1}},task:'Get a basket of figs for the hearth',where:'Dried or fresh. The Agora has them, and so has anybody with a tree.'},
  {id:'pour',do:'talk',scene:'home-hearth',at:S.porch,task:'Bring Mikon to the hearth',where:'He is standing in your porch as if it were somebody’s porch.',reward:{lives:'mikon',name:{gods:3}},lesson:'h-hearth',note:'Figs in his hair, figs in the ash. The cat had some.'},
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
    ['myrto','You’re looking at it again.'],['lykos','At what?'],['myrto','At next door. Everybody who sleeps in my kiln yard looks at it, sooner or later. Then they look at the price of tiles.'],
    ['lykos','Whose is it?'],['myrto','Old Philon’s. He died, and the roof died after him. A nephew has it now. He comes by in the mornings and counts the stones.'],{pause:1.6},
    ['myrto','There’s a fig in what used to be the back room. It’s the best fig in the street.'],
    {choose:'homeRuin',options:[
      {say:'I could ask him.',value:'ask',then:[['myrto','You could. Don’t say that you like the fig.']]},
      {say:'With what money?',value:'money',then:[['myrto','With what you have, and then with what you’ll have. That’s how anybody ever got a wall.'],['lykos','And if I don’t have it?'],['myrto','Then you’ll have cleared the yard for him, and I’ll have a nicer view.']]},
      {say:'Not now.',value:'no',then:[['myrto','It isn’t going anywhere. Most of it has already gone.']]},
    ]},
  ]},
  'home-terms':{who:['nikostratos','lykos'],beats:[
    ['nikostratos','A hundred and four. There were a hundred and six yesterday.'],['lykos','I didn’t take them.'],['nikostratos','Nobody ever does.',{feel:'wry'}],
    ['lykos','Would you sell?'],['nikostratos','The stones?'],['lykos','The ground. And the stones, so you needn’t count them.'],{pause:2},
    ['nikostratos','Thirty drachmas. My uncle paid sixty, but he had a roof.'],['lykos','I don’t have thirty drachmas.'],['nikostratos','No. I saw you sleep by the kiln.'],
    {choose:'home:deed',options:[
      {say:'Ten parts. One on every old and new day.',value:'parts',then:[['nikostratos','Three drachmas each. And it isn’t yours until the tenth. I want that heard.'],['lykos','By whom?'],['nikostratos','By whoever is listening. Somebody always is.']]},
      {say:'Two drachmas a part, and I mend your uncle’s wall.',value:'work',then:[['nikostratos','Which wall?'],['lykos','The one that is leaning on Smikythion.'],['nikostratos','He has written to me about that wall. Well, he has shouted. Two drachmas, then, and he shouts at you.']]},
    ]},
    ['nikostratos','Give your neighbours an obol each when we shake hands on it. Then they remember.'],['lykos','They remember because of an obol?'],['nikostratos','They remember who didn’t give them one.'],
  ]},
  'home-doubt':{who:['smikythion','lykos'],beats:[
    ['smikythion','He can’t sell it to you.',{feel:'stern'}],['lykos','He just has.'],['smikythion','Ground is for citizens. I’ve lived on the other side of that wall for forty years, and I know what a citizen looks like.'],
    ['lykos','I rowed at Arginousai. They wrote us down with the Plataians.'],['smikythion','So everybody says who has short hair this summer.'],{pause:2.2,say:'He isn’t shouting. That makes it worse.'},
    ['smikythion','Who saw you?'],
    {choose:'home:claim',options:[
      {say:'The man who sat behind me. I’ll bring him.',value:'bench',then:[['smikythion','Bring him, then. I’m old, but I’m not in a hurry.']]},
      {say:'A hundred and seventy men saw me. Ask the others.',value:'pride',then:[['smikythion','The others are at the bottom of the sea.'],['lykos','Yes.'],{pause:2.6},['smikythion','Yes. Well. I’ll ask, all the same. I ask everybody.']]},
    ]},
  ]},
  'home-mate':{who:['moschion','lykos'],beats:[
    ['moschion','I know that back. I looked at it from Samos to the islands.'],['lykos','Moschion. I need you to say that.'],['moschion','Say what?'],['lykos','That it was mine.'],
    {pause:1.8},['moschion','Is it a court?'],['lykos','It’s a neighbour.'],['moschion','That’s worse.',{feel:'wry'}],
    ['moschion','Tell him you caught my oar on the third morning, when I was sick, and pulled for two until noon. Tell him I’ll come and say it in front of anybody he likes. And I want the same from you when it’s my turn.'],['lykos','Has somebody asked you?'],['moschion','Somebody will.'],
  ]},
  'home-sworn':{who:['smikythion','lykos'],beats:[
    ['lykos','Moschion, who carries clay for the big kiln. Middle bench, behind me. He’ll swear to it at any altar you name.'],['smikythion','I know him. He dropped a basket on my foot.'],['lykos','Then you know he tells the truth. He said sorry.'],
    {pause:2},['smikythion','He said I should have looked where I was standing.'],['lykos','So he tells the truth.'],{pause:1.6,say:'Something happens in his face that is not quite a smile.'},
    ['smikythion','Where’s my obol?'],
  ]},
  'home-door-ask':{who:['hegeso','lykos'],beats:[
    {pause:1.4,say:'She is holding on to a door. It is not attached to anything.'},['lykos','Is that for sale?'],['hegeso','No.'],['lykos','Then why are you standing with it in front of my wall?'],['hegeso','Because your wall has a hole where a door goes.'],{pause:1.6},
    ['hegeso','It’s from Oinoe. My father hung it. When we came in to the city we took the furniture, and the roof beams, and that. The beams went for bread. I’ve slept behind the door for three years. You lean it on something.'],
    {choose:'homeDoor',options:[
      {say:'Lean it on this. I’m building a room.',value:'room',then:[['hegeso','I can see that you’re building. I can’t see a room.']]},
      {say:'It’s a good door.',value:'good',then:[['hegeso','I know what it is.'],['lykos','It should have a room behind it. I’ll have one, with a roof.'],['hegeso','People say that. I’ll wait here and watch you say it.']]},
      {say:'You can’t stand there.',value:'no',then:[['hegeso','I’m not standing. I’m between houses.']]},
    ]},
  ]},
  'home-fig':{who:['smikythion','lykos'],beats:[
    ['smikythion','Six. Six and a half.'],['lykos','What are you doing in my yard?'],['smikythion','Feet. From my wall to your fig. The law says nine for a fig. Nine for an olive, five for anything else. Its roots are in my store, and they’re drinking my oil.'],
    ['lykos','I didn’t plant it.'],['smikythion','It’s your tree. You were very loud about that.'],{pause:1.8},
    {choose:'home:fig',options:[
      {say:'The law is about planting. Nobody planted it.',value:'older',then:[['smikythion','A bird did.'],['lykos','Then go and measure the bird.'],{pause:2},['smikythion','You’ve been talking to somebody who can read.']]},
      {say:'Half the figs are on your side.',value:'share',then:[['smikythion','They fall on my side. That isn’t the same as mine.'],['lykos','Then I’ll say it. They’re yours. Every one that hangs over the wall.'],{pause:2.2},['smikythion','For how long?'],['lykos','As long as the tree stands.'],['smikythion','Then I suppose I had better water it.']]},
    ]},
    ['smikythion','And if you build against that wall, you build beside it. It’s mine up to the middle.'],['lykos','Which middle?'],['smikythion','That’s what I’ll be watching.'],
  ]},
  'home-hang':{who:['hegeso','lykos'],beats:[
    {pause:2.2,say:'She has gone round the room once and touched the wall in three places.'},['hegeso','It’s straight.'],['lykos','You sound surprised.'],['hegeso','The bottom hinge wants to be a finger lower. It drags in winter.'],
    ['hegeso','On the street side you’ve left no window. Good. My sister’s husband had one. People reached in.'],
    {choose:'home:hegeso',options:[
      {say:'Hang it. And stay behind it, when there’s a second room.',value:'home',then:[{pause:2.4},['hegeso','As what?'],['lykos','As the one who knows how it goes in winter.'],['hegeso','I weave. I pay my part. I’m not a cook.'],['lykos','I’ve been living on barley.'],['hegeso','I said I’m not. I didn’t say that I can’t.']]},
      {say:'I’ll pay you for it. Sixty-two obols.',value:'sold',then:[['hegeso','That’s fair. It’s more than fair, the hinge is worn.'],{pause:1.8},['hegeso','Don’t paint it red.'],['lykos','What’s wrong with red?'],['hegeso','Nothing. It was red.']]},
      {say:'Keep it. You’ll have a house again.',value:'kept',then:[['hegeso','And you?'],['lykos','I know a carpenter.'],{pause:2},['hegeso','Nobody has said that. That I’ll have a house. They all say how heavy it must be.']]},
    ]},
  ]},
  'home-hearth-ask':{who:['mikon','lykos'],beats:[
    ['mikon','You’ve got a roof.'],['lykos','Yes.'],['mikon','And a door. And there’s a corner by the wood where it doesn’t blow.'],['lykos','You’ve looked.'],['mikon','I was looking for the cat.'],{pause:1.6},
    {choose:'homeHearth',options:[
      {say:'It’s your corner.',value:'yours',then:[['mikon','Mine, or I can sleep in it?'],['lykos','Yours. We’ll do it properly. At the hearth, with figs.'],{pause:1.6},['mikon','With figs.',{feel:'wry'}]]},
      {say:'Not yet. The wall is still wet.',value:'no',then:[['mikon','I don’t mind wet.']]},
    ]},
  ]},
  'home-hearth':{who:['mikon','lykos'],beats:[
    ['lykos','You sit there, by the fire. I pour the figs over your head, and then you belong to the house.'],['mikon','I know how it goes.'],{pause:2},['lykos','Then sit.'],
    ['mikon','They did it to me at Siphnos’ place. The mistress did, with nuts. The others picked them up off the floor. The next morning he showed me the strap.',{feel:'sad'}],{pause:2.8},
    ['mikon','It’s what they do when they’ve bought you.'],
    {choose:'home:rite',options:[
      {say:'It’s for brides as well. Pour them over me first.',value:'both',then:[{pause:2.2,say:'He takes the basket. He has to stand on the woodpile.'},['mikon','You look stupid.'],['lykos','Now you.'],{pause:2,say:'He sits down. He shuts his eyes, long before anything falls.'},['mikon','And tomorrow?'],['lykos','Tomorrow there’s porridge.']]},
      {say:'Then no figs. I’ll say it, and the fire can hear.',value:'words',then:[['mikon','Say what?'],['lykos','That this is Mikon’s house. If he goes away, it’s still his when he comes back.'],{pause:2.6},['mikon','Can we eat the figs?'],['lykos','That’s what they’re for.'],{pause:1.6,say:'He throws one into the ash. He says that it’s for her, and he means the fire.'}]},
    ]},
  ]},
  'home-dining-ask':{who:['nikostratos','lykos'],beats:[
    ['nikostratos','They say you’re having a floor laid. With pictures.'],['lykos','Who says that?'],['nikostratos','The man who sells pebbles. He was very happy.'],
    ['nikostratos','I sold a heap of stones, and now I’m told I never knew what I had. I’d like to see it. In the evening, for instance. Lying down.'],
    {choose:'homeDining',options:[
      {say:'When the room is done, you’re the first I’ll ask.',value:'first',then:[['nikostratos','Ask the old man as well. He tells everybody that he always believed in you.']]},
      {say:'You’d have to pass the goat.',value:'goat',then:[['nikostratos','I’ve dined with worse. I’ll bring a jug.']]},
      {say:'It’s only a room.',value:'no',then:[['nikostratos','That’s what my uncle said, and look at it.']]},
    ]},
  ]},
  'home-dinner':{who:['nikostratos','lykos'],beats:[
    ['nikostratos','Your door isn’t in the middle.'],['lykos','No.'],['nikostratos','Did the mason drink?'],['lykos','Lie down, and count the couches.'],{pause:2.6,say:'He walks round the wall with his eyes, one couch after another, until he gets back to the door.'},
    ['nikostratos','Ah.'],['nikostratos','Smikythion is behind me. So is that man from your ship, and he’s washed. There’s one first place. Who gets it?'],
    {choose:'home:couch',options:[
      {say:'Smikythion. He asked who I was, so now he can tell people.',value:'smikythion',then:[['nikostratos','He’ll tell everybody. He’ll say it was his idea.'],['lykos','Let him.']]},
      {say:'Moschion. He looked at my back long enough.',value:'moschion',then:[{pause:1.8},['nikostratos','An oarsman on the first couch.'],['lykos','Two, if you count the host.'],['nikostratos','I’m only thinking how my uncle would have choked. Go on. Bring him in.']]},
    ]},
    {pause:2,say:'Outside, Myrto says that somebody will have to sweep all those pebbles.'},['nikostratos','She isn’t coming in?'],['lykos','She says it’s the only room in the house where nobody does any work.'],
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
