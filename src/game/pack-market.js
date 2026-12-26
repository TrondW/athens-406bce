// Seven matters of money and measure. Plain data: people, words, steps, what is
// known. Every person and every word here is invented; what is attested is in
// `evidence` with its source. Nothing is quoted from an ancient text or a
// translation. The sellers themselves are in src/life/market/sellers.js and
// stand in the city through the cast below.
import {sellers,tables} from '../life/market/sellers.js';
import {keepsakes} from '../life/works-art/bag.js';
const tunic={dress:'tunic'},at=id=>sellers.find(s=>s.id===id).at.slice(0,2),pid=id=>'m-'+id;
const T=Object.fromEntries(Object.entries(tables).map(([k,t])=>[k,t.at.slice(0,2)]));
export const people={
  ...Object.fromEntries(sellers.map(s=>[pid(s.id),{name:s.name,called:({pots:'the potter',cloth:'the cloth-seller',oil:'the oil-seller',wine:'the wine-seller',metal:'the smith',plants:'the man with the plants',garlands:'the girl with the garlands',meal:'the meal-seller',bread:'the bread-seller',leather:'the shoemaker',beasts:'the man with the hens',building:'the brick-maker',fish:'the fishmonger',fuel:'the charcoal man',writing:'the bookseller',gifts:'the woman with the dolls',cheese:'the cheese-seller',baskets:'the basket-maker',grain:'the grain dealer',saltfish:'the woman with the salt fish',timber:'the timber dealer',overseas:'the man from Kyrene'})[s.trade],who:s.who}])),
  'm-stephanos':{name:'Stephanos, money-changer',called:'the changer',who:{seed:2311,sex:'men',age:'elder',head:'A',dress:'himation',cloth:0xd8ccb0,border:0x3d5063,pattern:2,shod:true}},
  'm-leukon':{name:'Leukon, coin tester',called:'the tester',who:{seed:2333,sex:'men',age:'adult',head:'C',...tunic,cloth:0x5d6a5a,border:0xcfc4a2,shod:true,tall:.98}},
  'm-officer':{name:'A market officer',called:'the officer',who:{seed:2339,sex:'men',age:'adult',head:'B',dress:'himation',cloth:0x8a3a34,border:0xe4d4a8,pattern:1,shod:true}},
  'm-timarete':{name:'Timarete',called:'the old woman with the bag',who:{seed:2341,sex:'women',age:'elder',cloth:0x59606b,border:0xb79c6c,cap:true,tall:.92}},
  'm-nikon':{name:'Nikon, porter',called:'the porter',who:{seed:2347,sex:'men',age:'adult',head:'B',...tunic,cloth:0x7a5a3a,border:0x4b3a28,bare:true,shod:false,tall:1.03}},
  'm-lysis':{name:'Lysis',called:'the man on the steps',who:{seed:2351,sex:'men',age:'adult',head:'A',dress:'himation',cloth:0x6f7468,border:0x2f425f,shod:true}},
  'm-praxo':{name:'Praxo',called:'the woman without a basket',who:{seed:2357,sex:'women',age:'adult',cloth:0x7d4a5a,border:0xe8d9ae,cap:true}},
  'm-cook':{name:'A cook',called:'the cook',who:{seed:2371,sex:'men',age:'adult',head:'C',...tunic,cloth:0xb8a88a,border:0x7a2f2a,shod:false,tall:.96}},
  'm-molon':{name:'Molon',called:'the man with one crutch',who:{seed:2377,sex:'men',age:'elder',head:'C',dress:'himation',cloth:0x7f745f,border:0x4b343c,shod:false}},
};
export const spots={
  timarete:[-327.6,-325.4],nikon:[-352.5,-419.5],lysis:[-284.8,-291.6],praxo:[-371.1,-345.4],cook:[-842.6,139.6],molon:[-371.6,-498.9],
  sack:[-842.2,143.8],roof:[-835.6,143.2],bucket:[-770.6,-108.4],bench:[-362.4,-345.6],
};
const S=spots,side=true;
export const things={
  'm-choinix':{name:'A wooden measure',of:'Kallisto',text:'It holds a man’s bread for a day, or says so. The rim is worn down on one side, where forty years of thumbs have been.'},
  'm-cord':{name:'A cord with seven knots',of:'Nikon',text:'One knot for every friend who has put something in. Two of them are tied in a different hand.'},
  'm-sacks':{name:'A dry sack',of:'Tibeios',text:'It crackles when it is put down. On top there is a cloth, and on the cloth the first drop.'},
  'm-bucket':{name:'A bucket',of:'Gryllion',text:'Full to the brim. For the fainting, he says.'},
  'm-cloak':{name:'A brown cloak',of:'Praxo’s son',text:'Under the arm is a darn in red wool. The stitches run from right to left.'},
};
export const drawings=keepsakes('m-choinix','m-cord','m-sacks','m-bucket','m-cloak','m-word');
export const quests=[
 {id:'m-weight',side,title:'A finger short',tale:'Timarete buys meal for four days, and it lasts for three and a half.',steps:[
  {id:'ask',do:'talk',scene:'m-weight-stall',at:at('kallisto'),task:'Speak to Kallisto about her measure',where:'She sits on the ground by the South Stoa, between the beans and the garlic.'},
  {id:'pour',do:'carry',item:'m-choinix',thing:'m-bronze',at:T.bronze,prompt:'Pour it into the city’s bronze',takes:[],task:'Try her measure against the bronze',where:'The bronze measures stand on a block on the west side, chained.'},
  {id:'wax',do:'find',thing:'m-wax',at:T.bronze,prompt:'Feel the bottom of the wooden one',task:'Find out where the finger has gone',where:'It’s short by a finger, every time. From outside you can’t see why.'},
  {id:'tell',do:'talk',scene:'m-weight-wax',at:at('kallisto'),takes:'m-choinix',task:'Take the measure back to Kallisto',where:'She hasn’t sold anything since.'},
  {id:'end',do:'talk',scene:'m-weight-end',at:S.timarete,task:'Tell Timarete',where:'Beside the meal, with her bag.',note:'There was a finger of wax in Kallisto’s measure. Her mother put it there, forty years ago, when she had five children to feed.'},
 ],reward:{name:{market:7},skill:{trade:1.5},goods:{beans:1}},lesson:'m-measure'},
 {id:'m-eranos',side,title:'A cord with seven knots',tale:'Nikon is collecting among his friends, and he does not know how to ask.',steps:[
  {id:'own',do:'life',want:{obols:12},only:{mEranosJob:'two'},reward:{obols:-12,why:'Two drachmas on Nikon’s cord'},task:'Put in two drachmas',where:'Out of his own purse. Nikon ties a sixth knot.'},
  {id:'smikros',do:'talk',scene:'m-eranos-smikros',at:at('smikros'),task:'Ask Smikros for what he promised',where:'The potter, in the middle row of the market.'},
  {id:'sostratos',do:'talk',scene:'m-eranos-sostratos',at:at('sostratos'),task:'Ask Sostratos',where:'Cloaks, worn once. South end of the market.'},
  {id:'bring',do:'carry',item:'m-cord',thing:'m-cord',at:S.nikon,prompt:'Give Nikon the cord and the money',task:'Bring it to Nikon',where:'He’s pretending to look at the road.'},
  {id:'end',do:'talk',scene:'m-eranos-end',at:S.nikon,task:'Speak to Nikon',where:'He’s counting with his lips.',note:'Seven knots, seven friends. With that Nikon can buy his brother back.'},
 ],reward:{name:{market:6,harbour:4}},lesson:'m-eranos'},
 {id:'m-bank',side,title:'Somebody who knows him',tale:'A deposit lies at Stephanos’s table. A man has come for it. Nobody can say who he is.',steps:[
  {id:'lysis',do:'talk',scene:'m-bank-lysis',at:S.lysis,task:'Speak to the man who wants the money',where:'By the steps of the stoa. He’s standing very straight.'},
  {id:'zopyros',do:'talk',scene:'m-bank-zopyros',at:at('zopyros'),task:'Ask Zopyros the wine-seller about Lysis',where:'All the skippers drink at his counter.'},
  {id:'again',do:'talk',scene:'m-bank-truth',at:S.lysis,task:'Go back to Lysis',where:'He hasn’t sat down.'},
  {id:'tablet',do:'carry',item:'m-word',thing:'m-tablet',at:T.bank,prompt:'Give the changer your answer',takes:'m-word',task:'Tell Stephanos who the man is',where:'He has the tablet open.'},
  {id:'end',do:'talk',scene:'m-bank-end',at:T.bank,task:'Hear what Stephanos says',where:'He takes his time.',note:'There were two cousins called Lysis. The money was for the one who had drowned, and his widow in Phaleron is to have it.'},
 ],reward:{name:{market:6},obols:4,skill:{word:1}},lesson:'m-bank'},
 {id:'m-charcoal',side,title:'Heavier than it looks',tale:'It is going to rain on Tibeios’s charcoal, and he does not seem to mind.',steps:[
  {id:'sack',do:'find',thing:'m-pile',at:S.sack,gives:'m-sacks',prompt:'Take a dry sack',task:'Get the dry sacks under the roof',where:'The pile behind his stand. The sky over the Pnyx is the colour of slate.'},
  {id:'roof',do:'carry',item:'m-sacks',thing:'m-roof',at:S.roof,prompt:'Set it down under the awning',takes:'m-sacks',task:'Bring it under cover',where:'Two steps from the fishmonger’s bench.'},
  {id:'two',do:'find',thing:'m-pile',at:S.sack,gives:'m-sacks',prompt:'Take the next one',task:'Fetch another',where:'The top one is wet already. It weighs like a child.'},
  {id:'roof2',do:'carry',item:'m-sacks',thing:'m-roof',at:S.roof,prompt:'Set it down beside the first',takes:'m-sacks',task:'Bring it under cover',where:'Beside the first.'},
  {id:'cook',do:'talk',scene:'m-charcoal-cook',at:S.cook,task:'See what the cook wants',where:'He’s put his hand on the wrong sack.'},
  {id:'end',do:'talk',scene:'m-charcoal-end',at:at('tibeios'),task:'Speak to Tibeios',where:'He’s rubbing his nose, which doesn’t help.',note:'Tibeios sells charcoal by weight, and he had left it out in the rain.'},
 ],reward:{obols:5,goods:{charcoal:1},name:{market:4},skill:{trade:1}},lesson:'m-wet'},
 {id:'m-bell',side,title:'The man who fainted',tale:'Gryllion means to be ill for a short while, and needs somebody with a bucket.',steps:[
  {id:'bucket',do:'find',thing:'m-bucket',at:S.bucket,gives:'m-bucket',prompt:'Pick up the bucket',task:'Take the bucket',where:'By the next stand, and already full. He’s thought of everything.'},
  {id:'fall',do:'carry',item:'m-bucket',thing:'m-faint',at:at('gryllion'),prompt:'Come running',takes:'m-bucket',task:'Be there with the water when he falls',where:'He puts a hand to his forehead. He isn’t good at it.'},
  {id:'faint',do:'talk',scene:'m-bell-faint',at:at('gryllion'),task:'Do something with the water',where:'Everybody is looking.'},
  {id:'end',do:'talk',scene:'m-bell-end',at:at('gryllion'),task:'Speak to Gryllion',where:'He’s recovered. So have the fish.',note:'Nobody may put water on his fish. So Gryllion fainted, and somebody came with a bucket.'},
 ],reward:{goods:{fish:2},name:{market:4}},lesson:'m-faint'},
 {id:'m-cloak',side,title:'A darn in red wool',tale:'Praxo has seen her son’s cloak. It is on a stall, and it costs seven drachmas.',steps:[
  {id:'stall',do:'talk',scene:'m-cloak-stall',at:at('sostratos'),task:'Ask Sostratos about the brown cloak',where:'He’s hung it behind the others.'},
  {id:'look',do:'find',thing:'m-cloak',at:at('sostratos'),prompt:'Look under the arm',gives:'m-cloak',task:'Look for the darn',where:'Red wool, under the left arm, she said. Sewn by a left-handed woman.'},
  {id:'who',do:'talk',scene:'m-cloak-who',at:at('sostratos'),task:'Ask who sold it',where:'He’s stopped smiling.'},
  {id:'back',do:'carry',item:'m-cloak',thing:'m-cloakback',at:S.praxo,prompt:'Put the cloak in her arms',takes:'m-cloak',task:'Bring Praxo the cloak',where:'She hasn’t dared to come nearer.'},
  {id:'end',do:'talk',scene:'m-cloak-end',at:S.praxo,task:'Tell her what you know, or don’t',where:'She’s found the darn with her thumb.',note:'Praxo has her son’s cloak back. It was he who had sold it, and she knew.'},
 ],reward:{name:{market:6},goods:{figs:1}},lesson:'m-cloak'},
 {id:'m-tester',side,title:'Red at the edge',when:{day:['Poseideon',1]},tale:'Since the winter there has been bronze where silver should be. Leukon has two eyes and a queue.',steps:[
  {id:'tray',do:'work',work:'Coins',with:{seed:'red',n:12},at:T.tester,need:.6,prompt:'Sit down and take a tray',again:'Leukon tips the tray out and fills it again. “Once more. Listen to them.”',task:'Test a tray of coins for Leukon',where:'Good ones into the bag. Bronze is cut. Good silver from abroad goes back to its owner.'},
  {id:'molon',do:'talk',scene:'m-tester-molon',at:S.molon,task:'See to the next man',where:'He has one crutch and one coin.'},
  {id:'owl',do:'life',want:{obols:0},only:{mTester:'swap'},reward:{obols:-24,why:'An owl, for one that was not'},task:'Put the bronze one away',where:'It lies in his hand and weighs too little.'},
  {id:'end',do:'talk',scene:'m-tester-end',at:T.tester,task:'Speak to Leukon',where:'He’s sharpening the chisel.',note:'Some of the new owls are bronze under a thin skin of silver. The red shows at the edge.'},
 ],reward:{obols:8,name:{market:7},skill:{trade:2}},lesson:'m-plated'},
];
// What has to be known at the table is given like a thing, so that it can be brought there.
things['m-word']={name:'What Lykos knows about Lysis',of:'nobody else',text:'Two cousins with one name. One of them went down with his ship. The other one is standing by the steps.'};
quests.find(q=>q.id==='m-bank').steps[2].gives='m-word';quests.find(q=>q.id==='m-weight').steps[0].gives='m-choinix';
export const asks=[
  {side:'m-weight',who:'m-timarete',scene:'m-weight-ask',flag:'mWeightJob'},{side:'m-eranos',who:'m-nikon',scene:'m-eranos-ask',flag:'mEranosJob',want:{obols:12}},{side:'m-bank',who:'m-stephanos',scene:'m-bank-ask',flag:'mBankJob',want:{name:{sum:12}}},
  {side:'m-charcoal',who:'m-tibeios',scene:'m-charcoal-ask',flag:'mCharcoalJob'},{side:'m-bell',who:'m-gryllion',scene:'m-bell-ask',flag:'mBellJob'},{side:'m-cloak',who:'m-praxo',scene:'m-cloak-ask',flag:'mCloakJob'},
  {side:'m-tester',who:'m-leukon',scene:'m-tester-ask',flag:'mTesterJob'},
];
quests.find(q=>q.id==='m-eranos').steps[1].gives='m-cord';quests.find(q=>q.id==='m-eranos').steps[3].takes='m-cord';
// Sellers go home for the night. task is the word for that; those who are wanted for a matter wait.
const job={tibeios:'m-charcoal',gryllion:'m-bell',sostratos:'m-cloak',kallisto:'m-weight',smikros:'m-eranos',zopyros:'m-bank'};
export const cast=[
  ...sellers.map(s=>({id:pid(s.id),task:job[s.id]??'m-day',at:s.stand??s.at.slice(0,2),yaw:s.at[2],clip:s.id==='kallisto'?'idle':['talk','idle','lean','listen'][s.name.length%4],act:2})),
  {id:'m-stephanos',task:'m-bank',at:T.bank,yaw:tables.bank.at[2],clip:'sit',act:2},{id:'m-leukon',task:'m-tester',at:T.tester,yaw:tables.tester.at[2],clip:'idle',act:2},{id:'m-officer',task:'m-day',at:T.officers,yaw:tables.officers.at[2],clip:'idle',act:2},
  {id:'m-timarete',task:'m-weight',at:S.timarete,yaw:2.4,clip:'idle',act:2},{id:'m-nikon',task:'m-eranos',at:S.nikon,yaw:.5,clip:'idle',act:2},{id:'m-lysis',task:'m-bank',at:S.lysis,yaw:.9,clip:'idle',act:2,only:{mBankJob:['ask','why']}},
  {id:'m-praxo',task:'m-cloak',at:S.praxo,yaw:1.9,clip:'idle',act:2},{id:'m-cook',at:S.cook,yaw:1.6,clip:'idle',with:['m-charcoal','roof2','end']},{id:'m-molon',task:'m-tester',at:S.molon,yaw:3.6,clip:'lean',things:['staff'],act:2,want:{day:['Poseideon',1]}},
];

export const scenes={
  // ---- a finger short ----
  'm-weight-ask':{who:['m-timarete','lykos'],beats:[
    ['m-timarete','You’ve got young eyes. How much is in that bag, would you say?'],['lykos','Meal for four days.'],['m-timarete','That’s what I paid for. And it’s three and a half. It’s been three and a half ever since the spring.'],
    ['lykos','Perhaps you’re eating more.'],['m-timarete','I’m seventy-one. I eat like a sparrow, and every fourth evening I go to bed with nothing.',{feel:'stern'}],
    {choose:'mWeightJob',options:[
      {say:'I’ll have a look at her measure.',value:'look',then:[['m-timarete','I’m not saying she cheats. Don’t you go and tell her I said that. I’m saying I can count to four.']]},
      {say:'Why don’t you tell the officers?',value:'why',then:[['m-timarete','And have her fined? I’ve bought from her for forty years, from her and from her mother. I don’t want her fined. I want my half a day.'],['lykos','I’ll look at it first, then.']]},
      {say:'I’ve got no time for beans.',value:'no',then:[['m-timarete','It’s meal. No, all right. You go on.']]},
    ]}]},
  'm-weight-stall':{who:['m-kallisto','lykos'],beats:[
    ['m-kallisto','Heaped or level?'],['lykos','Neither. I want to borrow your measure.'],{pause:1.4,say:'She stops with her hand in the beans.'},
    ['m-kallisto','Did Timarete send you?'],['lykos','She says it doesn’t come out.'],['m-kallisto','That was my mother’s, that measure. There wasn’t a more honest woman between here and the harbour. Ask anybody.'],
    ['lykos','Then it’ll pass. I’m only going to try it against the city’s bronze.'],['m-kallisto','Take it, then. Go on, take it. And I want it back before noon, I’ve got to live.'],
  ]},
  'm-weight-wax':{who:['m-kallisto','lykos'],beats:[
    ['lykos','There’s wax in the bottom. A whole finger of it. It’s gone as hard as horn.'],{pause:2.4,say:'She puts her own finger in, and leaves it there.'},
    ['m-kallisto','I didn’t put that in.'],['lykos','No. There’s a thumb mark in it. It’s too small for yours.'],['m-kallisto','She had small hands, my mother.',{feel:'sad'}],
    {pause:1.6,say:'Somebody asks for beans, and goes away again.'},
    ['m-kallisto','There were five of us, and no father. She used to say the gods filled it up from the bottom. I thought she was being pious.'],
    {choose:'mWeight',options:[
      {say:'Scrape it out. Nobody needs to know.',value:'scrape',then:[['m-kallisto','Give me the knife.'],{pause:2,say:'It comes out in one piece. She does not throw it away.'},['m-kallisto','I’ll heap it for the old woman, up to the new moon. She’ll think I’m going soft in the head.']]},
      {say:'The officers will have to see it.',value:'officer',then:[['m-kallisto','For something my mother did? That’s ten drachmas.'],{pause:1.4},['m-kallisto','I’ll take it to them myself, then. If you go by yourself, it’s ten drachmas. If they come and fetch you, it’s ten drachmas and the whole market watching.']]},
      {say:'And you never noticed?',value:'asked',then:[['m-kallisto','I noticed that beans went further with everybody else’s measures. I thought they were being mean. I used to heap mine, just to show them.'],['m-kallisto','It never crossed my mind to look. She was my mother. You don’t go feeling about in there.'],['lykos','Scrape it out.'],['m-kallisto','I’m scraping.']]},
    ]}]},
  'm-weight-end':{who:['m-timarete','lykos'],beats:[
    {if:{mWeight:'officer'},then:[['lykos','It was short. She’s gone to the officers about it herself.'],['m-timarete','Herself? She didn’t get that from her mother.']],else:[['lykos','It’ll come out from now on.'],['m-timarete','So it was the wax.']]},
    ['lykos','You knew?'],['m-timarete','I was standing there when her mother put it in. She had one at the breast, and four more on the ground.'],
    ['lykos','And you’ve paid for it ever since? For forty years?'],['m-timarete','I had enough, in those years. Now I haven’t. And Kallisto’s fat, and the others are all married, so I thought, that’ll do.'],
  ]},
  // ---- the cord ----
  'm-eranos-ask':{who:['m-nikon','lykos'],beats:[
    ['m-nikon','Are you busy? Could you carry something for me? It doesn’t weigh anything. That’s what’s wrong with it.'],{pause:1.2,say:'It is a cord, with five knots in it.'},
    ['m-nikon','It’s for my brother. They took him at Mytilene, and he’s been sold, and now there’s a man on Chios who wants sixty drachmas for him. So my friends are putting it together. One knot’s one friend.'],
    ['lykos','There are only five.'],['m-nikon','There’s two more who said they would, and I can’t ask them again. I’ve tried. I walk up to them, and then I talk about the weather. I can carry a mule. I can’t do this.'],
    {choose:'mEranosJob',options:[
      {say:'I’ll put in two drachmas myself, and ask the others for you.',value:'two',then:[['m-nikon','You don’t even know him.'],['lykos','Somebody’s bought him. I know what that’s like.']]},
      {say:'I’ll ask them for you. I can’t put anything in.',value:'ask',then:[['m-nikon','That’s all right. That’s fine. It’s the asking that’s the worst.']]},
      {say:'I don’t lend money.',value:'no',then:[['m-nikon','I didn’t ask you to. I only asked if you’d carry it.']]},
    ]},
    {if:{mEranosJob:['two','ask']},then:[['m-nikon','It’s Smikros the potter, and Sostratos, with the cloaks. Sostratos will say no. He says no to everybody, so you mustn’t mind it.']]},
  ]},
  'm-eranos-smikros':{who:['m-smikros','lykos'],beats:[
    ['m-smikros','Ah. The cord.'],['lykos','You promised him eight drachmas.'],['m-smikros','I promised it at dinner. I’m always rich at dinner.'],{pause:1.3,say:'He counts out five, and then a sixth, from a different jar.'},
    ['m-smikros','There’s two more coming, tell him. He pays it back a bit at every new moon, and you can’t take an obol more than you gave, that’s how it’s done, among friends. So I can’t even complain about it.'],['lykos','You could complain about the brother.'],['m-smikros','I do. He owes me for a jug.'],
  ]},
  'm-eranos-sostratos':{who:['m-sostratos','lykos'],beats:[
    ['m-sostratos','No.'],['lykos','I haven’t said anything yet.'],['m-sostratos','You’ve got a cord in your hand. Tell him no. And say it loudly, so that the whole row can hear you.'],
    {pause:2,say:'He folds a cloak, badly, and there is something inside it.'},
    ['m-sostratos','Twenty. Don’t look at it. If it gets about that I lend, I’ll have half of Kollytos standing here before evening.'],['lykos','What do I tell him?'],
    ['m-sostratos','That I’m a miser. That’s what they all say. His brother sold me a cloak once, when he was hard up. I gave him three drachmas for it, and I got eleven. You needn’t tell him that part.'],
  ]},
  'm-eranos-end':{who:['m-nikon','lykos'],beats:[
    ['m-nikon','But that’s more than sixty.'],{if:{mEranosJob:'two'},then:[['lykos','Two of them are mine.']],else:[]},['m-nikon','And this knot isn’t Smikros’s. Who ties them like that?'],
    {choose:'mEranos',options:[
      {say:'Sostratos. Don’t say a word, he’d die of it.',value:'told',then:[['m-nikon','Sostratos?'],{pause:1.6,say:'He looks over at the cloaks. Somebody there is shouting that he never gives anything to anybody.'},['m-nikon','I’ll shout something back. He’d like that.']]},
      {say:'A man who wants to be taken for a miser.',value:'miser',then:[['m-nikon','I know about nine of those.'],['lykos','Then you’ll have to be polite to all nine.']]},
      {say:'I’m not allowed to say.',value:'silent',then:[['m-nikon','Then I’ll pay it back to you, and you put it back where you got it.']]},
    ]},
    ['m-nikon','I pay some off at every new moon. If I forget, you come and pull that cord. I had something ready to say to you as well, to thank you. I practised it. It’s gone.'],
  ]},
  // ---- the deposit ----
  'm-bank-ask':{who:['m-stephanos','lykos'],beats:[
    ['m-stephanos','You’re the one who came out of the sea, aren’t you? People know you. They talk to you. I need somebody like that, and it won’t take long.'],
    ['m-stephanos','A skipper from Herakleia left forty drachmas with me. I wrote it down: to be paid to Lysis. And this morning there’s a man here who says he’s Lysis. That’s him, over by the steps. I’ve never seen him in my life.'],
    {choose:'mBankJob',options:[
      {say:'I’ll find out about him.',value:'ask',then:[['m-stephanos','I’d be obliged to you. I can write down a man’s name, and his father’s, but not what he looks like. I’ve often thought there ought to be a way.']]},
      {say:'Why don’t you just pay him?',value:'why',then:[['m-stephanos','Because if there’s another Lysis here tomorrow, I pay twice. I need a man who’ll point at him and say, that’s the one. Then I write that man’s name down too, and if it turns out wrong, I go to him.'],['lykos','I’ll find out about him first.']]},
      {say:'I don’t point at people.',value:'no',then:[['m-stephanos','No. Well, I can’t say I blame you.']]},
    ]}]},
  'm-bank-lysis':{who:['m-lysis','lykos'],beats:[
    ['m-lysis','I’m Lysis, son of Damon. How many times do I have to say it?'],['lykos','It’s no good if you say it. It has to be somebody else.'],['m-lysis','The money’s for Lysis, son of Damon. That skipper owed it. It was for pitch, and for a rudder.'],
    ['lykos','What sort of rudder?'],{pause:1.8,say:'He looks at his hands. There is no pitch on them, and there never was.'},['m-lysis','A big one.'],
  ]},
  'm-bank-zopyros':{who:['m-zopyros','lykos'],beats:[
    ['lykos','Do you know a Lysis, son of Damon? He sells pitch.'],['m-zopyros','He used to. Great loud man, only one ear. He drank it without water, and he always paid. I liked him.'],['lykos','The one at the bank’s got two ears.'],
    ['m-zopyros','Then that’s the cousin. There were two brothers, you see, Damon and the other one, and they both went and called a boy after the old man. So it was always Lysis with the ear, and Lysis with the books. It drove their mothers mad.'],
    ['lykos','And where’s the one with the ear?'],['m-zopyros','He was on the ships. In the summer.'],{pause:1.6,say:'He turns a cup over, and does not fill it.'},['m-zopyros','He’s got a wife, in Phaleron. And a little one.',{feel:'sad'}],
  ]},
  'm-bank-truth':{who:['m-lysis','lykos'],beats:[
    ['lykos','You’re the one with the books.'],{pause:1.6,say:'He sits down on the step after all.'},['m-lysis','I copy them. It was my cousin who sold the pitch.'],['lykos','And he was on one of the ships.'],
    ['m-lysis','His wife went to the bank herself. They said, it says Lysis here, and you’re not Lysis. She told them he’d drowned. And they said, then he’d better send somebody.'],['m-lysis','So I thought, well, I am Lysis. It isn’t even a lie. I was going to walk down to Phaleron with it tonight. She’s got nothing in the house.'],
    {choose:'mBank',options:[
      {say:'I’ll tell him you’re the man.',value:'vouch',then:[['m-lysis','They’ll write your name down next to mine. If anything goes wrong, it’s you they’ll come to.'],['lykos','It’s never been worth anything before.']]},
      {say:'I’m going to tell Stephanos how it is.',value:'truth',then:[['m-lysis','Then she waits. For witnesses, and for a guardian, and then there’ll be a festival, and they’ll all be shut.',{feel:'afraid'}],['lykos','I’ll tell him that as well.']]},
      {say:'Where in Phaleron?',value:'where',then:[['m-lysis','Behind the salt pans. A blue door. Come with me, if you don’t believe me, and watch me put it on the table.'],['lykos','No. I’ll tell him you’re the man. But I know the door now.']]},
    ]}]},
  'm-bank-end':{who:['m-stephanos','lykos'],beats:[
    {if:{mBank:'truth'},then:[['m-stephanos','So he’s dead. And this one’s only the cousin.'],['lykos','She can’t wait a month for it.'],['m-stephanos','I can’t pay out because I’m sorry for somebody. It’s other people’s money.'],{pause:2,say:'He rubs something out, and writes something in.'},['m-stephanos','What I can do is lend. Forty drachmas, to the widow, until it’s hers. No interest. And if you tell anybody, I’ll say you’d been drinking.']],
      else:[['m-stephanos','That one?'],['lykos','That one. That’s Lysis.'],{pause:1.8,say:'He writes down both names, and turns the tablet round so that they can be seen. He is slow with it.'},['m-stephanos','The skipper told me his man had only one ear.'],['lykos','Then why are you paying?'],['m-stephanos','Because it says Lysis, and somebody’s pointed at him. That’s the rule, and I’ve kept it. And I go home by way of Phaleron. Tell him I’ll be looking in.']]},
  ]},
  // ---- charcoal ----
  'm-charcoal-ask':{who:['m-tibeios','lykos'],beats:[
    ['m-tibeios','Smell that? That’s rain. It’ll be here before I’ve finished talking.'],['lykos','Your sacks are all standing out in the open.'],['m-tibeios','It’s my back. It’ll go down, but then it won’t come up.'],
    {choose:'mCharcoalJob',options:[
      {say:'I’ll carry them in for you.',value:'carry',then:[['m-tibeios','Just a couple of the dry ones. You can leave the wet ones where they are. There’s no hurry about the wet ones.']]},
      {say:'What are you paying?',value:'pay',then:[['m-tibeios','Five obols, and a sack of it. That’s far too much, but look at me.'],['lykos','All right.']]},
      {say:'I’ve only just washed.',value:'no',then:[['m-tibeios','That’s what the last one said.']]},
    ]}]},
  'm-charcoal-cook':{who:['m-cook','lykos'],beats:[
    ['m-cook','I’ll have this one, it’s the heaviest. I’ve got a wedding tonight, sixty people, and they haven’t even brought me the pig.'],{pause:1.4,say:'It is one of those that have been left outside. A little water runs out at the bottom.'},
    ['m-cook','He sells it by weight, so I always take a heavy one. Nobody cheats me.'],
    {choose:'mCharcoal',options:[
      {say:'It’s wet. Take one from under the roof.',value:'cook',then:[['m-cook','Wet?'],{pause:1.2,say:'Tibeios, at the front, is suddenly very busy.'},['m-cook','I’d have had sixty people coughing into the soup. And I’d have paid for the water.']]},
      {say:'Ask him to weigh it again tomorrow.',value:'hint',then:[['m-cook','Tomorrow? The wedding’s tonight. Why would I want it weighed tomor …'],{pause:1.4,say:'He looks at the puddle.'},['m-cook','Oh. Oh, the dog.']]},
      {say:'(Say nothing. It isn’t your charcoal.)',value:'silent',then:[['m-cook','What are you looking at me like that for?'],['lykos','I hope it’s a good wedding.']]},
    ]}]},
  'm-charcoal-end':{who:['m-tibeios','lykos'],beats:[
    {if:{mCharcoal:'silent'},then:[['m-tibeios','You didn’t say anything to him.'],['lykos','Nor did you.'],['m-tibeios','It’ll smoke. There’ll be sixty people sitting there with their eyes running. And the bride.'],{pause:1.5,say:'He does not look as if he were enjoying it.'},['m-tibeios','I’ll have to go after him. Hold this. No, don’t hold it, go home. Oh, my back.']],
      else:[['m-tibeios','That’s four obols you’ve cost me.'],['lykos','You left them out on purpose.'],['m-tibeios','The wool people do it all the time. They get laughed at in the theatre for it. And I never poured any water on. I just didn’t bring them in. I thought, if the sky does it, then it isn’t me.']]},
    ['m-tibeios','Here. Five, and a dry one. Knock on it, if you don’t believe me.'],
  ]},
  // ---- the bell and the bucket ----
  'm-bell-ask':{who:['m-gryllion','lykos'],beats:[
    ['m-gryllion','Look at them. They’ve been lying there since dawn. Another hour of this sun, and I can sell them as sandals.'],['lykos','Put some water on them.'],['m-gryllion','That’s just what I’m not allowed to do. Water makes an old fish look young, so they’ve forbidden it, and there’s an officer who walks up and down here all day long with nothing else to look at.'],
    ['m-gryllion','But suppose a man were taken ill. And he fell down. And some kind person came running with a bucket. Where would I fall, do you think?'],['lykos','On the fish.'],['m-gryllion','And they told me you were slow.'],
    {choose:'mBellJob',options:[
      {say:'When are you going to fall?',value:'when',then:[['m-gryllion','When you’ve got the bucket. And don’t start running until I’m lying down, or it looks odd. Can I rely on you?']]},
      {say:'And if the officer comes?',value:'officer',then:[['m-gryllion','Then I’ll be very ill indeed.'],['lykos','I’ll get the bucket.']]},
      {say:'Throw them back in the sea.',value:'no',then:[['m-gryllion','Throw them back, he says. I’ve got a family.']]},
    ]}]},
  'm-bell-faint':{who:['m-gryllion','lykos'],beats:[
    {pause:2.2,say:'He says “Oh”, quite softly, and lies down among the sprats with some care.'},{pause:1.4,say:'A ring of people. In the second row, a red cloak: the officer.'},
    {choose:'mBell',options:[
      {say:'(Pour it all over the fish. He is lying among them.)',value:'fish',then:[{pause:1.8,say:'It is astonishing how much a bucket holds. The sprats shine. Gryllion opens one eye, and shuts it again.'},['m-gryllion','Where am I?']]},
      {say:'(Throw it all in his face.)',value:'face',then:[{pause:1.8,say:'He sits up like a man who has been called by name. Not one fish is wet.'},['m-gryllion','That was cold.'],['lykos','You were very ill.']]},
      {say:'(Ask the officer to hold his head.)',value:'head',then:[{pause:2,say:'The officer is a kind man, and he kneels down in the sprats. Then the water comes, over the fish, over Gryllion, and over the city of Athens.'},['m-gryllion','Oh dear. It’s gone everywhere.']]},
    ]}]},
  'm-bell-end':{who:['m-gryllion','lykos'],beats:[
    {if:{mBell:'face'},then:[['m-gryllion','That was meant for the fish.'],['lykos','I missed.'],['m-gryllion','They all bought something, though. They were sorry for me. I’ve sold the whole tray, and it was dry. I’ll have to be ill more often.']],
      else:[['m-gryllion','Look at them now. As if they’d been caught this morning.'],['lykos','They were caught this morning.'],['m-gryllion','Yes, but it’s been a long day.'],{if:{mBell:'head'},then:[['m-gryllion','And the officer’s bought a dish of them. He said he’d been so close to them, he could hardly not.']],else:[]}]},
    ['m-gryllion','Here’s two dishes for you. And eat them today. I mean it. Today.'],
  ]},
  // ---- the cloak ----
  'm-cloak-ask':{who:['m-praxo','lykos'],beats:[
    ['m-praxo','Don’t turn round. The brown one, hanging behind the good ones.'],['lykos','What about it?'],['m-praxo','It’s my son’s. It went from the wrestling ground, on the sixth. He came home in his tunic, and he didn’t speak to me for two days.'],
    ['lykos','There are a lot of brown cloaks.'],['m-praxo','There’s a darn under the left arm. It’s red, I hadn’t got any brown. And I’m left-handed, so the stitches run the wrong way.'],
    {choose:'mCloakJob',options:[
      {say:'I’ll look under the arm.',value:'look',then:[['m-praxo','He wants seven drachmas for it, and I haven’t got seven drachmas. And if I make a fuss, I’m just a woman making a fuss.']]},
      {say:'Go to the magistrates.',value:'law',then:[['m-praxo','About a cloak from the wrestling ground? Do you know what they do to somebody they catch at that? They put him to death.'],['lykos','For a cloak?'],['m-praxo','So look under the arm first. Please.',{feel:'afraid'}]]},
      {say:'It’s only a cloak.',value:'no',then:[['m-praxo','You’ve never made one.']]},
    ]}]},
  'm-cloak-stall':{who:['m-sostratos','lykos'],beats:[
    ['m-sostratos','Worn once. By a very careful man.'],['lykos','No, the brown one, behind it.'],['m-sostratos','That’s taken.'],['lykos','Who by?'],['m-sostratos','By somebody who doesn’t ask questions.'],
    {pause:1.4,say:'He takes it down all the same. Somebody might buy it.'},
  ]},
  'm-cloak-who':{who:['m-sostratos','lykos'],beats:[
    ['lykos','Red wool, and left-handed. This was stolen from the wrestling ground.'],['m-sostratos','Not so loud. I paid for that. Three drachmas, and he had an honest face.'],['lykos','What did he look like?'],
    {pause:1.8,say:'He looks over at the woman by the plants, and then for a long time at the cloak.'},
    ['m-sostratos','Sixteen or so. Ears like jug handles. He was shivering, and he kept telling me it was his to sell. He even showed me the darn. He said, my mother did that.'],
    ['lykos','What did he want the money for?'],['m-sostratos','There were three friends of his waiting round the corner. Knucklebones, I should think. Look, just take it. Take it away. I’ve never seen it.'],
  ]},
  'm-cloak-end':{who:['m-praxo','lykos'],beats:[
    ['m-praxo','That’s it. That’s my darn. Who had it? Did he say who brought it in?'],
    {choose:'mCloak',options:[
      {say:'He couldn’t remember the face.',value:'silent',then:[['m-praxo','No.'],{pause:2,say:'She turns the cloak over. She folds it with the darn inside.'},['m-praxo','Somebody with big ears, I expect.']]},
      {say:'A boy. He was proud of the darn.',value:'boy',then:[{pause:2.2,say:'She says nothing for as long as it takes to fold a cloak.'},['m-praxo','He’s got his father’s ears. His father never could walk away from a game, either.'],['m-praxo','I’ll hang it back on the hook, where he’ll see it. Then we’ll both know, and nobody has to shout.']]},
      {say:'Ask your son. But go gently.',value:'ask',then:[['m-praxo','I’ve known since the second day. I was hoping you’d come back and tell me it was some foreigner.'],['lykos','It wasn’t.'],['m-praxo','No.',{feel:'sad'}]]},
    ]},
    ['m-praxo','Have some figs. They’re off our own tree. He picks them for me, he’s good about that.'],
  ]},
  // ---- red at the edge ----
  'm-tester-ask':{who:['m-leukon','lykos'],beats:[
    ['m-leukon','Next. Where’s your coin? You haven’t got one. What do you want?'],['lykos','What’s in the box?'],['m-leukon','False ones. They’re bronze, with a silver skin on. You look at it, and it’s an owl. You pay with it, and you’re a crook.'],
    ['m-leukon','Some people will tell you the city’s been striking them itself, because the silver’s run out. And some say it’s thieves. I know what I think, and I’m not saying it in front of a queue.'],
    {choose:'mTesterJob',options:[
      {say:'How can you tell?',value:'show',then:[['m-leukon','Look at the edge, where it rubs. If there’s red, it’s bad. If you can’t see any, drop it, and listen. And if you still don’t know, weigh it.']]},
      {say:'I’ll sit with you and do a tray.',value:'sit',then:[['m-leukon','On that side. No, that side. You’re in my light.']]},
      {say:'Not today.',value:'no',then:[['m-leukon','Then get out of the way. Next.']]},
    ]}]},
  'm-tester-molon':{who:['m-molon','lykos'],beats:[
    ['m-molon','It’s a good one, isn’t it? It’s for my leg. They gave it to me at the pay table. A whole owl.'],{pause:1.8,say:'It is light. There is a thin red line along the edge.'},
    {choose:'mTester',options:[
      {say:'It’s bronze. I have to cut it.',value:'cut',then:[{pause:1.6,say:'One blow. It is red inside.'},['m-molon','Oh.'],['m-molon','I was at Kyzikos, you know. On the front bench. They paid us in real ones there.',{feel:'sad'}]]},
      {say:'It’s good. (Give him an owl of your own for it.)',value:'swap',then:[{pause:1.8,say:'The coins change places. It is not difficult, for a man who has carried other people’s silver for half his life.'},['m-molon','There. And my wife said it was too light. You wait till I tell her.']]},
      {say:'Go back to the pay table with it. I’ll come with you.',value:'back',then:[['m-molon','I did tell them it felt light. They said, next.'],['lykos','There are two of us now. They’ll have to say it twice.'],{pause:2,say:'It takes until the shade has reached the herms. Then a clerk opens a different box.'},['m-molon','Listen to that. No, listen. That one rings. Even I can hear it.']]},
    ]}]},
  'm-tester-end':{who:['m-leukon','lykos'],beats:[
    {if:{mTester:'swap'},then:[['m-leukon','I count the bad ones. There’s one more than there ought to be, and your purse is flatter than it was.'],['lykos','It must have rolled under the bench.'],['m-leukon','Don’t do that again. I get forty of him in a day.']],
      else:[]},
    {if:{mTester:'cut'},then:[['m-leukon','You cut that one clean. That’s the only kind thing you can do for them. If you make a mess of it, they stand there hoping.']]},{if:{mTester:'back'},then:[['m-leukon','Where have you been? I had half the market standing here, and a goat.'],['lykos','He’s got a good one now.'],['m-leukon','Has he? Good. Well, sit down, then, there’s another tray.']]},
    ['m-leukon','Eight obols, all of it silver. Go on, look at them. I won’t be offended.'],
  ]},
};

/** What people say later, at a counter, about what he did. One line each, once. */
export const echoes=[
  {flag:'mWeight',is:'scrape',who:'plangon',text:'Kallisto’s started heaping it. I asked her if she was ill.'},{flag:'mWeight',is:'scrape',who:'tibeios',text:'You’re not the one who goes round with other people’s measures, are you? Mine’s new. It’s quite new.'},
  {flag:'mWeight',is:'officer',who:'plangon',text:'Kallisto went to the officers by herself, and she paid, and she came back and sold beans. I wouldn’t have done it.'},{flag:'mWeight',is:'officer',who:'moschion',text:'We’ve had the officers round. Every single measure. It took them half the morning.'},
  {flag:'mWeight',is:'asked',who:'hermon',text:'Kallisto wanted something for her mother’s grave. I gave her thyme. It’s cheap, and it comes back.'},{flag:'mWeight',is:'asked',who:'tibeios',text:'Kallisto borrowed my knife, to scrape something out of her measure. She gave it back cleaner than it’s ever been.'},{flag:'mWeight',who:'kallisto',text:'There. Level. Go on, put your finger in the bottom. I don’t let everybody.'},
  {flag:'mEranos',is:'told',who:'sostratos',text:'That porter shouted right across the market that I’m a miser. In front of everybody. I could have kissed him.'},{flag:'mEranos',is:'miser',who:'melitta',text:'Nikon carried my bales for me, and he wouldn’t take anything. He says he’s got nine people to be polite to.'},{flag:'mEranos',is:'silent',who:'sostratos',text:'Nobody’s thanked me. Good.'},{flag:'mEranos',who:'smikros',text:'The brother’s back. He came and bought a jug. He still hasn’t paid for the other one.'},{flag:'mEranos',who:'zopyros',text:'I had two brothers in here, and one of them was as thin as a rake. They wanted to buy a cup for somebody called Lykos.'},
  {flag:'mBank',is:'vouch',who:'hegias',text:'Lysis has copied something out for you. He wouldn’t take anything for it. It’s a list of ships.'},{flag:'mBank',is:'where',who:'parmenon',text:'There was a woman in Phaleron who asked me if I knew you. A blue door, she’s got. She only wanted to know what you look like.'},{flag:'mBank',is:'truth',who:'zopyros',text:'Stephanos was in here at noon, telling everybody you drink. You? I’ve never seen you finish one.'},{flag:'mBank',who:'moschion',text:'I hear they take your word at the bank. I wish they’d take mine.'},{flag:'mBank',who:'zopyros',text:'Lysis with the books came in, and drank a cup without water, for his cousin’s sake. He was dreadfully ill.'},
  {flag:'mCharcoal',is:'cook',who:'gryllion',text:'That cook says to thank you. Sixty guests, and not one of them coughed.'},{flag:'mCharcoal',is:'hint',who:'rhode',text:'That cook called Tibeios a dog, right here, with children about. I agreed with him, but still.'},{flag:'mCharcoal',is:'silent',who:'gryllion',text:'I saw Tibeios running. With a sack on his back. He told me he couldn’t bend down.'},{flag:'mCharcoal',who:'tibeios',text:'They’re dry. They’re all dry. I’ve hardly made anything since you were here.'},{flag:'mCharcoal',who:'kittos',text:'I get my charcoal from Tibeios. It’s been much better lately. I don’t know why.'},
  {flag:'mBell',is:'face',who:'rhode',text:'You’re the one with the bucket. I haven’t laughed so much since my second wedding.'},{flag:'mBell',is:'fish',who:'rhode',text:'Poor Gryllion. Is it his heart? My uncle used to go down like that.'},{flag:'mBell',is:'head',who:'kleiso',text:'The officer smelt of sprats all day. He bought four garlands from me, and he put them all on.'},{flag:'mBell',who:'sosibia',text:'They’re telling it even down here. Some fishmonger who nearly drowned in the middle of the Agora.'},{flag:'mBell',who:'gryllion',text:'I’m quite well, thank you. Never better. It’s getting warm, though, isn’t it? Are you doing anything later?'},
  {flag:'mCloak',is:'silent',who:'hermon',text:'Praxo was here for cress. She says you’ve been good to her, and I’m to give you a bunch. Here.'},{flag:'mCloak',is:'boy',who:'dexias',text:'I’ve got a boy carrying hides for me. Big ears. He says he’s got to earn three drachmas, and he won’t say what for.'},{flag:'mCloak',is:'ask',who:'dexias',text:'A boy came and asked me for work. His mother had been talking to him. She never even raised her voice, he said.'},{flag:'mCloak',who:'sostratos',text:'I ask them where it comes from now. They lie, of course. But I do ask.'},{flag:'mCloak',who:'melitta',text:'I sold some red wool to a left-handed woman. I said, brown would go better. She said she wants to be able to find it again.'},
  // After the comedies of the Lenaia, 405: the parabasis of the Frogs sets the bronze coins beside the new citizens (718-737). The words are ours.
  {day:42,who:'zopyros',text:'Did you hear what they said in the theatre? Bad new coins and new citizens, all in one breath. They all laughed, and then they looked round to see if one of you was there. I didn’t. I’d like you to know that.'},
  {day:43,who:'plangon',text:'I have to take copper now. And I heard what they said in the theatre, about the new coins and about you people. I thought it was a shame. How many loaves?'},
  {flag:'mTester',is:'cut',who:'zopyros',text:'Molon’s got both halves on a string round his neck. He shows them to everybody. I’ve seen them four times.'},{flag:'mTester',is:'swap',who:'plangon',text:'The man with the crutch was in, for two loaves. He bit the coin first, to show me how good it was. He was so pleased.'},{flag:'mTester',is:'back',who:'moschion',text:'They’ve started looking in the box, at the pay table, before they say next. The queue’s twice as long.'},{flag:'mTester',who:'kittos',text:'Leukon came in for a chisel. He says you’ve got a good hand for it, but you’re slow.'},{flag:'mTester',who:'battos',text:'I’m told you know silver. Then you won’t mind if I have a look at yours.'},
];

export const evidence={
  'm-weight':{title:'A finger short',known:[
    ['Goods and measures','Officers drawn by lot saw to it that goods were pure and honest, others that measures and weights were true. In the 330s there were ten of each, for the city and Piraeus together.','Aristotle, Ath. Pol. 51.1–2, some 75 years later'],
    ['The bronze standard','Official measures of bronze and clay, stamped with the owl or marked as public, have been dug up in the Agora.','Lang and Crosby, Weights, Measures and Tokens (Agora X), 1964'],
    ['The grammar of cheating','A shabby man in a book of characters measures out his household’s grain with a measure whose bottom has been knocked in.','Theophrastos, Characters 30.11, about 320 BCE'],
  ],ours:'Kallisto, her mother and the wax. Where exactly in the Agora the bronze stood in 406 is not known.'},
  'm-eranos':{title:'A cord with seven knots',known:[
    ['A loan among friends','An eranos was collected from friends and paid back in parts, as a rule probably without interest.','Demosthenes 53.8–12; Theophrastos, Characters 15.7, 17.9; studies differ on the details'],
    ['Ransom','A man of property who had been captured asked his neighbour for money and collected an eranos to pay his ransom.','Demosthenes 53.6–11, about 366 BCE'],
    ['Caught at Mytilene','In the summer of 406 Konon lost thirty ships off Mytilene. Their crews got away to land.','Xenophon, Hellenika 1.6.16–18'],
  ],ours:'Nikon and his brother, the sum, and the cord. That a rower was taken there and sold on is our guess.'},
  'm-bank':{title:'Somebody who knows him',known:[
    ['What a banker wrote down','The name of the man who left the money, the sum, and to whom it was to be paid. If they did not know that man by sight, they added who would introduce him and point him out.','Demosthenes 52.4, about 369 BCE'],
    ['Tables in the Agora','Sokrates could be heard talking at the bankers’ tables.','Plato, Apology 17c'],
  ],ours:'Stephanos, both men called Lysis, and the loan without interest.'},
  'm-charcoal':{title:'Heavier than it looks',known:[
    ['Charcoal from Acharnai','Aristophanes has a chorus of old charcoal-burners from Acharnai, and a coal basket taken hostage.','Aristophanes, Acharnians 211–214, 325–351'],
    ['Wet wool','In the Frogs a poet is mocked for putting a river into the scales, as wool-sellers wet their wool.','Aristophanes, Frogs 1382–1388'],
  ],ours:'Tibeios, the cook and the wedding. That charcoal was wetted too is our guess.'},
  'm-bell':{title:'The man who fainted',known:[
    ['Watering the fish','A comic poet tells how fishmongers, who were forbidden to wet their fish, staged a fight. One lay down among the fish as if struck, somebody called for water, and it went over him and the fish.','Xenarchos, The Purple-shell, in Athenaios 6.225c–d; fourth century BCE'],
    ['The bell','A story set at Iasos has everybody run from a concert when the bell of the fish market rings, except a man who is hard of hearing.','Strabo 14.2.21'],
  ],ours:'Gryllion and the officer. That the rule existed in 406, and that Athens had such a bell, is inferred from these later stories. The comedy has a brawl. We left it out.'},
  'm-cloak':{title:'A darn in red wool',known:[
    ['A capital matter','Cloak-thieves belonged to the criminals who could be led off to the Eleven and put to death if they confessed.','Aristotle, Ath. Pol. 52.1; Xenophon, Memorabilia 1.2.62'],
    ['Bath and wrestling ground','Thefts there were treated with special severity. A law ascribed to Solon named the Lykeion, the Akademy and Kynosarges.','Demosthenes 24.113–114'],
  ],ours:'Praxo, her son and his ears, and Sostratos’s bad conscience.'},
  'm-tester':{title:'Red at the edge',known:[
    ['Bad new coins','A comedy performed in January 405 compares good citizens with the old silver and the new gold, and bad ones with the wretched bronze struck only yesterday.','Aristophanes, Frogs 718–733'],
    ['A hoard in Piraeus','Thousands of coins with a bronze core under silver were found there in 1902. They weigh 15 to 25 per cent too little.','J. H. Kroll, GRBS 17 (1976) 329–341'],
    ['The tester','A law of 375/4 has a public tester sit among the tables. He cuts through what has a core of bronze or lead. Good foreign silver he gives back.','Law of Nikophon, RO 25'],
  ],ours:'Leukon, Molon and the pay table. Whether the coins of the hoard are the bronze of the comedy is disputed: Kroll says yes, Giovannini (GRBS 16, 1975) sees a forger’s stock beside plain bronze small change. A tester as early as 406 is likely, not proved. How silver and copper were exchanged is a game choice.'},
};
export const lessons={
  'm-owl':{title:'Drachmas, or owls?',text:'Both. Athenians counted in obols and drachmas, six obols to the drachma. The big coin of four drachmas was called an owl, after its bird. It was good silver from Laureion, and merchants could sell it at a gain anywhere. With the Spartans at Dekeleia the mines brought in little, and owls grew scarce.',source:'Aristophanes, Birds 1105–1108; Xenophon, Ways and Means 3.2 and 4.25; Thucydides 6.91 and 7.27',sure:'attested'},
  'm-measure':{title:'The city’s bronze',text:'Whoever doubted a measure could have it tried. Officers chosen by lot watched over goods, weights and measures, and official measures stood ready. The trust of the market lay in a bronze vessel that nobody owned.',source:'Aristotle, Ath. Pol. 51.1–2; Agora X. The scene of a customer’s own test is ours.',sure:'inferred'},
  'm-eranos':{title:'A loan among friends',text:'An eranos was money put together by friends and paid back in parts, as a rule probably without interest. It paid ransoms, dowries and debts. Nobody was forced to give. Everybody knew who had not.',source:'Demosthenes 53.8–12; Theophrastos, Characters 15.7, 17.9',sure:'attested'},
  'm-bank':{title:'A name and a face',text:'A banker wrote down who had left money, how much, and who was to have it. If he did not know the man, he added who would point him out. There were no papers to show. A man was who others said he was.',source:'Demosthenes 52.4',sure:'attested'},
  'm-wet':{title:'What water weighs',text:'Wool-sellers were known for wetting their wool, so that it weighed more. The audience of the Frogs in January 405 knew the joke at once. Whoever buys by weight lifts first, and then feels underneath.',source:'Aristophanes, Frogs 1386–1388. For charcoal it is our guess.',sure:'inferred'},
  'm-faint':{title:'Fresh as this morning',text:'Fishmongers were the villains of comedy: dear, rude and inventive. One poet tells how they got round a ban on wetting fish. One of them lay down among the fish, and the others poured water over him.',source:'Xenarchos in Athenaios 6.225c–d, fourth century. A ban in 406 is inferred.',sure:'inferred'},
  'm-cloak':{title:'The price of a cloak',text:'A cloak cost a skilled man two or three weeks’ wages, and it was his coat by day and his blanket by night. Whoever was caught stealing one could be led to the Eleven, and if he confessed he could be put to death.',source:'Aristotle, Ath. Pol. 52.1; Xenophon, Memorabilia 1.2.62; prices: D. B. Thompson, An Ancient Shopping Center (Agora Picture Book 12)',sure:'attested'},
  'm-plated':{title:'The new bronze',text:'By January 405 bad bronze went round in Athens, and people kept their silver at home. A comedy says so, and says the same of new citizens and old ones. Whether that bronze wore a silver skin, like thousands of light coins found in Piraeus, is disputed. The scales tell such coins from silver.',source:'Aristophanes, Frogs 718–737, Ekklesiazousai 815–822; Kroll, GRBS 1976; against: Giovannini, GRBS 1975',sure:'disputed'},
};
