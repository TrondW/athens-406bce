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
  {id:'euporos',who:'Grain measurer',at:[-6964,3281],r:170,hours:[6,18],sex:'men',lines:['Two up, one here. Two up, one here. If I lose the count, you’ll eat it.','Two up. No, talk to somebody else. One here.'],after5:'Two up, one here. They can vote what they like. Two up, one here.',note:'The grain man counts out loud. Nobody dares to say good morning.',
    fact:['known','Of every cargo of grain landed at the Emporion, two thirds had to go up to the city.','Aristotle, Constitution of the Athenians 51, some 80 years later']},
  {id:'phile',who:'Net-mender',at:[-6661,3850],r:150,hours:[5,19],sex:'women',lines:['That’s the one with the cracked keel. You hear it on the slip before you see it.','Leave that end of the line. It’s kept for somebody.'],after5:'I still keep the end of the line. I’ve stopped saying for whom.',note:'Phile keeps a place on the line for her brother.'},
  {id:'skythes',who:'Shipwright',at:[-6661,3850],r:190,hours:[6,18],sex:'men',lines:['The hull forgives. The oar port doesn’t. You all rub the same place on your arm.','Fourth from the bow, were you? I can see it from here.'],note:'I looked at my arm. He is right about the place.'},
  {id:'kallistrate',who:'Woman by the huts',at:[-3761,1597],r:420,hours:[6,20],sex:'women',lines:['Seven years. I still call it for now.','Onions. In half a jar. They don’t know that it isn’t a field.'],note:'Kallistrate has onions. She says that is not living here.',
    fact:['known','The fort at Dekeleia had kept country people from their farms since spring 413.','Thucydides 7.19, 7.27']},
  {id:'carter',who:'Carter',at:[-1190,418],r:260,hours:[5,19],sex:'men',lines:['Up, the pair of you. I named them after two archons. They’ve never forgiven me.','Uphill I walk as well. That’s the agreement.'],note:'Two oxen, named after two archons. Neither wanted to go uphill.'},
  // ---- Kerameikos and the gates ----
  {id:'smikros',who:'Potter’s boy',at:[-700,-845],r:110,hours:[7,18],sex:'men',age:'youth',lines:['I do the eyes first. Then I’m not alone while I do the rest.','That one looks at me. I made him, and he looks at me.'],note:'Smikros paints the eyes first. For company.'},
  {id:'wreaths',who:'Wreath-maker',at:[-790,-880],r:95,hours:[7,18],sex:'women',lines:['Business is good. Don’t congratulate me.','Three this morning. The third wanted the small size.'],after5:'Six more, for the generals’ people. They came after dark, and paid at once.',note:'The wreath-maker sells well this year. She hates it.'},
  {id:'archer',who:'Archer at the gate',at:[-678,-781],r:48,hours:[5,22],sex:'men',lines:['I may lay hands on a citizen. I may not marry. Go through, please.','I told him my name. He said, yes, but what do we call you?'],note:'The archer said his name slowly. I shall learn it.',
    fact:['likely','The city’s archers were public slaves, called Skythians. Whether all of them were is argued.','Aristophanes, Acharnians 54, Lysistrata 433–462, Thesmophoriazousai 1001–1225']},
  {id:'lampon',who:'Dung collector',at:[-725,-732],r:75,hours:[4,9],sex:'men',lines:['Ten stadia from the wall before I may tip it. I’ve paced it. It’s eleven, if you go honestly.','Mind your cloak. No, the other side. Too late.'],note:'Ten stadia out with the dung. Eleven, if you go honestly.',
    fact:['known','Officials saw to it that no dung collector tipped his load within ten stadia of the wall.','Aristotle, Constitution of the Athenians 50, some 80 years later']},
  // ---- Agora ----
  {id:'opora',who:'Fig-seller',at:[-318,-425],r:80,hours:[7,16],sex:'women',lines:['From Aigina! They were from Aigina when I was a girl, and so was I.','Feel it. Not that one.'],note:'The figs are not from Aigina. They are good.'},
  {id:'thratta',who:'Fishmonger',at:[-318,-425],r:90,hours:[7,15],sex:'women',lines:['He isn’t dead. He fainted. I’m bringing him round.','Who says I sprinkle them? It’s raining. A little. On them.'],note:'A fish had fainted. She was bringing him round.'},
  {id:'diokles',who:'Market officer',at:[-306,-310],r:70,hours:[7,16],sex:'men',lines:['Good morning. May I see your other weight? The one under your foot.','Thank you. I never forget a face. Yours was lighter last week.'],note:'He asked so politely for the other weight.',
    fact:['known','Officers drawn by lot checked weights and measures in the market.','Aristotle, Constitution of the Athenians 51, some 80 years later']},
  {id:'pasias',who:'Banker’s clerk',at:[-350,-480],r:55,hours:[8,16],sex:'men',lines:['Listen. That one is lying.','Copper, with a silver coat on. It’s been a year for coats.'],note:'A coin that lies has a duller voice.',
    fact:['debated','At the end of the war Athens is thought to have struck bronze coins with a skin of silver. The date and the coins meant are argued.','Aristophanes, Frogs 718–737; J. H. Kroll, GRBS 17 (1976), against A. Giovannini, GRBS 16 (1975)']},
  {id:'euthias',who:'Juror',at:[-229,-436],r:60,hours:[6,17],sex:'men',age:'elder',lines:['If they settle out of court, there goes my supper.','Three obols. And you get to sit down.'],after5:'The whole hill for a jury, and they paid us nothing for it.',note:'An old man afraid that two others would make peace.',
    fact:['known','A juror was paid three obols for a day in court.','Aristophanes, Knights 51, 255; Wasps 609']},
  {id:'fountain',who:'Woman with a jar',at:[-262,-299],r:34,hours:[5,20],sex:'women',lines:['It’s heavier when they’re polite.','Yes, sir. No, sir. I’m free, sir, but don’t stop on my account.'],note:'She does not correct people any more. It takes too long.'},
  {id:'cobbler',who:'The cobbler’s neighbour',at:[-397.6,-351.9],r:32,hours:[7,18],sex:'men',lines:['Him? He’s out. He’s always talking to that one with the bare feet. It’s very bad for a cobbler.','If it’s about the sandals, they’re under the bench. They’ve been under the bench since the feast.'],after4:'They say that the one with the bare feet stayed sitting. Well. He’s had practice at not listening.',note:'The cobbler’s best friend goes barefoot.',
    fact:['known','A house built against the Agora’s boundary stone held hobnails, bone eyelets and a cup foot marked “Simon’s”. That he is the shoemaker Simon who knew Sokrates is a guess.','Agora P 22998; D. B. Thompson, Archaeology 13 (1960); Diogenes Laertios 2.122']},
  // ---- the hill ----
  {id:'lysimache',who:'Priestess',at:[-22.8,-58],r:30,hours:[7,18],sex:'women',age:'elder',lines:['You’re standing in her light.','Salt. On your hands. It doesn’t come off the bronze either.'],note:'She saw the salt before she saw me.',
    fact:['likely','Lysimache, daughter of Drakontides, served Athena for sixty-four years. That she was already priestess in 406 is likely, not certain.','Pliny, Natural History 34.76; statue base IG II² 3453']},
  {id:'carver',who:'Stone-carver',at:[-7.5,-57],r:20,hours:[7,17],sex:'men',lines:['One flute a week. At night I dream that somebody is fluting me.','Don’t touch it. Everybody touches it.'],note:'He cuts one flute a week, and dreams the others.',
    fact:['known','The accounts of the Erechtheion list the men who fluted its columns, and what each was paid.','IG I³ 476, accounts of 408/7 BCE']},
  {id:'xanthe',who:'Temple cleaner',at:[-150,-22],r:42,hours:[6,18],sex:'women',lines:['I have orders about the swallows. I’ll carry them out in autumn, when they’ve gone.','Mind the step. No, that’s swallow.'],after4:'They’ve gone, so I’ve cleared the nests. As ordered.',note:'Xanthe will turn out the swallows. After they have left.'},
  // ---- houses and streets ----
  {id:'melitta',who:'Midwife',at:[-620,-420],r:190,hours:[5,23],sex:'women',lines:['Two last night. Both boys. Somebody told the gods that we were short.','I’m not asleep. I’m listening.'],after5:'A girl. The father said, better luck next time. I said, whose?',note:'Two boys in one night. She slept while she told me.'},
  {id:'philon',who:'Schoolmaster',at:[-470,-560],r:120,hours:[6,17],sex:'men',age:'elder',lines:['Again. From the ships. And louder, I’ve forgotten how it goes on.','An obol for whoever knows the next line. Not you, you’re paid already.'],note:'The master pays the boys for the lines he has forgotten.'},
  {id:'dog',who:'Man with a dog',at:[-720,-560],r:150,hours:[6,21],sex:'men',lines:['He doesn’t do this. He never does this. He bites everybody. Sit!','Three cubits of wood on his neck, by law, and look at him. Wagging it.'],note:'A dog that bites everybody put his head on my foot.',
    fact:['known','By a law of Solon’s, the owner of a dog that had bitten somebody had to give it up tied to a piece of wood three cubits long.','Plutarch, Solon 24']},
  // ---- outside the walls ----
  {id:'sosikles',who:'Old man with a stick',at:[-1040,-1008],r:130,hours:[6,18],sex:'men',age:'elder',lines:['That one the enemy cut down twice. It takes no notice.','You too. Yes. Still here. Good.'],note:'He says good morning to stumps.',
    fact:['known','The goddess’s olives were inspected every month.','Lysias 7.25, about 395 BCE']},
  {id:'myrrhine',who:'Bee-keeper',at:[700,-60],r:120,hours:[6,18],sex:'women',lines:['Quietly. They don’t mind you. They mind loud.','Three hundred feet from the next man’s hives. I counted, and then he counted.'],note:'She whispers near the bees. It is only because they sting.',
    fact:['known','Whoever set up beehives had to keep three hundred feet from another man’s.','Plutarch, Solon 23']},
];

// Small meetings: one line, anywhere in the streets, seldom. crowd: how many
// people must be about; act: not before this act of the story.
export const small=[
  {id:'sue',sex:'men',lines:['Can a man who rowed take his old master to court? You. What do you say?']},
  {id:'fingers',sex:'women',lines:['She’s counted your fingers. Now she’s counting hers. It comes out the same.']},
  {id:'greeting',sex:'men',age:'elder',lines:['Nikias! You look well! No? Forgive me. You look well all the same.']},
  {id:'stroke',crowd:4,hours:[6,20],say:'Somebody is humming the stroke. Four strangers in the street fall into step.'},
  {id:'lamp',hours:[20,24],say:'Behind a shutter a voice is counting coins. It gets to nine, and starts again.'},
  {id:'names',sex:'women',hours:[7,19],act:3,lines:['Mine isn’t on any list. I asked at the Tholos. They said, that’s good. Is it good?']},
];
