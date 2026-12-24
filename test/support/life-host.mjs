// A city that is not there: enough of one for the life core, its plugins and
// the quests to be played in node. Everything that is said is kept.
import {Quests} from '../../src/game/quests.js';
import {Life} from '../../src/life/life.js';
import {fresh} from '../../src/game/save.js';
export function lifeHost({quests=[],plugins=[],works={},lessons=new Map(),state=fresh(),scenes={},at={x:0,z:0}}={}){
  const said=[],held=new Set();let hour=8;
  // Elements that remember their words and children, and can be clicked.
  const h=(spec,props,...kids)=>{const [tag,...cls]=spec.split('.');const el={tag,cls,props:props??{},kids:[],hidden:props?.hidden??false,style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){},contains:()=>false},
    append(...k){this.kids.push(...k.flat().filter(x=>x!=null&&x!==false))},replaceChildren(...k){this.kids=[];this.append(...k)},remove(){},addEventListener(){},setAttribute(k,v){this.props[k]=v},querySelector(){return null},querySelectorAll(){return []},focus(){},scrollIntoView(){},
    get text(){return this.kids.map(k=>typeof k==='object'?k.text??'':String(k)).join(' ')},click(){this.props.onclick?.({currentTarget:this,target:this,preventDefault(){}})},
    find(f){for(const k of this.kids)if(typeof k==='object'){if(f(k))return k;const r=k.find?.(f);if(r)return r}return null},all(f,out=[]){for(const k of this.kids)if(typeof k==='object'){if(f(k))out.push(k);k.all?.(f,out)}return out}};
    el.append(...kids);return el};
  const host={h,root:h('div'),state,said,held,pos:{x:at.x,z:at.z,y:0,yaw:0},folk:[],
    at(){return {...this.pos}},look:()=>({x:0,y:0,z:-1}),ground:()=>0,hour:()=>hour,setHour(v){hour=((v%24)+24)%24},
    hold:w=>held.add(w),free:w=>held.delete(w),aside:t=>said.push(t),toast:t=>said.push(t),sound(){},save(){},season(){},wayTo(){},weather(){},travel(v){host.pos.x=v[0];host.pos.z=v[1]},
    card(cards,done){for(const c of cards)said.push(c.text??c.title);done?.()},talk(scene,done){said.push('talk:'+scene);done?.()},device:()=>'keyboard',still:()=>true,settings:{},place(){}};
  const life=new Life(host,{plugins,works,lessons});
  host.quests=new Quests(quests,state,(event,{quest,step}={})=>{
    if(event==='begin')life.s.since[quest.id]=life.s.slot;
    if(event==='did'){life.give(step.reward,quest.title);if(step.lesson)life.learn(step.lesson)}
    if(event==='done'){life.give(quest.reward,quest.title);if(quest.lesson)life.learn(quest.lesson)}
    if(event==='late')life.give(quest.late,quest.title);
  },w=>life.meets(w));
  life.start();
  // Walk through the hours of a day, a quarter at a time, as the page does.
  const live=(hours,step=.25)=>{for(let t=0;t<hours;t+=step){host.setHour(hour+step);life.update(step*90);life.notice({...host.pos,hour})}};
  // What can be done here, as the page asks: the offers within reach.
  const offers=()=>{const out=[];life.offers((p,reach,make)=>{if(Math.hypot(p[0]-host.pos.x,p[1]-host.pos.z)<=reach)out.push(make())});return out.filter(Boolean)};
  return {host,life,quests:host.quests,state,said,live,offers,go(x,z){host.pos.x=x;host.pos.z=z;life.notice({...host.pos,hour})}};
}
