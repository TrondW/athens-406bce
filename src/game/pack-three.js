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
  b3sail:{name:'A roll of old sail',text:'It has been to Samos and back, and smells like it.'},
  b3mask:{name:'A mask',text:'Linen and paste, on a clay head that Myrto made. An open mouth, and a very surprised pair of eyebrows.'},
  b3salt:{name:'A twist of salt',text:'For a song.'},
};
export const drawings=keepsakes('b3purse','b3sail','b3mask','b3salt');

export const quests=[
 {id:'b3-money',title:'He would rather not',tale:'A poet who has always come last needs twenty-four men, and somebody to pay for them.',needs:['b2-temple'],when:day('Poseideon',30),
  open:[{text:'In the deepest part of the winter, when nobody can sail, Athens puts on comedies.'},{title:'The Chorus Is One Short',small:'Book three',foot:'Athens · Poseideon and Gamelion'}],steps:[
  {id:'poet',do:'talk',scene:'b3-poet',at:S.euthias,hail:5,task:'See who is shouting at Myrto’s',where:'At her door. It sounds like a quarrel, but there’s only one voice.'},
  {id:'father',do:'talk',scene:'b3-father',at:S.pamphilos,gives:'b3purse',task:'Ask Pamphilos to open his purse',where:'Round the back, where the big tree stands. He hasn’t been seen at the theatre since the summer.',lesson:'b3-choregos'},
  {id:'bench',do:'talk',scene:'b3-bench',at:S.moschion,task:'Find men who can keep together',where:'Moschion is carrying clay up the potters’ street. He knows a hundred and sixty rowers by their backs.',lesson:'b3-lenaia'},
  {id:'clerk',do:'talk',scene:'b3-asks',at:S.timokles,hail:4,task:'Tell Euthias how many he has',where:'At your own gate. Somebody else is waiting there as well.',note:'The poet needs twenty-four men. Lykos has found him twenty-three. He counted them again on the way home, and it was still twenty-three.'},
 ],reward:{name:{harbour:3}}},

 {id:'b3-boy',title:'Somebody is singing',tale:'It comes from somewhere in the potters’ street, and it is going away.',needs:['b3-money'],when:day('Gamelion',1),steps:[
  {id:'hear',do:'talk',scene:'b3-hear',at:S.euthias,task:'Hear what Euthias still needs',where:'At Myrto’s door. She’s begun to charge him for the step.'},
  {id:'trail',do:'trail',who:'glaukias',at:S.boyAt,path:way,task:'Follow the singing',where:'A boy with a sack on his back. He sings when he thinks that he’s alone.'},
  {id:'echo',do:'work',work:'Steps',with:{mode:'echo'},need:.25,at:S.echo,reach:9,prompt:'Sing it back to him',again:'He looks at you with great pity, and begins again from the beginning.',task:'Sing it back to him',where:'He’s turned round, and is waiting to see if you can.',lesson:'b3-echo'},
  {id:'mother',do:'talk',scene:'b3-mother',at:S.satyra,gives:'b3salt',task:'Ask his mother',where:'Outside the big gate. She sells salt there, and he carries it.',night:'The gate was shut. The boy had slipped out before the bar came down, and his mother does not sell salt in the dark. Lykos went back at first light.',reward:{name:{market:3}}},
 ]},

 {id:'b3-cloth',title:'What an oar wears',tale:'A hundred and twenty drachmas, twenty-four men, and nobody has ever seen an oar in clothes.',needs:['b3-boy'],when:day('Gamelion',1),steps:[
  {id:'plan',do:'work',work:'Costumes',need:.34,at:S.trunk,prompt:'Lay it all out on the ground',again:'Myrto walks once around it. “And that’s an oar?” she says.',task:'Work out what an oar wears',where:'On the ground in front of your gate, with Myrto, who has opinions.',lesson:'b3-masks'},
  {id:'sail',do:'find',thing:'b3-sails',at:S.sails,gives:'b3sail',takes:'b3purse',prompt:'Buy the cloth and shoulder it',task:'Fetch the cloth',where:'In the square, by the monument of the heroes. A man there sells what ships have worn out.',note:'It had a patch on it in the shape of Euboia. He knew that patch. He had sat under it for three months.'},
  {id:'home',do:'carry',thing:'b3-trunk',item:'b3sail',takes:'b3sail',gives:'b3mask',at:S.trunk,prompt:'Put it down',task:'Bring the cloth home',where:'To your own gate, where the men will be.'},
  {id:'look',do:'talk',scene:'b3-look',at:S.myrto,task:'Show Myrto',where:'She’s made twenty-four clay heads to shape the masks on. They’re all looking at the door.'},
 ],reward:{name:{potters:4}}},

 {id:'b3-steps',title:'One short',tale:'Twenty-four oars are practising in the potters’ street. Or twenty-three, if you count them.',needs:['b3-cloth'],when:day('Gamelion',6),steps:[
  {id:'count',do:'talk',scene:'b3-count',at:S.yard,hour:15,task:'Go home. The street is full',where:'In front of your own gate. It’s the only level ground that nobody is using, apart from Smikythion.'},
  {id:'steps',do:'work',work:'Steps',with:{mode:'rehearse'},need:.3,at:S.yard,reach:6,prompt:'Stand in the gap',again:'“Again”, says Midon. He does not even take the pipes out of his mouth.',task:'Learn the steps',where:'In the second row, where the gap is.',lesson:'b3-beat',reward:{skill:{body:1}}},
  {id:'speech',do:'talk',scene:'b3-speech',at:S.pamphilosIn,task:'Speak to the man who is standing in the road',where:'He’s come on foot, and by himself.',note:'Pamphilos had come on foot, and left his front door standing open. The play asks the city to forgive the men who left his son in the water.'},
 ]},

 {id:'b3-lenaia',sky:'north',title:'The Oars',tale:'The day of the play. It is a cold morning, and the whole city is sitting on cushions.',needs:['b3-steps'],when:day('Gamelion',12),steps:[
  {id:'go',do:'go',at:S.parodos,r:7,hour:9,task:'Go to the theatre',where:'Below the Acropolis, on the south side. The chorus goes in from the side, between the wall and the seats.'},
  {id:'behind',do:'talk',scene:'b3-behind',at:S.behind,task:'Find the others',where:'In the passage. Twenty-three men are trying not to be sick into their masks.',takes:'b3mask'},
  {id:'play',do:'work',work:'Steps',with:{mode:'perform'},need:0,at:S.wing,reach:6,prompt:'Go in',again:'They are all looking at you. You have the next step.',task:'Dance',where:'The pipe has begun.',lesson:'b3-frogs',reward:{name:{market:6,harbour:6,potters:4},skill:{body:1,word:1}}},
  {id:'place',do:'talk',scene:'b3-place',at:S.behind,task:'Hear how it ended',where:'In the passage. Ten judges have written down their order, and five of the ten tablets have been drawn out of a jar.',lesson:'b3-judges'},
 ]},

 {id:'b3-jugs',title:'Four bowls',tale:'The jars are opened, the drinking is done in silence, and at night nobody bolts the door.',needs:['b3-lenaia'],when:day('Anthesterion',12),steps:[
  {id:'table',do:'talk',scene:'b3-table',at:S.table,task:'Go out to Smikythion',where:'He’s put a table out in the street. He’s never done that before.',hour:15},
  {id:'drink',do:'work',work:'Jugs',need:0,at:S.table,prompt:'Sit down, with your own jug',again:'Your jug is still full. They are too polite to look at it.',task:'Drink, and say nothing',where:'Everybody has his own jug, and nobody says a word until the bottom.',lesson:'b3-jug'},
  {id:'bowls',do:'talk',scene:'b3-bowls',at:S.door,hour:19.2,meanwhile:'It got dark. In all the houses you could hear people washing pots, and nobody singing.',task:'Go home before it’s quite dark',where:'At your own door. Myrto is standing there with something under a cloth.',lesson:'b3-pots'},
  {id:'sit',do:'stay',at:S.door,r:4,seconds:14,hour:21.5,task:'Leave the door open, and sit down',where:'On the step. There’s nothing to do but wait.',note:'Nobody came. After a while he moved over a little on the step, all the same, to make room.'},
  {id:'out',do:'talk',scene:'b3-out',at:S.door,hour:5.6,task:'Send them off again',where:'Before it gets light. Their names have to be said out loud.'},
 ]},

 {id:'b3-door',title:'Lykos of Kerameis',tale:'It is spring. Phanias has remembered something, and the harbour is open.',needs:['b3-jugs'],when:day('Elaphebolion',12),steps:[
  {id:'idea',do:'talk',scene:'b3-idea',at:S.phanias,task:'Ask Phanias what he meant about the spring',where:'In front of the Painted Stoa. He has the good ear turned towards the theatre.',lesson:'b3-herald'},
  {id:'stairs',do:'go',at:S.parodos,r:7,hour:8.5,task:'Go to the theatre',where:'The big festival. This time there are strangers in the seats as well, from everywhere that still likes Athens.'},
  {id:'name',do:'talk',scene:'b3-name',at:S.stand,task:'Go to the herald',where:'He’s standing in the dancing-place with his list, and somebody is talking into his ear.',reward:{name:{market:8,potters:8,harbour:8}},note:'“Lykos, of Kerameis.” It was over in one breath. Then somebody was given a golden wreath, and everybody was looking at that.'},
  {id:'sea',do:'talk',scene:'b3-sea',at:S.quay,hour:16,meanwhile:'He walked home by the longest way there was, and said it to himself at every corner.',task:'See what Moschion wants',where:'In the potters’ street. He’s put his basket down, and is standing on it.'},
  {id:'home',do:'talk',scene:'b3-home',at:S.myrto,hour:18.2,task:'Go home',where:'It’s the one with the open door.'},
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
  ['euthias','Twenty-four heads! That’s all I’m asking for. Clay ones. Hollow. With noses!'],
  ['myrto','And when do I get paid?',{shot:'myrto',feel:'stern'}],['euthias','When I win.'],['myrto','He’s come last three times.',{shot:'myrto'}],
  ['euthias','Last is a place! There are poets in this city who can’t even get a chorus.',{feel:'stern'}],
  {pause:1.6},['lykos','What are the heads for?'],['euthias','For masks. You paste linen over the head, and when it’s dry you lift it off. It’s my new comedy, “The Oars”. Twenty-four of them come up out of the sea, wet through, and they want to know why they never got a thank-you.'],
  {pause:2.8,shot:'lykos'},['lykos','Who told you about that?'],['euthias','I was on the quay in the summer, when the ships came in. Everybody was looking at the men who got off. I was looking at the oars that came off without anybody.'],
  ['euthias','Anyway. The archon’s given me a chorus, for the Lenaia, and that’s in twelve days. And he’s named a rich man who has to pay for it. And the rich man has a doorkeeper, and the doorkeeper says he’s asleep. He’s been asleep for nine days!'],
  ['myrto','Which rich man?',{shot:'myrto'}],['euthias','Pamphilos, in Melite.'],{pause:2.4,shot:'two'},
  ['myrto','You’d better go, Lykos. He’ll wake up for you.',{shot:'myrto'}],
  {if:{'b2:cloak':'lent'},then:[['lykos','I’ve still got his cloak. I was going to take it back tomorrow.']],else:[['lykos','I sent him his cloak back, before the trial. I think I hurt his feelings.']]},
  ['euthias','You know him? You know him, and you let me stand here talking about noses? Go!'],
]},
'b3-father':{who:['pamphilos','lykos'],beats:[
  {if:{'b2:cloak':'lent'},then:[
    ['lykos','I’ve brought his cloak back. Your man at the door sent me round the back with it.'],['pamphilos','He sends everybody round the back. He is not to do it to you again.'],
    {pause:2.6,shot:'pamphilos',say:'He takes it, and feels along the old fold with his thumb. He does not put it down.'},
    ['pamphilos','They tell me that you stood up straight in it.',{feel:'sad'}],['lykos','Myrto said I had to.'],
    ['pamphilos','Then thank her for me. Now, the other matter. I heard your poet through the wall. He has a voice like a cart.']],else:[
  ['pamphilos','I know why you are here. I heard him through the wall. He has a voice like a cart.']]},
  ['lykos','You could’ve said no to the archon.'],['pamphilos','Only if I had found a man who is richer than I am. That is the rule. One offers to change fortunes with him. I went through everybody I know, and we have all had the same war.'],
  {pause:2.2,shot:'pamphilos'},['pamphilos','It is not the money. I have paid for a warship, I can pay for a comedy. It is that I should have to sit there, in the front row, and hear them laugh.',{feel:'tired'}],
  ['pamphilos','What is it about?'],
  {choose:'b3:told',options:[
    {say:'It’s about oars.',value:'oars',then:[{pause:3,shot:'pamphilos'},['pamphilos','And that is funny?'],['lykos','They’re angry. He says that’s what’s funny about it.']]},
    {say:'He was standing on the quay when the ships came in. He saw the oars.',value:'quay',then:[{pause:3,shot:'pamphilos'},['pamphilos','I was on the quay too.'],['lykos','I didn’t see you.'],['pamphilos','No. I stood at the far end, where you can see furthest out. I stayed until they had put the ropes away.',{feel:'sad'}]]},
  ]},
  {pause:2.2,say:'He says a word over his shoulder. Somewhere in the house a chest is opened, and shut again.'},
  ['pamphilos','Theodoros told me once that he had learned to breathe in time with a hundred and sixty-nine other men. I said that he might have learned that in a chorus, and stayed dry.'],
  ['pamphilos','My steward will see to the men, and the piper, and the food. This is for the costumes. Please keep it yourself. If the poet keeps it, it will turn into wine.',{feel:'wry'}],
  {if:{'b2:save':'boxes'},then:[['pamphilos','They say that you saved the accounts of the goddess. Then you will not mind if I ask to see yours.']],else:[['pamphilos','They say that you carried a robe out of a fire. So you know something about cloth.']]},
  ['pamphilos','Tell him that I shall be there. No, do not tell him that. Tell him that I have paid.'],
]},
'b3-bench':{who:['moschion','lykos'],beats:[
  ['moschion','Dance? Me?'],['lykos','It’s rowing. Only on dry land, and to a pipe.'],['moschion','Sitting down?'],['lykos','Standing up.'],{pause:1.8},['moschion','That’s dancing!',{feel:'wry'}],
  ['lykos','He needs men who can move together. He’s got nine who’ve done it before, and they couldn’t find each other in broad daylight.'],
  ['moschion','I’ll get you fourteen who can do it in the dark! Only, six of them are like you. Freed in the summer. Is that allowed?'],
  ['lykos','At this one it is. It’s winter, there aren’t any strangers in the city, nobody asks.'],['moschion','And the big one, in spring?'],['lykos','There they ask who your father was. And somebody can come and pull you out of the row.'],
  ['moschion','So this one’s ours.'],
  {if:{'b2:verdict':'won'},then:[['moschion','You could dance at the other one as well, now. You’ve had it counted.'],['lykos','I’ll do this one first.']],else:[['moschion','They laughed about you, down on the quay. Fifty-four drachmas, for having rowed! Then somebody said, that’s about what it cost me too. And they stopped.']]},
  ['moschion','And what do you get out of it?'],['lykos','Nothing. He can’t pay me.'],['moschion','Then what are you running about for, in this cold?'],{pause:2,shot:'lykos'},
  ['lykos','I’ve never done anything with other people that wasn’t work. I wanted to see what it’s like.'],
  ['moschion','It’s mostly standing about!',{feel:'warm'}],
  ['lykos','So that’s fourteen, and his nine.'],['moschion','Twenty-three. I’ve got a cousin who’d have come, but he’s in Samos. He’s always in Samos, that one. Here, get this basket up on my back, will you?'],
]},
'b3-asks':{who:['timokles','lykos','euthias'],beats:[
  ['timokles','Good evening. I hear you’re one short.'],['lykos','What do you want?'],{pause:2.2,shot:'timokles',say:'He looks at his shoes. They are very clean, as always.'},
  ['timokles','I can dance.'],['euthias','Can he?',{shot:'euthias'}],
  ['timokles','I go every year. I sit right at the top, at the end of the row, because people don’t care to sit next to me. I know all the steps. I do them with my feet, under the bench.',{feel:'sad'}],
  ['lykos','You asked for my father’s name. In front of the whole street.'],['timokles','I did. It’s how I live. I’m not asking you to forget it. I never forget anything myself.'],
  {if:{'b2:hush':'laugh'},then:[['timokles','You made a joke, about the pear. I’ve been telling it ever since. I say it’s mine.',{feel:'wry'}]]},
  {if:{'b2:hush':'price'},then:[['timokles','You said you’d been sold before, and you knew what it sounded like. Now I hear it too. Whenever I open my mouth.']]},
  {if:{'b2:hush':'proof'},then:[['timokles','“Then prove it”, you said. So I went home and tried it on myself. Who says that I’m Timokles? I couldn’t think of three people.']]},
  {choose:'b3:timokles',options:[
    {say:'You’ll have a mask on. They won’t know who it is.',value:'in',then:[{pause:2.6,shot:'timokles'},['timokles','No. That’s true. That’s rather the best of it.'],['euthias','That’s twenty-four! Tomorrow, before it’s light.'],['timokles','I’m always awake.']]},
    {say:'You wanted to sell me. Go home.',value:'out',then:[{pause:2.6,shot:'timokles'},['timokles','Yes. I thought you’d say that. Forgive me. I’ll be at the top, then, at the end of the row.'],{pause:2.4,shot:'wide',say:'He bows, and goes. He does not go fast.'},['euthias','Do you know what I’d give for a man who’s got the steps? And you send him home because he was rude to you!',{shot:'euthias',feel:'stern'}],['lykos','He wasn’t rude.']]},
  ]},
]},
// ---- Somebody is singing ----
'b3-hear':{who:['euthias','lykos','myrto'],beats:[
  ['euthias','I’ve got the oars. I’ve got the piper. What I haven’t got is the gull.'],['lykos','What gull?'],
  ['euthias','They’ve come up out of the sea, and it’s all quiet, and then there’s this one gull. High up. And it sings the names. No. It’s a gull, it can’t remember them. It sings that there were some.'],{pause:2.2},
  ['euthias','I’ve been listening to boys all week. They all sing as if their father’s in the room.'],
  {if:{'b3:timokles':'in'},then:[['euthias','Your friend with the shoes was here first again this morning. He’s good! But the man next to him keeps moving half a step away. It looks like a missing tooth.']],else:[['euthias','And I’m still one short. I asked the fishmonger. He wanted to know what it pays.']]},
  ['myrto','Be quiet a moment.',{shot:'myrto'}],{pause:3.4,shot:'wide',say:'Somewhere up the street somebody is singing, not loudly, about nothing much. Every note is exactly where it belongs.'},
  ['euthias','Go! No, don’t run. If you run, it’ll stop.',{shot:'euthias'}],
]},
'b3-mother':{who:['satyra','lykos','glaukias'],beats:[
  ['satyra','What’s he broken?'],['lykos','Nothing. He sings.'],['satyra','I know he sings. I’ve been trying to sell salt next to it for ten years.',{feel:'wry'}],
  ['lykos','There’s a poet who needs him for his play. Eleven days, and then one morning in front of everybody.'],
  ['satyra','And who carries my sack for eleven days?',{feel:'stern'}],{pause:1.8,shot:'glaukias'},['glaukias','I’d be a gull, mother!',{shot:'glaukias'}],['satyra','I’m sure you would.'],
  ['satyra','His father was on one of the twenty-five that went down. The city gives me an obol a day for the boy, when it remembers. So don’t talk to me about gulls.',{feel:'tired'}],
  ['lykos','I was on one of those.'],{pause:2.6,shot:'satyra'},['satyra','And you came home.'],['lykos','Yes.'],['satyra','Not in front of him. When he’s out. Come by one day and tell me.',{feel:'stern'}],
  ['satyra','What does he get, for being a gull?'],
  {choose:'b3:boy',options:[
    {say:'What the men get. Half a drachma a day.',value:'wage',then:[{pause:2.2,shot:'satyra'},['satyra','That’s more than I get.'],['lykos','He’s the only one who has to sing by himself.'],['glaukias','I’ll carry the sack in the evenings!',{shot:'glaukias'}],['satyra','You’ll carry it in the mornings as well, when this is over. All right. But he eats there.']]},
    {say:'Somebody to teach him his letters, until the summer.',value:'letters',then:[{pause:2.2,shot:'satyra'},['satyra','Who?'],['lykos','There’s an old man who tunes harps. I think he’d like the company.'],['satyra','His father could write his name. He wrote it on everything we had. On the sacks.',{feel:'sad'}],['glaukias','I know how it starts!',{shot:'glaukias'}],['satyra','Then you can find out how it goes on. Take him.']]},
  ]},
  ['satyra','And you walk him home at night. To the door, mind, not to the corner. I’ll give you a bag of salt for it. Do we agree?'],['lykos','I’d have done it without the salt.'],['satyra','I wouldn’t have trusted you without the salt.'],
]},
// ---- What an oar wears ----
'b3-look':{who:['myrto','lykos','mikon'],beats:[
  {pause:2.4,shot:'wide',say:'Twenty-four faces stand in two rows in the yard, with their mouths open.'},
  ['mikon','They were staring at me all night! So I turned them round, and that was worse.',{shot:'mikon'}],
  {if:{'b3:look':'sail'},then:[['myrto','Old sail, with the patches still on it! I’d at least have washed it.'],['lykos','It’s been washed.'],{pause:1.8},['myrto','Yes. I suppose it has.']]},
  {if:{'b3:look':'blue'},then:[['myrto','Blue! All twenty-four? What did you pay for it with?'],['lykos','With all of it.'],['myrto','Well, they won’t know what you’re meant to be. But they’ll see that somebody thought it was worth it.']]},
  {if:{'b3:look':'bare'},then:[['myrto','And that’s it? A strap, and a lick of paint?'],['lykos','That’s how we sat.'],['myrto','In the middle of winter? They’ll dance fast, then.',{feel:'wry'}]]},
  {if:{'b2:coal':'smikythion'},then:[['myrto','Smikythion’s been over for fire. He said his had gone out. I went and looked. It hadn’t.',{feel:'warm'}]],else:[['myrto','Philinna’s sent ribbons for them. Twenty-four! She says it’s so the oars know which way is up.',{feel:'warm'}]]},
  ['mikon','Put it on!',{shot:'mikon'}],{pause:2.8,shot:'lykos',say:'It smells of paste inside, and his own breath is very loud. He sees about as much as he would through a keyhole.'},
  ['mikon','Now you look like anybody!',{shot:'mikon'}],['lykos','Good.'],['myrto','What’s good about it?'],
  ['lykos','They’ll all be looking at me. And there won’t be one of them wondering whose I am.'],
  {pause:2.2,shot:'myrto'},['myrto','Take it off now, the paste’s still wet. And don’t touch the nose.',{feel:'warm'}],
]},
// ---- One short ----
'b3-count':{who:['euthias','lykos','midon','smikythion'],beats:[
  {pause:2.4,shot:'wide',say:'The potters’ street is full of grown men, and every one of them is counting under his breath.'},
  {if:{'b2:gap':'door'},then:[['smikythion','I said this is how it starts. With a hole in a wall!',{shot:'smikythion',feel:'stern'}]],else:[['smikythion','I’ve had thieves in this street, and I’ve had goats. I’ve never had oars.',{shot:'smikythion',feel:'stern'}]]},
  {if:{'b3:timokles':'in'},then:[['euthias','Moschion’s big fellow has gone home! He won’t dance next to a man who once wrote his name up on a board. So Timokles is in, and I’m one short again.'],['lykos','Which one’s Timokles?'],['euthias','The one who’s doing it right.']],else:[['euthias','I’m one short! I’ve been one short since the day we started. I’m thinking of dressing up a post.'],['smikythion','I’ve got a post.',{shot:'smikythion'}]]},
  ['midon','It’s a chorus of oars, with a gap in it.',{shot:'midon'}],['euthias','That won’t do.'],['midon','They’ll have had gaps on the ships, I suppose.'],{pause:2.6,shot:'lykos'},
  ['lykos','Where is it?'],['euthias','Second row, third from this end. Why? Can you keep time?'],['lykos','I’ve done nothing else.'],
  {if:{'b2:said':'was'},then:[['euthias','They told me about you in court. You just said, yes, I was a slave, and the whole yard went quiet. I’ve been trying to write a line like that for nine years.']],else:[['euthias','They told me you stood up in court and said, I’m a free man. It’s too short for a line. I’ve tried.']]},
  ['midon','I play long, short, long. Don’t think. When you think, you’re on the wrong foot.'],
  ['euthias','From the beginning! Everybody! Smikythion, you’re standing in the sea!'],
]},
'b3-speech':{who:['pamphilos','lykos','euthias'],beats:[
  {pause:2.6,shot:'wide',say:'The men have sat down where they stood. There is somebody in the road. He has been standing there for some time.'},
  ['pamphilos','I heard the end of it.'],['lykos','It’s the bit where they stop being funny.'],
  {pause:1.6},['pamphilos','They turn round to the city, and they say, there are too few of us left to be proud. Whoever pulled an oar beside you is your brother. And the men you sent away, and the men you shouted down in the summer, let it be now. Let them come home.'],
  ['pamphilos','I had not been told about that part.',{feel:'stern'}],['euthias','You don’t have to agree with it! You only have to pay for it.',{shot:'euthias'}],
  {pause:2.4,shot:'pamphilos'},['pamphilos','They left my son in the water. Then the city was angry, and it killed the men who had left him. And then it was angry about that. I am so tired of it being angry on my behalf.',{feel:'sad'}],
  ['pamphilos','You were there, Lykos. What would you do with it?'],
  {choose:'b3:speech',options:[
    {say:'Leave it in. They ought to hear it once.',value:'keep',then:[{pause:2.8,shot:'pamphilos'},['pamphilos','And I shall be in the front row, in the seat of the man who paid for it.'],['lykos','Yes.'],['pamphilos','They will all look at me, to see what I do.'],['lykos','What will you do?'],['pamphilos','I shall sit there.']]},
    {say:'Take that part out. They’ll all be staring at him.',value:'soften',then:[['euthias','That’s the tooth. You’re pulling out its tooth!',{shot:'euthias',feel:'stern'}],['lykos','It’s his son.'],{pause:2.6,shot:'pamphilos'},['pamphilos','Thank you.'],['pamphilos','It was better before. I should like you both to know that I knew that.']]},
  ]},
  {if:{'b2:offer':'city'},then:[['pamphilos','You told that man with the harps that you wanted the city to say it out loud. You see what comes of that. It gets into the habit.',{feel:'wry'}]]},
  ['pamphilos','You are half a beat late on the turn, by the way. So was Theodoros. Every time.'],
]},
// ---- The Oars ----
'b3-behind':{who:['euthias','lykos','moschion','glaukias'],beats:[
  {pause:2.4,shot:'wide',say:'On the other side of the wall there is a noise like the sea on pebbles. It is people sitting down.'},
  ['euthias','There are two on before us, and one of them’s got frogs in it. Frogs! Who goes to the theatre to look at frogs?',{feel:'afraid'}],
  ['glaukias','I need to go again.',{shot:'glaukias'}],['moschion','You’ve just been!',{shot:'moschion'}],
  {if:{'b3:look':'bare'},then:[['moschion','My knees are blue. And that’s not the paint.']]},{if:{'b3:look':'sail'},then:[['moschion','I’ve got the patch that looks like Euboia! I sat under that patch for three months!']]},{if:{'b3:look':'blue'},then:[['moschion','I’ve never worn anything this colour. If I fall over, I’ll try to do it slowly.']]},
  ['lykos','Moschion. I’ve forgotten how it starts.',{feel:'afraid'}],['moschion','Left foot. It’s always the left foot.'],
  ['moschion','Listen, there’s a thing we want to ask you. It’s about the end, when we stand the way we sat on the ship.',{shot:'moschion'}],
  ['moschion','The men have been talking. There was somebody on every bench who isn’t here. And if you stand in, there’s no hole. So we thought, what if you stood next to it instead?'],['euthias','A hole. In front of ten judges.',{shot:'euthias'}],
  {choose:'b3:gap',options:[
    {say:'Leave it open. I’ll stand next to it.',value:'open',then:[{pause:2.4,shot:'moschion'},['moschion','Good.'],['euthias','They’ll think somebody’s been taken ill.'],['moschion','Some of them will.']]},
    {say:'No. Close it up. That’s what we did on the ship.',value:'fill',then:[{pause:2.4,shot:'moschion'},['moschion','That’s true. You moved up, and you pulled.'],['lykos','So she’d go straight.'],['moschion','Then we’ll all move up. And slowly, so they can see it.']]},
  ]},
  {if:{'b3:boy':'wage'},then:[['glaukias','My mother’s here! She’s left the salt with somebody! She says for half a drachma I ought to be loud.',{shot:'glaukias'}]],else:[['glaukias','I’ve written my name in the mask, on the inside! The first five letters. The rest won’t go round the corner.',{shot:'glaukias'}]]},
  ['euthias','Masks! Masks on! And if the piper stops, you don’t! You go on! Whatever happens, you go on!'],
]},
'b3-place':{who:['euthias','lykos','glaukias','pamphilos'],beats:[
  {if:{'b3:place':'fourth'},then:[['euthias','Fourth!',{feel:'warm'}],['lykos','Out of five.'],['euthias','Fourth! I’m not last! There’s a man round the back crying his eyes out, and he’s last!']],else:[['euthias','Fifth. Well, they know me there.',{feel:'tired'}],['glaukias','They cried, though! I saw them! There was a man crying into his cushion!',{shot:'glaukias'}],['euthias','Was there? Into his cushion?']]},
  {pause:1.6},['euthias','And do you know who’s won? The frogs! And do you know what they do, right in the middle? They come forward and tell the city it ought to forgive people. And let them come home. And be ashamed of last summer!'],
  ['lykos','That’s your speech.'],['euthias','It’s my speech! And he can’t have heard it. He’s been sitting at home, thinking the same thing.',{feel:'stern'}],{pause:2.8,shot:'two'},
  ['lykos','Then there are two of you.'],{pause:2.4,shot:'euthias'},['euthias','Oh.'],
  {if:{'b3:speech':'keep'},then:[['pamphilos','When they said it, everybody looked at me. I was looking for my cushion. And then I thought, no. So I stood up, and I clapped. It seems that one can.',{shot:'pamphilos'}]],else:[['pamphilos','I sat there and waited for the part that you had taken out for me. I heard it anyway. I think the man beside me did as well. He gave me an apple.',{shot:'pamphilos'}]]},
  {if:{'b3:gap':'open'},then:[['pamphilos','There was an empty place, at the end. It was the one beside yours.'],['lykos','Yes.'],['pamphilos','I knew that it would be there. I did not know that I should be glad of it.',{feel:'sad'}]],else:[['pamphilos','And at the end you closed up the row. I had wondered how you go on, on a ship. I see. You move up.',{feel:'sad'}]]},
  ['lykos','Can we do it again?'],['euthias','Again? It’s one morning. It’s over. That’s all there ever is.',{shot:'euthias'}],{pause:2.2,shot:'lykos'},
  {if:{'b2:line':'column'},then:[['euthias','Come and have a drink. And bring the stone man, the one with the black column. He sat there all morning with his hand over his mouth!']],else:[['euthias','Come and have a drink. And bring everybody who had a bucket. I’m writing the next one about buckets.']]},
]},
// ---- Four bowls ----
'b3-table':{who:['smikythion','lykos','euthias'],beats:[
  ['smikythion','Sit there. No, not there. There.'],['lykos','You’ve put a table in the street.'],['smikythion','It’s my table.'],
  {if:{'b2:gap':'door'},then:[['smikythion','They come through that hole of yours all day long as it is. I thought, if I sit here, I can count them.',{feel:'wry'}]],else:[['smikythion','I’ve always said that somebody ought to. It turns out they all thought I meant them.',{feel:'wry'}]]},
  ['smikythion','Have you got your own jug? And your own cup? Good. Today everybody pours for himself, and nobody talks. When the trumpet goes, you drink, and the first man who gets to the bottom has won.'],
  ['lykos','That’s a strange way to have a feast.'],['smikythion','There was a guest once, in the old days, with blood on his hands. They didn’t want to drink out of the same bowl with him, and they didn’t like to tell him. So the king gave every man a jug of his own, and said it was a game.'],{pause:2.4,shot:'two'},
  ['euthias','That’s the kindest thing I’ve ever heard.',{shot:'euthias'}],['smikythion','It’s only manners.'],
  {if:{'b3:speech':'keep'},then:[['euthias','I could’ve used that, for the speech. They stopped eating when we did it, did you see? Fourteen thousand people, and not one of them chewing!']],else:[['euthias','I’d have put that in the speech. Where the hole is now. No, no, it’s all right. It’s only a small hole.']]},
  {if:{'b3:place':'fourth'},then:[['smikythion','He’s been telling everybody he’s fourth. I said, out of how many? He said that’s not the point.']],else:[['smikythion','He came last again. He’s brought a very large jug.']]},
  {if:{'b2:hands':'krates'},then:[['smikythion','Krates won it last year. He was ill until the full moon.']],else:[['smikythion','That’s the long fellow from the gate, over there, the one who did your wall. I asked him myself! I don’t know what came over me.']]},
  ['smikythion','There’s a cake for the winner. Now be quiet, all of you!'],
]},
'b3-bowls':{who:['myrto','lykos'],beats:[
  {if:{'b3:jug':'won'},then:[['myrto','I hear you’ve won a cake. Smikythion’s told the whole street. He says you drank like a man bailing out a ship.',{feel:'wry'}]],else:[['myrto','I hear you lost. By half a jug, to a poet. There’s no shame in that. They practise.',{feel:'wry'}]]},
  ['lykos','You’ve put pitch on my doorpost.'],['myrto','You have to, tonight. The dead are about. You put pitch on the door, and you chew something bitter, and you don’t bolt it.'],
  ['lykos','I’ve never had a door, on this day. They used to shut us in the shed.'],['myrto','Then you’ve never had to think who you’d leave it open for.'],{pause:3,shot:'lykos'},
  ['lykos','Four.'],['myrto','I thought it would be four. I’ve made you the bowls. They’re not very good. I made them quickly, so I wouldn’t have time to think about it.'],
  ['myrto','It’s beans and wheat and a bit of honey, all in the one pot. It’s what people boiled after the big flood, the ones who were left. You don’t eat it. You just put it out for them.'],
  {choose:'b3:bowls',options:[
    {say:'By the door. Then they can go again when they like.',value:'door',then:[{pause:2.2,shot:'myrto'},['myrto','Sosias would come in. He’d want to see how you’ve hung it.'],['lykos','It’s got the wrong hinge.'],['myrto','Then he’ll be pleased.',{feel:'sad'}]]},
    {say:'On the table. They’ve been out in the cold long enough.',value:'table',then:[{pause:2.2,shot:'myrto'},['myrto','Then they’ll want something to sit on.'],['lykos','Theodoros will sit on the floor. He thinks that’s what you do.'],['myrto','Let him, then.',{feel:'warm'}]]},
  ]},
  ['lykos','What if they don’t come?'],['myrto','They don’t. You leave it open all the same.'],
  {if:{'b2:said':'was'},then:[['myrto','And in the morning you say their names, and send them off again. You told two hundred men you’d been a slave. You can say four names to an empty room.']],else:[['myrto','And in the morning you say their names, and send them off again. You’ve told two hundred men that you’re free. Tell those four. They’d like to know.']]},
  ['myrto','I’m next door. I’ve got two bowls of my own to put out.'],
]},
'b3-out':{who:['lykos'],beats:[
  {pause:3,shot:'wide',say:'It is the hour before it gets light. The bowls are where they were. The lamp has gone out by itself.'},
  {if:{'b3:bowls':'door'},then:[{pause:2.4,say:'One of the four stands a little nearer to the step than it did. It may have been the cat.'}],else:[{pause:2.4,say:'One of the stools stands a little way back from the table, as if somebody had got up from it. He may have done that himself.'}]},
  ['lykos','Sosias. Theodoros. Timon. Sannion.'],{pause:3},
  ['lykos','I’ve got a wall now. It’s straight. And there’s a fire, it’s from next door.'],{pause:1.8},['lykos','You’d have laughed about the oars. I was half a beat late.'],
  {pause:2.6},['lykos','I sat up. I thought, if one of you did come, somebody ought to be awake.',{feel:'sad'}],
  {pause:3,shot:'wide',say:'All along the street, one after another, people are opening their doors and saying the same thing into the dark. They do not say it unkindly.'},
  ['lykos','Out you go, then. The festival’s over.'],{pause:3.2,say:'He leaves the door open for a little while longer.'},
]},
// ---- Lykos of Kerameis ----
'b3-idea':{who:['phanias','lykos'],beats:[
  ['phanias','It’s spring. You’ve come to ask me something.'],
  {if:{'b2:verdict':'lost'},then:[['lykos','You said there’s another way of having it said out loud.']],else:[['lykos','Myrto says you know how a man gets a thing said out loud.']]},
  ['phanias','At the big festival, before the tragedies, a herald reads out who’s been given a wreath. All of Athens is sitting there, and half of Greece. And a few years ago people found out that you can slip him a line of your own.'],
  ['phanias','A man sets his slave free, and he has it called out in the theatre. Then all the Greeks are his witnesses, and it’s no use anybody coming along afterwards with a list.'],{pause:2.4,shot:'lykos'},
  ['lykos','I’m free already.'],['phanias','Yes. Who’s heard it?'],
  {if:{'b2:table':'fair'},then:[['phanias','I had, that morning, after two questions. But I’m one old man, and I’ve got one ear.']],else:[['phanias','I wasn’t sure myself, that morning. I’ve been sorry about it since. You were both a little flat.']]},
  ['lykos','I’ve said it often enough. I’d like to hear somebody else say it.'],{pause:2,shot:'phanias'},
  {if:{'b2:karion':'speak'},then:[['phanias','Then go and hear it. And take your friend with the sponges. He stood up once, he may get a taste for it.']],else:[['phanias','Then go and hear it. And tell that friend of yours who sells something soft. I think he’d like to know what it sounds like. From a distance.']]},
  {if:{'b3:boy':'letters'},then:[['phanias','The boy’s got as far as K, by the way. He writes it on my harps.',{feel:'warm'}]],else:[['phanias','That boy of yours comes past every morning with his sack. He sings in the right key now. I put my tools down when he does it.',{feel:'warm'}]]},
  ['phanias','Go early. The herald’s a vain man, he likes his list to be finished.'],
]},
'b3-name':{who:['b2-clerk','lykos','timokles','phanias'],names:{'b2-clerk':'The herald'},beats:[
  {if:{'b3:timokles':'in'},then:[{pause:2.2,shot:'timokles',say:'Timokles is talking into the herald’s ear. Then he sees who has come, and straightens his cloak.'},['timokles','I know him. I know something about him, too. I’ve just told him that I’ve forgotten it.',{shot:'timokles'}],['lykos','And what does that cost me?'],['timokles','You let me dance.']],
    else:[{pause:2.2,shot:'phanias',say:'Phanias is already there. He is talking into the herald’s right ear. He thinks that everybody’s left ear is the bad one.'},['phanias','I tune his brother’s harp. His brother plays worse than he does. I told him so, and he was delighted.',{shot:'phanias'}]]},
  ['b2-clerk','Name.',{shot:'b2-clerk'}],['lykos','Lykos.'],['b2-clerk','Whose? I can’t read out half a name. Your father’s, or your master’s, or where you’re from.'],{pause:3.6,shot:'lykos'},
  {if:{'b3:timokles':'in'},then:[['timokles','I asked him that once. It was a stupid question.',{shot:'timokles'}]],else:[['phanias','Take your time. He isn’t going anywhere, he’s been paid for the whole morning.',{shot:'phanias'}]]},
  ['lykos','From the potters’ street. Next door to Myrto.'],{pause:1.8},['b2-clerk','That’s Kerameis. That’ll do.'],
  {pause:1.6,shot:'wide',say:'Then it is read out, between a man from Chios who gave some grain and somebody’s grandson.'},{pause:3.2,shot:'wide',say:'Fourteen thousand people hear it, and most of them are looking for their figs.'},
  ['b2-clerk','“Lykos, of Kerameis, who rowed. He is free, and let the Greeks be witnesses.”'],{pause:4,shot:'lykos'},
  {if:{'b3:look':['sail','blue','bare']},then:[{pause:1.6,shot:'wide',say:'High up at the back somebody begins to stamp. Long, short, long.'},{pause:3,shot:'wide',say:'Then there are three or four of them. Then it is a whole block of seats, and they are all in time.'}]},
]},
'b3-sea':{who:['moschion','lykos'],beats:[
  ['moschion','They’ve read us out as well! Not in the theatre. On the harbour wall! They want crews!'],['lykos','How many?'],['moschion','All of us! Every ship that floats!'],
  ['moschion','They’re paying three obols, and the Spartans pay four. Somebody at the back shouted, then give us the fourth out of love! I haven’t laughed like that since the oars.',{feel:'wry'}],
  {if:{'b3:gap':'open'},then:[['moschion','They asked for a hundred and seventy. I said, a hundred and sixty-nine, and one place we leave. They thought I couldn’t count.']],else:[['moschion','They asked if we’re all there. I said, we move up.']]},
  {if:{'b2:offer':'whole'},then:[['moschion','And no half pay in advance, I told them! All of it or nothing! I got that from a friend.']],else:[['moschion','And I want it read out, I told them, what they owe us! Out loud, on the quay! I got that from a friend.']]},
  {if:{'b2:line':'column'},then:[['moschion','Simias has got a man of his own signing on, they say. He told him, come back, or I’ll have to do the capitals myself. He’s learning.']]},
  ['moschion','I’m going. I’ve still got the shoulders for it. And you? If there’s nobody in front of me breathing out at the wrong end of the stroke, I’ll never find my way.'],
  {choose:'b3:sea',options:[
    {say:'Keep me the bench in front of yours.',value:'row',then:[{pause:2.4,shot:'moschion'},['moschion','I’ve already told them it’s taken.'],['lykos','What if I’d said no?'],['moschion','Then I’d have been a liar. I’d have got over it.']]},
    {say:'I’ve been in the water once. Let somebody else go.',value:'wait',then:[{pause:2.8,shot:'moschion'},['moschion','I’m somebody else.',{feel:'sad'}],['lykos','I didn’t mean you.'],['moschion','No. I know who you meant.'],['lykos','I’ve only just got a door, Moschion.'],{pause:2,shot:'moschion'},['moschion','Then I’ll tell them, not yet.'],['lykos','Ask me again.'],['moschion','Every time. It’s a long war.']]},
  ]},
  {if:{'b2:verdict':'lost'},then:[['moschion','And if anybody comes for me with a list, I’m sending for you. You know how it’s not done!',{feel:'wry'}]],else:[['moschion','And if anybody comes for me with a list, I’m sending for you. You know where to stand!',{feel:'wry'}]]},
]},
'b3-home':{who:['myrto','lykos','mikon'],beats:[
  ['mikon','They said your name! I was up on Krates’ shoulders! I shouted, that’s next door to us! And a man from Naxos said congratulations!',{shot:'mikon'}],
  ['myrto','And? What was it like?'],['lykos','Short. I’d have liked to hear it again.'],{pause:2.2,shot:'myrto'},['myrto','Lykos of Kerameis.',{feel:'warm'}],{pause:2.2,shot:'lykos'},
  {if:{'b2:gap':'door'},then:[{pause:2.4,shot:'wide',say:'The door in the wall is open. On the table are four bowls, washed, and half of a cake that somebody has licked.'}],else:[{pause:2.4,shot:'wide',say:'Somebody has drawn a door on the wall, in chalk, as high as Myrto. On the table are four bowls, washed, and half of a cake that somebody has licked.'}]},
  {if:{'b3:sea':'row'},then:[['myrto','Moschion’s been here. He told me which bench.'],['lykos','I was going to tell you.'],['myrto','Tell me tomorrow.',{feel:'sad'}]],else:[['myrto','Moschion’s been here. He says you told him, not yet.'],['lykos','Yes.'],['myrto','I can live with not yet.']]},
  ['myrto','Your beans have come up, by the way. Behind the house. I looked over, and there they were.'],
  ['lykos','I go and look at them every morning.',{feel:'warm'}],
]},
// ---- what people say afterwards, once ----
'b3-after-satyra':{who:['satyra','lykos'],beats:[
  ['satyra','He’s gone for water. So tell me now. Was it quick?'],{pause:2.6,shot:'lykos'},['lykos','No.'],
  {pause:2.6,shot:'satyra'},['satyra','Were there others with him?'],['lykos','There were a lot of us. We kept calling out to each other.'],
  ['satyra','He had a good loud voice.',{feel:'sad'}],{pause:2.2,shot:'satyra'},
  {if:{'b3:boy':'wage'},then:[['satyra','The boy put five and a half drachmas on my table. One obol after the other, and he sang while he did it. I’ve bought a share in a donkey.']],else:[['satyra','The boy’s found his father’s name. It was on the bottom of an old sack. He read it out to me, very slowly, as if it was somebody he’d never met.']]},
  ['satyra','That’s him coming. Talk about salt.'],
]},
'b3-after-euthias':{who:['euthias','lykos'],beats:[
  {if:{'b3:speech':'keep'},then:[['euthias','They’re letting the frogs do it again! Because of that speech. Nothing’s ever done again. And I said it on the same morning!']],else:[['euthias','They’re letting the frogs do it again! Because of that speech, the one with the summer in it. I had a summer in mine, once.']]},
  ['lykos','You told me it’s only ever one morning.'],['euthias','It is. It always was.',{feel:'stern'}],
  {pause:1.8},['euthias','I went and told him, you know. The other one. He laughed so much that he had to sit down. Then he said, how did you put it? So I told him how I put it. And he stopped laughing.',{feel:'warm'}],
  {if:{'b3:gap':'open'},then:[['euthias','He asked me how I’d thought of the empty place. I said it was an old trick of mine.']],else:[['euthias','He asked me how I got them to move up like that, all at once, like a breath. I said, rehearsal.']]},
]},
'b3-after-smikythion':{who:['smikythion','lykos'],beats:[
  {if:{'b3:timokles':'in'},then:[['smikythion','That Timokles says good morning to me now. By name! I count my spoons, and then I say good morning back.']],else:[['smikythion','That Timokles was standing on the corner, all the time you were practising. In the rain. His feet were moving.']]},
  {if:{'b3:jug':'won'},then:[['smikythion','And I’m still waiting for a piece of that cake.']],else:[['smikythion','And you want to breathe through your nose when you drink. I’ve told everybody else.']]},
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
  'b3-lenaia':{title:'The festival that nobody watches',text:'At the Lenaia in winter the sea is closed, so Athens has it to itself. Foreigners who live here may dance in the chorus. At the City Dionysia in spring you have to be a citizen, and a rival may challenge a dancer.',source:'Aristophanes, Acharnians 502–508; note on Wealth 953; Demosthenes 21.56–60',sure:'attested'},
  'b3-echo':{title:'By ear',text:'Songs were learnt by hearing. The teacher sang a line, and the others sang it back until it held. A few scraps of written melody survive from later. For a play of this time we have words, and no certain tune.',source:'Aristophanes, Clouds 964–968; Wikipedia, Music of ancient Greece',sure:'inferred'},
  'b3-masks':{title:'Seen from the last row',text:'From the top of the theatre to the dancing-place it is about sixty metres. A face is a dot there. So a chorus is known by its colour, its outline, and by all of it moving at once. And you have to be able to dance in it.',source:'The upper rows as they stood in 405 are disputed; the distance is that of our reconstruction',sure:'inferred'},
  'b3-beat':{title:'Long, short, long',text:'Greek verse is built from long and short syllables. A long one takes the time of two short ones. Long, short, long is called a cretic, and comic choruses stamp to it. The foot knows it before the head does.',source:'Aristophanes, Acharnians 204–233',sure:'attested'},
  'b3-frogs':{title:'The chorus steps forward',text:'In the middle of a comedy the actors go off, and the chorus turns to the seats and talks to the city: about politics, about the poet, about anything. In the winter of 405 one of these speeches asked Athens to forgive its own people.',source:'Aristophanes, Frogs 674–737',sure:'attested'},
  'b3-judges':{title:'Ten judges, five votes',text:'Ten judges were drawn by lot. Each wrote down his order on a tablet and put it into a jar. Only some of the ten were drawn out again, probably five. The gods had a vote, in a manner of speaking, and nobody could be sure that his bribe had counted.',source:'Lysias 4.3; Plutarch, Kimon 8; Haigh, The Attic Theatre (1907)',sure:'disputed'},
  'b3-jug':{title:'Everybody his own jug',text:'Usually men in Athens shared one bowl of wine. On the day of the jugs each had his own, and nobody spoke. The jug holds about three litres of wine, already mixed with water. Small ones were made for children of three.',source:'Euripides, Iphigenia among the Taurians 947–960; Wikipedia, Anthesteria',sure:'attested'},
  'b3-pots':{title:'For those who are not here',text:'On the evening after the jugs people boiled seeds of every kind in one pot for Hermes, who leads the dead. Doors were smeared with pitch. When it was over somebody said so out loud, and the dead had to go.',source:'Photios and Theopompos, in Harrison, Prolegomena (1908), on the Anthesteria',sure:'attested'},
  'b3-herald':{title:'The Greeks as witnesses',text:'A freed man had no paper to show. What he had was people who had heard it. For a time owners had it called out in the full theatre at the City Dionysia, until a law put a stop to it. It held up the tragedies.',source:'Aischines 3.41–44',sure:'attested'},
};
