// What is said at a shut gate. Three men with names, one voice for the rest,
// and those who are late as well. Every word and every person is ours.
// How a man gets in: src/life/gates/scene.js.
export const gateNames={dipylon:'the Dipylon Gate',eriai:'the Gate of the Dead',acharnian:'the Acharnian Gate',northeast:'the north-east gate',diochares:'the Gate of Diochares',
  olympieion:'the gate by the Olympieion',itonian:'the Itonian Gate',phaleric:'the Phaleron Gate',south:'the south gate',melitides:'the Melitides Gate',koile:'the Koile Gate',piraeus:'the Piraeus Gate',sacred:'the Sacred Gate'};

// circle: whose good word he takes. quiz: [his question, the right answer, two wrong ones].
export const guards={
  dipylon:{name:'Daikrates',called:'the man with the bar',circle:'potters',neighbour:'daikrates',
    first:'Who’s that? It’s shut. The horn went, didn’t you hear the horn?',
    again:['Lykos. It’s shut, you know. It was shut last night at this time, too.','There’s always one. I say to my wife, wait and see, there’ll be one. And it’s you.','You’re late! Even the pigs were in by sunset.'],
    twice:'You’ve told me stories through this door twice now. I believed the first one.',
    owes:'I let you in for nothing the last time. You said you’d make it up to me.',
    trust:['It’s Lykos. You know my voice.','I know your knock, too. All right. Mind the sill.'],
    friend:['It’s Lykos. How’s the soup?','It’s hot! Come in, come in. Mind the sill. I haven’t seen you.'],
    coin:'Well. I didn’t see you, and you didn’t give me that. Mind the sill.',
    reason:{bread:'For the bakers? Then come in, quick, or there’ll be nothing on the table tomorrow.',dead:'Oh, I’m sorry. Go on, go on. Mind the sill.',errand:'At this time of night? Go on, then. Tell them who let you in, they can bring me something.'},
    ask:'If you’re from round here, you’ll know this one.',right:'That’s right. A spy would never have known that. Mind the sill.',wrong:'No! No, that’s wrong. And now I don’t know who you are, do I?',
    quiz:[['Who’s got a fire going from midnight on, in the potters’ street?','Melinna, the baker.','Hagne, the dyer.','Sostratos, for his lamps.'],['What does Chaireas call that donkey of his?','Archidamos.','Thersites.','He hasn’t got a donkey.'],['Who comes in here with garlic, and says it’s from Eleusis?','Kleino.','Kallisto.','Theano.'],['The joiner, at the top of the lane. What’s his name?','Krates.','Getas.','Skylax.']],
    pass:'You again? In or out? Make up your mind, I’ve got to lift this thing every time.',gentle:'It’s shut! Oh, it’s you. Wait, I’ll open it a bit. Mind the sill.',bye:'Good night, then. Don’t sit there, that’s where the draught comes through.'},
  piraeus:{name:'Theron',called:'the guard with three fingers',circle:'harbour',who:{seed:4111,sex:'men',age:'adult',head:'B',dress:'tunic',cloth:0x4f6470,border:0xe0d2ac,pattern:1,shod:true,wears:['pilos'],tall:1.02},
    first:'Hello there! You’ve missed it, we’ve just shut. Was it the ferry? It’s always the ferry.',
    again:['Lykos! Late again! What was it this time?','Who’s there? Have you got any news? I’ve been stuck up here since noon with a man who snores.','Is that you again? Come closer, it’s black as pitch out there.'],
    twice:'That’s two stories you’ve told me, and I told them both to my wife, and she laughed at me.',
    owes:'I let you through for nothing the last time. I told my wife. She said, he’ll be back.',
    trust:['It’s Lykos. They know me at the harbour.','They do, they do! They say you pull your weight. Come on in, and shut the door after you.'],
    coin:'Oh, that’s very kind! That’ll be a jug for the two of us. Come in, quick.',
    reason:{bread:'Loaves? You haven’t got one loose, have you? No? Oh well, come in.',dead:'Oh, I’m sorry to hear that. Come in. I’ll keep the other fellow quiet.',errand:'An errand? At this hour? What’s her name? Go on, I don’t mind. Come in.'},
    ask:'You know the harbour, you say? All right, I’ll ask you something.',right:'Ha! That’s right! Come in, come in.',wrong:'No! Never! You’ve never even been down there.',
    quiz:[['Who’s got the brazier, and sells you the sprats off it?','Sostrate.','Rhode.','Timandra.'],['There’s a blind man down there. What does he make?','Rope.','Oars.','Nets.'],['Who rows you across, and talks the whole way?','Batrachos.','Bithys.','Meidon.'],['Who keeps the tavern above Zea?','Phanion.','Philinna.','Ariste.']],
    pass:'Back again? You might as well move in!',gentle:'We’re shut! Oh, never mind, come on in. It’s cold, and I like the company.',bye:'Suit yourself. There’s two of them over there already. Tell them Theron sent you, and they’ll shove up a bit.'},
  acharnian:{name:'Derkylos',called:'the guard from Acharnai',circle:'land',who:{seed:4127,sex:'men',age:'elder',head:'C',dress:'tunic',cloth:0x6b5a3a,border:0x3b2c1f,pattern:0,shod:true,wears:['pilos'],tall:.97},
    first:'Shut.',
    again:['It’s shut.','You again. Shut.','What? No.'],
    twice:'You’ve lied to me twice. I don’t like that.',
    owes:'Last time you gave me nothing.',
    trust:['It’s Lykos. Ask anybody with a field.','I did ask. They say you bring the hoe back. All right.'],
    coin:'Hm. All right.',
    reason:{bread:'You’ve got flour on you. All right.',dead:'Go on, then. There’s a step. If you’re carrying anything.',errand:'Who for? No. I don’t want to know. All right.'},
    ask:'You look like town to me. Are you?',right:'Hm. Somebody’s taught you something. All right.',wrong:'Town.',
    quiz:[['Who burns charcoal out by Acharnai, and calls his donkey after a king?','Chaireas.','Polymnestos.','Eutychos.'],['There’s a farmer in Melite without a farm. What does he wear?','A good old cloak.','A lion skin.','A new hat.'],['Who comes down off the mountain with honey?','Androkles.','Satyros.','Opsigonos.'],['When do you beat an olive tree?','You don’t, if you want olives next year.','At noon.','When the moon’s full.']],
    pass:'In or out. You’re letting the cold in.',gentle:'Shut. Oh, all right. Come in. It’s bad for my chest, all this talking.',bye:'Good.'},
  other:{name:'The guard',called:'the guard',circle:'hill',who:{seed:4139,sex:'men',age:'adult',head:'A',dress:'tunic',cloth:0x7a6446,border:0x3c4a55,pattern:1,shod:true,wears:['pilos'],tall:1},
    first:'Who’s there? We’re shut. Stand over here, where I can see you.',
    again:['We’re shut. Oh, it’s you again.','Who’s there? Come into the light. Ah. Good evening.','You’re too late, I’m afraid. Didn’t you hear the horn?'],
    twice:'You’ve tried it on with us twice now. The others said I wasn’t to listen to you.',
    owes:'You got in for nothing the last time, and I got shouted at for it.',
    trust:['It’s Lykos. People here know me.','Oh, it’s you. Yes, all right. Quickly.'],
    coin:'Quickly, then. And if anybody asks, you came in at sunset.',
    reason:{bread:'For the bakers? Quickly, then. I’m on till morning. I’d love some bread.',dead:'I’m sorry. Go through.',errand:'All right. If somebody’s waiting for you. Quickly.'},
    ask:'Anybody can say he’s from the city. Tell me this, then.',right:'That’s right. Quickly, then.',wrong:'No. I didn’t think so.',
    quiz:[['Who cuts hair in the Agora, and never stops talking?','Skylax.','Demeas.','Kephisias.'],['Who got a bad leg at Delion?','Demeas.','Stratokles.','Antiphanes.'],['What do they call the city’s big coin?','An owl.','A gull.','A shield.'],['Which way does the street go from the Dipylon?','Down to the Agora, and up to the goddess.','Down to the sea.','Round the wall and back.']],
    pass:'It’s you again. Go through, it isn’t barred yet.',gentle:'We’re shut. But I can see you’re no Spartan. Quickly.',bye:'Good night. Mind the ditch, it’s dark over there.'},
};
// What he says, by the way he tries.
export const his={coin:n=>(['','One obol','Two obols','Three obols','Four obols','Five obols','Six obols'][n]??n+' obols')+', if you’ll open up.',bread:'I’m carrying for the bakers.',dead:'Somebody’s died, at our house.',errand:'There’s somebody waiting for me.',ask:'I live here! Ask me something, anything you like.',
  wait:'I’ll sit out here till it’s light, then.',leave:'Never mind. Good night.'};
export const noCoin='He feels for a coin, but he hasn’t got one.';

// Two others who came too late. [who they are, what they say]. a and b are
// strangers; x is Lykos. A different pair each night until all have been met.
const man=(seed,dress,cloth,age='adult',wears=[])=>({seed,sex:'men',age,dress,cloth,border:0x3a322a,pattern:0,shod:age!=='youth',wears,tall:age==='youth'?.93:1}),woman=(seed,cloth,age='adult')=>({seed,sex:'women',age,cloth,border:0x6a3a32,wears:age==='elder'?['veil']:[],tall:.96});
export const late=[
  {id:'fish',a:['A man with a basket',man(4201,'tunic',0x8a7a4e)],b:['A man without one',man(4203,'himation',0x7a6a55)],say:[['a','Do you want some eels? They were lovely this morning.'],['lykos','How are they now?'],['a','Have a smell.'],['b','Please don’t. I’ve been sitting next to him since sunset.'],['a','They’re for a man in Melite. He’s giving a dinner. It’ll be over by now, won’t it?']]},
  {id:'bride',a:['A man in his best cloak',man(4211,'himation',0xe6dcc0)],b:['His brother',man(4213,'himation',0xa98f63)],say:[['a','I’m getting married in the morning!'],['b','He is. And he had to go and say goodbye to his friends at Phaleron first.'],['a','She’ll think I’ve run away.'],['b','She’ll think you’re drunk. You are drunk.'],['a','Do I smell of it? You, friend, come here a moment. Do I smell of it?']]},
  {id:'drum',a:['An old man with a drum',man(4217,'tunic',0x9a5a3a,'elder',['pilos'])],b:['A girl who dances',woman(4219,0xc98a4a)],say:[['a','We’ve been playing at a farm, for a wedding. They gave us turnips.'],['b','They offered us two drachmas. Or turnips. And he took the turnips.'],['a','It’s a big bag of turnips.'],['b','You can’t get in at a gate with a turnip, Grandfather.'],['a','Have you got a pot?']]},
  {id:'potter',a:['A potter’s boy',man(4223,'tunic',0xb0764a,'youth')],b:['A widow with a bundle',woman(4229,0x57524a,'elder')],say:[['a','He sent me for clay, and I got talking. He’s going to kill me.'],['b','He won’t kill you, child. Here, have the end of my blanket.'],['a','He threw a jug once.'],['b','At you?'],['a','No. But he looked at me.'],['b','I’ll come in with you in the morning. I’ll tell him you helped me with my bundle.'],['a','I didn’t, though.'],['b','You can do it tomorrow.']]},
  {id:'names',a:['A man with ink on his hand',man(4231,'himation',0x56707c)],b:['A rower',man(4233,'tunic',0x4f6470)],say:[['a','I write down everybody who goes in and out. I went out to count a cart, and they shut the gate.'],['b','What, on you?'],['a','They all know me! They say it’s the rule. It is the rule. I wrote it out for them.'],['lykos','Did you put yourself down?'],['a','Yes. As missing.']]},
  {id:'dog',a:['A shepherd',man(4241,'tunic',0x6b5a3a,'elder',['petasos'])],b:['A man who sells whistles',man(4243,'tunic',0xa4683f)],say:[['a','My dog’s in there. Can you hear him? That’s him. He went in with the sheep, and I stopped to do up my sandal.'],['b','So the sheep are in there as well?'],['a','Forty of them. I hope he’s got them in a corner somewhere.'],['b','I sell whistles. Do you want a whistle?'],['a','I want my sheep.']]},
  {id:'physician',a:['A man with a leather bag',man(4253,'himation',0xcbbf9c)],b:['A man holding his jaw',man(4259,'tunic',0x7d5a30)],say:[['a','Let me have a look at it, at least.'],['b','No.'],['a','I’ve got everything here. It won’t take long, and this man can hold your head.'],['b','I said no! It’s better already. It’s much better.'],['lykos','Your cheek’s out to here.'],['b','That’s how it always is.']]},
  {id:'melon',a:['A gardener',man(4261,'tunic',0x5a6b3a,'adult',['pilos'])],b:['A gentleman on foot',man(4271,'himation',0xe9e2d0)],say:[['b','You don’t happen to have seen a horse, do you? A brown one.'],['lykos','No.'],['b','I lent it to a friend. Only for the afternoon, he said.'],['a','My wheel’s come off. The cart’s in the ditch back there, with all my melons.'],['b','I was going to ask if I could ride with you.'],['a','You can help me push, if you like. In the morning.'],['b','Do you know, I’ve never pushed a cart.']]},
  {id:'oath',a:['A man just off a ship',man(4273,'tunic',0x46525a)],b:['An old woman with figs',woman(4283,0x8a5a5a,'elder')],say:[['a','Two years I’ve been away. I told myself I’d sleep in my own bed tonight.'],['b','Does your wife know you’re coming?'],['a','No. I wanted to surprise her.'],['b','Then it’s a good thing they shut the gate, dear. You want to go home in daylight. Give her time to do her hair.'],['a','Do you think so?'],['b','Have a fig. How old are your children now?']]},
  {id:'silent',a:['A man who says nothing',man(4289,'himation',0x3a342d)],b:['A man who says it for him',man(4297,'tunic',0xb7a888)],say:[['b','Don’t talk to him. He’s got a case tomorrow, and he’s saving his voice.'],['a','…'],['b','He says good evening.'],['lykos','What’s it about?'],['b','A stool. He threw it. It’s a long story, and there’s another man’s teeth in it. Isn’t there?'],['a','…'],['b','He says two teeth.']]},
];
// The first one is for a night with a fire.
export const slept=['They banked up the fire and lay down with their feet to it. When he woke up, somebody had put a cloak over him.','The ground was hard, and he woke up every time somebody turned over.','Somebody snored all night long. In the morning they each said it was the other one.','He went to sleep to the noise of the bar going down, and woke up to the noise of it going up again.'];
export const told={shut:'“It’s shut! Come back when it’s light!”',horn:'Last call at the gates'};
export const lesson={title:'Who keeps the keys',text:'A Spartan army sat at Dekeleia, a day’s walk away, so Athenians kept watch on the walls every night, summer and winter. The keys of the temples where the city’s money lay were with one councillor, chosen by lot, for one night and one day. Who kept the keys of the gates we are not told. The bar and the hour here are our guess.',source:'Thucydides 7.19.2, 7.28.2; [Aristotle], Constitution of the Athenians 44.1',sure:'inferred'};
