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
const scene=[
  ...by('end:house',{
    full:[['myrto','When he came there was a fig tree here, and a hole. Now there’s a house, and you can hear it from my kiln.']],
    room:[['myrto','When he came there was a fig tree here, and a hole. Now there’s a room. It leaks where I told him that it would.']],
    wall:[['myrto','When he came there was a fig tree here, and a hole. The hole’s still there. But he sits in front of it as if it were a house.']]}),
  ...by('home:hegeso',{home:[['myrto','And that’s Hegeso’s door. She’s behind it. That’s all I’ve got to say about the door.']],sold:[['myrto','He paid for that door. Sixty-two obols, to a woman who’d have taken ten.']],kept:[['myrto','He told a woman to keep her door. He said that she’d have a house again.']]}),
  // Books two and three, if they were lived.
  ...by('b2:gap',{door:[['myrto','There’s a door in the wall between us. It hasn’t got a bolt. In two winters nobody has asked for one.']],wall:[['myrto','There’s a wall between us. We built it together. He comes round by the front.']]}),
  ...by('end:shared',{many:[['myrto','I don’t know how many sleep in there. I count the cups in the morning.']],one:[['myrto','And he isn’t alone in it.']]}),
  {pause:1.6},
  ...by('g:night',{
    up:[['g-ampelis','The night the ship came in, he ran up the whole road to tell you. I know. He went past me.']],
    down:[['g-ampelis','The night the ship came in, everybody ran away from the harbour. He ran to it.']],
    with:[['g-ampelis','The night the ship came in, he sat down with me. He had people of his own up here. He sat down.']]}),
  ...by('g:door',{
    all:[['g-ampelis','Then we knocked. He didn’t say come in. He moved over.']],
    friend:[['g-ampelis','Then we knocked, and he hadn’t any room. So he went from door to door until somebody had. That was half of you.']],
    yard:[['g-ampelis','Then we knocked, and he gave us the yard, and a roof made of a sail. I’ve had worse from cousins.']]}),
  {pause:1.6},
  ...by('g:measure',{
    officer:[['g-kteson','I’ve known him since a certain measure. With wax in it. He came to me and said so, aloud, in front of the whole quay.']],
    quiet:[['g-kteson','There was once a measure with wax in it. The next day there wasn’t. Nobody ever told me who’d been there. I can count, though.']],
    open:[['g-kteson','There was a measure with wax in it. He turned it over in front of everybody. I’ve never heard a quay so quiet.']]}),
  ...by('b2:karion',{speak:[['g-kteson','There’s a man who sells sponges. He’d never said a word in front of three people. He said it in front of two hundred and one, because Lykos stood near him.']],rest:[['g-kteson','There’s a man who sells sponges. In court he kept that man’s name to himself. It cost him something.']]}),
  ...by('b2:save',{cloth:[['g-chrysis','And when the old temple was burning, he came out of it with the cloth in his arms. I saw that. The whole Agora did.']],boxes:[['g-chrysis','And when the old temple was burning, he came out of it with the city’s debts. Some people have forgiven him for that.']]}),
  ...by('g:share',{silver:[['g-kteson','He put silver in a ship. I’ve seen the paper. He read the fourth sentence twice.']],hands:[['g-kteson','He bought a share in a ship with a brush and a pot of pitch. I had to make a new column.']]}),
  ...by('g:payout',{again:[['g-kteson','And when she paid, he left it in her.']],grain:[['g-kteson','And when she paid, he took it in wheat. You’ve eaten it.']],silver:[['g-kteson','And when she paid, he counted it. That isn’t a fault.']]}),
  {pause:1.6},
  ...by('w:bowl',{
    pledge:[['g-chrysis','He’s got my bowl. He took it in the winter, for a measure every tenth day. He never missed one. I’d like it back.']],
    eat:[['g-chrysis','I came to sell him my bowl. He said I’d brought a bowl, so I could eat out of it.']],
    no:[['g-chrysis','I stood at that door in the winter, and he said that he’d counted. I went home again. It’s right that it’s said.'],['myrto','There was barley on your step in the morning.'],['g-chrysis','Yes. Whose was it?'],{pause:1.8},['myrto','Mice.']]}),
  ...by('b3:boy',{wage:[['mikon','Glaukias got half a drachma a day for singing, because he said so. I only got figs.']],letters:[['mikon','Glaukias can write now, because he asked somebody to show him. He writes on our wall.']]}),
  ...by('w:less',{
    self:[['mikon','He had the smallest bowl. All winter. He thinks we didn’t see it.']],
    even:[['mikon','We all had the same. I measured it with my finger.']],
    others:[['mikon','He had the biggest bowl. But he was on the wall.']]}),
  ...by('told',{told:[['mikon','And he told my grandmother the truth. The thing about the plank. He needn’t have.']],left:[['mikon','And he told my grandmother that he’d left something out. He told her himself.']],silent:[['mikon','And there’s something that he never told my grandmother. She knows it anyway.']]}),
  ...by('w:part',{donkey:[['mikon','He was the back half of the donkey. That’s the harder half.']],god:[['mikon','He was the god. He was really very frightened.']],ferry:[['mikon','He was the ferryman. My ears still hurt.']]}),
  {pause:1.8},
  ...by('end:top',{
    potters:[['g-ampelis','The potters say he’s one of theirs. I heard two of them argue about whose.']],
    harbour:[['g-ampelis','They greet him by name at the harbour. The ferryman does, and he greets nobody.']],
    market:[['g-ampelis','They know him in the Agora. They’ve stopped putting the bad onions at the bottom for him.']],
    stone:[['g-ampelis','The masons leave a place for him at noon. On the good side, out of the wind.']],
    land:[['g-ampelis','A farmer from my village asked after him. By name. They don’t do that.']],
    hill:[['g-ampelis','There are men on the hill who look round to see where he’s sitting.']],
    gods:[['g-ampelis','The priestess at the bridge knows him. She said that he brings what he’s promised.']]}),
  ...by('end:hands',{
    clay:[['myrto','He can throw a pot now. It stands up. When I think of the first ones.']],
    stone:[['g-kteson','He can cut a straight edge. I’ve laid my rule on it.']],
    sea:[['g-kteson','He can read the water. I wouldn’t say that of many who’ve been in it.']],
    land:[['myrto','And things grow for him. I put a stick in the ground, and it’s a stick.']],
    trade:[['g-chrysis','He can’t be cheated any more. I’ve tried.']],
    word:[['mikon','He can read. He moves his lips, but he can read.']],
    body:[['mikon','He can carry two people. I’ve tested it.']]}),
  {pause:2,say:'Then nobody speaks for a while. Somebody at the back clears his throat.'},
  ...by('end:bad',{
    sell:[['g-kteson','It has to be said as well. There was wheat in the winter, and he sold it. I know what it cost. I was hungry that day.'],{pause:2.4},[L,'Yes.']],
    bowl:[['g-kteson','It has to be said as well. He sent people away in the winter.'],['g-chrysis','I’ve said it already. It was me.']],
    rumour:[['g-kteson','It has to be said as well. In the summer he passed on a rumour, and bread was twice the price by the evening.'],[L,'I was the third who said it.'],['g-kteson','You were the one who shouted.']],
    word:[['g-kteson','It has to be said as well. At the barber’s, when they came for the old man, he hadn’t heard anything.'],{pause:2},[L,'I’d heard it.']],
    less:[['g-kteson','It has to be said as well. His bowl was fuller than the others.'],{pause:2},[L,'It was.']],
    rope:[['g-kteson','It has to be said as well. He stopped a man on the wall who only wanted his own leeks.'],[L,'I’d stop him again. I’d bring more, the next morning.']]},
    [['g-kteson','It has to be asked whether anybody has something against him. I’m asking.'],{pause:2.2},['mikon','He snores.']]),
  ...by('end:good',{
    street:[['myrto','And I say that there are thirty-four of us here because there was a sack in this street in Gamelion. And nobody’s asked him where from.']],
    rope:[['myrto','And I say that he once held a rope for a man, and didn’t let go. Simylos is sitting there. Get up, Simylos. You see.']],
    word:[['myrto','And I say that he opened his mouth when it was forbidden. I’d sooner have him next door than ten who were clever.']],
    door:[['myrto','And I say that there was a night when people knocked everywhere. We all know who opened.']],
    bowl:[['myrto','And I say that I washed the bowls. I know which one was the smallest.']],
    half:[['myrto','And I say that he gave half away, and kept half for us. I’ve been trying to find something wrong with that since the winter.']]},
    [['myrto','And I say that he’s made mistakes, and one can find him afterwards. He’s at home.']]),
];
const gifts=[
  ...by('end:gift',{
    wreath:[['g-kteson','Then there’s this. It’s olive. The herald had one over, he says. I think he counted wrongly on purpose. It goes on the door.']],
    decree:[['g-kteson','Then there’s this. I’ve copied it out. It’s been voted that, whatever anybody says about the Plataians, the ground that Lykos lives on is his, and the house. His, and his children’s. It’s three lines. It took them all morning.']],
    stone:[['g-kteson','Then there’s this. They’re cutting a stone for those who rowed. By ships. I went and looked. You’re in the fourth column, under the Halkyone. They’ve spelled it right.']],
    seat:[['g-kteson','Then there’s this. It’s a token, made of lead. For the theatre, in the spring. It isn’t at the front. But it’s got a back.']],
    loaf:[['g-kteson','Then there’s this. It’s a loaf. We thought about it for a long time.']]}),
  ...by('end:owes',{yes:[['g-chrysis','He still owes for something. Everybody here does. We didn’t think that it mattered.']]}),
  ...by('end:rank',{high:[['g-kteson','You could have had all this in the Agora, with a herald. They’d have come.'],[L,'It’s a long way to carry the benches.']],mid:[['g-kteson','In the Agora they’d ask who you are. Here they don’t.']],low:[['g-kteson','Nobody up on the hill has ever heard of you. I thought that I should tell you.'],[L,'Good.']]}),
  {pause:1.8,say:'Myrto has something in her hand. She does not hold it out. She puts it on the bench beside him, and looks somewhere else.'},
  ['myrto','That’s the key to my door. The upper bolt sticks. You have to lift it.'],{pause:2.6},[L,'What’s it for?'],['myrto','For when I’m not there.'],
];
export const lines={scene,gifts};
/** How many different things can be said, for the test. */
export const count=(o=lines,out=new Set())=>{if(Array.isArray(o)){if(typeof o[0]==='string')out.add(o[1]);else o.forEach(x=>count(x,out))}else if(o&&typeof o==='object')Object.values(o).forEach(x=>count(x,out));return out};
