// What people say about what he has on (people/rules.js picks among it, as
// among everything they say: `new` is what is news today, `wear` what he always has on), and what one would see oneself, in a line.
// Nobody is unkind for long, nothing costs him anything, and a new cloak is
// only news for a few days. That a red cloak is looked at is ours; that a cloak
// above the thigh, big nailed shoes and a stained thin cloak were laughed at is
// in Theophrastos, Characters 4 and 19.
export const wearLines=`
# greet * | new=new-tunic
Good day. That’s new, isn’t it? It looks nice.
New tunic! Mind the paint on that door.
You’ve still got the fold down the front. Give it a day.
[woman] Turn round. Yes, that’s good wool. What did they charge you?
[husband] Don’t let my wife see that, or I’ll have to get one.
[old] New wool. It’ll itch till the new moon, and then you’ll never want it off.
[slave] That’s nice and clean. I’d be frightened to pick anything up.
# greet * | new=new-mantle
That’s a new cloak! Turn round. Yes, that hangs well.
You’ll want to hold that up when you go past the fish.
Look at you! Did you come into money?
[woman] It’s slipping, on the left. No, the left. Stand still, I’ll do it.
[old] That’s how we used to wear them, right down to the shin. Very good.
# greet * | new=new-mantle | wear=m-madder
[man] I know that cloak. Melitta wanted twenty-five for it. What did she ask you?
# greet * | new=new-feet
New shoes! Do they pinch? Mine pinched for a month.
I could hear you coming. That’s the new leather, it stops after a bit.
You’ve got a stone in one of those already. I can tell by the way you’re walking.
# greet * | new=new-belt
That’s a good belt. Where did you get it?
New belt! My aunt used to weave those. It took her all winter.
# greet * | wear=m-madder
Good day! I saw you from right up by the fountain, in that red.
There goes my brother-in-law’s cloak, I thought, and then it was you.
[woman] Is it madder, that red? Does it run? Ours always ran.
[old] That’s a good warm colour. I had one like it when I got married.
# greet * | new=picture
Good day, sir. Oh, Lykos, it’s you! I didn’t know you.
Somebody asked me the way just now, and I nearly sent him over to you.
[slave] I got out of the way for you, just now. I thought you were somebody.
[woman] Belt, cloak, stick and all! Is there a wedding?
# greet * | new=picture | him=1
I’d like your lot from the bench to see you like that. They’d never let you hear the end of it.
# greet child | wear=m-madder
Are you a general? Can I say you’re a general?
# greet child | wear=sack
Why have you got a sack on?
# greet child | wear=h-petasos
I can’t see your face. Can you see mine?
# greet * | wear=m-white
In white, on a working day? You’re brave.
Don’t sit down there! It’s wet, and you’re in white.
# greet * | wear=m-old
That’s a good old cloak. They don’t full them like that now.
[old] I used to have one just like that. Where did you get it?
You’ve got a hole at the back there. Only a little one.
# greet * | wear=m-winter
That looks warm. Is it as warm as it looks?
You want to be careful by the fire in that. My uncle’s went up like a torch.
# greet * | wear=m-hagne
Is that one of Hagne’s blues? You can always tell. It doesn’t go grey.
[woman] Isn’t that lovely! What did she want for it?
# greet * | wear=m-lent
That’s a fine cloak. It’s a bit long on you.
Whose is that? I’m only asking. It’s got somebody else’s fold in it.
# greet * | wear=m-chlamys
Have you got a horse now?
Aren’t your knees cold?
# greet * | wear=h-petasos
Who’s that, under there? Oh, it’s you. Good day.
Good hat. You off somewhere?
# greet * | wear=wreath-late
You’ve still got your wreath on. It was yesterday, the feast.
You’ve got something green in your hair. Did you know?
# greet * | wear=t-work
Are you working today? You’re dressed for it. I’ve got two jars that want shifting.
# greet * | new=new-belt | wear=b-myrto
[woman] That’s Myrto’s pattern! I’ve got that on a cup. I didn’t know she could weave.
# greet * | wear=s-karion
Has something been chewing your stick?
# greet * | wear=t-sea
That’s a pretty colour. Is that the woad, or something on top?
# greet * | wear=t-fine
That’s thin, that stuff. Don’t catch it on the gate.
Linen! Who does your washing?
# greet * | new=feast-sack
Couldn’t you find anything else? It’s a feast!
[wife] You can’t go up there in that. Ask my husband, he’ll lend you something. He’s got two.
Good day. Happy feast! You’ve got straw on you.
# greet * | wear=sack
Good day. Watch that hem, you’ll trip on it.
Did that belong to somebody bigger?
[woman] Give me that for an hour some time, and I’ll take it in for you.
[old] I had a tunic like that on the ships. It never wore out. I wished it would.
[slave] They’ve put us in the same cloth, haven’t they? Does yours scratch?
[man] Whose lad are you? Oh, I’m sorry. I thought you were somebody’s.
# greet * | wear=bare-winter
You’ve got nothing on your feet! In this!
Go and get some shoes, man. It hurts to look at you.
[woman] Barefoot, today? Come and stand on the mat for a moment. Go on.
# greet * | wear=cold
Where’s your cloak? You’ll catch your death.
[woman] Haven’t you got a cloak? Lykos! It’s winter!
[old] Theano’s got old cloaks, down by the fish. They’re not dear. Go and have a look.
# greet * | wear=f-boots
Good boots. Did Dexias make those?
Wipe your feet! You’ve got half the hill on those nails.
# greet * | wear=f-laced
How long does it take you to lace those up?
# greet * | new=wet
You’re dripping on my step!
You’re soaked! Did you get caught in it?
Come in under here a moment. You’re wet through.
# greet * | wear=dusty
You’re all over dust. Have you come up from the harbour?
Don’t lean on that, please. I’ve only just whitened it.
[woman] There’s a fuller down by Hagne’s, you know. Three obols. He’s very good.
# greet * | wear=patched
Did Theano do that darn? I thought so. You can hardly see it.
# greet * | wear=staff
You’ve got yourself a stick! Is it your knee?
[old] Good stick, that. Is it olive? Mine’s only ash.
`;
/** What anybody would see who met him now: the first line of the page of his clothes. */
export function impression(W,life){
  const t=W.tokens({}),o=W.seen,has=k=>t.includes(k),n=life.s.slot;
  if(has('picture'))return 'The sort of man that strangers ask the way.';
  if(has('dusty'))return 'He’s been on the road all day, and it shows.';
  if(o.mantle==='m-lent')return 'From behind, he could be a rich man’s son.';
  if(o.mantle==='m-white'&&o.head==='h-wreath')return 'He looks as if they’re waiting for him at an altar.';
  if(o.mantle==='m-chlamys')return 'A rider, without the horse.';
  if(o.mantle==='m-winter')return 'He’s warm. There’s not much of him to be seen.';
  if(o.mantle==='m-madder')return o.tunic==='t-sack'?'It’s a good cloak, as long as he keeps it shut.':'You can see him right across the market in that red.';
  if(o.mantle==='m-hagne')return 'He’s blue from the neck down. It suits him.';
  if(o.mantle==='m-white')return 'He’s all in white. He’s keeping away from walls.';
  if(o.mantle==='m-old')return o.tunic==='t-sack'?'He’s poor, but he’s warm.':'A decent tunic, and an old cloak over it.';
  if(o.tunic==='t-sack')return n%2?'He’s a poor man, in a tunic that was made for somebody bigger.':'He’s wearing a brown sack, more or less, with a bit of rope round it.';
  if(o.tunic==='t-work')return 'A working man. People will be asking him to carry things.';
  if(o.tunic==='t-fine')return 'He can’t have any work to do today, in that.';
  if(o.mantle==='m-plain')return 'A man in a cloak, like all the others.';
  if(o.tunic==='t-plain'||o.tunic==='t-brother')return 'Neat and plain. He could be anybody.';
  return o.belt==='b-woven'||o.belt==='b-myrto'?'He’s taken some trouble over himself today.':'Clean and neat. You’d lend him something.';
}
