// What is said at a shut gate. Three men with names, one voice for the rest,
// and those who are late as well. Every word and every person is ours.
// How a man gets in: src/life/gates/scene.js.
export const gateNames={dipylon:'the Dipylon Gate',eriai:'the Gate of the Dead',acharnian:'the Acharnian Gate',northeast:'the north-east gate',diochares:'the Gate of Diochares',
  olympieion:'the gate by the Olympieion',itonian:'the Itonian Gate',phaleric:'the Phaleron Gate',south:'the south gate',melitides:'the Melitides Gate',koile:'the Koile Gate',piraeus:'the Piraeus Gate',sacred:'the Sacred Gate'};

// circle: whose good word he takes. quiz: [his question, the right answer, two wrong ones].
export const guards={
  dipylon:{name:'Daikrates',called:'the man with the bar',circle:'potters',neighbour:'daikrates',
    first:'In or out? No. It’s dark. Now there’s only shut.',
    again:['Lykos. In or out? I’m only asking to hear how it sounds.','Nineteen years, and there’s always one. Tonight it’s you.','You’re late. The pigs were in by noon.'],
    twice:'You. Twice you’ve told me stories through this door. I’m old, I’m not wood.',
    owes:'I’ve let you through for nothing before. I counted. I count everything.',
    trust:['It’s Lykos. You know my voice.','I know your knock, too. Like a man who’s in. Mind the sill.'],
    friend:['It’s Lykos. How’s the soup?','Hot. Mind the sill. I’m looking the other way.'],
    coin:'I didn’t see that. My hand did. Mind the sill.',
    reason:{bread:'Bread? Then why are we talking? The city can wait for a man, it can’t wait for a loaf.',dead:'Go on, go on. They don’t like to be kept standing.',errand:'Somebody’s waiting? Somebody’s always waiting. Go on, then, and tell them who let you through.'},
    ask:'If you’re from round here, then you’ll know this.',right:'That’s right. A spy would’ve known it too, but he’d have said it faster. Mind the sill.',wrong:'No. Now you’re late, and you’re wrong as well.',
    quiz:[['Who’s got a fire going from midnight on, in the potters’ street?','Melinna, the baker.','Hagne, the dyer.','Sostratos, for his lamps.'],['What’s Chaireas call that donkey of his?','Archidamos.','Thersites.','He hasn’t got a donkey.'],['Who comes in here with garlic, and says that it’s from Eleusis?','Kleino.','Kallisto.','Theano.'],['The joiner, uphill. What’s his name?','Krates.','Getas.','Skylax.']],
    pass:'In, out, in, out. You’ll wear a groove in it.',gentle:'It’s shut. Oh, it’s you. Then it’s nearly shut. Mind the sill.',bye:'Good night. It’s warmer by the fire than it is by the door.'},
  piraeus:{name:'Nauson',called:'the guard with three fingers',circle:'harbour',who:{seed:4111,sex:'men',age:'adult',head:'B',dress:'tunic',cloth:0x4f6470,border:0xe0d2ac,pattern:1,shod:true,wears:['pilos'],tall:1.02},
    first:'Halloo there! We’ve shut. The tide’s gone out, as you might say.',
    again:['Lykos! Late again. You’d have missed the ship, too.','Who’s there? Say it’s somebody with a story. The other man up here only snores.','I had a bench like you once. Always last to sit down.'],
    twice:'I’ve heard two from you already, and neither of them floated.',
    owes:'You came through for nothing last time. I told my wife. She said, that’s how they start.',
    trust:['It’s Lykos. They know me at the harbour.','They do. They say you put your back into it. Come through, and pull the door after you.'],
    coin:'Two for the watch. That buys a jug. Well, it buys the jug’s cousin.',
    reason:{bread:'Loaves? Is one of them loose? No? Come through anyway.',dead:'I’m sorry for it. Come through. I’ll keep the other one quiet.',errand:'On an errand, at this hour? You’re either honest or in love. Come through.'},
    ask:'You say that you know the harbour. Then tell me something.',right:'Ha! That’s him. Come through, come through.',wrong:'Never. You’ve never been near the place.',
    quiz:[['Who’s got the brazier, and sells you the sprats off it?','Sostrate.','Rhode.','Timandra.'],['There’s a blind man down there. What does he make?','Rope.','Oars.','Nets.'],['Who rows you across, and complains the whole way?','Batrachos.','Bithys.','Meidon.'],['Who keeps the tavern, and pours short?','Phanion.','Philinna.','Ariste.']],
    pass:'Back again? I’ll leave my foot in it.',gentle:'We’ve shut! But who’s counting? Not me, I’ve only got eight. Come through.',bye:'Suit yourself. There’s a fire. Say that Nauson sent you, and they’ll charge you double.'},
  acharnian:{name:'Derkylos',called:'the guard from Acharnai',circle:'land',who:{seed:4127,sex:'men',age:'elder',head:'C',dress:'tunic',cloth:0x6b5a3a,border:0x3b2c1f,pattern:0,shod:true,wears:['pilos'],tall:.97},
    first:'Shut.',
    again:['Still shut.','You again. It’s a gate. It does this every night.','What? No. Whatever it is.'],
    twice:'Two lies I’ve had from you. I had a goat like that.',
    owes:'Last time you gave me nothing but words. I’ve looked, and I’ve still got them.',
    trust:['It’s Lykos. Ask anybody with a field.','I did. They say you give the hoe back. Go on, then.'],
    coin:'Hm. That’s an onion and a half. Go on.',
    reason:{bread:'That’s flour on you. Go on, before I smell it.',dead:'I’ve carried two myself. Go on. Slowly, there’s a step.',errand:'Who for? No, don’t tell me. If it’s a lie, I’d have to remember it. Go on.'},
    ask:'You look like town. Let’s hear if you’re all town.',right:'Hm. Somebody taught you something. Go on.',wrong:'Town.',
    quiz:[['Who burns charcoal out by Acharnai, and calls his donkey after a king?','Chaireas.','Polymnestos.','Eutychos.'],['There’s a farmer in Melite without a farm. What does he wear?','A good old cloak.','A lion skin.','A new hat.'],['Who comes down off the mountain with honey?','Androkles.','Satyros.','Opsigonos.'],['When do you beat an olive tree?','You don’t, if you want olives next year.','At noon.','When the moon’s full.']],
    pass:'You’re letting the cold in. Both ways.',gentle:'Shut. ... Go on, then. My knees hurt less when I’m not arguing.',bye:'Good.'},
  other:{name:'The guard',called:'the guard',circle:'hill',who:{seed:4139,sex:'men',age:'adult',head:'A',dress:'tunic',cloth:0x7a6446,border:0x3c4a55,pattern:1,shod:true,wears:['pilos'],tall:1},
    first:'Who’s there? We’ve shut. Stand where I can see you.',
    again:['You again? We’ve shut again.','Who’s there? Oh. The late one.','If I open for you, I’ll have to open for the wind.'],
    twice:'You’ve tried two stories on us. We tell them to each other when it’s quiet.',
    owes:'You went through for nothing the last time. The others have asked me what I got for it.',
    trust:['It’s Lykos. People here know me.','They do, at that. Quick, then.'],
    coin:'Quick, then. And you came at sunset, if they ask.',
    reason:{bread:'For the bakers? Quick, then. I’m on until morning, and I’d like some.',dead:'Go through. I’m sorry.',errand:'All right. If somebody’s waiting. Nobody ever waits for me.'},
    ask:'Anybody can say that he’s from the city. Tell me this.',right:'That’s right. Quick, then.',wrong:'That’s what I thought.',
    quiz:[['Who cuts hair in the Agora, and tells you the news you didn’t ask for?','Skylax.','Demeas.','Kephisias.'],['Who’s got the bad leg from Delion?','Demeas.','Stratokles.','Antiphanes.'],['What do they call the city’s big coin?','An owl.','A gull.','A shield.'],['Which way does the street go from the Dipylon?','Down to the Agora, and up to the goddess.','Down to the sea.','Round the wall and back.']],
    pass:'Through you go. We’ve stopped getting up for it.',gentle:'We’ve shut. But you’re no Spartan. Quick, then.',bye:'Good night. Mind the ditch.'},
};
// What he says, by the way he tries.
export const his={coin:n=>(['','One obol','Two obols','Three obols','Four obols','Five obols','Six obols'][n]??n+' obols')+' for your trouble.',bread:'I’m carrying for the bakers.',dead:'There’s a death in the house.',errand:'Somebody’s waiting for me.',ask:'Ask me something. I’m from here.',
  wait:'Then I’ll wait until it’s light.',leave:'Never mind. Good night.'};
export const noCoin='He felt for a coin, and there was none.';

// Two others who came too late. [who they are, what they say]. a and b are
// strangers; x is Lykos. A different pair each night until all have been met.
const man=(seed,dress,cloth,age='adult',wears=[])=>({seed,sex:'men',age,dress,cloth,border:0x3a322a,pattern:0,shod:age!=='youth',wears,tall:age==='youth'?.93:1}),woman=(seed,cloth,age='adult')=>({seed,sex:'women',age,cloth,border:0x6a3a32,wears:age==='elder'?['veil']:[],tall:.96});
export const late=[
  {id:'fish',a:['A man with a basket',man(4201,'tunic',0x8a7a4e)],b:['A man without one',man(4203,'himation',0x7a6a55)],say:[['a','I had eels. This morning they were eels.'],['b','What are they now?'],['a','Company.'],['lykos','Can’t you cook them?'],['a','I’ve sold them. He’s in there. They’re out here. That’s trade.']]},
  {id:'bride',a:['A man in his best cloak',man(4211,'himation',0xe6dcc0)],b:['His brother',man(4213,'himation',0xa98f63)],say:[['a','I’m getting married in the morning.'],['b','He’s getting married at noon. In the morning he’s asleep out here.'],['a','She’ll think that I’ve run.'],['b','She’ll think that you’ve run and come back. Women like that.'],['lykos','Do they?'],['b','No.']]},
  {id:'drum',a:['An old man with a drum',man(4217,'tunic',0x9a5a3a,'elder',['pilos'])],b:['A girl who dances',woman(4219,0xc98a4a)],say:[['a','We played at a farm. They paid us in turnips.'],['b','He took the turnips.'],['a','You can eat a turnip.'],['b','You can eat a coin, too, if you go through a gate with it first.'],['lykos','How many turnips?'],['a','Have you got a pot?']]},
  {id:'potter',a:['A potter’s boy',man(4223,'tunic',0xb0764a,'youth')],b:['A widow with a bundle',woman(4229,0x57524a,'elder')],say:[['a','He sent me for clay, and he said, don’t run.'],['b','And you didn’t run.'],['a','I didn’t run.'],['b','Child, when a man says that, he means don’t fall. Put your feet by the fire.'],['lykos','And you, mother?'],['b','I ran.']]},
  {id:'names',a:['A man with ink on his hand',man(4231,'himation',0x56707c)],b:['A rower',man(4233,'tunic',0x4f6470)],say:[['a','I write down who goes in and who comes out. For the generals.'],['b','And tonight?'],['a','Tonight I’ve written down that I’m out.'],['b','Did you put me?'],['a','What’s your name?'],['b','Then you can’t put me. Good.']]},
  {id:'dog',a:['A shepherd',man(4241,'tunic',0x6b5a3a,'elder',['petasos'])],b:['A man who sells whistles',man(4243,'tunic',0xa4683f)],say:[['a','My dog’s inside.'],['b','And the sheep?'],['a','Out here. Somewhere.'],['lykos','Can’t you call him?'],['a','I did. He sat down. He’s waiting for them to open. He’s got more sense than I have.']]},
  {id:'physician',a:['A man with a leather bag',man(4253,'himation',0xcbbf9c)],b:['A man holding his jaw',man(4259,'tunic',0x7d5a30)],say:[['a','I could have it out in the time that it takes to say it.'],['b','No.'],['a','I’ve got the tongs here. They’re warm.'],['b','He’s been saying that since sunset.'],['lykos','Does it hurt?'],['b','Only when he looks at me.']]},
  {id:'melon',a:['A gardener',man(4261,'tunic',0x5a6b3a,'adult',['pilos'])],b:['A gentleman on foot',man(4271,'himation',0xe9e2d0)],say:[['b','I had a horse this morning.'],['a','I had a cart.'],['b','I lent him to a friend.'],['a','My wheel’s in the ditch.'],['b','So here we are, two men who walk.'],['a','I always walked, sir. I walk beside it.']]},
  {id:'oath',a:['A man just off a ship',man(4273,'tunic',0x46525a)],b:['An old woman with figs',woman(4283,0x8a5a5a,'elder')],say:[['a','Two years at sea. I swore that I’d sleep in my own bed tonight.'],['b','Which god?'],['a','Poseidon.'],['b','Oh, he won’t mind. He’s never in either. Have a fig.'],['a','Is that my gate? They’ve painted it.'],['b','That’s dirt, dear.']]},
  {id:'silent',a:['A man who says nothing',man(4289,'himation',0x3a342d)],b:['A man who says it for him',man(4297,'tunic',0xb7a888)],say:[['b','He’s got a case in the morning. He’s practising not being angry.'],['a','…'],['b','You see? Yesterday he’d have thrown the stool.'],['lykos','What’s it about?'],['b','A stool.']]},
];
export const slept=['They banked the fire and lay down with their feet to it. He woke with somebody else’s cloak over him.','He slept the way one sleeps on the ground: often, and never for long.','Somebody snored. He thought that it was the other one, and the other one thought that it was he.','The bar was the last thing he heard, and the first.'];
export const told={shut:'“Not now. It’s shut. Come at first light.”',horn:'Last call at the gates'};
export const lesson={title:'Who keeps the keys',text:'A Spartan army sat at Dekeleia, a day’s walk away, so Athenians kept watch on the walls every night, summer and winter. The keys of the temples where the city’s money lay were with one councillor, chosen by lot, for one night and one day. Who kept the keys of the gates we are not told. The bar and the hour here are our guess.',source:'Thucydides 7.19.2, 7.28.2; [Aristotle], Constitution of the Athenians 44.1',sure:'inferred'};
