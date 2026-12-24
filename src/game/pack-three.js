// Book three of the main story: "The Chorus Is One Short".
// A comic poet who has always come last, a chorus of oars, and a rich man
// who has to pay for it and would rather not.
//
// Seven missions, Poseideon to Elaphebolion 405. They begin by themselves
// once "The old temple" is over. At this very Lenaia the "Frogs" of
// Aristophanes won, Phrynichos came second and Plato third (the ancient
// introduction to the play). So our poet can be fourth or fifth, no better;
// and the thing he wants to say to the city is said by the winner as well.
// That speech is told here in our own words, nowhere quoted.
//
// Flags: b3:told, b3:timokles, b3:boy, b3:look, b3:speech, b3:gap, b3:place, b3:jug,
// b3:bowls, b3:sea. See docs/life/CALLBACKS-TWO-THREE.md.
import {homeAt,homeYaw} from '../world/home-site.js';
import {keepsakes} from '../life/works-art/bag.js';
const p=(x,z)=>homeAt(x,z).map(v=>Math.round(v*10)/10);
export const theatre={x:92.11,z:100.79,yaw:168*Math.PI/180};
const t=(x,z)=>{const c=Math.cos(theatre.yaw),s=Math.sin(theatre.yaw);return [theatre.x+x*c+z*s,theatre.z-x*s+z*c].map(v=>Math.round(v*10)/10)};
export const spots={
  myrto:p(7.4,1.3),euthias:p(6.0,2.4),smikythion:p(-3.4,2.2),mikon:p(8.6,2.0),pamphilos:[-764,-524],yard:p(-.85,2.3),line:p(-1.5,2.2),
  moschion:p(-15,1.7),timokles:p(3.4,2.2),boyAt:p(-14,2.0),salt:[-690,-800],satyra:[-692.4,-801.6],echo:p(15.4,1.9),
  sails:[-337,-474],trunk:p(5.2,1.7),pamphilosIn:p(7.6,2.3),piper:p(5.4,2.7),
  parodos:t(-13.6,6.6),wing:t(-11.4,7.6),dance:t(0,4.0),behind:t(-14.8,8.4),behind2:t(-13.0,9.0),
  table:p(-2.2,2.3),door:p(0,1.6),karion:[-333.4,-425.4],phanias:[-361,-533],herald:t(2.2,5.2),stand:t(-3.2,5.0),quay:p(-15,1.7),
};
export const way=[p(-6,1.9),p(3,1.8),p(11,1.9),p(17,1.8)];
const S=spots,in_=homeYaw(Math.PI),out=homeYaw(0),up=homeYaw(Math.PI/2),down=homeYaw(-Math.PI/2);
const day=(m,d)=>({day:[m,d]});

export const people={
  euthias:{name:'Euthias',called:'a poet who has come last three times',who:{seed:3203,sex:'men',age:'adult',head:'C',dress:'himation',cloth:0xb5562f,border:0x2f425f,pattern:2,shod:true,tall:1.04}},
  midon:{name:'Midon',called:'the piper',who:{seed:3209,sex:'men',age:'adult',head:'B',dress:'himation',cloth:0x5e6f55,border:0xd9c08a,pattern:1,shod:true,tall:.96}},
  glaukias:{name:'Glaukias',called:'the salt-seller’s boy',who:{seed:3217,sex:'boys',age:'child',cloth:0xcdbf9d,border:0x3c5a6a,tall:1.0}},
  satyra:{name:'Satyra, who sells salt',called:'the salt-seller',who:{seed:3221,sex:'women',age:'adult',cloth:0x6f7f86,border:0xe8dcc0,cap:true,tall:1.02}},
};
export const things={
  b3purse:{name:'A purse that is not yours',text:'A hundred and twenty drachmas, for clothes. Pamphilos has written the sum on the leather, so that it cannot get smaller by itself.'},
  b3sail:{name:'A roll of old sail',text:'It has been to Samos and back. It smells of it.'},
  b3mask:{name:'A mask',text:'Linen and paste, on a clay head that Myrto made. An open mouth, and a very surprised pair of eyebrows.'},
  b3salt:{name:'A twist of salt',text:'For a song.'},
};
export const drawings=keepsakes('b3purse','b3sail','b3mask','b3salt');

export const quests=[
 {id:'b3-money',title:'He would rather not',tale:'A poet who has always come last needs twenty-four men, and somebody to pay for them.',needs:['b2-temple'],when:day('Poseideon',30),
  open:[{text:'In the deepest part of the winter, when nobody can sail, Athens puts on comedies.'},{title:'The Chorus Is One Short',small:'Book three',foot:'Athens · Poseideon and Gamelion'}],steps:[
  {id:'poet',do:'talk',scene:'b3-poet',at:S.euthias,hail:5,task:'See who is shouting at Myrto’s',where:'At her door. It does not sound like a quarrel. It sounds like somebody quarrelling with himself.'},
  {id:'father',do:'talk',scene:'b3-father',at:S.pamphilos,gives:'b3purse',task:'Ask Pamphilos to open his purse',where:'Round the back, where the big tree stands. He has not been seen at the theatre since the summer.',lesson:'b3-choregos'},
  {id:'bench',do:'talk',scene:'b3-bench',at:S.moschion,task:'Find men who can keep together',where:'Moschion is carrying clay up the potters’ street. He knows a hundred and sixty of them by their backs.',lesson:'b3-lenaia'},
  {id:'clerk',do:'talk',scene:'b3-asks',at:S.timokles,hail:4,task:'Tell Euthias how many he has',where:'At your own gate. Somebody else is waiting there as well.',note:'Twenty-three. One can count them again. It stays twenty-three.'},
 ],reward:{name:{harbour:3}}},

 {id:'b3-boy',title:'Somebody is singing',tale:'It comes from somewhere in the potters’ street, and it is going away.',needs:['b3-money'],when:day('Gamelion',1),steps:[
  {id:'hear',do:'talk',scene:'b3-hear',at:S.euthias,task:'Hear what Euthias still needs',where:'At Myrto’s door. She has begun to charge him for the step.'},
  {id:'trail',do:'trail',who:'glaukias',at:S.boyAt,path:way,task:'Follow the singing',where:'A boy with a sack on his back. He sings when he thinks that nobody is walking behind him.'},
  {id:'echo',do:'work',work:'Steps',with:{mode:'echo'},need:.25,at:S.echo,reach:9,prompt:'Sing it back to him',again:'He looks at you with great pity, and begins again from the beginning.',task:'Sing it back to him',where:'He has turned round. He is waiting to see whether you can.',lesson:'b3-echo'},
  {id:'mother',do:'talk',scene:'b3-mother',at:S.satyra,gives:'b3salt',task:'Ask his mother',where:'Outside the big gate. She sells salt there, and he carries it.',night:'The gate was shut. The boy had slipped out before the bar came down, and she does not sell salt in the dark. He went back at first light.',reward:{name:{market:3}}},
 ]},

 {id:'b3-cloth',title:'What an oar wears',tale:'A hundred and twenty drachmas, twenty-four men, and nobody has ever seen an oar in clothes.',needs:['b3-boy'],when:day('Gamelion',1),steps:[
  {id:'plan',do:'work',work:'Costumes',need:.34,at:S.trunk,prompt:'Lay it all out on the ground',again:'Myrto walks once around it. “And that’s an oar?” she says.',task:'Work out what an oar wears',where:'On the ground in front of your gate, with Myrto, who has opinions.',lesson:'b3-masks'},
  {id:'sail',do:'find',thing:'b3-sails',at:S.sails,gives:'b3sail',takes:'b3purse',prompt:'Buy the cloth and shoulder it',task:'Fetch the cloth',where:'In the square, by the monument of the heroes. A man there sells what ships have worn out.',note:'It had a patch on it in the shape of Euboia. He knew that patch. He had sat under it.'},
  {id:'home',do:'carry',thing:'b3-trunk',item:'b3sail',takes:'b3sail',gives:'b3mask',at:S.trunk,prompt:'Put it down',task:'Bring the cloth home',where:'To your own gate, where the men will be.'},
  {id:'look',do:'talk',scene:'b3-look',at:S.myrto,task:'Show Myrto',where:'She has made twenty-four clay heads to shape the masks on. They are all looking at the door.'},
 ],reward:{name:{potters:4}}},

 {id:'b3-steps',title:'One short',tale:'Twenty-four oars are practising in the potters’ street. Twenty-three, if one counts.',needs:['b3-cloth'],when:day('Gamelion',6),steps:[
  {id:'count',do:'talk',scene:'b3-count',at:S.yard,hour:15,task:'Go home. The street is full',where:'In front of your own gate. It is the only level ground that nobody is using, apart from Smikythion.'},
  {id:'steps',do:'work',work:'Steps',with:{mode:'rehearse'},need:.3,at:S.yard,reach:6,prompt:'Stand in the gap',again:'“Again”, says Midon, and does not even take the pipes out of his mouth.',task:'Learn the steps',where:'In the second row, where the gap is.',lesson:'b3-beat',reward:{skill:{body:1}}},
  {id:'speech',do:'talk',scene:'b3-speech',at:S.pamphilosIn,task:'Speak to the man who is standing in the road',where:'He has come on foot, and by himself.',note:'He had left the front of his house open. Somebody had to go and tell him.'},
 ]},

 {id:'b3-lenaia',sky:'north',title:'The Oars',tale:'The month of the Lenaia, a cold morning, and the whole city on cushions.',needs:['b3-steps'],when:day('Gamelion',12),steps:[
  {id:'go',do:'go',at:S.parodos,r:7,hour:9,task:'Go to the theatre',where:'Below the Acropolis, on the south side. The chorus goes in from the side, between the wall and the seats.'},
  {id:'behind',do:'talk',scene:'b3-behind',at:S.behind,task:'Find the others',where:'In the passage. Twenty-three men are trying not to be sick into their masks.',takes:'b3mask'},
  {id:'play',do:'work',work:'Steps',with:{mode:'perform'},need:0,at:S.wing,reach:6,prompt:'Go in',again:'They are all looking at you. You have the next step.',task:'Dance',where:'The pipe has begun.',lesson:'b3-frogs',reward:{name:{market:6,harbour:6,potters:4},skill:{body:1,word:1}}},
  {id:'place',do:'talk',scene:'b3-place',at:S.behind,task:'Hear how it ended',where:'In the passage. Ten men have written it on ten tablets, and somebody has drawn five of them out of a jar.',lesson:'b3-judges'},
 ]},

 {id:'b3-jugs',title:'Four bowls',tale:'The jars are opened, the drinking is done in silence, and at night nobody bolts the door.',needs:['b3-lenaia'],when:day('Anthesterion',12),steps:[
  {id:'table',do:'talk',scene:'b3-table',at:S.table,task:'Go out to Smikythion',where:'He has put a table into the street. It is the first time in forty years.',hour:15},
  {id:'drink',do:'work',work:'Jugs',need:0,at:S.table,prompt:'Sit down, with your own jug',again:'Your jug is still full. They are too polite to look at it.',task:'Drink, and say nothing',where:'Everybody has his own jug, and nobody says a word until the bottom.',lesson:'b3-jug'},
  {id:'bowls',do:'talk',scene:'b3-bowls',at:S.door,hour:19.2,meanwhile:'It got dark. In all the houses one could hear people washing pots, and nobody singing.',task:'Go home before it is quite dark',where:'At your own door. Myrto is standing there with something under a cloth.',lesson:'b3-pots'},
  {id:'sit',do:'stay',at:S.door,r:4,seconds:14,hour:21.5,task:'Leave the door open, and sit down',where:'On the step. One need not do anything.',note:'Nobody came in. After a while he moved over a little, all the same.'},
  {id:'out',do:'talk',scene:'b3-out',at:S.door,hour:5.6,task:'Say it, so that they can go',where:'Before it gets light. It has to be said out loud.'},
 ]},

 {id:'b3-door',title:'Lykos of Kerameis',tale:'It is spring. Phanias has remembered something, and the harbour is open.',needs:['b3-jugs'],when:day('Elaphebolion',12),steps:[
  {id:'idea',do:'talk',scene:'b3-idea',at:S.phanias,task:'Ask Phanias what one does in spring',where:'In front of the Painted Stoa. He has the good ear turned towards the theatre.',lesson:'b3-herald'},
  {id:'stairs',do:'go',at:S.parodos,r:7,hour:8.5,task:'Go to the theatre',where:'The big festival. This time there are strangers in the seats as well, from everywhere that still likes Athens.'},
  {id:'name',do:'talk',scene:'b3-name',at:S.stand,task:'Go to the herald',where:'He is standing in the dancing-place with a list. Somebody is talking into his ear.',reward:{name:{market:8,potters:8,harbour:8}},note:'It took as long as a breath. Then somebody was crowned with a golden wreath, and nobody was listening any more.'},
  {id:'sea',do:'talk',scene:'b3-sea',at:S.quay,hour:16,meanwhile:'He walked home by the longest way there was, and said it to himself at every corner.',task:'See what Moschion wants',where:'In the potters’ street. He has put his basket down, and is standing on it.'},
  {id:'home',do:'talk',scene:'b3-home',at:S.myrto,hour:18.2,task:'Go home',where:'It is the one with the open door.'},
 ],close:[{text:'The ships had been lying upside down all winter. Now they were being turned over, one after the other.'},{text:'In the potters’ street somebody had wiped a gate clean, and then had written on it again. “Lykos. Next door.”'}]},
];

// ---- who stands where ----
const at=(quest,a,b,list)=>list.map(([id,at,yaw,clip='idle',more])=>({id,at,yaw,clip,with:[quest,a,b],...more}));
const stick={things:['staff']},T=theatre.yaw;
export const cast=[
  ...at('b3-money','poet','poet',[['euthias',S.euthias,in_,'talk'],['myrto',S.myrto,out,'folded']]),
  ...at('b3-money','father','father',[['pamphilos',S.pamphilos,.6,'idle']]),
  ...at('b3-money','bench','bench',[['moschion',S.moschion,up,'idle']]),
  ...at('b3-money','clerk','clerk',[['timokles',S.timokles,out,'folded'],['euthias',S.euthias,down,'idle']]),
  ...at('b3-boy','hear','hear',[['euthias',S.euthias,in_,'idle'],['myrto',S.myrto,out,'hip']]),
  ...at('b3-boy','trail','trail',[['glaukias',S.boyAt,up,'idle']]),
  ...at('b3-boy','echo','echo',[['glaukias',way.at(-1),down,'idle']]),
  ...at('b3-boy','mother','mother',[['satyra',S.satyra,1.1,'hip'],['glaukias',[-691.2,-803.2],.9,'idle']]),
  ...at('b3-cloth','plan','look',[['myrto',S.myrto,out,'hip'],['mikon',S.mikon,down,'idle']]),
  ...at('b3-steps','count','speech',[['euthias',p(5.4,1.4),down,'talk'],['midon',S.piper,down,'idle'],['smikythion',p(-7.3,1.3),up,'lean',stick],['timokles',p(-5.5,.8),up,'idle',{only:{'b3:timokles':'in'}}]]),
  ...at('b3-steps','speech','speech',[['pamphilos',S.pamphilosIn,in_,'idle']]),
  ...at('b3-lenaia','go','place',[['euthias',S.behind2,T+2.4,'folded'],['moschion',t(-15.4,6.6),T+.8,'idle'],['midon',t(-16.0,9.4),T+1.6,'idle']]),
  ...at('b3-lenaia','behind','place',[['glaukias',t(-12.2,9.9),T+2.8,'idle']]),
  ...at('b3-lenaia','place','place',[['pamphilos',t(-16.4,7.8),T+1.4,'idle']]),
  ...at('b3-jugs','table','drink',[['smikythion',p(-3.4,1.2),out,'lean',stick],['euthias',p(-.8,2.6),in_,'idle'],['karion-b2',p(-4.7,2.6),up,'idle']]),
  ...at('b3-jugs','bowls','sit',[['myrto',p(1.5,2.2),in_+.5,'idle']]),
  ...at('b3-door','idea','idea',[['phanias',S.phanias,.6,'idle']]),
  ...at('b3-door','name','name',[['timokles',t(.8,5.0),T-1.6,'talk',{only:{'b3:timokles':'in'}}],['phanias',t(.8,5.0),T-1.6,'talk',{only:{'b3:timokles':'out'}}],['b2-clerk',S.herald,T+1.2,'write']]),
  ...at('b3-door','sea','sea',[['moschion',S.quay,out,'talk']]),
  ...at('b3-door','home','home',[['myrto',S.myrto,out,'hip'],['mikon',S.mikon,down,'idle']]),
  {id:'satyra',at:S.satyra,yaw:1.1,clip:'hip',after:'b3-boy'},
  {id:'euthias',at:[-352,-528],yaw:-1.2,clip:'idle',after:'b3-lenaia'},
];

export const scenes={
// ---- He would rather not ----
'b3-poet':{who:['euthias','lykos','myrto'],beats:[
  ['euthias','Twenty-four heads! I’m not asking for the moon! Clay, hollow, with noses!'],
  ['myrto','Paid when?',{shot:'myrto',feel:'stern'}],['euthias','When I win.'],['myrto','He’s come last three times.',{shot:'myrto'}],
  ['euthias','Last is a place! There are poets in this city who’ve never been given a chorus at all.',{feel:'stern'}],
  {pause:1.6},['lykos','What are the heads for?'],['euthias','For masks. One pastes linen over them. It’s called “The Oars”. They come up out of the sea, twenty-four of them, wet through, and they want to know why nobody’s said thank you.'],
  {pause:2.8,shot:'lykos'},['lykos','Who told you about that?'],['euthias','Nobody. I stood on the quay when they brought the ships in. Everybody was looking at the men.'],
  ['euthias','The King Archon has given me a chorus, for the Lenaia. And he’s named a man to pay for it, a rich one. And the rich one has got a doorkeeper who says that he’s asleep. For nine days.'],
  ['myrto','Which rich one?',{shot:'myrto'}],['euthias','Pamphilos, in Melite.'],{pause:2.4,shot:'two'},
  ['myrto','You’d better go, Lykos. You he lets in at the front.',{shot:'myrto'}],
  {if:{'b2:cloak':'lent'},then:[['lykos','I’ve still got his cloak.']],else:[['lykos','I sent him his cloak back. He never said a word about it.']]},
]},
'b3-father':{who:['pamphilos','lykos'],beats:[
  ['pamphilos','I know why you are here. I heard him through the wall. He has a voice like a cart.'],
  ['lykos','You could have said no to the archon.'],['pamphilos','One can offer to exchange fortunes with somebody richer. I looked about. There is nobody. It is a very quiet thing to find out.'],
  {pause:2.2,shot:'pamphilos'},['pamphilos','Sixteen hundred drachmas is not much. I paid for a ship. It is that I should have to sit there and hear them laugh.',{feel:'tired'}],
  ['pamphilos','What is it about?'],
  {choose:'b3:told',options:[
    {say:'About oars.',value:'oars',then:[{pause:3,shot:'pamphilos'},['pamphilos','And that is funny?'],['lykos','They’re angry. He says that’s the funny part.']]},
    {say:'He was standing on the quay when the ships came in.',value:'quay',then:[{pause:3,shot:'pamphilos'},['pamphilos','So was I.'],['lykos','I know. He says that everybody looked at the men.'],['pamphilos','I looked at the benches. One was empty.',{feel:'sad'}]]},
  ]},
  {pause:2.2,say:'He gets up, goes into the house, and is away for a while. One hears a chest.'},
  ['pamphilos','He told me once that he had learnt to breathe with a hundred and sixty others. I said that he might have learnt that in a chorus, and stayed dry.'],
  ['pamphilos','The men, the piper and their food are the steward’s business. This is for the clothes. You keep it. If the poet holds it, it will turn into wine.',{feel:'wry'}],
  {if:{'b2:save':'boxes'},then:[['pamphilos','They say that you saved the accounts of the goddess. You may give me yours at the end.']],else:[['pamphilos','They say that you carried a robe out of a fire. So you know something about cloth.']]},
]},
'b3-bench':{who:['moschion','lykos'],beats:[
  ['moschion','Dance? Me?'],['lykos','Row. On dry land, and to a pipe.'],['moschion','Sitting?'],['lykos','Standing up.'],{pause:1.8},['moschion','That’s dancing.',{feel:'wry'}],
  ['lykos','The poet needs men who move together. He’s got nine who’ve done it before, and they can’t find each other in the daylight.'],
  ['moschion','I can bring you fourteen who’d find each other in the dark. Six of them were written down in the summer. Like you. Are they allowed?'],
  ['lykos','Euthias says yes. At this festival nobody asks. At the big one, in spring, one has to be a citizen, and somebody can come and pull you out of the row.'],
  ['moschion','So this one’s ours.'],{pause:2},
  {if:{'b2:verdict':'won'},then:[['moschion','You could dance at the other one as well, now. You’ve had it counted.'],['lykos','Then I’ll begin with this one.']],else:[['moschion','They laughed about you, on the quay. Fifty-four drachmas for having rowed. Then somebody said, that’s what mine cost me too, and then nobody laughed.']]},
  ['lykos','Fourteen and nine.'],['moschion','Twenty-three. My cousin would have come, but he’s in Samos. He’s always in Samos.'],
]},
'b3-asks':{who:['timokles','lykos','euthias'],beats:[
  ['timokles','Good evening. I hear that you’re one short.'],['lykos','What do you want?'],{pause:2.2,shot:'timokles',say:'He looks at his shoes. They are, as always, very clean.'},
  ['timokles','I can dance.'],['euthias','Can he?',{shot:'euthias'}],
  ['timokles','I sit in the theatre every year. Up at the back, at the end of the row, because nobody likes to sit next to me. I know all the steps. I do them with my feet, under the bench.',{feel:'sad'}],
  ['lykos','You asked for my father’s name, in front of the whole street.'],['timokles','I did. It’s my work. I’m not asking you to forget it. I never forget anything myself.'],
  {if:{'b2:hush':'laugh'},then:[['timokles','You made a joke about the pear. I’ve told it since. I say that it’s mine.',{feel:'wry'}]]},
  {if:{'b2:hush':'price'},then:[['timokles','You said that you’d been sold before, and knew the sound. I’ve heard it ever since, when I talk.']]},
  {if:{'b2:hush':'proof'},then:[['timokles','“Then prove it”, you said. I’ve been thinking that nobody has ever asked me to prove that I’m somebody.']]},
  {choose:'b3:timokles',options:[
    {say:'With a mask on, nobody will know who it is.',value:'in',then:[{pause:2.6,shot:'timokles'},['timokles','No. That’s true. That’s rather the best of it.'],['euthias','That’s twenty-four! Tomorrow, before it’s light!'],['timokles','I’m always awake.']]},
    {say:'No. The men would have to turn their backs to you.',value:'out',then:[{pause:2.6,shot:'timokles'},['timokles','Yes. I thought that you might say that. I’d have said it better.'],['euthias','He could have stood at the end!'],['lykos','Everybody’s next to somebody.'],['timokles','I’ll be in the back row, then. I’ll see all the mistakes.']]},
  ]},
]},
// ---- Somebody is singing ----
'b3-hear':{who:['euthias','lykos','myrto'],beats:[
  ['euthias','I’ve got the oars. I’ve got the piper. What I haven’t got is the gull.'],['lykos','What gull?'],
  ['euthias','They come up out of the sea, and it’s quiet, and then there’s one gull. High up. It sings the names. No. It doesn’t sing the names, it can’t remember them. It only sings that there were some.'],{pause:2.2},
  ['euthias','I’ve heard eleven boys. They all sing as if their father was listening.'],
  {if:{'b3:timokles':'in'},then:[['euthias','Your friend with the shoes was first again this morning. He’s good. The man next to him has moved half a step away. That makes two gaps.']],else:[['euthias','And I’m still one short. I’ve asked the fishmonger. He asked me what I weigh.']]},
  ['myrto','Be quiet a moment.',{shot:'myrto'}],{pause:3.4,shot:'wide',say:'Somewhere up the lane somebody is singing, not loudly, about nothing much. It is very exact.'},
  ['euthias','Go! Don’t run! If you run it stops!',{shot:'euthias'}],
]},
'b3-mother':{who:['satyra','lykos','glaukias'],beats:[
  ['satyra','What’s he broken?'],['lykos','Nothing. He sings.'],['satyra','I know that he sings. I’ve been trying to sell salt next to it for ten years.',{feel:'wry'}],
  ['lykos','There’s a poet who needs him. Eleven days, and then one morning in front of everybody.'],
  ['satyra','And who carries the sack for eleven days?',{feel:'stern'}],{pause:1.8,shot:'glaukias'},['glaukias','It’s about a gull.',{shot:'glaukias'}],['satyra','I’m sure that it is.'],
  ['satyra','His father was on the twenty-five that went down. We’ve had two obols a day since then, when somebody remembers. So don’t talk to me about gulls. What does he get?',{feel:'tired'}],
  {choose:'b3:boy',options:[
    {say:'A man’s wage. Half a drachma a day, like the others.',value:'wage',then:[{pause:2.2,shot:'satyra'},['satyra','That’s more than I get.'],['lykos','He’s the only one who sings alone.'],['glaukias','I’ll carry the sack in the evening.',{shot:'glaukias'}],['satyra','You’ll carry it in the morning as well, when this is over. All right. But he eats there.']]},
    {say:'Somebody to teach him his letters, until summer.',value:'letters',then:[{pause:2.2,shot:'satyra'},['satyra','Who?'],['lykos','There’s an old man who tunes harps. He owes me an opinion.'],['satyra','His father could write his name. He wrote it on everything. On the sacks.',{feel:'sad'}],['glaukias','I know how it begins.',{shot:'glaukias'}],['satyra','Then you can find out how it goes on. Take him.']]},
  ]},
  ['satyra','Here. Take some salt. I don’t give things away, so that’s for the walk.'],
]},
// ---- What an oar wears ----
'b3-look':{who:['myrto','lykos','mikon'],beats:[
  {pause:2.4,shot:'wide',say:'Twenty-four faces stand in two rows in the yard, with their mouths open.'},
  ['mikon','They were looking at me all night. I turned them round, and then it was worse.',{shot:'mikon'}],
  {if:{'b3:look':'sail'},then:[['myrto','Sail. With the patches left on. I’d have washed it.'],['lykos','It’s been washed.'],{pause:1.8},['myrto','Yes. I suppose that it has.']]},
  {if:{'b3:look':'blue'},then:[['myrto','Blue! All of them? With what money?'],['lykos','With all of it.'],['myrto','Then nobody will ask what they are. They’ll only see that somebody thought it was worth it.']]},
  {if:{'b3:look':'bare'},then:[['myrto','So they’ve got nothing on but a strap and the paint.'],['lykos','That’s how we sat.'],['myrto','In Gamelion? They’ll dance fast, then.',{feel:'wry'}]]},
  {if:{'b2:coal':'smikythion'},then:[['myrto','Smikythion has been over for fire. He said that his had gone out. I looked. It hadn’t.',{feel:'warm'}]],else:[['myrto','Philinna has sent ribbons. Twenty-four. She says, they’re for the oars, so that they’ll know which way is up.',{feel:'warm'}]]},
  ['mikon','Put it on.',{shot:'mikon'}],{pause:2.8,shot:'lykos',say:'Inside, it smells of paste, and one’s own breath is very loud. One sees as much as through a keyhole.'},
  ['mikon','Now you look like anybody.'],['myrto','That’s what it’s for.'],
]},
// ---- One short ----
'b3-count':{who:['euthias','lykos','midon','smikythion'],beats:[
  {pause:2.4,shot:'wide',say:'The potters’ street is full of grown men, and each of them is counting under his breath.'},
  ['smikythion','I said it would begin like this. With a hole in a wall.',{shot:'smikythion',feel:'stern'}],
  {if:{'b3:timokles':'in'},then:[['euthias','Moschion’s big fellow has gone home. He won’t stand beside a man who once wrote his name on a board. So he’s in, and we’re one short!'],['lykos','Which one’s Timokles?'],['euthias','The one who’s doing it right.']],else:[['euthias','We’re one short! We’ve been one short for eleven days! I’m thinking of dressing up a post!'],['smikythion','I’ve got a post.',{shot:'smikythion'}]]},
  ['midon','A chorus of oars with a gap in it.',{shot:'midon'}],['euthias','It won’t do.'],['midon','I didn’t say that it wouldn’t. I said that it’s a chorus of oars, with a gap.'],{pause:2.6,shot:'lykos'},
  ['lykos','Where is it?'],['euthias','Second row, third from this end. Can you keep time?'],['lykos','I’ve done nothing else.'],
  {if:{'b2:said':'was'},then:[['euthias','They told me what you said to the court. “The day was his.” I’ve been trying to write a line like that for nine years.']],else:[['euthias','They told me that you stood up in court and said, I’m a free man. It’s too short for a line. I’ve tried.']]},
  ['midon','I play long, short, long. You don’t think. If you think you’ll be on the wrong foot.'],
]},
'b3-speech':{who:['pamphilos','lykos','euthias'],beats:[
  {pause:2.6,shot:'wide',say:'The men have sat down where they stood. In the road there is somebody who has been standing there for some time.'},
  ['pamphilos','I heard the end.'],['lykos','It’s the bit where they stop being funny.'],
  {pause:1.6},['pamphilos','They stand there and say to the city: you have too few of us left to be proud. Whoever pulled beside you is your kin. Those whom you sent away, those whom you shouted down in the summer, let it be, and let them in.'],
  ['pamphilos','I had not been told about that part.',{feel:'stern'}],['euthias','Nobody’s made you agree with it! You’ve only got to pay for it!',{shot:'euthias'}],
  {pause:2.4,shot:'pamphilos'},['pamphilos','They left him in the water. Afterwards the city was angry, and killed the ones who had left him. And then it was angry about that. I am so tired of it being angry on my behalf.',{feel:'sad'}],
  ['pamphilos','You were there. What would you do with it?'],
  {choose:'b3:speech',options:[
    {say:'Leave it as it is. They should hear it once.',value:'keep',then:[{pause:2.8,shot:'pamphilos'},['pamphilos','And I shall be sitting in the front row, in the seat of the man who paid for it.'],['lykos','Yes.'],['pamphilos','Then they will look at me, to see what I do.'],['lykos','What will you do?'],['pamphilos','I shall sit there.']]},
    {say:'Take out the summer. Leave in the oars.',value:'soften',then:[['euthias','That’s the tooth! You’re pulling out its tooth!',{shot:'euthias',feel:'stern'}],['lykos','He’ll be sitting there. They’ll all look at him.'],{pause:2.6,shot:'pamphilos'},['pamphilos','Thank you.'],['pamphilos','It was the better version, before. I should like you both to know that I knew it.']]},
  ]},
  {if:{'b2:offer':'city'},then:[['pamphilos','You told that man with the harps that you wanted the city to say it out loud. You see what comes of that. It gets into the habit.',{feel:'wry'}]]},
  ['pamphilos','You are half a beat late on the turn. Theodoros always was as well.'],
]},
// ---- The Oars ----
'b3-behind':{who:['euthias','lykos','moschion','glaukias'],beats:[
  {pause:2.4,shot:'wide',say:'On the other side of the wall there is a noise like the sea on stones. It is people sitting down.'},
  ['euthias','There are two on before us. One of them has frogs in it. Frogs! Who goes to the theatre for frogs?',{feel:'afraid'}],
  ['glaukias','I need to go again.',{shot:'glaukias'}],['moschion','You’ve been.',{shot:'moschion'}],
  {if:{'b3:look':'bare'},then:[['moschion','My knees are blue. That’s not the paint.']]},{if:{'b3:look':'sail'},then:[['moschion','I’ve got the patch that looks like Euboia. I sat under that for three months. It’s like wearing the weather.']]},{if:{'b3:look':'blue'},then:[['moschion','I’ve never worn anything this colour. If I fall over I’ll do it slowly.']]},
  ['moschion','There’s a thing we want to ask you. It’s about the last figure, when we stand in the ship’s order.',{shot:'moschion'}],
  ['moschion','The men have been talking. There was somebody on every bench who isn’t here. If you stand in, there’s no hole. We thought, if you stood beside it instead.'],['euthias','A hole! In front of ten judges!',{shot:'euthias'}],
  {choose:'b3:gap',options:[
    {say:'Leave it open. I’ll stand beside it.',value:'open',then:[{pause:2.4,shot:'moschion'},['moschion','Good.'],['euthias','They’ll think that somebody’s ill.'],['moschion','Some of them will. Some of them won’t.']]},
    {say:'Close it up. That’s what we did on the ship.',value:'fill',then:[{pause:2.4,shot:'moschion'},['moschion','That’s true. You moved up, and you pulled.'],['lykos','So that she’d keep straight.'],['moschion','Then we’ll move up. All of us, so that one can see it.']]},
  ]},
  {if:{'b3:boy':'wage'},then:[['glaukias','My mother’s here. She’s left the salt with somebody. She said, for half a drachma I ought to be loud.',{shot:'glaukias'}]],else:[['glaukias','I’ve written it in the mask, on the inside. My name. The first five letters. The rest won’t go round the corner.',{shot:'glaukias'}]]},
  {pause:1.8},['euthias','Masks! Masks on! And if the piper stops, for any reason, you go on! You go on!'],
]},
'b3-place':{who:['euthias','lykos','glaukias','pamphilos'],beats:[
  {if:{'b3:place':'fourth'},then:[['euthias','Fourth!',{feel:'warm'}],['lykos','Out of five.'],['euthias','Fourth! I’m not last! There’s a man out there, weeping, who’s last!']],else:[['euthias','Fifth. Well. One has a place in life.',{feel:'tired'}],['glaukias','They cried, though. I saw them. A man with a cushion.',{shot:'glaukias'}],['euthias','Did he? With a cushion?']]},
  {pause:1.6},['euthias','And do you know who’s won? The frogs. And do you know what they do, in the middle? They come forward and tell the city that it should forgive people. And let them back in. And be ashamed about the summer!'],
  ['lykos','That’s your speech.'],['euthias','It’s my speech! He can’t have heard it! He’s been sitting in his house, thinking the same thing!',{feel:'stern'}],{pause:2.8,shot:'two'},
  ['lykos','Then there are two of you.'],{pause:2.4,shot:'euthias'},['euthias','Oh.'],
  {if:{'b3:speech':'keep'},then:[['pamphilos','When they said it, everybody looked at me. I was looking for my cushion. And then I thought, no. So I stood up, and clapped. It seems that one can.',{shot:'pamphilos'}]],else:[['pamphilos','I sat there and waited for the part that you had taken out for me. I heard it anyway. So did the men beside me, I think. One of them gave me an apple.',{shot:'pamphilos'}]]},
  {if:{'b3:gap':'open'},then:[['pamphilos','There was a place empty, at the end. Third bench from the stern.'],['lykos','Yes.'],['pamphilos','I knew that it would be there. I did not know that I would be glad of it.',{feel:'sad'}]],else:[['pamphilos','You closed up the row, at the end. I had wondered how one goes on, on a ship. I see. One moves up.',{feel:'sad'}]]},
  {if:{'b2:line':'column'},then:[['euthias','Come and drink! Bring the stone-man, he sat there the whole time holding his hand over his mouth. He’s the one with the black column.']],else:[['euthias','Come and drink! Bring everybody who had a bucket! I’m writing the next one about buckets!']]},
]},
// ---- Four bowls ----
'b3-table':{who:['smikythion','lykos','euthias'],beats:[
  ['smikythion','Sit there. Not there. There.'],['lykos','You’ve put a table in the street.'],['smikythion','It’s my table.'],
  {if:{'b2:gap':'door'},then:[['smikythion','They come through your wall as it is, all day long. I thought, then I might as well count them.',{feel:'wry'}]],else:[['smikythion','Forty years I’ve said that somebody ought to. It turned out that everybody thought I meant them.',{feel:'wry'}]]},
  ['smikythion','You brought your own jug? And your own cup? Good. Nobody pours for anybody, today. Nobody talks. When the trumpet goes one drinks, and the first who gets to the bottom has won.'],
  ['lykos','Why doesn’t one talk?'],['smikythion','Because of a guest, a long time ago. He had blood on his hands, and nobody wanted to drink out of the same bowl with him, and nobody wanted to tell him. So the king gave everybody a jug to himself, and said that it was a game.'],{pause:2.4,shot:'two'},
  ['euthias','That’s the kindest thing I’ve ever heard.',{shot:'euthias'}],['smikythion','It’s only manners.'],
  {if:{'b3:speech':'keep'},then:[['euthias','I could have used that. For the speech. They stopped chewing, you know, when we said it. Fourteen thousand people, and nobody chewed.']],else:[['euthias','I’d have put that in the speech. In the place where there’s now a hole. It’s all right. It’s a small hole.']]},
  {if:{'b3:place':'fourth'},then:[['smikythion','He’s been telling everybody that he’s fourth. I said, out of how many? He said, that’s not the point.']],else:[['smikythion','He’s been last again. He’s brought a very large jug.']]},
  {if:{'b2:hands':'krates'},then:[['smikythion','Krates won it last year. He was ill until the full moon.']],else:[['smikythion','That long fellow from the gate who helped with the wall is over there, with his own jug. I asked him. I don’t know what came over me.']]},
  ['smikythion','There’s a cake for the winner. Now be quiet, all of you.'],
]},
'b3-bowls':{who:['myrto','lykos'],beats:[
  {if:{'b3:jug':'won'},then:[['myrto','You’ve won a cake. Smikythion’s told everybody. He says that you looked like a man bailing out a ship.',{feel:'wry'}]],else:[['myrto','You lost, I hear. By half a jug, against a poet. There’s no shame in it. They practise.',{feel:'wry'}]]},
  {pause:1.6},['lykos','You’ve tarred the doorpost.'],['myrto','One does, tonight. And chews something bitter. And doesn’t bolt the door.'],
  ['lykos','I’ve never had a door, on this day. We were told to stay in the shed.'],['myrto','Then you’ve never had to think about whom you’d open it for.'],{pause:3,shot:'lykos'},
  ['lykos','Four.'],['myrto','I thought so. I made four. They’re not very good, I made them quickly, before I could think about it.'],
  ['myrto','Beans, and wheat, and a bit of honey. All in the one pot. It’s what they boiled after the big flood, the ones who were left. One doesn’t eat of it oneself. One only puts it there.'],
  {choose:'b3:bowls',options:[
    {say:'By the door. So that they can go again when they like.',value:'door',then:[{pause:2.2,shot:'myrto'},['myrto','Sosias would come in. He’d want to see how you’ve hung it.'],['lykos','It’s got the wrong hinge.'],['myrto','Then he’ll be pleased.',{feel:'sad'}]]},
    {say:'At the table. They stood long enough.',value:'table',then:[{pause:2.2,shot:'myrto'},['myrto','Then you’ll need something for them to sit on.'],['lykos','Theodoros will sit on the floor. He thinks that it’s what one does.'],['myrto','Let him, then.',{feel:'warm'}]]},
  ]},
  {if:{'b2:said':'was'},then:[['myrto','You said it to two hundred men, that you’d been a slave. You could say the four names to an empty room.']],else:[['myrto','You told two hundred men that you’re free. Tell these four. They’d like to know.']]},
  ['myrto','I’m next door. I’ve got two bowls of my own to put out.'],
]},
'b3-out':{who:['lykos'],beats:[
  {pause:3,shot:'wide',say:'It is the hour before it gets light. The bowls are where they were. The lamp has gone out by itself.'},
  {if:{'b3:bowls':'door'},then:[{pause:2.4,say:'One of the four stands a little nearer to the step than it did. It might have been the cat.'}],else:[{pause:2.4,say:'One of the stools stands a little way back from the table, as if somebody had got up from it. He might have done that himself.'}]},
  ['lykos','Sosias. Theodoros. Timon. Sannion.'],{pause:3},
  ['lykos','There’s a wall now. It’s straight. There’s a fire, it’s the neighbour’s.'],{pause:1.8},['lykos','You’d have laughed about the oars.'],
  {pause:3,shot:'wide',say:'All along the street, one after another, people are opening their doors and saying the same thing into the dark. It isn’t unfriendly.'},
  ['lykos','Out you go, then. The festival’s over.'],{pause:3.2,say:'He leaves the door open for a little while longer.'},
]},
// ---- Lykos of Kerameis ----
'b3-idea':{who:['phanias','lykos'],beats:[
  ['phanias','It’s spring. You’ve come to ask me something.'],
  {if:{'b2:verdict':'lost'},then:[['lykos','You said that there’s another way to have it said out loud.']],else:[['lykos','You said that you’ve been thinking about it. Saying a thing out loud.']]},
  ['phanias','At the big festival, before the tragedies, a herald reads out who gets a wreath. All of Athens is sitting there, and half of Greece. And some years ago people found out that one can slip him a line of one’s own.'],
  ['phanias','They set somebody free, and have it called out in the theatre. So that the Greeks are the witnesses. Then nobody can come along afterwards with a list.'],{pause:2.4,shot:'lykos'},
  ['lykos','I’m free already.'],['phanias','Yes. But who’s heard it?'],
  {if:{'b2:table':'fair'},then:[['phanias','I had, that morning, after two questions. I’m only one old man, and I’ve got one ear.']],else:[['phanias','I wasn’t sure that morning, you know. I’ve been sorry about that. You were both a little flat.']]},
  {if:{'b2:karion':'speak'},then:[['phanias','And tell your friend with the sponges. He stood up once. It gets into the legs.']],else:[['phanias','And there’s that man who sells something soft. He’d like to hear what it sounds like, I think. From a distance.']]},
  {if:{'b3:boy':'letters'},then:[['phanias','The boy has got as far as K, by the way. He writes it on my harps.',{feel:'warm'}]],else:[['phanias','That boy of yours comes past here every morning with his sack. He sings in the right key now. I’ve stopped working when he does it.',{feel:'warm'}]]},
  ['phanias','Go early. He’s a vain man. He likes his list to be finished.'],
]},
'b3-name':{who:['b2-clerk','lykos','timokles','phanias'],beats:[
  {if:{'b3:timokles':'in'},then:[{pause:2.2,shot:'timokles',say:'Timokles has his mouth at the herald’s ear. Then he sees who has come, and straightens his cloak.'},['timokles','I know him. I know something about him, too. I’ve told him that I’ve forgotten it.',{shot:'timokles'}],['lykos','What does it cost?'],['timokles','You let me dance.']],
    else:[{pause:2.2,shot:'phanias',say:'Phanias is already there. He is talking into the herald’s left ear, because he thinks that everybody’s left ear is the bad one.'},['phanias','I tune his brother’s harp. His brother is worse than he is. I’ve told him so. He was delighted.',{shot:'phanias'}]]},
  ['b2-clerk','Name.',{shot:'b2-clerk'}],['lykos','Lykos.'],['b2-clerk','Whose? I can’t read out half a name. Father, or master, or where from.'],{pause:3.6,shot:'lykos'},
  {if:{'b3:timokles':'in'},then:[['timokles','I asked him that once. It was a stupid question.',{shot:'timokles'}]],else:[['phanias','Take your time. He isn’t going anywhere, he’s paid for the whole morning.',{shot:'phanias'}]]},
  ['lykos','From the potters’ street. Next door to Myrto.'],{pause:1.8},['b2-clerk','That’s Kerameis. That’ll do.'],
  {pause:3.2,shot:'wide',say:'Then it is read out, between a man from Chios who gave some grain and somebody’s grandson. Fourteen thousand people hear it, and most of them are looking for their figs.'},
  ['b2-clerk','“Lykos, of Kerameis, who rowed: he is free, and let the Greeks be witnesses.”'],{pause:4,shot:'lykos'},
  {if:{'b3:look':['sail','blue','bare']},then:[{pause:3,shot:'wide',say:'High up at the back somebody begins to stamp. Long, short, long. Then there are three or four. Then it is a whole block of seats, and they are all in time.'}]},
]},
'b3-sea':{who:['moschion','lykos'],beats:[
  ['moschion','We’ve been read out as well! Not in the theatre. On the harbour wall. They want crews.'],['lykos','How many?'],['moschion','All of them. Every ship that floats.'],
  {pause:2,shot:'moschion'},['moschion','They’re paying three obols. The Spartans pay four. Somebody at the back shouted, then give us the fourth out of love! It was the best laugh since the oars.',{feel:'wry'}],
  {if:{'b3:gap':'open'},then:[['moschion','They asked for a hundred and seventy. I said, a hundred and sixty-nine, and one place that we leave. They thought that I couldn’t count.']],else:[['moschion','They asked whether we’re complete. I said, we move up.']]},
  {if:{'b2:offer':'whole'},then:[['moschion','And no half pay in advance, I told them. All of it or nothing. I’ve got that from a friend.']],else:[['moschion','And I want it read out, I told them. What they owe us. Out loud, on the quay. I’ve got that from a friend.']]},
  {if:{'b2:line':'column'},then:[['moschion','They say Simias has got a man of his own signing on. He told him, come back, or I’ll have to do the capitals myself. He’s learning.']]},
  ['moschion','I’m going. I’ve still got the shoulder for it. And then somebody will have to breathe out at the wrong end of the stroke, or I’ll never find my way.'],
  {choose:'b3:sea',options:[
    {say:'Keep me the bench in front of yours.',value:'row',then:[{pause:2.4,shot:'moschion'},['moschion','I’ve already told them that it’s taken.'],['lykos','What if I’d said no?'],['moschion','Then I’d have been a liar. I’d have got over it.']]},
    {say:'Not yet. I’ve only just got a door.',value:'wait',then:[{pause:2.4,shot:'moschion'},['moschion','No. That’s fair. Somebody’s got to stay here and be next door.'],['lykos','Ask me again.'],['moschion','I’ll ask you every time. It’s a long war.']]},
  ]},
  {if:{'b2:verdict':'lost'},then:[['moschion','And if anybody comes for me with a list, I’ll send for you. You know how it’s not done.',{feel:'wry'}]],else:[['moschion','And if anybody comes for me with a list, I’ll send for you. You know where one stands.',{feel:'wry'}]]},
]},
'b3-home':{who:['myrto','lykos','mikon'],beats:[
  ['mikon','They said your name! I was on Krates’ shoulders! I shouted, that’s next door to us! And a man from Naxos said, congratulations!',{shot:'mikon'}],
  {pause:1.6},['myrto','Lykos of Kerameis.'],['lykos','It’s only so that he had something to read.'],['myrto','I know what it’s for.',{feel:'warm'}],
  {if:{'b2:gap':'door'},then:[['myrto','You’ve left it open again. The one in the wall.'],['lykos','We never decided from which side one bolts it.'],['myrto','No. We never did.']],else:[['myrto','I’ve been thinking about that wall. It’s a good wall. I think that I’d like a hole in it.'],['lykos','Now?'],['myrto','When it’s dry. There’s no hurry. You’re not going anywhere tonight.']]},
  {if:{'b3:sea':'row'},then:[{pause:2.4,shot:'myrto'},['myrto','Moschion’s been here. He told me which bench.'],['lykos','I was going to tell you.'],['myrto','Tell me tomorrow. Today you’ve just arrived.',{feel:'sad'}]],else:[{pause:2.4,shot:'myrto'},['myrto','Moschion’s been here. He says that you said, not yet.'],['lykos','Yes.'],['myrto','That’s a good word. One can live quite a while in it.']]},
  {if:{'b2:save':'cloth'},then:[['mikon','The woman with the key was there. She said, that’s the man with the cloth. And she bowed. To you!',{shot:'mikon'}]],else:[['mikon','The man with one sandal was there. He’s got two now. He shouted, that’s the man with the boxes!',{shot:'mikon'}]]},
  {if:{'b3:bowls':'door'},then:[['myrto','I’ve taken the four bowls in from your step. The cat was sleeping in one of them. I didn’t like to say whose.']],else:[['myrto','There were still four stools round your table. I’ve sat down on one. I asked first.']]},
  {if:{'b3:jug':'won'},then:[['mikon','And there’s a piece of the cake left. It’s very hard. I’ve licked it.',{shot:'mikon'}]],else:[['mikon','And Euthias has given you his cake. He says, he only wants the fame.',{shot:'mikon'}]]},
  ['myrto','Wipe your feet. There are beans.'],
]},
// ---- what people say afterwards, once ----
'b3-after-satyra':{who:['satyra','lykos'],beats:[
  {if:{'b3:boy':'wage'},then:[['satyra','Five and a half drachmas. He put it on the table, one obol after another, and sang while he did it. I’ve bought a donkey’s share in a donkey.']],else:[['satyra','He’s found his father’s name. It was on the bottom of an old sack. He read it out to me, very slowly, as if it were somebody else’s.',{feel:'sad'}]]},
]},
'b3-after-euthias':{who:['euthias','lykos'],beats:[
  {if:{'b3:speech':'keep'},then:[['euthias','They’re letting the frogs be done again. Because of that speech. Nobody’s ever done again! And I said it on the same morning!']],else:[['euthias','They’re letting the frogs be done again. Because of that speech. The one with the summer in it. I had a summer in mine, once.']]},
  {pause:1.8},['euthias','I went and told him, you know. The other one. He laughed until he had to sit down. Then he said, how did you put it? And I said it to him, and he didn’t laugh.',{feel:'warm'}],
  {if:{'b3:gap':'open'},then:[['euthias','He asked me how I’d thought of the empty place. I said that it was an old trick of mine.']],else:[['euthias','He asked me how I got them to close up that row, all at once, like a breath. I said, rehearsal.']]},
]},
'b3-after-smikythion':{who:['smikythion','lykos'],beats:[
  {if:{'b3:timokles':'in'},then:[['smikythion','That Timokles greets me now. With my name. I count my spoons, and then I greet him back.']],else:[['smikythion','That Timokles was standing on the corner while you were practising. In the rain. His feet were moving.']]},
  {if:{'b3:jug':'won'},then:[['smikythion','I’m still waiting for a piece of that cake.']],else:[['smikythion','You should breathe through your nose, when you drink. I’ve told everybody else.']]},
]},
};
export const later=[
  {after:'b3-boy',act:6,who:'satyra',scene:'b3-after-satyra'},
  {after:'b3-lenaia',act:6,who:'euthias',scene:'b3-after-euthias'},
  {after:'b3-jugs',act:6,who:'smikythion',scene:'b3-after-smikythion'},
];

export const evidence={
  'b3-money':{title:'He would rather not',known:[['Named to pay','For the Lenaia the King Archon gave a poet his chorus and named a rich man to pay for it. Whoever thought that another was richer could offer to exchange fortunes with him.','Aristotle, Ath. Pol. 56.3 and 57.1; the comic chorus there is fourth-century'],['What it cost','A man defending himself lists what he has paid for: a comic chorus, with the outfit, came to sixteen hundred drachmas.','Lysias 21.4'],['Foreigners in the row','At the Lenaia foreigners who lived in Athens could dance, and even pay for a chorus. At the City Dionysia they could not.','Haigh, The Attic Theatre (1907); Plutarch, Phokion 30']],ours:'Euthias, his three last places, and “The Oars”.'},
  'b3-boy':{title:'Somebody is singing',known:[['Fatherless children','The city paid for the food of children whose fathers had died in war.','Thucydides 2.46; Aristotle, Ath. Pol. 24.3'],['Twenty-five ships','At Arginousai Athens lost twenty-five ships with their crews, except for a few men.','Xenophon, Hellenika 1.6.34'],['Children on the comic stage','Boys sing in several comedies, among them the sons who light the way for the old jurors.','Aristophanes, Wasps 248–315, Peace 114–149']],ours:'Glaukias, Satyra and the gull. How regularly the money for orphans still came in 405 is not known.'},
  'b3-cloth':{title:'What an oar wears',known:[['Odd choruses','Comic choruses were clouds, wasps, birds, islands, ships and cities. In the “Knights” the chorus tells how the ships of the fleet held a meeting, and talked like women.','Aristophanes, Knights 1300–1315; the titles of lost plays in Kassel and Austin, Poetae Comici Graeci'],['Masks','Masks were made of light stuff, most likely stiffened linen, and none has survived. Clay copies show what they looked like.','Haigh, The Attic Theatre (1907); Wikipedia, Theatre of ancient Greece']],ours:'A chorus of oars. That a potter made the heads for the masks is a guess.'},
  'b3-steps':{title:'One short',known:[['Twenty-four','A comic chorus had twenty-four dancers, a tragic one twelve and later fifteen. A piper led them, with two pipes at once.','Haigh, The Attic Theatre (1907); Wikipedia, Greek chorus'],['The best oarsmen','The rowers of a warship kept time to a pipe as well.','Aristophanes, Acharnians 554; IG I³ 1032 lists a piper in the crew']],ours:'The street as a place to rehearse. The man who paid had to find a room for it (Antiphon 6.11), and ours lent his purse only.'},
  'b3-lenaia':{title:'The Oars',known:[['Who won','At the Lenaia of 405 Aristophanes came first with the “Frogs”, Phrynichos second with the “Muses”, and Plato, not the philosopher, third with a “Kleophon”.','The ancient introduction to the Frogs'],['Said twice','In the “Frogs” the chorus asks the city to give back their rights to men it had shut out. One ancient scholar says that the play was put on again because of that passage.','Aristophanes, Frogs 686–737; Dikaiarchos in the same introduction'],['Three or five','In peace five poets competed. Whether the war had cut that to three is disputed.','Haigh, The Attic Theatre (1907)'],['Which theatre?','Whether the Lenaia were still held at a place of their own at this time, or in the theatre of Dionysos, is not certain.','Wikipedia, Lenaia']],ours:'The fourth and the fifth place, Euthias and his play. He says what the “Frogs” say, in other words, and he cannot have known.'},
  'b3-jugs':{title:'Four bowls',known:[['The day of the jugs','On the second day of the Anthesteria everybody drank from his own jug, in silence, when a trumpet sounded. The king who began it did not want to shame Orestes, who had killed his mother.','Euripides, Iphigenia among the Taurians 947–960; Aristophanes, Acharnians 1000–1234'],['The dead go about','On this day people chewed buckthorn and smeared their doors with pitch, because of the dead. On the next they boiled all kinds of seeds in a pot, for Hermes below the earth, and nobody ate of it.','Photios and Theopompos, in Harrison, Prolegomena (1908), on the Anthesteria'],['Out with you','At the end they called something like “Out, it is no longer Anthesteria”. Whether it was said to spirits, or to Karian slaves, was argued about in antiquity already.','Photios and Zenobios, in Harrison, Prolegomena (1908), on the Anthesteria']],ours:'Smikythion’s table, the four bowls, and that slaves were kept in a shed. Other sources let slaves drink with the rest on this day.'},
  'b3-door':{title:'Lykos of Kerameis',known:[['Before all the Greeks','People had it called out in the theatre that they were setting their slaves free, with the Greeks as witnesses. It became so common that a law put a stop to it.','Aischines 3.41–44; the date of the law is not known'],['Wreaths','Honours were read out at the Dionysia, at the contest of tragedies. A decree of 409 says so for a man who had helped to kill an oligarch.','IG I³ 102'],['Three obols or four','In 407 the Spartans raised the pay of a rower from three obols to four.','Xenophon, Hellenika 1.5.6–7']],ours:'The line about Lykos, the herald’s brother, and the stamping. Kerameis is the district of the potters’ street; that he would have been written down there is a guess.'},
};
export const lessons={
  'b3-choregos':{title:'The man who pays',text:'Athens did not tax its rich men much. It gave them something to pay for by name: a ship for a year, or a chorus. Whoever thought that a neighbour was richer could offer to change fortunes with him. Whoever paid well was seen to have paid.',source:'Lysias 21.1–5; Aristotle, Ath. Pol. 56.3',sure:'attested'},
  'b3-lenaia':{title:'The festival that nobody watches',text:'At the Lenaia in winter the sea is closed, so Athens is among itself. Foreigners who live here may dance in the chorus. At the City Dionysia in spring one has to be a citizen, and a rival may challenge a dancer.',source:'Aristophanes, Acharnians 502–508; note on Wealth 953; Demosthenes 21.56–60',sure:'attested'},
  'b3-echo':{title:'By ear',text:'Songs were learnt by hearing. The teacher sang a line, and the others sang it back until it held. A few scraps of written melody survive from later. For a play of this time we have words, and no certain tune.',source:'Aristophanes, Clouds 964–968; Wikipedia, Music of ancient Greece',sure:'inferred'},
  'b3-masks':{title:'Seen from the last row',text:'From the top of the theatre to the dancing-place it is about sixty metres. A face is a dot there. So a chorus is known by its colour, its outline, and by all of it moving at once. And one has to be able to dance in it.',source:'The upper rows as they stood in 405 are disputed; the distance is that of our reconstruction',sure:'inferred'},
  'b3-beat':{title:'Long, short, long',text:'Greek verse is built from long and short syllables. A long one takes the time of two short ones. Long, short, long is called a cretic, and comic choruses stamp to it. The foot knows it before the head does.',source:'Aristophanes, Acharnians 204–233',sure:'attested'},
  'b3-frogs':{title:'The chorus steps forward',text:'In the middle of a comedy the actors go off, and the chorus turns to the seats and talks to the city: about politics, about the poet, about anything. In the winter of 405 one of these speeches asked Athens to forgive its own people.',source:'Aristophanes, Frogs 674–737',sure:'attested'},
  'b3-judges':{title:'Ten judges, five votes',text:'Ten judges were drawn by lot. Each wrote down his order on a tablet and put it into a jar. Only some of the ten were drawn out again, probably five. The gods had a vote, in a manner of speaking, and nobody could be sure that his bribe had counted.',source:'Lysias 4.3; Plutarch, Kimon 8; Haigh, The Attic Theatre (1907)',sure:'disputed'},
  'b3-jug':{title:'Everybody his own jug',text:'Usually men in Athens shared one bowl of wine. On the day of the jugs each had his own, and nobody spoke. The jug holds about three litres of wine, already mixed with water. Small ones were made for children of three.',source:'Euripides, Iphigenia among the Taurians 947–960; Wikipedia, Anthesteria',sure:'attested'},
  'b3-pots':{title:'For those who are not here',text:'On the evening after the jugs people boiled seeds of every kind in one pot for Hermes, who leads the dead. Doors were smeared with pitch. When it was over somebody said so out loud, and the dead had to go.',source:'Photios and Theopompos, in Harrison, Prolegomena (1908), on the Anthesteria',sure:'attested'},
  'b3-herald':{title:'The Greeks as witnesses',text:'A freed man had no paper to show. What he had was people who had heard it. For a time owners had it called out in the full theatre at the City Dionysia, until a law put a stop to it. It held up the tragedies.',source:'Aischines 3.41–44',sure:'attested'},
};
