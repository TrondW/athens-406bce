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
  greet:['Pick it up, have a look, knock on it. If it rings, it’s sound. What are you after?','Cups, jugs, lamps. It all came out of the kiln this month, and I can do you a price on three.'],regular:'You again. Don’t tell me you’ve broken one already.',
  talk:['You like that one? The handle’s mine and the cup’s my brother’s. We don’t speak, him and me, so he leaves them on the bench and I collect them.','What did we fall out over? Jugs. He says a good jug is one that stands up straight. I say it’s one that pours. That was the year of the big rain.','He sent a jug round to me yesterday, with no message. I filled it up and tried it, and it pours beautifully. I could have thrown it at the wall.'],
  yes:'All right, done. Take it away before I change my mind.',no:'For that money I could let you have the hole in the middle.',hurt:'Then go and buy it from him, if you think his are so good.'},
 {id:'melitta',name:'Melitta',what:'Wool and cloaks',trade:'cloth',at:[-344.1,-375.1,3.19],hours:[7,17],sells:{wool:4,tunic:2,cloak:1,ribbon:6,dye:2,linen:1},buys:{wool:.74,linen:.72,dye:.7,cloak:.66,tunic:.66,ribbon:.66},patience:5,likes:['flaw','season'],sore:['plain'],
  who:w(2023,0x4f6275,0xe8d9ae),
  greet:['Have a feel. No, use the back of your hand, it’s better.','It’s all from this spring’s shearing. And before you say it’s dear, have you ever carded a fleece?'],regular:'Come round this side, the light’s better.',
  talk:['My mother-in-law spins finer than anybody in Kollytos. It’s true, unfortunately. She tells me herself.','She’s started on a wedding cloth now. We haven’t got anybody getting married. I’m a bit afraid to ask.','I did ask, in the end. It’s for her funeral, not for a wedding. She wants to do it herself, because she doesn’t trust me with the border.'],
  yes:'Done. Fold it with the good side in, or the dust gets at it.',no:'I can’t do that. I’d be paying you to take it away.',hurt:'I spent the whole winter on that. Go and find it cheaper, then.'},
 {id:'sostratos',name:'Sostratos',what:'Cloaks, worn once',trade:'cloth',at:[-366.9,-348.2,3.19],hours:[8,18],sells:{oldcloak:3,tunic:1,shoes:1,mat:2},buys:{oldcloak:.74,cloak:.72,tunic:.72,shoes:.66,hide:.66},patience:3,likes:['flaw','measure'],sore:['ship'],dear:1.04,
  who:m(2039,0x6d5a7a,0xe4d4a8,{dress:'himation',tall:1.02,head:'C'}),
  greet:['Worn once, that one. A very careful gentleman.','Lovely things today. Don’t ask me where I get them, my friend, I can’t remember.'],regular:'I’ve got something for you, right at the bottom. Wait till that man’s gone.',
  talk:['I always turn them inside out for a day or two before I hang them up. People come past, you see, and recognise things.','I had a man in here last winter who bought back his own cloak. He said it had got better.','He knew perfectly well. He stood there and paid me, and he asked after my children. I couldn’t sleep that night.'],
  yes:'Yours. Put it on now, I should, and go home the other way.',no:'For that? I’d sooner give it to the moths.',hurt:'Would you keep your voice down, please. This is a respectable stall.'},
 {id:'moschion',name:'Moschion',what:'Oil',trade:'oil',at:[-342.8,-349.4,3.19],hours:[7,18],sells:{oil:8,olives:5,perfume:1},buys:{oil:.74,olives:.72,perfume:.66},patience:4,likes:['harbour','season'],sore:['measure'],thumb:true,
  who:m(2053,0x6b7040,0xd8cba6,{age:'elder',head:'A'}),
  greet:['It’s from my grandfather’s trees. Have a taste.','Smell it first. If you don’t like the smell, you won’t like the oil.'],regular:'I’ve got the good jar under the bench. Wait, I’ll get it out for you.',
  talk:['I’ve got thirty trees outside the wall. I haven’t seen them for eight years.','There’s a man who gets out there at night, and he tells me how they are. Thirty still standing, he says. I give him a flask for that.','Yesterday he told me thirty-one. One of the stumps has put up a shoot. I gave him two flasks.'],
  yes:'Hold it straight. Straight. There we are.',no:'For that you can have a sniff of it.',hurt:'That was my father’s measure, and nobody ever complained about it.'},
 {id:'zopyros',name:'Zopyros',what:'Wine',trade:'wine',at:[-361.3,-344.9,.05],hours:[8,20],sells:{wine:6,chian:2,cup:2},buys:{wine:.7,chian:.75,honey:.66},patience:4,likes:['regular','bulk'],sore:['flaw'],
  who:m(2063,0x7a2f3a,0xe0cfa4,{age:'elder',head:'C',tall:.97}),
  greet:['Try that. No, that’s free. It’s the next one that you pay for.','Three parts water to one of this, and you’ll still be able to walk home.'],regular:'Sit down, if you can find anything to sit on.',
  talk:['Yes, I put water in it. After you’ve paid, and I tell you so. The man over there does it before.','My boy’s with the fleet. He writes that the wine’s half water out there. He says it’s the better half.','He’s coming home in the spring. I’ve been keeping his cup on the shelf. The wife says that brings bad luck, so now I’ve got it in the box here.'],
  yes:'There you go. Don’t drink it by yourself.',no:'I’ve got some vinegar you can have for that.',hurt:'That’s only the lees. Let it stand for a bit, and it’ll clear.'},
 {id:'kittos',name:'Kittos',what:'Iron and bronze',trade:'metal',at:[-383.9,-454,1.52],hours:[6.5,17],sells:{knife:5,nails:8,hoe:2,chisel:2},buys:{knife:.72,nails:.72,chisel:.72,hoe:.72,charcoal:.75},patience:4,likes:['harbour','bulk'],sore:['flaw'],
  who:m(2069,0x4b3a30,0x8c7653,{bare:true,shod:false,tall:1.03}),
  greet:['Go on, bend it. It’ll spring back. If it doesn’t, I’ll give you another.','Mind the edge on that. I’ve had one man bleeding here already today.'],regular:'Still got all your fingers? Good man.',
  talk:['It’s all spear-points, now. I do nails. Somebody’s got to do nails.','They sent a clerk round for my hammers, for the ships. I’ve got four. I gave him the bad one.','He brought it back this morning. He said the head had come off and gone in the harbour, so what he’d brought me was the stick.'],
  yes:'Right. Oil it, don’t leave it wet.',no:'I paid that for the charcoal.',hurt:'That isn’t a crack. That’s where the hammer went.'},
 {id:'hermon',name:'Hermon',what:'Seed and plants',trade:'plants',at:[-372.1,-344.4,.05],hours:[6.5,14],sells:{seeds:6,cutting:3,vine:4,seedbarley:4,garland:4},buys:{seeds:.66,straw:.66,seedbarley:.7},patience:5,likes:['season','friend'],sore:['rival'],
  who:m(2081,0x5f6f4f,0xcdbf9f,{age:'elder',shod:false,wears:['strawHat']}),
  greet:['Not that one. That one’s dead, I just haven’t told it yet.','It’s all alive, this. Don’t poke at the roots, please.'],regular:'How is it? Has it got a leaf yet?',
  talk:['You put in an olive, and it takes fifteen years before you get anything worth having. I’m sixty-three. I still put them in.','They cut ours down in the first year of the war. It came up again from the root. These are all cuttings off that one.','That one there is, too. I’d started to think nobody was going to want it.'],
  yes:'Keep the root damp, and then leave it alone. Don’t keep pulling it up to look.',no:'It took me four years to get it that tall.',hurt:'Then go and get one of his, and see if it comes up.'},
 {id:'kleiso',name:'Kleiso',what:'Garlands',trade:'garlands',at:[-357.74,-473.9,.1],hours:[6.5,19],sells:{garland:9,ribbon:5,incense:3,perfume:1},buys:{ribbon:.66,incense:.72,perfume:.7},patience:3,deals:'late',likes:['late','friend'],sore:['measure'],
  who:w(2087,0x7c8a5a,0xe8d9ae,{age:'youth'}),
  greet:['Is it for a wedding? For a god? For a girl? I’ve got something for all of them.','That’s myrtle. It stays green for days, if you keep it in water.'],regular:'I’ve kept one for you. It’s a bit crooked, so it’s cheap.',
  talk:['My mother used to sit here. There were five of us girls, after the plague year, and one basket.','The other four have got married. So I got the basket.','A man said to me yesterday that I ought to keep one back for myself. I didn’t know what to say, so I told him they were two for an obol. And he bought two.'],
  yes:'Bend down. There, that looks nice.',no:'I know it’ll be dead by tomorrow. It isn’t dead yet.',hurt:'You want me to weigh a garland?'},
 {id:'kallisto',name:'Kallisto',what:'Meal, beans, garlic',trade:'meal',at:[-325.2,-327.9,0],hours:[6,15],sells:{barley:9,beans:5,garlic:9,onions:9,figs:6},buys:{barley:.7,beans:.7,garlic:.72,onions:.7,figs:.7},patience:4,likes:['harbour','bulk'],sore:['measure'],thumb:true,
  who:w(2099,0x8a6a3a,0x5a3a26,{age:'elder',tall:.93}),
  greet:['How much do you want? Level or heaped? Heaped is more.','Garlic. It used to come from Megara. Now it comes from my cousin.'],regular:'Your bag’s empty again. Doesn’t anybody feed you?',
  talk:['You see that stick, that I level the measure off with? A man wanted to buy it off me. A stick, I ask you. I couldn’t think why.','Then I looked at it. It’s got a bend in it, and it takes a bit off the top every time. I’ve been cheating people for years, and I never knew.','So I burned it, and I cut a new one. I’m down two obols a day. My husband says I’m mad.'],
  yes:'Hold the bag open. Wider.',no:'I’ve got to eat as well, you know.',hurt:'What do you mean, my thumb? Where else am I supposed to put it?'},
 {id:'plangon',name:'Plangon',what:'Bread',trade:'bread',at:[-313.1,-322.6,0],hours:[5.5,13],sells:{bread:14,honey:2},buys:{honey:.7,wheat:.66},patience:2,deals:'fixed',likes:['regular','friend'],sore:['rival','flaw','plain'],
  who:w(2111,0xa08a62,0x7a2f2a,{tall:1.03}),
  greet:['It’s an obol. It was an obol for my mother, and it’s an obol now.','If you touch it, you’ve bought it.'],regular:'The dark one, isn’t it? I’ve kept it back for you.',
  talk:['There was a man who knocked my tray over once. He’d been up all night drinking, and he had a torch with him, at noon. I had him up before the market officers.','He had to pay me for the lot. And then he danced, right there in front of everybody. I don’t think he meant to.','He buys from me now. One loaf, every day. We don’t talk about it.'],
  yes:'There you are.',no:'It’s an obol.',hurt:'Buy his, then. There’s sand in it, but you go ahead.'},
 {id:'dexias',name:'Dexias',what:'Shoes and leather',trade:'leather',at:[-391.5,-356.4,1.99],hours:[7,17],sells:{shoes:3,hide:2,rope:2},buys:{hide:.75,shoes:.66},patience:4,likes:['bulk','friend'],sore:['season'],
  who:m(2113,0x5e4630,0xb79c6c,{age:'elder',head:'A'}),
  greet:['Stand on the leather, please. Both feet. No, just stand normally.','You’ve carried a lot in your time, haven’t you? It’s all in the heels.'],regular:'Let’s have a look at the left one. Yes. You still come down on the outside.',
  talk:['The man who used to be next door talked all day long. He cut leather while he did it, and you could tell.','People came down from Thebes to hear him. They’d stand right across my door, and I couldn’t get anybody in.','He’s gone now. It’s very quiet. I hadn’t thought I’d mind.'],
  yes:'Get them wet once, and then walk them dry.',no:'I can’t do it for that. The hide alone was more.',hurt:'People have got feet in summer, too.'},
 {id:'chairias',name:'Chairias',what:'Fowls, goats and worse',trade:'beasts',at:[-683,-805.6,5.49],hours:[6,14],sells:{hen:4,goat:1,piglet:2,donkey:1,cheese:3,straw:5},buys:{hen:.7,goat:.7,piglet:.7,cheese:.7},patience:5,likes:['flaw','bulk'],sore:['friend'],dear:1.05,
  who:m(2129,0x7a6a52,0x4c3f30,{shod:false,wears:['pilos'],tall:.96}),
  greet:['She’s a good layer, that one. When she wants to. She hasn’t wanted to today.','He isn’t limping. He’s just standing a bit funny.'],regular:'You again. She’s still here, if that’s what you’ve come about.',
  talk:['I sold the grey donkey four times. He always came home. I made quite a bit out of that donkey.','The fifth man stayed with him the first night. He slept in the straw, right next to him. So he never came back.','I go past there sometimes. I call him, and he looks at me, and then he goes on eating.'],
  yes:'She’s all yours. Hold her by the legs, not by the wing.',no:'I couldn’t. I’ve been feeding her since the spring.',hurt:'Don’t give me that. I haven’t got any friends, I sell donkeys.'},
 // ---- the Kerameikos, on both sides of the gate ----
 {id:'nannion',name:'Nannion',what:'Kitchen pots and lamps',trade:'pots',at:[-734.7,-744.6,-.41],hours:[7,18],sells:{pot:8,lamp:9,jug:4,cup:4,figurine:3,doll:2},buys:{pot:.72,lamp:.72,jug:.7,cup:.7,clay:.7,painted:.66},patience:4,likes:['flaw','late'],sore:['harbour'],
  who:w(2131,0x93402c,0xe0cfa4),
  greet:['They’re all seconds, love. That’s why they’re cheap.','That one leans a bit. Put something under it.'],regular:'I’ve been through the lids for you. There’s one that nearly fits.',
  talk:['They cook in my pots for forty years, and then when they die, they get buried with a nice white one that nobody’s ever used.','I had an old man here. He wanted a cooking pot for his wife’s grave. I said, are you sure? There’s nicer things.','He said, no, she’d want to know where everything was. So I gave him one with a lid.'],
  yes:'Carry it from underneath, not by the ear. The ears come off.',no:'It’s only got a crack in it. It isn’t broken.',hurt:'Then walk all the way down to the harbour for it. It’s a nice day.'},
 {id:'teisias',name:'Teisias',what:'Bricks, tiles and lime',trade:'building',at:[-621.6,-615.9,1.97],hours:[6,16],sells:{brick:6,tiles:5,lime:6,stone:6,straw:8,nails:4},buys:{tiles:.74,straw:.7,nails:.66,timber:.72},patience:4,likes:['bulk','season'],sore:['flaw'],
  who:m(2141,0xa58d63,0x5e4630,{bare:true,shod:false,tall:1.01}),
  greet:['How long’s your wall? No, have you measured it? Go and measure it.','They’ve had a month in the sun, these. Don’t let anybody sell you winter brick.'],regular:'Is it still standing? Good.',
  talk:['Those tiles are off houses out at Oion. The people are all in here now, living in sheds. I went out with a cart and got the roofs.','There’s one with a child’s hand in it, look. He must have leaned on it while it was wet. I’m not selling that one.','A woman came by and asked if I had anything from Oion. I showed her that one. She put her hand on it, and then she went away, and she’s coming back for it tomorrow, with a basket.'],
  yes:'Good. I’ll send them up with the cart.',no:'I can’t. I had to cart them all the way in from Oion.',hurt:'It’s a brick. That’s what they look like.'},
 // ---- Melite ----
 {id:'gryllion',name:'Gryllion',what:'Fish',trade:'fish',at:[-767.3,-111.6,2.01],hours:[7.5,15],sells:{fish:12,eel:1,saltfish:3},buys:{fish:.75,saltfish:.74,eel:.72},patience:3,deals:'late',likes:['late','flaw'],sore:['rival'],bell:7.5,
  who:m(2143,0x3f5a6b,0xcfc4a2,{shod:false,tall:1.02,head:'C'}),
  greet:['Look at that eye. Clear as anything. She was swimming about this morning.','Come on, it’s fresh. It won’t be tomorrow.'],regular:'I’ve kept you a couple back. They’re at the bottom of the basket, under the weed.',
  talk:['You should see them when I ring that bell. They run. I’ve seen a priest use his elbows.','My father had a big shell that he blew. Nobody came. He got the bell the day before he died, so he never saw them do it.','I ring it once for him, before we open. Just quietly. You’ll have thought that I dropped it.'],
  yes:'I’ll wrap it in leaves for you. Go straight home with it.',no:'I was up half the night for that fish.',hurt:'Buy his, then. You’ll smell it before you get home.'},
 {id:'tibeios',name:'Tibeios',what:'Charcoal and firewood',trade:'fuel',at:[-839,141.7,-2],hours:[6,17],sells:{charcoal:8,wood:12,pitch:1},buys:{charcoal:.72,wood:.7},patience:3,likes:['harbour','flaw'],sore:['friend'],thumb:true,
  who:m(2153,0x2b2622,0x5a4a3a,{bare:true,shod:false}),
  greet:['Don’t lean on anything. You’ll be sorry.','It’s dry, this. Listen. Hear that? It rings.'],regular:'You’ve had a wash. I’ll put it in the sack for you.',
  talk:['My children can’t tell when I’m cross. They say I’m black, and all they can see is the teeth.','I had a proper wash once, for my sister’s wedding. The dog didn’t know me. He bit me.','She’s got a baby now, my sister. I said, don’t give her to me, she’s all in white. She just put her in my arms. You never saw such a mess.'],
  yes:'It’s heavier than it looks. Bend your knees.',no:'You’d better burn your furniture, then.',hurt:'I’ve got no time for that. I’ve got a stack burning, and nobody watching it.'},
 {id:'hegias',name:'Hegias',what:'Papyrus, tablets, old books',trade:'writing',at:[-837.6,138.8,-2],hours:[9,18],sells:{papyrus:2,tablet:3,book:2},buys:{papyrus:.75,tablet:.66,book:.7},patience:5,likes:['season','friend','flaw'],sore:['bulk'],dear:1.05,
  who:m(2161,0xcfc6ae,0x3d5063,{dress:'himation',age:'elder',head:'A'}),
  greet:['You can read as far as the join. After that you have to buy it.','Second-hand, all of it. That one’s got somebody’s dinner on it.'],regular:'I’ve left it open for you, just where you stopped.',
  talk:['I’ve got Anaxagoras for a drachma. He says that the sun’s a hot stone. People read that bit, and then they all go out and look up. It’s very bad for the eyes.','There’s a boy who comes and reads here every day, standing up. He’s got through half of Homer. He hasn’t bought a thing.','He didn’t come yesterday, and he didn’t come today. I’ve still got it open at the place.'],
  yes:'Roll it to the right, please. It cracks if you go the other way.',no:'It came all the way from Egypt, that sheet.',hurt:'By the armful? They’re books. You aren’t buying firewood.'},
 {id:'rhode',name:'Rhode',what:'Clay figures, scent and dolls',trade:'gifts',at:[-764.9,-106.2,2.02],hours:[8,18],sells:{figurine:6,doll:3,perfume:2,incense:3,ribbon:4},buys:{figurine:.7,doll:.7,perfume:.72,incense:.72,painted:.72},patience:4,likes:['friend','late'],sore:['flaw'],
  who:w(2179,0x9a5a6a,0xe8d9ae,{age:'elder',tall:.95}),
  greet:['Is it for the goddess or for a little girl? The one for the goddess is cheaper.','Give her a shake. You see? She dances.'],regular:'Come and look, I’ve got some new ones. Aren’t they sweet?',
  talk:['When a girl gets married, she has to give her dolls to Artemis. You get some who come here the same evening and ask me for another one.','I wrap it up well, and I say, that’s for your niece, is it? And they say, yes, for my niece.','I’ve got one at home myself. I’m sixty. She sits on the shelf by the bed, and if anybody comes, she’s my niece’s.'],
  yes:'I’ll put some wool round her, so that her arms don’t come off.',no:'I can’t, my dear. I painted the face twice.',hurt:'Her nose is quite all right. You should see mine.'},
 // ---- by the gate to the Long Walls ----
 {id:'philon',name:'Philon',what:'Cheese',trade:'cheese',at:[-1125.9,355.1,.94],hours:[6,15],sells:{cheese:7,honey:2,figs:5,olives:3,sausage:4},buys:{cheese:.74,honey:.74,figs:.7},patience:4,likes:['regular','season'],sore:['late'],
  who:m(2203,0xb9a27a,0x6a4a2c,{shod:false,wears:['strawHat'],tall:.98}),
  greet:['That’s goat. The sheep’s all gone, I sold the last of it this morning.','Have a taste. Slowly. You have to chew it.'],regular:'The hard one, for on the way? I’ve cut the rind off for you.',
  talk:['I see everybody twice, sitting here. Down to the harbour in the morning, and up again at night.','There was one who took a whole cheese off me every morning, for his ship. He’d throw me the money and catch the cheese. He never missed.','That ship isn’t coming back. I still make a whole one, though. I cut it up at noon, when I’m sure.'],
  yes:'Don’t put it down anywhere. There are dogs.',no:'I can’t. I’ve got goats to feed.',hurt:'It’s cheese. It gets better if you leave it.'},
 {id:'bion',name:'Bion',what:'Rope, baskets and saddles',trade:'baskets',at:[-1112.6,348,.95],hours:[6,17],sells:{basket:5,rope:5,mat:5,stool:3,chest:1,net:1},buys:{rope:.72,basket:.66,mat:.66,hide:.74},patience:4,likes:['harbour','bulk'],sore:['season'],
  who:m(2207,0x6f5a3c,0x3a4f6b,{age:'elder',shod:true}),
  greet:['Pull on it. Harder. The donkey will.','It creaks, but that’s all right. It’s when they stop that you want to look out.'],regular:'How’s that strap? I was lying awake last night, thinking about that strap.',
  talk:['Everything that goes down that road to the harbour is hanging on one of my straps. And I’ve never been down there. I’ve never seen the sea.','You can smell it on the baskets when they come back. It’s a funny smell, isn’t it? Is it all like that?','My daughter says she’ll take me down on the cart. I said, not this month, I’m too busy. She says I’ve been saying that for thirty years.'],
  yes:'Tie it here. Not there, it’ll rub there.',no:'It took me a day and a half to make that.',hurt:'It’s rope. What’s the time of year got to do with it?'},
 // ---- Piraeus ----
 {id:'parmenon',name:'Parmenon',what:'Grain, by the sample',trade:'grain',at:[-7286.5,3021.2,-1.8],stand:[-7285.6,3021.4],hours:[7,17],place:'port',sells:{wheat:12,barley:12,beans:6,seedbarley:4},buys:{oil:.75,honey:.75,wheat:.6},patience:4,likes:['ship','bulk'],sore:['measure'],
  who:m(2213,0xe0d6bd,0x2f425f,{dress:'himation',tall:1.02,head:'C'}),
  greet:['Put your hand in, right down, up to the wrist. Don’t just look at the top.','That’s the sample. If the sack’s any different, you bring it back here, and I’ll eat it.'],regular:'Go on, have a feel, you always do. I’ve opened a fresh one.',
  talk:['Two sacks out of three have to go up to the city. That’s the law. So there’s a clerk standing here who counts my sacks, and I’ve got a boy who counts the clerk.','My brother’s up at Pantikapaion. He writes to me how the harvest looks, and then I know what a loaf’s going to cost here in a month.','I ought to have had a letter by the new moon. I haven’t bought anything today. I don’t like buying when I haven’t heard from him.'],
  yes:'Let it settle, and I’ll top it up. There’s no hurry.',no:'It’s come all the way down from the Bosporos.',hurt:'The bronze ones are over there. You go and pour it yourself, if you don’t trust me.'},
 {id:'sosibia',name:'Sosibia',what:'Salt fish',trade:'saltfish',at:[-7304.2,3075,-1.9],stand:[-7302.95,3075.45],hours:[6.5,17],place:'port',sells:{saltfish:8,rope:4,garlic:6},buys:{garlic:.75,onions:.72,jar:.75,pot:.72},patience:4,likes:['bulk','flaw'],sore:['late'],
  who:w(2221,0x3d5063,0xcfc4a2,{age:'elder',tall:1.0}),
  greet:['You get used to the smell. Give it a moment.','That’s tunny, from the straits. My brother-in-law says you could walk across on their backs.'],regular:'Come round here, love, the wind’s better.',
  talk:['My husband did the salting, and I did the selling. He couldn’t smell a thing by the end. He said that was why we got on so well.','When he was dying, he said he could smell the sea. I thought he wanted a jar opened, so I opened one. He said, no, not that. The other one.','I know what he meant now. I go down and stand there in the mornings, before the carts come. It’s quite a different smell.'],
  yes:'Keep it in the shade, and don’t leave the lid off.',no:'Twelve days on a ship, that’s been. And it isn’t me who owns the ship.',hurt:'It’s salt fish. It’ll be just the same tomorrow.'},
 {id:'kydon',name:'Kydon',what:'Timber, pitch and hides',trade:'timber',at:[-7298.9,3078.7,-1.9],stand:[-7298.4,3078.85],hours:[6.5,17],place:'port',sells:{timber:5,pitch:5,hide:3,nails:6},buys:{timber:.6,charcoal:.74,wood:.74,knife:.72},patience:4,likes:['bulk','ship'],sore:['friend'],
  who:m(2237,0x54392a,0x8c7653,{shod:true,tall:1.04}),
  greet:['That’s Macedonian. Look along it. You won’t get straighter than that.','Mind your shins. That one used to be a mast.'],regular:'I’d turned the good side up for you. Then I thought, no, he’ll look underneath anyway.',
  talk:['The navy gets all the long ones. I get what’s left over.','There was a beam that I’d promised to a man for his roof, and they came and took it for a ship. I had to go up there and tell him.','He came down and had a look at the ship. He walked round her twice. Then he said, all right, and went home. He’s still got a hole in his roof.'],
  yes:'I’ll send it up with the carts. Don’t give the driver anything. He’ll ask.',no:'I can’t. It’s all got to come through the straits now.',hurt:'I’ve heard that one before, friend. What’s the size you want?'},
 {id:'battos',name:'Battos',what:'Papyrus, linen, incense',trade:'overseas',at:[-7280.4,3004.5,-1.9],stand:[-7279.4,3004.85],hours:[8,17],place:'port',sells:{papyrus:4,linen:3,incense:5,dye:4,perfume:2},buys:{painted:.75,honey:.75,figurine:.72,cup:.72},patience:5,likes:['ship','season'],sore:['rival'],dear:1.03,
  who:m(2239,0x9c7b3c,0x2f425f,{dress:'himation',head:'A',tall:.99}),
  greet:['That’s from Egypt, and that’s from Arabia. The basket’s from Aigina. I won’t tell you that it isn’t.','Everything here’s been wet at some point. I’ll show you where.'],regular:'Ah. Now it gets expensive. You know what’s good.',
  talk:['I come from Kyrene. We get real rain there, it comes down like a wall. I tell people here about it, and they look at my scales.','I sold a painted cup to a ship’s captain, for his wife in Naukratis. It was made up there by your gate, I think.','He’s sent word. She drinks out of it every day. She says that Athens must be a lovely quiet place.'],
  yes:'Keep it dry, and don’t put it next to the fish.',no:'I’d lose money on it. I may be from Kyrene, but I can count.',hurt:'Then buy the cheap one. I’ll see you again in ten days.'},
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
export const faultsOf={cup:'There’s a hairline crack by the handle.',jug:'It’ll drip. There’s a nick in the lip.',jar:'It leans, and that handle’s been put on crooked.',pot:'There’s a hole down here, where a stone’s come out.',lamp:'The wick hole’s nearly closed up.',painted:'This horse has got five legs.',cloak:'The moths have been in the hem.',oldcloak:'There’s a darn under the arm, and it’s the wrong brown.',tunic:'It’s a finger shorter on this side.',wool:'It’s full of burrs, on the inside.',linen:'There’s a water stain all along the fold.',shoes:'The left one’s thinner than the right one.',oil:'It’s cloudy at the bottom.',wine:'It smells of whatever was in there before.',chian:'Somebody’s had this seal off and put it back.',knife:'The rivet’s loose.',hoe:'One of the prongs has been mended.',chisel:'Two of the teeth are soft.',basket:'The rim’s been tied with something green. That’ll shrink.',rope:'There’s an old strand in this.',timber:'There’s a knot right in the middle, just where the weight comes.',tiles:'Some of these have been in a fire.',hide:'There’s a great big scar across the back.',papyrus:'It’s coming apart at the edge.',eel:'It hasn’t moved for some time.',hen:'She’s got no feathers behind.',goat:'She’s older than you say. Look at her teeth.',donkey:'He doesn’t like putting that foot down.',piglet:'One of his ears is smaller than the other.',saltfish:'The salt’s gone brown.',figurine:'You can’t see her mouth. The mould must be worn.',stool:'It rocks.',chest:'The lid doesn’t shut properly.',net:'Whoever mended this has never seen a net.',tablet:'There’s hardly any wax on it.',book:'There are four columns missing. And the end.',perfume:'It’s been opened.',charcoal:'It’s heavy. Has it been out in the rain?',pitch:'There’s sand in it.',cheese:'It’s gone mouldy on this side.',cutting:'The root’s dried out.'};
