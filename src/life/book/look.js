// A closer look: his own eyes go to the thing and rest on it, a few words
// stand below, and there may be something to do with a hand or a finger. The
// city stays where it is. Leaving is always one key.
import {PadHeld} from '../inputs.js';
import {make} from './hands.js';
import {moving} from './sketches.js';
const mix=(a,b,k)=>a+(b-a)*k,ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
export const words={attested:'Attested',likely:'Likely',ours:'Ours'};
const like={jar:'clay',lamp:'clay',leaf:'papyrus'};
const said={attested:'an ancient text, a stone or the ground says so',likely:'a good guess, argued by scholars',ours:'made up for this city'};
/** One line of evidence, with its mark as a shape and a word. */
export const fact=(h,[mark,text,source])=>h('li',null,h('i.book-mark.'+mark,{'aria-hidden':'true'}),h('div',null,h('b',{title:said[mark]},words[mark]),' ',text,source&&h('small',null,source)));

export function look(life,spot,{done,again=false,level=0}={}){
  const {h}=life.host,host=life.host,still=!!host.still?.(),touch=host.device?.()==='touch';
  const p=host.at(),feet=host.ground(spot.from[0],spot.from[1]),base=Number.isFinite(feet)?feet:p.y;
  // The lens: from where his eyes are to the thing, narrowed to it.
  const own=[p.x,(Number.isFinite(p.y)?p.y:base)+1.62,p.z],seat=spot.eye?[spot.eye[0],base+spot.eye[1],spot.eye[2]]:own;
  const engine=host.engine,cam=engine?.camera,from=(()=>{const o=engine?.floatingOrigin;if(!cam||!o?.localToWorldXZ)return null;const [x,z]=o.localToWorldXZ(cam.position.x,cam.position.z),e=cam.matrixWorld.elements,r=Math.hypot(spot.see[0]-x,spot.see[1]-z);return {eye:[x,cam.position.y,z],aim:[x-e[8]*r,cam.position.y-e[9]*r,z-e[10]*r],fov:cam.fov}})();
  const portrait=globalThis.innerWidth&&innerWidth/innerHeight<.8,wide=f=>portrait?Math.min(64,f*1.45):f;
  const goal={eye:seat,aim:[spot.see[0],base+spot.h,spot.see[1]],fov:wide(spot.fov??36)},now=from??{eye:[...seat],aim:[...goal.aim],fov:goal.fov};
  const start={eye:[...now.eye],aim:[...now.aim],fov:now.fov};let t=still||!from?9:0;const LONG=.9,out=[0,0,0];
  const to=(aim,fov)=>{start.eye=[...now.eye];start.aim=[...now.aim];start.fov=now.fov;goal.aim=aim;if(fov)goal.fov=wide(fov);t=still?9:.0};

  const small=h('small',null,spot.at??''),line=h('p',{'aria-live':'polite'}),pic=h('div.book-hand',{hidden:true}),ways=h('div.book-ways'),proof=h('ul.book-proof',{hidden:true}),meter=h('i.book-meter',{hidden:true});
  const el=h('section.book-look',{role:'dialog','aria-modal':'true','aria-label':spot.ask},h('div.book-in',null,pic,h('div.book-words',null,small,line,meter,proof,ways)));
  let hand=null,open=0,over=false,letters=null,shown='';
  const button=(text,act,kbd)=>h('button',{onclick:act},kbd&&!touch&&h('kbd',null,kbd),h('span',null,text));
  const all=()=>ways.querySelectorAll?[...ways.querySelectorAll('button')]:[];
  const E=()=>host.device?.()==='gamepad'?'A':'E',words_=t=>{if(line.textContent!==t)line.textContent=t};
  const end=()=>life.close();

  // ---- the hand ----
  function begin(){
    const s=spot.do;hand=make(s,{level,again,sound:cue_,done:answer,knock:()=>host.xp?.walker?.knock?.(.12,.12,18)});
    words_(hand.text);meter.hidden=['count','read','listen','choose','follow'].includes(s.kind);
    if(s.kind==='read'){letters=s.lines.map(l=>{const cs=[...l.greek].map(c=>h('span',null,c));return {n:0,cs,row:h('div',{lang:'el'},...cs)}});pic.replaceChildren(h('div.book-stone',null,...letters.map(l=>l.row)));pic.hidden=false}
    else if(s.pic&&moving[s.pic]){pic.innerHTML=moving[s.pic](0);pic.hidden=false}
    const o=hand.options;
    if(o)ways.replaceChildren(...o.map((x,i)=>button(x.say,()=>{hand.pick(i);paint();ways.replaceChildren(button('Go on',()=>hand.press(),E()));all()[0]?.focus?.({preventScroll:true})},String(i+1))));
    else{
      const b=hand.label?button(hand.label,()=>{if(!(hand.down))hand.press();else if(!pressed)hand.press()},E()):null;
      if(b&&hand.down){b.addEventListener('pointerdown',()=>{pressed=true;hand.down(true)});for(const v of ['pointerup','pointercancel','pointerleave'])b.addEventListener(v,()=>{if(pressed)hand.down(false)})}
      ways.replaceChildren(...[b,button('Leave it',answer.bind(null),pad_()?null:'Q')].filter(Boolean));
    }
    all()[0]?.focus?.({preventScroll:true});paint();
  }
  let pressed=false;
  const cue_=k=>{import('../hud/cues.js').then(m=>m.cue(host.audio,like[k]??k)).catch(()=>{})};
  function paint(){
    if(!hand)return;words_(hand.text);
    const s=spot.do,key=hand.p.toFixed(2);
    if(!meter.hidden)meter.style.setProperty('--p',key);
    if(letters)letters.forEach((l,i)=>{const n=Math.round(hand.clear(i)*l.cs.length);for(;l.n<n;l.n++)l.cs[l.n].className=hand.read[i]?'on':'dim'});
    else if(s.pic&&moving[s.pic]&&key!==shown){shown=key;pic.innerHTML=moving[s.pic](hand.p)}
    const b=ways.querySelector?.('button span');if(b&&hand.label&&!hand.options&&b.textContent!==hand.label)b.textContent=hand.label;
    if(s.kind==='count'&&s.to&&hand.i){const k=hand.at,q=[mix(spot.see[0],s.to[0],k),base+mix(spot.h,s.h2??spot.h,k),mix(spot.see[1],s.to[1],k)];if(q.some((v,i)=>Math.abs(v-goal.aim[i])>.001))to(q)}
    if(s.kind==='follow'){const [x,z,y,f]=s.stops[hand.i],q=[x,base+y,z];if(q.some((v,i)=>Math.abs(v-goal.aim[i])>.001))to(q,f)}
  }

  // ---- the answer ----
  function answer(){
    if(over)return;const missed=hand?.missed??0,was=hand;hand=null;meter.hidden=true;if(was&&!['read'].includes(spot.do.kind))pic.hidden=!pic.innerHTML;
    if(letters)for(const l of letters)for(const c of l.cs)c.className||='dim';
    page.answered=true;words_(typeof spot.say==='function'?spot.say(life):spot.say);
    const how=button(missed?'What does it say, and how do we know?':'How do we know?',()=>{const o=proof.hidden;if(!page.proved){page.proved=true;proof.append(...spot.facts.map(f=>fact(h,f)))}proof.hidden=!o;const w=how.querySelector?.('span');if(w)w.textContent=o?'Enough':'How do we know?'});
    ways.replaceChildren(button('Go on',end,E()),how);all()[0]?.focus?.({preventScroll:true});
    page.shut=.25;done?.({missed,first:true});
  }
  const move=d=>{const f=all();if(f.length)f[(f.indexOf(document.activeElement)+d+f.length)%f.length].focus({preventScroll:true})};
  const up=e=>{if(['KeyE','Enter','Space'].includes(e.code)){hand?.down?.(false)}if(/^(Arrow(Left|Right)|Key[AD])$/.test(e.code))hand?.move?.(0)};
  // The gamepad's button and stick can be held like the key.
  const held=new PadHeld(),pad_=()=>host.device?.()==='gamepad',padDown=n=>{if(page.shut>0||!hand||hand.options)return;if(n==='act')hand.down?.(true);else if(n==='left'||n==='right')hand.move?.(n==='left'?-1:1)},padUp=n=>{if(n==='act')hand?.down?.(false);else if(n==='left'||n==='right')hand?.move?.(0)};
  const page={el,spot,get hand(){return hand},get now(){return now},answered:false,shut:.25,
    shown(){host.hero&&(host.hero.away=true);if(spot.lift)engine?.post?.setExposure?.(spot.lift); // a lift for what stands in the shade
      globalThis.addEventListener?.('keyup',up,true);if(spot.do&&spot.do.kind!=='pace')begin();else answer()},
    key(e){
      const c=e.code,n=/^(?:Digit|Numpad)([1-4])$/.exec(c);
      if(c==='Escape'||c==='Backspace'){e.preventDefault();return end()}
      if(page.shut>0)return;
      if(n&&hand?.options){e.preventDefault();return all()[+n[1]-1]?.click()}
      if(c==='KeyQ'&&!page.answered){e.preventDefault();return answer()}
      if(hand&&!hand.options&&hand.move&&/^(Arrow(Left|Right)|Key[AD])$/.test(c)&&(hand.constructor.prototype.hasOwnProperty('move'))){e.preventDefault();return hand.move(/Left|KeyA/.test(c)?-1:1)}
      if(['ArrowDown','ArrowRight','KeyS','KeyD','Tab'].includes(c)&&!(c==='Tab'&&e.shiftKey)){e.preventDefault();return move(1)}
      if(['ArrowUp','ArrowLeft','KeyW','KeyA','Tab'].includes(c)){e.preventDefault();return move(-1)}
      if(['Enter','Space','KeyE'].includes(c)){e.preventDefault();if(e.repeat)return;const f=all(),b=f.includes(document.activeElement)?document.activeElement:f[0];if(hand&&!hand.options&&b===f[0]&&hand.label){if(hand.down)hand.down(true);else hand.press();paint()}else b?.click()}
    },
    pad(act,way){if(act==='close_modal')return end();if(page.shut>0)return;const f=all(),b=f.includes(globalThis.document?.activeElement)?document.activeElement:f[0];
      if(held.polled&&hand&&!hand.options&&(hand.down&&act==='map_confirm'||Object.hasOwn(hand.constructor.prototype,'move')&&(way==='left'||way==='right')))return;if(act==='map_confirm'){if(hand&&!hand.options&&b===f[0]&&hand.label)hand.press();else b?.click()}else if(hand&&(way==='left'||way==='right')&&!hand.options&&hand.press&&spot.do.kind==='feel')hand.press();else if(way==='down'||way==='right'||act==='map_next')move(1);else if(way==='up'||way==='left'||act==='map_prev')move(-1)},
    update(dt){
      open+=dt;if(page.shut>0)page.shut-=dt;
      if(hand&&pad_()){held.read(padDown,padUp)}
      if(hand){hand.tick(dt);if(hand)paint()}
      if(t<LONG){t+=dt;const k=ease(t/LONG);for(let i=0;i<3;i++){now.eye[i]=mix(start.eye[i],goal.eye[i],k);now.aim[i]=mix(start.aim[i],goal.aim[i],k)}now.fov=mix(start.fov,goal.fov,k)}
      else for(let i=0;i<3;i++){now.eye[i]=goal.eye[i];now.aim[i]=goal.aim[i];now.fov=goal.fov}
      // The words stand over the lower part of the view: the thing goes above them.
      const far=Math.hypot(now.aim[0]-now.eye[0],now.aim[1]-now.eye[1],now.aim[2]-now.eye[2]);out[0]=now.aim[0];out[1]=now.aim[1]-far*Math.tan(now.fov*Math.PI/360)*.24;out[2]=now.aim[2];
      host.place?.(now.eye,out,now.fov);
    },
    closed(){
      if(over)return;over=true;globalThis.removeEventListener?.('keyup',up,true);if(host.hero)host.hero.away=false;if(spot.lift)engine?.post?.setExposure?.(1);
      const w=host.xp?.walker;if(cam&&w){cam.fov=w._currentFov=w.baseFov;cam.updateProjectionMatrix()}
      if(!page.answered)done?.({missed:0,first:false});
    }};
  return life.show(page);
}
