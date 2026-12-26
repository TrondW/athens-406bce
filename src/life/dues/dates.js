// The next date that matters, for the page Now, for the morning and for the
// evening: a day the story waits for, something he owes, or the next feast.
// Only what people in the street could know beforehand is said beforehand:
// nobody announces a fire, or the end of a war.
import {date,slot as slotOf,sayDate,PER} from '../calendar.js';
import {say} from '../money.js';
import {feasts} from '../home/night.js';
const nth=n=>n+(n%10===1&&n!==11?'st':n%10===2&&n!==12?'nd':n%10===3&&n!==13?'rd':'th');
/** "the 24th", or "the 1st of Gamelion" when it is not this month. */
export const theDay=(s,now)=>'the '+nth(date(s).day)+(Math.floor(s/PER)===Math.floor(now/PER)?'':' of '+date(s).month.name);
// {d}: the day. What is expected, said before it happens.
export const expected={
  'b2-wall':'The storms will be here by {d}, says Myrto. She can feel it in her ankle.',
  'b2-fire':'Myrto wants to light the kiln again on {d}.',
  'b2-claim':'The man in the clean cloak’s coming back on {d}, the neighbours say. He’s been asking for Lykos by name.',
  'b2-bench':'The Plataians meet on {d}, by the fresh cheese.',
  'b2-table':'He has to go before the arbitrator with Timokles on {d}.',
  'b2-court':'His case is on {d}, in front of two hundred and one men.',
  'b2-temple':'He needs to get wood in by {d}. The nights are as long as they get.',
  'b3-money':'Everybody has to pay what he owes on {d}. It’s the old and new day.',
  'b3-boy':'Euthias wants to see how many he’s got for his chorus on {d}.','b3-cloth':'Euthias wants to see how many he’s got for his chorus on {d}.',
  'b3-steps':'They’re practising the oars in the street on {d}.',
  'b3-lenaia':'It’s the Lenaia on {d}, and the oars go on stage.',
  'b3-jugs':'They open the new wine on {d}, and everybody brings his own jug.',
  'b3-door':'The ships will be sailing again by {d}, says Phanias.',
  'g-ship':'The grain ships will be back at Piraeus on {d}.',
  'g-short':'They’re measuring the first of the new grain on {d}, down on the quay.',
  'g-bench':'They’re manning the fleet at Zea on {d}.',
  'g-rumour':'It’s the Kronia on {d}, and everybody’s going to be standing about in the Agora, talking.',
  'g-mole':'His ship ought to be back by {d}.',
  'g-paralos':'He has to be down at the harbour on {d}, and home again before they shut the gate.',
  'g-home':'There’ll be ships in from the islands by {d}, with Athenians on them.',
  'w-store':'Myrto says they’ve got to divide up the big jar on {d}.',
  'w-watch':'It’s his street’s turn on the wall on {d}.',
  'w-word':'The barber from Piraeus is putting up his stool by the altar on {d}.',
  'w-boat':'There’s no moon on {d}, and somebody in the street’s been mending a boat.',
  'w-frogs':'It would have been the Lenaia on {d}. Mikon hasn’t forgotten.',
  'w-peace':'Theramenes will be back from Sparta by {d}, they say.',
  'w-walls':'They’re taking down the walls on {d}.',
  'w-meet':'The neighbours are having their meeting on {d}, in the street.',
};
const dayOf=q=>Array.isArray(q.when.day)?slotOf(...q.when.day):q.when.day;
/** {slot,text,kind} of what comes next. There is always something. all: also what the page Now says elsewhere. */
export function nextDate(life,all=true){
  const now=life.s.slot,Q=life.host.quests,list=[],add=(s,kind,text)=>{if(s>now)list.push({slot:s,kind,text:text.replace('{d}',theDay(s,now))})};
  for(const q of Q?.list??[])if(expected[q.id]&&q.when?.day&&!Q.done(q.id)&&life.host.state.step?.[q.id]===undefined&&(q.needs??[]).every(id=>Q.done(id)))add(dayOf(q),'story',expected[q.id]);
  for(const d of life.s.debts)if(all||d.id!=='plot')add(d.due,'debt','On {d} '+d.to+' gets '+say(d.obols)+'.');
  const own=all&&life.byId?.get('dues')?.date?.(life);if(own)add(own.slot,'due',own.text);
  // A feast is named when nobody waits for him within the month.
  if(!list.some(x=>x.slot<=now+PER))for(let s=now+1;s<now+72;s++){const d=date(s),p=date(s-1),f=feasts.find(([m,from,to])=>m===d.month.name&&from>(p.month===d.month?p.day:0)&&from<=d.day);if(f){add(s,'feast',f[1]===d.day||f[1]<=d.day&&f[2]>=d.day?'On {d} it is '+f[3]+': '+f[4]+'.':'Before {d} it is '+f[3]+': '+f[4]+'.');break}}
  return list.sort((a,b)=>a.slot-b.slot)[0]??{slot:now+1,kind:'day',text:'The next day he sees is '+sayDate(now+1)+'.'};
}
