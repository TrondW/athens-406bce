// The pages about his clothes on the floor of the studio (hero-stage-page.js): his life, the
// stalls, the satchel, without the city behind them. window.WEAR: life, host, hero, state,
//   go(x)        the stall or neighbour x is where he stands: opens its clothes
//   run(sec)     lets so much time pass, evenly, and draws the last pictures of it; then everything stands
//   click(text)  presses the button that begins with this text; key(code)
//   light(name)  high, low, shade or lamp
import '/tools/hero-stage-page.js';
import {h} from '/src/ui/h.js';
import {fresh} from '/src/game/save.js';
import {all} from '/src/game/packs.js';
import {Life} from '/src/life/life.js';
import {plugins,works} from '/src/life/plugins.js';
import {sellerOf} from '/src/life/wear/shops.js';
import {fitting,clothes} from '/src/life/wear/index.js';
import * as held from '/src/life/wear/hold.js';
import {satchel} from '/src/life/market/satchel-page.js';
import {stall} from '/src/life/market/stall-page.js';
while(!window.__READY)await new Promise(r=>setTimeout(r,50));
const {stage}=window,{hero,engine,walker}=stage,root=document.getElementById('xp'),query=new URLSearchParams(location.search),said=[],state=fresh();state.begun=true;state.act=3;
const page=await (await fetch('/index.html')).text(),svg=/<svg width="0"[\s\S]*?<\/svg>/.exec(page)?.[0];if(svg)document.body.insertAdjacentHTML('beforeend',svg);
let hour=10,device=query.get('touch')?'touch':'keyboard';const done=new Set(),still=query.get('still')==='1';if(still)document.body.classList.add('still');
const quests={active:()=>[],done:id=>done.has(id),begin(){},step(){return null}};
const host={h,root,state,quests,hero,folk:[],cast:null,at:()=>({x:walker.worldPos.x,z:walker.worldPos.z,y:0,yaw:hero.motion.yaw}),look:()=>({x:0,y:0,z:-1}),ground:()=>0,hour:()=>hour,setHour(v){hour=((v%24)+24)%24},
  hold(){walker.enabled=false},free(){if(query.get('walk')||window.WEAR?.walks)walker.enabled=true},aside:t=>said.push(t),toast:t=>said.push(t),sound(){},audio:null,save(){},season(){},weather(){},travel(){},wayTo(){},place(){},card(l,d){d?.()},talk(s,d){d?.()},device:()=>device,still:()=>still,settings:{}};
const life=new Life(host,{plugins:plugins.filter(p=>['market','people','home','wear','dues','days','weather'].includes(p.id)&&p.id!=='people'),works,lessons:all.lessons});life.start();life.begin();
document.addEventListener('keydown',e=>{if(life.busy){life.input(e)}},true);
let paused=false;const step=(dt,show)=>{walker.update(dt);life.update(dt);if(show)stage.draw(dt)};
/** Real time, so that the page's own movements go with him. */
let then=performance.now();const loop=()=>{requestAnimationFrame(loop);const now=performance.now(),dt=Math.min(.05,(now-then)/1000);then=now;if(!paused)step(dt,true);else stage.draw(1e-4)};
const wait=s=>new Promise(r=>setTimeout(r,s*1000));
const size=()=>stage.size(innerWidth,innerHeight);addEventListener('resize',size);
/** Milliseconds of a picture drawn to the end, the middle one of n; f: what is done before each. */
const ms=(n,f)=>{const gl=engine.renderer.getContext(),px=new Uint8Array(4),t=[];for(let i=0;i<n;i++){f?.();const a=performance.now();stage.draw(1/60);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);t.push(performance.now()-a)}t.sort((a,b)=>a-b);return +t[n>>1].toFixed(2)};
window.WEAR={ms,held,life,host,hero,state,said,done,stage,engine,wait,
  light(n){
    stage.setLight(n);hour={high:12,low:17.5,shade:9.4,lamp:21}[n];
    // The lamp stands before him, to his left, as in the pictures of the studio.
    if(n==='lamp'){const g=engine.nightLights.guests[0],p=walker.worldPos,y=hero.motion.yaw,x=Math.cos(y)*.95+Math.sin(y)*.5,z=-Math.sin(y)*.95+Math.cos(y)*.5;g.x=p.x+x;g.z=p.z+z;g.y=1.43;engine.worldRoot.traverse(o=>{if(o.name==='studio')for(const l of o.children)if(l.isGroup)l.position.set(g.x-o.position.x,0,g.z-o.position.z)})}
  },money(n){life.s.obols=n},
  go(id,pick){const s=sellerOf(id);return fitting(life,s,{pick})},stall:id=>stall(life,sellerOf(id)),satchel:()=>satchel(life),clothes:o=>clothes(life,o),
  own(...ids){for(const id of ids){life.wear.get(id,'from the stage');life.wear.put(id)}},
  buttons:()=>[...root.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>(b.getAttribute('aria-label')??b.textContent).slice(0,60)),
  click(t){const b=[...root.querySelectorAll('button')].find(b=>!b.disabled&&((b.getAttribute('aria-label')??'').startsWith(t)||b.textContent.startsWith(t)));if(!b)throw Error('No button '+t+': '+WEAR.buttons().join(' | '));b.focus();b.click()},
  key(code){document.dispatchEvent(new KeyboardEvent('keydown',{code,key:code,bubbles:true,cancelable:true}))},pause(v){paused=v},
  /** So many seconds at thirty pictures a second, however slow this Mac is; only the last ones are drawn. Then he stands still. */
  async run(sec){paused=true;const n=Math.round(sec*30);for(let i=0;i<n;i++){step(1/30,i>=n-6);if(i%10===9)await new Promise(r=>setTimeout(r,0))}for(let i=0;i<4;i++)stage.draw(1e-4);await new Promise(r=>requestAnimationFrame(()=>{stage.draw(1e-4);r()}))}};
size();WEAR.light(query.get('light')??'high');hero.camera.reset();loop();window.__WEAR=true;
