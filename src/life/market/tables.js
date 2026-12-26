// The people who deal in money and measure: the changer, the tester, the
// bronze measures and the officers of the market.
// Tables of bankers in the Agora: Plato, Apology 17c. Officers for goods and
// for measures: Aristotle, Ath. Pol. 51.1-2. The public tester sits among the
// tables: law of Nikophon, 375/4 (RO 25); that there was one in 406 is inferred.
import {say} from '../money.js';
import {open} from '../screen.js';
import {lower,purse} from './parts.js';
import {values,afoot,agio} from './coins.js';
import {byId} from './sellers.js';
const plain=(life,title,small,body)=>open(life,{title,small,kind:'market',body});
export function bank(life){
  const h=life.host.h,M=life.market,D=life.s.debts.find(d=>d.id==='stephanos'),big=48;let line='Turtles from Aigina, satyrs from Thasos, electron from Kyzikos, I take all of it. Put it down there, and I’ll tell you what it’s worth.';
  const draw=()=>{const d=life.s.debts.find(x=>x.id==='stephanos'),known=life.name.of('market')>=14;
    return [h('p.says',null,h('b',null,'Stephanos '),'“'+line+'”'),h('div.does',null,
      d?h('button.do.main',{onclick:()=>{line=life.settle('stephanos')?'Thank you. There, I’m rubbing it out. You see? All gone.':'That isn’t all of it.';again()},disabled:!life.purse.can(d.obols)},'Pay back '+say(d.obols)):
        h('button.do',{onclick:()=>{if(!known){line='I’m sorry, I don’t know you. Is there anybody in the market who’d speak for you? Then come back.';return again()}life.owe({id:'stephanos',to:'Stephanos the changer',obols:big+1,circle:'market',why:'The loan from Stephanos'});life.purse.earn(big,'A loan from Stephanos');line='Eight drachmas. I take a drachma in the mina for the month, so for you that’s one obol, and you bring it on the last day. I’ll just write that down.';again()}},'Borrow 8 drachmas, for an obol a month'),
      h('button.do',{onclick:()=>{line=afoot(life.s.slot)?'You won’t see many owls about just now. Everybody’s got one at home, under a stone, and they pay in copper. For ten in silver I’ll give you '+Math.floor(10*(1+agio(life.s.slot)*.85)*10)/10+' in copper today. And look at the silver, too, some of it’s bronze underneath. Some people say that’s thieves, and some say it’s the city.':M.mine.owl?'Is that yours? That’s a nice one. They don’t cut the dies like that any more.':'You can take an owl anywhere. I had one here with Egyptian writing scratched into it, and it’s as good as any other.';again()}},'Ask about owls'),
      ...(afoot(life.s.slot)?[h('button.do',{onclick:()=>{const n=Math.min(24,M.silver),g=M.change('copper',n);line=g?'An owl’s worth in, and '+say(g)+' in copper back. The bakers have to take that. Don’t try it on a ship.'.replace('An owl’s worth in',say(n)+' in silver in'):'You haven’t got any silver in there.';again()},disabled:M.silver<6},'Change silver into copper'),h('button.do',{onclick:()=>{const n=Math.min(36,M.copper),g=M.change('silver',n);line=g?say(g)+' in silver for '+say(n)+' in copper. I know, it’s dreadful. It’ll be worse tomorrow.':'That’s too little. It isn’t worth getting the box out.';again()},disabled:M.copper<6},'Change copper into silver')]:[]),
      h('button.do',{onclick:()=>{const m=M.mine;if(!m.bad.length){line=life.satchel.count('badowl')+life.satchel.count('baddrachma')?'You’ve shown me that one before. Take it over to Leukon.':'That’s all good silver. Nothing to worry about.'}else{const id=m.bad.shift();M.found(id);line='This one here. Hold it up to the light. You see that red bit? Once you’ve seen it, you can’t miss it.';life.learn('m-plated')}again()}},'Have the purse looked through')),purse(h,life)]};
  const again=()=>page.fill(...draw());const page=plain(life,'The changer’s table','South Stoa',draw());return page;
}
export function tester(life){
  const h=life.host.h,M=life.market,m=M.mine;let line=afoot(life.s.slot)?'Sit down. I’ve got three trays of it, and everybody says they had it from their cousin. Don’t breathe on the scales.':'Sit down. There isn’t much today, just foreign ones. Somebody tried it with a lead one.';
  const held=()=>['badowl','baddrachma'].filter(id=>life.satchel.has(id)),paid=()=>m.trayDay===life.s.slot;
  const work=()=>life.work('Coins',{seed:'day/'+life.s.slot,foreign:true},s=>{if(s==null)return;m.tested++;const pay=paid()?0:2+Math.round(s*5);life.skill.did('trade',s,1.2);if(pay){m.trayDay=life.s.slot;life.purse.earn(pay,'Coins tested, for Leukon');life.made('tester',s);life.name.add('market',1+2*s,'Sat with the tester.')}life.host.aside(s>.85?'Leukon: You’ve got a good eye. Have you done this before?':s>.5?'Leukon: Not bad. I’ll go over the rest of them myself.':'Leukon: That was a good one you’ve just cut in half. And that’s the man it belongs to, behind you.',6)});
  const draw=()=>[h('p.says',null,h('b',null,'Leukon '),'“'+line+'”'),h('div.does',null,h('button.do.main',{onclick:work},paid()?'Do another tray, for practice':'Take a tray'),
    ...held().map(id=>h('button.do',{onclick:()=>{life.satchel.take(id,1);life.name.add('market',4,'Took a bronze coin to the tester.');life.flags.passedBad??='tester';life.learn('m-plated');line='He sets the chisel on it and hits it once. It’s red inside. “Nobody’s going to get stuck with that one again. I’m sorry, that’s '+say(values[id])+' you’ve lost.”';again()}},'Have the '+(id==='badowl'?'owl':'drachma')+' cut through'))),purse(h,life)];
  const again=()=>page.fill(...draw());const page=plain(life,'The tester','At the tables',draw());return page;
}
export function bronze(life){
  const h=life.host.h,M=life.market,m=M.mine;let line='They’re bronze, chained to the block, and stamped with the city’s owl. Anybody can use them.';
  const draw=()=>{const open=m.pinch.filter(p=>!p.sure);return [h('p',null,line),h('div.does',null,...open.map(p=>h('button.do.main',{onclick:()=>{p.sure=true;line='It doesn’t come up to the rim. It’s a finger short, and he got it from '+byId.get(p.who).name+'.';life.learn('m-measure');life.skill.did('trade',.8,.8);again()}},'Pour in the '+lower(p.id)+' from '+byId.get(p.who).name)),
    ...(open.length?[]:Object.keys(life.satchel.all).filter(id=>['barley','wheat','beans','oil'].includes(id)).slice(0,1).map(id=>h('button.do.main',{onclick:()=>{line='It comes right up to the rim. He pours it back.';again()}},'Pour in his '+lower(id))))),m.pinch.some(p=>p.sure)?h('p.soft',null,'He can take that back to the counter, or to the officers.'):null]};
  const again=()=>page.fill(...draw());const page=plain(life,'The city’s measures','Anybody may use them',draw());return page;
}
export function officers(life){
  const h=life.host.h,M=life.market,m=M.mine;let line='If it’s about goods, go to my colleague on the left. If it’s about short measure, that’s me.';
  const draw=()=>[h('p.says',null,h('b',null,'The officer '),'“'+line+'”'),h('div.does',null,...m.pinch.filter(p=>p.sure).map(p=>h('button.do.main',{onclick:()=>{
      const s=byId.get(p.who),back=Math.max(1,Math.ceil(p.paid*.3));m.pinch=m.pinch.filter(x=>x!==p);m.cold[s.id]=life.s.slot+4;life.purse.earn(back,'Back from '+s.name);life.name.add('market',4,'Poured '+s.name+'’s measure into the bronze.');life.flags.challenged=s.id;
      line='They go over there with him, and they come back with the measure. He gets '+say(back)+', and '+s.name+' gets a fine. “We’ve had three complaints already,” says the officer.';again()}},'Report '+byId.get(p.who).name+'’s measure')),
      h('button.do',{onclick:()=>{line=M.life.date.due?'It’s the last of the month. Rents, debts, interest, everybody shouting at everybody. I’ve had no lunch.':'We go round and see that nobody’s cheating. They draw us by lot, for a year. I’m a dyer, really. I’d never looked at a weight in my life.';again()}},'Ask what they do'))];
  const again=()=>page.fill(...draw());const page=plain(life,'The market officers','Drawn by lot, for a year',draw());return page;
}
