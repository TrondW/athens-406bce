// The tester's table. A tray of coins, one after another: look, let it ring,
// lay it on the scales, and decide. Good silver goes into the bag, silvered
// bronze is cut through, a foreign owl of good silver is given back. Looking
// and listening take a moment each, so whoever has learned to see is faster.
// The three ways follow the law of Nikophon (375/4, RO 25), a generation later;
// that a tester worked like this in 406 is inferred.
import {tray} from '../coins.js';
import {keycap} from '../../inputs.js';
import {svg} from '../marks.js';
import {T} from '../../works-art/slip.js';
import {small,close,ahead} from '../coin-view.js';
import {pic,ring,wave,said} from '../parts.js';
const right={good:'keep',bad:'cut',foreign:'back'};
// The scales as a vase has them: a hand from above holds them by a ring, the good
// coin lies on the right, his on the left, and a light one goes up. Silver and bronze with a dark contour, like the rest of the pictures.
const scales=(tilt,owlSize)=>{
  const ink=T.line,skin='#dfe6e2',bronze='#c19c49',line=(d,w=1.8,c=ink)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,fill=(d,c,w=1.8)=>`<path d="${d}" fill="${c}" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round"/>`,a=-tilt,r=a*Math.PI/180,Y=52;
  const pan=k=>{const x=100-66*k*Math.cos(r),y=Y-Math.sin(r)*66*k,b=y+62;return line(`M${x} ${y}L${x-23} ${b}M${x} ${y}L${x+23} ${b}M${x} ${y}L${x-3} ${b-1}`,1.4)+`<ellipse cx="${x}" cy="${b-2}" rx="${owlSize}" ry="${owlSize*.36}" fill="#e9edec" stroke="${ink}" stroke-width="1.6"/>`+line(`M${x-owlSize*.55} ${b-2.4}C${x-owlSize*.2} ${b-2-owlSize*.22} ${x+owlSize*.3} ${b-2-owlSize*.2} ${x+owlSize*.6} ${b-2.6}`,1,'#76817c')+fill(`M${x-27} ${b}C${x-20} ${b+15} ${x+20} ${b+15} ${x+27} ${b}C${x+14} ${b+4} ${x-14} ${b+4} ${x-27} ${b}Z`,bronze)+line(`M${x-15} ${b+7}C${x-6} ${b+10} ${x+6} ${b+10} ${x+13} ${b+7.5}`,1,'#7a5f24')};
  return svg(fill('M112-4C108 8 110 16 107 23L93 22C92 14 86 6 82-6Z',skin)+fill('M91 20C87 23 87 32 92 35C97 38 106 37 108 33C111 28 110 22 107 21C102 18 96 18 91 20Z',skin)+line('M97 25C96 29 97 32 98 35M103 24C102 28 103 32 104 35M99 4L98 14',1.1)+fill('M76-6L84 3L92 0L100 4L107 0L114 3L120-6Z',T.cloth)
    +line(`M100 34V${Y}M100 ${Y}V${Y+19}`,2.2)+fill(`M97 ${Y+17}H103L101.5 ${Y+25}H98.5Z`,bronze,1.4)+`<g transform="rotate(${a} 100 ${Y})">`+fill(`M32 ${Y-1.6}C60 ${Y-4} 86 ${Y-5} 100 ${Y-5}C114 ${Y-5} 140 ${Y-4} 168 ${Y-1.6}V${Y+1.6}C140 ${Y+2.6} 60 ${Y+2.6} 32 ${Y+1.6}Z`,bronze)+line(`M66 ${Y-3.6}V${Y+2}M134 ${Y-3.6}V${Y+2}`,1.2)+`</g>`+pan(1)+pan(-1));
};
/** How well a tray was done: rights out of n, and a little for quick hands. */
export function grade(rights,n,seconds,calm=false){const pace=calm?1:Math.max(0,Math.min(1,1-(seconds/n-4.5)/8));return Math.round(rights/n*(.82+.18*pace)*1000)/1000}
export class Coins{
  constructor(life,opts,done){
    this.life=life;this.done=done;this.list=opts.list??tray(opts.seed??'tray',opts.n??12,{foreign:opts.foreign!==false});this.i=0;this.rights=0;this.t=0;this.wait=0;this.rang=this.weighed=false;this.calm=!!life.host.settings?.calm;
    const h=life.host.h,b=(k,text,key,cls='')=>h('button.do'+cls,{onclick:()=>this.act(k)},h('kbd',null,pad?{ring:'▲',weigh:'A',keep:'◀',back:'▼',cut:'▶'}[k]:key),text),pad=life.host.device?.()==='gamepad';
    this.big=h('div.under-eye');this.tell=h('p.tells',{'aria-live':'polite'});this.rest=h('div.waiting',{'aria-hidden':'true'});this.show=h('div.shows');
    this.el=h('section.leaf.market.tester',{role:'dialog','aria-modal':'true','aria-label':'Testing coins'},h('div.leaf-in',null,h('header.leaf-head',null,h('small',null,'At Leukon’s table'),h('h2',null,'Silver or not'),h('button.leaf-close',{onclick:()=>this.act('stop')},keycap(life.host,'Esc'),'Leave')),
      h('div.leaf-body',null,this.rest,h('div.bench',null,this.big,h('div',null,this.show,this.tell)),h('div.does.try',null,b('ring','Let it ring','E'),b('weigh','On the scales','Q')),
        h('div.does.judge',null,b('keep','Good, into the bag','A','.main'),b('back','Foreign, give it back','S','.main'),b('cut','Bronze, cut it','D','.main')))));
  }
  begin(){this.life.host.root.append(this.el);this.next('Red at the edge, a dull sound, too light in the pan: bronze. An owl whose letters are wrong is good silver from somewhere else.')}
  gone(){this.el.remove()}
  look(cut=false){const c=this.now,big=c.value===24;return close(this.life.host.h,this.life,big?'owl':'drachma',cut?{...c,cut}:c,{cls:big?'large':'small'})}
  get now(){return this.list[this.i]}
  next(text=''){
    const h=this.life.host.h,c=this.now;this.rang=this.weighed=false;this.show.replaceChildren();this.tell.textContent=text;
    this.big.replaceChildren(this.look());
    const soon=x=>x&&ahead(x.value===24?'owl':'drachma',x);soon({...c,cut:true});soon(this.list[this.i+1]);
    this.rest.replaceChildren(...this.list.slice(this.i+1).map(x=>small(h,x.value===24?'owl':'drachma',Math.round((x.turn+22)/11))));
  }
  act(k){
    if(k==='stop')return this.done(null);if(this.wait>0||!this.now)return;const h=this.life.host.h,c=this.now;
    if(k==='ring'){this.rang=true;ring(this.life,c.ring);this.show.replaceChildren(wave(h,c.ring));this.tell.textContent=said[c.ring];return}
    if(k==='weigh'){this.weighed=true;const full=c.value===24?17.1:4.25,light=c.grams<full*.93;this.show.replaceChildren(pic(h,scales(light?-11:Math.max(-1.5,Math.min(1.5,(c.grams/full-1)*60)),c.value===24?15:9),'scales'));this.tell.textContent=light?'The good one on the right goes down, and stays down.':'The beam comes to rest in the middle.';return}
    const ok=right[c.kind]===k;if(ok)this.rights++;if(k==='cut'){this.big.replaceChildren(this.look(true));this.life.host.sound?.('act')}else this.life.host.sound?.(ok?'choose':'next');
    this.tell.textContent=k==='cut'?(c.kind==='bad'?'Red all the way through. Into the box for the Mother of the Gods.':c.kind==='foreign'?'White inside. It was good silver, and it was from Egypt.':'White inside. The owner says a word that is not used at tables.')
      :k==='back'?(c.kind==='foreign'?'Good silver, wrong letters. He takes it back and tries the next man.':c.kind==='bad'?'It was bronze. Now it is somebody else’s trouble.':'There was nothing wrong with it. He goes off, offended.')
      :c.kind==='bad'?'Leukon takes it out of the bag again, without a word.':c.kind==='foreign'?'Leukon looks at the letters, and then at him.':['Good.','Into the bag.','An honest one.'][this.i%3];
    this.wait=ok?(this.calm?1:.75):1.9;
  }
  update(dt){
    if(this.wait>0){if((this.wait-=dt)<=0){this.wait=0;this.i++;if(this.i>=this.list.length){const s=grade(this.rights,this.list.length,this.t,this.calm);return this.done(s,{rights:this.rights,of:this.list.length})}this.next()}return}
    this.t+=dt;
  }
  key(e){if(e.repeat)return;const k={KeyE:'ring',Space:'ring',ArrowUp:'ring',KeyW:'ring',KeyQ:'weigh',KeyF:'weigh',KeyA:'keep',ArrowLeft:'keep',KeyS:'back',ArrowDown:'back',KeyD:'cut',ArrowRight:'cut',Escape:'stop'}[e.code];
    if(e.code==='Tab'){const f=[...this.el.querySelectorAll('button')];e.preventDefault();f[(f.indexOf(document.activeElement)+(e.shiftKey?-1:1)+f.length)%f.length]?.focus();return}
    if(e.code==='Enter'){const f=globalThis.document?.activeElement;if(this.el.contains?.(f)){e.preventDefault?.();f.click()}return}
    if(k){e.preventDefault?.();this.act(k)}}
  pad(act,way){const k={left:'keep',down:'back',right:'cut',up:'ring'}[way]??{map_confirm:'weigh',close_modal:'stop'}[act];if(k)this.act(k)}
}
