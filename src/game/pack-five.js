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
import {cast as round,middle} from '../life/grain/meeting.js';
import {jar,looking,eating} from '../life/grain/jar.js';
import {landing} from '../life/grain/ashore.js';
import {shaving} from '../life/grain/shave.js';
import {playing,lamp as oneLamp} from '../life/grain/play.js';
import {place,S as D} from '../life/grain/gap.js';
import {keepsakes} from '../life/works-art/bag.js';
const to=(a,b)=>+Math.atan2(b[0]-a[0],b[1]-a[1]).toFixed(2),eyes=(a,b)=>[...a,+Math.atan2(a[0]-b[0],a[1]-b[1]).toFixed(2),0];
export const spots={lane:F.lane,lane2:F.lane2,lane3:F.lane3,door:F.door,dip:[-689,-765],tower:[-726,-700],rope:[-720.5,-706],barber:shaving.places.lykos.at,belt:shaving.places['g-errand'].at,shore:[-5927,4035],boat:landing.places['g-nauson'].at,hill:[-601,-8],place:[-630,-10],gate:F.gate,wall:place(...D.work),wall2:place(...D.talk),pipes:place(...D.piper),list:place(...D.spartan),gap:place(105,0),middle};
const S=spots,Y=1,day=(m,d)=>({day:[m,d,Y]}),lane=eyes(homeAt(8.5,2.1),F.lane);

export const people={
  'w-simylos':{name:'Simylos',called:'the man with the rope',who:{seed:5107,sex:'men',age:'adult',head:'C',dress:'tunic',cloth:0x5f5a48,border:0x37342a,pattern:0,shod:false,tall:1.0}},
  'w-piper':{name:'A girl with two pipes',called:'the girl with the pipes',who:{seed:5113,sex:'women',age:'youth',cloth:0xd98f4a,border:0x3f6f78,cap:false,tall:.98}},
  'w-spartan':{name:'A Spartan with a list',called:'the Spartan',who:{seed:5119,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0x8a2f28,border:0x4a1c18,pattern:0,shod:true,tall:1.04}},
};
export const things={
  'w-bell':{name:'The bell',text:'It goes along the wall from one guard to the next, all night. If it stops, somebody is asleep, or gone.'},
  'w-stone':{name:'A stone from the wall',text:'As big as a loaf. There is lime on one side. Somebody laid it in a hurry, and laid it straight.'},
};
export const drawings=keepsakes({'w-bell':'A bronze hand bell','w-stone':'A stone with lime on it'});

export const quests=[
 {id:'w-store',title:'Struck level',tale:'There are ships before the harbour, and an army at the gymnasium. And in the house there is one jar, and six people to eat from it.',needs:['g-home'],when:day('Maimakterion',6),
  open:[{text:'They came by land and by sea. The king of the Spartans slept at the Academy, in a tent, under the olive trees.'},{text:'Nobody attacked. That was the clever part.'},{small:'Book Five',title:'The Long Winter',foot:'Athens · November, 405 BCE'}],steps:[
  {id:'jar',do:'talk',scene:'w-jar',at:S.lane,task:'Look into the jar with the others',where:'Before your door. Inside it’s too dark to see the bottom.',lesson:'w-siege'},
  {id:'share',do:'work',work:'w-ration',need:.3,at:S.lane,prompt:'Divide it',again:'Myrto counts it on her fingers, and shakes her head. “That’s spring without us.”',task:'Make the jar last until the new moon after next',where:'At home. A man needs one measure a day. There isn’t that much.'},
  {id:'eat',do:'talk',scene:'w-bowls',at:S.lane3,task:'Hand out the bowls',where:'Before the door, while there’s still light.'},
  {id:'night',do:'wait',hour:20,span:3,at:S.door,r:12,pass:true,prompt:'Bank the fire',meanwhile:'It got dark early. They burned what gave light and warmth at once, and went to bed when it was gone.',task:'Bank the fire',where:'At the door.'},
  {id:'knock',do:'talk',scene:'w-knock',at:S.lane3,task:'Somebody is at the door',where:'It’s late, and she knocks as if she hoped that nobody would hear.'},
 ],reward:{name:{potters:4}}},

 {id:'w-watch',sky:'north',title:'The bell',tale:'It is your street’s turn on the wall. One man carries the bell, and nobody may sleep.',needs:['w-store'],when:day('Maimakterion',24),steps:[
  {id:'take',do:'talk',scene:'w-take',at:S.dip,hour:20.5,gives:'w-bell',task:'Take the bell from the guard',where:'By the big double gate, below your street.',lesson:'w-bell'},
  {id:'walk',do:'go',at:S.tower,r:9,task:'Carry the bell to the next post',where:'Up along the inside of the wall.'},
  {id:'listen',do:'stay',at:S.tower,r:9,seconds:12,task:'Stand and listen',where:'Nobody answers. But something is scraping on the stone.'},
  {id:'rope',do:'talk',scene:'w-rope',at:S.rope,hail:6,task:'Find out who is there',where:'In the corner behind the steps.'},
  {id:'back',do:'carry',item:'w-bell',takes:'w-bell',thing:'w-post',at:S.dip,prompt:'Pass the bell on',task:'Take the bell back to the gate',where:'By the big double gate. They’re waiting for it.',note:'One night on the wall. The bell was cold enough to hurt.'},
  {id:'dawn',do:'talk',scene:'w-dawn',at:S.lane2,task:'Go home',where:'It’s getting light. There’s somebody in your street.',hour:6.3},
 ],reward:{name:{hill:4,potters:2}}},

 {id:'w-word',title:'What nobody may say',tale:'A man in the Council has said what everybody is thinking. He is in prison.',needs:['w-watch'],when:day('Poseideon',12),steps:[
  {id:'news',do:'talk',scene:'w-news',at:F.agora,task:'Ask Chrysis why everybody is whispering',where:'In the Agora, by the ribbon stalls. She still has the bowl.',lesson:'w-silence'},
  {id:'chair',do:'talk',scene:'w-chair',at:S.barber,task:'Go and be shaved',where:'Meidon has carried his stool up from Piraeus. It stands by the altar.'},
  {id:'after',do:'talk',scene:'w-cut',at:S.barber,task:'Talk to the barber',where:'The others have gone home.'},
 ],reward:{name:{hill:3,market:3}}},

 {id:'w-boat',title:'A boat without a light',tale:'Out there are a hundred and fifty ships. Somewhere behind them is a small one, with Nauson in her.',needs:['w-word'],when:day('Gamelion',1),steps:[
  {id:'word',do:'talk',scene:'w-signal',at:S.lane2,task:'Speak to the man in your street',where:'He’s wet up to his neck, in this weather.',lesson:'w-runner'},
  {id:'shore',do:'go',at:S.shore,r:14,jump:{to:eyes([-5933,4031],S.boat),card:'They went down in the dark, by the road between the walls. At the small harbour they had sunk old hulls across the mouth. A ship could not get over them. A boat could.',hour:21},task:'Go to the small harbour below Mounichia',where:'On the far side of the hill, away from the lights.'},
  {id:'lamp',do:'work',work:'g-lamp',with:{covered:true},need:.25,at:S.shore,prompt:'Uncover the lamp',again:'They have turned back into the dark. After a while somebody out there whistles, twice. Once more.',task:'Bring the boat in',where:'Show the light when nobody else is looking.',reward:{skill:{sea:2}}},
  {id:'sacks',do:'talk',scene:'w-sacks',at:S.boat,task:'Help to unload',where:'Without a word.',leap:{to:lane,card:'Forty sacks went up that road before it was light, one at a time, on people’s backs. Nobody asked where they were going.',hour:7}},
  {id:'pour',do:'work',work:'g-measure',with:{rounds:8},need:.35,at:S.lane3,only:{'w:grain':['street','half']},prompt:'Measure it out',again:'An old man looks into his bag, and then at you. He does not say anything. Once more.',task:'Measure out the wheat',where:'In your own street. They’ve brought their own bags.',reward:{name:{potters:8}}},
  {id:'mine',do:'find',thing:'w-mine',at:S.door,prompt:'Carry yours in',only:{'w:grain':['street','half']},reward:{stash:{wheat:5}},task:'Carry in what is left for you',where:'At your own door.'},
  {id:'sold',do:'find',thing:'w-sold',at:S.door,prompt:'Count it',only:{'w:grain':'sell'},reward:{obols:60,name:{potters:-6}},task:'Count the money',where:'At your own door.'},
  {id:'crown',do:'talk',scene:'w-crown',at:[-422.5,-404],task:'Go to the ten bronze heroes',where:'By the Council House. Something is being called out.'},
 ],reward:{name:{harbour:6}}},

 {id:'w-frogs',sky:'north',title:'A play in a street without bread',tale:'It is Lenaia time, and there is no Lenaia worth the name. Mikon has had an idea.',needs:['w-boat'],when:day('Gamelion',12),steps:[
  {id:'idea',do:'talk',scene:'w-idea',at:S.lane3,task:'Hear Mikon’s idea',where:'In your street. He’s got a jar on his head.'},
  {id:'steps',do:'work',work:'w-chorus',need:.3,at:S.lane,prompt:'Learn the steps',again:'Myrto claps. “No. The frogs go left. The donkey goes left as well. Everybody goes left.”',task:'Learn the frogs’ dance',where:'In the street. Watch, and then do it.'},
  {id:'dusk',do:'wait',hour:20,span:3,at:S.lane,r:16,pass:true,prompt:'Wait until it gets dark',meanwhile:'They spent the afternoon arguing about the donkey’s ears.',task:'Be there when it gets dark',where:'In your street.'},
  {id:'play',do:'talk',scene:'w-play',at:S.lane3,task:'Play it',where:'Everybody has brought something to sit on, and nobody has brought anything to eat.',lesson:'w-comedy'},
 ],reward:{name:{potters:6}},},

 {id:'w-peace',title:'With your hand',tale:'Theramenes has come back from Sparta. He was gone for three months, and people counted them.',needs:['w-frogs'],when:day('Elaphebolion',24),steps:[
  {id:'gate',do:'talk',scene:'w-envoys',at:S.gate,jump:{to:eyes([-1196,428],S.gate),card:'The whole city was at the Piraeus Gate. Those behind could not see anything, so they asked, and those in front could not see anything either.',hour:16},task:'Hear what the guard has heard',where:'At the Piraeus Gate, in the crowd.',lesson:'w-terms'},
  {id:'hill',do:'talk',scene:'w-hill',at:S.hill,hour:7.5,task:'Go up to the hill in the morning',where:'At the way in, where Kteson is counting people.'},
  {id:'hand',do:'choose',key:'w:vote',at:S.place,task:'Vote',where:'They ask those who want the peace to show their hands.',options:[{at:S.place,prompt:'Raise your hand for the peace',value:'yes'},{at:[S.place[0]+3,S.place[1]+2.4],prompt:'Wait, and raise it against',value:'no'},{at:[S.place[0]-2.6,S.place[1]+3],prompt:'Keep your hands in your cloak',bare:'Keep your hands at your sides',value:'none'}],note:'He looked at his hand for a while afterwards. It looked like the other one.'},
  {id:'down',do:'talk',scene:'w-down',at:S.hill,task:'Go down with the others',where:'By the way in. Nobody is in a hurry.'},
 ]},

 {id:'w-walls',title:'With pipes',tale:'The walls are to come down. Everybody who built them is asked to help.',needs:['w-peace'],when:day('Mounichion',18),steps:[
  {id:'come',do:'talk',scene:'w-pipes',at:S.wall2,jump:{to:eyes(place(...D.look),S.gap),card:'You could hear it from the Agora. It was music, and it was good.',hour:10},task:'Go to the Long Wall',where:'Below the Piraeus Gate, where your street mended its stretch.',lesson:'w-flutes'},
  {id:'lever',do:'work',work:'w-lever',need:.25,at:S.wall,prompt:'Take the bar',again:'It has slipped. The girl stops playing until you have it again.',task:'Take down your own stretch',where:'At the edge of the gap. Row by row, from the top.'},
  {id:'stone',do:'find',thing:'w-loose',at:S.wall,prompt:'Pick up a stone',gives:'w-stone',task:'Find the stone that you laid',where:'At the foot of the wall. It has your own lime on it.'},
  {id:'what',do:'talk',scene:'w-stone',at:S.gate,task:'Go home by the gate',where:'Up along the wall. The guard is still standing in it.',leap:{to:lane,card:'There was a hole in the wall that you could have driven an army through. People went on using the gate.',hour:17}},
  {id:'lay',do:'carry',item:'w-stone',takes:'w-stone',thing:'w-home',at:S.door,prompt:'Put the stone down',task:'Bring the stone home',where:'At your own door.',note:'It lies in front of the door. It is the straightest stone in the street.'},
 ]},

 {id:'w-meet',title:'The neighbours’ meeting',tale:'Somebody has put benches in the street.',needs:['w-walls'],when:day('Mounichion',24),steps:[
  {id:'bench',do:'talk',scene:'w-bench',at:S.middle,task:'Ask what the benches are for',where:'In your street.'},
  {id:'dusk',do:'wait',hour:18.4,span:3,at:S.middle,r:16,pass:true,prompt:'Wait for them',meanwhile:'They came one after another, and each of them said they could only stay for a moment.',task:'Wait until everybody is there',where:'In your street, in the evening.'},
  {id:'meet',do:'talk',scene:'w-meet',at:S.middle,task:'Hear what they have to say',where:'They’ve stopped talking. That’s never a good sign.'},
  {id:'hang',do:'find',thing:'w-wreath',at:S.door,only:{'end:gift':'wreath'},prompt:'Hang up the wreath',reward:{thing:'wreath'},task:'Hang the wreath on the door',where:'At home. It’s already a little dry.'},
  {id:'in',do:'go',at:S.door,r:5,task:'Go home',where:'It’s four steps.'},
 ],reward:{name:{potters:10}},lesson:'w-after',close:[{text:'That summer thirty men were given the city, and they kept it by killing. Many went out of it at night, with a bundle. Some doors were opened to them, and some were not.'},{text:'The next year those who had gone out came back. They came up from Piraeus with their weapons, and then they laid them down.'},{text:'And the city swore that it would not remember the wrongs. It is the first time that anybody is known to have sworn such a thing.'},{text:'Of the man on the meal tub nothing more is written. He had a door.'},{small:'The Grain Road and The Long Winter',title:'It stays open',foot:'The days go on. Somebody will knock.'}]},
];
export const asks=[];

const with_=(q,a,b)=>({with:[q,a,b??a]}),home=homeYaw(Math.PI),along=homeYaw(Math.PI/2);
const friend=(at,yaw,clip,q,a,b)=>[{id:'g-moschion',at,yaw,clip,only:{'g:oar':'sworn'},...with_(q,a,b)},{id:'g-thallos',at,yaw,clip,only:{'g:oar':'stay'},...with_(q,a,b)}];
export const cast=[
  // Round the jar, and then on the two benches.
  ...['myrto','g-ampelis','g-phanes'].flatMap(id=>[{id,...looking.places[id],...with_('w-store','jar','share')},{id,...eating.places[id],...with_('w-store','eat')}]),
  {id:'g-chrysis',at:S.lane3,yaw:along,clip:'idle',...with_('w-store','night','knock')},...friend(looking.places.friend.at,looking.places.friend.yaw,'idle','w-store','jar','share'),...friend(eating.places.friend.at,eating.places.friend.yaw,'sit','w-store','eat'),
  {id:'guard',at:S.dip,yaw:to(S.dip,[-675,-772]),clip:'idle',things:['spear'],...with_('w-watch','take','back')},{id:'w-simylos',at:S.rope,yaw:to(S.rope,S.tower),clip:'squat',...with_('w-watch','walk','back')},{id:'w-simylos',at:S.lane2,yaw:home,clip:'idle',...with_('w-watch','dawn')},
  {id:'g-chrysis',at:F.agora,yaw:to(F.agora,[-404,-512]),clip:'idle',...with_('w-word','news','after')},{id:'g-meidon',...shaving.places['g-meidon'],...with_('w-word','news','after')},{id:'g-errand',...shaving.places['g-errand'],...with_('w-word','news','chair')},
  {id:'g-nauson',at:S.lane2,yaw:home,clip:'idle',...with_('w-boat','word')},{id:'g-nauson',...landing.places['g-nauson'],...with_('w-boat','sacks')},...friend([S.shore[0]+1.8,S.shore[1]+.9],to(S.shore,S.boat),'idle','w-boat','shore','lamp'),...friend(landing.places.friend.at,landing.places.friend.yaw,'sit','w-boat','sacks'),{id:'g-nauson',at:[-422.5,-404],yaw:to([-422.5,-404],[-420,-398]),clip:'idle',...with_('w-boat','crown')},{id:'g-kteson',at:S.lane2,yaw:along,clip:'idle',only:{'w:grain':['street','half']},...with_('w-boat','pour','mine')},
  {id:'g-phanes',at:S.lane3,yaw:along,clip:'idle',...with_('w-frogs','idea','dusk')},{id:'myrto',at:S.lane2,yaw:home,clip:'idle',...with_('w-frogs','idea','dusk')},{id:'g-ampelis',at:[S.lane2[0]+1.1,S.lane2[1]+.6],yaw:home,clip:'idle',...with_('w-frogs','steps','dusk')},
  // The evening of the play: they are on in a moment, and she sits in the first row.
  ...['g-phanes','myrto','g-ampelis'].map(id=>({id,...playing.places[id],...with_('w-frogs','play')})),...friend(playing.places.friend.at,playing.places.friend.yaw,'sit','w-frogs','play'),
  {id:'guard',at:S.gate,yaw:to(S.gate,[-1196,428]),clip:'idle',...with_('w-peace','gate')},{id:'g-kteson',at:S.hill,yaw:to(S.hill,[-560,-20]),clip:'idle',...with_('w-peace','hill','down')},
  {id:'g-ampelis',at:S.wall2,yaw:to(S.wall2,place(...D.look)),clip:'idle',...with_('w-walls','come','stone')},{id:'w-piper',at:S.pipes,yaw:to(S.pipes,S.wall2),clip:'idle',...with_('w-walls','come','stone')},{id:'w-spartan',at:S.list,yaw:to(S.list,S.wall),clip:'folded',...with_('w-walls','come','stone')},{id:'guard',at:S.gate,yaw:to(S.gate,S.wall2),clip:'idle',...with_('w-walls','come','what')},
  {id:'myrto',at:S.middle,yaw:along,clip:'idle',...with_('w-meet','bench','dusk')},
  // They sit there until he has gone in.
  ...['myrto','g-ampelis','g-chrysis','g-kteson'].map(id=>({id,...round[id],...with_('w-meet','meet','in')})),{id:'smikythion',...round.smikythion,things:['staff'],...with_('w-meet','meet','in')},...friend(round.friend.at,round.friend.yaw,round.friend.clip,'w-meet','meet','in'),{id:'w-simylos',...round['w-simylos'],only:{'w:rope':'hold'},...with_('w-meet','meet','in')},
];

// Where two of them look that evening: the lamp on the table, and a dog down the lane.
const spot=([x,z],y)=>({x,y,z}),inside=spot(homeAt(...jar.at),53.62),lamp=spot(homeAt(-1.05,2.7),53.95),dog=spot(homeAt(-9,2),54);
// And in the winter, while nobody laughs: he at the one lamp they have, everybody else at him.
const flame=spot(homeAt(...oneLamp.at),54.58),allAt=who=>Object.fromEntries(['g-phanes','myrto','mikon','g-ampelis','g-moschion','g-thallos'].map(n=>[n,who]));
const L='lykos',by=(flag,cases,other=[])=>Object.entries(cases).reduceRight((rest,[v,then])=>[{if:{[flag]:v},then,else:rest}],other);
export const scenes={
  'w-jar':{who:['myrto','g-ampelis','g-phanes','g-moschion','g-thallos','mikon',L],round:'looking',beats:[
    {pause:2.6,shot:'wide',look:Object.fromEntries(['myrto','g-ampelis','g-phanes','g-moschion','g-thallos','mikon',L].map(n=>[n,inside])),say:'They are all looking into the jar at once, so that nobody can see anything.'},['mikon','That’s a lot!'],['myrto','It looks a lot. How much is it? You poured it.'],
    [L,'A hundred and twenty measures.'],['myrto','A man eats one in a day. And there are six of us eating, wherever we sleep. So that’s twenty days, Mikon.'],['mikon','And after that?'],['myrto','There won’t be a ship in before the spring. So it’s not going to be twenty days.'],
    ...by('g:payout',{grain:[['myrto','And that’s with your wheat in it. I put it at the bottom. Archias came and asked if I’d sell it to him. I shut the door, and his foot was still in it.']],silver:[['myrto','You needn’t feel for your purse. I went round with your silver yesterday, from the gate to the Agora. They were all very polite. They’ve got nothing to sell.',{feel:'tired'}]],again:[['myrto','And you’ve got a share in a ship. I wish you’d brought the wheat home.'],[L,'She came back once.'],['myrto','I can’t cook that.']]}),
    ...by('g:oar',{sworn:[['g-moschion','I can do on half. I did it all summer.']],stay:[['g-thallos','I can go to my father’s, every other day. I’ll tell him you fed me.']]}),['g-ampelis','And Phanes can have half of mine. He’s growing. I’m used to it.'],['g-phanes','I don’t want half of yours.'],[L,'Or half of mine. I’ve lived on less than any of you.'],['myrto','That’s nothing to boast about.',{feel:'stern'}],
    ['myrto','Nobody’s having half of anybody’s. We divide it once, and then I don’t want to hear another word. You do it, Lykos. I’d give Mikon too much, and she’d give herself nothing.'],
  ]},
  'w-bowls':{who:['myrto','mikon','g-ampelis',L],round:'eating',beats:[
    {pause:2.6,shot:'wide',say:'Everybody looks into their own bowl. Then everybody looks into his.',look:{myrto:L,mikon:L,'g-ampelis':L}},
    ...by('w:less',{self:[['mikon','Yours is the smallest.'],[L,'I had something at noon.'],['mikon','What?'],{pause:1.6},['myrto','Eat, Mikon.'],{pause:1.6,say:'She has seen it. She passes him the salt, and says nothing about it.'}],
      even:[['g-ampelis','They’re all the same. You’ve given me the same as him.'],[L,'That was the idea.'],['g-ampelis','At home my husband had his first, and then the boy, and I had what was in the pot. I used to eat it standing up. I thought everybody did.'],['myrto','Well, sit down and eat it. It’s getting cold.'],{set:{'eat:sits':'yes'}},{pause:2.4,shot:'row',sit:'g-ampelis',look:{'g-ampelis':null}}],
      others:[['mikon','Yours is fuller.'],[L,'I’m on the wall at night. Do you want to do it?',{feel:'stern'}],{pause:2.2},['mikon','I only said it.'],['myrto','He only said it, Lykos.'],{pause:1.8,say:'He eats it. It takes a long time, with all of them not looking.'}]}),
  ]},
  'w-knock':{who:['g-chrysis',L],beats:[
    ['g-chrysis','I’m not begging. I want you to know that before I start. I’ve brought you my bowl. I want to sell it. My mother gave five obols for it, and I’ll take three.'],[L,'Your measuring bowl?'],['g-chrysis','It’s an honest one. You ought to know, you’ve had your fingers in it.'],{pause:2.4},[L,'When did you last eat?'],['g-chrysis','What’ll you give me for it?',{feel:'stern'}],
    {choose:'w:bowl',options:[
      {say:'A measure, every tenth day. I’ll only be keeping it for you.',value:'pledge',then:[{pause:2},['g-chrysis','Keeping it. So it’s still mine.'],[L,'You’ll want it back when the ships come.'],['g-chrysis','I’ll want it back the same morning!',{feel:'warm'}]]},
      {say:'Come in and eat. Leave the bowl on your belt.',value:'eat',then:[{pause:2.4},['g-chrysis','I can’t come in here with nothing.'],[L,'You’ve brought a bowl.']]},
      {say:'I can’t. I’ve counted it, and there’s nothing over.',value:'no',then:[{pause:2.2},['g-chrysis','No. Well, you’ve got children in there.'],['g-chrysis','You might have let me finish, though.'],{pause:2,say:'In the morning the jar is one measure short. Myrto says it must have been mice. She looks straight at him while she says it.'}]},
    ]},
  ]},

  'w-take':{who:['guard',L],beats:[
    ['guard','You’re late. No, you’re not late. I’ve been standing here, that’s all, and it feels late.'],...by('g:night',{up:[['guard','You’re the one who came running up that night. I’m glad it’s you. I had a dyer’s boy yesterday, and he was crying before I’d even given him the bell.']],down:[['guard','You’re the one who went down and stood with that crew. Good. That’s what this is, mostly. Standing.']],with:[['guard','You’re the one who had the fire going. I can’t let you have one tonight, I’m sorry. They’d see us.']]}),
    ['guard','Now listen, these are the orders. You walk to the next post. You ring the bell, softly. The man there answers. You give it to him, and he walks to the next one. It goes round the whole city, and in the morning it’s back here with me. Say it back to me.'],[L,'Walk. Ring. Give him the bell.'],['guard','Softly.'],[L,'And if he doesn’t answer?'],['guard','Then he’s asleep, and it’s the court for him. Those are the orders. Or else he’s gone, and somebody’s let … There aren’t any orders for that. He’ll answer.',{feel:'afraid'}],{pause:2.4,say:'Two bowls are standing in the corner by the gate. One of them is empty. The other has a cloth over it.'},[L,'You haven’t eaten yours.'],['guard','That one isn’t mine. Go on, now. Walk. Ring. Give him the bell.'],
  ]},
  'w-rope':{who:['w-simylos',L],beats:[
    {pause:1.8,say:'A man is squatting in the corner. He has tied a rope round his waist. The other end goes up the steps, and over the wall.'},['w-simylos','Please don’t ring that.'],[L,'Who’s paying you? What do they want to know?',{feel:'stern'}],['w-simylos','What? No! It’s for the leeks.'],[L,'For the what?'],
    ['w-simylos','I’ve got a garden out there. It’s only four hundred paces. I put in six rows in the summer, and now they’re camping on them, and I’ve got four children, and when it’s light I can see them from up here. The leeks, I mean.'],
    [L,'They’ll kill you.'],['w-simylos','I’ve been three times. They get wine, they’re asleep by now. It’s only the rope. My brother-in-law was going to hold it, and he hasn’t come. I think he’s ill. He did say he might be ill.'],{pause:1.8},['w-simylos','If our own people find me on it, they’ll hang me. I do know that. You needn’t tell me.'],
    {choose:'w:rope',options:[
      {say:'Give me the end. Three pulls, and I’ll bring you up.',value:'hold',then:[{pause:2.6,say:'It takes as long as a pot takes to boil, and then much longer than that. Then there are three pulls. He weighs more than before, and he smells of leeks.'}]},
      {say:'No. If you can get out by a rope, somebody can get in by it.',value:'stop',then:[{pause:2.2},['w-simylos','Yes. No, you’re right. I did think of that.'],{pause:1.6},['w-simylos','What do I tell them at home?',{feel:'sad'}],[L,'I’ll come by in the morning. I’ll bring something.'],['w-simylos','You don’t know where I live.'],[L,'Then tell me.']]},
      {say:'I’m going over there to look at the stars. For a while.',value:'blind',then:[{pause:2.4},['w-simylos','At the … Oh. Yes. They’re very good tonight.'],{pause:2,say:'When he comes back the rope is gone, and so is the man. There is earth on the steps.'}]},
    ]},
  ]},
  'w-dawn':{who:['w-simylos',L],beats:[
    ...by('w:rope',{hold:[['w-simylos','These two are for you. Please. They’re a bit dirty.'],[L,'What did you see out there?'],['w-simylos','There were eight of them, round a fire. Thebans, I think. And one of them was singing. I was lying in the second row, as near as that wall, and I couldn’t move till he’d finished. It was a long one. He’s got quite a nice voice.'],['w-simylos','I’ve promised my wife I won’t go again. I did promise her last time, too.']],
      stop:[['w-simylos','You said you’d come by, so I thought I’d save you the walk.'],{pause:1.8,say:'Lykos gives him what he has got ready, out of his own jar. It is two handfuls. The man holds it as if it were eggs.'},['w-simylos','They hanged somebody by the Acharnian gate last night. For letting down a rope.'],{pause:2},['w-simylos','I was on my way there. After you’d sent me off. I thought, I’ll try it at the other gate. And then I got a stitch, and I sat down.',{feel:'afraid'}]],
      blind:[['w-simylos','There are two leeks on your doorstep. I don’t know how they got there.'],[L,'I was looking at the stars.'],['w-simylos','That’s what I told my wife. I said, there was a man there, and he was looking at the stars.'],{pause:1.6},['w-simylos','Only there was nobody on the rope, when I came back. I had to climb it. I got halfway, and my arms went, and I hung there and thought, he’s only over there. If he’d just … Well. They’re good leeks.',{feel:'tired'}]]}),
  ]},

  'w-news':{who:['g-chrysis',L],beats:[
    ['g-chrysis','Talk about ribbons. There’s a man behind you.'],[L,'What about them?'],['g-chrysis','The blue’s nice, it’s an obol. Archestratos is in prison. He’s on the Council, and he stood up and said we should take what the Spartans are offering, and pull down ten stades of the walls. Or there’s this red, look, three for two obols.'],[L,'They locked him up for that?'],['g-chrysis','Keep looking at the red! The same day. And now there’s a law. Nobody’s allowed to propose it. A woman asked at the well this morning what the law was about, and they all went home without their water.'],
    ...by('w:bowl',{pledge:[['g-chrysis','I’m not saying anything myself. I’m only saying I’d like my bowl back while I’ve still got teeth.']],eat:[['g-chrysis','So tell Myrto. She says the first thing that comes into her head, and you can hear it from the street. I like it, I like sitting there. But tell her.']],no:[['g-chrysis','I wasn’t going to tell you at all, after the other night. But you’ve got that boy in the house, and he repeats everything he hears.',{feel:'stern'}]]}),
    [L,'I’ll think about the red.'],['g-chrysis','Good. That’s how it’s done. Now go away.'],
  ]},
  'w-chair':{who:['g-meidon','g-errand',L],round:'shaving',dark:true,beats:[
    {pause:1.4,shot:'wide',say:'There is an old man on the stool, with half a beard. He is talking quite calmly, to nobody in particular.'},
    {pause:1.2,shot:'g-errand',say:'Behind him stands the man with the new belt. In the summer he was paid to spread news. Now he is paid to listen for it.'},
    ['g-meidon','Chin up, grandfather. You were telling me about the weather.'],['g-errand','He wasn’t. He was telling you about the walls. Ten stades, he said. Go on, grandfather. What about the ten stades?'],{pause:2.2,shot:'old',say:'The razor has stopped, just below the old man’s ear.'},['g-meidon','He’s eighty. He doesn’t know what he’s saying.'],
    ['g-errand','Then somebody can tell me who does. You. You were standing nearest. What did he say?'],
    {choose:'w:word',options:[
      {say:'I’ll say it myself. I’d give ten stades of wall for a loaf.',value:'say',then:[{pause:2.8},['g-errand','Say that again.'],[L,'There are six people here. Ask them what they heard.'],{pause:2.2,shot:'wide',say:'Nobody has heard anything. A woman says that he asked for a loaf. Somebody laughs, and then all of them do.'},['g-errand','I know your name.'],[L,'I know who used to pay for your shaves.']]},
      {say:'He said ten figs. He’s been saying it since breakfast.',value:'cut',then:[{pause:1.8},['g-errand','Figs?'],['g-meidon','He counts figs. It helps him to keep still. Eleven, twelve. Chin up, grandfather.'],{pause:1.6,shot:'old',say:'“Eleven,” says the old man, slowly. “Twelve.” He has understood.'}]},
      {say:'I wasn’t listening.',value:'quiet',then:[['g-errand','No. People never are.'],{pause:2.4,shot:'wide',say:'He asks the old man for his name, and for his father’s name, and he writes them down. He takes his time over it. Then he goes, and nobody watches him go.'}]},
    ]},
  ]},
  'w-cut':{who:['g-meidon',L],beats:[
    ['g-meidon','He’s gone home, and I did the other half for nothing, I couldn’t send him out like that, could I, with half a beard, in this weather, people would have asked.'],
    ...by('w:word',{say:[['g-meidon','And you! That was a stupid thing to do.'],[L,'It worked.'],['g-meidon','It worked because they laughed! There were six people in here, and you made liars of all of them, and you never asked. That woman’s got three children.'],{pause:1.8},[L,'He’d have taken the old man.',{feel:'sorry'}],['g-meidon','I know he would, I know, I know. Sit down. My hand’s nearly stopped.']],cut:[['g-meidon','Figs! Where did you get figs from? I talk all day, I talk in my sleep, my wife says so, and I stood there with the razor in my hand and couldn’t think of one single thing to say!'],{pause:1.4},['g-meidon','And afterwards he cried. He said he hadn’t thought about figs since the autumn, and now he couldn’t stop.']],quiet:[['g-meidon','He’s got the old man’s name, and his father’s name, and he read them out twice to be sure he had them right.'],{pause:2.2},['g-meidon','And I didn’t say anything. Me! I talk all day, I talk in my sleep. I had a razor in my hand, and I stood there.',{feel:'sad'}],[L,'I could go past his house tonight.'],['g-meidon','And do what?'],[L,'I don’t know. See if he’s still there.'],['g-meidon','Go round by the back, then. I’ll be coming the other way.']]}),
    {pause:1.8},['g-meidon','And they all think it, that’s what’s so stupid, every man who sits down here, he doesn’t say it, but I’ve got him by the chin and I can feel it go up and down. Now, do you want a shave or don’t you? I’m losing the light.'],
  ]},

  'w-signal':{who:['g-nauson',L],beats:[
    [L,'Nauson? You’re soaking wet!'],['g-nauson','I swam the last bit. Don’t say my name out here. Have you got a blanket?'],{pause:1.6},[L,'Where’s the ship?'],['g-nauson','Behind Salamis, in a hole in the rocks. Nine days I’ve had her in there. I’ve been sitting up with her at night, so that she doesn’t creak.',{feel:'tired'}],
    ...by('g:name',{partridge:[['g-nauson','A partridge lies flat till you step on her. My brother always said that. So she’s lying flat.']],grace:[['g-nauson','I’ve had to put pitch over her name. I said sorry to my wife the whole time I was doing it.']]}),
    ['g-nauson','I’ve got forty sacks in her. Wheat, from Cyprus. And they’ve had it called out on all the islands, that anybody who brings you grain gets killed for it. Killed! Not fined! So I thought, well, then the price will be good.'],{pause:2},
    [L,'You didn’t swim here because of the price.'],['g-nauson','No. My sister’s in here, with her three. And you are. And that whole street of yours, that keeps feeding me.'],
    ['g-nauson','I can bring a boat in, but I can’t do it blind. I need a lamp on that shore, and a man who knows when to cover it up. If they see it, they’ll have us both. So I’m asking. You can say no.',{feel:'afraid'}],[L,'Which beach?'],
  ]},
  'w-sacks':{who:['g-nauson','g-moschion','g-thallos',L],round:'landing',beats:[
    {pause:2.6,shot:'wide',say:'One after another, over the side and up the beach. The only sound is breathing.'},...by('g:oar',{sworn:[['g-moschion','Forty. I’ve had every one of them on my back. I’m not picking them up again till somebody says where to.']],stay:[['g-thallos','Forty. I counted. The twelfth’s got a hole in it, and I’ve had a bit out of that. Only a bit.']]}),['g-nauson','That’s all of them. Where do they go?'],[L,'You tell me. They’re yours.'],['g-nauson','I’ve been chewing on that ever since Cyprus! I can’t eat forty sacks. And if I stand on the quay tomorrow and sell them, I’ll be a rich man till somebody asks me how I got in, and after that I’ll be …'],
    ...by('g:payout',{again:[['g-nauson','Four of them are yours, anyway. You left your share in her. So you say what’s to be done, and I’ll do the same with mine.']],silver:[['g-nauson','You had the lamp. You say it.']],grain:[['g-nauson','You had the lamp. And you took wheat that time, when you could have had silver. So you say it.']]}),
    {choose:'w:grain',options:[
      {say:'By the measure. So much a head, for our whole street, until it’s gone.',value:'street',then:[{pause:2},['g-nauson','For nothing? I could have been killed!'],[L,'You said it wasn’t for the price.'],{pause:1.6},['g-nauson','I know what I said! All right. But they keep their mouths shut. And my sister’s three get a bag each, before anybody.']]},
      {say:'Half to the city. Half to our street, by the measure.',value:'half',then:[['g-nauson','The city! They’ll want to know who brought it. They’ll want to know who let me in.'],[L,'So tell them.'],['g-nauson','And if they don’t like it? It’s all right for you, it’s not your neck!'],{pause:1.6},['g-nauson','No. It is, isn’t it? You had the lamp. All right, half.']]},
      {say:'Sell it. Quietly, through Archias. We share the silver.',value:'sell',then:[{pause:2.4},['g-nauson','He’ll ask a drachma for what’s worth two obols.'],[L,'People will pay it.'],['g-nauson','The ones who’ve got it.'],{pause:1.8},[L,'I’ve got six to feed. I can’t feed everybody.',{feel:'stern'}],['g-nauson','No. No, you live here, you know best. It’s only that I’d thought … It doesn’t matter. Come on, it’ll be light soon.']]},
    ]},
  ]},
  'w-crown':{who:['g-nauson',L],beats:[
    {pause:1.6,say:'A herald has just read something out, in front of the ten bronze heroes. There are not many people, and they are standing close together because of the wind.'},
    ...by('w:grain',{street:[['g-nauson','Did you hear that? That was me! For bringing in grain! I don’t know who told them. It wasn’t your street. Two hundred people, and they all said they’d found it.'],[L,'What do you get?'],['g-nauson','A wreath. It’s only olive. I’ve been standing here trying not to cry in front of the statues.',{feel:'warm'}]],half:[['g-nauson','Did you hear that? From the people of Athens, to Nauson of Byzantion! They said it wrong. They said Nausion. I didn’t like to interrupt.'],[L,'Your wife will want to see it.'],['g-nauson','It’ll have dropped by the time I’m home. I’ll keep her a leaf.',{feel:'warm'}]],sell:[['g-nauson','That’s for another man. He brought in a whole shipload, in broad daylight, and let it go at the common price. Now they’re putting a wreath on him.'],{pause:2.2},['g-nauson','I clapped. I’ve got sixty drachmas in my belt, and I couldn’t look at him.'],[L,'We didn’t do anything wrong.'],['g-nauson','No. That’s what I keep saying.',{feel:'tired'}]]}),
    {pause:1.6},['g-nauson','I’m going out again tonight, before the moon’s up. Look in on my sister for me, will you? She won’t ask for anything. You’ll have to look.'],
  ]},

  'w-idea':{who:['g-phanes','mikon','myrto',L],beats:[
    ['mikon','I’m a donkey!'],['g-phanes','He isn’t. He’s got the wrong ears.'],['mikon','We’re doing the one with the frogs! From last winter! Where the god goes down to the dead people to fetch a poet, because there aren’t any good ones left up here.'],
    ['myrto','They’ve been at it since it got light. They’ve taken my big jar for the lake. I haven’t said a word. It’s the first day they’ve not asked me when we’re eating.'],['g-phanes','We need somebody for the god, and somebody for the ferryman, and everybody else has to be a frog.'],[L,'Everybody?'],['g-phanes','There’s only one god, and there’s lots of frogs. I didn’t write it.'],
    ['mikon','What do you want to be?'],
    {choose:'w:part',options:[
      {say:'The back half of the donkey.',value:'donkey',then:[['g-phanes','It hasn’t got a back half. It’s just Mikon.'],['mikon','It needs one! I can’t do all the legs!']]},
      {say:'The god. I’d like to have somebody carry my bags, for once.',value:'god',then:[['mikon','You have to be a coward, and fat.'],[L,'I can do the coward.'],['myrto','I’ll get a cushion.']]},
      {say:'The ferryman. I know how you shout at rowers.',value:'ferry',then:[['mikon','Did they shout at you?'],[L,'From morning till night.'],['mikon','Then shout at Myrto. She’s rowing.'],['myrto','Am I? Since when?']]},
    ]},
  ]},
  'w-play':{who:['g-phanes','mikon','myrto','g-ampelis',L],round:'playing',dark:true,beats:[
    {pause:2.4,shot:'street',say:'There are thirty people in the street, and one lamp. The lake is a jar. The boat is a door, and it is bigger than the lake.'},['g-phanes','Quiet! This is the underworld! You’re all dead!',{crowd:'hush'}],['g-ampelis','Phanes, don’t say that.'],['g-phanes','It’s in the play, mother.'],
    ...by('w:part',{donkey:[{pause:2,shot:'stage',clip:{lykos:'grapple'},say:'The donkey enters. Mikon is the front of it and Lykos is the back, and the two halves cannot agree.'},['mikon','You’re supposed to walk!'],[L,'I can’t see anything! It’s all donkey back here!'],{pause:1.8,shot:'stage',clip:{lykos:'squat'},say:'The back half sits down.'}],god:[{pause:2,shot:'stage',say:'The god enters. He is afraid of the lamp. He is afraid of the lake. He gets behind Myrto, who is smaller than he is.'},['myrto','Come out of there! You’re a god!'],[L,'I want to go home!']],ferry:[{pause:2,shot:'stage',say:'The ferryman stands in his boat. He shouts as he was shouted at, from Samos to the islands.'},[L,'You there! With the elbows! Is that an oar, or are you stirring soup?'],['myrto','Don’t talk to me about soup!']]}),
    {pause:2.6,shot:'laugh',crowd:'laugh',clip:{lykos:'idle'},feel:{'g-ampelis':'merry','g-moschion':'merry','g-thallos':'merry'},say:'It is the first laugh that this street has heard since the autumn.'},
    // The ferryman of the comedy has a line about slaves and the battle by the islands. There is one man here whom it means.
    ...by('w:part',{ferry:[['g-phanes','Now the slave wants to get in. You don’t let him.'],[L,'No slaves in my boat!'],['g-phanes','There’s more.'],[L,'Only the ones who rowed in the battle.',{crowd:'hush'}]]},[['g-phanes','And now I’m the ferryman. No slaves in my boat!'],['g-phanes','Only the ones who rowed in the battle.',{crowd:'hush'}]]),
    {pause:2.8,shot:'hush',look:{...allAt('lykos'),lykos:flame},feel:{'g-ampelis':null,'g-moschion':'sad','g-thallos':'sad'}},{pause:2.8,shot:'lykos',feel:'sad',say:'Nobody laughs. It is so quiet that he can hear the lamp.'},['mikon','That’s you!'],[L,'I know.',{feel:'warm'}],['g-phanes','Donkeys can’t talk!'],
    {pause:2.4,shot:'street',crowd:'frogs',feel:{'g-ampelis':'merry','g-moschion':'merry','g-thallos':'merry'},say:'Then the frogs come in. It goes from one end of the street to the other, louder and louder, and somebody on the wall calls down to ask what in Zeus’ name that is.'},['mikon','Frogs!'],{pause:2.4,shot:'row'},
    ['g-phanes','And then he takes the poet home with him, and the city’s saved.',{crowd:'hush'}],{pause:2.8,shot:'laugh',crowd:'clap',say:'They clap, with cold hands. It sounds like birds going up.'},['g-ampelis','Look at him. He’s fallen asleep standing up. Somebody take hold of him, before he falls in the lake.',{shot:'lake',feel:{'g-ampelis':'warm',mikon:'asleep'}}],
  ]},

  'w-envoys':{who:['guard',L],beats:[
    ['guard','They’re in, and the gate’s shut, and it stays shut. Those are the orders. There was a woman who’d got hold of Theramenes by the cloak. She kept asking if he’d brought anything. I think she meant bread.'],{pause:2.4,say:'Up the road a man in a good cloak has turned his head. His eyes rest on Lykos, and then they go on.'},[L,'They sent him to fetch us once, after the battle. He was late that time, too.'],['guard','They’re going to say it tomorrow, on the hill. But I saw him look at the wall, when he came through. He looked up, and then he looked all the way along it. I had to sell a dog once. I looked at it like that.',{feel:'sad'}],
    ...by('w:rope',{hold:[['guard','That bell of yours was slow coming round, that night in the autumn. I never said anything. My wife got a leek.']],stop:[['guard','You stopped a man with a rope, that night in the autumn. He told me himself. He wasn’t pleased with you. But he’s alive, and the one at the other gate isn’t.']],blind:[['guard','That night in the autumn, when you went to look at the stars. Simylos had to climb up by himself. He’s never said a word against you. I’m only telling you that I know.',{feel:'stern'}]]}),
    {pause:1.8},['guard','What if there isn’t a wall? There’s got to be a gate. People have to know where to come in.'],
  ]},
  'w-hill':{who:['g-kteson',L],beats:[
    ['g-kteson','Four hundred and six. You’re four hundred and seven. They used to pay me for this.'],['g-kteson','You won’t hear it from the back, so I’ll tell you the two that matter. The walls come down, the long ones and the ones round Piraeus. That old woman there carried water for the men who built them. She was six. She’s asked me three times if I’ve got it right.'],['g-kteson','And they get the ships. We’re allowed twelve. Him with the pitch on his arms, he builds them. He’s been counting it on his fingers. He got as far as ten, and he had to borrow two of mine.'],
    [L,'And the city?'],['g-kteson','It’s allowed to stand. That’s two against one. Korinth and Thebes wanted it flat, with sheep on it, and everybody in it sold.'],{pause:2.2},[L,'Then you’d all have found out what it’s like.',{feel:'stern'}],['g-kteson','You don’t mean that.'],[L,'No.',{feel:'sorry'}],['g-kteson','The Spartans wouldn’t have it. That’s the one.'],
    ...by('w:word',{say:[['g-kteson','You said it in midwinter, at the barber’s. Ten stades for a loaf. Now it’s all forty of them, and the harbour too.'],[L,'I’d sooner have been wrong.']],cut:[['g-kteson','That old man’s here, the one with the figs. He came up by himself. He says he started at midnight.']],quiet:[['g-kteson','That old man from the barber’s is here. They let him out this morning, because they need the hands.'],[L,'Where is he?'],['g-kteson','I’d leave him alone, if I were you. He knows who was standing there.']]}),
    {pause:1.4},['g-kteson','I’ve counted what’s left to eat in this city. I’m not allowed to say. But when you put your hand up, or when you don’t, I want you to know that I’ve counted it.'],
  ]},
  'w-down':{who:['g-kteson',L],beats:[
    ...by('w:vote',{yes:[['g-kteson','You had your hand right up.'],[L,'I wanted you to see it.'],['g-kteson','I saw it. Most of them had it down here, next to the ear, so that their neighbours wouldn’t notice. I had to count those twice.']],no:[['g-kteson','You voted against.'],[L,'Yes.'],['g-kteson','And you know what’s in the jars. Well, I’ve got you down. Thirty-one against, that I could see. Somebody ought to have the number.']],none:[['g-kteson','I didn’t count you.'],[L,'I couldn’t do it. Not the one, and not the other.'],['g-kteson','There were a lot of you. I hadn’t got a column for that, so I made one. Well, it’s gone through without you.']]}),
    {pause:2.4},['g-kteson','So that’s that. They’ll open the harbour. They say there’s barley lying in heaps on Aigina. I’ll have to go down and see to my measures. The wood will have dried out, nobody’s poured anything since …'],{pause:1.6,say:'He is crying. He does not stop walking, and he does not stop counting the steps.'},
  ]},

  'w-pipes':{who:['g-ampelis','w-piper',L],beats:[
    {pause:2,say:'The girls have flowers in their hair, and double pipes. What they are playing is meant for a wedding. The baskets go past in time to it.'},['g-ampelis','They’re good. I wish they weren’t. My foot’s going.'],
    ['g-ampelis','The longest back wall in Attica, my husband used to say. That was after the roof blew off. No, before, he laughed about that. We had a hut there, I ought to have said that first. Just there, where there’s nothing now. Nine years.'],{pause:2.2},
    
    [L,'How can you play for this?',{feel:'stern'}],['w-piper','I play where I’m sent. Were you never sent anywhere?'],{pause:2},[L,'Yes.',{feel:'sorry'}],['w-piper','Well, then. Pick up a bar, or stand somewhere else. They want it down by evening, and we don’t get to stop until it is.'],
  ]},
  'w-stone':{who:['guard',L],beats:[
    ['guard','What’s that you’ve got there?'],[L,'A stone.'],['guard','You can’t just take one. Those are the orders. They’re counting them.'],[L,'It’s from our stretch. I laid it.'],{pause:1.8,say:'He turns it over. On one side is the lime, and in the lime is the mark of a thumb.'},['guard','I remember that one. I said it was straight, for a potter.'],['guard','What do you want it for?'],
    {choose:'w:stone',options:[
      {say:'It’s going in front of my door. Then we don’t carry the mud in.',value:'step',then:[{pause:1.6},['guard','Forty stades of wall, and that’s what’s left of it.'],[L,'It’s a good stone.'],['guard','Well, my orders say stones. They don’t say anything about steps.']]},
      {say:'It’s going under the table. It wobbles.',value:'table',then:[{pause:1.4},['guard','Perikles built that wall!'],[L,'I built that bit.'],['guard','Yes. Yes, you did. Carry it on your other side, then, where they can’t see it.']]},
      {say:'I’m keeping it for whoever builds it up again.',value:'back',then:[{pause:2.2},['guard','Do you think somebody will?'],[L,'I don’t know. I’d just like to have it.'],['guard','Keep it dry, then. And if they ever ask where the gate was, I’ll show them. I don’t suppose anybody else will remember.']]},
    ]},
  ]},

  'w-bench':{who:['myrto',L],beats:[
    [L,'What’s this for?'],['myrto','For sitting.'],[L,'In the middle of the street? Nobody can get past.'],['myrto','They’re not meant to get past. They’re meant to sit down. We’re having a meeting. The neighbours.'],[L,'What about?'],['myrto','You.'],{pause:2.2},[L,'What have I done? If it’s about the jar, I was going to tell you about the jar.'],['myrto','What jar?'],[L,'Nothing.'],['myrto','Wash your neck. We’ll come to the jar.'],
  ]},
  'w-meet':{who:['myrto','smikythion','g-moschion','g-thallos','g-ampelis','g-kteson','g-chrysis','mikon',L],round:'street',beats:[
    {pause:3,shot:'street',say:'It is the whole street. Somebody has brought a lamp, and somebody has brought bread. It is still a little strange to see it.'},['myrto','Sit there. No, there, where we can see you.',{shot:'two'}],{pause:2.2,sit:'lykos',shot:'two'},
    ...by('w:stone',{
      step:[['smikythion','Who’s put a stone in front of that door? I very nearly broke my neck!',{shot:'door'}],['myrto','That’s the city wall. Pick your feet up.']],
      table:[['smikythion','This table used to wobble.',{shot:'chair'}],['myrto','It’s got the city wall under it. Get on with it, Smikythion.']],
      back:[['smikythion','There’s a stone behind that door. It’s just lying there.',{shot:'chair'}],['myrto','That’s the city wall. He’s minding it. Get on with it, Smikythion.']]}),
    ['smikythion','Quiet! I’ve sat in that court for twenty-one years, and nobody’s ever given me the chair, so I’m going to do it properly.'],
    ['smikythion','There’ll be new people in charge by the summer, and new people want lists of who belongs and who doesn’t. So we’ll settle it for ourselves. Three questions. Who is he, who says so, and what’s it got to do with us?',{shot:'late'}],
    [L,'Smikythion, I’m sitting right here.',{feel:'wry'}],['smikythion','I’ve never seen you before in my life. First question! Who is he?',{shot:'steps'}],
    ...lines.scene,
    {pause:2,shot:'row'},['smikythion','Is anybody against?'],{pause:3,shot:'faces',say:'A dog barks. Smikythion looks at it until it stops.',look:{smikythion:dog}},
    ...lines.verdict,...lines.gifts,
    {pause:2},['smikythion','And now he may speak, for as long as the water runs. Has anybody brought any water?'],{pause:3,shot:'row',say:'They all look at him. He looks at the lamp.',look:{...Object.fromEntries(['myrto','smikythion','g-moschion','g-thallos','g-ampelis','g-kteson','g-chrysis','mikon'].map(n=>[n,L])),lykos:lamp}},
    {choose:'w:last',options:[
      {say:'There’s bread. Sit down.',value:'bread',then:[['myrto','We are sitting down. But all right. Pass it round.',{feel:'warm'}]]},
      {say:'(Fill the cracked cup, and pass it along.)',value:'cup',then:[{pause:2.2,shot:'row',say:'It goes from hand to hand, and everybody takes one mouthful. Then it gets to the end of the bench.'},...by('g:oar',{sworn:[['g-moschion','That’s mine!'],[L,'It’s cracked.'],['g-moschion','That’s how I’ll know it.',{feel:'warm'}]],stay:[['g-thallos','That’s my cup! No, no, go on, all of you. Only, I want it back.',{feel:'warm'}]]})]},
      {say:'(Say nothing.)',value:'silent',then:[{pause:2.6},...by('g:oar',{sworn:[['g-moschion','He’s thinking about onions.']],stay:[['g-thallos','Is he all right?'],['myrto','He’s thinking about onions.']]}),{pause:1.4,say:'He is.'}]},
    ]},
    {pause:4,shot:'late',say:'It gets late, and nobody carries the benches in. His door is still open. It was nobody’s idea. Nobody shuts it.'},
  ]},
  'w-say-chrysis':{who:['g-chrysis',L],beats:[...by('w:bowl',{pledge:[['g-chrysis','I’ve come for the bowl. That’s ten measures I owe you, and I’ve brought eleven. Don’t argue with me, I’ve carried it all this way.']],eat:[['g-chrysis','I still wake up and listen for you all talking at once. Then I remember I’m at home. It’s very quiet at home.']],no:[['g-chrysis','That winter, when I stood at your door, and you’d counted. There was a measure on my step the next morning. I’ve never found out who. If you know, tell her thank you.']]}),...by('w:vote',{yes:[['g-chrysis','They say you had your hand right up. So did I, in my kitchen. It doesn’t count, in a kitchen.']],no:[['g-chrysis','They say you voted against. So did my brother-in-law, and he hasn’t stopped telling us about it. He eats the bread, though.']],none:[['g-chrysis','They say you kept your hands down. So did my husband. He says it was the cold.']]})]},
  'w-say-guard':{who:['guard',L],beats:[...by('w:stone',{step:[['guard','I went past your house, and I saw it in front of the door. I stood on it for a bit. I hope you don’t mind.']],table:[['guard','How’s the table?'],[L,'It doesn’t wobble any more.'],['guard','Good. That’s good. I go and look at the gap, most evenings. I couldn’t tell you why.']],back:[['guard','Have you still got the stone?'],[L,'It’s behind the door.'],['guard','I’m still here too. Those were the orders, and nobody’s given me any others.']]}),...by('w:part',{donkey:[['guard','That was you, in the winter, with the donkey! We could hear you up on the wall. One of the Thebans called over to ask if we’d got meat.']],god:[['guard','That was you, in the winter, up on Myrto’s back! We could hear it on the wall. I laughed so much that I dropped the bell.']],ferry:[['guard','That was you, in the winter, shouting at the rowers! We could hear it on the wall. I’ve got two men up there who used to row, and they sat up as if you’d hit them.']]}),{pause:2.2,say:'Somebody is coming up the road. The guard looks past Lykos until he can see who it is. Then he looks back.'}]},
  // After the last evening: they know what was said on it, and go on from there.
  'w-say-myrto':{who:['myrto',L],beats:[
    ['myrto','You left the door open last night.'],[L,'Yes.'],['myrto','There was a cat in the bread.'],[L,'I’ll shut it.'],['myrto','I didn’t say shut it. I said there was a cat.',{feel:'warm'}],
    ...by('w:last',{bread:[['myrto','“There’s bread. Sit down.” They’re all saying it now. Kteson says it to the goat.']],cup:[['myrto','Thirty-four people have drunk out of that cup, and now the handle’s off. I’ve glued it. It’s gone on crooked, so he’ll have to hold it in the other hand.']],silent:[['myrto','They’re still talking about what you meant by it. I told them, he’d got nothing to say, that’s all.']]}),
    {pause:1.6},['myrto','What are you doing today?'],[L,'I don’t know. Whatever there is.'],['myrto','There’s clay to bring in. And there’s the roof. And find out whose cat it is.'],
  ]},
  'w-say-mikon':{who:['mikon',L],beats:[
    ['mikon','Is it over?'],[L,'Is what over?'],['mikon','Everything. The war.'],[L,'Yes.'],{pause:1.8},['mikon','So what do we do now?'],[L,'What did you do before?'],['mikon','There wasn’t any before. There’s always been a war.'],{pause:2.2},[L,'Then we’ll begin with the water.'],['mikon','We did that yesterday!'],[L,'We drank it.'],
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
  'w-word':{title:'What nobody may say',known:[
    ['A man in prison for a sentence','Archestratos said in the Council that it was best to accept the Spartan terms: ten stades of each Long Wall to come down. He was imprisoned, and it was decreed that nobody might propose such a thing.','Xenophon, Hellenika 2.2.15; the ten stades also in Lysias 13.8'],
  ],ours:'The barber’s chair, and the figs.'},
  'w-boat':{title:'A boat without a light',known:[
    ['Death for grain','Lysandros had threatened with death whoever brought grain to Athens. One Athenian captain, and his brother, brought it in all the same. The city crowned them and had it called out before the statues of the heroes who gave the tribes their names.','Isokrates 18.59–61, the captain’s own claim'],
  ],ours:'Nauson, the small harbour, and the lamp. The real captain was not a foreigner, and he came in with a warship.'},
  'w-frogs':{title:'A play in a street without bread',known:[
    ['The play with the frogs','Aristophanes’ comedy won at the Lenaia early in 405. An ancient note says that it was given again, because of what it said to the citizens.','Frogs, Hypothesis I, after Dikaiarchos'],
    ['No slaves in the boat','In the comedy the ferryman of the dead turns a slave away, because he has not fought in the sea battle. The slaves who had rowed at the Arginousai that summer had been set free for it.','Aristophanes, Frogs 190–192 and 693–694'],
  ],ours:'That a street played it. The children tell it in their own words, and no line of the comedy is quoted. Whether the second performance fell in this winter is disputed.'},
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
  ],ours:'The stone, and how the gangs went to work: from the top, in steps, with baskets. The piece that you see here is a small one, two bays between two towers. Lysias has all of the Long Walls go, Xenophon says that they were pulled down, and nobody says how much was gone by the evening. Konon rebuilt them ten years later.'},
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
  'w-flutes':{title:'The first day of freedom',text:'They pulled down the walls to the music of pipe girls. Those who had come home cheered, and so did the allies who had paid Athens for seventy years. Whose first day of freedom it was depended on where you stood.',source:'Xenophon, Hellenika 2.2.23; Plutarch, Lysandros 15',sure:'attested'},
  'w-after':{title:'Not to remember',text:'In 403 the Athenians swore not to call the wrongs of the civil war to mind. It was not forgetting. It was a promise not to use what they remembered.',source:'Andokides 1.90; Aristotle, Constitution of the Athenians 39–40',sure:'attested'},
};
