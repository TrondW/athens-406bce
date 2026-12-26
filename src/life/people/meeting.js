// A conversation with one of the forty, put together when it is wanted: a
// greeting, what has been said about him, their small matter, and what one can
// ask. The words are in neighbours-*.js; this file only decides which of them
// are due. It speaks the language of game/talk-script.js.
import {farewell} from './strip.js';
import {byId,body,quarters} from './neighbours.js';
import {deedOf,telling,plainly,slots} from './deeds.js';
import {witness,WEIGHT} from './gossip.js';
import {goods} from '../goods.js';
import {doors} from './standing.js';

const cold=['Oh. It’s you.','I’ve heard about you. What do you want?','Be quick, please. People are looking.','Good day. I can’t stop long.'];
const shrug=['I don’t know any more than that, I’m afraid.','That’s all I’ve got today. Come by again.','I’ve got to get on now. Another time.'];
/** 'x' in the entries is the person himself. */
export function voiced(beats,id){
  const x=w=>w==='x'?body(id):w;
  return (beats??[]).map(b=>Array.isArray(b)?[x(b[0]),...b.slice(1)]:{...b,...(b.then&&{then:voiced(b.then,id)}),...(b.else&&{else:voiced(b.else,id)}),...(b.options&&{options:b.options.map(o=>({...o,then:Array.isArray(o.then)?voiced(o.then,id):o.then}))})});
}
export const mine=(own,id)=>own.nb[id]??={met:-1,n:0,m:'',at:-1,self:0,news:0};
/** Where somebody is to be found, in their own words for it. */
export const whereabouts=n=>n.at[0][7]+', '+quarters[n.q];
/** The matter is settled: what they give, and what will be told about it. */
export function settle(n,life,own){
  const me=mine(own,n.id),slot=life.s.slot,m=n.matter;if(me.m==='done')return;
  me.m='done';me.at=slot;life.give(m.gives,m.title);
  const d=deedOf.get('nb:'+n.id);own.deeds[d.id]={at:slot,n:0};witness(own.know,d,slot);
}
const has=(life,o)=>Object.entries(o).every(([id,n])=>life.satchel.has(id,n));
const load=o=>Object.entries(o).map(([id,n])=>(goods[id]?.name??id).toLowerCase()+(n>1?', '+['','','two','three','four','five'][n]:'')).join(' and ');

/** {who, beats}: what is said if he speaks to them now. */
export function meeting(id,life,own){
  const n=byId.get(id),me=mine(own,id),slot=life.s.slot,m=n.matter,X=body(id),x=t=>[X,t],beats=[],say=b=>voiced(b,id);
  const stand=own.standing?.(n.circle)??life.byId?.get('people')?.standing?.(n.circle,life)??'new';
  const first=me.met<0&&!(life.host.state.met??[]).includes(X);
  if(first)beats.push(...say(n.first));
  else beats.push(x(stand==='cold'?cold[(slot+me.n)%cold.length]:n.again[(slot+me.n)%n.again.length]));
  // What he lent comes back, and what he has carried is answered, before anything else.
  if(m?.lend&&me.m==='lent'&&slot-me.at>=m.lend.days)beats.push({once:()=>{life.purse.earn(m.lend.back,n.name+' paid it back');settle(n,life,own)}},...say(m.done));
  else if(m?.to&&me.m==='said')beats.push({once:()=>settle(n,life,own)},...say(m.done));
  else if(!first){const g=heard(n,own,slot);if(g)beats.push(...g)}
  beats.push(menu([],0));
  const seen=()=>{me.met=slot;me.n++};
  return {who:[X,'lykos'],beats:unfold(beats),seen};

  function menu(asked,round){
    const o=[],add=(key,text,then)=>{if(!asked.includes(key)&&o.length<4)o.push({say:text,value:key,then:()=>unfold([...then(),...(round<3?[menu([...asked,key],round+1)]:[])])})};
    const visit=own.door?.now;
    if(visit&&visit.slot===slot){const d=doors.find(d=>d.id===visit.id);if(d?.who===id)add('door','You came to my door.',()=>{own.door.now=null;life.give(d.gives,n.name);return [x(d.say)]})}
    // Somebody else's matter ends with him.
    for(const [oid,s] of Object.entries(own.nb)){const other=byId.get(oid)?.matter;if(other?.to===id&&s.m==='yes')add('for:'+oid,'It’s about '+byId.get(oid).name+'.',()=>{s.m='said';return say(other.say)})}
    if(m){
      if(!me.m||me.m==='no')add('ask',first?'Is something the matter?':'What’s the matter?',()=>{
        if(m.pick)return [...say(m.ask),{choose:'people:pick',options:[...m.pick.map(p=>({say:p.say,value:p.value,then:()=>{me.v=p.value;settle(n,life,own);return unfold([...say(p.then),...say(m.done??[])])}})),{say:m.yes,value:'end',then:[]}]}];
        const broke=m.lend&&!life.purse.can(m.lend.obols);
        return [...say(m.ask),{choose:'people:yes',options:[
          ...(broke?[]:[{say:m.yes,value:'yes',then:()=>{me.m='yes';me.at=slot;if(m.lend){life.purse.pay(m.lend.obols,'Lent to '+n.name);me.m='lent'}return []}}]),
          {say:broke?'I would, but I haven’t got it.':m.no??'Not today.',value:'end',then:()=>{me.m='no';return []}}]}];
      });
      if(m.bring&&me.m==='yes'&&has(life,m.bring))add('bring','Here. '+(s=>s[0].toUpperCase()+s.slice(1))(load(m.bring))+'.',()=>{for(const [g,k] of Object.entries(m.bring))life.satchel.take(g,k);settle(n,life,own);return say(m.done)});
    }
    if(n.news?.length)add('news','What’s new?',()=>[x(n.news[me.news++%n.news.length])]);
    add('self','And you?',()=>[x(n.self[me.self++%n.self.length])]);
    if(n.work?.length)add('work','Is there any work?',()=>[x(n.work[0])]);
    const end={say:farewell(life),value:'end',then:[]};
    return o.length?{choose:'people:say',options:[...o,end]}:x(shrug[slot%shrug.length]);
  }
}
/** Something has been said about him, and they would like to know. */
function heard(n,own,slot){
  const f=(own.know[n.id]??[]).find(f=>f.how==='heard'&&f.at<=slot&&!f.said);if(!f)return null;
  const d=deedOf.get(f.d);if(!d)return null;f.said=slot;
  const X=body(n.id),from=byId.get(f.from),x=t=>[X,t],right=plainly(f.v);
  const who=()=>{f.asked=1;const saw=(own.know[f.from]??[]).some(g=>g.d===f.d&&g.how==='saw');
    return from?[x(from.name+', '+from.trade+'. You’ll find '+(from.look.sex==='women'?'her ':'him ')+from.at[0][7]+'.'),...(saw?[x((from.look.sex==='women'?'She':'He')+' says '+(from.look.sex==='women'?'she':'he')+' saw it.')]:[x((from.look.sex==='women'?'She':'He')+' wasn’t there, though. '+(from.look.sex==='women'?'She':'He')+' had it from somebody else.')])]:[x('I can’t remember. Everybody’s saying it.')]};
  return [x('It’s going round: Lykos '+telling(d,f.v)+'.'),{choose:'people:said',options:[
    {say:'Who told you?',value:'who',then:who},
    right?{say:'Yes, that’s right.',value:'right',then:[x('Is it? There’s usually nothing in it!')]}:{say:'It wasn’t like that.',value:'wrong',then:()=>{f.v='0'.repeat(slots(d.tell).length);f.w=WEIGHT-1;return [['lykos','Lykos '+telling(d,f.v)+'. That’s all it was.'],x('Oh. I liked the other one better. All right, I’ll tell them.')]}},
    {say:'People talk.',value:'end',then:[x('Well, I’m only telling you what I heard.')]}]}];
}
/** {once:f} is done when the conversation gets there, and is not a beat for the engine: it hides in a condition. */
function unfold(beats){return beats.map(b=>b.once?{get if(){b.once?.();b.once=null;return {}},then:[]}:b)}
export {heard as rumour};
