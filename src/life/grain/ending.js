// The neighbours' meeting. What is said there depends on what he did: each
// neighbour speaks about the thing that he or she saw. A conversation knows
// only flags, so remember(life) turns the house, the name, the hands and the
// deeds into flags (end:…) just before it begins. A flag that is missing, in
// an old save or because a book was skipped, leaves its lines out.
const L='lykos';
/** The first case whose value the flag has; nothing if it has none of them. */
const by=(flag,cases,other=[])=>Object.entries(cases).reduceRight((rest,[v,then])=>[{if:{[flag]:v},then,else:rest}],other);
const top=(o,least)=>{const e=Object.entries(o??{}).sort((a,b)=>b[1]-a[1])[0];return e&&e[1]>=least?e[0]:'none'};
/** Pure: the flags of the meeting, from flags, house, name and skills. */
export function weigh({flags={},stage=0,owns=false,people=0,name={},skill={},owes=false}={}){
  const f=flags,sum=Object.values(name).reduce((a,b)=>a+b,0),is=(k,...v)=>v.includes(f[k]);
  const good=is('w:grain','street')?'street':is('w:rope','hold')?'rope':is('w:word','say','cut')?'word':is('g:door','all')?'door':is('w:less','self')?'bowl':is('w:grain','half')?'half':'none';
  const bad=is('w:grain','sell')?'sell':is('w:bowl','no')?'bowl':is('g:rumour','aloud')?'rumour':is('w:word','quiet')?'word':is('w:less','others')?'less':is('w:rope','stop')?'rope':'none';
  // One receipt from the city or the street, whichever he has earned most plainly.
  const gift=is('w:grain','street','half')?'wreath':owns&&sum>=150?'decree':is('g:oar','sworn')?'stone':f['w:part']?'seat':'loaf';
  return {'end:house':stage>=5?'full':stage>=2?'room':'wall','end:shared':people>1?'many':people?'one':'none','end:rank':sum>=250?'high':sum>=80?'mid':'low','end:top':top(name,12),'end:hands':top(skill,10),'end:owes':owes?'yes':'no','end:good':good,'end:bad':bad,'end:gift':gift};
}
export function remember(life){
  const h=life.mine?.('home')??{};
  return Object.assign(life.flags,weigh({flags:life.flags,stage:h.stage??0,owns:!!life.flags['home:deed'],people:h.people?.length??0,name:life.s.name,skill:life.s.skill,owes:!!life.s.debts?.length}));
}
// Smikythion has the chair and asks his three questions from the summons in book
// two. On any one path five people speak: he, Myrto, the friend from the ship,
// Kteson once, and one more. Each tells something that the player has not seen.
// Not everything that is weighed is said: end:shared, end:owes and end:rank only
// go into the save.
const more={
  chrysis:[['g-chrysis','I’ll say mine, then, and it isn’t a nice one! In the winter I stood at that door with my bowl to sell, and he told me he’d counted, and there was nothing over. So I went to nine more doors. And at all nine of them somebody called out that they were asleep!'],
    ['g-chrysis','At least he was awake. That’s what I’ve got to say.'],['myrto','There was barley on your step in the morning.'],['g-chrysis','There was! A whole measure! That was six obols! Whose was it?'],{pause:1.8},['myrto','Mice.']],
  ampelis:[...by('w:less',{
      self:[['g-ampelis','His bowl was the smallest, all winter, and I saw it, and I never said. No, that’s the end. I’ll begin again.']],
      even:[['g-ampelis','I had as much as he did, every day, all winter. I still look round to see whose it is. No, that’s the end. I’ll begin again.']],
      others:[['g-ampelis','He had more than we did, all winter, and he couldn’t look at Phanes while he ate it. No, that’s the end. I’ll begin again.']]}),
    ...by('g:night',{
      up:[['g-ampelis','The night the ship came in he ran past us with it, and I saw his face, and I went in and packed. I didn’t even know what for.']],
      down:[['g-ampelis','The night the ship came in everybody was coming up, and he went down. And I thought, if he can go down there, then I can go in and pack.']],
      with:[['g-ampelis','The night the ship came in he sat with us and put wood on. He had people of his own up here. I only thought of that the next day.']]}),
    ['g-ampelis','And the first morning at his place, Phanes asked me if we were on a visit. And I said, no. I haven’t told anybody that.']],
  mikon:[...by('w:less',{
      self:[['mikon','He had the smallest bowl! All winter! He thinks we didn’t see. So I put some of mine back in the jar at night, and so did Phanes.']],
      even:[['mikon','We all had the same. I measured it with my finger, every single day. Once his was less, and I told on him.']],
      others:[['mikon','He had the biggest bowl, because he was on the wall. And when he came home in the morning he gave me the bit he’d kept. I wasn’t supposed to tell.']]}),
    ...by('w:part',{donkey:[['mikon','And he was the back half of the donkey. That’s the hard half.']],god:[['mikon','And he was the god. He was meant to be frightened, and he really was.']],ferry:[['mikon','And he was the ferryman. My ears still hurt.']]})],
};
const scene=[
  ['myrto','The first night, in my yard, he asked me where he was allowed to lie down. I said, anywhere, it’s a yard. He lay down by the gate, so as not to be in the way.'],
  ...by('end:house',{
    full:[['myrto','Now there’s a house next door with a lamp in it, and I can hear all of you laughing from my kiln.']],
    room:[['myrto','Now he’s got a room next door. The roof leaks. I told him it would.']],
    wall:[['myrto','Now he’s got a fig tree and a hole. But he sits in front of that hole as if there was a house behind him.']]}),
  {pause:1.6},['smikythion','Second question. Who says so? Somebody who was there, please.',{shot:'chair'}],
  ...by('g:oar',{
    sworn:[['g-moschion','At Sestos the Spartans had us in a row, and they went along it and asked every man where he belonged. And I thought, well, I don’t. I’d only been free a year.'],['g-moschion','So I said, the potters’ street, in Athens. There’s a man there who’s got my cup. And they wrote it down, and they put me on the ship.']],
    stay:[['g-thallos','He told me to keep my loop round my neck. I thought that was silly. And then at Sestos they had everything off us, belts and knives and shoes, and they never saw it.'],['g-thallos','So I had one thing that was mine, all the way home. I held on to it the whole time. That’s all. Can I stop now?']]}),
  ['smikythion','Now that’s a witness. Next!'],
  ...by('w:bowl',{no:more.chrysis},[...by('g:door',{all:more.ampelis,yard:more.ampelis},more.mikon)]),
  {pause:1.6},['smikythion','And the third. What’s it got to do with us?',{shot:'faces'}],
  // What he can do, or else where he is known: the chair answers that one himself.
  ...by('end:hands',{
    clay:[['smikythion','I’ll take that one myself. He threw me a cup, with his own hands. It leans. So do I.',{shot:'steps'}]],
    stone:[['smikythion','I’ll take that one myself. He’s squared my doorstep. I’d been tripping over it since the plague.',{shot:'steps'}]],
    sea:[['smikythion','I’ll take that one myself. He looks at the sky in the morning, and tells me if I need my stick.',{shot:'steps'}]],
    land:[['smikythion','I’ll take that one myself. He put a vine in for me, over the door. It’s got four leaves. I go out and count them.',{shot:'steps'}]],
    trade:[['smikythion','I’ll take that one myself. He bought my fish for me once, and there was money left. There’s never been money left.',{shot:'steps'}]],
    word:[['smikythion','I’ll take that one myself. He read me a letter from my sister. I’d been carrying it about since the spring.',{shot:'steps'}]],
    body:[['smikythion','I’ll take that one myself. He carried me up the lane, when my knee went. Nobody was supposed to know that.',{shot:'steps'}]]},
    by('end:top',{
      potters:[['smikythion','I’ll take that one myself. The potters were quarrelling at the well about whose man he is. They all wanted him.',{shot:'steps'}]],
      harbour:[['smikythion','I’ll take that one myself. The ferryman at Piraeus asked me how he was. I’ve never spoken to that man in my life.',{shot:'steps'}]],
      market:[['smikythion','I’ll take that one myself. In the Agora I say I’m his neighbour, and the good onions come out from underneath.',{shot:'steps'}]],
      stone:[['smikythion','I’ll take that one myself. The masons keep him a place at noon, out of the wind. I’ve tried to sit in it.',{shot:'steps'}]],
      land:[['smikythion','I’ll take that one myself. A farmer stopped me in the road to ask how he was. He never asked how I was.',{shot:'steps'}]],
      hill:[['smikythion','I’ll take that one myself. Up on the hill there are men who look round to see where he’s sitting.',{shot:'steps'}]],
      gods:[['smikythion','I’ll take that one myself. The priestess at the bridge says he brings what he’s promised. She’s never said that about me.',{shot:'steps'}]]},
      [['smikythion','I’ll take that one myself. He borrows my ladder, and he brings it back. Ask anybody how often that happens.',{shot:'steps'}]])),
  {pause:1.6},['smikythion','Now the other side. There’s always another side. Kteson, you’ve had your hand up since we started.',{shot:'hand'}],{pause:1.4,shot:'hand',clip:{'g-kteson':'idle'}},
  ...by('g:measure',{
    officer:[['g-kteson','I’ve got two columns. Two people a year used to bring me a measure to be checked. Then he brought me the one with the wax in it. Since then it’s been sixty-one.']],
    quiet:[['g-kteson','I’ve got two columns. Two people a year used to bring me a measure to be checked. Then the wax went out of Sotades’, and nobody’s ever told me who saw to that. Since then it’s been sixty-one.']],
    open:[['g-kteson','I’ve got two columns. Two people a year used to bring me a measure to be checked. Then he had that wax tipped out on the stones. Since then it’s been sixty-one.']]},
    [['g-kteson','I’ve got two columns. The first one’s fairly full. I won’t read it out, it’s late.']]),
  ...by('end:bad',{
    sell:[['g-kteson','And in the other one there’s wheat. He had some this winter, and he sold it. It was a drachma a measure, and I had four obols. So I went home again.'],{pause:2.4},[L,'I had six to feed.'],['g-kteson','I had five.'],{pause:1.8},[L,'Yes.',{feel:'sorry'}]],
    rumour:[['g-kteson','And in the other one there’s Myrrhine, a cook, in Melite. She was one of the names he called out last summer, off that barrel. Nine years she’d been in that house. They gave her until the evening.'],{pause:2},[L,'I didn’t know that.',{feel:'sorry'}],['g-kteson','No. You’d gone home.']],
    word:[['g-kteson','And in the other one there’s that old man from the barber’s. A hundred and one days in the lock-up. I took him his water. And Lykos was standing nearest, and he said he hadn’t been listening.'],{pause:2},[L,'I’d heard every word.',{feel:'sorry'}]],
    less:[['g-kteson','And in the other one there’s barley. He gave himself a quarter more than the rest. The boy told me. A quarter a day, for a hundred days. That’s twenty-five measures.'],{pause:2},[L,'I never added it up.',{feel:'sorry'}]],
    rope:[['g-kteson','And in the other one there’s Simylos, with four children. He had six rows of leeks outside the wall, and he was stopped from fetching them. I make that a hundred and eighty leeks.'],{pause:1.6},[L,'I’d stop him again. I’d take him more in the morning, though.']]},
    [['g-kteson','I haven’t got anything down in the other one. I’ve looked.']]),
  ...by('end:good',{
    street:[['myrto','And I say there are thirty-four of us here because there was a sack in this street in Gamelion. And you’ve none of you asked him where it came from, so don’t start now.']],
    rope:[['myrto','And I say he held a rope for a man once, and he didn’t let go. Simylos is at the back there. Put your hand up, Simylos, so they can see you.'],{pause:2,shot:'back',clip:{'w-simylos':'handUp'}},['myrto','There. You can take it down again.',{clip:{'w-simylos':'idle'}}]],
    word:[['myrto','And I say he opened his mouth when it was forbidden. It was a stupid thing to do. I’d still rather have him next door than ten who’d have been sensible.']],
    door:[['myrto','And I say there was a night when people were knocking all the way down this street. We all know who opened, and we all know who put the lamp out and kept quiet.']],
    bowl:[['myrto','And I say I was the one who washed those bowls, and I know which was the smallest.']],
    half:[['myrto','And I say he gave half of it away, to people he’d never set eyes on. I was furious. I’ve been furious since the winter, and I still can’t say what he ought to have done.']]},
    [['myrto','And I say he gets things wrong. But when he has, you know where to find him. He’s at home.']]),
];
// The verdict: he sat in the jury in book two, and could not say what he voted.
const verdict=by('b2:verdict',{lost:[['smikythion','Nobody. Good. Then there are enough of us, this time.']],won:[['smikythion','Nobody. That’s twice I’ve voted for him, and this time I’m allowed to say so.']]},[['smikythion','Nobody. Then that’s settled. Somebody write it down.']]);
const gifts=[
  ...by('end:gift',{
    wreath:[['smikythion','And there’s this. It’s olive. The herald had one too many, he says. I think he counted wrongly on purpose. It goes on the door.']],
    decree:[['smikythion','And there’s this. I’ve had it copied out. The ground that Lykos lives on is his, whatever anybody says about the Plataians, and the house on it. His, and his children’s. It’s only three lines. They argued about it all morning.']],
    stone:[['smikythion','And there’s this. They’re cutting a stone for the men who rowed, ship by ship. I went and looked. You’re in the fourth column, under the Halkyone. They’ve spelt it right. I stood there and read it until they moved me on.']],
    seat:[['smikythion','And there’s this. It’s a token, made of lead. It’s for the theatre, in the spring. It isn’t at the front, but it’s got a back to lean on.']],
    loaf:[['smikythion','And there’s this.',{shot:'bread'}],['smikythion','It’s a loaf. We did talk about it for a long time.',{shot:'steps'}]]}),
  {set:{'meet:key':'lies'}},{pause:1.8,shot:'key',say:'Myrto has something in her hand. She does not hold it out. She puts it on the bench beside him, and looks somewhere else.'},
  ['myrto','That’s the key to my door. The top bolt sticks. You have to lift it.',{shot:'myrto'}],{pause:2.6,shot:'lykos'},[L,'What’s it for?'],['myrto','For when I’m not there.'],
];
export const lines={scene,verdict,gifts};
/** How many different things can be said, for the test. */
export const count=(o=lines,out=new Set())=>{if(Array.isArray(o)){if(typeof o[0]==='string')out.add(o[1]);else o.forEach(x=>count(x,out))}else if(o&&typeof o==='object')Object.values(o).forEach(x=>count(x,out));return out};
