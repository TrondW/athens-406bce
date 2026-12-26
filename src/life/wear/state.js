// What Lykos owns, what of it he has on, and what the road, the rain and other
// people's hands have done to it. Plain data in the save under plug.wear; the
// garments themselves are in catalogue.js, who sells and mends in shops.js.
//
// Nothing here is ever a bar or a number for the player: condition() says it in
// words. Nothing is destroyed, nothing is demanded: a worn cloak is a worn cloak.
import {wear,byId,places,START,GIVEN,outfit,isPicture} from './catalogue.js';
import {canDraw} from '../../game/hero-wear.js';
import {goods} from '../goods.js';
import {slot,date,START as ASHORE} from '../calendar.js';

/** The book of the story that a day belongs to, by the calendar alone (docs/life/STORY.md). */
const BOOKS=[slot('Maimakterion',12),slot('Poseideon',30),slot('Mounichion',12),slot('Maimakterion',6,1)];
export const bookOf=s=>1+BOOKS.filter(b=>s>=b).length;
const monthOf=s=>((Math.floor(s/6)%12)+12)%12;
/** Does it lie on a stall on this day? */
/** The how many days he has been ashore. */
export const dayOf=s=>s-ASHORE+1;
export const inSeason=(w,s)=>bookOf(s)>=w.when.book&&dayOf(s)>=(w.when.day??1)&&(!w.when.months||w.when.months.includes(monthOf(s)));
export const winter=s=>{const m=monthOf(s);return m>=4&&m<=7};
/** The things of the market that are clothes: what they are once he has put them on. A plain cloak is a plain cloak. */
export const GOODS={cloak:'m-plain',oldcloak:'m-old',tunic:'t-plain',shoes:'f-laced'};
/**
 * And as what a piece is counted by whoever wants "a cloak", when he has put it by to sell it or give it away. It stays what it
 * is, with its dust and its darns (Wardrobe.fold); a gift, a loan and what he always has are never put by.
 */
export const folded=w=>w.lent||w.gift||GIVEN.includes(w.id)?null:w.place==='mantle'?w.id==='m-old'?'oldcloak':'cloak':w.place==='tunic'?'tunic':w.place==='feet'?'shoes':null;

const num=(v,a,b,d)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d,rec=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};
const KEYS=['dust','wear','salt','mends'],made=(id,k)=>byId.get(id).make[k]??0;
const piece=(id,at,how)=>({at,how,dust:made(id,'dust'),wear:made(id,'wear'),salt:made(id,'salt'),mends:made(id,'mends')});
/** What a day on the road does. Leather and hems have the most of it. */
const DAY={tunic:[.05,.010],mantle:[.045,.007],feet:[.07,.013],belt:[.01,.004],head:[.03,.004],hand:[0,.002]};
const PALE=['t-cream','t-fine','m-white','m-lent'];
export const SHAKEN=.12,DARN=.45,FRAYED=.6;
/** Who sent him the cloak for the court (pack-two). */
export const LENT='lent by Pamphilos';
/** May it go to the fuller, the dyer or the mender? Of what he always has, only the sack. */
const goes=id=>!GIVEN.includes(id)||byId.get(id).place==='tunic';

export class Wardrobe{
  static fresh(){return {own:Object.fromEntries(GIVEN.map(id=>[id,piece(id,0,'')])),on:{...START},away:{},met:{},first:null,said:{},told:{},rain:0,pledge:null,moved:false}}
  static clean(raw){
    const r=rec(raw),s=Wardrobe.fresh(),own=rec(r.own);
    for(const [id,p] of Object.entries(own))if(byId.has(id)){
      const q=piece(id,num(p?.at,0,2000,0),typeof p?.how==='string'?p.how.slice(0,60):'');
      // The son has been dead since the summer: it was his father who sent the cloak.
      if(id==='m-lent'&&q.how==='lent by Theodoros')q.how=LENT;
      for(const k of KEYS)q[k]=k==='mends'?Math.floor(num(p?.[k],0,40,q[k])):num(p?.[k],0,1,q[k]);
      if(Number.isInteger(p?.colour)&&p.colour>=0&&p.colour<=0xffffff)q.colour=p.colour;if(p?.dyed)q.dyed=String(p.dyed).slice(0,20);if(p?.folded===true&&folded(byId.get(id)))q.folded=true;s.own[id]=q;
    }
    const on=outfit(r.on,START);
    for(const [id,a] of Object.entries(rec(r.away)))if(s.own[id]&&goes(id)&&Number.isFinite(a?.back)){
      const p=byId.get(id).place,i=a.instead;
      s.away[id]={back:num(a.back,0,2000,0),who:a.who==='hagne'?'hagne':a.who==='theano'?'theano':'fuller',...(Number.isInteger(a.colour)?{colour:a.colour}:{}),...(a.wore===true?{wore:true,instead:i===null||byId.get(i)?.place===p?i:id===START[p]?on[p]:START[p]}:{})};
    }
    // Something of his is always here to be put on: if every tunic were away, the sack would never have been sent.
    const here=w=>w.place==='tunic'&&s.own[w.id]&&!s.away[w.id];if(!wear.some(here))delete s.away[START.tunic];
    const spare=(wear.find(w=>w.id===START.tunic&&here(w))??wear.find(w=>here(w)&&!s.own[w.id].folded)??wear.find(here)).id;
    for(const p of places)s.on[p]=on[p]===null||s.own[on[p]]&&!s.away[on[p]]&&!s.own[on[p]].folded?on[p]:p==='tunic'?spare:START[p];
    delete s.own[s.on.tunic].folded;
    for(const k of ['met','said','told'])s[k]=Object.fromEntries(Object.entries(rec(r[k])).filter(([,v])=>Number.isFinite(v)));
    s.first=byId.has(r.first)?r.first:null;s.pledge=s.own[r.pledge]?r.pledge:null;s.rain=num(r.rain,0,1,0);s.moved=r.moved===true;return s;
  }
  constructor(life){this.life=life;this.trying=null;this.leaving=null;this.next=null;const W=this;
    // What he has put by lies in the satchel and has its weight there (life/satchel.js, also).
    life.satchel.also={count:g=>W.by(g).length,asked:g=>!!W.leaving&&W.by(g)[0]===W.leaving,take:(g,n)=>W.by(g).slice(0,n).filter(id=>W.lose(id)).length,get weight(){return Object.keys(W.mine.own).filter(id=>W.lies(id)).reduce((s,id)=>s+(goods[folded(byId.get(id))].weight??0),0)}};
  }
  get mine(){return this.life.mine('wear')}
  get slot(){return this.life.s.slot}
  get on(){return this.mine.on}
  owns(id){return !!this.mine.own[id]}
  /** His, and lying where he can put it on. */
  has(id){return !!this.mine.own[id]&&!this.mine.away[id]&&!this.pledged(id)}
  // ---- put by ----
  /** Put by in the satchel, and still his. */
  lies(id){return !!this.mine.own[id]?.folded&&this.has(id)}
  /** All that a "cloak" or a "tunic" may mean there, the plainest first; but first what he has just been asked about. */
  by(g){return wear.filter(w=>folded(w)===g&&this.lies(w.id)).sort((a,b)=>(b.id===this.leaving)-(a.id===this.leaving)||a.price-b.price).map(w=>w.id)}
  /** Takes it off if he has it on. 'full' if it does not go in, 'bare' if he has no other tunic here to put on instead. */
  fold(id,{late=false}={}){
    const g=byId.has(id)&&folded(byId.get(id));if(!g||!this.has(id)||this.lies(id))return false;if(!this.life.satchel.fits(g,1))return 'full';
    const p=byId.get(id).place;if(this.on[p]===id){if(this.instead(id)===id)return 'bare';this.put({[p]:this.instead(id)},{late})}this.mine.own[id].folded=true;this.life.tell('goods',{id:g,by:1,where:'satchel'});return true;
  }
  unfold(id){const q=this.mine.own[id];if(!q?.folded)return false;delete q.folded;return true}
  /** What somebody gives for this one, measured against a new one of its kind. */
  worth(id){const w=byId.get(id),q=this.piece(id),g=goods[folded(w)];return g&&q?Math.max(.35,Math.min(1.25,w.price/g.price))*(1-.45*Math.max(0,q.wear-(w.make.wear??0)))*(1-.2*q.dust):1}
  /** Theano keeps his best cloak as long as he owes her on it (dues/). */
  pledged(id){return !!id&&this.mine.pledge===id&&!!this.life.byId?.get('dues')&&!!this.life.mine('dues').pawn}
  /** What he can leave with her: his best cloak, or, as long as he has none, the blanket of his bed. */
  pledge(){const id=this.best();this.mine.pledge=id;if(id)this.unfold(id);if(id&&this.on.mantle===id)this.put({mantle:null});return id?'cloak':'blanket'}
  get pawned(){return this.mine.pledge?'cloak':'blanket'}
  best(){return wear.filter(w=>w.place==='mantle'&&!w.lent&&this.has(w.id)).sort((a,b)=>(b.price||60)-(a.price||60))[0]?.id??null}
  list(place){return wear.filter(w=>(!place||w.place===place)&&this.mine.own[w.id])}
  piece(id){return this.mine.own[id]??null}
  /** How far each of his pieces is worn, for the body (hero-wear.js). */
  get states(){return Object.fromEntries(Object.entries(this.mine.own).map(([id,{dust,wear,salt,mends,colour}])=>[id,{dust,wear,salt,mends,...(colour===undefined?{}:{colour})}]))}

  // ---- getting and putting on ----
  /** A piece is his from now on. how: 'from Melitta', 'a gift of Hagne'. Returns false if he had it. */
  get(id,how=''){
    if(!byId.has(id)||this.owns(id))return false;this.mine.own[id]=piece(id,this.slot,how);this.life.tell('garment',{id,how});return true;
  }
  /** No longer his: sold, given, or gone back to its owner. Not the tunic on his back, if no other one is here. */
  /** What is lent comes off, and his own goes on: the best that hangs there. Before he gives it back, for he cannot hand over what he wears. */
  ownMantle(){if(byId.get(this.on.mantle)?.lent)this.put({mantle:this.list('mantle').filter(w=>!w.lent&&this.has(w.id)&&!this.lies(w.id)).sort((a,b)=>b.price-a.price)[0]?.id??null})}
  lose(id){
    const m=this.mine;if(!m.own[id]||GIVEN.includes(id))return false;const p=byId.get(id).place,worn=m.on[p]===id,to=worn?this.instead(id):null;if(to===id)return false;
    delete m.own[id];delete m.away[id];if(this.leaving===id)this.leaving=null;if(worn)this.put({[p]:to});return true;
  }
  /** Put on, or off with null; without a belt he is never, then it is the cord again. Only what is his and here. Returns the outfit he has now. late: it is shown on him with show(), later. */
  put(what,{late=false}={}){
    const was={...this.on},want=typeof what==='string'?{[byId.get(what)?.place]:what}:{...what};
    if(want?.belt===null)want.belt=START.belt;
    for(const [p,id] of Object.entries(want??{}))if(places.includes(p)&&(id===null?p!=='tunic':this.has(id)&&byId.get(id).place===p)){this.mine.on[p]=id;if(id)this.unfold(id)}
    if(places.some(p=>was[p]!==this.on[p]))this.life.tell('dressed',{on:{...this.on},was});if(!late)this.show();return {...this.on};
  }
  /** What he holds before him or has on only to see how it looks. null: his own things again. */
  try(what,{late=false}={}){
    this.trying=what?outfit(what,this.on):null;return late?null:this.show();
  }
  /** He holds it before him: it is made meanwhile, so that he need not wait with his arms up. Gives a promise that it lies ready. */
  ahead(what){
    const on=outfit(what,this.on);if(this.next&&places.every(p=>this.next.on[p]===on[p]))return this.next.lies;this.unready();const body=this.life.host.hero?.body;if(!body?.dress)return Promise.resolve();let go,ready;const when=new Promise(r=>{go=r}),lies=new Promise(r=>{ready=r});
    this.next={on,go,lies,worn:body.dress({...on,state:this.states},{when,ready})};return lies;
  }
  /** What lies ready is not wanted after all. */
  unready(){this.next?.go(false);this.next=null}
  /** What is to be seen on him now. */
  get shown(){return this.trying??this.on}
  show(){
    // It has been lying ready since he took it off its peg.
    const a=this.next,on=this.shown;this.next=null;if(a){const same=places.every(p=>a.on[p]===on[p]);a.go(same);if(same)return this.worn=a.worn}
    return this.worn=this.life.host.hero?.body?.dress?.({...on,state:this.states})??Promise.resolve(false);
  }

  // ---- days ----
  dawn(report){
    const m=this.mine;for(const p of places){const id=m.on[p],q=id&&m.own[id];if(!q)continue;const [d,w]=DAY[p];q.dust=Math.min(.9,q.dust+d*(PALE.includes(id)?1.5:1)*(1+m.rain*1.6));q.wear=Math.min(.95,q.wear+w);this.met(id)}
    m.rain=0;
    for(const [id,a] of Object.entries(m.away))if(this.slot>=a.back){delete m.away[id];const q=m.own[id];if(!q)continue;
      if(a.who==='hagne'){q.colour=a.colour;q.dyed='hagne';q.dust=0}else if(a.who==='fuller'){q.dust=0;q.salt=0}else this.darn(q);
      const w=byId.get(id);report.push({kind:'wear',text:BACK[a.who](low(w))});
      // What he gave away while he had it on he puts on again, if he still has on what he took instead: never over something better.
      if(a.wore&&this.on[w.place]===a.instead)this.mine.on[w.place]=id}
    // A wreath lasts as long as leaves do.
    for(const id of Object.keys(m.own)){const k=byId.get(id).keeps;if(k&&this.slot-m.own[id].at>=k){if(this.on.head===id)m.on.head=null;delete m.own[id];report.push({kind:'wear',text:'The wreath has dropped its leaves on his pillow. It burns well.'})}}
    this.show();
  }
  /** How often he has been out in it. */
  met(id){const t=this.mine.met;return t[id]=(t[id]??0)+1}
  darn(q){q.mends++;q.wear=Math.max(.05,q.wear-.4)}
  /** Out of the door with it, and against the wall: most of the dust stays there. Once a day each. */
  shake(id,{late=false}={}){const q=this.piece(id),m=this.mine;if(!q||q.dust<=SHAKEN||m.told['shake:'+id]===this.slot)return false;m.told['shake:'+id]=this.slot;q.dust=Math.max(SHAKEN,q.dust*.45);if(!late)this.show();return true}
  /** Two days with the fuller, the dyer or the mender. */
  send(id,who,{days=2,colour}={}){
    const m=this.mine,w=byId.get(id);if(!this.has(id)||!goes(id))return false;const wore=this.on[w.place]===id,to=wore?this.instead(id):null;if(to===id)return false;
    this.unfold(id);let his=wore;
    if(wore){
      this.put({[w.place]:to});
      // He only had this on because another one is away: then it is that one that he changes back into.
      for(const a of Object.values(m.away))if(a.wore&&a.instead===id){a.instead=to;his=false}
    }
    m.away[id]={back:this.slot+days,who,...(colour===undefined?{}:{colour}),...(his?{wore:true,instead:to}:{})};this.show();return true;
  }
  /** What he puts on when this comes off him: the sack, or while that is away another tunic that is here; one out of the satchel last. The same one, if there is none. */
  instead(id){const p=byId.get(id).place;return p!=='tunic'?START[p]:id!==START.tunic&&this.has(START.tunic)?START.tunic:this.other(p,id)}
  other(place,not){const l=this.list(place).filter(w=>w.id!==not&&this.has(w.id));return (l.find(w=>!this.lies(w.id))??l[0])?.id??not}
  /** The second-hand cloak that he had brought for his house: the one on the peg is his to put on. Once, whatever becomes of it. bought: just now; otherwise only if he has never had it on. */
  peg(bought=false){const t=this.mine.told;if(t.peg!==undefined)return false;t.peg=this.slot;return (bought||!this.mine.met['m-old'])&&this.get('m-old','from the peg')}

  // ---- what one sees ----
  /** In words, the worst first; '' if there is nothing to say. */
  condition(id){
    const q=this.piece(id),w=byId.get(id);if(!q)return '';const a=this.mine.away[id];
    if(a)return {fuller:'At the fuller’s',hagne:'In Hagne’s vat',theano:'On Theano’s knee'}[a.who]+', back '+when(a.back-this.slot)+'.';
    if(this.pledged(id))return 'With Theano, until he has paid.';
    const out=[],leather=w.place==='feet',belt=w.place==='belt';
    if(belt){if(q.wear>=FRAYED)out.push('It’s nearly worn through.');else if(q.wear>=DARN)out.push(w.make.kind==='strap'?'There’s a crack at the third hole.':'The edge is coming loose.');if(q.dust>=.25)out.push('Dusty.');return out.join(' ')}
    if(q.wear>=FRAYED)out.push(leather?'The soles are nearly gone.':'You can see daylight through it.');else if(q.wear>=DARN)out.push(leather?'The left one lets the wet in.':'It’s going at the shoulder.');
    if(q.dust>=.5)out.push(leather?'Thick with dust.':'It’s full of dust.');else if(q.dust>=.25)out.push(leather?'Dusty.':'Dust at the hem.');
    if(q.salt>=.2&&q.dust<.5)out.push('There’s a white line of salt on it.');const by=q.mends-made(id,'mends');if(by>0)out.push(by===1?'Darned once.':'Darned '+(['','','twice','three times'][by]??'more than once')+'.');
    return out.slice(0,2).join(' ');
  }
  /** What of it is to be seen on him: nobody speaks of a hat that nobody has drawn (game/hero-wear.js). */
  get seen(){const gone=this.life.host.hero?.body?.wardrobe?.missing??[];return Object.fromEntries(places.map(p=>[p,this.on[p]&&canDraw(this.on[p])&&!gone.includes(this.on[p])?this.on[p]:null]))}
  /** What people may say something about: words for people/rules.js, the plainest last. rain: how hard it rains on him. */
  tokens({hour=12,wet=0,feast=false}={}){
    const m=this.mine,o=this.seen,s=this.slot,own=id=>m.own[id],out=[],fresh=id=>id&&!GIVEN.includes(id)&&own(id)&&(m.met[id]??0)<3&&s-own(id).at<8;
    if(isPicture(o))out.push('picture');if(wet>.4)out.push('wet');
    if(fresh(o.mantle))out.push('new-mantle');if(fresh(o.tunic))out.push('new-tunic');if(fresh(o.feet))out.push('new-feet');if(fresh(o.belt))out.push('new-belt');
    if(o.mantle)out.push(o.mantle);if(o.head==='h-wreath'&&!feast)out.push('wreath-late');if(o.head==='h-petasos')out.push('h-petasos');
    if(o.tunic==='t-sack'){if(feast)out.push('feast-sack');out.push('sack')}else out.push(o.tunic);
    if(o.feet==='f-bare')out.push(winter(s)?'bare-winter':'bare');else if(o.feet==='f-boots'||o.feet==='f-laced')out.push(o.feet);
    if(winter(s)&&!o.mantle)out.push('cold');if(o.hand)out.push('staff');for(const id of [o.belt,o.hand])if(byId.get(id)?.gift)out.push(id);
    const dirty=places.some(p=>p!=='feet'&&o[p]&&own(o[p])?.dust>=.5);if(dirty)out.push('dusty');if(o.tunic!=='t-sack'&&(own(o.tunic)?.mends??0)>made(o.tunic,'mends'))out.push('patched');
    return out;
  }
  /** Old saves: cloth that lay in the satchel or the chest becomes clothes, once, and he puts it on. */
  move(){
    const m=this.mine,l=this.life,hangs=()=>!!l.byId?.get('home')&&!!l.mine('home').things?.includes('cloak');
    // For a while whoever bought it for his house was only shown it there.
    if(m.moved){if(hangs())this.peg();return []}
    m.moved=true;const got=[];
    for(const [g,id] of Object.entries(GOODS))for(const load of [l.satchel,l.stash])if(!this.owns(id)&&load.has(g)&&load.take(g,1,{quiet:true})&&this.get(id,'from the satchel'))got.push(id);
    if(hangs()&&this.peg())got.push('m-old');
    for(const id of got.sort((a,b)=>byId.get(a).price-byId.get(b).price))m.on[byId.get(id).place]=id;return got;
  }
}
const low=w=>w.name[0].toLowerCase()+w.name.slice(1);
const when=n=>n<=1?'tomorrow':'in '+(['','','two','three','four'][n]??n)+' days';
const BACK={fuller:n=>'The fuller’s boy came to the door with '+the(n)+'. It’s clean, and it smells a bit odd.',hagne:n=>'Hagne’s finished '+the(n)+', and it’s dry. There’s a blue thumbprint on the inside.',theano:n=>'Theano’s sent back '+the(n)+'. He has to look twice to find the darn.'};
export const the=n=>/^(hagne|theodoros|myrto|karion|the |a )/i.test(n)?n.replace(/^a /,'the '):'the '+n;
export {low,date};
