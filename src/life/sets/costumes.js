// A hundred and twenty drachmas, twenty-four men. Four choices, three
// questions: is it seen from the last row, can one dance in it, is it an oar?
import {C,RED,frieze,say,shape,strokes,dot,ring,mix} from '../works-art/brush.js';
import {figure,stride} from '../works-art/figure.js';
import {pole} from '../works-art/things.js';
export const PURSE=120;
export const rows=[
  {id:'cloth',name:'On the body',of:[
    {id:'sail',name:'Old sail, patches and all',cost:22,is:[1,2,2]},{id:'blue',name:'New wool, dyed sea-blue',cost:78,is:[3,2,1]},{id:'bare',name:'A strap, and paint on the skin',cost:8,is:[1,3,1]}]},
  {id:'head',name:'On the head',of:[
    {id:'blade',name:'An oar-blade of thin wood',cost:36,is:[3,1,3]},{id:'weed',name:'A wreath of weed',cost:4,is:[1,3,1]},{id:'felt',name:'A felt cap',cost:14,is:[1,3,0]}]},
  {id:'hand',name:'In the hand',of:[
    {id:'lath',name:'A painted lath',cost:12,is:[2,2,2]},{id:'oar',name:'A real oar',cost:48,is:[2,0,3]},{id:'none',name:'Nothing',cost:0,is:[0,3,0]}]},
  {id:'mark',name:'And on the front',of:[
    {id:'eyes',name:'Two eyes, as on a ship',cost:16,is:[2,3,1]},{id:'stripe',name:'A white stripe',cost:10,is:[2,3,0]},{id:'plain',name:'Nothing',cost:0,is:[0,3,0]}]},
];
export const asks=[['From the last row',5,'Too small. From up there it’s porridge.','One sees them from the last row.'],['Dancing in it',8,'They’ll knock each other’s teeth out.','One can dance in it.'],['Is it an oar?',5,'It could be anything. It could be a leek.','That’s an oar.']];
/** What it costs, and how it answers the three questions. */
export function judge(pick){const of=rows.map(r=>r.of.find(o=>o.id===pick[r.id])??r.of[0]),cost=of.reduce((n,o)=>n+o.cost,0),sum=[0,1,2].map(i=>of.reduce((n,o)=>n+o.is[i],0)),ok=sum.map((n,i)=>n>=asks[i][1]);return {cost,sum,ok,score:cost>PURSE?0:ok.filter(Boolean).length/3}}
const css='.dress{position:absolute;inset:0;z-index:7;background:var(--card);color:var(--print);pointer-events:auto;display:grid;grid-template-columns:minmax(240px,.8fr) minmax(0,1.2fr);overflow:auto}.dress canvas{width:100%;height:100%;min-height:200px;display:block}.dress-in{padding:22px 28px;overflow:auto}.dress h2{font:400 calc(28px*var(--words))/1.1 var(--face);margin:0 0 4px}.dress p{margin:4px 0 10px;font:calc(18px*var(--words))/1.4 var(--face)}.dress fieldset{border:0;margin:0 0 10px;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.dress legend{font:500 calc(16px*var(--words))/1.4 var(--plain);color:var(--soft);padding:0;margin-bottom:3px}.xp .dress button{min-height:52px;text-align:left;padding:9px 12px;border:2px solid var(--rule);border-radius:3px;background:#fffaf0;color:var(--print);font:calc(17px*var(--words))/1.25 var(--face)}.xp .dress button small{display:block;font:calc(16px*var(--words))/1.3 var(--plain);color:var(--soft)}.xp .dress button[aria-pressed=true]{border-color:var(--clay);box-shadow:inset 0 5px var(--clay)}.xp .dress button:focus-visible{outline:3px solid var(--clay-dark);outline-offset:2px}.xp .dress .do{background:var(--clay);color:#fff8ec;border:0;padding:12px 20px}.dress-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}.dress ul{list-style:none;margin:8px 0;padding:0;font:calc(18px*var(--words))/1.5 var(--face)}.dress li b{font-weight:600}.dress .over{color:var(--clay-dark);font-weight:600}@media(max-width:720px){.dress{grid-template-columns:minmax(0,1fr);grid-template-rows:210px auto}.dress-in{padding:14px 16px;overflow:visible}.dress fieldset{grid-template-columns:minmax(0,1fr)}}';
export default class Costumes{
  constructor(life,opts,end){
    this.life=life;this.end=end;this.t=0;const h=this.h=life.host.h;this.pick={cloth:'sail',head:'felt',hand:'none',mark:'plain'};this.still=!!life.host.still?.();
    this.canvas=h('canvas',{'aria-hidden':'true'});this.sum=h('p',{role:'status'});this.told=h('ul');this.buttons=new Map();
    const sets=rows.map(r=>h('fieldset',null,h('legend',null,r.name),...r.of.map(o=>{const b=h('button',{'aria-pressed':'false',onclick:()=>{this.pick[r.id]=o.id;life.host.sound?.('next');this.show()}},o.name,h('small',null,o.cost?o.cost+' drachmas':'Costs nothing'));this.buttons.set(r.id+o.id,b);return b})));
    this.go=h('button.do',{onclick:()=>this.done()},'That’s how they’ll go');
    this.el=h('section.dress',{role:'dialog','aria-modal':'true','aria-label':'What an oar wears'},h('style',null,css),this.canvas,h('div.dress-in',null,h('h2',null,'What an oar wears'),h('p',null,'A hundred and twenty drachmas for all twenty-four. Myrto is standing beside it.'),...sets,this.sum,this.told,h('div.dress-row',null,this.go,h('button',{onclick:()=>this.end(null)},'Leave it'))));
  }
  begin(){this.life.host.root.append(this.el);this.show();this.buttons.get('clothsail')?.focus?.({preventScroll:true})}
  gone(){this.el.remove()}
  show(){
    const j=this.j=judge(this.pick);for(const r of rows)for(const o of r.of)this.buttons.get(r.id+o.id).setAttribute('aria-pressed',String(this.pick[r.id]===o.id));
    const over=j.cost>PURSE;this.sum.className=over?'over':'';this.sum.textContent=over?j.cost+' drachmas. That is '+(j.cost-PURSE)+' more than there are.':j.cost+' of '+PURSE+' drachmas.';
    this.told.replaceChildren(...asks.map((a,i)=>this.h('li',null,this.h('b',null,a[0]+': '),j.ok[i]?a[3]:a[2])));this.go.disabled=over;
  }
  done(){if(this.j.cost>PURSE||this.over)return;this.over=true;if(this.j.score>=.34)this.life.flags['b3:look']=this.pick.cloth;this.end(this.j.score,this.pick)}
  update(dt){this.t+=this.still?0:Math.min(.05,dt);const c=this.canvas.getContext?.('2d'),w=this.canvas.clientWidth,h=this.canvas.clientHeight;if(!c||!w)return;const r=Math.min(2,globalThis.devicePixelRatio??1);if(this.canvas.width!==Math.round(w*r)||this.canvas.height!==Math.round(h*r)){this.canvas.width=Math.round(w*r);this.canvas.height=Math.round(h*r)}c.setTransform(r,0,0,r,0,0);
    const g=frieze(c,w,h),wide=w>h*1.2;if(wide){oar(c,w*.24,g,h*.80,this.pick,this.t);far(c,w*.70,h*.46,w*.50,h*.44,this)}else{oar(c,w*.5,g,Math.min(h*.56,w*1.1),this.pick,this.t);far(c,w*.5,h*.19,w*.84,h*.24,this)}}
  key(e){
    if(e.code==='Escape'){e.preventDefault();return this.end(null)}const all=[...this.el.querySelectorAll('button:not([disabled])')],i=all.indexOf(document.activeElement);
    const d={ArrowDown:3,ArrowRight:1,ArrowUp:-3,ArrowLeft:-1,KeyS:3,KeyD:1,KeyW:-3,KeyA:-1,Tab:e.shiftKey?-1:1}[e.code];if(d){e.preventDefault();return all[Math.max(0,Math.min(all.length-1,i+d))]?.focus()}if(['Enter','Space','KeyE'].includes(e.code)){e.preventDefault();if(!e.repeat)document.activeElement?.click?.()}}
  pad(act,way){if(act==='close_modal')return this.end(null);if(act==='map_confirm')return document.activeElement?.click?.();const code={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'}[way]??{map_prev:'ArrowLeft',map_next:'ArrowRight'}[act];if(code)this.key({code,preventDefault(){}})}
}
// One of the twenty-four, as he would go on: the actor's mask, and what was chosen.
const CLOTH={sail:{cloth:C.white,thin:'#a08c6c'},blue:{cloth:'#4a7c93',thin:'#24485a'},bare:{cloth:C.deep,thin:C.clay,tights:1}},drawn=new Map();
function marks(p){
  const id=p.cloth+p.mark;if(drawn.has(id))return drawn.get(id);
  const f=Object.assign((g,J)=>{const at=(u,a)=>[mix(J.hip[0],J.sh[0],u)+a,mix(J.hip[1],J.sh[1],u)],S=[];
    if(p.cloth==='sail')for(const [u,a,r] of [[-.34,-4,.1],[.55,-3,-.15]]){const [x,y]=at(u,a);shape(g,[[x-3.4,y-3+r,1],[x+3.2,y-3.4,1],[x+3.6,y+3,1],[x-3,y+3.4,1]],'#c9b487',C.ink,.7);S.push([[[x-4.6,y-2],[x-2.4,y-1.6]],.8],[[[x+2.4,y+1],[x+4.8,y+1.4]],.8])}
    if(p.cloth==='bare'){strokes(g,[[[at(1.0,-6),at(.55,1),at(.05,6)],3.4,1,1]],C.red);strokes(g,[.30,.52,.74].map(u=>[[at(u,-6),at(u+.06,-2),at(u,1),at(u+.06,4),at(u,8)],1.6,.7,.7]),'#8fb6c2')}
    if(p.mark==='stripe')strokes(g,[[[at(1.02,2),at(.5,3),at(-.05,2),at(-.42,3)],5.2,1,1]],p.cloth==='sail'?C.red:'#fffaf0');
    if(p.mark==='eyes')for(const a of [-4.4,4.6]){const [x,y]=at(-.20,a);shape(g,[[x-4,y],[x,y-3],[x+4,y],[x,y+2.8]],'#fffaf0',C.ink,.9);dot(g,x,y,1.6,C.ink)}
    strokes(g,S,C.ink)},{still:true});drawn.set(id,f);return f;
}
export function oar(c,x,g,H,p,t=0){
  const Hb=H/(p.head==='blade'?1.24:p.hand==='oar'?1.18:1.05),s=Hb/100,q=Math.round(t*7)/14,k=RED,step=H<90?stride(q*1.0,'walk','walk2'):stride(t*.5,'walk','walk2'),near=[x+s*18,g-s*66];
  if(p.hand!=='none'){const L=p.hand==='oar'?[-1,118]:[34,96],lean=.06,X=y=>near[0]+(y-66)*s*lean,b=L[1],r=p.hand==='oar'?6:4.4,l=p.hand==='oar'?30:22;pole(c,[X(L[0]),g-Math.max(0,L[0])*s],[X(b-l+4),g-(b-l+4)*s],Math.max(1.6,s*2.4),Math.max(1.6,s*2.2),k,p.hand==='oar'?C.clay:C.lit,Math.max(.6,s*.5));const Y=v=>g-(b-l+v)*s;shape(c,[[X(b-l)-s,Y(0)],[X(b)-s*r,Y(l*.35)],[X(b)-s*r*.9,Y(l*.8)],[X(b),Y(l)],[X(b)+s*r*.9,Y(l*.8)],[X(b)+s*r,Y(l*.35)],[X(b-l)+s,Y(0)]],p.hand==='oar'?C.clay:C.pale,k.line,Math.max(.6,s*.6));if(p.hand==='lath'&&s>.8)strokes(c,[.3,.5,.7].map(v=>[[[X(b)-s*r*.8,Y(l*v)],[X(b),Y(l*(v+.08))],[X(b)+s*r*.8,Y(l*v)]],s*1.1]),C.red)}
  figure(c,x,g,Hb,step,{dress:'exomis',head:'man',mask:1,wears:{blade:'blade',weed:'weed',felt:'cap'}[p.head],...CLOTH[p.cloth],under:marks(p),reach:p.hand==='none'?undefined:{near},handF:'open'});
}
// The same twenty-four from the last row: so big, and no bigger.
function far(c,x,y,w,h,me){
  dot(c,x,y,w/2,'#3a2114',h/2);ring(c,x,y,w/2,2.4,C.clay,h/2);ring(c,x,y,w/2-6,1.2,C.clay,h/2-5);const s=Math.min(w/9,h*.42);
  for(let r=0;r<3;r++)for(let i=0;i<8;i++)oar(c,x+(i-3.5)*w*.092+(r%2-.5)*w*.03,y+h*.0+r*h*.17,s,me.pick,me.t);say(c,'From the last row',x,y+h/2+24,{size:18});
}
