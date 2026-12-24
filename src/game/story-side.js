// Six side tasks on the working life round the city: people, words, steps and
// what is attested. Plain data. Each has a person with a wish, a choice,
// something for the hands (story-work.js) and one true thing.
//
// Every person and every word here is invented. The facts are listed with
// their sources in `evidence`. Nothing is quoted from an ancient text or a
// translation.
const tunic={dress:'tunic'};
export const people={
  karion:{name:'Karion, goat boy',called:'the goat boy',who:{seed:1511,sex:'men',age:'youth',head:'B',...tunic,cloth:0x7a6a52,border:0x4c3f30,pattern:0,shod:false,tall:.93,wears:['strawHat']}},
  eumelos:{name:'Eumelos, shepherd',called:'the shepherd',who:{seed:1523,tall:0.96,sex:'men',age:'elder',head:'A',...tunic,cloth:0x8d8064,border:0x4c3420,shod:true,wears:['pilos']}},
  phanostrate:{name:'Phanostrate',called:'the woman by the floor',who:{seed:1537,tall:1.03,sex:'women',age:'adult',cloth:0x6e5a3c,border:0xd8cba6,cap:true}},
  hermaios:{name:'Hermaios, gardener',called:'the gardener',who:{seed:1549,tall:0.99,sex:'men',age:'elder',head:'C',...tunic,cloth:0x5f6f4f,border:0xcdbf9f,shod:false,wears:['strawHat']}},
  lysilla:{name:'Lysilla',called:'the woman with the jar',who:{seed:1553,sex:'women',age:'elder',cloth:0x7c3f30,border:0xe0cfa4,cap:true,tall:.95}},
  euthykles:{name:'Euthykles, vine-grower',called:'the master of the vineyard',who:{seed:1567,tall:1.01,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0xe0d6bd,border:0x5b2333,pattern:2,shod:true}},
  syros:{name:'Syros',called:'the man by the mats',who:{seed:1579,tall:0.97,sex:'men',age:'adult',head:'C',...tunic,cloth:0x6a4a44,border:0x4b343c,bare:true,shod:false}},
  sosikles:{name:'Sosikles, olive warden',called:'the old man with the stick',who:{seed:1583,tall:1.02,sex:'men',age:'elder',head:'B',dress:'himation',cloth:0xcfc6ae,border:0x3d5063,pattern:1,shod:true}},
  archippos:{name:'Archippos',called:'the man with the mattock',who:{seed:1597,tall:0.95,sex:'men',age:'adult',head:'B',...tunic,cloth:0x54392a,border:0x8c7653,pattern:0,bare:true,shod:false}},
  glyke:{name:'Glyke, water-carrier',called:'the woman on the step',who:{seed:1601,sex:'women',age:'adult',cloth:0x4f6275,border:0xd3b878,cap:true,tall:.97}},
  diogeiton:{name:'A man in a hurry',called:'the man in a hurry',who:{seed:1613,tall:1.04,sex:'men',age:'adult',head:'C',dress:'himation',cloth:0x7c2f3a,border:0xe4d4a8,pattern:3,shod:true}},
};
export const things={hydria:{name:'A water jar',text:'Glyke’s. Three handles: two to lift it, and one to pour.'}};

export const spots={
  karion:[628.5,-138.5],goat:[590.6,-103.4],eumelos:[688,-121],
  phanostrate:[704.4,-43.4],heap:[709.5,-46.3],
  hermaios:[-656.4,-648.6],lysilla:[-654.7,-650.2],well:[-658.4,-650.7],
  euthykles:[-1206.2,-391.6],vat:[-1202.1,-387.9],syros:[-1218.2,-368.8],
  sosikles:[-1047,-1023],oldTree:[-1059.3,-1051],stump:[-1031.5,-1003],archippos:[-1029.6,-1001.6],
  glyke:[-265.8,-302],jar:[-265,-302.9],diogeiton:[-271.2,-357.4],home:[-276.3,-398.2],set:[-275.4,-396.9],
};
const S=spots,side=true;
export const quests=[
 {id:'goat',side,title:'One short',tale:'Karion minds other people’s goats. One of them is missing.',steps:[
  {id:'seek',do:'find',thing:'goat',at:S.goat,prompt:'Kneel down to her',work:'Thorns',task:'Find the goat by her voice',where:'Stand still and listen. She complains.'},
  {id:'lead',do:'go',at:S.karion,r:5,lead:'goat',task:'Walk her back to Karion',where:'Walk. A goat does not come behind a man who runs.'},
  {id:'back',do:'talk',scene:'goat-back',at:S.karion,task:'Give Karion his goat',where:'He is standing where he was.'},
  {id:'count',do:'talk',scene:'goat-count',at:S.eumelos,task:'Speak to the shepherd',where:'By the sheep, on his stick, counting.',note:'One goat in the thorns, one boy on a hill. A cut fig twig makes milk stand still.'},
 ]},
 {id:'wind',side,title:'Waiting for the wind',tale:'Phanostrate has the whole crop on the floor, and nobody who hears the wind coming.',steps:[
  {id:'toss',do:'find',thing:'heap',at:S.heap,prompt:'Take the basket',work:'Winnow',task:'Winnow the barley',where:'On the round floor. The heap in the middle.'},
  {id:'share',do:'talk',scene:'wind-share',at:S.phanostrate,task:'Tell Phanostrate it is done',where:'She is at the edge of the floor.',note:'The straw moves first. Eighteen years he let her think it was a gift.'},
 ]},
 {id:'well',side,title:'Six choes',tale:'Two neighbours, one well, and a jar that is the wrong size.',steps:[
  {id:'draw',do:'find',thing:'sweep',at:S.well,prompt:'Take hold of the pole',work:'Draw',task:'Fill the jar and count',where:'At the garden well, with his measure.'},
  {id:'judge',do:'talk',scene:'well-judge',at:S.hermaios,task:'Say what it holds',where:'They are both waiting.',note:'Five and a half choes. They had both known it for years.'},
 ]},
 {id:'vat',side,title:'Three pairs of feet',tale:'Euthykles is one man short on the treading floor.',steps:[
  {id:'tread',do:'find',thing:'vat',at:S.vat,prompt:'Climb in and take the rope',work:'Tread',task:'Tread the grapes',where:'Up on the floor, where the two are already at it.'},
  {id:'mats',do:'talk',scene:'vat-mats',at:S.syros,task:'Look at the grapes on the mats',where:'Spread in the sun, beyond the jars. A man called Syros is turning them.'},
  {id:'word',do:'talk',scene:'vat-word',at:S.euthykles,task:'Tell Euthykles about the grapes',where:'By the treading floor.',note:'Three pairs of feet, two men. Nobody had asked the name of the ship.'},
 ]},
 {id:'stump',side,title:'A stump also counts',tale:'Sosikles counts the goddess’s olives every month. Today his knee says no.',steps:[
  {id:'one',do:'find',thing:'old-tree',at:S.oldTree,prompt:'Lay a hand on the trunk',task:'Find the first of her trees',where:'The widest trunk. You can see through it.'},
  {id:'two',do:'talk',scene:'stump-man',at:S.archippos,task:'Find the stump',where:'In the ploughed strip. Low. People fall over it.'},
  {id:'clear',do:'find',thing:'brush',at:S.stump,prompt:'Lift off the wood',work:'Clear',task:'Look under the wood',where:'The pile is on top of it.'},
  {id:'word',do:'talk',scene:'stump-word',at:S.archippos,task:'Speak to Archippos',where:'He has not moved.'},
  {id:'tell',do:'talk',scene:'stump-tell',at:S.sosikles,task:'Give Sosikles his count',where:'On the path, on his good leg.',note:'A shoot as long as a finger. The old man had seen the wood nine days ago.'},
 ]},
 {id:'jar',side,title:'Heavier when they are polite',tale:'Glyke has hurt her wrist, and the jar is full.',steps:[
  {id:'lift',do:'find',thing:'jar',at:S.jar,prompt:'Lift the jar',gives:'hydria',set:{jarLevel:1},task:'Lift Glyke’s jar',where:'On the step beside her.'},
  {id:'man',do:'talk',scene:'jar-man',at:S.diogeiton,hail:4.2,task:'Carry the jar home with Glyke',where:'Walk, and take the corners wide.'},
  {id:'door',do:'carry',item:'hydria',thing:'jar-door',at:S.set,prompt:'Set the jar down',takes:'hydria',task:'Carry the jar to her house',where:'On up the street, by the yard wall where it bends.'},
  {id:'thanks',do:'talk',scene:'jar-thanks',at:S.home,task:'Speak to Glyke',where:'By her yard wall.',note:'Glyke is free. She has stopped telling people.'},
 ]},
];
// Who asks. While the answer is no, the question can be heard again.
export const asks=[
  {side:'goat',who:'karion',scene:'goat-ask',flag:'goatJob'},{side:'wind',who:'phanostrate',scene:'wind-ask',flag:'windJob'},{side:'well',who:'hermaios',scene:'well-ask',flag:'wellJob'},
  {side:'vat',who:'euthykles',scene:'vat-ask',flag:'vatJob'},{side:'stump',who:'sosikles',scene:'stump-ask',flag:'stumpJob'},{side:'jar',who:'glyke',scene:'jar-ask',flag:'jarJob'},
];
// task: what he is needed for (side is the camera's word); at night he is only there while it runs.
// until: the last act in which his work is in season; a task already begun keeps him.
export const cast=[
  {id:'karion',task:'goat',at:S.karion,yaw:-.9,clip:'idle',act:2},{id:'eumelos',task:'goat',at:S.eumelos,yaw:.6,clip:'lean',things:['staff'],act:2},
  {id:'phanostrate',task:'wind',at:S.phanostrate,yaw:2.3,clip:'idle',act:2,until:3},
  {id:'hermaios',task:'well',at:S.hermaios,yaw:-.6,clip:'idle',act:2},{id:'lysilla',task:'well',at:S.lysilla,yaw:-1.9,clip:'idle',act:2},
  {id:'euthykles',task:'vat',at:S.euthykles,yaw:.8,clip:'idle',act:2,until:3},{id:'syros',task:'vat',at:S.syros,yaw:-.6,clip:'idle',act:2,until:3},
  {id:'sosikles',task:'stump',at:S.sosikles,yaw:.7,clip:'lean',things:['staff'],act:2},{id:'archippos',task:'stump',at:S.archippos,yaw:-1,clip:'idle',act:2},
  {id:'glyke',task:'jar',at:S.glyke,yaw:-.3,clip:'idle',act:2},{id:'glyke',task:'jar',at:S.glyke,roams:true,with:['jar','man','door']},
  {id:'glyke',task:'jar',at:S.home,yaw:-.2,clip:'idle',with:['jar','thanks','thanks'],after:'jar'},
  {id:'diogeiton',at:S.diogeiton,yaw:.2,clip:'idle',with:['jar','lift','man']},
];

export const scenes={
  // ---- the pasture ----
  'goat-ask':{who:['karion','lykos'],beats:[
    ['karion','You haven’t seen a goat.',{feel:'afraid'}],['lykos','I’ve seen nothing but goats.'],
    ['karion','One that isn’t here. Brown, with a torn ear. She was there when the shade was on that stone.'],
    {pause:1.6,say:'The shade is a long way past the stone.'},
    {choose:'goatJob',options:[
      {say:'I’ll look for her. What does she answer to?',value:'look',then:[['karion','Nothing. She answers everything. Stand still, and you’ll hear her complain.']]},
      {say:'Have you told the shepherd?',value:'told',then:[['karion','He can count.'],['lykos','So that’s no.'],['karion','He thinks she’s on the far side. I can’t leave the rest of them to look.'],['lykos','I’ll look.'],['karion','Stand still, and you’ll hear her complain.']]},
      {say:'Not now.',value:'no',then:[['karion','No. Well. If you hear something complaining, that’s her.']]},
    ]},
    {if:{goatJob:['look','told']},then:[['karion','And walk her back. If you run, she’ll stop and watch you.']]},
  ]},
  'goat-back':{who:['karion','lykos'],beats:[
    {pause:2.2,say:'He looks at the ear, then at each leg, then at the ear again.'},
    ['karion','Where?'],['lykos','In the thorns under the slope. By the horns.'],['karion','She goes for the green bit in the middle. Every time.'],
    ['lykos','How long were you asleep?'],['karion','I didn’t say asleep.'],{pause:1.4},
    ['karion','I went up to the top. Only to look. On a clear morning you can see the smoke from the fort at Dekeleia.',{feel:'sad'}],
    ['lykos','How far is it?'],['karion','A hundred and twenty stadia. They all told me that before they walked it. The one who had this work before me. The one with the oxen.'],
    {choose:'goatWord',options:[
      {say:'What did it look like?',value:'ask',then:[['karion','Smoke.'],['karion','Like anybody’s smoke.']]},
      {say:'I used to look at the harbour like that.',value:'own',then:[['karion','And?'],['lykos','And then they needed men to row.'],['karion','Nobody’s asked me if I can row.'],['lykos','Can you swim?'],['karion','No.'],['lykos','They won’t ask you that either.']]},
      {say:'(Scratch the goat between the horns.)',value:'silent',then:[{pause:2.2,say:'The goat leans on his knee. She weighs more than she looks.'}]},
    ]},
    ['karion','He’ll have counted by now. You don’t have to come.'],
  ]},
  'goat-count':{who:['eumelos','lykos'],beats:[
    ['eumelos','You’re the one who was in my thorns.'],['lykos','There was a goat in them.'],
    ['eumelos','I counted, and I was one short. I’ve counted again, and I’m not. Where was the boy?',{feel:'stern'}],
    {choose:'goatTold',options:[
      {say:'He’d fallen asleep. It’s a warm day.',value:'slept',then:[['eumelos','Asleep.'],{pause:1.4},['eumelos','Good. Asleep I can live with. The last one wasn’t asleep. He was looking at the road.',{feel:'tired'}]]},
      {say:'Up on the top, looking north.',value:'hill',then:[{pause:1.4},['eumelos','At the smoke. I’ve seen him.',{feel:'sad'}],['lykos','What will you do?'],['eumelos','Count. I stand here and count goats. Then I count him.']]},
      {say:'Ask him.',value:'ask',then:[['eumelos','I will. He’ll say that he was asleep, and I’ll say good.',{feel:'wry'}]]},
    ]},
    ['eumelos','I had two hundred head, the year they took Dekeleia. Then I had none. These belong to eleven men, and I walk behind them.'],
    ['eumelos','Here. Hold the bowl. It’s this morning’s milk. Stir it with that.'],['lykos','This is a twig.'],['eumelos','It’s a fig twig, and it’s bleeding. Stir.'],
    {pause:3.2,say:'He stirs. The milk draws itself together, slowly, and then it stands still.'},
    ['lykos','Is that all of it?'],['eumelos','That’s all of it. Then a basket, and patience. Take yesterday’s. It’s had both.',{feel:'warm'}],
  ]},
  // ---- the threshing floor ----
  'wind-ask':{who:['phanostrate','lykos'],beats:[
    ['phanostrate','You’re standing where the wind goes.'],['lykos','There isn’t any.'],['phanostrate','That’s what I’ve been telling it all day.',{feel:'tired'}],
    ['phanostrate','My husband did this part. He’d stop in the middle of a word and pick up the basket, and then it came. I never heard anything.'],
    ['lykos','Where is he now?'],['phanostrate','In the ships.'],{pause:1.8},['phanostrate','That’s what I say. It’s true. He went in the ships.',{feel:'sad'}],
    {choose:'windJob',options:[
      {say:'Give me the basket.',value:'yes',then:[['phanostrate','Throw when it blows. When it doesn’t, stand there and look foolish. If you throw at nothing, you get it all back in your hair.']]},
      {say:'What do I listen for?',value:'how',then:[['phanostrate','If I knew that, I’d be done by now. He looked at the edge of the floor. I thought that he was looking at the hill.']]},
      {say:'I can’t stay.',value:'no',then:[['phanostrate','No. Nor can the wind.']]},
    ]},
  ]},
  'wind-share':{who:['phanostrate','lykos'],beats:[
    {pause:2.4,say:'What is left is small and yellow. It makes a sound when she runs her hand through it.'},
    ['phanostrate','Six medimnoi. He’d have said seven.',{feel:'warm'}],
    ['phanostrate','Can you reckon? The goddess at Eleusis has her part. A sixth of a measure from every hundred. I can say it. I can’t do it with six.'],
    ['lykos','With six it’s half a choinix.'],['phanostrate','Show me. With your hands.'],{pause:2,say:'He shows her. It is what one man eats in half a day.'},
    ['phanostrate','He always gave that, and a handful over. He said you don’t measure for a goddess like a man selling figs.'],
    {choose:'windShare',options:[
      {say:'Give what’s asked. It’s enough.',value:'asked',then:[['phanostrate','What’s asked. Yes. Then nobody can say anything, up there or down here.']]},
      {say:'Give it, and the handful.',value:'more',then:[['phanostrate','For him.'],{pause:1.2},['phanostrate','Then it’s still him who gives it.',{feel:'warm'}]]},
      {say:'Keep it this year. You’ve a winter to get through.',value:'keep',then:[{pause:1.4},['phanostrate','I thought of that before you did.'],['phanostrate','Don’t tell anybody that there were two of us.',{feel:'wry'}]]},
    ]},
    ['phanostrate','How did you know when to throw?'],['lykos','The straw moves first. At the edge.'],['phanostrate','That’s all it was?'],['lykos','I think so.'],
    ['phanostrate','Eighteen years. And he let me think that it was a gift.',{feel:'warm'}],{pause:1.6},
  ]},
  // ---- the garden well ----
  'well-ask':{who:['hermaios','lysilla','lykos'],beats:[
    ['hermaios','You. Are you anybody’s cousin?'],['lykos','Nobody’s.'],['hermaios','Good. Then you can judge.'],['lysilla','He wants to measure my water.',{feel:'stern'}],
    ['hermaios','Six choes, twice a day. That’s what a neighbour can ask when his own well is dry. That jar isn’t six choes.'],
    ['lysilla','It was my mother’s jar. It has always been six.'],['hermaios','It has always been seven.'],
    {choose:'wellJob',options:[
      {say:'Then fill it, and count.',value:'yes',then:[['hermaios','With my measure.'],['lysilla','With his measure. He has a measure. He’s very proud of it.',{feel:'wry'}]]},
      {say:'How deep did you dig?',value:'deep',then:[['lysilla','Ten fathoms. With my son at the bottom of it holding a lamp. It was as dry at ten as it was at two.'],['hermaios','I’ve nothing against the hole. It’s the jar.'],['lykos','Then fill it, and count.']]},
      {say:'This isn’t mine to judge.',value:'no',then:[['lysilla','You see? He has sense.'],['hermaios','He has legs.']]},
    ]},
  ]},
  'well-judge':{who:['hermaios','lysilla','lykos'],beats:[
    {pause:2,say:'The sixth one ran over the rim and down the side. All three of them look at the wet ground.'},
    ['hermaios','Well?'],
    {choose:'wellSaid',options:[
      {say:'Five and a half. You owe her half a measure.',value:'less',then:[{pause:1.2},['hermaios','Twice a day.'],['lysilla','Since the winter.'],['hermaios','Then I owe her a pond.',{feel:'wry'}]]},
      {say:'Six. It’s six.',value:'six',then:[['lysilla','Six.'],{pause:1.2},['hermaios','I can see the ground, boy. It’s wet.'],['lykos','It’s six.'],['hermaios','Yes. All right. It’s six.',{feel:'wry'}]]},
      {say:'Why did you want it counted?',value:'why',then:[['hermaios','Because it’s my well.'],{pause:1.4},['hermaios','And because she stands there while I’m counting.',{feel:'warm'}]]},
    ]},
    ['lysilla','You could have said good health. As people do.'],['hermaios','Good health.'],['lysilla','It’s too late for that now. Say it tomorrow.',{feel:'warm'}],['hermaios','Tomorrow. Twice.'],{pause:1.6},
  ]},
  // ---- the vintage ----
  'vat-ask':{who:['euthykles','lykos'],beats:[
    ['euthykles','Are your feet clean?'],['lykos','They’ve been in the sea.'],['euthykles','Then they’re cleaner than anybody’s here.'],
    ['euthykles','There’s work for three in there, and I have two. The third was rowing. They haven’t said yet.'],['lykos','What ship?'],
    {pause:1.6},['euthykles','He told me. I said yes, yes. I was counting baskets.',{feel:'sad'}],
    {choose:'vatJob',options:[
      {say:'I’ll tread.',value:'yes',then:[['euthykles','Hold the rope, and go by the boy with the lyre. Not by the man next to you. He has no ear.']]},
      {say:'What does it pay?',value:'pay',then:[['euthykles','Two obols and your dinner. And you’ll smell of it till the next moon. Go by the boy with the lyre.']]},
      {say:'I’d only slip.',value:'no',then:[['euthykles','They all slip. That’s what the rope is for.']]},
    ]},
  ]},
  'vat-mats':{who:['syros','lykos'],beats:[
    ['syros','He’ll ask you about these.'],['lykos','Why me?'],['syros','Because you’ll have eaten one. I’ve turned them for a week. I’m not asked.',{feel:'wry'}],
    {pause:2.2,say:'He takes one from the mat. It is soft and warm, and the skin still bites.'},
    ['syros','Ten days in the sun, and ten nights. Then under a roof. Today is the seventh.'],['lykos','And if he treads them today?'],
    ['syros','Then we’re paid off tonight. If he waits, there’s three more days’ bread in it for six of us, and a better wine that none of us will drink.'],
  ]},
  'vat-word':{who:['euthykles','lykos'],beats:[
    ['euthykles','There’s a man at the harbour who’ll take jars tomorrow, if I have jars. You’ve eaten one. Are they ready?'],
    {choose:'vatSaid',options:[
      {say:'No. Three more days.',value:'wait',then:[['euthykles','Syros told you to say that.'],['lykos','The grape told me. Syros was only standing there.'],['euthykles','Three days, then. Let the man at the harbour drink somebody else’s.',{feel:'wry'}]]},
      {say:'They’re sweet enough.',value:'now',then:[['euthykles','Good. Then we’re done by dark.'],{pause:2,say:'Beyond the jars, Syros has stopped turning the grapes.'}]},
      {say:'Ask Syros. He’s trodden more than I’ve eaten.',value:'syros',then:[{pause:1.4},['euthykles','Eleven years I’ve had him, and I never asked him that.'],['lykos','What would he say?'],['euthykles','That’s what I’m telling you. I never asked.']]},
    ]},
    ['euthykles','Here. The first out of the tank. It isn’t wine yet. It doesn’t know what it is.'],['lykos','Somebody should pour a little out.'],['euthykles','For Dionysos. Yes.'],['lykos','And for the third man.'],
    {pause:2.6,say:'They pour a little out. The ground takes it at once.'},
  ]},
  // ---- the olives ----
  'stump-ask':{who:['sosikles','lykos'],beats:[
    ['sosikles','You have young knees. Can you count to three?'],['lykos','On a good day.'],
    ['sosikles','Two of the goddess’s trees and a stump. The Areopagos wants them counted once a month. I’ve done it for nineteen years, and today my knee says no.'],
    {choose:'stumpJob',options:[
      {say:'Two trees and a stump. I’ll go.',value:'yes',then:[]},
      {say:'Why count a stump?',value:'why',then:[['sosikles','Because it isn’t dead. The enemy cut that one down twice. It takes no notice.',{feel:'warm'}],['lykos','I’ll go.']]},
      {say:'I have somewhere to be.',value:'no',then:[['sosikles','So has the knee. It wants to be at home.']]},
    ]},
    {if:{stumpJob:['yes','why']},then:[['sosikles','The near tree is the wide one that you can see through. The far one I can count from here. The stump is in the ploughed strip.']]},
  ]},
  'stump-man':{who:['archippos','lykos'],beats:[
    ['archippos','It’s dead.',{feel:'stern'}],['lykos','I didn’t ask.'],['archippos','You were going to. It was dead when I rented the ground. It stands in the only strip where the plough can turn.'],
    ['lykos','There’s a law about it.'],['archippos','There’s exile about it, and the land sold. I know what there is. I’ve burned nothing. I’ve piled up some wood. A man can pile up wood.',{feel:'afraid'}],
    ['lykos','Let me look.'],
  ]},
  'stump-word':{who:['archippos','lykos'],beats:[
    ['archippos','That wasn’t there in spring.'],['lykos','Did you look, in spring?'],['archippos','No.'],{pause:1.4},['archippos','I have four children and one strip.',{feel:'sad'}],
    {choose:'stumpSaid',options:[
      {say:'Plough up to it, and lift the share. It’s two paces.',value:'help',then:[['archippos','Two paces. Every furrow.'],['lykos','Every furrow.'],['archippos','It’ll be as high as my knee before I’ve paid the rent.',{feel:'wry'}]]},
      {say:'I have to tell the old man what I saw.',value:'tell',then:[{pause:1.4},['archippos','Then tell him that the wood is off it. Tell him that part as well.']]},
      {say:'I was asked to count a stump. I’ve counted it.',value:'quiet',then:[{pause:1.2},['archippos','You’ve a strange way of counting.'],['archippos','Thank you.',{feel:'warm'}]]},
    ]},
    {pause:2,say:'Archippos stands in front of it, as if there were a wind.'},
  ]},
  'stump-tell':{who:['sosikles','lykos'],beats:[
    ['sosikles','Well?'],['lykos','One tree. And you’ve counted the other.'],['sosikles','And the stump?'],
    {if:{stumpSaid:'tell'},then:[['lykos','There was wood piled on it. The wood is gone. It has a shoot.'],['sosikles','Whose wood?'],{pause:1.2},['sosikles','No. If it’s gone, it was nobody’s.']]},
    {if:{stumpSaid:'help'},then:[['lykos','It has a shoot. He’ll plough round it.'],['sosikles','Will he. Did he think of that by himself?'],['lykos','Nearly.',{feel:'wry'}]]},
    {if:{stumpSaid:'quiet'},then:[['lykos','One stump. It has a shoot.'],['sosikles','And the wood on top of it?'],{pause:1.6}]},
    ['sosikles','It’s my knee that’s bad. My eyes are all right. I’ve been looking at that wood for nine days.'],
    ['sosikles','If I write it down, he’s gone by winter, and I have a stump and no neighbour. I wanted somebody else to walk past first.',{feel:'tired'}],
    ['lykos','The shoot is as long as a finger.'],['sosikles','They say that the one on the Rock put out a cubit in a day, after the Persians. This one is the same family. Slower.',{feel:'warm'}],
  ]},
  // ---- the fountain ----
  'jar-ask':{who:['glyke','lykos'],beats:[
    ['glyke','Not me. Help the jar up.'],['lykos','What happened to your hand?'],['glyke','The step happened. It’s wet. It’s a fountain.',{feel:'wry'}],
    {choose:'jarJob',options:[
      {say:'Where does it go?',value:'yes',then:[['glyke','Home. I’ll be behind you. Don’t run. People think that it’s the weight. It’s the slopping.']]},
      {say:'Is there nobody who can fetch it for you?',value:'who',then:[['glyke','There’s me. That’s everybody.'],['lykos','Where does it go?'],['glyke','Home. I’ll be behind you. And don’t run with it.']]},
      {say:'I can’t.',value:'no',then:[['glyke','No. It isn’t a thing that men can do. I’ve noticed that.']]},
    ]},
  ]},
  'jar-man':{who:['diogeiton','glyke','lykos'],beats:[
    ['diogeiton','You, girl. Is that from the fountain? Have him pour me a cup of it, I’m late. Whose are you?'],{pause:1.2},
    {choose:'jarSaid',options:[
      {say:'She’s nobody’s. She’s free.',value:'free',then:[['diogeiton','Then she should say so.'],['glyke','I’ve said so. It takes longer than carrying the jar.',{feel:'tired'}]]},
      {say:'(Look at Glyke.)',value:'wait',then:[['glyke','Nobody’s. The same as yesterday. You asked me yesterday.',{feel:'stern'}],{pause:1.2},['diogeiton','Did I?']]},
      {say:'I’m the one who’s carrying it. Ask me.',value:'me',then:[['diogeiton','And whose are you?'],{pause:1.6},['lykos','Mine. Since the summer.']]},
    ]},
    ['diogeiton','Well. Forgive me. Good health to you both. Good health.'],['glyke','You see? It’s heavier when they’re polite.',{feel:'wry'}],
  ]},
  'jar-thanks':{who:['glyke','lykos'],beats:[
    {if:{jarFull:'full'},then:[['glyke','You’ve carried one before.'],['lykos','Every day. For a potter’s yard.'],['glyke','It shows. It’s all still here.',{feel:'warm'}]]},
    {if:{jarFull:'half'},then:[['glyke','There’s a street behind us with my supper on it.'],['lykos','I’m sorry.'],['glyke','It’s enough. It’s more than there’d be with one hand.',{feel:'warm'}]]},
    {if:{jarFull:'low'},then:[{pause:1.6,say:'She looks into the jar for some time.'},['glyke','Well. The jar is home.',{feel:'wry'}]]},
    ['lykos','Why don’t you tell them?'],['glyke','That I’m free? I did. For a year. Then one of them said, so am I, what of it, and I had no answer.'],
    ['glyke','Free is when nobody’s asking. Sit down. It’s only bread.',{feel:'warm'}],{pause:1.6},
  ]},
};

// ---- said while the hands are busy ----
export const work={
  thorns:{open:'She has both horns in a thorn bush, and an opinion about it.',pull:'She pulls.',still:'Now she is still.',hurt:'She jerks back. A thorn goes into his thumb.',free:['One branch.','Another. She breathes on his hand.','The left horn is out.','She is out. She looks at him as if he had put her there.']},
  winnow:{open:'The straw and the grain lie in one heap. He takes the first basket, and waits.',lift:'The straw at the edge lifts.',slack:'It drops.',bad:['It goes up, and it comes down. All of it.','Nothing. He has barley in his hair.'],
    good:['The chaff goes off like smoke. The barley drops straight down.','Again. The heap is a different colour.','He has stopped thinking about it.','Behind him Phanostrate has started to sweep.','That is the last of it.']},
  draw:{open:'The pole is weighted. Pulling it down is the work. Coming up, it is nearly glad.',down:'Down, till the bucket goes under.',under:'It swallows.',full:'It is full. It cannot get any fuller.',short:'Too soon. Half of that is air, and Hermaios does not count it.',counts:['One.','Two. We can all count.','Three.','Four. You see how much room there is.','Five.'],over:'It runs over the rim, and down the side.'},
  tread:{open:'It is cold, and then it is not. He takes the rope. The boy starts again from the beginning.',on:['There. That is it.','The skins slide, and give.','It has begun to run in the channel.','He is not thinking about his feet.','He is not thinking about the water either.'],off:'He slips. The rope holds.',done:'The boy stops. All three of them go on for two more steps.'},
  clear:{open:'Vine cuttings, dry. A good fire, for anybody who wanted one.',wood:['One armful.','Two. Something grey underneath.','That is all the wood.'],slow:'Slowly.',earth:['Earth, put there with a spade.','More earth. Then bark.','Under his thumb, something soft. He stops.','A shoot, as long as a finger. Two leaves, and a third that is thinking about it.']},
};
export const asides={
  run:'She has stopped to watch him run.',lost:'She has stopped. She will come if he goes back a little.',
  slop:['It slops over his arm. It is very cold.','Behind him, Glyke says nothing.','A dog comes to look at the wet place.'],
  bleat:{near:'A goat, complaining, very close.',mid:'A goat, complaining, ',far:'A goat, far off, ',left:'to the left.',right:'to the right.',ahead:'straight ahead.',behind:'behind him.'},
};

export const evidence={
  goat:{title:'One short',known:[
    ['Fig sap in the milk','Milk was curdled with the white sap of the fig.','Iliad 5.902–904; Aristotle, History of Animals 3.20, 522b'],
    ['The fort at Dekeleia','A Spartan king fortified it in spring 413, a hundred and twenty stadia from the city. More than twenty thousand slaves ran away in the years after, and the country lost its flocks and its draught animals.','Thucydides 7.19, 7.27'],
  ],ours:'Karion, Eumelos, the goat, and what could be seen from the hill.'},
  wind:{title:'Waiting for the wind',known:[
    ['Winnowing','On the threshing floor the grain was thrown up so that the wind took the chaff.','Xenophon, Oikonomikos 18.6–8; Iliad 5.499–502'],
    ['The part of the goddess','Athenian farmers gave first-fruits to Eleusis: of barley, a sixth of a medimnos from every hundred.','IG I³ 78, about 435 to 415 BCE'],
    ['One man, one choinix','A choinix of grain was reckoned as one man’s food for a day. There were forty-eight in a medimnos.','Herodotos 7.187'],
  ],ours:'Phanostrate and her husband. That a woman winnows with a basket here is likely, not known.'},
  well:{title:'Six choes',known:[
    ['Solon’s rule for wells','Whoever lived within four furlongs of a public well used that one. Further off, a man dug his own. If there was no water at ten fathoms, he might fill a jar of six choes twice a day at his neighbour’s.','Plutarch, Solon 23'],
  ],ours:'Hermaios, Lysilla and the size of her mother’s jar. That the old law was still followed in 406 is likely, not known.'},
  vat:{title:'Three pairs of feet',known:[
    ['Ten days in the sun','Hesiod has the cut grapes lie ten days and ten nights in the sun and five in the shade, before the wine is drawn into jars.','Hesiod, Works and Days 609–614'],
    ['Music at the vintage','A boy plays the lyre among the grape-pickers on the shield of Achilles. On Attic vases men or satyrs tread in a basket over a tank.','Iliad 18.561–572; amphora by the Amasis Painter, Würzburg L 265'],
  ],ours:'Euthykles, Syros and the man who did not come back. The tune and its beat.'},
  stump:{title:'A stump also counts',known:[
    ['The goddess’s olives','Sacred olives stood on private land. The Areopagos had them inspected every month. A man was once tried for digging out the fenced stump of one, and he stood to lose his country and his property.','Lysias 7, about 395 BCE; inspections 7.25'],
    ['The one on the Rock','The olive of Athena, burned by the Persians, was said to have put out a shoot of a cubit by the next day.','Herodotos 8.55'],
  ],ours:'Sosikles, Archippos and which trees are hers.'},
  jar:{title:'Heavier when they are polite',known:[
    ['A crowd at the fountain','In a comedy an old woman fills her jar before dawn, pushed about by slave women with theirs.','Aristophanes, Lysistrata 327–331'],
    ['Free, and poor','A speaker says that poverty makes free people do the work of slaves, and that many women of the city had become nurses, wool-workers and grape-pickers.','Demosthenes 57.45, about 345 BCE'],
  ],ours:'Glyke, her wrist and the man in a hurry.'},
};
