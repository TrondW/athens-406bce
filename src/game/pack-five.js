// Book Five, "The Long Winter": Maimakterion 405 to Mounichion 404. A jar that
// has to last; a bell that is carried along the wall; words that one may not
// say; a boat without a light; a play in a street without bread; a vote; the
// day the walls came down; and a meeting of the neighbours.
//
// Nobody dies in it. That people did is said, and not shown.
//
// Flags: w:less 'self'|'even'|'others' (set by the work w-ration: who had the
// smallest bowl) · w:rope 'hold'|'stop'|'blind' · w:word 'say'|'cut'|'quiet' ·
// w:grain 'street'|'half'|'sell' · w:part 'donkey'|'god'|'ferry' ·
// w:vote 'yes'|'no'|'none' · w:stone 'step'|'table'|'back'. It remembers those
// of book four (g:…) and, where they exist, those of the house (home:…).
// The last meeting is put together by src/life/grain/ending.js.
import {spots as F} from './pack-four.js';
import {homeAt,homeYaw} from '../world/home-site.js';
import {lines} from '../life/grain/ending.js';
import {place,S as D} from '../life/grain/gap.js';
import {keepsakes} from '../life/works-art/bag.js';
const to=(a,b)=>+Math.atan2(b[0]-a[0],b[1]-a[1]).toFixed(2),eyes=(a,b)=>[...a,+Math.atan2(a[0]-b[0],a[1]-b[1]).toFixed(2),0];
export const spots={lane:F.lane,lane2:F.lane2,lane3:F.lane3,door:F.door,dip:[-689,-765],tower:[-726,-700],rope:[-720.5,-706],barber:[-404,-515],belt:[-407.5,-512],shore:[-5920,3990],boat:[-5912,3999],hill:[-601,-8],place:[-630,-10],gate:F.gate,wall:place(...D.work),wall2:place(...D.talk),pipes:place(...D.piper),list:place(...D.spartan),gap:place(105,0)};
const S=spots,Y=1,day=(m,d)=>({day:[m,d,Y]}),lane=eyes(homeAt(8.5,2.1),F.lane);

export const people={
  'w-simylos':{name:'Simylos',called:'the man with the rope',who:{seed:5107,sex:'men',age:'adult',head:'C',dress:'tunic',cloth:0x5f5a48,border:0x37342a,pattern:0,shod:false,tall:1.0}},
  'w-piper':{name:'A girl with two pipes',called:'the girl with the pipes',who:{seed:5113,sex:'women',age:'youth',cloth:0xd98f4a,border:0x3f6f78,cap:false,tall:.98}},
  'w-spartan':{name:'A Spartan with a list',called:'the Spartan',who:{seed:5119,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0x8a2f28,border:0x4a1c18,pattern:0,shod:true,tall:1.04}},
};
export const things={
  'w-bell':{name:'The bell',text:'It goes along the wall from one guard to the next, all night. If it stops, somebody is asleep.'},
  'w-stone':{name:'A stone from the wall',text:'As big as a loaf. There is lime on one side. Somebody laid it in a hurry, and laid it straight.'},
};
export const drawings=keepsakes({'w-bell':'A bronze hand bell','w-stone':'A stone with lime on it'});

export const quests=[
 {id:'w-store',title:'Struck level',tale:'There are ships before the harbour, and an army at the gymnasium. There is one jar, and there are six bowls.',needs:['g-home'],when:day('Maimakterion',6),
  open:[{text:'They came by land and by sea. The king of the Spartans slept at the Academy, in a tent, under the olive trees.'},{text:'Nobody attacked. That was the clever part.'},{small:'Book Five',title:'The Long Winter',foot:'Athens · November, 405 BCE'}],steps:[
  {id:'jar',do:'talk',scene:'w-jar',at:S.lane,task:'Look into the jar with the others',where:'At home.',lesson:'w-siege'},
  {id:'share',do:'work',work:'w-ration',need:.3,at:S.lane,prompt:'Divide it',again:'Myrto counts it on her fingers, and shakes her head. “That’s spring without us.”',task:'Make the jar last until the new moon after next',where:'At home. A man’s measure, or less.'},
  {id:'eat',do:'talk',scene:'w-bowls',at:S.lane,task:'Hand out the bowls',where:'At home.'},
  {id:'night',do:'wait',hour:20,span:3,at:S.door,r:12,pass:true,prompt:'Bank the fire',meanwhile:'It got dark early. One burned what gave light and warmth at once, and went to bed when it was gone.',task:'Bank the fire',where:'At the door.'},
  {id:'knock',do:'talk',scene:'w-knock',at:S.lane3,task:'Somebody is at the door',where:'It is late, and she knocks as if she hoped that nobody would hear.'},
 ],reward:{name:{potters:4}}},

 {id:'w-watch',sky:'north',title:'The bell',tale:'It is your street’s turn on the wall. One man carries the bell, and nobody may sleep.',needs:['w-store'],when:day('Maimakterion',24),steps:[
  {id:'take',do:'talk',scene:'w-take',at:S.dip,hour:20.5,gives:'w-bell',task:'Take the bell from the guard',where:'By the big double gate, below your street.',lesson:'w-bell'},
  {id:'walk',do:'go',at:S.tower,r:9,task:'Carry the bell to the next post',where:'Up along the inside of the wall.'},
  {id:'listen',do:'stay',at:S.tower,r:9,seconds:12,task:'Stand and listen',where:'Nobody answers. But something is scraping on the stone.'},
  {id:'rope',do:'talk',scene:'w-rope',at:S.rope,hail:6,task:'Find out who is there',where:'In the corner behind the steps.'},
  {id:'back',do:'carry',item:'w-bell',takes:'w-bell',thing:'w-post',at:S.dip,prompt:'Pass the bell on',task:'Take the bell back to the gate',where:'By the big double gate. They are waiting for it.',note:'One night on the wall. The bell was cold enough to hurt.'},
  {id:'dawn',do:'talk',scene:'w-dawn',at:S.lane2,task:'Go home',where:'It is getting light. There is somebody in your street.',hour:6.3},
 ],reward:{name:{hill:4,potters:2}}},

 {id:'w-word',title:'What one may not say',tale:'A man in the Council has said what everybody is thinking. He is in prison.',needs:['w-watch'],when:day('Poseideon',12),steps:[
  {id:'news',do:'talk',scene:'w-news',at:F.agora,task:'Ask Chrysis why everybody is whispering',where:'In the Agora, by the ribbon stalls. She still has the bowl.',lesson:'w-silence'},
  {id:'chair',do:'talk',scene:'w-chair',at:S.barber,task:'Go and be shaved',where:'Meidon has carried his stool up from Piraeus. It stands by the altar.'},
  {id:'after',do:'talk',scene:'w-cut',at:S.barber,task:'Stay until the others have gone',where:'At the barber’s.'},
 ],reward:{name:{hill:3,market:3}}},

 {id:'w-boat',title:'A boat without a light',tale:'Out there are a hundred and fifty ships. Somewhere behind them is one that makes a noise when one gets close.',needs:['w-word'],when:day('Gamelion',1),steps:[
  {id:'word',do:'talk',scene:'w-signal',at:S.lane2,task:'Speak to the man in your street',where:'He is wet up to his neck, in this weather.',lesson:'w-runner'},
  {id:'shore',do:'go',at:S.shore,r:14,jump:{to:eyes([-5926,3983],S.boat),card:'They went down in the dark, by the road between the walls. At the small harbour they had sunk old hulls across the mouth. A ship could not get over them. A boat could.',hour:21},task:'Go to the small harbour below Mounichia',where:'On the far side of the hill, away from the lights.'},
  {id:'lamp',do:'work',work:'g-lamp',with:{covered:true},need:.25,at:S.shore,prompt:'Uncover the lamp',again:'They have turned back into the dark. After a while somebody out there whistles, twice. Once more.',task:'Bring the boat in',where:'Show the light when nobody else is looking.',reward:{skill:{sea:2}}},
  {id:'sacks',do:'talk',scene:'w-sacks',at:S.boat,task:'Help to unload',where:'Without a word.',leap:{to:lane,card:'Forty sacks went up that road before it was light, one at a time, on people’s backs. Nobody asked where they were going.',hour:7}},
  {id:'pour',do:'work',work:'g-measure',with:{rounds:8},need:.35,at:S.lane3,only:{'w:grain':['street','half']},prompt:'Measure it out',again:'An old man looks into his bag, and then at you. He does not say anything. Once more.',task:'Measure out the wheat',where:'In your own street. They have brought their own bags.',reward:{name:{potters:8}}},
  {id:'mine',do:'find',thing:'w-mine',at:S.door,prompt:'Carry yours in',only:{'w:grain':['street','half']},reward:{stash:{wheat:5}},task:'Carry in what is left for you',where:'At your own door.'},
  {id:'sold',do:'find',thing:'w-sold',at:S.door,prompt:'Count it',only:{'w:grain':'sell'},reward:{obols:60,name:{potters:-6}},task:'Count the money',where:'At your own door.'},
  {id:'crown',do:'talk',scene:'w-crown',at:[-422.5,-404],task:'Go to the ten bronze heroes',where:'By the Council House. Something is being called out.'},
 ],reward:{name:{harbour:6}}},

 {id:'w-frogs',sky:'north',title:'A play in a street without bread',tale:'It is Lenaia time, and there is no Lenaia worth the name. Mikon has had an idea.',needs:['w-boat'],when:day('Gamelion',12),steps:[
  {id:'idea',do:'talk',scene:'w-idea',at:S.lane3,task:'Hear Mikon’s idea',where:'In your street. He has got a jar on his head.'},
  {id:'steps',do:'work',work:'w-chorus',need:.3,at:S.lane,prompt:'Learn the steps',again:'Myrto claps. “No. The frogs go left. The donkey goes left as well. Everybody goes left.”',task:'Learn the frogs’ dance',where:'In the street. Watch, and then do it.'},
  {id:'dusk',do:'wait',hour:19,span:3,at:S.lane,r:16,pass:true,prompt:'Wait until it gets dark',meanwhile:'They spent the afternoon arguing about the donkey’s ears.',task:'Be there when it gets dark',where:'In your street.'},
  {id:'play',do:'talk',scene:'w-play',at:S.lane3,task:'Play it',where:'Everybody has brought something to sit on, and nobody has brought anything to eat.',lesson:'w-comedy'},
 ],reward:{name:{potters:6}},},

 {id:'w-peace',title:'With your hand',tale:'Theramenes has come back from Sparta. He was gone for three months, and people counted them.',needs:['w-frogs'],when:day('Elaphebolion',24),steps:[
  {id:'gate',do:'talk',scene:'w-envoys',at:S.gate,jump:{to:eyes([-1196,428],S.gate),card:'The whole city was at the Piraeus Gate. Those behind could not see anything, so they asked, and those in front could not see anything either.',hour:16},task:'Hear what the guard has heard',where:'At the Piraeus Gate, in the crowd.',lesson:'w-terms'},
  {id:'hill',do:'talk',scene:'w-hill',at:S.hill,hour:7.5,task:'Go up to the hill in the morning',where:'At the way in, where one is counted.'},
  {id:'hand',do:'choose',key:'w:vote',at:S.place,task:'Vote',where:'They ask those who want the peace to show their hands.',options:[{at:S.place,prompt:'Raise your hand for the peace',value:'yes'},{at:[S.place[0]+3,S.place[1]+2.4],prompt:'Wait, and raise it against',value:'no'},{at:[S.place[0]-2.6,S.place[1]+3],prompt:'Keep your hands in your cloak',value:'none'}],note:'He looked at his hand for a while afterwards. It looked like the other one.'},
  {id:'down',do:'talk',scene:'w-down',at:S.hill,task:'Go down with the others',where:'By the way in. Nobody is in a hurry.'},
 ]},

 {id:'w-walls',title:'With pipes',tale:'The walls are to come down. Everybody who built them is asked to help.',needs:['w-peace'],when:day('Mounichion',18),steps:[
  {id:'come',do:'talk',scene:'w-pipes',at:S.wall2,jump:{to:eyes(place(...D.look),S.gap),card:'One could hear it from the Agora. It was music, and it was good.',hour:10},task:'Go to the Long Wall',where:'Below the Piraeus Gate, where your street mended its stretch.',lesson:'w-flutes'},
  {id:'lever',do:'work',work:'w-lever',need:.25,at:S.wall,prompt:'Take the bar',again:'It has slipped. The girl stops playing until you have it again.',task:'Take down your own stretch',where:'At the edge of the gap. Row by row, from the top.'},
  {id:'stone',do:'find',thing:'w-loose',at:S.wall,prompt:'Pick up a stone',gives:'w-stone',task:'There is one that you know',where:'At the foot of the wall. It has your own lime on it.'},
  {id:'what',do:'talk',scene:'w-stone',at:S.gate,task:'Go home by the gate',where:'Up along the wall. The guard is still standing in it.',leap:{to:lane,card:'There was a hole in the wall that one could have driven an army through. People went on using the gate.',hour:17}},
  {id:'lay',do:'carry',item:'w-stone',takes:'w-stone',thing:'w-home',at:S.door,prompt:'Put the stone down',task:'Bring the stone home',where:'At your own door.',note:'It lies in front of the door. It is the straightest stone in the street.'},
 ]},

 {id:'w-meet',title:'The neighbours’ meeting',tale:'Somebody has put benches in the street.',needs:['w-walls'],when:day('Mounichion',24),steps:[
  {id:'bench',do:'talk',scene:'w-bench',at:S.lane2,task:'Ask what the benches are for',where:'In your street.'},
  {id:'dusk',do:'wait',hour:18.4,span:3,at:S.lane,r:16,pass:true,prompt:'Sit down',meanwhile:'They came one after another, and each of them said that they could only stay for a moment.',task:'Wait until everybody is there',where:'In your street, in the evening.'},
  {id:'meet',do:'talk',scene:'w-meet',at:S.lane,task:'Hear what they have to say',where:'They have stopped talking. That is never a good sign.'},
  {id:'hang',do:'find',thing:'w-wreath',at:S.door,only:{'end:gift':'wreath'},prompt:'Hang up the wreath',reward:{thing:'wreath'},task:'Hang the wreath on the door',where:'At home. It is already a little dry.'},
  {id:'in',do:'go',at:S.door,r:5,task:'Go home',where:'It is four steps.'},
 ],reward:{name:{potters:10}},lesson:'w-after',close:[{text:'That summer thirty men were given the city, and they kept it by killing. Many went out of it at night, with a bundle. Some doors were opened to them, and some were not.'},{text:'The next year those who had gone out came back. They came up from Piraeus with their weapons, and then they laid them down.'},{text:'And the city swore that it would not remember the wrongs. It is the first time that anybody is known to have sworn such a thing.'},{text:'Of the man on the meal tub nothing more is written. He had a door.'},{small:'The Grain Road and The Long Winter',title:'It stays open',foot:'The days go on. Somebody will knock.'}]},
];
export const asks=[];

const with_=(q,a,b)=>({with:[q,a,b??a]}),home=homeYaw(Math.PI),along=homeYaw(Math.PI/2);
const friend=(at,yaw,clip,q,a,b)=>[{id:'g-moschion',at,yaw,clip,only:{'g:oar':'sworn'},...with_(q,a,b)},{id:'g-thallos',at,yaw,clip,only:{'g:oar':'stay'},...with_(q,a,b)}];
export const cast=[
  {id:'myrto',at:S.lane,yaw:home,clip:'idle',...with_('w-store','jar','eat')},{id:'g-ampelis',at:S.lane2,yaw:home,clip:'idle',...with_('w-store','jar','eat')},{id:'g-phanes',at:[S.lane2[0]+.9,S.lane2[1]-.7],yaw:home,clip:'idle',...with_('w-store','jar','eat')},{id:'g-chrysis',at:S.lane3,yaw:along,clip:'idle',...with_('w-store','night','knock')},
  {id:'guard',at:S.dip,yaw:to(S.dip,[-675,-772]),clip:'idle',things:['spear'],...with_('w-watch','take','back')},{id:'w-simylos',at:S.rope,yaw:to(S.rope,S.tower),clip:'squat',...with_('w-watch','walk','back')},{id:'w-simylos',at:S.lane2,yaw:home,clip:'idle',...with_('w-watch','dawn')},
  {id:'g-chrysis',at:F.agora,yaw:to(F.agora,[-404,-512]),clip:'idle',...with_('w-word','news','after')},{id:'g-meidon',at:S.barber,yaw:to(S.barber,[-399,-519]),clip:'idle',...with_('w-word','news','after')},{id:'g-errand',at:S.belt,yaw:to(S.belt,S.barber),clip:'lean',...with_('w-word','news','chair')},
  {id:'g-nauson',at:S.lane2,yaw:home,clip:'idle',...with_('w-boat','word')},{id:'g-nauson',at:S.boat,yaw:to(S.boat,S.shore),clip:'idle',...with_('w-boat','sacks')},...friend([S.boat[0]-1.5,S.boat[1]-1.2],to(S.boat,S.shore),'idle','w-boat','shore','sacks'),{id:'g-nauson',at:[-422.5,-404],yaw:to([-422.5,-404],[-420,-398]),clip:'idle',...with_('w-boat','crown')},{id:'g-kteson',at:S.lane2,yaw:along,clip:'idle',only:{'w:grain':['street','half']},...with_('w-boat','pour','mine')},
  {id:'g-phanes',at:S.lane3,yaw:along,clip:'idle',...with_('w-frogs','idea','play')},{id:'myrto',at:S.lane2,yaw:home,clip:'idle',...with_('w-frogs','idea','play')},{id:'g-ampelis',at:[S.lane2[0]+1.1,S.lane2[1]+.6],yaw:home,clip:'idle',...with_('w-frogs','steps','play')},
  {id:'guard',at:S.gate,yaw:to(S.gate,[-1196,428]),clip:'idle',...with_('w-peace','gate')},{id:'g-kteson',at:S.hill,yaw:to(S.hill,[-560,-20]),clip:'idle',...with_('w-peace','hill','down')},
  {id:'g-ampelis',at:S.wall2,yaw:to(S.wall2,place(...D.look)),clip:'idle',...with_('w-walls','come','stone')},{id:'w-piper',at:S.pipes,yaw:to(S.pipes,S.wall2),clip:'idle',...with_('w-walls','come','stone')},{id:'w-spartan',at:S.list,yaw:to(S.list,S.wall),clip:'folded',...with_('w-walls','come','stone')},{id:'guard',at:S.gate,yaw:to(S.gate,S.wall2),clip:'idle',...with_('w-walls','come','what')},
  {id:'myrto',at:S.lane2,yaw:home,clip:'idle',...with_('w-meet','bench','dusk')},{id:'myrto',at:S.lane,yaw:home,clip:'idle',...with_('w-meet','meet')},{id:'g-ampelis',at:[S.lane2[0]+.4,S.lane2[1]+.4],yaw:home,clip:'idle',...with_('w-meet','meet')},{id:'g-kteson',at:[S.lane3[0]-.4,S.lane3[1]],yaw:along,clip:'idle',...with_('w-meet','meet')},{id:'g-chrysis',at:[S.lane3[0]-1.4,S.lane3[1]+.7],yaw:along,clip:'idle',...with_('w-meet','meet')},
];

const L='lykos',by=(flag,cases,other=[])=>Object.entries(cases).reduceRight((rest,[v,then])=>[{if:{[flag]:v},then,else:rest}],other);
export const scenes={
  'w-jar':{who:['myrto','g-ampelis','g-phanes','mikon',L],beats:[
    {pause:2,say:'Six heads over one jar. From above it looks as if they had lost something in it.'},['mikon','It’s a lot.'],['myrto','It’s a lot if one looks at it. It’s less if one eats it.'],
    [L,'A hundred and twenty measures. A man eats one in a day.'],['myrto','And there are six of us who eat, whoever sleeps where. That’s twenty days. Ships won’t come before spring, if they come.'],
    ...by('g:payout',{grain:[['myrto','And the wheat that you carried home from that ship. I’ve counted it in. It’s the bottom third. Archias asked me whether it was for sale. I shut the door on his foot.']],silver:[['myrto','You’ve got silver. I went round with it yesterday. People are polite to it, and that’s all.']],again:[['myrto','And you’ve a share in a ship. I can’t cook that.'],[L,'She came back once.']]}),
    {pause:1.8},['g-ampelis','The boy can have half of mine.'],['g-phanes','I heard that.'],['myrto','Nobody has half of anybody’s. It’s going to be divided, once, and then we’ll stop talking about it. You do it. You’re the only one here who can’t cook.'],
  ]},
  'w-bowls':{who:['myrto','mikon','g-ampelis',L],beats:[
    {pause:2,say:'Everybody looks into their own bowl. Then everybody looks into his.'},
    ...by('w:less',{self:[['mikon','Yours is the smallest.'],[L,'I had something at noon.'],['mikon','What?'],{pause:1.6},['myrto','Eat, Mikon.'],{pause:1.6,say:'She has seen it. She does not say that she has seen it. She says that the salt is on his side.'}],
      even:[['g-ampelis','They’re all the same.'],[L,'Yes.'],['g-ampelis','I’ve never lived in a house where they were all the same.'],{pause:1.6},['myrto','Don’t get used to it. In spring I want twice as much as anybody.']],
      others:[['mikon','Yours is fuller.'],{pause:2.2},[L,'I’m on the wall at night.'],['mikon','I only said it.'],{pause:1.6},['myrto','He only said it.']]}),
  ]},
  'w-knock':{who:['g-chrysis',L],beats:[
    ['g-chrysis','I’m not begging. I’ve brought the bowl. I want to sell it to you.'],[L,'Your bowl?'],['g-chrysis','It’s honest. You know that it is.'],{pause:2.4},
    {choose:'w:bowl',options:[
      {say:'It’s worth a measure. Every tenth day. I’ll hold the bowl for you.',value:'pledge',then:[{pause:2},['g-chrysis','And when I want it back?'],[L,'Then you’ll sell me barley.'],['g-chrysis','Short, or level?',{feel:'wry'}]]},
      {say:'Come in and eat. Leave the bowl on your belt.',value:'eat',then:[{pause:2.4},['g-chrysis','I can’t come in here with nothing.'],[L,'You’ve brought a bowl.']]},
      {say:'I can’t. I’ve counted it.',value:'no',then:[{pause:2.2},['g-chrysis','No. I know. I’d have said the same.'],['g-chrysis','I wouldn’t have said it so quickly.'],{pause:2,say:'In the morning there is a measure of barley fewer in the jar. Myrto says that it must have been mice. She says it very firmly.'}]},
    ]},
  ]},

  'w-take':{who:['guard',L],beats:[
    ['guard','You’re late. No, you aren’t. I’m cold.'],...by('g:night',{up:[['guard','It’s you. Who told you it was your turn?'],[L,'You did.'],['guard','Good. I just wanted to hear it again.',{feel:'wry'}]],down:[['guard','It’s you, the one who stood with the crew. Then you know how to stand.']],with:[['guard','It’s you, the one with the fire. There isn’t one tonight. They’d see us.']]}),
    ['guard','That’s the bell. You walk with it to the next post and ring it, softly, and he answers. Then you give it to him, and he walks. It goes round the whole city, and in the morning it’s back here.'],[L,'And if he doesn’t answer?'],['guard','Then he’s asleep, or he isn’t there. I don’t know which I like less.'],
  ]},
  'w-rope':{who:['w-simylos',L],beats:[
    {pause:1.8,say:'A man is squatting in the corner. He has tied a rope round his waist. The other end goes up the steps, and over.'},['w-simylos','Don’t ring that.'],[L,'Where are you going?'],['w-simylos','To my own garden. It’s four hundred paces from here. There are leeks in it. They’re camping on them.'],
    [L,'They’ll kill you.'],['w-simylos','I’ve been out three times. They’re asleep by now, and they smell of wine. I’ve got four at home.'],{pause:2},['w-simylos','I need somebody to hold this. My brother-in-law hasn’t come. I think he’s ill, or he’s clever.'],
    {choose:'w:rope',options:[
      {say:'Give me the end. Three pulls, and I bring you up.',value:'hold',then:[{pause:2.6,say:'It takes as long as a pot takes to boil, and much longer than that. Then there are three pulls. He weighs more than before, and he smells of leeks.'}]},
      {say:'No. If one can get out by a rope, one can get in by it.',value:'stop',then:[{pause:2.2},['w-simylos','You’re right.'],[L,'Yes.'],['w-simylos','It doesn’t help, that you’re right.'],{pause:1.8},[L,'I’ll come by in the morning. With something in my hand.']]},
      {say:'I’m going to look at the stars over there. For a while.',value:'blind',then:[{pause:2.4},['w-simylos','They’re very fine tonight.'],{pause:2,say:'When he comes back the rope is gone, and the man is too. There is earth on the steps.'}]},
    ]},
  ]},
  'w-dawn':{who:['w-simylos',L],beats:[
    ...by('w:rope',{hold:[['w-simylos','Two for you. Don’t argue, they’re already dirty.'],[L,'What did you see?'],['w-simylos','A fire, and eight Thebans round it. One of them was singing. He sang quite well. I lay there among my own leeks, and I waited until he’d finished.']],
      stop:[['w-simylos','You said that you’d come by, so I came first.'],{pause:1.8,say:'He has a hand full of barley from Lykos’ own jar. He looks at it.'},['w-simylos','They hanged somebody from the Acharnian gate last night. For letting down a rope. I thought that you should know.'],['w-simylos','I’ve got four at home. They’ve still got me.']],
      blind:[['w-simylos','There are two on your doorstep. I don’t know who put them there.'],[L,'I was looking at the stars.'],['w-simylos','Yes. That’s what I told my wife. I said, tonight there was one who could count them.']]}),
  ]},

  'w-news':{who:['g-chrysis',L],beats:[
    ['g-chrysis','Talk about ribbons. There’s a man behind you.'],[L,'What colour?'],['g-chrysis','Blue is nice. Archestratos is in prison. He’s on the Council. He stood up and said that the best thing would be to take what the Spartans offer, and pull down a piece of the walls.'],{pause:1.8},[L,'And what did they say?'],['g-chrysis','Nothing. They locked him up. And then they made a law that nobody may say it. Not even that somebody else has said it.'],
    ...by('w:bowl',{pledge:[['g-chrysis','I don’t say it either. I only say that I’d like to buy my bowl back while I’ve still got teeth.']],eat:[['g-chrysis','I don’t say it either. I say it’s nice to have somewhere to eat, where they all talk at once.']],no:[['g-chrysis','I don’t say it either. I’ve learned how to say nothing. One stands in front of a door, and counts.']]}),
    [L,'Red would be better.'],['g-chrysis','You see. You can do it too.',{feel:'wry'}],
  ]},
  'w-chair':{who:['g-meidon','g-errand',L],beats:[
    {pause:1.4,say:'An old man is on the stool, with half a beard. He is speaking quite calmly to nobody. The man with the new belt is standing behind him, and has stopped looking at the birds.'},
    ['g-meidon','Chin up. You were talking about the weather.'],['g-errand','He wasn’t. He was talking about walls. He said ten stades. I’d like to hear how it goes on.'],{pause:2.2,say:'Meidon’s razor has stopped. It doesn’t tremble. It is just there, in the air.'},
    ['g-errand','You heard it too, didn’t you? You’re a witness.'],
    {choose:'w:word',options:[
      {say:'I’ll say it myself. I’d give ten stades of wall for a loaf.',value:'say',then:[{pause:2.8},['g-errand','Say that again.'],[L,'Which part? There are six people here. Who else heard it?'],{pause:2.2,say:'Nobody has heard anything. A woman says that he asked for a loaf. Somebody laughs, and then all of them do.'},['g-errand','I know your name.'],[L,'I know who pays for your shaves.']]},
      {say:'He said ten figs. He’s been saying it since breakfast.',value:'cut',then:[{pause:1.8},['g-errand','Figs?'],['g-meidon','He counts figs. It helps him to keep still. Eleven, twelve. Chin up, grandfather.'],{pause:1.6,say:'“Eleven,” says the old man, slowly. “Twelve.” He has understood.'}]},
      {say:'I wasn’t listening.',value:'quiet',then:[['g-errand','No. Nobody ever is.'],{pause:2.2,say:'He writes something down. He takes his time over it. Then he goes, and nobody watches him go.'}]},
    ]},
  ]},
  'w-cut':{who:['g-meidon',L],beats:[
    ['g-meidon','He’s gone home. I took off the other half for nothing.'],
    ...by('w:word',{say:[['g-meidon','That was stupid.'],[L,'Yes.'],['g-meidon','My uncle would have liked you. He was stupid too. Sit down. This one’s for nothing as well.']],cut:[['g-meidon','Figs! I’ve been shaving people for twenty years, and I didn’t think of figs.'],{pause:1.4},['g-meidon','He wept, afterwards. He says he’d really have liked one.']],quiet:[['g-meidon','He’s got a name on his tablet now. It isn’t yours, and it isn’t mine.'],{pause:2.2},['g-meidon','I didn’t say anything either. I had a razor in my hand, and I didn’t say anything.'],[L,'I’ll go past his house tonight.'],['g-meidon','Take the back way. So will I.']]}),
    {pause:1.8},['g-meidon','You know what’s odd? Everybody who sits here thinks it. I can feel it. It goes through their necks.'],
  ]},

  'w-signal':{who:['g-nauson',L],beats:[
    [L,'You’re dead.'],['g-nauson','I’m wet. It’s similar.'],{pause:1.6},[L,'Where is she?'],['g-nauson','Behind Salamis, in a hole in the rocks. She’s been good. She hasn’t made a sound for nine days.'],
    ...by('g:name',{partridge:[['g-nauson','A partridge lies flat until you step on her. My brother always said so.']],grace:[['g-nauson','I’ve covered up her name. One doesn’t want to be recognised by one’s grace.']]}),
    ['g-nauson','Forty sacks. Wheat, from Cyprus. They’ve said that whoever brings grain in will be put to death. They’ve had it called out on every island. So I thought, then the price will be good.',{feel:'wry'}],{pause:2},
    [L,'That’s not why you came.'],['g-nauson','No. My sister’s here. And yours, whatever you call them, that whole street.'],
    ['g-nauson','I need a lamp on the shore, and somebody who knows when to cover it. You ran like a hen last time. Tonight I want you to be a fox.'],
  ]},
  'w-sacks':{who:['g-nauson',L],beats:[
    {pause:2.2,say:'One after another, over the side and up the beach. The only sound is breathing.'},['g-nauson','That’s all of them. Where do they go?'],[L,'Whose are they?'],['g-nauson','I’ve been wondering about that since Cyprus. They’re mine. But I can’t eat forty sacks, and if I sell them on the quay tomorrow I’ll be a rich man with my head on a pole.'],
    ...by('g:payout',{again:[['g-nauson','Four of them are yours. You left your share in her. You’re the only one who did. Say what’s to be done, and I’ll do it with mine.']],silver:[['g-nauson','You held the lamp. You say it, and then it’s been said.']],grain:[['g-nauson','You held the lamp, and you’re the one who knows what wheat is for. You say it.']]}),
    {choose:'w:grain',options:[
      {say:'By the measure. One to every head in our street, until it’s gone.',value:'street',then:[{pause:2},['g-nauson','For nothing?'],[L,'For telling nobody.'],['g-nauson','That’s dear.',{feel:'wry'}]]},
      {say:'Half to the city. Half to our street, by the measure.',value:'half',then:[['g-nauson','The city! The city will want to know where it came from.'],[L,'Tell them who told you.'],{pause:1.6},['g-nauson','They’ll put a wreath on me, or a rope. I’ve got the neck for either.']]},
      {say:'Sell it. Quietly, through Archias. We share the silver.',value:'sell',then:[{pause:2.4},['g-nauson','He’ll ask a drachma for what’s worth two obols.'],[L,'People will pay it.'],['g-nauson','Yes. That’s what I mean.'],{pause:1.8},['g-nauson','All right. It’s only that I’d thought I was a better man, tonight. It was the cold.']]},
    ]},
  ]},
  'w-crown':{who:['g-nauson',L],beats:[
    {pause:1.6,say:'A herald has read something out, before the statues of the ten heroes. There are not many people, and they are standing close together because of the wind.'},
    ...by('w:grain',{street:[['g-nauson','I’m praised. Did you hear it? For bringing grain. They’ve found out. Your street told nobody, all two hundred of them.'],[L,'What do you get?'],['g-nauson','A wreath. It’s olive. One can’t even eat the leaves, I’ve tried.']],half:[['g-nauson','A wreath, from the people of Athens, to Nauson of Byzantion. My name’s been read out before ten bronze men. They pronounced it wrongly.'],[L,'Your wife will ask what it’s worth.'],['g-nauson','I’ll tell her that it doesn’t get mice.']],sell:[['g-nauson','That’s for another man. He brought in a whole shipload, openly, and gave it over at the common price. They’ve put a wreath on him.'],{pause:2.2},['g-nauson','I clapped. I’ve got sixty drachmas in my belt, and it’s the heaviest thing I’ve ever swum with.']]}),
    {pause:1.6},['g-nauson','I’m going back out tonight. Before the moon. Say goodbye to her from me. I mean the street.'],
  ]},

  'w-idea':{who:['g-phanes','mikon','myrto',L],beats:[
    ['mikon','I’m a donkey.'],['g-phanes','He isn’t. He’s got the wrong ears.'],['mikon','We’re playing the thing with the frogs. From last winter. Where the god goes down below to fetch a poet, because there aren’t any left.'],
    ['myrto','They’ve been at it since it got light. They’ve taken my big jar for the lake.'],['g-phanes','We need somebody for the god, and somebody for the ferryman. And all the others have to be frogs.'],[L,'All the others?'],['g-phanes','It says so. There’s one god, and there are very many frogs.'],
    {pause:1.4},['mikon','What do you want to be?'],
    {choose:'w:part',options:[
      {say:'The back half of the donkey.',value:'donkey',then:[['g-phanes','It hasn’t got a back half.'],[L,'Every donkey has.'],{pause:1.4},['mikon','He’s right, you know.']]},
      {say:'The god. I can be frightened very well.',value:'god',then:[['mikon','You have to be a coward, and fat.'],[L,'I can be a coward.'],['myrto','We’ll put a cushion in.']]},
      {say:'The ferryman. I know how one shouts at rowers.',value:'ferry',then:[['mikon','Did they shout at you?'],[L,'From morning until night.'],['mikon','Then shout at Myrto. She’s rowing.'],['myrto','Am I?']]},
    ]},
  ]},
  'w-play':{who:['g-phanes','mikon','myrto','g-ampelis',L],beats:[
    {pause:2,say:'There are forty people in the street, and one lamp. The lake is a jar. The boat is a door.'},['g-phanes','Quiet! We’re in the underworld.'],['g-ampelis','I’d noticed.',{feel:'wry'}],
    ...by('w:part',{donkey:[{pause:2,say:'The donkey enters, and its two halves can’t agree. The back half sits down. It gets the first laugh that this street has heard since the autumn.'},['mikon','You’re supposed to walk!'],[L,'I’m tired. I’ve been carrying the play.']],god:[{pause:2,say:'The god enters, with a cushion under his tunic. He is afraid of the lamp. He is afraid of the goat. When it comes to the frogs he climbs up on Myrto.'},['myrto','Get down. You’re a god.'],[L,'That’s easily said.']],ferry:[{pause:2,say:'The ferryman enters. He shouts as he was shouted at, from Samos to the islands. An old man in the third row sits up straight and begins to row.'},[L,'You there! With the elbows! Is that an oar, or are you stirring soup?'],['myrto','It would be nice, soup.']]}),
    {pause:2.4,say:'Then the frogs come in. It goes from one end of the street to the other, louder and louder, and somebody on the wall calls down to ask what in Zeus’ name that is.'},['mikon','Frogs!'],{pause:2.4},
    ['g-phanes','And now he takes the poet with him, and the city’s saved.'],{pause:3,say:'Nobody says anything for a moment. Then they clap, with cold hands. It sounds like birds going up.'},['g-ampelis','He’s asleep. He’s fallen asleep standing up. Take the ears off him.',{feel:'warm'}],
  ]},

  'w-envoys':{who:['guard',L],beats:[
    ['guard','They’ve gone in. I had to push. One woman held Theramenes by the cloak and wouldn’t let go. She only wanted to know if he had anything. As if he’d got it under there.'],[L,'And has he?'],['guard','Tomorrow, on the hill. But he looked at the wall as he came through. Up, and then along. The way one looks at a dog that one’s going to sell.'],
    ...by('w:rope',{hold:[['guard','Your bell was slow that night in autumn. I never said anything. My wife got a leek.']],stop:[['guard','I know that you stopped a rope that night in autumn. He told me himself. He’s alive. He doesn’t say it kindly, but he says it.']],blind:[['guard','They tell me you’re good with stars. I’ve sometimes wondered how many people were looking at the stars this winter.']]}),
    {pause:1.8},['guard','What’ll I be, if there isn’t a wall? A man at a gate.'],
  ]},
  'w-hill':{who:['g-kteson',L],beats:[
    ['g-kteson','Four hundred and six. You’re four hundred and seven. They used to pay me for this.'],{pause:1.6},['g-kteson','I’ll read you what it says. The Long Walls down, and the walls of Piraeus. The ships handed over, all but twelve. The exiles to come home. The same friends as Sparta, and the same enemies.'],
    [L,'And the city?'],['g-kteson','Stays. Korinth wanted it gone, and Thebes. Nothing left but sheep. The Spartans said no. They said one doesn’t make Greece blind in one eye.'],{pause:2.2},
    ...by('w:word',{say:[['g-kteson','You said it in midwinter, at the barber’s. Ten stades for a loaf. Now it’s forty, and the harbour. You could have had it cheaper.'],[L,'It wasn’t me who was selling.']],cut:[['g-kteson','That old man’s here, the one with the figs. He walked up by himself. It took him since midnight.']],quiet:[['g-kteson','That old man from the barber’s is here. They let him out this morning. They need every hand.']]}),
    {pause:1.4},['g-kteson','I’ve counted what’s left in the city. I won’t say it aloud. It’s a very small number.'],
  ]},
  'w-down':{who:['g-kteson',L],beats:[
    ...by('w:vote',{yes:[['g-kteson','You put up your hand.'],[L,'Yes.'],['g-kteson','It was very clear. I count hands, I know the kinds. Yours was all the way up. That’s rarer than you’d think, today.']],no:[['g-kteson','You were one of those who voted against.'],[L,'Yes.'],['g-kteson','There weren’t many. I’ve written down the number. Somebody will want to know, one day, that it wasn’t nobody.']],none:[['g-kteson','I didn’t count you.'],[L,'No.'],['g-kteson','There were quite a few of you. I had no column for it. I’ve made one.']]}),
    {pause:2.4},['g-kteson','So. They’ll open the harbour. There’s barley at Aigina, they say, in heaps. I’ll go down and oil my measures.'],{pause:1.6,say:'He is crying. He doesn’t stop walking, and he doesn’t stop counting the steps.'},
  ]},

  'w-pipes':{who:['g-ampelis','w-piper',L],beats:[
    {pause:2,say:'The girls have flowers in their hair, and double pipes. What they are playing is meant for a wedding. The baskets go past in time to it.'},['g-ampelis','They’re good, aren’t they? I’d like to hate it, and my foot’s going.'],
    ['g-ampelis','That’s where I lived. Where there’s nothing now. Nine years. My husband used to say that it was the only house in Attica with a wall forty stades long.'],{pause:1.8},
    [L,'Who’s cheering?'],['g-ampelis','Those who’ve come home. And the others, from everywhere. They say that today’s the first day of freedom, for the Greeks.'],[L,'Which Greeks?'],['g-ampelis','I didn’t ask.'],{pause:1.8},
    ['w-piper','Are you going to work, or stand? They pay us by the day, and they want it down by evening.',{feel:'wry'}],[L,'Can you play something slower?'],['w-piper','For taking down? No. Slow is for building.'],
  ]},
  'w-stone':{who:['guard',L],beats:[
    ['guard','What’s that?'],[L,'A stone.'],['guard','They’re counting them.'],[L,'It’s from our stretch. I laid it.'],{pause:1.8,say:'He turns it over. On one side is the lime, and in the lime is a thumb.'},['guard','That’s straight. For a potter.'],{pause:2},['guard','What do you want with it?'],
    {choose:'w:stone',options:[
      {say:'It goes in front of my door. Then one doesn’t bring the mud in.',value:'step',then:[{pause:1.6},['guard','Forty stades of wall, and one clean floor.'],[L,'It’s a start.']]},
      {say:'Under the table. It wobbles.',value:'table',then:[{pause:1.4},['guard','Perikles built that.'],[L,'It’s a very good table.',{feel:'wry'}]]},
      {say:'I’m keeping it for him who builds it up again.',value:'back',then:[{pause:2.2},['guard','You think that somebody will?'],[L,'Somebody always wants a wall.'],['guard','Then I’ll stay where I am. So that he knows where the gate was.']]},
    ]},
  ]},

  'w-bench':{who:['myrto',L],beats:[
    [L,'What’s this for?'],['myrto','For sitting.'],[L,'In the street?'],['myrto','We’re having a meeting. The neighbours.'],[L,'What about?'],['myrto','You.'],{pause:2.2},[L,'What have I done?'],['myrto','That’s what the meeting’s about.',{feel:'wry'}],{pause:1.6},['myrto','Wash your neck.'],
  ]},
  'w-meet':{who:['myrto','g-ampelis','g-kteson','g-chrysis','mikon',L],beats:[
    {pause:2,say:'It is the whole street. Somebody has brought a lamp, and somebody has brought bread. It is still a little strange to see it.'},['myrto','Sit there. No, there, where we can see you.'],['g-kteson','Thirty-four present. I’ve counted the goat as absent.'],['myrto','It’s about whether you belong here.'],{pause:1.8},[L,'I live here.'],['myrto','That isn’t the same. Be quiet now. Everybody says one thing.'],
    ...lines.scene,
    {pause:2.4},['myrto','Anybody against?'],{pause:2.6,say:'A dog barks. Kteson looks at it until it stops.'},['g-kteson','Nobody.'],
    ...lines.gifts,
    {pause:2},['mikon','And what does he have to say?'],{pause:3,say:'They all look at him. He has had three weeks of a hill full of men who made speeches.'},
    {choose:'w:last',options:[
      {say:'There’s bread. Sit down.',value:'bread',then:[['myrto','That’s a good speech.']]},
      {say:'I came for my cup.',value:'cup',then:[{pause:1.6},['myrto','It’s cracked.'],[L,'That’s how I’ll know it.']]},
      {say:'Say nothing.',value:'silent',then:[{pause:2.6},['mikon','He’s thinking about onions.'],{pause:1.4,say:'He is.'}]},
    ]},
    {pause:2.4,say:'Later, when they have carried the benches in, the door is still open. It was nobody’s idea. Nobody shuts it.'},
  ]},
  'w-say-chrysis':{who:['g-chrysis',L],beats:[...by('w:bowl',{pledge:[['g-chrysis','I’ve come for the bowl. Ten measures, I owe you. I’ve brought eleven. Don’t say anything, the bowl’s got bigger.']],eat:[['g-chrysis','I still wake up and listen for all of you talking at once. Then I remember that I’m at home, and I talk to the bowl.']],no:[['g-chrysis','That winter I stood at your door, and you’d counted. Somebody put a measure on my step the next morning. I’ve never found out who. Tell her thank you.']]}),...by('w:vote',{yes:[['g-chrysis','They say you had your hand all the way up. So did I, in my kitchen.']],no:[['g-chrysis','They say you voted against. My brother-in-law did too. He’s eating like everybody else.']],none:[['g-chrysis','They say you kept your hands in your cloak. I asked my husband what he did. He said, it was cold.']]})]},
  'w-say-guard':{who:['guard',L],beats:[...by('w:stone',{step:[['guard','I went past your door the other day. I stood on Perikles.']],table:[['guard','How’s the table?'],[L,'It doesn’t move.'],['guard','Then it’s the only thing in Athens that doesn’t.']],back:[['guard','Have you still got the stone?'],[L,'It’s behind the door.'],['guard','I’m still here too.']]}),...by('w:part',{donkey:[['guard','That was you, in the winter, with the donkey. We heard you from the wall. One of the Thebans called over to ask if we’d got meat.']],god:[['guard','That was you, in the winter, on top of the potter’s wife. We heard it from the wall. I laughed so much that I dropped the bell.']],ferry:[['guard','That was you, in the winter, shouting at the rowers. We heard it on the wall. Two of my men started to stroke.']]})]},
  // After the last evening: they know what was said on it, and go on from there.
  'w-say-myrto':{who:['myrto',L],beats:[
    ['myrto','You left the door open last night.'],[L,'Yes.'],['myrto','There was a cat in the bread.'],[L,'I’ll shut it.'],{pause:2},['myrto','I didn’t say that.',{feel:'warm'}],
    ...by('w:last',{bread:[['myrto','“There’s bread. Sit down.” They’re all saying it now. Kteson says it to the goat.']],cup:[['myrto','I’ve glued your cup. It’s got an ear on the wrong side now. Drink with the other hand.']],silent:[['myrto','They’re still talking about what you didn’t say.']]}),
    {pause:1.6},['myrto','What are you doing today?'],[L,'What there is.'],['myrto','Good. There’s plenty.'],
  ]},
  'w-say-mikon':{who:['mikon',L],beats:[
    ['mikon','Is it over?'],[L,'What?'],['mikon','Everything. The war.'],[L,'Yes.'],{pause:1.8},['mikon','And what do we do now?'],[L,'What did you do before?'],['mikon','There wasn’t any before. I was three.'],{pause:2.2},[L,'Then we’ll begin with the water.'],['mikon','That’s what we did yesterday.'],[L,'Yes.'],
  ]},
};
export const later=[{who:'g-chrysis',scene:'w-say-chrysis',after:'w-peace'},{who:'guard',scene:'w-say-guard',after:'w-walls'},{who:'myrto',scene:'w-say-myrto',after:'w-meet'},{who:'mikon',scene:'w-say-mikon',after:'w-meet'}];

export const evidence={
  'w-store':{title:'Struck level',known:[
    ['An army at the Academy','Pausanias led the Peloponnesians up to the city and camped in the Academy. Lysandros anchored off Piraeus with a hundred and fifty ships.','Xenophon, Hellenika 2.2.8–9'],
    ['No word of surrender','The city was starving, and many died, and still the Athenians would not speak of peace. Those who had lost their rights as citizens were given them back, on the motion of Patrokleides.','Xenophon, Hellenika 2.2.10–11; Andokides 1.73–79'],
  ],ours:'The jar, the bowls and the six people. What a measure cost in that winter is not recorded.'},
  'w-watch':{title:'The bell',known:[
    ['The bell','A bell was carried round to see whether the guards were awake. At Poteidaia a ladder was put to the wall just after it had passed, and was seen all the same.','Thucydides 4.135; Aristophanes, Birds 842, 1160'],
    ['Not at his post','Kleophon had spoken against pulling the walls down. He was put on trial because he had not gone to his place in the camp for the night, and was put to death. That was the charge, says Lysias, and the walls were the reason.','Lysias 13.7–12'],
  ],ours:'Simylos and his leeks. That people crept out for food is told of other sieges, and very likely here.'},
  'w-word':{title:'What one may not say',known:[
    ['A man in prison for a sentence','Archestratos said in the Council that it was best to accept the Spartan terms: ten stades of each Long Wall to come down. He was imprisoned, and it was decreed that nobody might propose such a thing.','Xenophon, Hellenika 2.2.15; the ten stades also in Lysias 13.8'],
  ],ours:'The barber’s chair, and the figs.'},
  'w-boat':{title:'A boat without a light',known:[
    ['Death for grain','Lysandros had threatened with death whoever brought grain to Athens. One Athenian captain, and his brother, brought it in all the same. The city crowned them and had it called out before the statues of the heroes who gave the tribes their names.','Isokrates 18.59–61, the captain’s own claim'],
  ],ours:'Nauson, the small harbour, and the lamp. The real captain was not a foreigner, and he came in with a warship.'},
  'w-frogs':{title:'A play in a street without bread',known:[
    ['The play with the frogs','Aristophanes’ comedy won at the Lenaia early in 405. An ancient note says that it was given again, because of what it said to the citizens.','Frogs, Hypothesis I, after Dikaiarchos'],
  ],ours:'That a street played it. No word of the comedy is quoted. Whether the second performance fell in this winter is disputed.'},
  'w-peace':{title:'With your hand',known:[
    ['Three months','Theramenes went to Lysandros and stayed for more than three months. He was then sent to Sparta with nine others.','Xenophon, Hellenika 2.2.16–17'],
    ['Another side of it','Lysias hated him, and tells it so: he had promised a peace without hostages, without pulling down the walls and without handing over the ships, had not wanted to say how, and had then come back with the walls and the ships both lost.','Lysias 12.68–70; 13.9–14'],
    ['The crowd at the gate','When the envoys came back a great crowd stood round them, afraid that they had come with nothing. There was no more time: too many were dying of hunger.','Xenophon, Hellenika 2.2.21'],
    ['The sheep, and the eye','That Athens should be left to the sheep was a Theban’s proposal. Then a man from Phokis sang a chorus of Euripides at the table, and they could not do it any more. That the Spartans would not put out one of the two eyes of Greece is told by a late writer.','Plutarch, Lysandros 15; Justin 5.8'],
    ['The terms','Long Walls and the walls of Piraeus down, all ships but twelve given up, the exiles back, and Sparta to be followed by land and sea. Some spoke against it. Far more were for it.','Xenophon, Hellenika 2.2.20, 22'],
  ],ours:'That Kteson counted those who did not vote.'},
  'w-walls':{title:'With pipes',known:[
    ['The walls and the pipes','Lysandros sailed into Piraeus, the exiles came home, and the walls were pulled down to the music of pipe girls with great zeal. People believed that freedom began for Greece on that day.','Xenophon, Hellenika 2.2.23; Plutarch, Lysandros 15'],
    ['The day','The sixteenth of Mounichion, says Plutarch: the day on which the Athenians had once won at Salamis.','Plutarch, Lysandros 15'],
  ],ours:'The stone, and how the gangs went to work: from the top, in steps, with baskets. The piece that one sees is a small one, two bays between two towers. Lysias has all of the Long Walls go, Xenophon says that they were pulled down, and nobody says how much was gone by the evening. Konon rebuilt them ten years later.'},
  'w-meet':{title:'The neighbours’ meeting',known:[
    ['What came after','Thirty men ruled the city from the summer of 404, and about fifteen hundred people were put to death. In 403 the exiles came back from Piraeus, and both sides swore not to call old wrongs to mind. Only the Thirty and those who had served them in office were left out, and they too if they gave no account of themselves.','Xenophon, Hellenika 2.3–2.4; Aristotle, Constitution of the Athenians 35, 39–40; Andokides 1.90'],
  ],ours:'The meeting. Neighbours did witness, lend, quarrel and help; that they held a meeting about one of their own is our wish.'},
};
export const lessons={
  'w-siege':{title:'Hunger as a weapon',text:'Walls that nobody could storm could be starved. Two armies lay before the city and did nothing. Inside, everything depended on how much was in the jars, and on how many people were eating from them.',source:'Xenophon, Hellenika 2.2.9–11',sure:'attested'},
  'w-bell':{title:'The bell',text:'A bell went from guard to guard along the wall, all night. Whoever did not answer was asleep. The enemy could hear it too, and could count.',source:'Thucydides 4.135; Aristophanes, Birds 842',sure:'attested'},
  'w-silence':{title:'A law against a sentence',text:'In the city that was proud of letting everybody speak, it was now forbidden to propose taking the Spartan terms. Archestratos went to prison for it. By spring the terms were worse.',source:'Xenophon, Hellenika 2.2.15',sure:'attested'},
  'w-runner':{title:'Death for grain',text:'Lysandros had it called out that anybody who brought grain to Athens would be put to death. One captain says that nobody else dared, and that he did. He was crowned for it, and his name read out before the heroes of the tribes.',source:'Isokrates 18.59–61',sure:'attested'},
  'w-comedy':{title:'Laughing at the wrong time',text:'All through the war the city went on putting on comedies, and in them it laughed at its generals, its gods and itself. The play with the frogs was so well liked that it was asked for again.',source:'Frogs, Hypothesis I',sure:'attested'},
  'w-terms':{title:'One eye of Greece',text:'Korinth and Thebes wanted Athens wiped out. The Spartans refused: they would not make slaves of a city that had done great things when Greece was in the greatest danger.',source:'Xenophon, Hellenika 2.2.19–20; the one eye: Justin 5.8',sure:'attested'},
  'w-flutes':{title:'The first day of freedom',text:'They pulled down the walls to the music of pipe girls. Those who had come home cheered, and so did the allies who had paid Athens for seventy years. For whom it was the first day of freedom depended on where one stood.',source:'Xenophon, Hellenika 2.2.23; Plutarch, Lysandros 15',sure:'attested'},
  'w-after':{title:'Not to remember',text:'In 403 the Athenians swore not to call the wrongs of the civil war to mind. It was not forgetting. It was a promise not to use what one remembered.',source:'Andokides 1.90; Aristotle, Constitution of the Athenians 39–40',sure:'attested'},
};
