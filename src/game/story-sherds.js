// Two rows of broken pots: what he saw, and what he was told. Any piece can
// be moved, as often as wanted. Nothing rings when a row is right; the boy
// asks a question when it is not.
import {h} from '../ui/experience.js';
import {testimony,doubts} from './story-text.js';
import {marks} from './story-drawings.js';
export class Sherds{
  constructor(story,done){
    this.story=story;this.done=done;this.row=Object.fromEntries(Object.entries(testimony).map(([id,t])=>[id,t.put]));this.born=story.t;
    this.el=h('section.sherds',{role:'dialog','aria-modal':'true','aria-label':'Two rows of sherds'});this.said=h('p.sherds-said',{'aria-live':'polite'});
    story.xp.root.append(this.el);this.draw(Object.keys(testimony)[0]);this.said.textContent='Above, what he saw. Below, what he was told. Mikon looks along the rows, and is not content.';
    document.exitPointerLock?.();
  }
  draw(focus){
    const side=(id,title)=>h('div.sherds-row',null,h('h2',null,title),h('div',null,...Object.entries(testimony).filter(([k])=>this.row[k]===id).map(([k,t])=>{
      const b=h('button',{onclick:()=>this.move(k)});b.dataset.id=k;b.innerHTML=marks(t.draw);b.append(h('span',null,t.text),h('small',null,t.from??''));return b})));
    const touch=this.story.xp.touch.on,pad=this.story.xp.walker.activeInputDevice==='gamepad';
    this.el.replaceChildren(side('saw','Saw'),side('told','Was told'),h('footer',null,this.said,h('p.keys',null,touch?'Tap a piece to move it.':[h('kbd',null,pad?'A':'E'),'Move it across']),h('button.leave',{onclick:()=>this.leave()},touch?'':h('kbd',null,pad?'B':'Enter'),'Leave them so')));
    this.el.querySelector('[data-id="'+focus+'"]')?.focus({preventScroll:true});
  }
  move(id){this.row[id]=this.row[id]==='saw'?'told':'saw';this.story.sound('choose');this.said.textContent='';this.draw(id)}
  leave(){
    if(this.story.t-this.born<.4)return;
    const wrong=Object.entries(testimony).filter(([k,t])=>(this.row[k]==='saw')!==t.saw).map(([k])=>k);
    if(wrong.length){const w=wrong[0];this.said.textContent=doubts[w]??doubts.over;this.story.sound('next');return}
    this.said.textContent=doubts.done;this.story.sound('note');
    if(!this.over){this.over=true;setTimeout(()=>{this.el.remove();this.done()},this.story.xp.settings.motion==='off'?700:1900)}
  }
  step(n){const b=[...this.el.querySelectorAll('[data-id],.leave')],i=b.indexOf(document.activeElement);b[(i+n+b.length)%b.length]?.focus()}
  key(e){
    if(e.repeat||this.over)return;const c=e.code;
    if(['ArrowDown','ArrowRight','KeyS','KeyD'].includes(c)||c==='Tab'&&!e.shiftKey)this.step(1);
    else if(['ArrowUp','ArrowLeft','KeyW','KeyA','Tab'].includes(c))this.step(-1);
    else if(c==='Enter')this.leave();
    else if(['KeyE','Space'].includes(c)){const b=document.activeElement;if(b?.classList.contains('leave'))this.leave();else if(b?.dataset.id)this.move(b.dataset.id)}
    else if(c==='Escape')this.leave();else return;
    e.preventDefault();
  }
  pad(act){if(this.over)return;if(act==='map_next')this.step(1);else if(act==='map_prev')this.step(-1);else if(act==='map_confirm'){const id=document.activeElement?.dataset.id;if(id)this.move(id)}else if(act==='close_modal')this.leave()}
}
