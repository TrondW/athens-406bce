// Five matters in which it helps to have looked closely at the city. A step
// `life` with `known` is met as soon as he has noticed the thing itself (see
// src/data/learn), at any time before: whoever knows it already need not go.
// Every person and every word here is invented; what is attested stands in
// `evidence` with its source.
import {keepsakes} from '../life/works-art/bag.js';
const side=true,known=(id,key,at,task,where)=>({id,do:'life',want:{known:key},at,r:99999,task,where});
const m=(seed,cloth,border,more={})=>({seed,sex:'men',age:'adult',head:'B',dress:'himation',cloth,border,shod:true,...more}),w=(seed,cloth,border,more={})=>({seed,sex:'women',age:'adult',cloth,border,cap:true,...more});
export const people={
  'b-clerk':{name:'Chairestratos',called:'the clerk with the wet sponge',who:m(4701,0xcfc6ae,0x5b4a6b)},
  'b-philagros':{name:'Philagros',called:'the old man beside the new stone',who:m(4703,0x6b6f63,0x9a7b4c,{age:'elder',shod:false})},
  'b-kephalon':{name:'Kephalon',called:'the man who shuts one eye',who:m(4707,0x8a5a3c,0xe1cf9f)},
  'b-diokles':{name:'Diokles',called:'the man who shuts the other',who:m(4709,0x4d6372,0xd8ccb0,{head:'C'})},
  'b-mason':{name:'Sosias',called:'the mason with dust in his beard',who:m(4710,0xb9ae96,0x7d6f58,{dress:'tunic',shod:false})},
  'b-gryne':{name:'Gryne',called:'the woman with the blanket full of things',who:w(4711,0x6a5846,0x8f8670,{age:'elder'})},
  'b-hedyle':{name:'Hedyle',called:'the girl with the short hair',who:w(4713,0x55525c,0x77707e,{age:'youth',cap:false})},
  'b-timon':{name:'Euthias',called:'the man from the edge of the country',who:m(4717,0x77643f,0xb9a47a,{dress:'himation',age:'elder'})},
  'b-grandson':{name:'Euthias the younger',called:'his grandson',who:m(4719,0xa8915f,0x5a6b4a,{age:'child',dress:'tunic',tall:.76})},
  'b-child':{name:'Myrrhis',called:'the child under the ship',who:w(4721,0xb9774a,0xe8d9ae,{age:'child',cap:false,tall:.68})},
  'b-keeper':{name:'Sosibios',called:'the man who minds the ship',who:m(4723,0x5d6a5a,0xcfc4a2,{dress:'tunic'})},
  'b-mother':{name:'Lampito',called:'the woman who is counting children',who:w(4727,0x8d4a3e,0xe6d3a3)},
};
export const spots={
  clerk:[-371.6,-508.6],philagros:[-369.2,-513.4],stone:[-372.6,-512.9],
  kephalon:[-53.2,-8.2],diokles:[-54.4,-5.8],line:[-47,-7.4],mason:[-50,-20.5],
  gryne:[-338.6,-398.4],hedyle:[-730.5,-846.5],grave:[-732.4,-847.6],bride:[-203.9,155],
  timon:[-72.5,4.6],grandson:[-73.6,6.2],
  child:[-296.5,-327.2],keeper:[-292.8,-327.4],mother:[-684.2,-790.4],back:[-294.9,-326.2],
};
const S=spots;
export const things={
  'b-rubbing':{name:'Two words on wax',of:'the new old stone',text:'He has pressed the letters into the wax with his thumb. The round one has two little feet and is open below, like a horseshoe.'},
  'b-line':{name:'A cord with a lead on it',of:'Sosias the mason',text:'It hangs straight. It is the only thing up here that does, says Sosias.'},
  'b-jar':{name:'A tall jar with a thin neck',of:'somebody who was to be married',text:'A bride, a torch, a boy with a flute. Under the foot a name is scratched, and somebody has tried to scratch it out again.'},
};
export const drawings=keepsakes('b-rubbing','b-line','b-jar');
export const quests=[
 {id:'b-law',side,title:'A stone that is too old',tale:'By the Royal Stoa stands a decree a hundred years old. It was not there last month.',steps:[
  {id:'look',do:'find',thing:'b-stone',at:S.stone,gives:'b-rubbing',prompt:'Press two words into wax',task:'Look at the new old stone',where:'Between the law stones, with fresh earth round its foot.'},
  known('horos','agora/horos',[-390.9,-362.4],'Compare it with a stone that really is that old','One stands at the edge of the Square and says of itself what it is.'),
  known('draco','royal-stoa/draco',[-375.23,-515.89],'Compare it with what the city cuts today','Drakon’s law, before the Royal Stoa. Three years old, and written as the city has always written.'),
  {id:'owner',do:'talk',scene:'b-law-owner',at:S.philagros,task:'Speak to the old man beside the stone',where:'He is there every day. He says he only likes the shade.'},
  {id:'end',do:'talk',scene:'b-law-end',at:S.clerk,takes:'b-rubbing',task:'Tell Chairestratos what you know',where:'He is wringing out the sponge.',note:'The horseshoe is an Ionian letter. A hundred years ago nobody at Athens wrote it on a stone. The old man had learned his trade on Samos.'},
 ],reward:{name:{stone:6},skill:{word:1.2}},lesson:'b-letters'},
 {id:'b-lean',side,title:'Two drachmas on a column',tale:'Two grown men have been lying on their backs before the Parthenon since morning.',steps:[
  known('lean','parthenon/lean',[-50.7,-10.9],'Find out which way the columns lean','At the corner of the Parthenon. One has to stand very close and shut up for a moment.'),
  {id:'cord',do:'talk',scene:'b-lean-mason',at:S.mason,gives:'b-line',task:'Borrow something that hangs straight',where:'A mason is dressing a block by the north-west corner. He has been listening for some time.'},
  {id:'hang',do:'carry',item:'b-line',thing:'b-hang',at:S.line,prompt:'Hang the cord against the column',takes:'b-line',task:'Hold the cord against the column',where:'At the west front, where they can both see it.'},
  {id:'end',do:'talk',scene:'b-lean-end',at:S.kephalon,task:'Tell them who has won',where:'They have both got up. That is a sign that it is serious.',note:'It leans in, by a hand. One had said outwards and one had said not at all. The mason wants his cord back.'},
 ],reward:{name:{stone:4,market:2}},lesson:'b-lean'},
 {id:'b-jar',side,title:'What belongs to the Bride',tale:'On a blanket in the Square lies a jar that nobody is allowed to sell.',steps:[
  known('jars','nymphe/jars',[-203.9,155],'Find out where such jars belong','South of the Acropolis is the shrine of the Bride. They lie there by the hundred.'),
  {id:'gryne',do:'talk',scene:'b-jar-gryne',at:S.gryne,gives:'b-jar',task:'Speak to the woman with the blanket',where:'In the Square, between the pots and the cloaks.'},
  known('unmarried','nymphe/unmarried',[-202.7,159.9],'Find out for whom else one makes them','At the shrine of the Bride there is more than one kind of jar.'),
  {id:'hedyle',do:'talk',scene:'b-jar-hedyle',at:S.hedyle,task:'Look for the girl whose name is on it',where:'Outside the Dipylon, by the street of tombs. Gryne found it behind a wall there.'},
  {id:'grave',do:'carry',item:'b-jar',thing:'b-grave',at:S.grave,only:{bJar:'grave'},takes:'b-jar',prompt:'Set the jar down on the grave',task:'Put the jar back',where:'Beside her. There is a ring in the earth where it stood.'},
  {id:'bride',do:'carry',item:'b-jar',thing:'b-bride',at:S.bride,only:{bJar:'bride'},takes:'b-jar',prompt:'Lay the jar with the others',task:'Bring the jar back to the Bride',where:'The shrine south of the Acropolis. Nobody asks.'},
  {id:'hers',do:'talk',scene:'b-jar-hers',at:S.hedyle,only:{bJar:'hers'},takes:'b-jar',task:'Give her the jar',where:'She has not gone away.'},
  {id:'end',do:'talk',scene:'b-jar-end',at:S.gryne,task:'Tell Gryne where it has gone',where:'She has kept the place on the blanket free.',note:'It was given to the Bride for a wedding, and taken back for a grave. One uses the same jar for both.'},
 ],reward:{name:{potters:4,gods:4}},lesson:'b-jars'},
 {id:'b-tribe',side,title:'Which one is ours',tale:'A man has walked for two days to show his grandson their own people on the frieze.',steps:[
  known('frieze','parthenon/frieze',[-52.8,12.4],'Look at the riders on the frieze','From below the west front, between two columns. From further off one sees only the beam.'),
  known('heroes','agora/heroes',[-386.2,-329.8],'Find out in which order the tribes stand','The ten heroes stand in the Square, in the order the city always uses.'),
  {id:'end',do:'talk',scene:'b-tribe-end',at:S.timon,task:'Tell Euthias what you have found',where:'He has the boy on his shoulders, and nobody knows for how much longer.',note:'Sixty riders on the south side, in ten rows of six, each row dressed alike. Ten tribes, one would think. Nobody up there has a name.'},
 ],reward:{name:{land:5}},lesson:'b-ranks'},
 {id:'b-child',side,title:'The bird that doesn’t blink',tale:'A child is sitting under Athena’s ship. She knows exactly where she lives, only not what it is called.',steps:[
  {id:'child',do:'talk',scene:'b-child-ask',at:S.child,task:'Ask the child where she lives',where:'Between the wheels. One has to bend down.'},
  known('owl','dipylon/owls',[-692.4,-795.4],'Find the bird that doesn’t blink','It is large, it hangs, and carts go through underneath it.'),
  {id:'mother',do:'talk',scene:'b-child-mother',at:S.mother,task:'Look for somebody who is looking for somebody',where:'By that gate. Somebody is counting aloud, and it does not come out.'},
  {id:'end',do:'talk',scene:'b-child-end',at:S.child,task:'Go back to the ship',where:'The mother has run on ahead.',note:'She was not lost, she says. She was with the ship. It was the others who had gone.'},
 ],reward:{goods:{bread:1},name:{potters:4,gods:2}},lesson:'b-ship'},
];
export const asks=[
  {side:'b-law',who:'b-clerk',scene:'b-law-ask',flag:'bLawJob'},{side:'b-lean',who:'b-kephalon',scene:'b-lean-ask',flag:'bLeanJob'},{side:'b-jar',who:'b-gryne',scene:'b-jar-ask',flag:'bJarJob'},
  {side:'b-tribe',who:'b-timon',scene:'b-tribe-ask',flag:'bTribeJob'},{side:'b-child',who:'b-keeper',scene:'b-child-keeper',flag:'bChildJob'},
];
export const cast=[
  {id:'b-clerk',task:'b-law',at:S.clerk,yaw:2.6,clip:'idle',act:2},{id:'b-philagros',task:'b-law',at:S.philagros,yaw:-1.6,clip:'lean',act:2},
  {id:'b-kephalon',task:'b-lean',at:S.kephalon,yaw:1.5,clip:'folded',act:2},{id:'b-diokles',task:'b-lean',at:S.diokles,yaw:1.3,clip:'talk',act:2},{id:'b-mason',at:S.mason,yaw:2.6,clip:'idle',with:['b-lean','lean','end']},
  {id:'b-gryne',task:'b-jar',at:S.gryne,yaw:.6,clip:'idle',act:2},{id:'b-hedyle',at:S.hedyle,yaw:-2.1,clip:'idle',with:['b-jar','hedyle','end']},
  {id:'b-timon',task:'b-tribe',at:S.timon,yaw:1.7,clip:'idle',act:2},{id:'b-grandson',task:'b-tribe',at:S.grandson,yaw:1.6,clip:'idle',act:2},
  {id:'b-keeper',task:'b-child',at:S.keeper,yaw:-1.6,clip:'folded',act:2},{id:'b-child',at:S.child,yaw:.4,clip:'squat',with:['b-child','child','end']},
  {id:'b-mother',at:S.mother,yaw:2.2,clip:'idle',with:['b-child','owl','mother']},{id:'b-mother',at:S.back,yaw:-1.9,clip:'idle',with:['b-child','end','end']},
];
export const scenes={
  // ---- a stone that is too old ----
  'b-law-ask':{who:['b-clerk','lykos'],beats:[
    ['b-clerk','Can you read?'],['lykos','A little.'],['b-clerk','Good. Those who read well only ever read what it says.'],
    ['b-clerk','That stone back there. A decree, from the time after the tyrants. The house of Philagros is to have front seats at the theatre, for ever. I’ve been wiping stones here for four years, and that one I’ve never wiped.'],
    {choose:'bLawJob',options:[
      {say:'I’ll look at it.',value:'look',then:[['b-clerk','Don’t look at what it says. Look at how. And do it before the king comes, he believes everything that’s heavy.']]},
      {say:'Perhaps somebody found it.',value:'found',then:[['b-clerk','Yes. Perhaps. In that case it’s been lying in the ground for a hundred years without getting dirty.'],['lykos','I’ll look at it.']]},
      {say:'I don’t know anything about laws.',value:'no',then:[['b-clerk','Nor do those who make them. Think about it.']]},
    ]}]},
  'b-law-owner':{who:['b-philagros','lykos'],beats:[
    ['b-philagros','A fine piece, isn’t it? Old.'],['lykos','The Square’s own stone is that old. It writes the long O like the short one.'],{pause:1.6,say:'The old man looks at his hands.'},
    ['lykos','Yours has got a horseshoe.'],['b-philagros','…'],['b-philagros','I learned it like that. On Samos. One’s hand does it by itself.'],
    ['b-philagros','I’ve been cutting stones for forty years. Other people’s honours. “Because he was good to the people of Athens.” Nobody has ever stood up for me, not even in the bread queue.'],
    ['b-philagros','I only wanted to sit at the front once. My ears aren’t what they were. From the top I can’t hear the jokes. I hear them laughing.'],
    {choose:'bLaw',options:[
      {say:'Take it away tonight. I’ve seen nothing.',value:'night',then:[['b-philagros','It’s heavy.'],['lykos','You got it here.'],['b-philagros','Yes. … Yes, but then I was looking forward to something.']]},
      {say:'I have to tell the clerk.',value:'tell',then:[['b-philagros','Tell him. But tell him that the edges are clean. He’s to look at the edges.']]},
      {say:'Cut him a new one. They need people who can do it.',value:'work',then:[['b-philagros','For the city?'],['lykos','They’re writing out all the laws. The clerk says they never finish.'],['b-philagros','With the round O.'],['lykos','With the round O.']]},
    ]}]},
  'b-law-end':{who:['b-clerk','lykos'],beats:[
    ['b-clerk','And?'],['lykos','It isn’t older than my sandals.'],
    {if:{bLaw:'tell'},then:[['b-clerk','How do you know?'],['lykos','The long O. That one comes from the Ionians. On the old stone in the Square there isn’t one, and on Drakon’s there isn’t one either.'],['b-clerk','Hm! Then I needn’t even ask the king. He’ll pay a fine. A small one. I’ll say he was confused.'],['lykos','Look at the edges.'],['b-clerk','… By the dog, those are good edges.']]},
    {if:{bLaw:'night'},then:[['b-clerk','So it was a forgery.'],['lykos','Which stone?'],{pause:1.6,say:'The clerk turns round. There is a square of fresh earth, and somebody has even swept it.'},['b-clerk','Ah. … One gets used to that so quickly, that everything stays where it is.']]},
    {if:{bLaw:'work'},then:[['b-clerk','Who cut it?'],['lykos','Somebody whom you could use.'],['b-clerk','He’s forged a decree of the people of Athens.'],['lykos','Beautifully.'],['b-clerk','… A drachma a day. And I check every O myself.']]},
    ['b-clerk','It’s odd. Everybody comes here and wants to know what the law says. You’re the first who’s looked at the letters.'],
  ]},
  // ---- two drachmas on a column ----
  'b-lean-ask':{who:['b-kephalon','b-diokles','lykos'],beats:[
    ['b-kephalon','You there! Stand still. Is that column straight?'],['b-diokles','Don’t influence him.'],['b-kephalon','I asked him whether it was straight.'],
    ['b-diokles','It’s straight. Everything’s straight up there, that’s what we paid for.'],['b-kephalon','It leans outwards. Like a man after dinner. Two drachmas.'],['b-diokles','Two drachmas. And we need somebody who doesn’t belong to either of us.'],
    {choose:'bLeanJob',options:[
      {say:'I’ll find out.',value:'yes',then:[['b-diokles','Don’t guess! We can do that ourselves.']]},
      {say:'And what does the judge get?',value:'fee',then:[['b-kephalon','The truth.'],['b-diokles','And a sip.'],['lykos','I’ll find out.']]},
      {say:'I’ve got something to do.',value:'no',then:[['b-kephalon','So have we! We’ve had something to do since breakfast.']]},
    ]}]},
  'b-lean-mason':{who:['b-mason','lykos'],beats:[
    ['b-mason','Two men are lying in front of my temple.'],['lykos','They’ve bet on the columns.'],['b-mason','And?'],['lykos','One says outwards. One says straight.'],
    {pause:1.4,say:'The mason puts down his hammer. It takes him some time to be able to speak.'},
    ['b-mason','Take the cord. Hold it at the top, as high as you can reach. And don’t say anything. Just let it hang. I’d come along, but I’d have to sit down.'],
  ]},
  'b-lean-end':{who:['b-kephalon','b-diokles','lykos'],beats:[
    ['b-kephalon','The cord’s hanging.'],['b-diokles','And the column’s going away from it. At the top.'],['b-kephalon','That way! Inwards!'],['b-diokles','That isn’t outwards.'],['b-kephalon','It isn’t straight either.'],
    ['lykos','They all do that. All round. If they went on, they’d meet.'],['b-diokles','Where?'],['lykos','Up there. Higher than any mountain.'],{pause:1.8,say:'Both of them look up. For a while they look at the place where there is nothing.'},
    ['b-kephalon','Then we’ve both lost.'],['b-diokles','Four drachmas. Who gets them?'],
    {choose:'bLean',options:[
      {say:'The goddess. It’s her house.',value:'goddess',then:[['b-diokles','She’s got enough.'],['b-kephalon','She’s had her columns put up crooked, and it took people an age to notice.'],['b-diokles','Thirty-two years.'],['b-kephalon','Fine. Two drachmas that it’s thirty-three.']]},
      {say:'Drink it. Together.',value:'drink',then:[['b-kephalon','That’s the best judgment I’ve heard in this city.'],['b-diokles','We’ve been doing that anyway, every evening, for thirty years.'],['b-kephalon','Yes. But today we’ve got a reason.']]},
      {say:'The mason. He knew it.',value:'mason',then:[['b-diokles','Which mason?'],['lykos','The one who’s laughing.'],['b-kephalon','Good. Then he can tell us why. … Hey! You! Why?']]},
    ]}]},
  // ---- what belongs to the Bride ----
  'b-jar-ask':{who:['b-gryne','lykos'],beats:[
    ['b-gryne','A buckle, a lid without a pot, a pot without a lid. They don’t fit, I’ve tried. And a jar, as good as new.'],['lykos','What does one do with that? The neck’s too thin.'],
    ['b-gryne','Flowers? Since this morning three women have looked at it, and all three have walked faster afterwards.'],
    {choose:'bJarJob',options:[
      {say:'I’ll ask what it’s for.',value:'ask',then:[['b-gryne','Do. I’ll leave it under the cloth. I don’t like it, how it looks at me.']]},
      {say:'Where did you get it?',value:'where',then:[['b-gryne','Found it. I find things. It’s a trade. Find out what it is, and I’ll tell you where.'],['lykos','I’ll ask.']]},
      {say:'I don’t need a jar.',value:'no',then:[['b-gryne','Nobody needs a jar. Till he’s got water.']]},
    ]}]},
  'b-jar-gryne':{who:['b-gryne','lykos'],beats:[
    ['lykos','It’s for a bride. For the water, on the morning. Afterwards it belongs to the goddess.'],['b-gryne','…'],['b-gryne','And I’ve kept buckles in it.'],
    ['lykos','Where did you find it?'],['b-gryne','Out by the tombs. Behind a wall, on its side. Not at the shrine! I don’t steal from gods, they’ve got such a long memory.'],
    ['lykos','There’s a name under it. Hedyle.'],['b-gryne','Take it away. Go on. I don’t want anything for it. … Well. An obol for the blanket.'],['lykos','No.'],['b-gryne','No. All right.'],
  ]},
  'b-jar-hedyle':{who:['b-hedyle','lykos'],beats:[
    ['b-hedyle','That’s mine.'],['lykos','It’s got your name on it.'],['b-hedyle','I scratched it out. You can’t scratch something out, you only make it deeper.'],
    ['b-hedyle','I gave it to the Bride. In spring. We were to marry when the fleet came back, he only wanted to earn the bedstead.'],['b-hedyle','The fleet came back.'],{pause:2,say:'She has cut her hair off herself. At the back it is longer on one side.'},
    ['b-hedyle','There’s nobody in there. That’s only earth. But if somebody wasn’t married yet, one puts a jar like that on it. And I had one. So I went and took it out again, at night. It was right at the top.'],
    ['b-hedyle','Is that stealing?'],
    {choose:'bJar',options:[
      {say:'No. Put it back where it was standing.',value:'grave',then:[['b-hedyle','And the goddess?'],['lykos','She knows what it’s for. It’s the same jar.'],['b-hedyle','You do it. I’ve already said goodbye to it twice.']]},
      {say:'I’ll take it back to the Bride. She lets one ask.',value:'bride',then:[['b-hedyle','And him?'],['lykos','He had it for a month.'],['b-hedyle','… Yes. Put it with the others. Not at the top. In the middle, where it’s warm.']]},
      {say:'Keep it.',value:'hers',then:[['b-hedyle','One mustn’t.'],['lykos','No.'],['b-hedyle','What would I do with it?'],['lykos','I don’t know. Nothing. Have it.']]},
    ]}]},
  'b-jar-hers':{who:['b-hedyle','lykos'],beats:[
    {pause:1.6,say:'She takes it in both arms, as one takes a child that is too big for it.'},['b-hedyle','It’s got buckles in it.'],['lykos','Yes. That was somebody else.'],['b-hedyle','That’s nice, really. That there was something in it.'],
  ]},
  'b-jar-end':{who:['b-gryne','lykos'],beats:[
    ['b-gryne','And? Whose was it?'],
    {if:{bJar:'grave'},then:[['lykos','It’s standing on a grave.'],['b-gryne','And I took it from there. … I’ll go past there tomorrow. I’ve got a lid that nobody needs. One can put a lamp on it.']]},
    {if:{bJar:'bride'},then:[['lykos','It’s back with the others.'],['b-gryne','Then she was married after all, in a way.'],['lykos','In a way.']]},
    {if:{bJar:'hers'},then:[['lykos','The girl’s got it.'],['b-gryne','With my buckles?'],['lykos','With your buckles.'],['b-gryne','… Well. Let her have them. They were all left ones.']]},
    ['b-gryne','You know, one lifts something up and thinks, that’s a pot. And then somebody’s in it.'],
  ]},
  // ---- which one is ours ----
  'b-tribe-ask':{who:['b-timon','b-grandson','lykos'],beats:[
    ['b-timon','Excuse me. We’re from Anaphlystos. That’s nearly at the end.'],['b-grandson','It’s right at the end.'],
    ['b-timon','I rode in the procession once. For our tribe, for Antiochis. I was twenty. They say we’re up there on the wall, all the tribes, in stone. I wanted to show the boy which ones are ours.'],['b-grandson','He’s got water in his eyes. He can’t see it.'],['b-timon','It’s the wind.'],
    {choose:'bTribeJob',options:[
      {say:'I’ll find out.',value:'yes',then:[['b-timon','We’ll wait here. We’ve got cheese.'],['b-grandson','We had cheese.']]},
      {say:'Does it matter which?',value:'why',then:[['b-timon','No. … Yes. He’s the last one, you see. When he asks later, he should be able to say: that one there.'],['lykos','I’ll find out.']]},
      {say:'They all look alike.',value:'no',then:[['b-timon','That’s what my wife said, too.']]},
    ]}]},
  'b-tribe-end':{who:['b-timon','b-grandson','lykos'],beats:[
    ['lykos','On the south side they ride in rows. Six in a row, and ten rows. In every row they’re dressed alike.'],['b-timon','Ten!'],['lykos','Ten.'],['b-grandson','And which are we?'],
    ['lykos','In the Square the heroes stand in order. Antiochis comes last.'],
    {choose:'bTribe',options:[
      {say:'So the tenth row, if they ride in that order.',value:'tenth',then:[['b-timon','If.'],['lykos','If. It isn’t written there.'],['b-grandson','From the front or from the back?'],{pause:1.2},['lykos','That’s the trouble with it.'],['b-timon','Then we’re at both ends. That fits. It’s the same with Anaphlystos.']]},
      {say:'Nobody knows. There’s no name on it.',value:'open',then:[['b-timon','Nobody?'],['lykos','I’ve asked. Everybody knows it, and everybody knows something else.'],['b-grandson','Then I’ll choose one.'],{pause:1.6,say:'He takes a long time over it. He walks up and down with his head back.'},['b-grandson','That one. He’s turning round to see if somebody’s coming.'],['b-timon','… Yes. That was me.']]},
      {say:'That one there. With the hat.',value:'lie',then:[['b-timon','The one with the hat!'],['b-grandson','How do you know that?'],{pause:1.4,say:'The old man looks at Lykos over the boy’s head. He knows it. He nods all the same.'},['b-timon','He asked. … You see? That’s our hat.']]},
    ]},
    {if:{bTribe:'lie'},then:[['b-grandson','We haven’t got a hat like that.'],['b-timon','Not any more.']],else:[['b-timon','I sat better than any of them, by the way.'],['b-grandson','You fell off at the Eleusinion. Grandmother told me.']]},
  ]},
  // ---- the bird that doesn't blink ----
  'b-child-keeper':{who:['b-keeper','lykos'],beats:[
    ['b-keeper','You haven’t lost a child, by any chance?'],['lykos','No.'],['b-keeper','A pity. I’ve got one left over. She’s been sitting under the ship since midday, and she’s told the goddess everything already.'],['b-keeper','I can’t leave. The last time I left, somebody took a linchpin.'],
    {choose:'bChildJob',options:[
      {say:'I’ll ask her where she lives.',value:'ask',then:[['b-keeper','She’ll tell you. She tells it very exactly. It just isn’t any use.']]},
      {say:'Has nobody come for her?',value:'nobody',then:[['b-keeper','Two. She said that they were the wrong ones. She was very polite about it.'],['lykos','I’ll ask her.']]},
      {say:'Her people will come.',value:'no',then:[['b-keeper','That’s what I told her. She said: then you wait, I’ve got time.']]},
    ]}]},
  'b-child-ask':{who:['b-child','lykos'],beats:[
    ['b-child','I’m not lost. I’m here.'],['lykos','And where’s your house?'],['b-child','Where it always is.'],['lykos','What does one see there, when one comes out of the door?'],
    ['b-child','A cart. And then another cart. And up above there’s a bird, and it never blinks. I’ve watched it for a whole day. I blinked.'],
    ['lykos','A live one?'],['b-child','Don’t be silly. It’s made of cloth. If it was alive it’d have to blink.'],
    {choose:'bChild',options:[
      {say:'What’s your mother’s name?',value:'mother',then:[['b-child','Mother.'],['lykos','And what do the others call her?'],['b-child','Lampito-where-are-the-children.']]},
      {say:'Is it blue, the bird?',value:'bird',then:[['b-child','It’s got blue behind it. Like night. You know it!'],['lykos','I think we’ve met.']]},
      {say:'And why the ship?',value:'ship',then:[['b-child','It’s got wheels. It’s a ship for people who’re afraid of water.'],['lykos','…'],['b-child','You can sit here too, if you want.']]},
    ]},
    ['b-child','I’ll stay here. If I go as well, there’ll be nobody left who’s where he should be.'],
  ]},
  'b-child-mother':{who:['b-mother','lykos'],beats:[
    ['b-mother','Three. Three, and one makes … Have you seen a girl? So high. She talks.'],['lykos','She’s sitting under Athena’s ship.'],['b-mother','Under the …'],['b-mother','I told her we’d look at it at the festival. I said it a year ago. She doesn’t forget anything. How did you find us? She doesn’t know the name of the street.'],
    ['lykos','She told me about the owl.'],['b-mother','What owl?'],{pause:1.4,say:'She turns round, and looks up. She has lived here for eleven years.'},['b-mother','Oh.'],['b-mother','Eumelos! Mind the little ones! And count!'],
  ]},
  'b-child-end':{who:['b-child','b-mother','lykos'],beats:[
    ['b-child','There you are. I’ve been waiting the whole time.'],['b-mother','You … I …'],{pause:1.6,say:'She crawls in between the wheels, festival cloak and all, and for a while one only sees feet.'},
    ['b-child','You don’t need to cry. It’s only a ship.'],['b-mother','Say thank you to the man.'],
    {if:{bChild:'ship'},then:[['b-child','He’s afraid of water as well. He didn’t say so.']]},
    {if:{bChild:'bird'},then:[['b-child','He knows the bird. They’ve met.']]},
    {if:{bChild:'mother'},then:[['b-child','He didn’t know that you’re called Mother.']]},
    ['b-mother','It’s bread, only bread. I had it in my hand when I started running, and I haven’t let go of it.'],['b-child','I could have told you where we live, you know. You only had to know it.'],
  ]},
  // ---- said once, afterwards ----
  'b-say-keeper':{who:['b-keeper','lykos'],beats:[['b-keeper','She’s been back. With two others. She showed them round. I’m now “the man who belongs to the ship”.'],['lykos','What did she tell them?'],['b-keeper','That it sails at night, when we’re all asleep. I went and looked at the wheels. I don’t know. They were wet.']]},
  'b-say-clerk':{who:['b-clerk','lykos'],beats:[
    {if:{bLaw:'work'},then:[['b-clerk','He’s good. He’s so good that I’ve got nothing to do. Yesterday he found a mistake in a law. It had been in it for two hundred years.'],['b-clerk','I’ve got him a seat. Third row. He laughed so loudly that the chorus looked up.']]},
    {if:{bLaw:'tell'},then:[['b-clerk','He’s paid. Two drachmas, in very small money. I’ve had the back of the stone smoothed. We’re using it for a real one now.'],['b-clerk','The edges we left.']]},
    {if:{bLaw:'night'},then:[['b-clerk','A stone has turned up at the theatre. At the very top. “Reserved for Philagros.” With a horseshoe in it.'],['b-clerk','Nobody’s going up there to complain. I looked at it for a long time. It’s got a good view.']]},
  ]},
  'b-say-diokles':{who:['b-diokles','lykos'],beats:[['b-diokles','He’s lying down again.'],['lykos','What is it this time?'],['b-diokles','The floor. He says it’s got a belly.'],['lykos','…'],['b-diokles','It hasn’t, has it? You’re looking at me like that. Oh no. Two drachmas.']]},
};
export const later=[{who:'b-keeper',scene:'b-say-keeper',after:'b-child'},{who:'b-clerk',scene:'b-say-clerk',after:'b-law'},{who:'b-diokles',scene:'b-say-diokles',after:'b-lean'}];
export const evidence={
  'b-law':{title:'A stone that is too old',known:[
    ['Two alphabets','Until 403/2 the city’s own documents were normally cut in the old Attic letters, with one O for long and short. The Ionian letters, omega among them, were then made official.','Wikipedia, Archaic Greek alphabets, on the reform of 403'],
    ['A stone of the right age','The boundary stone of the Agora, about 500 BCE, is written in the old letters.','IG I³ 1087'],
    ['The laws written out','From 410 a commission copied out the laws of Drakon and Solon. One of the men was accused of taking years over it, and of writing laws in and out for money.','IG I³ 104; Lysias 30'],
    ['Front seats','To sit in front at the theatre was an honour that the people voted.','Aristophanes, Knights 573–576 and 702–704'],
  ],ours:'The stone, Philagros and the clerk. Ionian letters were already creeping into private writing before 403, so a real expert would have asked for more than one letter.'},
  'b-lean':{title:'Two drachmas on a column',known:[
    ['They lean in','The outer columns of the Parthenon lean inwards by about seven centimetres. Lengthened upwards they would meet something over two kilometres high.','Penrose, Principles of Athenian Architecture (1888). The height is a calculation, and figures differ'],
    ['The floor has a belly','The steps and the floor rise towards the middle, by about six centimetres on the short sides and eleven on the long ones.','Penrose, Principles of Athenian Architecture (1888)'],
  ],ours:'The bet and the two friends. A cord held by hand would not reach high enough to settle it; a mason used a plumb line and a wedge for each drum. In our city the columns lean as they should, but the floor is level.'},
  'b-jar':{title:'What belongs to the Bride',known:[
    ['Jars for a bath','South of the Acropolis a great many bath jars were found in a small open shrine, with a boundary stone of the Bride.','IG I³ 1064; Wikipedia, Cave Sanctuaries of the Acropolis'],
    ['For the unmarried','The same jar, or one of stone, was set on the grave of somebody who had died before marrying.','Demosthenes 44.18 and 30'],
    ['Graves without anybody','Men lost at sea could be given an empty tomb.','Euripides, Helen 1239–1243 and 1261'],
  ],ours:'Hedyle, her jar and what she did with it. What was given to a god had to stay there: taking it out again would have been a serious matter, and Lykos knows that.'},
  'b-tribe':{title:'Which one is ours',known:[
    ['Ten rows of six','The sixty riders at the south side of the frieze are drawn up in ten rows, told apart by dress: caps, cloaks, body armour, a sun hat.','Wikipedia, Parthenon Frieze'],
    ['The order of the tribes','The official order of the ten tribes ends with Antiochis. Anaphlystos, near the south end of Attica, belonged to it.','Wikipedia, Phyle and Anaphlystus'],
    ['No names','No inscription on the frieze says who anybody is. That the ten rows are the ten tribes is a widely held view, and not a proof.','Wikipedia, Parthenon Frieze'],
  ],ours:'Euthias and the boy. Which row would be which tribe nobody has shown, and we do not say so either.'},
  'b-child':{title:'The bird that doesn’t blink',known:[
    ['Athena’s ship','At the Great Panathenaia the new robe of the goddess was brought through the city as the sail of a ship on wheels.','Strattis, Macedonians, in Harpokration on topeion; Pausanias 1.29.1'],
    ['Streets without names','Streets had few names. One said: by the shrine of so and so, near the gate.','Inferred from such descriptions as Plato, Lysis 203a, a gate by the spring of Panops'],
  ],ours:'The child and her mother, and the owls on cloth at the Dipylon. Whether the ship was already used in 406, and where it was kept between festivals, is not certain.'},
};
export const lessons={
  'b-letters':{title:'How old is a letter?',text:'Athens wrote its public stones in old Attic letters until 403/2 and then changed to the Ionian ones, with omega for the long O. So the shape of a letter can date a stone, and give away a forger. Private people had been using the new letters for years, so one letter alone proves little.',source:'Wikipedia, Archaic Greek alphabets; IG I³ 1087 and 104',sure:'attested'},
  'b-lean':{title:'Nothing up there is straight',text:'The outer columns of the Parthenon lean inwards by about a hand’s breadth, and those at the corners in two directions. The floor swells towards the middle. Every drum therefore had to be cut for its own place. Why it was done is disputed: for the eye, for the rain, or for strength.',source:'Penrose, Principles of Athenian Architecture (1888); Vitruvius 3.4.5 and 3.5.13',sure:'attested'},
  'b-jars':{title:'One jar for two days',text:'For a wedding the bath water was carried in a tall jar with a thin neck, which was afterwards given to the shrine of the Bride. The same kind of jar was put on the grave of somebody who had died unmarried, though perhaps not only there. A great many were found south of the Acropolis.',source:'IG I³ 1064; Demosthenes 44.18; Thucydides 2.15',sure:'attested'},
  'b-ranks':{title:'Ten rows and no name',text:'On the south side of the Parthenon frieze sixty riders are drawn up in ten rows of six, each row in its own dress. Many scholars see the ten tribes in them. But no name is written there, no ancient author explains the frieze, and even what the whole procession means is disputed.',source:'Wikipedia, Parthenon Frieze',sure:'disputed'},
  'b-ship':{title:'A ship on wheels',text:'Every four years Athena was given a new robe, and at some time it began to be carried through the city as the sail of a ship on wheels. A comic poet of about 400 speaks of ropes and a mast. When the custom began is not known; some think of the years after the Persian wars.',source:'Strattis, Macedonians, in Harpokration on topeion; Pausanias 1.29.1',sure:'disputed'},
};
