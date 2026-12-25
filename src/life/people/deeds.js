// What he has done, as far as other people can know it. Each deed has those
// who saw it (neighbours, see gossip.js), how it is told, and what strangers
// say to his face about it a day or two later.
//
//   when(flags, done)    has it happened? done(id): a finished quest
//   by                   who saw it, or heard it first
//   good                 1, 0 or -1: what it does to how one looks at him
//   tell                 “Lykos …”. In braces: what happened | what it can turn into
//   say                  lines in the street. [who] before a line: only they can say it (rules.js).
//                        Every word is ours.
import {neighbours} from './neighbours.js';
const any=(f,...v)=>v.includes(f);
export const deeds=[
 {id:'zea',good:1,when:f=>any(f.zea,'truth','ship'),by:['eutychos','mikythos','sostrate'],tell:'told {the women|the overseers|the widows} at Zea {how it was in the water|that it was the generals|that nobody could be saved}',
  say:['[kin] You’re the one who told the women at Zea how it was. My cousin was standing there. She slept, that night. The first time.','At Zea you didn’t look away, they say. Most of them looked at the ropes.','You could’ve said, it was quick. Everybody says, it was quick. Thank you.']},
 {id:'zea-silent',good:0,when:f=>f.zea==='silent',by:['eutychos','phanion'],tell:'{said nothing|laughed} when {the women|a mother} at Zea asked him',
  say:['They asked you something at Zea, and you said nothing. I’d have done the same, I think. I hope that I wouldn’t.','[kin] My aunt was at Zea. She says that you’d no words. She says that she could hear them.']},
 {id:'sneer',good:1,when:f=>f.sneer==='spoke',by:['kleino','hagne','skylax'],tell:'{stood up for|shouted at|married} {a potter’s widow|a ribbon-seller} in front of everybody, when {a man|a general} sneered at her',
  say:['[husband] That was you, with Myrto and the man who sneered. My wife’s told it twice. In the second one you’re taller.','You said it out loud: she’s a citizen, her son rowed. He’s been going round by the other street since.','I was there, by the bier. I was just about to say something myself. I’d got my mouth open.']},
 {id:'sneer-still',good:-1,when:f=>f.sneer==='still',by:['kleino','hagne'],tell:'stood {by|behind a pillar}, and {said nothing|nodded}, when a man sneered at a potter’s widow',
  say:['You were there when he said that to Myrto. So was I. We’ve both got very clean sandals.']},
 {id:'said-all',good:1,when:f=>f.said==='all',by:['stratokles','demeas','opsigonos'],tell:'stood up on the hill, and told {six thousand|sixty thousand|twelve} people {about the storm as well as the order|only about the storm|to go home}',
  say:['[voter] I was on the hill. You said both. The order and the wind. They don’t like it, both.','[voter] You’re him. The one who said that there’d been a wind. I voted the other way. I’ve thought of you since. Mostly at night.','They’d have carried you home on their shoulders if you’d stopped half way. You didn’t stop half way.','[youth] My father says that he couldn’t hear a word, but you stood well.']},
 {id:'said-charge',good:0,when:f=>f.said==='charge',by:['stratokles','demeas','opsigonos'],tell:'stood up on the hill, and said that {the generals had left them there|the gods had left them there}',
  say:['[voter] You spoke against them, on the hill. You were in the water, so you’d know. I wasn’t. I only put my hand up after you.','[voter] They cheered you, on the hill. I looked at you while they did. You didn’t look like a man who’s being cheered.']},
 {id:'said-silent',good:0,when:f=>f.said==='silent',by:['demeas','skylax'],tell:'sat on the hill, and {didn’t say a word|slept through it|hid his face}, while {a stranger|a man in a good cloak} told his story for him',
  say:['[voter] You were on the hill, two rows in front of me. When that fellow told it, your ears went red. Was it yours?','Somebody said on the hill what you’d told somebody. Word for word. It must be like seeing your own cloak walk past.']},
 {id:'goat',good:1,when:(f,d)=>d('goat'),by:['androkles','phainippos'],tell:'got {a goat|eleven goats|a wolf} out of the thorns for {a boy|a shepherd}, {and told nobody how the boy had lost her|and asked an obol for it}',
  say:['Somebody pulled a goat out of the thorns, up on the hill pasture. You’ve got the scratches. I’m only saying.','Eumelos has a whole flock again. He’s told me the number. He’s told everybody the number.']},
 {id:'wind',good:1,when:(f,d)=>d('wind'),by:['androkles','teukros'],tell:'winnowed {a widow’s|a rich man’s} barley, {for nothing|for half of it}',
  say:['You’ve still got chaff in your hair. It’s Phanostrate’s, that. It’s good barley.','She says that you heard the wind before it came. Can you do that with rain?']},
 {id:'well',good:1,when:(f,d)=>d('well'),by:['hagne','krates'],tell:'measured {a jar|a well|his neighbour} by the gardens, and {ended a quarrel|began a quarrel} with it',
  say:['Five and a half choes! They’re laughing about it all along the gardens. They’d been cross for years over half a chous.','[kin] You’re the one who measures. I’ve got a cousin who swears that my jug’s small. No, don’t. I’d rather not know.']},
 {id:'vat',good:1,when:(f,d)=>d('vat'),by:['chaireas','kephisias'],tell:'trod {grapes|on a man’s foot|out a whole vineyard} for Euthykles, and {asked about the ship|drank most of it}',
  say:['Purple feet! You’ve been in somebody’s vat. It suits you. It’ll be gone by the Lenaia.','They say that you asked Syros the name of his ship. He talked for two days. Nobody’d known that he could.']},
 {id:'stump',good:1,when:(f,d)=>d('stump'),by:['chaireas','polymnestos'],tell:'found {a stump|a treasure|a dead man} under a woodpile, that {belongs to the goddess|nobody was meant to see}',
  say:['You’re the man who bends down to look at stumps. There’s a warden with a bad knee who speaks of you as if you were a son.','There’s a shoot on it, isn’t there? On that olive stump. They burned the whole Rock once, and hers had put out a shoot the next day. That’s what we say.']},
 {id:'jar',good:1,when:(f,d)=>d('jar'),by:['euktemon','theano','kallisto'],tell:'carried a full {water jar|wine jar|bride} up the street for {Glyke|a slave|somebody’s wife}, {and didn’t spill it|and dropped it}',
  say:['A man with a woman’s jar, all the way up the street! And you took the corners wide. I was very impressed with the corners.','[woman] Did your neck hurt? Ours do. Nobody’s ever asked. I only thought that I’d ask you.','[husband] My wife says, now there’s one who knows what it weighs. She said it looking at me.']},
 {id:'horse',good:1,when:(f,d)=>d('horse'),by:['demeas','timandra'],tell:'rode {a dead man’s|a stolen|a wooden} horse out at the Piraeus Gate and {fell off twice|jumped the wall}',
  say:['That was you on that horse! No, you sat him very well. Between the times.','You rode Theodoros’s horse. His father walks past the stable every evening and doesn’t go in. I thought that you’d like to know.']},
 {id:'garlic',good:1,when:(f,d)=>d('garlic'),by:['daikrates','melinna','kleino'],tell:'carried {a basket of garlic|a spy|a pig} in at the big gate, {right past the informer|under his cloak}',
  say:['Your breath! That’s Kleino’s. Local, they tell me. I can’t speak for my part, my eyes are watering.','Good day. If I had a basket, would you carry it past somebody for me? No reason.','The one with the thin beard’s changed gates. He says that the air’s better at the other one. What did you do to him?']},
 {id:'gutter',good:1,when:(f,d)=>d('gutter'),by:['hagne','krates','melinna'],tell:'got Krates and Hagne {to speak to each other|married|fined}, with {a nail|an axe}',
  say:['The potters’ lane is dry! I walked up it in my good sandals. I had nothing to complain about when I got home.','Krates was whistling this morning. I went back to see whether it was him.','[kin] It takes a nail, does it? I’ve a brother. How big was the nail?']},
 {id:'letters',good:1,when:(f,d)=>d('letters'),by:['phaidimos','phanion','eutychos'],tell:'had {a stone|a poem|a temple} set up for {a rower|a general|himself} by the road, with {only the name on it|gold letters}',
  say:['There’s a new stone by the road. Just a name. I stood there for longer than at the ones with the horses.','Eutychos sits a bit farther along, these days. As if he’d made room. I hear that it was you.']},
 {id:'token',good:1,when:(f,d)=>d('token'),by:['skylax','philokles','euktemon'],tell:'found {an old juror’s token|an old juror|a purse} {by the fountain|in a fish}',
  say:['Old Euktemon helped to let somebody off last week. He listened right to the end. It frightened the prosecutor.','[kin] I hear that you find things. I’ve lost a brother-in-law. No, leave him.']},
 {id:'school',good:1,when:(f,d)=>d('school'),by:['antiphanes','melinna','euktemon'],tell:'{found|beat|adopted} a boy who {wouldn’t go to school|could read better than his teacher}',
  say:['He reads us our letters, that boy, before it’s light. And then he runs off to learn his letters. I ask you.','They say that you quoted the law at a schoolmaster. How did it feel?']},
 {id:'race',good:1,when:(f,d)=>d('race'),by:['nausimache','kephisias','phainippos'],tell:'taught {the gardener’s girl|a horse|the whole of Agryle} to run, and she {won|bit him}',
  say:['Autolyke’s told the whole river that you count slowly. She’s very fond of you.','Did you see her come round that tree? I dropped a melon.']},
 {id:'hides',good:1,when:(f,d)=>d('hides'),by:['rhode','kephisias','androkles'],tell:'read {the law|a love letter} to {a tanner and a washerwoman|the river}, and now they’ve {changed places|got married}',
  say:['The river smells of river. I’d forgotten. It’s not even very nice, but it’s ours.','Rhode said good day to the tanner. In the middle of the path. He’s had a shave.']},
 {id:'savings',good:1,when:(f,d)=>d('savings'),by:['bithys','chrysilla','batrachos'],tell:'carried {a hundred and fifty drachmas|an empty jar|a man} to the Piraeus for {a slave|a priest}, and {every one arrived|kept half}',
  say:['[slave,metic] A hundred and fifty drachmas, on foot, through the Piraeus, and it all got there. There are some of us who know about that. That’s all. Good day.','Getas went past here yesterday. Walking. With nothing in his hands. He didn’t know what to do with them.']},
 {id:'rumour',good:1,when:(f,d)=>d('rumour'),by:['chrysilla','opsigonos','skylax'],tell:'came back from {the dead|Samos|the barber’s} and {asked everybody who had told them|haunted a fishmonger}',
  say:['May I? Only the arm. Yes. Warm.','So you’re the live one. I’m sorry about the other. Red hair, they say, and a girl at Sounion.','You’re dead, I hear! No? Then it’s somebody else’s soup, this.']},
 // What the small matters of the neighbours leave behind comes from their own entries.
 ...neighbours.filter(n=>n.matter).map(n=>({id:'nb:'+n.id,good:1,own:n.id,when:()=>false,by:[n.id,...(n.matter.to?[n.matter.to]:[])],tell:n.matter.tell,say:[]})),
 {id:'late',good:-1,when:()=>false,by:['chrysilla','philokles','krates'],tell:'{owes money|owes a fortune|has run away}, and {the old and new day has gone by|he’s laughing about it}',
  say:['You’re one of those who are in the back lanes on the last of the month. I’m not saying anything. I know them because I’m in them too.','I hear that somebody’s waiting for his money. Are you well otherwise?','They’ve put the price up for you, at the stall. I heard her say it to the scales.']},
 {id:'herm',good:1,when:()=>false,by:[],tell:'left {figs|a whole goat|a sandal} for the herm at the corner, and {told nobody|ate them himself}',
  say:['There was something at the foot of our herm this morning. A child found it, and says thank you to Hermes. I say it to you.','You’re the one who leaves things for the herm. He never says a word about it, does he? I thought that somebody should.']},
 {id:'yard',good:-1,when:()=>false,by:[],tell:'came over {somebody’s wall|the city wall|a roof}, and {stood in the yard|ate the hen|frightened a baby}',
  say:['We’ve got doors in this street. I only mention it. They’re the flat things.','I’ve put a pot on top of my wall. It isn’t against you. It’s against anybody who does what you do.','You came over a wall, they say. With your legs, I’m not surprised. But the women of the house, man.']},
 {id:'yard-mended',good:0,when:()=>false,by:[],tell:'came over {somebody’s wall|a roof}, and {went back and said that he was sorry|went back for his sandal}',
  say:['[kin] You went back and said that you were sorry about that wall. My brother’s been coming over ours for ten years.']},
 {id:'shoves',good:-1,when:()=>false,by:[],tell:'walks {into people|through people|over children}, and {doesn’t turn round|laughs|asks an obol for it}',
  say:['I’ll step aside, if it’s all the same to you. I’ve heard how you come down a street.','You’re the one who walks into people. My cousin showed me. The place is quite green.','There’s a wall on this side, and there’s you. I’ll take the wall.']},
];
export const deedOf=new Map(deeds.map(d=>[d.id,d]));
/** Every deed that has come about and is not on his record yet. */
export function fresh(flags,done,have){return deeds.filter(d=>!have.has(d.id)&&d.when(flags,done))}
/** The slots of a telling: arrays of what a word may turn into. */
export const slots=tell=>[...tell.matchAll(/\{([^}]*)\}/g)].map(m=>m[1].split('|'));
/** A telling with these variants, one figure for each slot: '010'. */
export function telling(deed,v=''){let i=0;return deed.tell.replace(/\{([^}]*)\}/g,(_,s)=>{const w=s.split('|');return w[(+v[i++]||0)%w.length]})}
/** Has it still got everything as it was? */
export const plainly=v=>!/[1-9]/.test(v??'');
