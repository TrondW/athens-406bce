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
  const h=life.host.h,M=life.market,D=life.s.debts.find(d=>d.id==='stephanos'),big=48;let line='Turtles from Aigina, satyrs from Thasos, electron from Kyzikos. Put it down. I shall tell you what it is, and then what it is worth.';
  const draw=()=>{const d=life.s.debts.find(x=>x.id==='stephanos'),known=life.name.of('market')>=14;
    return [h('p.says',null,h('b',null,'Stephanos '),'“'+line+'”'),h('div.does',null,
      d?h('button.do.main',{onclick:()=>{line=life.settle('stephanos')?'I rub it out. Look: there was never anything there.':'That is not all of it.';again()},disabled:!life.purse.can(d.obols)},'Pay back '+say(d.obols)):
        h('button.do',{onclick:()=>{if(!known){line='I do not know you. Ask me again when somebody whom I know does.';return again()}life.owe({id:'stephanos',to:'Stephanos the changer',obols:big+1,circle:'market',why:'The loan from Stephanos'});life.purse.earn(big,'A loan from Stephanos');line='Eight drachmas. A drachma in the mina is what I take for a month, so that is one obol, on the old and new day. I write it down. I write everything down.';again()}},'Borrow 8 drachmas, for an obol a month'),
      h('button.do',{onclick:()=>{line=afoot(life.s.slot)?'The owls have gone to bed. Everybody has one at home, under a stone, and pays with copper. For ten in silver I give '+Math.floor(10*(1+agio(life.s.slot)*.85)*10)/10+' in copper today. Some of the silver is not silver either. Whether thieves did that, or the city, people are still quarrelling.':M.mine.owl?'Your owl? A good one. The old dies had more patience.':'An owl goes everywhere. I have seen one with Egyptian writing cut into it. She did not mind.';again()}},'Ask about owls'),
      ...(afoot(life.s.slot)?[h('button.do',{onclick:()=>{const n=Math.min(24,M.silver),g=M.change('copper',n);line=g?'An owl’s worth in, '+say(g)+' in copper out. The bakers have to take it. Nobody from a ship does.'.replace('An owl’s worth in',say(n)+' in silver in'):'There is no silver in there that I could see.';again()},disabled:M.silver<6},'Change silver into copper'),h('button.do',{onclick:()=>{const n=Math.min(36,M.copper),g=M.change('silver',n);line=g?say(g)+' in silver for '+say(n)+' in copper. I know. Tomorrow it is worse.':'For that I cannot even open the box.';again()},disabled:M.copper<6},'Change copper into silver')]:[]),
      h('button.do',{onclick:()=>{const m=M.mine;if(!m.bad.length){line=life.satchel.count('badowl')+life.satchel.count('baddrachma')?'That one I have seen already. Leukon is sitting over there.':'All silver. You may sleep.'}else{const id=m.bad.shift();M.found(id);line='This one. Hold it. You see? Now you will always see it.';life.learn('m-plated')}again()}},'Have the purse looked through')),purse(h,life)]};
  const again=()=>page.fill(...draw());const page=plain(life,'The changer’s table','South Stoa',draw());return page;
}
export function tester(life){
  const h=life.host.h,M=life.market,m=M.mine;let line=afoot(life.s.slot)?'Everybody has a cousin who gave it to him. Sit down. Do not breathe on the scales.':'There is not much today. Foreign ones, and an honest fool with a lead one. Sit down.';
  const held=()=>['badowl','baddrachma'].filter(id=>life.satchel.has(id)),paid=()=>m.trayDay===life.s.slot;
  const work=()=>life.work('Coins',{seed:'day/'+life.s.slot,foreign:true},s=>{if(s==null)return;m.tested++;const pay=paid()?0:2+Math.round(s*5);life.skill.did('trade',s,1.2);if(pay){m.trayDay=life.s.slot;life.purse.earn(pay,'Coins tested, for Leukon');life.made('tester',s);life.name.add('market',1+2*s,'Sat with the tester.')}life.host.aside(s>.85?'Leukon: You have done this before. Do not tell me where.':s>.5?'Leukon: Good enough. The rest I look at myself.':'Leukon: You have cut good silver. The owner is standing behind you.',6)});
  const draw=()=>[h('p.says',null,h('b',null,'Leukon '),'“'+line+'”'),h('div.does',null,h('button.do.main',{onclick:work},paid()?'Another tray, for the practice':'Take a tray'),
    ...held().map(id=>h('button.do',{onclick:()=>{life.satchel.take(id,1);life.name.add('market',4,'Took a bronze coin to the tester.');life.flags.passedBad??='tester';life.learn('m-plated');line='He sets the chisel on it and strikes once. It is red inside. “Nobody will be given that one again. It cost you '+say(values[id])+'. I am told that it is worth it.”';again()}},'Have the '+(id==='badowl'?'owl':'drachma')+' cut through'))),purse(h,life)];
  const again=()=>page.fill(...draw());const page=plain(life,'The tester','At the tables',draw());return page;
}
export function bronze(life){
  const h=life.host.h,M=life.market,m=M.mine;let line='Bronze, chained to the block, with the city’s owl on every one. Whoever doubts pours.';
  const draw=()=>{const open=m.pinch.filter(p=>!p.sure);return [h('p',null,line),h('div.does',null,...open.map(p=>h('button.do.main',{onclick:()=>{p.sure=true;line='It does not reach the rim. A finger is missing, and it is '+byId.get(p.who).name+'’s finger.';life.learn('m-measure');life.skill.did('trade',.8,.8);again()}},'Pour in the '+lower(p.id)+' from '+byId.get(p.who).name)),
    ...(open.length?[]:Object.keys(life.satchel.all).filter(id=>['barley','wheat','beans','oil'].includes(id)).slice(0,1).map(id=>h('button.do.main',{onclick:()=>{line='It comes up to the rim, and one grain over. He pours it back.';again()}},'Pour in his '+lower(id))))),m.pinch.some(p=>p.sure)?h('p.soft',null,'He can take that back to the counter, or to the officers.'):null]};
  const again=()=>page.fill(...draw());const page=plain(life,'The city’s measures','For anybody who doubts',draw());return page;
}
export function officers(life){
  const h=life.host.h,M=life.market,m=M.mine;let line='Quarrels about goods to the left. Quarrels about measures to the right. Quarrels about wives, not here.';
  const draw=()=>[h('p.says',null,h('b',null,'The officer '),'“'+line+'”'),h('div.does',null,...m.pinch.filter(p=>p.sure).map(p=>h('button.do.main',{onclick:()=>{
      const s=byId.get(p.who),back=Math.max(1,Math.ceil(p.paid*.3));m.pinch=m.pinch.filter(x=>x!==p);m.cold[s.id]=life.s.slot+4;life.purse.earn(back,'Back from '+s.name);life.name.add('market',4,'Poured '+s.name+'’s measure into the bronze.');life.flags.challenged=s.id;
      line='They walk over with him, and the measure walks back with them. '+say(back)+' for him, a fine for '+s.name+'. “We have been meaning to,” says the officer.';again()}},'Report '+byId.get(p.who).name+'’s measure')),
      h('button.do',{onclick:()=>{line=M.life.date.due?'Rents, debts and interest today. If two men shout, it is about that.':'Honest goods, full measures, true weights. We are drawn by lot, for a year. I am a dyer. I know everything about red.';again()}},'Ask what they do'))];
  const again=()=>page.fill(...draw());const page=plain(life,'The market officers','Drawn by lot, for a year',draw());return page;
}
