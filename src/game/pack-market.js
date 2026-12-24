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
  {id:'wax',do:'find',thing:'m-wax',at:T.bronze,prompt:'Feel the bottom of the wooden one',task:'Find out where the finger has gone',where:'It is short by a finger, every time. The wood is honest outside.'},
  {id:'tell',do:'talk',scene:'m-weight-wax',at:at('kallisto'),takes:'m-choinix',task:'Take the measure back to Kallisto',where:'She has not sold anything since.'},
  {id:'end',do:'talk',scene:'m-weight-end',at:S.timarete,task:'Tell Timarete',where:'Beside the meal, with her bag.',note:'A finger of wax, forty years old. It had fed five children.'},
 ],reward:{name:{market:7},skill:{trade:1.5},goods:{beans:1}},lesson:'m-measure'},
 {id:'m-eranos',side,title:'A cord with seven knots',tale:'Nikon is collecting among his friends, and he does not know how to ask.',steps:[
  {id:'own',do:'life',want:{obols:12},only:{mEranosJob:'two'},reward:{obols:-12,why:'Two drachmas on Nikon’s cord'},task:'Put in two drachmas',where:'Out of his own purse. Nikon ties a sixth knot.'},
  {id:'smikros',do:'talk',scene:'m-eranos-smikros',at:at('smikros'),task:'Ask Smikros for what he promised',where:'The potter, in the middle row of the market.'},
  {id:'sostratos',do:'talk',scene:'m-eranos-sostratos',at:at('sostratos'),task:'Ask Sostratos',where:'Cloaks, worn once. South end of the market.'},
  {id:'bring',do:'carry',item:'m-cord',thing:'m-cord',at:S.nikon,prompt:'Give Nikon the cord and the money',task:'Bring it to Nikon',where:'He is pretending to look at the road.'},
  {id:'end',do:'talk',scene:'m-eranos-end',at:S.nikon,task:'Speak to Nikon',where:'He is counting with his lips.',note:'Seven knots. One of them was tied by a man who wishes to be known as a miser.'},
 ],reward:{name:{market:6,harbour:4}},lesson:'m-eranos'},
 {id:'m-bank',side,title:'Somebody who knows him',tale:'A deposit lies at Stephanos’s table. A man has come for it. Nobody can say who he is.',steps:[
  {id:'lysis',do:'talk',scene:'m-bank-lysis',at:S.lysis,task:'Speak to the man who wants the money',where:'By the steps of the stoa. He is standing very straight.'},
  {id:'zopyros',do:'talk',scene:'m-bank-zopyros',at:at('zopyros'),task:'Ask Zopyros the wine-seller about Lysis',where:'All the skippers drink at his counter.'},
  {id:'again',do:'talk',scene:'m-bank-truth',at:S.lysis,task:'Go back to Lysis',where:'He has not sat down.'},
  {id:'tablet',do:'carry',item:'m-word',thing:'m-tablet',at:T.bank,prompt:'Give the changer your answer',takes:'m-word',task:'Tell Stephanos who the man is',where:'He has the tablet open.'},
  {id:'end',do:'talk',scene:'m-bank-end',at:T.bank,task:'Hear what Stephanos says',where:'He takes his time.',note:'Two men called Lysis, after one grandfather. The money knew only one of them.'},
 ],reward:{name:{market:6},obols:4,skill:{word:1}},lesson:'m-bank'},
 {id:'m-charcoal',side,title:'Heavier than it looks',tale:'It is going to rain on Tibeios’s charcoal, and he is not as sorry as he should be.',steps:[
  {id:'sack',do:'find',thing:'m-pile',at:S.sack,gives:'m-sacks',prompt:'Take a dry sack',task:'Get the dry sacks under the roof',where:'The pile behind his stand. The sky over the Pnyx is the colour of slate.'},
  {id:'roof',do:'carry',item:'m-sacks',thing:'m-roof',at:S.roof,prompt:'Set it down under the awning',takes:'m-sacks',task:'Bring it under cover',where:'Two steps from the fishmonger’s bench.'},
  {id:'two',do:'find',thing:'m-pile',at:S.sack,gives:'m-sacks',prompt:'Take the next one',task:'Fetch another',where:'The top one is wet already. It weighs like a child.'},
  {id:'roof2',do:'carry',item:'m-sacks',thing:'m-roof',at:S.roof,prompt:'Set it down beside the first',takes:'m-sacks',task:'Bring it under cover',where:'Beside the first.'},
  {id:'cook',do:'talk',scene:'m-charcoal-cook',at:S.cook,task:'See what the cook wants',where:'He has put his hand on the wrong sack.'},
  {id:'end',do:'talk',scene:'m-charcoal-end',at:at('tibeios'),task:'Speak to Tibeios',where:'He is rubbing his nose, which does not help.',note:'Water costs nothing and weighs a good deal. People have always noticed.'},
 ],reward:{obols:5,goods:{charcoal:1},name:{market:4},skill:{trade:1}},lesson:'m-wet'},
 {id:'m-bell',side,title:'The man who fainted',tale:'Gryllion means to be ill for a short while, and needs somebody with a bucket.',steps:[
  {id:'bucket',do:'find',thing:'m-bucket',at:S.bucket,gives:'m-bucket',prompt:'Pick up the bucket',task:'Take the bucket',where:'By the next stand, and already full. He has thought of everything.'},
  {id:'fall',do:'carry',item:'m-bucket',thing:'m-faint',at:at('gryllion'),prompt:'Come running',takes:'m-bucket',task:'Be there with the water when he falls',where:'He puts a hand to his forehead. He is not good at it.'},
  {id:'faint',do:'talk',scene:'m-bell-faint',at:at('gryllion'),task:'Do something with the water',where:'Everybody is looking.'},
  {id:'end',do:'talk',scene:'m-bell-end',at:at('gryllion'),task:'Speak to Gryllion',where:'He has recovered. So have the fish.',note:'Fish may not be watered. Nobody has forbidden watering a fishmonger.'},
 ],reward:{goods:{fish:2},name:{market:4}},lesson:'m-faint'},
 {id:'m-cloak',side,title:'A darn in red wool',tale:'Praxo has seen her son’s cloak. It is on a stall, and it costs seven drachmas.',steps:[
  {id:'stall',do:'talk',scene:'m-cloak-stall',at:at('sostratos'),task:'Ask Sostratos about the brown cloak',where:'He has hung it behind the others.'},
  {id:'look',do:'find',thing:'m-cloak',at:at('sostratos'),prompt:'Look under the arm',gives:'m-cloak',task:'Look for the darn',where:'Red wool, under the left arm, she said. Sewn by a left-handed woman.'},
  {id:'who',do:'talk',scene:'m-cloak-who',at:at('sostratos'),task:'Ask who sold it',where:'He has stopped smiling.'},
  {id:'back',do:'carry',item:'m-cloak',thing:'m-cloakback',at:S.praxo,prompt:'Put the cloak in her arms',takes:'m-cloak',task:'Bring Praxo the cloak',where:'She has not dared to come nearer.'},
  {id:'end',do:'talk',scene:'m-cloak-end',at:S.praxo,task:'Tell her what you know, or do not',where:'She has found the darn with her thumb.',note:'She knew before she asked. One darns for the same shoulders for years.'},
 ],reward:{name:{market:6},goods:{figs:1}},lesson:'m-cloak'},
 {id:'m-tester',side,title:'Red at the edge',when:{day:['Poseideon',1]},tale:'Since the winter there has been bronze where silver should be. Leukon has two eyes and a queue.',steps:[
  {id:'tray',do:'work',work:'Coins',with:{seed:'red',n:12},at:T.tester,need:.6,prompt:'Sit down and take a tray',again:'Leukon tips the tray out and fills it again. “Once more. Listen to them.”',task:'Test a tray of coins for Leukon',where:'Good ones into the bag. Bronze is cut. Good silver from abroad goes back to its owner.'},
  {id:'molon',do:'talk',scene:'m-tester-molon',at:S.molon,task:'See to the next man',where:'He has one crutch and one coin.'},
  {id:'owl',do:'life',want:{obols:0},only:{mTester:'swap'},reward:{obols:-24,why:'An owl, for one that was not'},task:'Put the bronze one away',where:'It lies in his hand and weighs too little.'},
  {id:'end',do:'talk',scene:'m-tester-end',at:T.tester,task:'Speak to Leukon',where:'He is sharpening the chisel.',note:'One cut, and everybody can see what it is. It does not say who made it.'},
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
    ['m-timarete','You have young eyes. How much is in that bag?'],['lykos','Meal for four days.'],['m-timarete','It is meal for three and a half. It has been three and a half since spring.'],
    ['lykos','Perhaps you eat more.'],['m-timarete','I am seventy-one. I eat less every day, and it still does not come out.'],
    {choose:'mWeightJob',options:[
      {say:'I’ll look at her measure.',value:'look',then:[['m-timarete','Look at it, yes. I don’t say that she cheats. I say that I can count to four.']]},
      {say:'Why don’t you tell the officers?',value:'why',then:[['m-timarete','Because then it is a matter. I have bought from her for forty years. From her mother, before that.'],['lykos','I’ll look at it first.']]},
      {say:'I’ve no time for beans.',value:'no',then:[['m-timarete','No. That is what one needs young eyes for as well.']]},
    ]}]},
  'm-weight-stall':{who:['m-kallisto','lykos'],beats:[
    ['m-kallisto','Heaped or level?'],['lykos','I want to borrow the measure.'],{pause:1.4,say:'She stops with her hand in the beans.'},
    ['m-kallisto','Did Timarete send you?'],['lykos','She says it doesn’t come out.'],['m-kallisto','It was my mother’s. There was no more honest woman between here and the harbour. Ask anybody.'],
    ['lykos','Then the bronze will say so too.'],['m-kallisto','Take it. Go on, take it. And bring it back before noon, I have to live.'],
  ]},
  'm-weight-wax':{who:['m-kallisto','lykos'],beats:[
    ['lykos','There is wax in the bottom. A finger of it. It is as hard as horn.'],{pause:2.4,say:'She puts her own finger in, and leaves it there.'},
    ['m-kallisto','That’s not mine.'],['lykos','No. It has a thumb in it. A small one.'],['m-kallisto','She had small hands.'],
    {pause:1.6,say:'Somebody asks for beans, and goes away again.'},
    ['m-kallisto','There were five of us, and no father. She used to say, the gods fill it up at the bottom.'],
    {choose:'mWeight',options:[
      {say:'Scrape it out. Nobody needs to know.',value:'scrape',then:[['m-kallisto','Give me the knife.'],{pause:2,say:'It comes out in one piece. She does not throw it away.'},['m-kallisto','I will heap it for the old one until the new moon. She will think that I’ve gone soft.']]},
      {say:'The officers will have to see it.',value:'officer',then:[['m-kallisto','Yes. Yes, I suppose that is what they’re for.'],['m-kallisto','I will go myself. If one goes by oneself it is ten drachmas. If one is fetched, it is ten drachmas and everybody watches.']]},
      {say:'You didn’t know?',value:'asked',then:[['m-kallisto','I knew that a bag of beans lasted longer with other people’s measures. I thought that they were mean, and heaped it to spite her.'],['m-kallisto','One doesn’t put one’s hand in the bottom of one’s mother.'],['lykos','Scrape it out.'],['m-kallisto','I’m scraping.']]},
    ]}]},
  'm-weight-end':{who:['m-timarete','lykos'],beats:[
    {if:{mWeight:'officer'},then:[['lykos','It was short. She has gone to the officers herself.'],['m-timarete','Herself. That she did not get from her mother.']],else:[['lykos','It will come out from now on.'],['m-timarete','It was the wax, then.']]},
    ['lykos','You knew?'],['m-timarete','I was standing there when her mother put it in. She had one at the breast, and four on the ground.'],
    ['lykos','And you paid for forty years.'],['m-timarete','I had bread, in those years. Now I have half a day too little, so I thought, it’s enough. She’s been brought up.'],
  ]},
  // ---- the cord ----
  'm-eranos-ask':{who:['m-nikon','lykos'],beats:[
    ['m-nikon','Can you carry something for me? It weighs nothing. That’s the trouble with it.'],{pause:1.2,say:'A cord, with five knots in it.'},
    ['m-nikon','My brother was taken at Mytilene. There’s a man on Chios who wants sixty drachmas for him. My friends put together. One knot is one friend.'],
    ['lykos','You’ve got five.'],['m-nikon','Two more have promised, and I can’t ask them again. I can carry a mule. I can’t do this.'],
    {choose:'mEranosJob',options:[
      {say:'I’ll put in two drachmas myself, and ask the others.',value:'two',then:[['m-nikon','You don’t even know him.'],['lykos','He is short of a boat. I know that much.']]},
      {say:'I’ll ask them for you. I have nothing to put in.',value:'ask',then:[['m-nikon','Asking is the heavy part.']]},
      {say:'I don’t lend.',value:'no',then:[['m-nikon','No. I only asked whether you carry.']]},
    ]},
    {if:{mEranosJob:['two','ask']},then:[['m-nikon','Smikros the potter. And Sostratos, with the cloaks. Sostratos will say no. He says no to everybody.']]},
  ]},
  'm-eranos-smikros':{who:['m-smikros','lykos'],beats:[
    ['m-smikros','Ah. The cord.'],['lykos','You promised eight drachmas.'],['m-smikros','I promised at dinner. At dinner I have eight drachmas.'],{pause:1.3,say:'He counts out five, and then a sixth, from a different jar.'},
    ['m-smikros','He pays it back a bit every month, and one doesn’t ask for more than one gave. That’s how it goes, among friends. So I can’t even grumble about the interest.'],['lykos','You can grumble about the brother.'],['m-smikros','He still owes me a jug.'],
  ]},
  'm-eranos-sostratos':{who:['m-sostratos','lykos'],beats:[
    ['m-sostratos','No.'],['lykos','I haven’t said anything.'],['m-sostratos','You have a cord in your hand. Tell him no. Say it loudly, so that the row can hear it.'],
    {pause:2,say:'He folds a cloak, badly, and there is something inside it.'},
    ['m-sostratos','Twenty. Do not look at it. If it gets about that I lend, I shall have the whole of Kollytos here before evening.'],['lykos','What do I tell him?'],
    ['m-sostratos','That there was a man who once bought his brother’s cloak from him for three drachmas, and got eleven for it. And that this man is a miser.'],
  ]},
  'm-eranos-end':{who:['m-nikon','lykos'],beats:[
    ['m-nikon','That’s more than sixty.'],{if:{mEranosJob:'two'},then:[['lykos','Two of it are mine.']],else:[]},['m-nikon','This one isn’t Smikros’s knot. Who ties like that?'],
    {choose:'mEranos',options:[
      {say:'Sostratos. Say nothing, he would die of it.',value:'told',then:[['m-nikon','Sostratos.'],{pause:1.6,say:'He looks over to the cloaks. Somebody there is shouting that he gives nothing to anybody.'},['m-nikon','I’ll shout back. He will like that.']]},
      {say:'A man who wants to be taken for a miser.',value:'miser',then:[['m-nikon','I know nine of those.'],['lykos','Then be polite to nine.']]},
      {say:'I’m not to say.',value:'silent',then:[['m-nikon','Then I’ll pay it back to you, and you’ll find the hole it came out of.']]},
    ]},
    ['m-nikon','I pay it off at every new moon. If I forget, pull the cord.'],
  ]},
  // ---- the deposit ----
  'm-bank-ask':{who:['m-stephanos','lykos'],beats:[
    ['m-stephanos','You are the one who came out of the sea. People know your face, and you know people’s. I need somebody like that for as long as it takes to boil an egg.'],
    ['m-stephanos','A skipper from Herakleia left forty drachmas here. I wrote down: to be paid to Lysis. And now there is a Lysis. He is standing over there. I have never seen him in my life.'],
    {choose:'mBankJob',options:[
      {say:'I’ll ask about him.',value:'ask',then:[['m-stephanos','Good. A tablet knows names. It does not know noses.']]},
      {say:'Why not simply pay him?',value:'why',then:[['m-stephanos','Because if a second Lysis comes tomorrow I pay twice. I need a man who points at him and says, that one. And whose name I write beside it.'],['lykos','I’ll ask about him.']]},
      {say:'I don’t point at people.',value:'no',then:[['m-stephanos','A good rule. It will not make you rich.']]},
    ]}]},
  'm-bank-lysis':{who:['m-lysis','lykos'],beats:[
    ['m-lysis','I am Lysis, son of Damon. How often do I have to say it?'],['lykos','Until somebody else says it.'],['m-lysis','The money is for Lysis, son of Damon. A skipper owed it. For pitch, and a rudder.'],
    ['lykos','Which rudder?'],{pause:1.8,say:'He looks at his hands. There is no pitch on them, and there never was.'},['m-lysis','The big one.'],
  ]},
  'm-bank-zopyros':{who:['m-zopyros','lykos'],beats:[
    ['lykos','Do you know a Lysis, son of Damon? He sells pitch.'],['m-zopyros','Sold. A loud man, one ear. He drank it neat and paid for it neat.'],['lykos','The one at the bank has two ears.'],
    ['m-zopyros','Then it’s the other one. There were two brothers, Damon and Damon’s brother, and both of them called a boy after the old man. It was always, Lysis with the ear, and Lysis with the books.'],
    ['lykos','And the one without the ear?'],['m-zopyros','He rowed. In the summer.'],{pause:1.6,say:'He turns a cup over, and does not fill it.'},['m-zopyros','There’s a wife, in Phaleron. And something small.'],
  ]},
  'm-bank-truth':{who:['m-lysis','lykos'],beats:[
    ['lykos','You sell books.'],{pause:1.6,say:'He sits down on the step after all.'},['m-lysis','I copy them. My cousin sold the pitch.'],['lykos','He was on one of the ships.'],
    ['m-lysis','She went to the bank. They told her, it says Lysis here, and you are not Lysis. She said, he is under the water. They said, then he should send somebody.'],['m-lysis','So I thought, I am Lysis. It isn’t even a lie. I’d have carried it to Phaleron tonight.'],
    {choose:'mBank',options:[
      {say:'I’ll say that you’re the man.',value:'vouch',then:[['m-lysis','They will write your name beside mine.'],['lykos','It’s a new name. It can stand something.']]},
      {say:'I’ll tell Stephanos how it is.',value:'truth',then:[['m-lysis','Then she waits until there are witnesses, and a guardian, and a month with a festival in it.'],['lykos','Then I’ll tell him that as well.']]},
      {say:'Where in Phaleron?',value:'where',then:[['m-lysis','Behind the salt pans. A blue door. You can come along and watch me put it on the table.'],['lykos','I’ll say that you’re the man. And I know the door.']]},
    ]}]},
  'm-bank-end':{who:['m-stephanos','lykos'],beats:[
    {if:{mBank:'truth'},then:[['m-stephanos','Dead. And this one is the cousin.'],['lykos','She can’t wait for a month.'],['m-stephanos','A bank that has a heart is a bank that has a hole.'],{pause:2,say:'He rubs something out and writes something in.'},['m-stephanos','I lend the widow forty drachmas until the money is hers. Without interest. If you tell anybody, I shall say that you drink.']],
      else:[['m-stephanos','That one?'],['lykos','That one. Lysis.'],{pause:1.8,say:'He writes both names and turns the tablet, so that it can be seen. He is slow with it.'},['m-stephanos','The skipper told me that his man had one ear.'],['lykos','Then why do you pay?'],['m-stephanos','Because it says Lysis here, and somebody has pointed at him. And because I also know where Phaleron is.']]},
  ]},
  // ---- charcoal ----
  'm-charcoal-ask':{who:['m-tibeios','lykos'],beats:[
    ['m-tibeios','Smell that? Rain. Within the hour.'],['lykos','Your sacks are standing in the open.'],['m-tibeios','I have a back like a gate. It opens in one direction.'],
    {choose:'mCharcoalJob',options:[
      {say:'I’ll carry them in.',value:'carry',then:[['m-tibeios','Two or three of the dry ones. The wet ones can stay. There’s no hurry about the wet ones.']]},
      {say:'What do you pay?',value:'pay',then:[['m-tibeios','Five obols and a sack. I would do it for less, if I could do it.'],['lykos','Then I’ll do it.']]},
      {say:'I’ve only just washed.',value:'no',then:[['m-tibeios','People always say that.']]},
    ]}]},
  'm-charcoal-cook':{who:['m-cook','lykos'],beats:[
    ['m-cook','This one. It’s the heaviest. I have a wedding for sixty.'],{pause:1.4,say:'It is one of those that have been left outside. A little water runs out at the bottom.'},
    ['m-cook','He sells it by weight, so I take a heavy one. I’m not stupid.'],
    {choose:'mCharcoal',options:[
      {say:'It’s wet. Take one from under the roof.',value:'cook',then:[['m-cook','Wet?'],['m-cook','Then I’d have paid for the rain.'],{pause:1.2,say:'Tibeios, at the front, is suddenly very busy.'}]},
      {say:'Ask him to weigh it again tomorrow.',value:'hint',then:[['m-cook','Tomorrow is the wedding.'],{pause:1.4,say:'He looks at the puddle. One can see it reaching him.'},['m-cook','Oh. Oh, the dog.']]},
      {say:'Nothing. It’s not my charcoal.',value:'silent',then:[['m-cook','What are you looking at me like that for?'],['lykos','I hope it’s a good wedding.']]},
    ]}]},
  'm-charcoal-end':{who:['m-tibeios','lykos'],beats:[
    {if:{mCharcoal:'silent'},then:[['m-tibeios','You said nothing.'],['lykos','No.'],['m-tibeios','It will smoke. Sixty people with red eyes, and they’ll think it’s from joy.'],{pause:1.5,say:'He does not look as if he enjoyed it.'},['m-tibeios','I’ll run after him. Hold this. No, you go home. I’ll run.']],
      else:[['m-tibeios','You’ve cost me four obols.'],['lykos','The rain would have made them for you.'],['m-tibeios','The wool people do it, too. Everybody laughs at them for it, in the theatre and everywhere. Nobody laughs at charcoal.'],['m-tibeios','I left them out on purpose. I thought, let the sky do it, then it isn’t me.']]},
    ['m-tibeios','Here. Five, and a dry one. Knock on it, if you don’t believe me.'],
  ]},
  // ---- the bell and the bucket ----
  'm-bell-ask':{who:['m-gryllion','lykos'],beats:[
    ['m-gryllion','Look at them. Since dawn. Another hour of this sun, and I can sell them as shoes.'],['lykos','Put water on them.'],['m-gryllion','That is just what one may not do. Whoever waters his fish makes old ones look young. The officers walk up and down.'],
    ['m-gryllion','But if a man were taken ill. And fell. And somebody came with a bucket, out of the goodness of his heart. Where would I fall?'],['lykos','On the fish.'],['m-gryllion','You’re not as slow as they say.'],
    {choose:'mBellJob',options:[
      {say:'When do you fall?',value:'when',then:[['m-gryllion','When you’ve got the bucket. Don’t run until I’m lying down. It’s a matter of trust.']]},
      {say:'And if the officer comes?',value:'officer',then:[['m-gryllion','Then I’ll be very ill.'],['lykos','I’ll fetch the bucket.']]},
      {say:'Drown them yourself.',value:'no',then:[['m-gryllion','They came from there. It’s the last thing that would surprise them.']]},
    ]}]},
  'm-bell-faint':{who:['m-gryllion','lykos'],beats:[
    {pause:2.2,say:'He says “Oh”, quite softly, and lies down among the sprats with some care.'},{pause:1.4,say:'A ring of people. In the second row, a red cloak: the officer.'},
    {choose:'mBell',options:[
      {say:'(All of it over the fish. He is lying among them.)',value:'fish',then:[{pause:1.8,say:'It is astonishing how much a bucket holds. The sprats shine. Gryllion opens one eye, and shuts it again.'},['m-gryllion','Where am I?']]},
      {say:'(All of it into his face.)',value:'face',then:[{pause:1.8,say:'He sits up like a man who has been called by name. Not one fish is wet.'},['m-gryllion','That was cold.'],['lykos','You were very ill.']]},
      {say:'(Ask the officer to hold his head.)',value:'head',then:[{pause:2,say:'The officer kneels down in the sprats, because one does that. Then the water comes, over the fish, over Gryllion, and over the city of Athens.'},['m-gryllion','Oh, look. It’s wet everywhere.']]},
    ]}]},
  'm-bell-end':{who:['m-gryllion','lykos'],beats:[
    {if:{mBell:'face'},then:[['m-gryllion','That was meant for them.'],['lykos','I know who it was meant for.'],['m-gryllion','They all bought something. Out of pity. I’ve sold the whole tray, dry. I shall have to be ill more often.']],
      else:[['m-gryllion','Look at them. Like this morning.'],['lykos','They’re from this morning.'],['m-gryllion','From this morning, and they’ve had a hard day. Like everybody.'],{if:{mBell:'head'},then:[['m-gryllion','The officer bought a dish of them. He said that he was attached to them now.']],else:[]}]},
    ['m-gryllion','Two dishes for you. Eat them today. I say that as a friend.'],
  ]},
  // ---- the cloak ----
  'm-cloak-ask':{who:['m-praxo','lykos'],beats:[
    ['m-praxo','Don’t look round. The brown one, behind the good ones.'],['lykos','A cloak.'],['m-praxo','My son’s. It was gone from the wrestling ground, on the sixth. He came home in his tunic and said nothing for two days.'],
    ['lykos','There are many brown ones.'],['m-praxo','Under the left arm there’s a darn. In red, I had nothing else. And I sew with the left hand, so it runs the wrong way.'],
    {choose:'mCloakJob',options:[
      {say:'I’ll look under the arm.',value:'look',then:[['m-praxo','He asks seven drachmas for it. I’d have to buy it, and I can’t, and if I shout I’m a woman who shouts.']]},
      {say:'Go to the magistrates.',value:'law',then:[['m-praxo','For cloaks from the wrestling ground? Do you know what they do with somebody who’s caught at that?'],['lykos','No.'],['m-praxo','Then look under the arm first.'],['lykos','I’ll look.']]},
      {say:'A cloak is a cloak.',value:'no',then:[['m-praxo','You’ve never made one.']]},
    ]}]},
  'm-cloak-stall':{who:['m-sostratos','lykos'],beats:[
    ['m-sostratos','Worn once. By a careful man.'],['lykos','The brown one behind it.'],['m-sostratos','That is reserved.'],['lykos','For whom?'],['m-sostratos','For somebody who doesn’t ask.'],
    {pause:1.4,say:'He takes it down all the same. A stall is a stall.'},
  ]},
  'm-cloak-who':{who:['m-sostratos','lykos'],beats:[
    ['lykos','Red wool, left-handed. This was taken from the wrestling ground.'],['m-sostratos','Quietly. Quietly. I paid three drachmas for it, to an honest face.'],['lykos','What did the face look like?'],
    {pause:1.8,say:'He looks over at the woman by the plants, and then for a long time at the cloak.'},
    ['m-sostratos','Sixteen or so. Ears like jug handles. He was shivering, and he said that it was his to sell. He showed me the darn himself. “My mother did that,” he said.'],
    ['lykos','What did he want the money for?'],['m-sostratos','He had chalk on his fingers and three friends round the corner. Knucklebones, I should think. Take it. Take it with you. I have never seen it.'],
  ]},
  'm-cloak-end':{who:['m-praxo','lykos'],beats:[
    ['m-praxo','That’s it. That’s my darn. Who had it? Did he say who brought it?'],
    {choose:'mCloak',options:[
      {say:'He couldn’t remember a face.',value:'silent',then:[['m-praxo','No.'],{pause:2,say:'She turns the cloak over. She folds it with the darn inside.'},['m-praxo','Somebody with big ears, I expect.']]},
      {say:'A boy. He was proud of the darn.',value:'boy',then:[{pause:2.2,say:'She says nothing for as long as it takes to fold a cloak.'},['m-praxo','He has his father’s ears. His father couldn’t leave a game either.'],['m-praxo','I’ll hang it on the hook. He can find it there. Then we’ll both know, and we need not say it.']]},
      {say:'Ask your son. Ask him gently.',value:'ask',then:[['m-praxo','I’ve known since the second day. I hoped that you’d come back and say it was a Thracian.'],['lykos','It wasn’t.'],['m-praxo','No. It’s never a Thracian.']]},
    ]},
    ['m-praxo','Figs. They’re from our own tree. He picks them, one has to say that for him.'],
  ]},
  // ---- red at the edge ----
  'm-tester-ask':{who:['m-leukon','lykos'],beats:[
    ['m-leukon','Next. You haven’t got a coin. What do you want?'],['lykos','What’s in the box?'],['m-leukon','False ones. Bronze, with a skin on it. From three hundred paces it is an owl, from two it is an owl, and in the hand it’s a button.'],
    ['m-leukon','The honest copper I don’t mind. It says what it is. These say something else. Some people tell you that the city struck them itself. Some say thieves. I don’t say anything. I cut.'],
    {choose:'mTesterJob',options:[
      {say:'Show me how one sees it.',value:'show',then:[['m-leukon','Look at the edge, where it rubs. Let it fall, and listen. If you still don’t know, weigh it. The scales have no cousins.']]},
      {say:'I’ll sit with you for a tray.',value:'sit',then:[['m-leukon','Sit on that side. You’re standing in my light.']]},
      {say:'Not today.',value:'no',then:[['m-leukon','Then stand aside. Next.']]},
    ]}]},
  'm-tester-molon':{who:['m-molon','lykos'],beats:[
    ['m-molon','It’s good, isn’t it? It’s for the leg. They gave it to me at the pay table. One owl, for the leg.'],{pause:1.8,say:'It is light. There is a thin red line along the edge.'},
    {choose:'mTester',options:[
      {say:'It’s bronze. I have to cut it.',value:'cut',then:[{pause:1.6,say:'One blow. It is red inside.'},['m-molon','So.'],['m-molon','I was at Kyzikos, on the first bench. There I got a real one. One couldn’t buy anything with it there.']]},
      {say:'It’s good. (Give him an owl of your own for it.)',value:'swap',then:[{pause:1.8,say:'The coins change places. It is not difficult, for a man who has carried other people’s silver for half his life.'},['m-molon','You see? My wife said that it was light. She says that about me, too.']]},
      {say:'Go back to the pay table with it. I’ll come with you.',value:'back',then:[['m-molon','They said, next. They always say next.'],['lykos','There are two of us. They’ll have to say it twice.'],{pause:2,say:'It takes until the shade has reached the herms. Then a clerk opens a different box.'},['m-molon','That one sings. Even I can hear it.']]},
    ]}]},
  'm-tester-end':{who:['m-leukon','lykos'],beats:[
    {if:{mTester:'swap'},then:[['m-leukon','I count what comes out of the tray. There was one more bronze one than there should have been, and you’re poorer than you were.'],['lykos','It must have rolled under the bench.'],['m-leukon','It must have. Things do.']],
      else:[]},
    {if:{mTester:'cut'},then:[['m-leukon','You cut it clean. That was kind. A crooked cut gives hope.']]},{if:{mTester:'back'},then:[['m-leukon','You were away for an hour. I had eleven people here, and a goat.'],['lykos','He’s got a good one now.'],['m-leukon','Then there’s one bronze one back in the house it came from. Good.']]},
    ['m-leukon','Eight obols. All silver. Look at them. Go on, look at them, I shan’t be offended. Never be offended by that.'],
  ]},
};

/** What people say later, at a counter, about what he did. One line each, once. */
export const echoes=[
  {flag:'mWeight',is:'scrape',who:'plangon',text:'Kallisto heaps it now. I asked her whether she was ill.'},{flag:'mWeight',is:'scrape',who:'tibeios',text:'Is it true that you go about with other people’s measures? Mine is new. Quite new.'},
  {flag:'mWeight',is:'officer',who:'plangon',text:'She went by herself, and paid, and came back and sold beans. I would not have done it.'},{flag:'mWeight',is:'officer',who:'moschion',text:'The officers have been round. All the measures. They mentioned somebody who came out of the sea.'},
  {flag:'mWeight',is:'asked',who:'hermon',text:'Kallisto asked me for a root. Something for her mother’s grave that needs a lot of water.'},{flag:'mWeight',is:'asked',who:'tibeios',text:'Kallisto scraped something out of her measure with my knife. I got the knife back very clean.'},{flag:'mWeight',who:'kallisto',text:'Level. Look as long as you like. You are the only one who may.'},
  {flag:'mEranos',is:'told',who:'sostratos',text:'That porter shouted across to me that I was a miser. In front of everybody. I could have kissed him.'},{flag:'mEranos',is:'miser',who:'melitta',text:'Nikon carried my bales for nothing. He says he is being polite to nine people.'},{flag:'mEranos',is:'silent',who:'sostratos',text:'Nobody has thanked me. It worked.'},{flag:'mEranos',who:'smikros',text:'The brother is back. He has bought a jug. He still owes me the other one.'},{flag:'mEranos',who:'zopyros',text:'Two brothers drank here, one of them very thin. They wanted to pay for a man called Lykos. I said, he waters it.'},
  {flag:'mBank',is:'vouch',who:'hegias',text:'Lysis has copied something for you. He would not take a sheet for it. It is a list of ships.'},{flag:'mBank',is:'where',who:'parmenon',text:'There is a blue door in Phaleron. A woman there asked me whether I knew you. I said, by sight.'},{flag:'mBank',is:'truth',who:'zopyros',text:'Stephanos had a cup here, at noon. He says that you drink. I have never seen you finish one.'},{flag:'mBank',who:'moschion',text:'They say that your word is good at a bank. Is it for sale?'},{flag:'mBank',who:'zopyros',text:'I have turned his cup the right way up again. Lysis with the books came by, and drank it neat, out of respect. He was ill.'},
  {flag:'mCharcoal',is:'cook',who:'gryllion',text:'The cook sends his regards. Sixty guests, and not one of them coughed.'},{flag:'mCharcoal',is:'hint',who:'rhode',text:'That cook called Tibeios a dog in front of my dolls. They have heard worse.'},{flag:'mCharcoal',is:'silent',who:'gryllion',text:'Tibeios ran past here with a sack on his back. Ran. That back.'},{flag:'mCharcoal',who:'tibeios',text:'Dry. All of them. It is a terrible way to earn money.'},{flag:'mCharcoal',who:'kittos',text:'I get mine from Tibeios. Since the other day it burns.'},
  {flag:'mBell',is:'face',who:'rhode',text:'You are the one with the bucket. I have not laughed like that since my second husband.'},{flag:'mBell',is:'fish',who:'rhode',text:'Poor Gryllion. And so near to his own fish.'},{flag:'mBell',is:'head',who:'kleiso',text:'The officer smelled of sprats until the evening. He bought four garlands.'},{flag:'mBell',who:'sosibia',text:'They tell it even down here. A fishmonger who drowned on dry land.'},{flag:'mBell',who:'gryllion',text:'I feel a little faint. No, no. Only when I look at you.'},
  {flag:'mCloak',is:'silent',who:'hermon',text:'Praxo bought cress. She said that you have a bad memory for faces, and that it was the best thing about you.'},{flag:'mCloak',is:'boy',who:'dexias',text:'A boy with big ears carries hides for me now. He says he owes somebody three drachmas.'},{flag:'mCloak',is:'ask',who:'dexias',text:'A boy asked me for work. He said his mother had asked him gently. He was quite pale.'},{flag:'mCloak',who:'sostratos',text:'I ask them now where it comes from. They lie, of course. But I ask.'},{flag:'mCloak',who:'melitta',text:'A left-handed woman bought red wool from me. She said, one has to be able to find it again.'},
  // After the comedies of the Lenaia, 405: the parabasis of the Frogs sets the bronze coins beside the new citizens (718-737). The words are ours.
  {day:42,who:'zopyros',text:'They had it in the theatre. The city pays with its new bronze and votes with its new citizens, and has locked away the old ones of both. Everybody laughed. Then they looked round for one. I looked into my cup.'},
  {day:43,who:'plangon',text:'Copper. I have to take it. The bread does not mind what it is paid with, and I do not mind who pays. I heard what they said about you people in the theatre.'},
  {flag:'mTester',is:'cut',who:'zopyros',text:'Molon has the two halves on a string round his neck. He says that he has been paid twice.'},{flag:'mTester',is:'swap',who:'plangon',text:'The man with the crutch bought two loaves. He bit into the coin first, to show me how good it was.'},{flag:'mTester',is:'back',who:'moschion',text:'At the pay table they look into the box now before they say next.'},{flag:'mTester',who:'kittos',text:'Leukon came for a chisel. He says that you cut like somebody who is sorry.'},{flag:'mTester',who:'battos',text:'I am told you know silver. Then you will not mind if I look at yours.'},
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
