// The end of every lived day. Three sentences on what happened, what is in the
// purse, one line on the day to come, and what he will work at until then.
// He presses once and sleeps; the same page then says what the night's
// reckoning brought. Whoever does not want to read presses twice.
import {between,piece,tonight} from '../between.js';
import {open} from '../screen.js';
import {say,short} from '../money.js';
import {picture} from '../hud/picture.js';
import {date,span} from '../calendar.js';
import {sentence} from '../weather/marks.js';
import {WAKES} from '../life.js';
import {nextDate} from '../dues/dates.js';

// The feasts of the year by month and first and last day, as far as they can
// be placed (J. D. Mikalson, The Sacred and Civil Calendar of the Athenian
// Year, 1975; H. W. Parke, Festivals of the Athenians, 1977). See also
// docs/life/HISTORY.md, section 5. The Apatouria had no fixed day that we know.
export const feasts=[
  ['Hekatombaion',12,12,'the Kronia','masters and slaves eat at one table'],['Hekatombaion',28,28,'the Panathenaia','the robe goes up to the goddess'],
  ['Boedromion',5,5,'the Genesia','people take ribbons out to their dead'],['Boedromion',15,21,'the Mysteries','the road to Eleusis is held by Spartans, and people talk of going by sea'],
  ['Pyanopsion',7,7,'the Pyanopsia','a pot of beans for Apollo, and a branch with wool over every door'],['Pyanopsion',11,13,'the Thesmophoria','the women camp on the hill and the men cook, or do not'],
  ['Pyanopsion',30,30,'the Chalkeia','the smiths’ day, and Athena’s'],['Poseideon',26,26,'the Haloa','the threshing floors have their feast, in the cold'],
  ['Gamelion',12,15,'the Lenaia','comedies, with the wind blowing up the sleeves'],['Anthesterion',11,13,'the Anthesteria','the new wine is opened, and everybody brings his own jug'],['Anthesterion',23,23,'the Diasia','cakes in the shape of animals, for Zeus the Kindly'],
  ['Elaphebolion',10,14,'the Dionysia','five days of plays'],['Mounichion',16,16,'the Mounichia','cakes with little lights on them, for Artemis'],
  ['Thargelion',6,7,'the Thargelia','the first bread of the year is baked'],['Thargelion',25,25,'the washing of the goddess','nobody starts anything on that day'],['Skirophorion',12,12,'the Skira','the priests walk out under a white shade'],
];
/** The feast that falls between this lived day and the next, that day included. */
export function feast(slot){
  const now=date(slot),next=date(slot+1),same=now.month===next.month;
  const all=feasts.filter(([m,from,to])=>same?m===now.month.name&&to>now.day&&from<=next.day:m===next.month.name&&from<=next.day);
  return all.find(f=>f[2]>=next.day)??all.at(-1)??null;
}

// ---- what is kept of a day ----
export const day0=life=>({walked:0,done:life?.host?.state?.done?.length??-1,works:[],took:0,gave:0,from:'',forWhat:'',seen:0,ate:false,home:''});
export function cleanDay(raw){
  const d=day0();if(!raw||typeof raw!=='object')return d;const n=(v,a=0)=>Number.isFinite(v)?Math.max(a,Math.min(1e7,v)):a,t=v=>typeof v==='string'?v.slice(0,90):'';
  return {walked:n(raw.walked),done:Number.isInteger(raw.done)?raw.done:-1,works:(Array.isArray(raw.works)?raw.works:[]).filter(w=>Array.isArray(w)&&typeof w[0]==='string'&&Number.isFinite(w[1])).slice(-4).map(w=>[w[0].slice(0,40),w[1]]),
    took:n(raw.took),gave:n(raw.gave),from:t(raw.from),forWhat:t(raw.forWhat),seen:n(raw.seen),ate:raw.ate===true,home:t(raw.home)};
}
export const heardOf={
  coin(t,d){if(d.by>0){if(d.by>=(t.most??0)){t.most=d.by;t.from=String(d.why??'').slice(0,90)}t.took+=d.by}else{if(-d.by>=(t.least??0)){t.least=-d.by;t.forWhat=String(d.why??'').slice(0,90)}t.gave-=d.by}},
  worked(t,d){if(Number.isFinite(d.score)){t.works.push([d.name,d.score]);if(t.works.length>4)t.works.shift()}},
  noted(t,d){if(d.first)t.seen++},ate(t){t.ate=true},home(t,d){if(d.kind!=='hands')t.home=d.kind==='thing'?'thing':d.kind==='person'?'person':t.home||'begun'},
};
const works={brick:['He laid bricks. The wall’s a bit crooked, but it’s standing.','He laid bricks all along the cord, and the wall’s dead straight.'],tiles:['He put tiles on the roof, and he had to take two of them off again.','He put tiles on the roof, a whole edge of them, and not one of them slipped.'],
  well:['He hauled earth up out of the well, and a good deal of it fell back on the man at the bottom.','He hauled earth up out of the well all day, and hardly spilled any of it.'],ridge:['He helped seven other men get a beam up onto a wall. It took them three goes.','He and seven other men got a beam up onto a wall, and it went in first time.']};
const pick=(list,n)=>list[((n%list.length)+list.length)%list.length];
/** Three sentences, from what is known of the day. Short days get short ones. */
export function told(life,where='home'){
  const t=life.mine('home').today??day0(life),slot=life.s.slot,out=[],Q=life.host.quests,done=t.done>=0?(life.host.state?.done??[]).slice(t.done):[];
  const q=done.length&&Q?.byId?.get(done.at(-1)),stades=Math.round(t.walked/185);
  if(q)out.push(done.length>1?'He’s done with “'+q.title+'”, and with '+(done.length===2?'one other thing':'a few other things')+' as well.':'He’s done with “'+q.title+'”.');
  const w=t.works.at(-1);if(w)out.push(works[w[0]]?.[w[1]>.72?1:0]??(w[1]>.72?'He did a good piece of work.':'He got some work done, though he’s had better days.'));
  if(t.home==='person')out.push('He isn’t living by himself any more. There’s somebody else’s bundle in the corner.');else if(t.home==='thing')out.push('He’s got something new in the house. He keeps going back in to look at it.');else if(t.home==='begun')out.push('The yard’s full of bricks and timber, and it’s all his.');
  if(out.length<2&&(t.took||t.gave))out.push(t.took>=t.gave?say(t.took)+' came in.':say(t.gave)+' went out'+(t.took?', and '+say(t.took)+' came in.':'.'));
  if(out.length<2&&t.seen)out.push(t.seen>2?'He went round looking at old things all day. A guard asked him if he’d lost something.':'He stopped to have a proper look at something that he always walks past.');
  if(out.length<2)out.push(stades>40?'He walked about '+Math.round(stades/10)*10+' stades, and his feet hurt.':stades>12?'He walked about '+Math.round(stades/5)*5+' stades, there and back.':pick(['It was a quiet day. He hasn’t had many of those.','He hardly left the street all day.','Nothing much happened.'],slot));
  // What the season was like, when the day has little to say for itself.
  if(out.length<2)out.push(sentence(life)??pick(({Hekatombaion:['It was too hot to stand about in the street.','It was so hot by noon that even the dogs had gone in.'],Metageitnion:['It’s so dry that every cart brings a cloud of dust with it.','The figs are ripe, and there are wasps everywhere.'],Boedromion:['In the evenings the whole street smells of new wine.','It wasn’t so hot today.'],Pyanopsion:['The cranes went over, very high up, and made a great noise about it.','It looked like rain, on and off, and nobody could decide about their washing.'],
    Maimakterion:['It was dark before supper.','Everybody’s got their thick cloaks out, and the whole street smells of the chest.'],Poseideon:['It was dark again before he’d got anything done.','People stood about wherever there was a bit of sun.'],Gamelion:['It was so cold that people queued up to warm their hands.','It was too cold to stop and talk.'],Anthesterion:['Somebody said he’d seen a swallow, and nobody believed him.','The almond tree by the gate’s in flower already.'],
    Elaphebolion:['The street was full of strangers, all carrying cushions to the theatre.','There’s something green coming up out of all the walls.'],Mounichion:['The ships are going out again.','The poppies are out along the road.'],Thargelion:['The first of the barley came in.','The swifts were screaming round the towers till it got dark.'],Skirophorion:['They’re threshing. You can see the dust from the wall.','The water in the well’s a hand lower than it was last month.']})[life.date.month.name],slot));
  const n=life.mine('home').people?.length??0,winter=['Poseideon','Gamelion','Anthesterion'].includes(life.date.month.name);
  out.push(where==='kiln'?pick(['The kiln’s cooling down. It ticks all night.','Myrto’s left the woodshed open for him. She hasn’t said anything about it.'],slot):where==='neighbour'?'The neighbour’s boy is minding the fire, and he talks to it all night.':where==='inn'?'The man next to him talks in his sleep.':where==='stoa'?'There are three others lying there already. One of them moves his bag to make room.':
    n?pick(['Somebody’s already banked up the fire.','He can hear them talking behind the wall. It’s about who snores.','Two people are arguing in whispers about the goat.'].slice(0,life.mine('home').stage>=6?3:2),slot):winter?'There’s a draught under the door. But it’s his door.':pick(['It’s so quiet that he can hear the fig tree.','There’s an owl somewhere, and another one that answers.','Next door Myrto drops something, and swears.'],slot));
  return [...out.slice(0,2),out.at(-1)];
}
/** One line on the next lived day, a debt first, then a feast, then somebody who waits; and the next date that matters. */
export function ahead(life){
  const next=life.open?nextDate(life):null,debt=life.s.debts.some(d=>d.due<=life.s.slot+1);return [soon(life),next&&!(next.kind==='debt'&&debt)&&!(next.kind==='feast'&&feast(life.s.slot))&&next.text].filter(Boolean).join(' ')||'There’s nothing he has to do tomorrow.';
}
function soon(life){
  const slot=life.s.slot,next=date(slot+1),debt=life.s.debts.filter(d=>d.due<=slot+1).sort((a,b)=>b.obols-a.obols)[0],f=feast(slot),Q=life.host.quests;
  if(debt)return 'The next day he sees is '+(next.due?'the old and new day':'a day too late')+', and '+debt.to+' wants '+say(debt.obols)+(life.purse.can(debt.obols)?'. He has it.':'. He has '+say(life.purse.obols)+'.');
  if(f)return (f[2]>f[1]?'Then come ':'Then comes ')+f[3]+': '+f[4]+'.';
  const late=(Q?.active?.()??[]).filter(q=>q.days).map(q=>[q,q.days-(slot-(life.s.since[q.id]??slot))]).sort((a,b)=>a[1]-b[1])[0];
  if(late)return '“'+late[0].title+'” will not wait '+(late[1]<=1?'past the next day he sees.':'for ever.');
  const q=Q?.tracked,step=q&&Q.step(q);return step?.task?'Still to do: '+step.task[0].toLowerCase()+step.task.slice(1)+'.':'';
}
const daysWord=['','one day','two days','three days','four days','five days'];

/** The page itself. w: {home,text,where,obols} */
export function night(life,w){
  const h=life.host.h,s=life.s,days=span(s.slot)-1,d=life.date,hour=life.host.hour();
  // Between four and the time he wakes the new day has already begun.
  if(hour>=4&&hour<WAKES)return life.host.card([{text:w.text}],()=>life.wake());
  const jobs=[...life.jobs.values()].filter(j=>life.meets(j.want));if(s.job&&!jobs.some(j=>j.id===s.job))s.job=null;
  let page;
  // With a piece to show, the days belong to whoever saw it. Without one he may knock where they know him, or take what there is.
  const m=piece(life),build=jobs.find(j=>j.wage===0),id=()=>between(life).job?.wage===0?s.job:m?'':s.job??'';
  const choose=key=>{s.job=key||(m&&s.job!==build?.id?s.job:null);page.fill(...body())};
  const row=(id,name,text)=>{const b=between(life,id||null);return [id,name,b.sum?say(b.sum):b.job?.wage===0?'for the house':'nothing',text]};
  const rows=()=>[m?row('',life.jobs.get(m.id).name,life.jobs.get(m.id).text):null,...(m?[]:jobs.filter(j=>j!==build).map(j=>row(j.id,j.name,j.text))),build&&row(build.id,build.name,build.text),m?null:row('','Odd jobs','He’ll fetch water, chop wood, hold somebody’s donkey. It pays for his bread, but not for much more.')].filter(Boolean);
  const go=()=>{
    if(night.open!==page||page.gone)return;if(w.obols&&!life.purse.pay(w.obols,'A night at the inn'))return;
    page.gone=true;page.asleep=true;page.el.classList?.add('asleep');s.slept=w.home?'home':'out';night.woke=w;life.host.sound?.('choose');
    page.fill(h('p.night-asleep',null,w.text));life.wake();
  };
  const body=()=>[
    h('div.night-told',null,...told(life,w.where).map(t=>h('p',null,t))),
    h('p.night-sum',null,'In the purse: '+say(life.purse.obols)+'. '+(life.mouths>1?'At the table: '+life.mouths+'. ':'')+ahead(life)),
    h('p.night-pays',null,tonight(life)),
    days>0&&h('fieldset.night-work',null,h('legend',null,'For the '+(days===1?'day':daysWord[days])+' until then'),h('div',{role:'radiogroup','aria-label':'Work until then'},
      ...rows().map(([key,name,pay,text])=>h('button'+(id()===key?'.on':''),{role:'radio','aria-checked':String(id()===key),onclick:()=>choose(key),title:text??''},h('b',null,name),h('span',null,pay))))),
    h('footer.leaf-foot',null,h('button.do.night-go',{onclick:go},w.obols?'Sleep, for '+say(w.obols):'Sleep'))];
  page=open(life,{title:'The end of the day',small:d.day+' '+d.month.name,kind:'night',body:body(),first:()=>life.screen?.el.querySelector('.night-go'),
    onKey:e=>page.asleep===true&&e.code!=='Tab',onPad:()=>page.asleep===true,closed:()=>{if(night.open===page)night.open=null},
    // Whatever has gone wrong, nobody sleeps for ever: a page without a morning gives the city back.
    update:dt=>{if(page.asleep&&(page.lain=(page.lain??0)+dt)>3){page.asleep=false;night.woke=null;life.close()}}});
  night.open=page;return page;
}
night.open=null;night.woke=null;
/** What every new day says, whether he slept or was up: one page, told once. */
const many=['','One day','Two days','Three days','Four days','Five days','Six days'];
/** Why the date has jumped, in plain words. The first time also how the game counts. */
export function gone(life,d,report){
  const n=span(d.slot-1),was=date(d.slot-1);if(n<2)return null;
  const worked=report.some(r=>r.kind==='work'&&!r.odd),told=life.mine('hud')?.told,first=told&&told.six===undefined;if(first)told.six=d.slot;
  return many[n]+' have gone by since the '+was.day+(was.day===1?'st':'th')+'. '+(worked?'He worked all through them.':'He took whatever work there was.')+(first?' He lives six days of every month here. The others pass in a night.':'');
}
/** What happened, what it cost or brought, what waits. Every line of the report goes to one of the three. */
export function sorted(report){
  const out={did:[],sums:[],waits:[]};
  for(const r of report)(r.waits?out.waits:r.obols||['food','hunger','spoilt'].includes(r.kind)?out.sums:out.did).push(r);
  return out;
}
/** One picture for the days that went by: a scene of hud/sketch.js. */
export function scene(life,report){
  const has=k=>report.some(r=>r.kind===k&&!r.waits);
  if(has('home'))return ['build',{}];if(has('hunger'))return ['hunger',{}];if(has('feast'))return ['feast',{}];
  if(has('work')&&life.s.job)return life.s.job==='build'?['build',{}]:[life.s.job,{}];
  return has('market')?['market',{}]:has('food')?['food',{}]:['walk',{}];
}
export function dayPage(life,d,report){
  const {h}=life.host,f=feast(d.slot-1),Q=life.host.quests,q=Q?.tracked,step=q&&Q.step(q),today=f&&f[1]<=d.day&&f[2]>=d.day,since=gone(life,d,report),{did,sums,waits}=sorted(report);
  const canvas=h('canvas.night-picture',{'aria-hidden':'true'});picture([[canvas,scene(life,report)]],{big:true});
  // The sum stands on the right, so the words need not say it again.
  const sum=r=>{const by=r.obols??0,said=': '+say(Math.abs(by))+'.';return h('li'+(by>0?'.in':''),null,h('span',null,by?r.text.replace(said,'.'):r.text),by?h('b',null,(by>0?'in ':'out ')+short(Math.abs(by))):'')};
  const wait=[...waits.map(r=>r.text),today&&'Today: '+f[3]+'.',step&&'Still to do: '+step.task[0].toLowerCase()+step.task.slice(1)+'.',life.open&&nextDate(life,!waits.some(r=>r.kind==='due')).text].filter(Boolean);
  return [canvas,h('h3.night-date',null,d.day+' '+d.month.name+(d.due?', the old and new day':d.newMoon?', new moon':'')),
    since&&h('p.night-since'+(did.length?'':'.first'),null,since),
    did.length?h('ul.night-did',null,...did.slice(0,4).map(r=>h('li',null,r.text))):!report.length&&!since&&h('p.night-since',null,'He slept right through till morning.'),
    sums.length>0&&h('section.night-part',null,h('h4',null,'What it brought and cost'),h('ul.night-sums',null,...sums.slice(0,6).map(sum),h('li.all',null,h('span',null,'In the purse'),h('b',null,life.purse.obols?short(life.purse.obols):'nothing')))),
    wait.length>0&&h('section.night-part',null,h('h4',null,'What waits'),h('ul.night-waits',null,...wait.map(t=>h('li',null,t)))),
    h('footer.leaf-foot',null,h('button.do.night-up',{onclick:()=>life.close()},'Get up'),h('span.saved',null,'It’s all saved. You can stop here.'))].filter(Boolean);
}
/** The new day: the page he fell asleep on turns to morning. If he was up, hud/index.js opens it when nothing else is said. */
night.after=(life,{date:d,report=[]})=>{
  const w=night.woke,page=night.open;night.woke=null;const host=life.host;if(!page?.asleep)return;
  report.told=true;page.asleep=false;
  page.el.classList?.remove('asleep');page.el.classList?.add('morning');const head=page.el.querySelector?.('h2'),small=page.el.querySelector?.('.leaf-head small');if(head)head.textContent='Morning';if(small)small.textContent=d.month.name+', near '+d.month.near;
  page.fill(dayPage(life,d,report));
  page.el.querySelector?.('.night-up')?.focus?.({preventScroll:true});
  if(w?.home){const home=life.byId.get('home'),v=home.wakes?.(life);if(v){host.travel?.(v);home.risen?.(life)}}
};
