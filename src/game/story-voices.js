// Voices of the street: what people say as Lykos goes by. After the lead's
// brief (briefs/VOICES.md). Every word is ours; nothing is quoted.
//
// voice: at [x,z] and r (or none: anywhere in the streets), hours [from, to],
// sex and age of the one who says it, lines (heard in this order), after4 and
// after5: what the same person says once, after the fourth or the fifth act. note: what Lykos
// writes down, never more than twelve words. fact: [mark, words, source] for
// the Journal; mark is known, likely or debated. Without one it is invented.
export const voices=[
  // ---- harbour and Long Walls ----
  {id:'euporos',who:'Grain measurer',at:[-6964,3281],r:170,hours:[6,18],sex:'men',lines:['Two sacks up to the city, one stays here. Two up, one here. Don’t talk to me, if I lose count it’s your bread!','Two up … no, ask somebody else, I’m counting. One here.'],after5:'Two up, one here. They can vote for what they like on their hill. Two up, one here.',note:'The grain man counts out loud. Nobody dares to say good morning.',
    fact:['known','Of every cargo of grain landed at the Emporion, two thirds had to go up to the city.','Aristotle, Constitution of the Athenians 51, some 80 years later']},
  {id:'phile',who:'Net-mender',at:[-6661,3850],r:150,hours:[5,19],sex:'women',lines:['That’s the ship with the cracked keel coming up. You can hear her on the slip before you see her.','Don’t hang anything at that end of the line, please. That’s my brother’s end. He’ll want it when he’s back.'],after5:'I still keep that end of the line free. I’ve stopped telling people who it’s for.',note:'Phile keeps a place on the line for her brother.'},
  {id:'skythes',who:'Shipwright',at:[-6661,3850],r:190,hours:[6,18],sex:'men',lines:['You’ve been rowing. You’ve all got the same sore place on the arm, where it rubs on the oar port.','Middle bench, were you? Left side. I can tell from here.'],note:'Lykos looked at his arm. The man is right about the place.'},
  {id:'kallistrate',who:'Woman by the huts',at:[-3761,1597],r:420,hours:[6,20],sex:'women',lines:['We’ve been in this hut since the Spartans came, and I still tell people it’s only for now.','Look at my onions! That’s half a storage jar they’re growing in. They think it’s a field.'],note:'Kallistrate has onions. She says that is not living here.',
    fact:['known','The fort at Dekeleia had kept country people from their farms since spring 413.','Thucydides 7.19, 7.27']},
  {id:'carter',who:'Carter',at:[-1190,418],r:260,hours:[5,19],sex:'men',lines:['Up, the pair of you! I named them after two archons, and they’ve never forgiven me.','When it’s uphill I get down and walk as well. They won’t do it otherwise.'],note:'Two oxen, named after two archons. Neither wanted to go uphill.'},
  // ---- Kerameikos and the gates ----
  {id:'smikros',who:'Potter’s boy',at:[-700,-845],r:110,hours:[7,18],sex:'men',age:'youth',lines:['I always paint the eyes first. Then I’m not on my own while I do the rest.','That one keeps looking at me. I made him, and he looks at me like that!'],note:'Smikros paints the eyes first. For company.'},
  {id:'wreaths',who:'Wreath-maker',at:[-790,-880],r:95,hours:[7,18],sex:'women',lines:['Yes, thank you, I’m selling plenty of wreaths. Please don’t congratulate me.','That’s three this morning, all for graves. The last one wanted the small size.'],after5:'Six more, for the generals’ families. They came after dark, and they paid at once.',note:'The wreath-maker sells well this year. She hates it.'},
  {id:'archer',who:'Archer at the gate',at:[-678,-781],r:48,hours:[5,22],sex:'men',lines:['I’m allowed to arrest a citizen, but I’m not allowed to marry one. Go through, please.','I told him my name. He said, yes, yes, but what do we call you?'],note:'The archer said his name slowly, twice.',
    fact:['likely','The city’s archers were public slaves, called Skythians. Whether all of them were is argued.','Aristophanes, Acharnians 54, Lysistrata 433–462, Thesmophoriazousai 1001–1225']},
  {id:'lampon',who:'Dung collector',at:[-725,-732],r:75,hours:[4,9],sex:'men',lines:['Ten stades from the wall before I’m allowed to tip this! I’ve paced it out. It’s eleven, if you’re honest.','Mind your cloak! No, the other side. Too late. Sorry.'],note:'Ten stades out with the dung. Eleven, if you go honestly.',
    fact:['known','Officials saw to it that no dung collector tipped his load within ten stades of the wall.','Aristotle, Constitution of the Athenians 50, some 80 years later']},
  // ---- Agora ----
  {id:'opora',who:'Fig-seller',at:[-318,-425],r:80,hours:[7,16],sex:'women',lines:['Figs from Aigina! All my figs are from Aigina! They’ve been from Aigina since I was a girl.','Go on, you can feel them, they’re ripe. Not that one.'],note:'The figs are not from Aigina. They are good.'},
  {id:'thratta',who:'Fishmonger',at:[-318,-425],r:90,hours:[7,15],sex:'women',lines:['What do you mean, dead? He’s fainted! I’m only bringing him round.','Who says I’ve been splashing them? That’s rain. It’s raining a bit, just here.'],note:'A fish had fainted. She was bringing him round.'},
  {id:'diokles',who:'Market officer',at:[-306,-310],r:70,hours:[7,16],sex:'men',lines:['Good morning. And now may I see your other weight? The one you’re standing on.','Thank you. I remember this one. It was a good deal lighter last week.'],note:'He asked so politely for the other weight.',
    fact:['known','Officers drawn by lot checked weights and measures in the market.','Aristotle, Constitution of the Athenians 51, some 80 years later']},
  {id:'pasias',who:'Banker’s clerk',at:[-350,-480],r:55,hours:[8,16],sex:'men',lines:['Drop it on the slab and listen. Now this one. Hear that? It’s lying.','It’s copper with a coat of silver on. I’ve had seven of them since the feast.'],note:'A coin that lies has a duller voice.',
    fact:['debated','At the end of the war Athens is thought to have struck bronze coins with a skin of silver. The date and the coins meant are argued.','Aristophanes, Frogs 718–737; J. H. Kroll, GRBS 17 (1976), against A. Giovannini, GRBS 16 (1975)']},
  {id:'euthias',who:'Juror',at:[-229,-436],r:60,hours:[6,17],sex:'men',age:'elder',lines:['They’re over there making it up between them! If they settle out of court, there goes my supper.','You get three obols, and you’re sitting down all day. I can’t think why everybody doesn’t do it.'],after5:'They had the whole hill for a jury, that day, and nobody got paid for it!',note:'An old man afraid that two others would make peace.',
    fact:['known','A juror was paid three obols for a day in court.','Aristophanes, Knights 51, 255; Wasps 609']},
  {id:'fountain',who:'Woman with a jar',at:[-262,-299],r:34,hours:[5,20],sex:'women',lines:['That’s my fifth jar today. I don’t know what they do with it. I think they must be washing the walls.','Yes, sir. No, sir. I’m nobody’s slave, sir, but don’t let that stop you.'],note:'She does not correct people any more. It takes too long.'},
  {id:'cobbler',who:'The cobbler’s neighbour',at:[-397.6,-351.9],r:32,hours:[7,18],sex:'men',lines:['The cobbler’s out. He’s talking to that man with the bare feet again. What does a cobbler want with a friend like that?','If you’ve come about your sandals, they’re under his bench. They’ve been under that bench since the feast.'],after4:'They say the barefoot one stayed sitting, with the whole hill shouting at him. I’m not surprised. He never listens to me either.',note:'The cobbler’s best friend goes barefoot.',
    fact:['known','A house built against the Agora’s boundary stone held hobnails, bone eyelets and a cup foot marked “Simon’s”. That he is the shoemaker Simon who knew Sokrates is a guess.','D. B. Thompson, Hesperia 23 (1954); Diogenes Laertios 2.122']},
  // ---- the hill ----
  {id:'lysimache',who:'Priestess',at:[-22.8,-58],r:30,hours:[7,18],sex:'women',age:'elder',lines:['Would you move over? You’re standing in the goddess’s light.','Don’t touch the bronze, please. You’ve got salt on your hands, and it doesn’t come off.'],note:'She saw the salt before she saw him.',
    fact:['likely','Lysimache, daughter of Drakontides, served Athena for sixty-four years. That she was already priestess in 406 is likely, not certain.','Pliny, Natural History 34.76; statue base IG II² 3453']},
  {id:'carver',who:'Stone-carver',at:[-7.5,-57],r:20,hours:[7,17],sex:'men',lines:['One flute a week, that’s all anybody can do. And then at night I dream somebody’s fluting me.','Please don’t touch it. Everybody touches it.'],note:'He cuts one flute a week, and dreams the others.',
    fact:['known','The accounts of the Erechtheion list the men who fluted its columns, and what each was paid.','IG I³ 476, accounts of 408/7 BCE']},
  {id:'xanthe',who:'Temple cleaner',at:[-150,-22],r:42,hours:[6,18],sex:'women',lines:['They want me to get rid of the swallows. I’ve said I’ll do it in autumn. By autumn they’ve gone anyway.','Mind that step! No, that isn’t plaster. That’s swallow.'],after4:'The swallows have flown, so I’ve cleared out the nests. Just as I was told to.',note:'Xanthe will turn out the swallows. After they have left.'},
  // ---- houses and streets ----
  {id:'melitta',who:'Midwife',at:[-620,-420],r:190,hours:[5,23],sex:'women',lines:['Two babies last night, and both of them boys. Somebody must have told the gods we’re short.','I’m not asleep. I’m listening for the next one.'],after5:'It was a girl. The father says to me, better luck next time! I said, whose luck?',note:'Two boys in one night. She slept while she told it.'},
  {id:'philon',who:'Schoolmaster',at:[-470,-560],r:120,hours:[6,17],sex:'men',age:'elder',lines:['Again, boys! From the ships! And louder, because I’ve forgotten how it goes on.','There’s an obol for anybody who knows the next line. Not you, you’ve had yours.'],note:'The master pays the boys for the lines he has forgotten.'},
  {id:'dog',who:'Man with a dog',at:[-720,-560],r:150,hours:[6,21],sex:'men',lines:['He doesn’t do this. He never does this! He bites everybody. Sit! He likes you.','See that great lump of wood round his neck? That’s because he bites. And look at him. He’s wagging it.'],note:'A dog that bites everybody put his head on Lykos’ foot.',
    fact:['known','By a law of Solon’s, the owner of a dog that had bitten somebody had to give it up tied to a piece of wood three cubits long.','Plutarch, Solon 24']},
  // ---- outside the walls ----
  {id:'sosikles',who:'Old man with a stick',at:[-1040,-1008],r:130,hours:[6,18],sex:'men',age:'elder',lines:['The enemy’s cut that olive down twice, and up it comes again. It takes no notice of them.','Good morning. And good morning to you. Still here? Good. No, not you, young man. The tree.'],note:'He says good morning to stumps.',
    fact:['known','The goddess’s olives were inspected every month.','Lysias 7.25, about 395 BCE']},
  {id:'myrrhine',who:'Bee-keeper',at:[700,-60],r:120,hours:[6,18],sex:'women',lines:['Quietly, please. It isn’t you they mind. They mind loud.','The next man says my hives are too close to his. I went and measured it, and then he came and measured it.'],note:'She whispers near the bees. It is only because they sting.',
    fact:['known','Whoever set up beehives had to keep three hundred feet from another man’s.','Plutarch, Solon 23']},
];

// Small meetings: one line, anywhere in the streets, seldom. crowd: how many
// people must be about; act: not before this act of the story.
export const small=[
  {id:'sue',sex:'men',lines:['You, you look as if you rowed! Settle something for us. Can a man they’ve freed take his old master to court?']},
  {id:'fingers',sex:'women',lines:['Don’t mind her, she’s learning to count. First your fingers and then hers. She can’t get over it, it’s the same.']},
  {id:'greeting',sex:'men',age:'elder',lines:['Nikias! How well you look! Oh. You aren’t Nikias. Well, you look well all the same.']},
  {id:'stroke',crowd:4,hours:[6,20],say:'Somebody is humming the stroke. Four strangers in the street fall into step.'},
  {id:'lamp',hours:[20,24],say:'Behind a shutter a voice is counting coins. It gets to nine, and starts again.'},
  {id:'names',sex:'women',hours:[7,19],act:3,lines:['My husband isn’t on any of their lists. I went and asked at the Round House, and they said that’s good. Is that good?']},
];
