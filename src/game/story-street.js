// Puts the voices of the street into the mouths of people who are there. A
// line is only said when somebody fitting is close and nothing else is being
// said, and each at most once in an hour of play. It works with the story and
// without it, and is loaded once somebody is walking about.
import {voices,small} from './story-voices.js';
export const HOUR=3600;
const town=(x,z)=>x>-760&&x<420&&z>-900&&z<240;
/** Which voice may be heard now, and from whom? */
export function choose({x,z,hour,now,heard,people,list=voices}){
  let best=null;
  for(const v of list){
    if(now-(heard.get(v.id)??-1e9)<HOUR)continue;
    if(v.hours&&!(hour>=v.hours[0]&&hour<v.hours[1]))continue;
    if(!v.at&&!town(x,z))continue;
    const d=v.at?Math.hypot(v.at[0]-x,v.at[1]-z)/v.r:.5;if(d>1||best&&d>=best.d)continue;
    if(v.crowd&&people.filter(p=>Math.hypot(p.x-x,p.z-z)<12).length<v.crowd)continue;
    if(v.say){best={v,d,who:null};continue}
    let who=null,near=7.5;for(const p of people){
      const r=Math.hypot(p.x-x,p.z-z),age=p.look?.age??'adult';
      if(r>=near||r<1||p.post?.story||p.gone||p.look?.sex!==v.sex||age==='child'||v.age&&age!==v.age)continue;near=r;who=p;
    }
    if(who)best={v,d,who};
  }
  return best;
}
/** What the hill has changed in what somebody says. */
export const later=(v,act)=>act>5&&v.after5||act>4&&v.after4||null;

export class Street{
  // now(): seconds of play. heard: id → when. seen: what was heard before.
  constructor({el,now,heard=new Map(),seen=()=>[],keep=()=>{},act=()=>0}){Object.assign(this,{el,now,heard,seen,keep,act});this.times=new Map();this.rest=now()+25;this.smallAt=now()+100;this.until=null}
  notice({x,z,hour,people,quiet}){
    const t=this.now();
    if(this.until!==null&&(quiet||t>this.until)){this.until=null;this.el.classList.add('out')}
    if(quiet||this.until!==null||t<this.rest)return null;
    this.rest=t+1;
    const ask={x,z,hour,now:t,heard:this.heard,people};let b=choose(ask);
    if(!b&&t>this.smallAt)b=choose({...ask,list:small.filter(v=>this.act()>=(v.act??0))});
    if(!b)return null;
    const {v,who}=b,seen=this.seen(),n=this.times.get(v.id)??(seen.includes('voice:'+v.id)?1:0),l=later(v,this.act()),news=l&&!seen.includes('late:'+v.id),line=v.say??(news?l:v.lines[n%v.lines.length]);
    if(!v.note)this.smallAt=t+260;
    this.times.set(v.id,news?n:n+1);this.heard.set(v.id,t);this.rest=t+38;this.until=t+Math.max(4.2,line.length*.075);this.keep(v,t,news);
    const name=document.createElement('small');name.textContent=v.who??'';this.el.replaceChildren(...(v.say?[line]:[...(v.who?[name]:[]),'“'+line+'”']));
    this.el.hidden=false;this.el.classList.toggle('told',!!v.say);this.el.classList.remove('out');
    if(who){who.watching='visitor';who.eyes=4}
    return b;
  }
}
