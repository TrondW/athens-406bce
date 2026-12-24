// The people who sell. Each stands at a counter that is already in the city
// (market-pitches.js, public-places.js, port-quay.js, south-stoa-life.js), has
// a voice, hours, a way of dealing, and one thing that he always comes back to.
// Every one of them is invented. What is known of such people is in PRICES.md.
//   at     [x,z,yaw]  where he stands and which way he looks
//   sells  {id: how many he has in the morning}     dear: his prices beside the others'
//   buys   {id: how much of the price he gives}     nobody pays more than BEST
//   likes  arguments that work on him   sore: arguments that do not, and cost patience
//   deals  'haggle' · 'fixed' (says a price and means it) · 'late' (cheaper towards evening)
//   thumb  his measure is short on some days
import {siege,supply} from './prices.js';
export const BEST=.75,USUAL=.66;
const w=(seed,cloth,border,more={})=>({seed,sex:'women',age:'adult',cloth,border,cap:true,...more}),m=(seed,cloth,border,more={})=>({seed,sex:'men',age:'adult',head:'B',dress:'tunic',cloth,border,shod:true,...more});
export const sellers=[
 // ---- the Agora ----
 {id:'smikros',name:'Smikros',what:'Pots',trade:'pots',at:[-357.9,-383.9,.05],hours:[7,18],sells:{cup:8,jug:5,jar:3,pot:6,lamp:9,brazier:1},buys:{cup:.72,jug:.72,jar:.72,pot:.66,lamp:.66,painted:.7,clay:.66},patience:4,likes:['flaw','bulk'],sore:['rival'],
  who:m(2011,0x8a4b32,0xe0cfa4,{bare:true,tall:.95}),
  greet:['Lift it. Knock on it. If it sings, it is whole.','Black outside, black inside. The colour of money, once it has been spent.'],regular:'You again. Nothing broken yet? You are ruining me.',
  talk:['That handle is mine. The cup is my brother’s. We do not speak, so we work.','He says a cup is finished when it stands. I say when it pours. Eleven years.','He sent me a jug yesterday. It pours.'],
  yes:'Take it, before I look at it again.',no:'For that I will sell you the hole in the middle.',hurt:'Then go and drink out of his.'},
 {id:'melitta',name:'Melitta',what:'Wool and cloaks',trade:'cloth',at:[-344.1,-375.1,3.19],hours:[7,17],sells:{wool:4,tunic:2,cloak:1,ribbon:6,dye:2,linen:1},buys:{wool:.74,linen:.72,dye:.7,cloak:.66,tunic:.66,ribbon:.66},patience:5,likes:['flaw','season'],sore:['plain'],
  who:w(2023,0x4f6275,0xe8d9ae),
  greet:['Feel it. No, with the back of the hand. The front lies.','Whoever says it is dear has never carded a fleece.'],regular:'Come round to this side, the light is better.',
  talk:['My mother-in-law spins finer than anybody in Kollytos. She tells me so.','She has begun on a wedding cloth. Nobody is getting married. I have not asked.','It is for me, it turns out. For my funeral. She wants it to be right.'],
  yes:'Done. Fold it inwards, against the dust.',no:'At that price the sheep would want it back.',hurt:'Less is not a reason. It is a wish.'},
 {id:'sostratos',name:'Sostratos',what:'Cloaks, worn once',trade:'cloth',at:[-366.9,-348.2,3.19],hours:[8,18],sells:{oldcloak:3,tunic:1,shoes:1,mat:2},buys:{oldcloak:.74,cloak:.72,tunic:.72,shoes:.66,hide:.66},patience:3,likes:['flaw','measure'],sore:['ship'],dear:1.04,
  who:m(2039,0x6d5a7a,0xe4d4a8,{dress:'himation',tall:1.02,head:'C'}),
  greet:['Worn once. By a careful man, and in the shade.','I do not ask where they come from. They do not ask where I do.'],regular:'For you I have something at the bottom. Do not say that I said it.',
  talk:['A cloak remembers its shoulders. I turn them round, so that they forget.','A man bought back his own from me last winter. He said it had got better.','He knew. Of course he knew. He asked after my children.'],
  yes:'Yes. Put it on and walk off, before somebody admires it.',no:'The moths would not come for that.',hurt:'Lower your voice. This is a respectable stall.'},
 {id:'moschion',name:'Moschion',what:'Oil',trade:'oil',at:[-342.8,-349.4,3.19],hours:[7,18],sells:{oil:8,olives:5,perfume:1},buys:{oil:.74,olives:.72,perfume:.66},patience:4,likes:['harbour','season'],sore:['measure'],thumb:true,
  who:m(2053,0x6b7040,0xd8cba6,{age:'elder',head:'A'}),
  greet:['From old trees. My grandfather planted them, and complained about them.','Smell first. The nose has never been in debt.'],regular:'The good jar is under the bench. I had to look at you first.',
  talk:['Forty trees outside the wall. I have not seen them for eight years. I have been told about them.','A man who runs at night says that thirty are standing. He gets a flask when he says thirty.','He said thirty-one yesterday. A shoot. I gave him two.'],
  yes:'Hold the flask straight. There.',no:'For that you may smell it.',hurt:'My measure was my father’s measure.'},
 {id:'zopyros',name:'Zopyros',what:'Wine',trade:'wine',at:[-361.3,-344.9,.05],hours:[8,20],sells:{wine:6,chian:2,cup:2},buys:{wine:.7,chian:.75,honey:.66},patience:4,likes:['regular','bulk'],sore:['flaw'],
  who:m(2063,0x7a2f3a,0xe0cfa4,{age:'elder',head:'C',tall:.97}),
  greet:['A mouthful costs nothing. The second mouthful costs what the first one saved you.','Three of water to one of this, and nobody will quarrel before midnight.'],regular:'Sit, if you can find where.',
  talk:['I water it when it has been paid for. Not before. There is an order to things.','They say the wine at sea was half water. My son writes that it was the better half.','He is back in spring. He will want to know why I kept his cup out.'],
  yes:'Well. Drink it with somebody.',no:'I have vinegar for that.',hurt:'Lees are not a fault. Lees are the wine sitting down.'},
 {id:'kittos',name:'Kittos',what:'Iron and bronze',trade:'metal',at:[-383.9,-454,1.52],hours:[6.5,17],sells:{knife:5,nails:8,hoe:2,chisel:2},buys:{knife:.72,nails:.72,chisel:.72,hoe:.72,charcoal:.75},patience:4,likes:['harbour','bulk'],sore:['flaw'],
  who:m(2069,0x4b3a30,0x8c7653,{bare:true,shod:false,tall:1.03}),
  greet:['Bend it. If it stays bent, I made it for somebody else.','Mind the edge. The last man did not.'],regular:'Still have all your fingers. Good customer.',
  talk:['Everybody wants spear-points. I make nails. Nobody was ever made to stand in a row with a nail.','A clerk came for my hammers. For the ships. I gave him the bad one.','He brought it back. He said it was the wrong war for it.'],
  yes:'Fine. It wants oil, not water.',no:'The charcoal alone cost me that.',hurt:'That is not a crack. That is where I hit it.'},
 {id:'hermon',name:'Hermon',what:'Seed and plants',trade:'plants',at:[-372.1,-344.4,.05],hours:[6.5,14],sells:{seeds:6,cutting:3,vine:4,seedbarley:4,garland:4},buys:{seeds:.66,straw:.66,seedbarley:.7},patience:5,likes:['season','friend'],sore:['rival'],
  who:m(2081,0x5f6f4f,0xcdbf9f,{age:'elder',shod:false,wears:['strawHat']}),
  greet:['Not that one. That one is dead. I keep it for company.','Everything here is alive. Some of it is waiting for you to go away first.'],regular:'How is it? Has it got a leaf? Do not tell me if not.',
  talk:['One plants an olive for somebody one will never meet. It is the only polite thing people do.','They cut mine in the first year of the war. It came again from the root. I bring cuttings of it.','That is the one you were looking at. Go on. It does not know that it is history.'],
  yes:'Keep the root wet and leave it alone. Most people cannot leave it alone.',no:'It took four years to get that tall.',hurt:'Then plant his.'},
 {id:'kleiso',name:'Kleiso',what:'Garlands',trade:'garlands',at:[-357.74,-473.9,.1],hours:[6.5,19],sells:{garland:9,ribbon:5,incense:3,perfume:1},buys:{ribbon:.66,incense:.72,perfume:.7},patience:3,deals:'late',likes:['late','friend'],sore:['measure'],
  who:w(2087,0x7c8a5a,0xe8d9ae,{age:'youth'}),
  greet:['For a wedding, a god or a mistake?','Myrtle. It stays green longer than most feelings.'],regular:'I have kept one back. Do not get ideas, it is crooked.',
  talk:['My mother sold here. After the plague year there were five of us and one basket.','Four of us are married now. I have the basket.','Somebody asked me to keep one for myself. I said they were two for an obol.'],
  yes:'Bow your head. There.',no:'It will be hay by tomorrow. It is not hay yet.',hurt:'You want to weigh a garland.'},
 {id:'kallisto',name:'Kallisto',what:'Meal, beans, garlic',trade:'meal',at:[-325.2,-327.9,0],hours:[6,15],sells:{barley:9,beans:5,garlic:9,onions:9,figs:6},buys:{barley:.7,beans:.7,garlic:.72,onions:.7,figs:.7},patience:4,likes:['harbour','bulk'],sore:['measure'],thumb:true,
  who:w(2099,0x8a6a3a,0x5a3a26,{age:'elder',tall:.93}),
  greet:['Heaped or level? Level. Everybody says level, and then they look at me.','Garlic from Megara, when there was a Megara. Now it is from my cousin.'],regular:'Your bag is as clean as ever. Is there nobody at home?',
  talk:['The levelling stick is mine. A man wanted to buy it. Who buys a stick?','Somebody who would like it to be a little rounder on one side. That is who.','I burned it. I cut a new one, straight. I have been poorer ever since and I sleep.'],
  yes:'Hold it open. Wider.',no:'I also eat.',hurt:'You think I have a thumb? Everybody has a thumb.'},
 {id:'plangon',name:'Plangon',what:'Bread',trade:'bread',at:[-313.1,-322.6,0],hours:[5.5,13],sells:{bread:14,honey:2},buys:{honey:.7,wheat:.66},patience:2,deals:'fixed',likes:['regular','friend'],sore:['rival','flaw','plain'],
  who:w(2111,0xa08a62,0x7a2f2a,{tall:1.03}),
  greet:['One obol. It was one obol for my mother and it will be one obol until it is not.','You touch it, you buy it.'],regular:'The dark one. I know.',
  talk:['A man knocked over my tray with a torch once. Drunk, at noon. I took him before the officers, with my witness.','He paid. He also danced. The whole market saw it, so I consider that he paid twice.','Now he buys here. One loaf, every day. We have never mentioned it.'],
  yes:'There.',no:'One obol.',hurt:'Then eat his. And come to me afterwards for your teeth.'},
 {id:'dexias',name:'Dexias',what:'Shoes and leather',trade:'leather',at:[-391.5,-356.4,1.99],hours:[7,17],sells:{shoes:3,hide:2,rope:2},buys:{hide:.75,shoes:.66},patience:4,likes:['bulk','friend'],sore:['season'],
  who:m(2113,0x5e4630,0xb79c6c,{age:'elder',head:'A'}),
  greet:['Stand on the leather. Both feet. No, stand as you stand.','I can tell you what a man does from his heels. You used to carry things.'],regular:'Let me see the left one. You still come down on the outside.',
  talk:['There was a man in the next shop who talked with everybody and cut leather while he did it. The shoes were ordinary.','People came from Thebes for the talk. Nobody ever came for the shoes.','They come to me for the shoes. It is very quiet here.'],
  yes:'Wet them once and walk them dry.',no:'Then go barefoot. There is a philosopher who does it.',hurt:'Feet have no season.'},
 {id:'chairias',name:'Chairias',what:'Fowls, goats and worse',trade:'beasts',at:[-683,-805.6,5.49],hours:[6,14],sells:{hen:4,goat:1,piglet:2,donkey:1,cheese:3,straw:5},buys:{hen:.7,goat:.7,piglet:.7,cheese:.7},patience:5,likes:['flaw','bulk'],sore:['friend'],dear:1.05,
  who:m(2129,0x7a6a52,0x4c3f30,{shod:false,wears:['pilos'],tall:.96}),
  greet:['She lays when she is happy. I do not know what makes her happy.','That one is not limping. That one is thinking.'],regular:'She is still here. She asked after you.',
  talk:['I sold the grey donkey four times. He knows the way back.','The fifth man stayed with him the first night. Slept beside him. The donkey never came.','I go past there sometimes. He looks at me as if I had been the donkey.'],
  yes:'Yours. Do not run after her. Sit down and she comes.',no:'She heard that.',hurt:'I have no friends in the trade. Nobody has.'},
 // ---- the Kerameikos, on both sides of the gate ----
 {id:'nannion',name:'Nannion',what:'Kitchen pots and lamps',trade:'pots',at:[-734.7,-744.6,-.41],hours:[7,18],sells:{pot:8,lamp:9,jug:4,cup:4,figurine:3,doll:2},buys:{pot:.72,lamp:.72,jug:.7,cup:.7,clay:.7,painted:.66},patience:4,likes:['flaw','late'],sore:['harbour'],
  who:w(2131,0x93402c,0xe0cfa4),
  greet:['Seconds, all of them. So am I.','That one leans. Put it where the shelf leans the other way.'],regular:'I put the lids together for you. They nearly match.',
  talk:['People want to be buried with the good white ones. They cook in mine for forty years and are buried with a stranger’s.','An old man bought a cooking pot for his wife’s grave. I thought he had made a mistake.','He had not. He said she would know what to do with it.'],
  yes:'Carry it under the belly, not by the ear.',no:'It is cracked, not free.',hurt:'The harbour. Then walk to the harbour.'},
 {id:'teisias',name:'Teisias',what:'Bricks, tiles and lime',trade:'building',at:[-621.6,-615.9,1.97],hours:[6,16],sells:{brick:6,tiles:5,lime:6,stone:6,straw:8,nails:4},buys:{tiles:.74,straw:.7,nails:.66,timber:.72},patience:4,likes:['bulk','season'],sore:['flaw'],
  who:m(2141,0xa58d63,0x5e4630,{bare:true,shod:false,tall:1.01}),
  greet:['How long is the wall? No, how long is it really?','Four weeks in the sun. In winter I sell you mud and we both know it.'],regular:'Still standing? Then I did it too well.',
  talk:['The tiles are from houses in Oion. The people live inside the walls now. The roofs followed them.','I found a child’s hand in one. Pressed in, when it was wet. That one I do not sell.','A woman came and asked whether I had tiles from Oion. I showed her that one first.'],
  yes:'They will be at your door before you are.',no:'Then live in a tent. Many do.',hurt:'It is a brick. It is meant to look like that.'},
 // ---- Melite ----
 {id:'gryllion',name:'Gryllion',what:'Fish',trade:'fish',at:[-767.3,-111.6,2.01],hours:[7.5,15],sells:{fish:12,eel:1,saltfish:3},buys:{fish:.75,saltfish:.74,eel:.72},patience:3,deals:'late',likes:['late','flaw'],sore:['rival'],bell:7.5,
  who:m(2143,0x3f5a6b,0xcfc4a2,{shod:false,tall:1.02,head:'C'}),
  greet:['Look her in the eye. Clear as a bride.','This morning she was in the sea and had plans.'],regular:'For you, the ones from the bottom of the basket. The bottom is the good end.',
  talk:['I ring and they run. Speech-writers, grandmothers. I have seen a priest use his elbows.','My father blew a shell. Nobody ran for a shell. The bell was the only idea he ever had, and he had it on the last day.','I ring it once for him, before I ring it for them. You will have thought that my hand slipped.'],
  yes:'Wrap her in leaves and walk quickly.',no:'She would turn over, if she could.',hurt:'Then his fish is older than his jokes.'},
 {id:'tibeios',name:'Tibeios',what:'Charcoal and firewood',trade:'fuel',at:[-839,141.7,-2],hours:[6,17],sells:{charcoal:8,wood:12,pitch:1},buys:{charcoal:.72,wood:.7},patience:3,likes:['harbour','flaw'],sore:['friend'],thumb:true,
  who:m(2153,0x2b2622,0x5a4a3a,{bare:true,shod:false}),
  greet:['Do not lean on anything.','It is dry. Knock two together. Hear that? Like cups.'],regular:'You have washed. I will put it in the sack for you.',
  talk:['My children know me by my teeth.','I washed once, for my sister’s wedding. The dog bit me.','She had a girl. She holds her out to me, and the girl laughs. White cloth and all.'],
  yes:'Heavier than it looks. No. Lighter. You know what I mean.',no:'Burn your furniture.',hurt:'I have no time. I have a fire that must not burn.'},
 {id:'hegias',name:'Hegias',what:'Papyrus, tablets, old books',trade:'writing',at:[-837.6,138.8,-2],hours:[9,18],sells:{papyrus:2,tablet:3,book:2},buys:{papyrus:.75,tablet:.66,book:.7},patience:5,likes:['season','friend','flaw'],sore:['bulk'],dear:1.05,
  who:m(2161,0xcfc6ae,0x3d5063,{dress:'himation',age:'elder',head:'A'}),
  greet:['You may read down to the join. After that it is a purchase.','Second hand. All thinking is.'],regular:'I have turned one to the place where you stopped.',
  talk:['Anaxagoras goes for a drachma. The sun is a hot stone, it says. People buy it and look up.','A boy reads here every day, standing. He has got through half of Homer and has not bought a comma.','He was not here yesterday. I have kept the roll open.'],
  yes:'Roll it to the right. The other way it sulks.',no:'It is one sheet. It came from Egypt.',hurt:'One does not buy books by the armful. One is not a mule.'},
 {id:'rhode',name:'Rhode',what:'Clay figures, scent and dolls',trade:'gifts',at:[-764.9,-106.2,2.02],hours:[8,18],sells:{figurine:6,doll:3,perfume:2,incense:3,ribbon:4},buys:{figurine:.7,doll:.7,perfume:.72,incense:.72,painted:.72},patience:4,likes:['friend','late'],sore:['flaw'],
  who:w(2179,0x9a5a6a,0xe8d9ae,{age:'elder',tall:.95}),
  greet:['For a goddess or for a girl? The goddess is cheaper.','Shake her. She dances. After that one has to buy her, I think.'],regular:'Look, a new face. I mean the doll.',
  talk:['Girls give their dolls to Artemis before the wedding. Some come back in the evening and ask me for another.','I sell it to them wrapped. I say it is for a niece. Everybody has a niece.','I have one at home. I am sixty. She is for a niece.'],
  yes:'In wool, so that her arms do not come off.',no:'She is worth more than that to somebody.',hurt:'Nobody’s nose is quite right.'},
 // ---- by the gate to the Long Walls ----
 {id:'philon',name:'Philon',what:'Cheese',trade:'cheese',at:[-1125.9,355.1,.94],hours:[6,15],sells:{cheese:7,honey:2,figs:5,olives:3,sausage:4},buys:{cheese:.74,honey:.74,figs:.7},patience:4,likes:['regular','season'],sore:['late'],
  who:m(2203,0xb9a27a,0x6a4a2c,{shod:false,wears:['strawHat'],tall:.98}),
  greet:['Goat. The sheep is finished. The sheep are finished.','Taste. No, chew. You are not a dog.'],regular:'The hard one, for the road. I have cut the rind.',
  talk:['Everybody who comes down that road is going somewhere. I see them twice. Bread out, bread back.','There was a man who took a cheese every morning for his ship. A whole one. Now I cut it into four and sell it slowly.','I still make one whole. In case.'],
  yes:'Keep it off the ground. It attracts friends.',no:'The goat would give you a look.',hurt:'It does not get worse in the afternoon. It gets better.'},
 {id:'bion',name:'Bion',what:'Rope, baskets and saddles',trade:'baskets',at:[-1112.6,348,.95],hours:[6,17],sells:{basket:5,rope:5,mat:5,stool:3,chest:1,net:1},buys:{rope:.72,basket:.66,mat:.66,hide:.74},patience:4,likes:['harbour','bulk'],sore:['season'],
  who:m(2207,0x6f5a3c,0x3a4f6b,{age:'elder',shod:true}),
  greet:['Pull. Harder. That is what the donkey will do.','If it creaks, it holds. When it stops creaking, step aside.'],regular:'How is the strap? I dreamed about that strap.',
  talk:['Forty stades down and forty back. I have made the straps for that road for thirty years and I have never seen the sea.','They say one smells it before one sees it. I have smelled it on the baskets.','My daughter offered to take me on the cart. I said, what if I like it.'],
  yes:'Tie it here, not there. There it eats the wood.',no:'You would pay that for the knot alone.',hurt:'Rope does not ripen.'},
 // ---- Piraeus ----
 {id:'parmenon',name:'Parmenon',what:'Grain, by the sample',trade:'grain',at:[-7286.5,3021.2,-1.8],stand:[-7285.6,3021.4],hours:[7,17],place:'port',sells:{wheat:12,barley:12,beans:6,seedbarley:4},buys:{oil:.75,honey:.75,wheat:.6},patience:4,likes:['ship','bulk'],sore:['measure'],
  who:m(2213,0xe0d6bd,0x2f425f,{dress:'himation',tall:1.02,head:'C'}),
  greet:['Put your hand in. All the way to the wrist. The top is always handsome.','This is the sample. The rest looks like the sample, or I look like a thief.'],regular:'Your hand first, as always. I washed the sack for you.',
  talk:['Two thirds must go up to the city, by law. One third may stay here. The scribe counts, and I count the scribe.','I have a brother at Pantikapaion. He writes about the harvest there, and by evening I know what bread costs here in a month.','He has not written since the new moon. I have bought nothing today.'],
  yes:'Level, and let it settle. I am in no hurry. The sea is in a hurry.',no:'It has come further than you have.',hurt:'The bronze stands over there. Go and pour it yourself.'},
 {id:'sosibia',name:'Sosibia',what:'Salt fish',trade:'saltfish',at:[-7304.2,3075,-1.9],stand:[-7302.95,3075.45],hours:[6.5,17],place:'port',sells:{saltfish:8,rope:4,garlic:6},buys:{garlic:.75,onions:.72,jar:.75,pot:.72},patience:4,likes:['bulk','flaw'],sore:['late'],
  who:w(2221,0x3d5063,0xcfc4a2,{age:'elder',tall:1.0}),
  greet:['One gets used to it. I have been told that I have not noticed how much.','Tunny. From the narrows, where they are so thick that one could walk.'],regular:'Stand to windward, you know where.',
  talk:['My husband salted, I sold. He lost his sense of smell. It was a happy marriage.','When he was dying he said that he could smell the sea. I opened a jar for him. He said, no, the other one.','I go and stand there sometimes. The other one.'],
  yes:'Keep it in the shade. Keep yourself in the wind.',no:'It has travelled for eleven days, and so has the salt.',hurt:'It is salt fish. It does not know what time it is.'},
 {id:'kydon',name:'Kydon',what:'Timber, pitch and hides',trade:'timber',at:[-7298.9,3078.7,-1.9],stand:[-7298.4,3078.85],hours:[6.5,17],place:'port',sells:{timber:5,pitch:5,hide:3,nails:6},buys:{timber:.6,charcoal:.74,wood:.74,knife:.72},patience:4,likes:['bulk','ship'],sore:['friend'],
  who:m(2237,0x54392a,0x8c7653,{shod:true,tall:1.04}),
  greet:['Macedonian. Straight as an oath, when it was cut.','That one was a mast. It still leans into the wind.'],regular:'I have turned the good side up for you. Then I turned it down again, it is only honest.',
  talk:['The navy takes what is long. I live from what is short.','They took a beam that I had promised to a man for his roof. For an oar bench. He came and looked at the ship.','He says he sleeps better. That his roof is out there.'],
  yes:'I send it up with the carts. Pay the man nothing, he will ask.',no:'A tree stood eighty years for that.',hurt:'I knew your sort when the forests belonged to us.'},
 {id:'battos',name:'Battos',what:'Papyrus, linen, incense',trade:'overseas',at:[-7280.4,3004.5,-1.9],stand:[-7279.4,3004.85],hours:[8,17],place:'port',sells:{papyrus:4,linen:3,incense:5,dye:4,perfume:2},buys:{painted:.75,honey:.75,figurine:.72,cup:.72},patience:5,likes:['ship','season'],sore:['rival'],dear:1.03,
  who:m(2239,0x9c7b3c,0x2f425f,{dress:'himation',head:'A',tall:.99}),
  greet:['Egypt, Arabia, and that basket is from Aigina. I am honest about the basket.','Everything here has been wet once. I will show you where.'],regular:'Now it gets expensive. You have learned what is good.',
  talk:['In Kyrene, where I was born, it rains through a hole in the sky. I have stopped telling people. They look at my scales.','A ship’s master bought a painted cup from me to take home to Naukratis. It had been made up there, by your gate. It has seen more than you have.','He sent word. His wife drinks from it and says that Athens must be a quiet place.'],
  yes:'Out of the damp, away from mice, and not beside the fish.',no:'It has come through two wars for that.',hurt:'A cheaper one has been cheaper for a reason.'},
];
export const byId=new Map(sellers.map(s=>[s.id,s]));
/** Those who deal in money and measure, not in goods. */
export const tables={
  bank:{id:'bank',name:'Stephanos',what:'Money-changer',at:[-281.9,-287.5,2.96],hours:[8,17]},
  tester:{id:'tester',name:'Leukon',what:'The tester of coins',at:[-375,-502.15,.2],hours:[8,16]},
  bronze:{id:'bronze',name:'the bronze measures',what:'The city’s measures',at:[-377.6,-372,1.55],hours:[7,18]},
  officers:{id:'officers',name:'the market officers',what:'Market officers',at:[-364.9,-431.2,1.35],hours:[8,17]},
};
export const open=(s,h)=>h>=s.hours[0]&&h<s.hours[1];
/** What he has on his counter in the morning. In a siege there is little of what is eaten. */
export function stock(s,slot){
  // On some days there is no grain at all.
  const w=siege(slot),none=w&&supply(slot)===0,grain=new Set(['wheat','barley','bread','beans']),lean=new Set(['wheat','barley','bread','beans','saltfish','cheese','sausage','garlic','onions','figs','olives','oil','eel','honey','hen','goat','piglet']);
  return Object.fromEntries(Object.entries(s.sells).map(([id,n])=>[id,none&&grain.has(id)?0:w&&lean.has(id)?Math.max(id==='bread'?2:id==='barley'?1:0,Math.round(n*(.6-.09*w))):n]));
}
/** Is his measure short today? Known by nobody until somebody pours it into the bronze. */
export const measured=new Set(['barley','wheat','beans','oil','olives','wine','charcoal','seedbarley']);
export const short=(s,slot)=>!!s.thumb&&(slot*7+s.id.length*3)%4===1;
/** Something on his counter that is not as it should be, today. */
export const faultsOf={cup:'A hair of a crack beside the handle.',jug:'It drips. The lip has a nick.',jar:'It leans, and one handle was put on by somebody in a hurry.',pot:'A stone has burst out of the clay, low down.',lamp:'The wick hole is nearly closed.',painted:'The horse has five legs, if one counts.',cloak:'A moth has been in the hem.',oldcloak:'A darn under the arm, in the wrong brown.',tunic:'One side is a finger shorter.',wool:'Burrs, on the inside, where the fleece was folded.',linen:'A water stain runs along the fold.',shoes:'The left one was cut from a thinner piece.',oil:'It is cloudy at the bottom.',wine:'It smells of the last thing that was in the jug.',chian:'The seal has been pressed twice.',knife:'The rivet moves.',hoe:'One prong was mended.',chisel:'Two of the teeth are soft.',basket:'The rim is tied with something green. It will shrink.',rope:'Three strands, and one of them is old.',timber:'A knot, right where it will bear the load.',tiles:'One in ten has been in a fire.',hide:'A scar across the back. The ox had a life.',papyrus:'Two strips have come apart at the edge.',eel:'It has not moved for some time.',hen:'She has fewer feathers behind than in front.',goat:'She is older than he says. Look at the teeth.',donkey:'He puts one foot down as if it were hot.',piglet:'One ear is a different size.',saltfish:'The salt is brown at the rim.',figurine:'The mould has worn her smile away.',stool:'It rocks.',chest:'The lid closes, if one is firm with it.',net:'Somebody has mended it who had never seen a net.',tablet:'The wax is thin, and one reads the wood.',book:'Four columns are missing, and the last one.',perfume:'The stopper has been out.',charcoal:'It is heavier than it should be.',pitch:'There is sand in it.',cheese:'The mould is on the outside, so far.',cutting:'The root is dry on one side.'};
