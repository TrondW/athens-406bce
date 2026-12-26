// Showing strangers round. Somebody who has come a long way asks him; he picks
// where to go and what to say there, walks with them, and is paid at the end or
// is not. What he has understood himself is all he has to offer: only a thing
// he knows can be shown. Nothing here is scored in front of him. A stranger
// says what he thinks.
import {guests,tall,known,need,most} from '../../data/learn/guests.js';
import {areaOf,placeById} from '../../data/learn/index.js';
import {strip} from '../people/strip.js';
const by=new Map(guests.map(g=>[g.id,g])),GONE=14,UNCLE='book-guest-with',cap=s=>s[0].toUpperCase()+s.slice(1);
const hash=(a,b=0)=>(Math.imul(a+7,2654435761)^Math.imul(b+13,1597334677))>>>0;
export const fresh=()=>({last:-9,seen:{},next:null,n:0,said:{}});
export const clean=raw=>{const f=fresh();if(!raw||typeof raw!=='object')return f;const n=(v,d)=>Number.isFinite(+v)?Math.round(+v):d;f.last=n(raw.last,-9);f.n=Math.max(0,n(raw.n,0));f.next=by.has(raw.next)?raw.next:null;
  for(const k in raw.seen??{})if(by.has(k))f.seen[k]=n(raw.seen[k],0);for(const k in raw.said??{})if(by.has(k)&&Array.isArray(raw.said[k]))f.said[k]=raw.said[k].filter(Number.isInteger).slice(-40);return f};

/** What a stranger makes of a stop. Plain, so that it can be tested. */
export function weigh(g,s,way,past){
  let m=0;for(const t of s.tags)m+=g.likes[t]??0;m=Math.max(-1,Math.min(2,m));
  m+=g.way[way]??0;
  const seen=past.filter(p=>p.tags.some(t=>s.tags.includes(t))).length;if(seen>1)m-=.5*(seen-1);
  if(past.filter(p=>p.way===way).length>1&&way!=='proof')m-=.5;
  return Math.max(-2.5,Math.min(3,m));
}
export const fee=(mood,n)=>n<2||mood<-1?0:Math.max(1,Math.min(12,Math.round(1.5+n*.8+mood*.7)));
/** How one knows it: said as he would say it, by the kind of evidence there is. */
export const proofOf=(s,k=0)=>{const src=s.facts.filter(f=>f[0]==='attested').map(f=>f[2]).join(' ');const l=(known.find(([r])=>src&&r.test(src))??known.at(-1))[1];return l[k%l.length]};

export class Tours{
  constructor(life,book){this.life=life;this.book=book;this.g=null;this.on=null;this.at=null;this.out=false;this.t=0}
  get own(){const m=this.life.mine('book');return m.tour??=fresh()}
  get id(){return this.g&&'book-guest-'+this.g.id}
  get cast(){return this.life.host.cast}
  knows(){const b=this.life.s.book;let n=0;for(const k in b)if(areaOf.has(k.split('/')[0]))n++;return n}
  /** Who is waiting today, if anybody. */
  today(){
    const o=this.own,slot=this.life.s.slot;if(o.last>=slot)return null;
    if(o.next&&(o.seen[o.next]??-99)<slot)return by.get(o.next);
    const free=guests.filter(g=>(o.seen[g.id]??-99)<slot-GONE);if(!free.length||hash(slot)%5===4)return null;
    return free[hash(slot,1)%free.length];
  }
  stop(){this.leave()}
  leave(){const c=this.cast;if(this.g&&c?.has?.(this.id))c.remove(this.id);if(c?.has?.(UNCLE))c.remove(UNCLE);this.g=this.on=this.at=null;this.out=false}
  speak(line){const st=this.life.byId?.get('people')?.street;if(st?.speak)st.speak(this.g.name,line,10);else this.life.host.aside?.('“'+line+'”')}
  notice(p){
    const life=this.life,c=this.cast,slot=life.s.slot;if(!c?.place)return;
    if(this.on){
      const h=c.has(this.id)?c.head(this.id):null;this.near=!h||Math.hypot(h.x-p.x,h.z-p.z)<11;
      if(slot!==this.on.slot||p.hour>=20.5||p.hour<5)return this.dusk();
      if(!life.busy&&!life.host.story?.holds?.size){this.t+=.25;if(this.t>this.on.next){this.on.next=this.t+38+hash(this.on.i,slot)%26;this.remark()}}
      return;
    }
    if(this.out){const h=c.has(this.id)&&c.head(this.id);if(!h||Math.hypot(h.x-p.x,h.z-p.z)>45)this.leave();return}
    const up=p.hour>=7&&p.hour<17,g=up?this.today():null;
    if(this.g&&(this.g!==g)&&!life.busy&&(!this.at||Math.hypot(this.at[0]-p.x,this.at[1]-p.z)>40))this.leave();
    if(!this.g&&g){const a=g.at.find(a=>Math.hypot(a[0]-p.x,a[1]-p.z)<60);if(a&&Math.hypot(a[0]-p.x,a[1]-p.z)>6){this.g=g;this.at=a;c.place(this.id,{x:a[0],z:a[1],yaw:Math.atan2(p.x-a[0],p.z-a[1]),clip:'idle',who:g.who});if(g.with)c.place(UNCLE,{x:a[0]-1.3,z:a[1]+.5,yaw:.4,clip:'idle',who:g.with})}}
    else if(this.g&&this.at&&Math.hypot(this.at[0]-p.x,this.at[1]-p.z)>85)this.leave();
  }
  remark(){
    const {g,on}=this,said=this.own.said[g.id]??=[],lines=[...g.walk,...g.hints];let left=lines.map((_,i)=>i).filter(i=>!said.includes(i));if(!left.length){said.length=0;left=lines.map((_,i)=>i)}
    // After a stop or two the thing he came for is on his mind.
    const hint=on.past.length&&!on.heart&&on.i%2===1&&left.filter(i=>i>=g.walk.length),pick=hint?.length?hint:left,i=pick[hash(on.i++,this.life.s.slot)%pick.length];said.push(i);this.speak(lines[i]);
  }
  offers(see,here){
    const {g,on,life}=this;if(!g||this.out)return;const c=this.cast,h=c.has(this.id)?c.head(this.id):null;
    if(!on){if(h)see([h.x,h.z],3.2,()=>({id:'tour:ask',text:'Talk',name:'to '+(this.own.seen[g.id]!=null?g.name:g.called),act:()=>this.ask()}),.12);return}
    if(this.near&&on.past.length<most)for(const s of here){
      if(!life.s.book[s.key]||on.past.some(p=>p.key===s.key||p.place===s.place))continue;
      const dx=s.see[0]-s.from[0],dz=s.see[1]-s.from[1],l=Math.hypot(dx,dz)||1,k=Math.min(1.3,l);
      see([s.from[0]+dx/l*k,s.from[1]+dz/l*k],s.r??3.4,()=>({id:'tour:'+s.key,text:'Show '+g.name,name:s.name,act:()=>this.show(s)}),.6);
    }
    if(h)see([h.x,h.z],3,()=>({id:'tour:talk',text:'Talk',name:'to '+g.name,act:()=>this.word()}),-.2);
  }
  play(beats,done=()=>{}){
    const g=this.g,id=this.id;this.cast?.look?.(id,'lykos');
    return strip(this.life,{who:[id,'lykos'],beats:beats.map(b=>this.beat(b))},{names:{[id]:g.name,lykos:'Lykos'},done:()=>{this.cast?.look?.(id,null);done();this.life.host.save?.()}});
  }
  beat(b){return Array.isArray(b)&&b[0]==='x'?[this.id,b[1]]:b}
  beats(l){return l.map(b=>this.beat(b))}
  ask(){
    const g=this.g,o=this.own,back=o.seen[g.id]!=null,able=this.knows()>=need;let go=false;
    const start=()=>{go=true;return this.beats([['x','Oh, good! You go first, and I’ll ask the questions.']])};
    const menu=[...(able?[{say:'Come along. I’ll show you something.',then:start}]:[{say:'I don’t know my own way about yet.',then:()=>this.beats([['x','Well, have a look round, and come and find me when you do. I’m in no hurry.']])}]),
      {say:'What would you like to see?',then:()=>[...this.beats([['x',g.hints[hash(this.life.s.slot,3)%g.hints.length]]]),{choose:'people:tour2',options:[...(able?[{say:'I think I know where.',then:start}]:[]),{say:'Another time.',value:'end',then:[]}]}]},
      {say:'Not today.',value:'end',then:[]}];
    return this.play([...(back?[['x','There you are again! I’m still here, you see.']]:g.hello),{choose:'people:tour',options:menu}],()=>{if(go)this.begin()});
  }
  begin(){
    const o=this.own,g=this.g,slot=this.life.s.slot;o.last=slot;o.seen[g.id]=slot;if(o.next===g.id)o.next=null;
    this.on={slot,mood:0,past:[],asked:[],heart:false,i:0,next:24};this.t=0;this.near=true;this.cast?.follow?.(this.id,2.2);if(g.with)this.cast?.follow?.(UNCLE,4.6);
    this.life.host.aside?.('He can show people round the places that he knows. '+cap(g.called)+' comes along.',6);
  }
  /** He has brought somebody before a thing he knows. */
  show(s){
    const {g,on,life}=this,k=hash(on.past.length,life.s.slot+g.id.length);
    const heart=!on.heart&&g.heart.keys.includes(s.key),place=placeById.get(s.place)?.name??'';
    const good=(l,i)=>l[(k+i)%l.length];
    const after=way=>()=>{
      const m=weigh(g,s,way,on.past);on.mood+=heart?3:m;on.past.push({key:s.key,place:s.place,tags:s.tags,way});this.t=0;on.next=26;
      if(heart){on.heart=true;return [...this.beats(g.heart.keys[0]===s.key||!g.heart.else?g.heart.then:g.heart.else),...this.further()]}
      const line=way==='quiet'||way==='tall'||way==='proof'?good(g[way],1):null;
      const out=line?[['x',line]]:[];if(!line||Math.abs(m)>1.2)out.push(['x',m>=.6?good(g.good,on.past.length):m<=-.4?good(g.bad,on.past.length):good([...g.bad,...g.good],on.past.length)]);
      return [...this.beats(out),...this.question(),...this.further()];
    };
    const tag=s.tags.find(t=>tall[t])??'strange',lie=tall[tag][k%tall[tag].length];
    const opts=[
      {say:'Tell it as he saw it',then:()=>[['lykos','“'+s.name.replace(/”|“/g,'')+'.” That’s what I call it.'],[null,'He tells it just as he found it out, slowly, and with his hands.'],...after('story')()]},
      {say:'Say how he knows',then:()=>[['lykos',proofOf(s,k)],...after('proof')()]},
      {say:'Add a little',then:()=>[[null,lie],...after('tall')()]},
      {say:'Say nothing, and let '+(g.who.sex==='women'?'her':'him')+' look',then:()=>[[null,'They stand there and look. People have to walk round them.'],...after('quiet')()]}];
    // The thing itself first: he points, and they look where he looks.
    this.cast?.turn?.(this.id,s.see[0],s.see[1],.5);life.host.sound?.('touch');
    return this.play([[null,place+'. He stops, and points.'],{choose:'people:tell',options:opts}],()=>this.closed());
  }
  question(){
    const {g,on,life}=this;if(!on.past.length||on.past.length===1&&hash(life.s.slot,5)%2)return [];
    const left=g.asks.map((_,i)=>i).filter(i=>!on.asked.includes(i));if(!left.length)return [];
    const i=left[hash(life.s.slot,on.past.length)%left.length],q=g.asks[i];on.asked.push(i);
    return [...this.beats([['x',q.q]]),{choose:'people:back',options:q.options.filter(o=>!o.want||life.meets(o.want)).sort((a,b)=>!!b.want-!!a.want).map(o=>({say:o.say,then:()=>{on.mood+=o.mood;return this.beats([['x',o.then]])}}))}];
  }
  further(){
    const n=this.on.past.length;if(this.on.mood<-2.5)return [];if(n>=most)return [];if(n<3)return [];
    return [{choose:'people:further',options:[{say:'There’s something else.',then:[]},{say:'That was my city. The part I know.',then:()=>{this.ending=true;return []}}]}];
  }
  closed(){const on=this.on;if(!on)return;if(this.ending||on.past.length>=most||on.mood<-2.5){this.ending=false;this.finish()}}
  word(){
    const {g,on}=this;let end=false;
    return this.play([['x',on.past.length?'Where are we going?':'Well? You go first.'],{choose:'people:word',options:[{say:'What would you like to see?',then:()=>this.beats([['x',g.hints[(on.i++)%g.hints.length]]])},{say:'It isn’t far.',then:[]},{say:'Let’s leave it at that for today.',then:()=>{end=true;return []}}]}],()=>{if(end)this.finish()});
  }
  finish(){
    const {g,on,life}=this;if(!on)return;const n=on.past.length,great=on.mood>=4&&n>=3,poor=on.mood<0||n<2,pay=fee(on.mood,n),o=this.own;
    this.on=null;this.out=true;this.cast?.stay?.(this.id);if(g.with)this.cast?.stay?.(UNCLE);
    if(n){o.n++;life.skill.did('word',Math.max(.2,Math.min(1,.4+on.mood*.1)),.7)}
    const beats=[...this.beats([['x',great?g.bye.great:poor?g.bye.poor:g.bye.fair]])];
    if(pay)beats.push([null,g.name+' puts '+(pay===1?'an obol':'some small silver')+' into his hand.']);
    this.play(beats,()=>{
      if(pay)life.purse.earn(pay,'Showed '+g.name+' round');
      if(great){life.name.add('market',1.5,'Showed a stranger the city','talk');life.name.add('harbour',.8,'','talk');
        const more=guests.filter(x=>x.id!==g.id&&(o.seen[x.id]??-99)<life.s.slot-5);if(more.length)o.next=more[hash(life.s.slot,9)%more.length].id;
        life.note('He showed '+g.name+' of '+g.from+' the city.'+(on.heart?' There was one thing '+(g.who.sex==='women'?'she':'he')+' had really come for. They found it.':''),{title:'A stranger from '+g.from})}
      else if(!poor)life.name.add('market',.6,'','talk');
      life.host.save?.();
    });
  }
  /** Night has come, or he has slept: whoever was with him has gone to his inn. */
  dusk(){const had=this.on.past.length;if(had){const g=this.g,p=fee(this.on.mood,had);if(p)this.life.purse.earn(p,'Showed '+g.name+' round');this.own.n++;this.life.host.aside?.(g.name+' had to go back to the inn.')}this.on=null;this.leave()}
}
