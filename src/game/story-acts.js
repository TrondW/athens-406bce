// The story's quests, act by act, and where everything stands. Plain data for
// quests.js. Coordinates are the city's own metres (x east, z south).

import {hill} from './hill-frame.js';

// ---- places ----
export const spots={
  // Zea: the shore runs north and south here, with the sheds to the north.
  shore:[-6660,3874],line:[-6648,3868],woman:[-6646.5,3862],clerk:[-6645,3848.1],caught:[-6632,3877],carter:[-6627.6,3850.4],
  between:[-3761,1597],gate:[-1190,418],arrive:[-1199,434],crest:[-356,260],
  // The potters' lane inside the Dipylon, and the yard with the kilns outside it.
  // Three real doors. The way leads to the first; the second is Myrto's.
  lane:[-616.6,-782.6],doors:[[-616.6,-782.6],[-614.4,-786.0],[-617.6,-785.8]],myrto:[-615.9,-788.4],
  kilnside:[-645.2,-819.4],rack:[-645.2,-826],kiln:[-643.3,-820.2],woodpile:[-634.5,-831],
  // Melite: the house, its court and its stable.
  porter:[-747.3,-519.3],court:[-764,-524],korax:[-767.6,-529.6],ride:[-1100,-462],chairs:[-762,-522.5],chair2:[-761.84,-521.11],
  // In front of the Stoa of the Herms, on the great street.
  philinna:[-397.4,-519.6],herm:[43,420],olives:[-1403,-95],run:[-1620,152],
  // The east porch of the Erechtheion.
  simias:[-4.5,-55.8],kerdon:[-8.2,-59.1],flute:[-9.2,-59.5],
  // Act 3, in the Agora.
  cloaks:[-641.8,-817.6],friend:[-361,-533],pilot:[-337,-474],samian:[-304,-318],manes:[-437,-441],sister:[-263.9,-296.5],
  black:[-322,-436],hiredAt:[-319.6,-438.4],paid:[-405,-512],sherds:[-641.6,-817.4],
  // Act 4: the Round House, with a block to sit on by its door.
  home:[-614.6,-783],server:[-407.9,-373.1],sokrates:[-410.03,-369.32],lampstand:[-407.55,-371.85],porch:[-363,-482],
  benches:{tholos:{at:[-409.84,-369.69,1.075],lykos:[-409.64,-370.06,.80],boy:[-407.7,-367.9,-2.3]},
    // Her kiln, with the back to the warm wall, beside the fire: on the ground, each turned a little to the other, the boy asleep on her far side.
    // Nobody of the town within `alone` metres.
    kiln:{at:[-643.26,-822.12,-1.525],lykos:[-643.24,-821.65,-1.725],partner:[-643.28,-822.58,-1.325],clip:'ground',boy:[-643.02,-823.97,-2.33],boyClip:'sleep',alone:22,near:[.36,1.12]}},
  // Act 5: the way in at the end of the hill, his place on it, the platform.
  zeaHill:hill(-38,20),cousinHill:hill(-40.6,21.4),wayIn:hill(-34,17),place:hill(-2.2,8),step:hill(2.9,15.9),slope:hill(-3.35,4.6),
  altar:[-385.5,-479],pourer:[-383.75,-479.45,-1.45],poured:[-383.75,-479.45,-.15],passer:[-382.7,-477.2,-1.9],top:[-405,-512],
  // Act 6: the public graves, on the road outside the Dipylon.
  bier:[-925.2,-1043],kerdonStone:[-923.4,-1054.6],reading:[-920.7,-1054.2],chests:[-930,-1049.5,.72],slab:[-921.7,-1056.3,.45],koraxLed:[-930.6,-1037.2,1.9],
  // Left from the feast (data/athena-festival.js), and the shaded walk outside the walls.
  owl:[-658.2,-777],robe:[10.55,2.4],ship:[-300.4,-326.6],grove:[-1592,-2070.3],
  baker:[-372,-497],bench:[-331,-452],word:[-392,-512],
};
const S=spots;

export const acts=[
  {n:1,name:'Ashore',place:'Zea, the war harbour',when:'First light',
    open:[{text:'Late summer, 406 BCE. Athens has beaten the Spartans at sea, off the islands called Arginousai. Then a storm came.'},{count:['One.','Two.','Three.','Four.','Five.','Six.','Seven.']}],
    // Clear of the ship-sheds: the warship on his left hand, the line of women on his right.
    start:[-6663,3868,-.87,.03],hour:5.75},
  {n:2,name:'Four things in a bag',place:'Athens',when:'The next morning',
    open:[{text:'He slept in the porch of a public building, sitting up, with the bag under his knees.'},{text:'Four men had given him something to take home. None of them could tell him the name of his street, so they told him what the door was like, or who would be there.'}],
    start:[-363,-482,-2.47,.02],hour:7.4},
  {n:3,name:'What the sea said',place:'Athens',when:'September, three days',
    open:[{text:'He had promised to say one thing to the city, for the men in the water. Until now nobody had asked him to say it.'},{text:'Now there are two men in good cloaks, and they would like to hear it.'}],
    start:[-648.5,-815.5,-1.36,.0],hour:8.4},
  {n:4,name:'The presidents',place:'Athens',when:'October, one night',date:{month:10,day:20},
    open:[{text:'October. The Apatouria. For three days the families of Athens count their living, and write the new ones in.'},{text:'There is singing in every house in the street. Lykos has been asked whether he would mind standing outside while they do this part.'}],
    start:[-604.4,-750.5,.28,.0],hour:16.5},
  {n:5,name:'The hill',place:'The Pnyx',when:'The next morning',date:{month:10,day:21},
    open:[{text:'When too few come to the Assembly, two archers walk through the Agora with a rope dipped in red. Whoever has it on his cloak was late.'}],
    start:[-377,-489,3.1,-.02],hour:7.6},
  {n:6,name:'The empty bier',label:'Afterwards',place:'The public graves, outside the Dipylon',when:'December',date:{month:12,day:8},
    open:[{text:'In winter the city buries those who died in the year’s war. Their bones lie in ten chests of cypress, one for each tribe.'},{text:'One bier is carried empty, for the ones who were not found.'}],
    start:[-895.4,-1004.6,.62,.0],hour:10.4},
];
// The way the hired man goes when his work is done.
export const wayOut=[[-343,-455],[-356,-463],[-376,-484],[-385,-503],[-405,-512]];

export const quests=[
 {id:'ashore',act:1,title:'Ashore',lesson:'o-ships',reward:{name:{harbour:3},goods:{onions:2},gift:'Two strings of onions, the last of his ship’s food.'},tale:'His own ship went down. Another one has brought him home, with a bag of things that are not his.',steps:[
  {id:'beach',do:'go',at:S.line,r:5.5,task:'Go up the beach',where:'A line of women is standing above the boats. Everybody has to pass them.'},
  {id:'woman',do:'talk',scene:'zea-line',hail:3.4,at:S.woman,task:'Walk past the women',where:'They look at each man’s face as he comes up. One of them has a question for you.'},
  {id:'clerk',do:'talk',scene:'zea-clerk',hail:3.1,at:S.clerk,task:'Find out who is calling you',where:'Somebody with a writing board is waving, over by the ship-sheds.',gives:'coins',reward:{obols:48,why:'Half his pay for the ships'},note:'Half his pay. The other half when the city has silver.'},
  {id:'chase',do:'catch',who:'mikon',at:S.caught,r:2.6,task:'Get the bag back',where:'The boy ran off with it, along the beach, away from the sheds.',note:'The boy thought that it was food.'},
  {id:'bag',do:'talk',scene:'mikon-bag',at:S.caught,task:'Talk to the boy',gives:['ring','strigil','foot','knucklebone'],note:'The foot of a cup, from Sosias the potter. A ring, from Theodoros the horseman. A strigil, from Timon the wrestler. A knucklebone, from Sannion the stonecutter.'},
  {id:'women',do:'talk',scene:'zea-women',at:S.woman,task:'Go back to the women',where:'They haven’t gone home. The one who asked for your ship is looking at you.'},
  {id:'carter',do:'talk',scene:'zea-carter',at:S.carter,task:'Find a way up to the city',where:'A carter is unloading behind the beach, near the sheds.'},
  {id:'ride',do:'find',thing:'ride',at:S.carter,only:{way:'cart'},auto:'ride',prompt:'Get on the cart',task:'Ride up between the Long Walls',note:'He rode up on a cart that carries meal down to the ships. He sat at the front.'},
  {id:'road',do:'go',at:S.gate,r:24,hour:15.5,only:{way:'foot'},skip:true,task:'Walk up between the Long Walls',where:'The road runs from the harbour to the city, with a wall on either hand.',note:'He walked up between the Long Walls. It is forty stades, and he was a rower: his legs had forgotten how.'},
  {id:'gate',do:'talk',scene:'city-gate',hail:3.1,at:S.gate,task:'Go in at the gate',where:'The road ends at a gate in the city wall.',note:'The slaves who rowed are to go down as citizens, on the same list as the people of Plataia.'},
  {id:'front',do:'talk',scene:'front-way',hail:8,near:S.crest,at:S.crest,jump:{to:[...S.crest,-.90,.06],hour:17.9,card:'The road goes up between two hills. The whole town is walking home on it.'},task:'Go up the road',where:'Through the gate, and up the road.',note:'The road comes up between two hills, and there is the Acropolis. He had only known the back streets.'},
 ]},

 {id:'hinge',act:2,title:'The wrong hinge',lesson:'o-goblins',reward:{name:{potters:5},skill:{clay:1},goods:{jug:1},gift:'A jug from the last kiln.'},needs:['ashore'],thing:'foot',tale:'Take the foot of the cup to the wife of Sosias, a potter. “My door’s the one with the wrong hinge. She’s been asking me to mend it for three years.”',steps:[
  {id:'listen',do:'find',thing:'hinge',at:S.lane,among:S.doors,prompt:'Listen to the hinge',task:'Find the door with the wrong hinge',where:'The potters live by the Dipylon Gate, in the lanes just inside the wall. Try the doors.'},
  {id:'door',do:'talk',scene:'myrto-door',hail:4,at:S.myrto,task:'Talk to the woman at the door',takes:'foot',note:'The wife of Sosias is called Myrto. She has the foot of the cup now.'},
  {id:'kiln',do:'talk',scene:'myrto-kiln',at:S.kilnside,task:'Go out to the kiln',where:'Out by the Dipylon Gate and along under the wall. You can smell the neighbour’s smoke.',
   night:'“Not now,” she said. “It’s shut. Come at first light.” He slept on her step, the clean one, and she stepped over him in the morning.',note:'They are the last pots Sosias made. They have to be stacked and fired today.'},
  {id:'jug',do:'find',thing:'jug',at:S.rack,prompt:'Take the jug in both hands',gives:'pot',task:'Fetch the last jug',where:'On the drying rack, by the yard wall.'},
  {id:'stack',do:'carry',item:'pot',thing:'stack',at:S.kiln,prompt:'Set it in the kiln, foot down',takes:'pot',task:'Set the jug in the kiln',where:'Foot down. Nothing may touch.'},
  {id:'wood',do:'find',thing:'woodpile',at:S.woodpile,prompt:'Take an armful of wood',gives:'wood',task:'Fetch dry wood',where:'Olive prunings, stacked against the wall. What lies by the kiln is green. That’s for the smoke.'},
  {id:'fire',do:'carry',item:'wood',thing:'fire',auto:'fire',at:S.kiln,prompt:'Light the kiln',takes:'wood',hour:17.6,evening:true,
   meanwhile:'She took half of them out again and stacked them better. Then the door had to be bricked up and smeared with clay. It was evening before she was content.',task:'Fire the kiln',note:'Red, then black, then red again where the clay is bare.'},
  {id:'night',do:'talk',scene:'myrto-night',hour:20.2,evening:true,dark:'There was nothing more to do for the fire. They sat down by it, and it got dark.',at:S.kilnside,task:'Sit with Myrto',where:'She’s by the kiln.'},
  {id:'sleep',do:'wait',hour:6.6,span:3,evening:true,at:S.kiln,r:14,pass:true,prompt:'Sleep against the warm wall',task:'Sleep',where:'Against the kiln. It stays warm till morning.'},
  {id:'morning',do:'talk',scene:'myrto-morning',evening:true,at:S.kilnside,task:'See what has come out',note:'Eleven good jugs. That will pay the clay men until spring.'},
 ]},
 {id:'horse',act:2,title:'The father and the horse',lesson:'o-horsemen',reward:{name:{hill:4},goods:{oil:1},gift:'A flask of oil, and work in the stable if he wants it.'},needs:['ashore'],thing:'ring',tale:'Take the ring to the father of Theodoros, who sold his place in the cavalry for an oar. “My father talks to the horse. He used to talk to me.”',steps:[
  {id:'door',do:'talk',scene:'melite-door',at:S.porter,task:'Find the house with the stable',where:'In Melite, the high quarter west of the Agora.'},
  {id:'father',do:'talk',scene:'pamphilos',at:S.court,task:'Talk to the father',where:'Round the back, where the big tree stands.',takes:'ring',note:'The father of Theodoros is called Pamphilos. The horse is called Korax, and has not been out since the spring.'},
  {id:'korax',do:'find',thing:'korax',scene:'korax',at:S.korax,prompt:'Go up to the horse',task:'Go and meet Korax',where:'He’s standing by the stable. Mind his teeth.',set:{horse:true}},
  {id:'ride',do:'ride',only:{mounted:true},at:S.run,from:S.ride,least:470,lead:true,jump:{to:[-1061.7,-472.8,1.85,.0],card:'Down the hill to the west, and out at the Piraeus Gate. He walked beside the horse, and neither of them hurried.'},
   task:'Get on, and let him run',where:'Straight along the road, away from the wall. He knows where he likes to run. Turn him round when you have had enough.',note:'Korax bit him once, to find out. They went out as far as the olive trees, and then the next olive trees. He came off twice. The second time, Korax waited for him.'},
  {id:'back',do:'go',only:{mounted:true},at:S.court,r:9,lead:true,jump:{to:[-794.1,-493.7,-.53,.0],later:1.5,fetch:true},
   task:'Bring him home',where:'Up the lane, to the house with the stable.'},
  {id:'chairs',do:'talk',scene:'two-chairs',at:S.chairs,task:'Talk to Pamphilos',note:'Pamphilos would like Korax to go out again, whenever there is time.'},
 ]},
 {id:'ribbons',act:2,title:'Ribbons',lesson:'o-ribbons',reward:{name:{market:4},goods:{ribbon:2},gift:'Two ribbons from Philinna’s tray.'},needs:['ashore'],thing:'strigil',tale:'Take the strigil to the mother of Timon, a wrestler, nineteen years old. “She sells ribbons by the Herms. Tell people she’s a citizen. She likes to hear it said.”',steps:[
  {id:'busy',do:'talk',scene:'philinna-busy',at:S.philinna,task:'Find the ribbon-seller by the Herms',where:'At the top of the Agora, where the great street comes in, there’s a porch full of herms.'},
  {id:'queue',do:'stay',at:S.philinna,r:9,seconds:16,task:'Wait your turn',where:'There are three people before you.'},
  {id:'turn',do:'talk',scene:'philinna',hail:4.2,at:S.philinna,task:'Talk to Philinna',takes:'strigil',gives:'ribbon',note:'Philinna has the strigil. The ribbon is for the herm in Limnai, where the winners tie theirs.'},
  {id:'tie',do:'carry',item:'ribbon',thing:'herm',at:S.herm,prompt:'Tie the ribbon',scene:'ribbon-tied',takes:'ribbon',
   jump:{to:[12.8,442,-1.2,.0],card:'Limnai is on the far side of the rock. Mikon asked what the ribbon was for, and then he asked again, and then they were there.'},
   leap:{to:[-178,48.9,.1,.0],card:'They came back round the foot of the rock, by the west side. Mikon asked twice more what he had won.'},task:'Tie the ribbon on the herm at the wrestling ground',where:'Along the lane, and in. A walled court with raked sand.',note:'Timon’s ribbon is on the herm, with the others.'},
 ]},
 {id:'flute',act:2,title:'The fourth flute',lesson:'o-piece',reward:{name:{stone:4},goods:{chisel:1},gift:'Sannion’s chisel. Simias had kept it.'},needs:['ashore'],thing:'knucklebone',tale:'Find out who the knucklebone belongs to now. Sannion cut stone on the Acropolis, and his owner drew the wages. “There’s a column by the altar. The fourth groove from the left is mine. I cut it a hair too deep. Nobody saw.”',steps:[
  {id:'simias',do:'talk',scene:'simias',hour:16.4,comes:[16,20],at:S.simias,task:'Find the men who worked with Sannion',where:'Up on the Acropolis, at the new temple with the stone women, on the side towards the sunrise. Simias comes when the heat is over.',
   absent:'The mason does not look up. “Simias? When the heat is over. Sit in the shade, or go and earn something.”',prompt:'Wait in the shade',waits:'He sat down where the wall kept the sun off, and listened to the chisels. When the shadow had come round the corner, Simias came round it too.',note:'Simias owned Sannion, and collected his wages along with his own. Kerdon worked beside him.'},
  {id:'kerdon',do:'talk',scene:'kerdon',at:S.kerdon,task:'Talk to Kerdon',where:'By the column next to the altar.'},
  {id:'hand',do:'find',thing:'flute',auto:'flute',at:S.flute,prompt:'Put your hand on the column',task:'Find Sannion’s flute',where:'The fourth from the left. You can’t tell by looking.',note:'The fourth flute from the left is a hair deeper than the others.'},
  {id:'whose',do:'talk',scene:'whose-bone',at:S.kerdon,task:'Talk to Kerdon',note:'Nobody there could say who the knucklebone should go to. He still has it.'},
 ]},
 {id:'word',act:2,title:'The man on the tub',lesson:'o-tub',reward:{name:{potters:3},goods:{barley:1},gift:'A bag of meal from Myrto’s tub.'},needs:['hinge','horse','ribbons','flute'],tale:'Everything has been handed over, except the knucklebone and the message to the city. And somebody has been talking.',steps:[
  {id:'word',do:'talk',scene:'the-word',hail:5,at:null,near:'mikon',task:'Talk to Mikon',where:'He’s never far away.',note:'Two men are asking for him at Myrto’s.'},
 ]},

 {id:'cloaks',act:3,title:'Good cloaks',lesson:'o-storm',reward:{name:{hill:2},goods:{wine:1},gift:'A jug of wine that the two men had left behind.'},needs:['word'],tale:'Two men in good cloaks are waiting in Myrto’s yard. They have heard about the promise.',steps:[
  {id:'two',do:'talk',scene:'cloaks',hail:4.6,at:S.cloaks,task:'Talk to the two men',where:'At Myrto’s, out by the kilns.',
   night:'The gate was shut. “They’ve been waiting since noon,” said the guard. “They can wait until first light.” He slept in the porch by the tower.',note:'They want him to tell the Assembly that the generals left the men in the water.'},
  {id:'after',do:'talk',scene:'after-cloaks',at:S.kilnside,task:'Talk to Myrto',where:'By the kiln.'},
  {id:'friend',do:'talk',scene:'friend',hour:10.2,at:S.friend,task:'Find the other man at the Painted Stoa',where:'On the north side of the Agora, in front of the long porch with the paintings.',note:'If the generals are blamed, they will be put to death. They had sent forty-seven ships to fetch the men. Theramenes was one of those in charge of them, and the men in good cloaks are his friends.'},
 ]},
 {id:'pilot',act:3,title:'A pilot',lesson:'o-oarpay',reward:{name:{harbour:3},goods:{saltfish:1},gift:'Salt fish from the pilot’s own stores.'},needs:['cloaks'],tale:'He steered one of the ships that won. Ask him whether anybody could have come.',steps:[
  {id:'ask',do:'talk',scene:'pilot',at:S.pilot,task:'Ask the pilot',where:'In the Agora, by the altar where all the roads are measured from.',note:'Eukles, a pilot: the sea was flat after the fighting. The wind came some time later.'},
 ]},
 {id:'samian',act:3,title:'A Samian',lesson:'o-samians',reward:{name:{harbour:3},goods:{oil:1},gift:'A flask of oil from Samos.'},needs:['cloaks'],tale:'Samos sent ships to the battle. He was on the beach when the generals decided what to do. Ask him what he saw.',steps:[
  {id:'ask',do:'talk',scene:'samian',at:S.samian,task:'Ask the Samian',where:'At the south end of the Agora, in front of the long stoa with the dining rooms.',note:'Dexion of Samos: eight generals in a ring on the beach. One pointed at the wrecks, one at Mytilene.'},
 ]},
 {id:'oarsman',act:3,title:'An oarsman',lesson:'o-charon',reward:{name:{harbour:4},goods:{rope:1},gift:'A coil of rope from a ship that has no more use for it.'},needs:['cloaks'],tale:'He rowed in one of the forty-seven ships. Ask him what happened.',steps:[
  {id:'ask',do:'talk',scene:'oarsman',at:S.manes,task:'Ask the oarsman',where:'Up by the temple of Hephaistos, where the smiths are.',note:'Dromon, from one of the forty-seven: a sea filled her to the benches. The captain said go on. The rowers stopped.'},
 ]},
 {id:'sister',act:3,title:'A brother who came home',lesson:'o-two-obols',reward:{name:{market:3},goods:{bread:2},gift:'Two loaves. She had baked for one more than there were.'},needs:['cloaks'],tale:'Her brother was in the water too, and he is at home. Ask her how he got there.',steps:[
  {id:'ask',do:'talk',scene:'sister',at:S.sister,task:'Ask the woman at the fountain',where:'At the fountain house, in the south-east corner of the Agora. She goes twice a day.',note:'Aristylla: a small boat with a lamp picked up her brother. There was a big man in it who told them to go back.'},
 ]},
 {id:'black',act:3,title:'The man at the end',lesson:'o-mourners',reward:{name:{market:2},goods:{garlic:1},gift:'A plait of garlic. The hired man had been paid partly in it.'},needs:['cloaks'],tale:'People in black are standing in the Agora. They have all lost somebody. Go and ask them who.',steps:[
  {id:'see',do:'talk',scene:'in-black',at:S.black,task:'Talk to the people in black',where:'In the middle of the Agora. Nobody walks close to them.'},
  {id:'trail',do:'trail',who:'hired',at:S.hiredAt,path:wayOut,task:'Follow the man at the end',where:'Up the great street, and not too near.'},
  {id:'paid',do:'talk',scene:'hired',hail:6.5,at:S.paid,task:'See who he meets',where:'By the porch at the top of the square.',note:'The man at the end lost a brother at Syracuse, seven years ago. A friend of Theramenes pays him three obols to cry for this year’s dead.'},
 ]},
 {id:'sherds',act:3,title:'Two rows',lesson:'o-sherd',reward:{name:{potters:3},goods:{lamp:1},gift:'A lamp for the next time he has to think at night.'},needs:['pilot','samian','oarsman','sister','black'],tale:'Everybody has told him something about that night. Now he has to find out what he saw himself, and what he only heard.',steps:[
  {id:'draw',do:'talk',scene:'sherds',hail:5,near:S.sherds,hour:16.6,at:S.sherds,
   meanwhile:'He walked about until the light was yellow. Five people had told him five things. He had been there himself, and he was less and less sure what he had seen.',
   night:'The gate was shut. Mikon called through the crack that he was all right, it was warm by the kiln, and there were sherds. They opened at first light.',
   task:'Go back to Myrto’s yard',where:'Mikon has run ahead to the kilns with something in his shirt.',says:'I’ve got an idea. I’ll show you at the kilns.'},
  {id:'sort',do:'find',thing:'sherds',auto:'sort',now:true,evening:true,at:S.sherds,prompt:'Lay out the sherds',task:'Put each piece in its row',where:'One row for what he saw himself, one for what he was told.',note:'Two things that he had been sure of went across to the other row.'},
  {id:'after',do:'talk',scene:'sherds-after',hail:9,evening:true,near:S.sherds,at:S.sherds,task:'Talk to Mikon'},
  {id:'sleep',do:'wait',hour:23,span:3,evening:true,at:S.kiln,r:14,pass:true,prompt:'Sleep against the warm wall',task:'Sleep',where:'Against the kiln.'},
  {id:'water',do:'find',thing:'water',auto:'water',now:true,at:S.kiln,task:'Sleep',note:'A big man held the other end of the plank. A boat took him. He told them to come back.'},
 ]},

 {id:'cousin',act:4,title:'Singing',lesson:'o-sheep',reward:{name:{potters:4},goods:{figs:2},gift:'Two strings of figs from the plate that went round the lane.'},needs:['sherds'],tale:'It is the feast of the families. Everybody belongs to somebody tonight.',steps:[
  {id:'home',do:'go',at:S.home,r:4.5,task:'Walk down the street',where:'It’s the potters’ street, by the Dipylon Gate. Mikon is with you.'},
  {id:'sing',do:'talk',scene:'singing',hail:3.6,at:null,near:'mikon',task:'Talk to Mikon',where:'He’s never far away.',note:'Mikon is his cousin now. The Assembly is tomorrow.'},
 ]},
 {id:'fifty',act:4,title:'The fifty',lesson:'o-dawn',reward:{name:{hill:3},goods:{olives:1},gift:'A jar of olives for the hill. It takes all day.'},needs:['cousin'],tale:'Tomorrow he may have to speak to the whole city. The fifty men who run the Assembly can tell him how it is done.',steps:[
  {id:'door',do:'talk',scene:'round-house',hour:18.7,at:S.server,task:'Go to the Round House',where:'On the west side of the Agora, under the temple of Hephaistos. It’s round. You can’t miss it.',note:'The herald asks who wishes to speak, and you walk forward. The Council wants one vote on all six generals. If they are guilty, they die.'},
  {id:'bench',do:'talk',scene:'old-man',hour:19.3,at:S.sokrates,task:'Talk to the man without shoes',where:'He’s sitting on the bench by the door of the Round House.',note:'He told the old man about the big man on the plank. Until then he had not told anybody.'},
  {id:'sleep',do:'wait',hour:6.2,span:3,evening:true,at:S.porch,r:14,pass:true,one:true,prompt:'Sleep in the porch',task:'Sleep',where:'In the porch where you slept the first night, at the top of the Agora.'},
 ]},

 {id:'hill',act:5,title:'The hill',lesson:'o-alone',reward:{name:{hill:5},goods:{mat:1},gift:'The mat that he sat on. Nobody came back for it.'},needs:['fifty'],tale:'Six of the generals are to be judged today, all of them with one vote. If it goes against them, they die. He has made a promise.',steps:[
  {id:'up',do:'go',at:S.wayIn,r:15,task:'Go up to the Pnyx',where:'South along the west side of the Agora, and up the hill on the right. Everybody is going there.'},
  {id:'woman',do:'talk',scene:'zea-hill',hour:9.4,hail:3.6,at:S.zeaHill,task:'Go in',where:'At the end of the wall. Somebody is standing there who knows you.'},
  {id:'seat',do:'talk',scene:'make-room',hour:10.6,hail:2.7,at:S.place,task:'Find somewhere to sit',where:'There’s a way through the middle, up from the platform.',note:'One man would not make room. Another did.'},
  {id:'herald',do:'talk',scene:'who-wishes',now:'anywhere',at:S.place,task:'Listen'},
  {id:'stand',do:'choose',key:'stand',at:S.step,task:'Go down to the platform, or stay where you are',where:'The platform is in front of you, at the foot of the slope.',
   options:[{value:'up',at:S.step,prompt:'Go up'},{value:'stay',at:S.slope,prompt:'Stay where you are'}]},
  {id:'speech',do:'talk',scene:'speech',now:'anywhere',only:{stand:'up'},at:S.step,task:'Speak',note:'He said it to the city, as he had promised.'},
  {id:'stranger',do:'talk',scene:'word-for-word',now:'anywhere',only:{stand:'stay'},set:{said:'silent'},at:S.place,task:'Listen',note:'A man he had never seen said it for him, word for word.'},
  {id:'trial',do:'talk',scene:'trial',hour:12.4,now:'anywhere',at:S.place,task:'Listen',note:'They voted twice, and the second time it went against the six. One of them asked the city to pay the vows they had made.'},
  {id:'down',do:'go',at:S.top,r:7,jump:{to:[-456,-281,-2.75,.0],hour:16.3,card:'They went down as they had come up, in twos and threes. Some of them were already talking about supper.'},task:'Go down',where:'Back through the Agora, past the altar of Zeus, to the porch at the top of the square.'},
  {id:'boy',do:'talk',scene:'mikon-told',hail:5,at:null,near:'mikon',task:'Talk to Mikon',where:'He’s never far away.',note:'Mikon had told the barber about the tub. That is how the whole hill knew.'},
 ]},

 {id:'bier',act:6,title:'The empty bier',lesson:'o-regret',reward:{name:{gods:5},goods:{jar:1},gift:'A water jar with three handles, from Myrto.'},needs:['hill'],tale:'For the ones who were not found.',steps:[
  {id:'walk',do:'go',at:S.bier,r:7.5,task:'Walk with the empty bier',where:'Behind it. Nobody is going fast.'},
  {id:'beside',do:'talk',scene:'beside',hail:7,at:S.bier,task:'Talk to Myrto',where:'She’s beside you.',note:'The cracked pot is for Sosias, and for one of the generals.'},
  {id:'name',do:'talk',scene:'one-name',only:{simias:'name'},at:S.kerdonStone,task:'Talk to Kerdon',where:'By the stone with the names.',note:'Sannion is on the stone, at the bottom, without a father’s name.'},
  {id:'names',do:'find',thing:'names',auto:'read',at:S.reading,prompt:'Read the names',task:'Read the names',where:'On the tall stone, behind the chests.'},
  {id:'ledge',do:'carry',item:'knucklebone',thing:'ledge',only:{simias:['anybody','freed']},at:S.reading,prompt:'Leave the knucklebone on the ledge',takes:'knucklebone',task:'Leave the knucklebone',where:'There’s a ledge at the foot of the stone.',note:'There was no name for him. He left the knucklebone on the ledge.'},
  {id:'knock',do:'find',thing:'knock',at:S.myrto,jump:{to:[-613.9,-777.5,.14,.0],hour:15.6,card:'A month later.'},prompt:'Knock',task:'Go to the front door',where:'Myrto’s. The one with the wrong hinge.'},
  {id:'door',do:'talk',scene:'last-door',now:'anywhere',at:S.myrto,task:'Wait',note:'Myrto mended the hinge herself.'},
 ]},
];

// ---- who stands where, and when ----
// with: [quest, first step, last step] while the quest is there; after: once
// the quest is done; from: once that step is reached. Several entries may
// share one id: the last that applies is where that person is.
export const cast=[
  {id:'zea-woman',at:S.woman,yaw:-1.6,clip:'idle',with:['ashore','beach','carter']},
  {id:'clerk',at:S.clerk,yaw:.3,clip:'hold',with:['ashore','beach','carter']},
  {id:'carter',at:S.carter,yaw:-1.2,clip:'idle',with:['ashore','beach','carter']},
  {id:'guard',at:S.gate,yaw:-.56,clip:'idle',things:['spear'],with:['ashore','ride','front'],after:'ashore'},

  {id:'myrto',at:S.myrto,yaw:-1.27,clip:'idle',with:['hinge','door','door']},
  {id:'myrto',at:S.kilnside,yaw:1.9,clip:'idle',with:['hinge','kiln','morning'],after:'hinge'},
  {id:'doorkeeper',at:S.porter,yaw:-.2,clip:'idle',act:2},
  {id:'pamphilos',at:S.court,yaw:.6,clip:'idle',with:['horse','door','back']},
  {id:'pamphilos',at:S.chairs,yaw:-1.2,clip:'sit',sit:true,with:['horse','chairs','chairs'],after:'horse'},
  {id:'philinna',at:S.philinna,yaw:2.09,side:-1,clip:'idle',act:2},
  {id:'sneerer',at:[-394.2,-518.2],yaw:-1.5,clip:'idle',with:['ribbons','turn','turn']},
  {id:'customer-1',at:[-395.7,-521.7],yaw:-.8,clip:'talk',with:['ribbons','busy','queue']},
  {id:'customer-2',at:[-394.6,-522.6],yaw:-.9,clip:'listen',with:['ribbons','busy','queue']},
  {id:'customer-3',at:[-394.3,-518.3],yaw:-1.9,clip:'idle',with:['ribbons','busy','queue']},
  {id:'simias',at:S.simias,yaw:.9,clip:'idle',act:2,comes:['flute','simias']},
  {id:'kerdon',at:S.kerdon,yaw:2.4,side:1,clip:'idle',things:['mallet','chisel'],act:2},
  {id:'baker',at:S.baker,yaw:1.4,clip:'idle',things:['hand-basket'],act:2},
  {id:'cloak-1',at:S.cloaks,yaw:-1.4,clip:'idle',with:['cloaks','two','two']},
  {id:'cloak-2',at:[-640.9,-818.5],yaw:-1.2,clip:'idle',with:['cloaks','two','two']},
  {id:'cloak-2',at:[-406.2,-513.2],yaw:.8,clip:'idle',with:['black','trail','paid']},
  {id:'friend',at:S.friend,yaw:2.9,clip:'idle',with:['cloaks','after','friend'],after:'cloaks'},
  {id:'eukles',at:S.pilot,yaw:.6,clip:'idle',act:3},
  {id:'samian',at:S.samian,yaw:-.4,clip:'idle',act:3},
  {id:'manes',at:S.manes,yaw:.8,clip:'idle',act:3},
  {id:'nikarete',at:S.sister,yaw:-.3,clip:'idle',things:['head-hydria'],act:3},{id:'nikarete',at:S.sister,yaw:-.3,clip:'idle',things:['head-hydria'],with:['sister','ask','ask']},
  {id:'black-1',at:S.black,yaw:-2.4,clip:'idle',act:3},
  {id:'black-2',at:[-320.7,-437.3],yaw:-2.2,clip:'idle',act:3},
  {id:'black-3',at:[-323.4,-435.2],yaw:-2.6,clip:'idle',act:3},
  {id:'hired',at:S.hiredAt,yaw:-2.1,clip:'idle',with:['black','see','trail']},
  {id:'hired',at:S.paid,yaw:2.4,clip:'idle',with:['black','paid','paid']},
  // Act 4.
  {id:'server',at:S.server,yaw:1.57,clip:'idle',with:['fifty','door','bench']},
  {id:'sokrates',at:S.sokrates,yaw:1.30,clip:'sit',sit:true,with:['fifty','door','bench']},
  // Act 5. The hill's own people are in story-assembly.js.
  {id:'zea-woman',at:S.zeaHill,yaw:-1.9,clip:'idle',with:['hill','up','down']},
  // The cousin has come to look on. At the altar, in the evening, he is "passer".
  {id:'friend',at:S.cousinHill,yaw:-1.9,clip:'folded',with:['hill','up','boy']},
  // Act 6.
  {id:'myrto',at:S.bier,roams:true,with:['bier','walk','beside']},
  {id:'myrto',at:[-927.3,-1041.2],yaw:2.29,clip:'idle',with:['bier','name','ledge']},
  {id:'myrto',at:S.myrto,yaw:-1.27,clip:'idle',with:['bier','door','door'],after:'bier'},
  {id:'pamphilos',at:[-928.6,-1037.9],yaw:2.5,clip:'idle',only:{theodoros:['both','well','horse']},with:['bier','walk','ledge']},
  {id:'philinna',at:[-921.4,-1044.6],yaw:-.85,clip:'idle',only:{sneer:'spoke'},with:['bier','walk','ledge']},
  {id:'zea-woman',at:[-920.4,-1051.2],yaw:-2.6,clip:'idle',only:{zea:'truth'},with:['bier','walk','ledge']},
  {id:'kerdon',at:S.kerdonStone,yaw:.9,clip:'idle',things:['mallet','chisel'],only:{simias:'name'},with:['bier','walk','ledge']},
  {id:'shipwatch',at:S.ship,yaw:.25,clip:'idle',act:2},
  {id:'runner',at:S.grove,yaw:.6,clip:'idle',act:2},
  {id:'bencher',at:S.bench,yaw:1.1,clip:'sit',sit:true,act:2},
];

// Short meetings between the four errands, once each. after: how many of the
// act's quests are done, or the quest that must be.
export const later=[
  {after:0,act:2,who:'baker',scene:'loaf'},{after:1,act:2,who:'bencher',scene:'bench'},{after:'ribbons',act:2,who:'philinna',scene:'philinna-after'},
  {after:0,act:2,who:'shipwatch',scene:'dry-ship'},{after:0,act:2,who:'runner',scene:'last-torch'},
  {after:0,act:6,who:'pamphilos',scene:'beside-pamphilos',during:'bier'},{after:0,act:6,who:'philinna',scene:'beside-philinna',during:'bier'},{after:0,act:6,who:'zea-woman',scene:'beside-zea',during:'bier'},
];

// ---- the Journal: what is attested and what is ours ----
export const evidence={
  1:{known:[
      ['The battle and the storm','A hundred and ten ships were manned in thirty days with every man of age, free and slave, and many of the horsemen. They won. Twenty-five were lost with their crews, and few men reached land.','Xenophon, Hellenika 1.6.24–35'],
      ['Freed for rowing','The slaves who rowed were freed and written in “as Plataians”. A comedy of the next winter grumbles about it. How much of a citizen it made them is still argued.','Aristophanes, Frogs 693–694; Hellanikos, FGrH 323a F25'],
      ['Two obols a day','The city had a fund that paid out two obols a day. Who got them is not written down. In this year a man called Archedemos was in charge of it.','Xenophon, Hellenika 1.7.2; Aristotle, Constitution of the Athenians 28.3'],
      ['Counting gear','The dockyard boards kept lists of hulls, oars and cables, and pursued people for what was missing. The lists that survive are a generation later.','Demosthenes 47.20–22; IG II² 1629, of 325/4'],
      ['Hauled up stern first','A warship was drawn out of the water by her stern, as the slips at Zea show. Her gear was listed in two kinds: the wooden (oars, ladders, poles, mast) and the hanging (cables, sail, ropes, anchors).','Lovén, The Ancient Harbours of the Piraeus I.1; Weller, Athens and its Monuments (1913) 392–393'],
      ['Huts between the walls','In the second year of the war country people lived between the Long Walls, and the plague came up from the harbour.','Thucydides 2.17, 2.48, 2.52'],
    ],ours:'The Halkyone and the Thetis, the woman of Zea, the clerk, the carter, the guard, Mikon and every word. Lykos himself. The open beach between the sheds, and who and what lies on it that morning.'},
  2:{known:[
      ['The column next to the altar','Simias, Kerdon, Sindron, Sokles and Sannion fluted that column of the Erechtheion for wages. Simias was a resident foreigner, and Sannion is taken to have been his slave.','IG I³ 476, accounts of 408/7 BCE'],
      ['The same wage','Citizens, resident foreigners and slaves are listed side by side at the same rate, about a drachma a day.','IG I³ 474–479'],
      ['Horsemen at the oar','Many of the cavalry served in the fleet that summer.','Xenophon, Hellenika 1.6.24'],
      ['Selling ribbons','A man’s right to be a citizen was once attacked because his mother had sold ribbons in the Agora. He answered that the law protected her.','Demosthenes 57.30–34, about 345 BCE'],
      ['Red, black, red','Attic pots went through three stages in one firing: air, then smoke, then air again. The clay turned red, all of it turned black, and only the bare clay turned back.','Wikipedia, Three-phase firing; World History Encyclopedia, Greek Pottery'],
      ['A robe for a sail','At the great feast Athena’s new robe was hauled up a mast with ropes: a comedy of about these years says so. A ship on wheels to carry it is certain only for later centuries, and nobody says where it stood in between.','Strattis, Macedonians; Pausanias 1.29.1'],
      ['The last runner','In the torch race at the same feast the crowd at the gate slapped the slow ones with the flat of the hand. A comedy of the next winter remembers one of them.','Aristophanes, Frogs 1089–1098'],
    ],ours:'The man who minds the ship and the boy under the trees. Sosias, Theodoros and Timon, their families and houses. Sannion’s name and his work are real. That he rowed, drowned and cut one flute too deep is ours, and so is what Simias and Kerdon say.'},
  3:{known:[
      ['Ships for the wrecks','After the battle the generals decided that forty-seven ships, under the captains Theramenes and Thrasyboulos and some of the officers, should sail to the wrecks, and the rest against Mytilene. Wind and a great storm stopped them.','Xenophon, Hellenika 1.6.35'],
      ['One of the eight in the water','A speaker for the generals said that one of them had been on a sinking ship himself and had been saved. He gave no name.','Xenophon, Hellenika 1.7.32'],
      ['People in black','At the feast of families, men in black with their hair cut short came before the Assembly as relations of the dead. Xenophon says that Theramenes’ side had arranged it. Diodorus knows only of real families.','Xenophon, Hellenika 1.7.8; Diodorus 13.101'],
      ['Who began it','Xenophon has Theramenes attack first. In Diodorus the generals wrote home against him, and so made an enemy of the best speaker they could have had.','Xenophon, Hellenika 1.7.4–8; Diodorus 13.101'],
      ['The living or the dead','In Xenophon, living men were left on the wrecks. In Diodorus, it was the unburied dead that made the people angry.','Xenophon, Hellenika 1.7.11; Diodorus 13.100–101'],
    ],ours:'Everybody Lykos asks, and all that they tell him. The man who is paid to cry, and his brother. The big man on the plank: that Lykos met the general who was saved is our invention.'},
  4:{known:[
      ['The Apatouria','At this feast in autumn the brotherhoods met, and fathers swore at the altar that their children were theirs. In 406 it fell between the two Assemblies about the generals.','Xenophon, Hellenika 1.7.8; Andokides 1.126–127'],
      ['The fifty','The Council’s fifty presidents dined together in the Tholos, the Round House. A third of them stayed there day and night.','Aristotle, Constitution of the Athenians 43–44, some 80 years later'],
      ['His tribe’s turn','Sokrates sat on the Council that year, and his tribe, Antiochis, was presiding when the generals were judged. He says it was the only office he ever held.','Plato, Apology 32b'],
      ['Was he in the chair?','Xenophon’s memoir makes him chairman for the day. The same writer’s history only names him among the presidents who were asked, and Plato says only that he was one of them.','Xenophon, Memorabilia 1.1.18, 4.4.2; Hellenika 1.7.15; Plato, Apology 32b'],
      ['Barefoot','Those who knew him say that he went without shoes in all weathers.','Plato, Symposion 174a, 220b; Xenophon, Memorabilia 1.6.2'],
    ],ours:'The evening, the man with the lamp, the bench, and every word that Sokrates says here. Nobody recorded what he said that night, or whether he said anything.'},
  5:{known:[
      ['The man on the meal tub','A man came forward who said that he had been saved on a meal tub, and that the drowning had told him to report that the generals had not picked up the men who had been bravest for their country.','Xenophon, Hellenika 1.7.11'],
      ['The red rope','A comedy of 425 has latecomers in the Agora running from a rope dipped in red.','Aristophanes, Acharnians 21–22'],
      ['One man stayed sitting','Some presidents refused to put an unlawful question. The crowd shouted for them to be charged too, and they gave way, all but Sokrates.','Xenophon, Hellenika 1.7.12–15; Plato, Apology 32b'],
      ['Two votes','Euryptolemos moved that each man be tried by himself. The show of hands went for him. Menekles objected on oath, they voted again, and it went for the Council.','Xenophon, Hellenika 1.7.16–34'],
      ['The six','Perikles, son of the great Perikles, Diomedon, Lysias, Aristokrates, Thrasyllos and Erasinides were put to death. Two more had not come home.','Xenophon, Hellenika 1.7.1–2, 1.7.34; Diodorus 13.101'],
      ['What Diomedon asked','As he was led away he asked the city to pay the vows that the generals had made for the victory. Only Diodorus tells it. Xenophon has nothing about it.','Diodorus 13.102'],
    ],ours:'What Lykos says and chooses, his neighbours, the good cloaks, and the man who paid the vow. The words of Euryptolemos, Menekles, the herald and Diomedon follow what these writers report. Why Menekles objected is not told. That he called the motion unlawful is the usual reading of such an oath.'},
  6:{known:[
      ['The empty bier','Bones in cypress chests, one for each tribe, on wagons, and one bier spread and carried empty for the missing. Anybody might walk with them, and women of the family came to the grave.','Thucydides 2.34'],
      ['Names on the stone','Lists of the war dead have survived, tribe by tribe, with bare names and no fathers.','IG I³ 1144, 1147'],
      ['Slaves among the names','Pausanias saw a stone here with slaves on it who had died fighting beside their masters.','Pausanias 1.29.7'],
      ['They were sorry','Not long after, the Athenians regretted it and voted to prosecute the men who had misled them. Those men escaped in a riot. One of them, Kallixeinos, came back later, was hated by everybody, and died of hunger.','Xenophon, Hellenika 1.7.35'],
    ],ours:'No writer describes the funeral of this winter, so the day, the stone and its names are ours. So is the hinge.'},
};
