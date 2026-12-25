// The one place on the screen where the game speaks by itself.
import {Queue} from './queue.js';
import {screen} from './priority.js';
import {pile} from './coins.js';
import {say} from '../money.js';
import {cue,count} from './cues.js';
import {coins} from '../money.js';
export class Notices{
  constructor(host,quiet){
    this.host=host;this.el=host.h('div.notice',{hidden:true,role:'status'});host.root.append(this.el);
    this.queue=new Queue({quiet,show:n=>{screen.note=n.danger?'danger':'note';this._show(n)},hide:()=>{screen.note=null;this.el.classList.add('out')}});
  }
  push(n){this.queue.push(n)}
  _show(n){
    const {h,audio}=this.host;this.el.className='notice '+n.kind+(n.danger?' danger':'');this.el.hidden=false;void this.el.offsetWidth;
    if(n.kind==='coin'){
      const sum=Math.abs(n.by);
      this.el.replaceChildren(pile(h,sum),h('p',null,(n.by>0?'':'Paid ')+say(sum)),n.why?h('small',null,n.why):'');
      if(!n.heard)count(audio,coins(sum),()=>this.host.xp?.walker?.knock?.(0,.18,18));
    }else{
      this.el.replaceChildren(n.small?h('small',null,n.small):'',h('p',null,n.text));
      if(n.kind!=='thread')cue(audio,n.cue??'pen');
    }
    this.el.classList.add('in');
  }
  update(dt){this.queue.update(dt)}
  gone(){this.queue.clear();this.el.remove()}
}
