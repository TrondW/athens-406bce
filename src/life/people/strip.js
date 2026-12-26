// A conversation in the street: a low strip with what is said and what one can
// answer. The city goes on behind it, the view steps aside once so that both
// are seen, and the words change in the same moment as the key. Whoever hurries
// through the lines with E does not answer a question by accident.
import {capText} from '../inputs.js';
import {Script} from '../../game/talk-script.js';
/** What one says when one goes. */
export const farewell=life=>{const h=life?.host?.hour?.();return h>=19.5||h<4?'Good night.':'Good day.'};
export function strip(life,scene,{names={},done,with:other}={}){
  const {h}=life.host,script=new Script(scene,life.flags);let wait=null,over=false,since=0;
  const who=h('small',{'aria-hidden':'false'}),line=h('p',{'aria-live':'polite'}),ways=h('div.people-ways'),el=h('section.people-strip',{role:'dialog','aria-label':'Talk'},h('div.people-in',null,who,line,ways));
  const button=(text,act,n)=>h('button',{onclick:act},n&&h('kbd',null,n),h('span',null,text));
  const all=()=>ways.querySelectorAll?[...ways.querySelectorAll('button')]:[];
  const lead=()=>{for(const k in life.flags)if(k.startsWith('people:'))delete life.flags[k]};
  const end=()=>life.close();
  // They turn to each other, and the lens to both (src/game/hero-talk.js).
  const two=life.host.hero?.converse?.(life.host,other??(scene.who??[]).find(id=>life.host.cast?.has?.(id)));
  function say(b){if(b.who)two?.says(b.who==='lykos'?'me':'them',b.text??b.say,{mood:typeof b.feel==='string'?b.feel:null});who.textContent=b.who?names[b.who]??'':'';line.textContent=b.text??b.say??'';line.className=b.who?'':'told'}
  function show(b){
    if(!b)return end();
    if(b.kind==='choice'){wait=b;since=performance.now();return ways.replaceChildren(...b.options.map((o,i)=>button(o.say,()=>pick(i),String(i+1)))),all()[0]?.focus?.({preventScroll:true})}
    if(b.kind==='pause'&&!b.say)return show(script.next());
    say(b);
    // What can be answered stands under the last thing said; there is no empty step between.
    let n=script.next();while(n&&n.kind==='pause'&&!n.say)n=script.next();
    if(n?.kind==='choice')return show(n);
    wait=n??null;ways.replaceChildren(button(n?'Go on':farewell(life),()=>{const w=wait;w?show(w):end()},capText(life.host,'E')));all()[0]?.focus?.({preventScroll:true});
  }
  function pick(i){if(wait?.kind!=='choice'||!wait.options[i])return;life.host.sound?.('choose');const o=wait.options[i];two?.says('me',o.say,{chosen:true});const n=script.choose(i);if(o.value==='end'&&!n)return end();show(n)}
  const move=d=>{const f=all();if(!f.length)return;f[(f.indexOf(document.activeElement)+d+f.length)%f.length].focus()};
  const page={el,script,pick,get now(){return wait},on:()=>show(wait),
    key(e){
      const c=e.code,n=/^(?:Digit|Numpad)([1-5])$/.exec(c);
      if(n&&!e.repeat){pick(+n[1]-1);e.preventDefault()}
      else if(c==='Escape'||c==='Backspace'){e.preventDefault();end()}
      else if(['ArrowDown','KeyS','ArrowRight'].includes(c)||c==='Tab'&&!e.shiftKey){e.preventDefault();move(1)}
      else if(['ArrowUp','KeyW','ArrowLeft','Tab'].includes(c)){e.preventDefault();move(-1)}
      else if(['Enter','Space','KeyE'].includes(c)){e.preventDefault();if(!e.repeat&&!(wait?.kind==='choice'&&performance.now()-since<280)){const f=all();(f.includes(document.activeElement)?document.activeElement:f[0])?.click()}}
    },
    pad(act,way){if(act==='close_modal')end();else if(act==='map_confirm')(all().includes(document.activeElement)?document.activeElement:all()[0])?.click();else if(way==='down'||way==='right'||act==='map_next')move(1);else if(way==='up'||way==='left'||act==='map_prev')move(-1)},
    closed(){if(over)return;over=true;two?.end();lead();done?.()}};
  life.show(page);show(script.next());return page;
}
