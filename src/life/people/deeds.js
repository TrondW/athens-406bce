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
  say:['[kin] You told the women at Zea how it was, didn’t you? My cousin was one of them. She slept that night. Thank you.','I was at Zea when you told them. The rest of us were all looking at the ropes.','You could have told them it was quick. People always say that. I’m glad you didn’t.']},
 {id:'zea-silent',good:0,when:f=>f.zea==='silent',by:['eutychos','phanion'],tell:'{said nothing|laughed} when {the women|a mother} at Zea asked him',
  say:['They asked you something at Zea, and you didn’t say a word. I don’t blame you. I wouldn’t have known what to say.','[kin] My aunt was at Zea that day. She says you couldn’t get a word out, poor man.']},
 {id:'sneer',good:1,when:f=>f.sneer==='spoke',by:['kleino','hagne','skylax'],tell:'{stood up for|shouted at|married} {a potter’s widow|a ribbon-seller} in front of everybody, when {a man|a general} sneered at her',
  say:['[husband] That was you, with Myrto and that horrible man! My wife’s been telling everybody.','You said it out loud! Her son rowed, you said. He’s been going round the other way ever since.','I was there, by the bier. I wanted to say something too. I just didn’t.']},
 {id:'sneer-still',good:-1,when:f=>f.sneer==='still',by:['kleino','hagne'],tell:'stood {by|behind a pillar}, and {said nothing|nodded}, when a man sneered at a potter’s widow',
  say:['You were there when he said that to Myrto, weren’t you? So was I. I didn’t open my mouth either.']},
 {id:'said-all',good:1,when:f=>f.said==='all',by:['stratokles','demeas','opsigonos'],tell:'stood up on the hill, and told {six thousand|sixty thousand|twelve} people {about the storm as well as the order|only about the storm|to go home}',
  say:['[voter] I heard you on the hill. You told them about the storm as well. That can’t have been easy.','[voter] You’re the one who said there was a storm. I voted the other way. I wish I hadn’t.','They’d have cheered you, if you’d left out the storm. Didn’t you know that?','[youth] My father was on the hill. He couldn’t hear a word, but he says you stood up very straight.']},
 {id:'said-charge',good:0,when:f=>f.said==='charge',by:['stratokles','demeas','opsigonos'],tell:'stood up on the hill, and said that {the generals had left them there|the gods had left them there}',
  say:['[voter] I heard you on the hill. I thought, he was in the water, he must know. So I put my hand up.','[voter] They cheered you, up there. You didn’t look very happy about it.']},
 {id:'said-silent',good:0,when:f=>f.said==='silent',by:['demeas','skylax'],tell:'sat on the hill, and {didn’t say a word|slept through it|hid his face}, while {a stranger|a man in a good cloak} told his story for him',
  say:['[voter] You were sitting in front of me on the hill. When that man told his story, you went red all over. Was it yours?','Somebody else told your story on the hill, I hear. And you just let him?']},
 {id:'goat',good:1,when:(f,d)=>d('goat'),by:['androkles','phainippos'],tell:'got {a goat|eleven goats|a wolf} out of the thorns for {a boy|a shepherd}, {and told nobody how the boy had lost her|and asked an obol for it}',
  say:['Did you get that goat out of the thorns? Look at your arms! You want to put something on that.','Eumelos has got all his goats back. He’s been going up and down the road telling everybody how many there are.']},
 {id:'wind',good:1,when:(f,d)=>d('wind'),by:['androkles','teukros'],tell:'winnowed {a widow’s|a rich man’s} barley, {for nothing|for half of it}',
  say:['You’ve still got chaff in your hair. You’ve been helping Phanostrate, haven’t you?','Phanostrate says you knew the wind was coming. How did you do that?']},
 {id:'well',good:1,when:(f,d)=>d('well'),by:['hagne','krates'],tell:'measured {a jar|a well|his neighbour} by the gardens, and {ended a quarrel|began a quarrel} with it',
  say:['So it was five and a half choes! They’d been quarrelling about that for years.','[kin] You’re the one who measures things, aren’t you? My cousin says my jug’s too small. No, leave it. I don’t want to know.']},
 {id:'vat',good:1,when:(f,d)=>d('vat'),by:['chaireas','kephisias'],tell:'trod {grapes|on a man’s foot|out a whole vineyard} for Euthykles, and {asked about the ship|drank most of it}',
  say:['Look at your feet! You’ve been treading grapes!','You asked Syros about his ship, I hear. He hasn’t stopped talking since. We didn’t know he could!']},
 {id:'stump',good:1,when:(f,d)=>d('stump'),by:['chaireas','polymnestos'],tell:'found {a stump|a treasure|a dead man} under a woodpile, that {belongs to the goddess|nobody was meant to see}',
  say:['You’re the one who found that olive stump, aren’t you? The warden won’t talk about anything else.','Is it true there’s a shoot on it? On that old stump? I walked past it for years.']},
 {id:'jar',good:1,when:(f,d)=>d('jar'),by:['euktemon','theano','kallisto'],tell:'carried a full {water jar|wine jar|bride} up the street for {Glyke|a slave|somebody’s wife}, {and didn’t spill it|and dropped it}',
  say:['You carried Glyke’s jar for her, right up the street! I’ve never seen a man do that.','[woman] Did your neck hurt? Mine always does.','[husband] My wife saw you with that jar. Now she wants me to do it.']},
 {id:'horse',good:1,when:(f,d)=>d('horse'),by:['demeas','timandra'],tell:'rode {a dead man’s|a stolen|a wooden} horse out at the Piraeus Gate and {fell off twice|jumped the wall}',
  say:['That was you on that horse! You fell off twice, didn’t you? But you got back on.','That’s Theodoros’s horse you rode. His father goes past the stable every evening. He never goes in.']},
 {id:'garlic',good:1,when:(f,d)=>d('garlic'),by:['daikrates','melinna','kleino'],tell:'carried {a basket of garlic|a spy|a pig} in at the big gate, {right past the informer|under his cloak}',
  say:['Phew! You’ve been carrying Kleino’s garlic!','You took it right past him! I was standing there. I didn’t dare breathe!','That informer’s gone to the other gate. What did you do to him?']},
 {id:'gutter',good:1,when:(f,d)=>d('gutter'),by:['hagne','krates','melinna'],tell:'got Krates and Hagne {to speak to each other|married|fined}, with {a nail|an axe}',
  say:['The potters’ lane’s dry! I’ve just walked up it in my good sandals!','Krates was whistling this morning. Krates! I went back to make sure it was him.','[kin] All that fuss about a gutter, and it only needed a nail? I’ll tell my brother.']},
 {id:'letters',good:1,when:(f,d)=>d('letters'),by:['phaidimos','phanion','eutychos'],tell:'had {a stone|a poem|a temple} set up for {a rower|a general|himself} by the road, with {only the name on it|gold letters}',
  say:['There’s a new stone out on the road, with just one name on it. Was that you?','Eutychos was down there today, by his brother’s stone. He told me you’d helped him.']},
 {id:'token',good:1,when:(f,d)=>d('token'),by:['skylax','philokles','euktemon'],tell:'found {an old juror’s token|an old juror|a purse} {by the fountain|in a fish}',
  say:['Old Euktemon’s got his token back! He came in here to tell us about it, and my soup went cold.','[kin] You’re good at finding things, aren’t you? I’ve lost a key. It’s about so long.']},
 {id:'school',good:1,when:(f,d)=>d('school'),by:['antiphanes','melinna','euktemon'],tell:'{found|beat|adopted} a boy who {wouldn’t go to school|could read better than his teacher}',
  say:['That boy’s gone back to school. He still reads us our letters first, before it gets light.','You told that schoolmaster what the law was, I hear! What did he say?']},
 {id:'race',good:1,when:(f,d)=>d('race'),by:['nausimache','kephisias','phainippos'],tell:'taught {the gardener’s girl|a horse|the whole of Agryle} to run, and she {won|bit him}',
  say:['Autolyke’s been telling everybody about you. She says you can’t count.','Did you see her run? She came round that tree so fast that I dropped a melon!']},
 {id:'hides',good:1,when:(f,d)=>d('hides'),by:['rhode','kephisias','androkles'],tell:'read {the law|a love letter} to {a tanner and a washerwoman|the river}, and now they’ve {changed places|got married}',
  say:['You can breathe again, down by the river! Was that you?','Rhode said good day to the tanner! I was standing right there!']},
 {id:'savings',good:1,when:(f,d)=>d('savings'),by:['bithys','chrysilla','batrachos'],tell:'carried {a hundred and fifty drachmas|an empty jar|a man} to the Piraeus for {a slave|a priest}, and {every one arrived|kept half}',
  say:['[slave,metic] A hundred and fifty drachmas, all the way to the Piraeus, and you brought him every one. We’ve heard about that.','Getas went past here yesterday with nothing to carry. He kept looking at his hands.']},
 {id:'rumour',good:1,when:(f,d)=>d('rumour'),by:['chrysilla','opsigonos','skylax'],tell:'came back from {the dead|Samos|the barber’s} and {asked everybody who had told them|haunted a fishmonger}',
  say:['You’re alive! They told me you were dead! Let me look at you.','I’m so sorry, I told three people you’d drowned. I’ll go and tell them you haven’t.','There were two of you on that list, is that right? And the other one’s dead? Poor man.']},
 // What the small matters of the neighbours leave behind comes from their own entries.
 ...neighbours.filter(n=>n.matter).map(n=>({id:'nb:'+n.id,good:1,own:n.id,when:()=>false,by:[n.id,...(n.matter.to?[n.matter.to]:[])],tell:n.matter.tell,say:[]})),
 {id:'late',good:-1,when:()=>false,by:['chrysilla','philokles','krates'],tell:'{owes money|owes a fortune|has run away}, and {the old and new day has gone by|he’s laughing about it}',
  say:['You’re late with that money, aren’t you? So am I. Good day.','Somebody was looking for you. It was about some money.','They’ve put their prices up for you, at the stall. I heard them say so.']},
 {id:'herm',good:1,when:()=>false,by:[],tell:'left {figs|a whole goat|a sandal} for the herm at the corner, and {told nobody|ate them himself}',
  say:['Somebody left something for our herm. Was that you? That was nice.','You’re the one who leaves things for the herm, aren’t you? My little niece found it.']},
 {id:'yard',good:-1,when:()=>false,by:[],tell:'came over {somebody’s wall|the city wall|a roof}, and {stood in the yard|ate the hen|frightened a baby}',
  say:['We’ve got doors in this street, you know.','I’ve put broken pots along the top of my wall. I thought I’d better tell you.','You came over a wall, I hear. You frightened those women half to death.']},
 {id:'yard-mended',good:0,when:()=>false,by:[],tell:'came over {somebody’s wall|a roof}, and {went back and said that he was sorry|went back for his sandal}',
  say:['[kin] You went back and said sorry about that wall. My brother never would.']},
 {id:'shoves',good:-1,when:()=>false,by:[],tell:'walks {into people|through people|over children}, and {doesn’t turn round|laughs|asks an obol for it}',
  say:['I’ll get out of your way. I’ve heard about you.','You’re the one who walks into people. My cousin’s got a bruise like a plum!','No, no, you go first. Please.']},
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
