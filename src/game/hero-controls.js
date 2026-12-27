// Which key or button does what, in one table. The walking controller, the
// help page and the hints all read it. A key the visitor has changed is
// translated back to the original before anyone else hears it, so the rest of
// the city only ever needs to know the original keys.
import {on} from './bus.js';

/** id, words for the help page, key, gamepad button */
export const actions=[
  ['forward','Walk forward','KeyW'],['left','Walk left','KeyA'],['back','Walk back','KeyS'],['right','Walk right','KeyD'],
  ['run','Run. Press twice to sprint. On horseback: faster','ShiftLeft',4],
  ['stroll','Stroll. On horseback: slower. Standing still: look about you','AltLeft'],
  ['jump','Jump, climb, go over a low wall. On horseback: get down','Space',0],
  ['crouch','Crouch','KeyC',1],
  ['act','Do the obvious thing: talk, take, buy, open, sit. Held: what else is possible','KeyE',2],
  ['more','What else is possible here','KeyR'],
  ['view','See Lykos, or see through his eyes','KeyV',11],
  ['shoulder','In first person, inspect hands. Behind Lykos, hold to look around or tap to switch shoulders','KeyQ',5],
  ['behind','Look where he is going',null,3],
  ['map','Map','KeyN',9],
  ['walks','Guided walks','KeyO'],
  ['stroller','Walk for me, on a guided walk','KeyT'],
  ['journal','Journal','KeyJ'],
  ['satchel','In the story: what he carries, and his purse','KeyI'],
  ['way','In the story: ask the way','KeyZ'],
  ['photo','Take a photograph','KeyK'],
  // Older keys that still work. Everything they did, E does too.
  ['look','The same as E, for looking and sitting','KeyX',null,true],
  ['label','Read the label','KeyL',null,true],
].map(([id,name,key,pad,old])=>({id,name,key:key??null,pad:pad??null,old:!!old}));
const byId=new Map(actions.map(a=>[a.id,a]));
/** Everything under one hand. While these are chosen, the sideways keys also turn him. */
export const hands={both:{},
  left:{journal:'KeyF',map:'KeyB',way:'KeyG',photo:'KeyJ',satchel:'KeyT',stroller:'KeyI'},
  right:{forward:'KeyI',left:'KeyJ',back:'KeyK',right:'KeyL',act:'KeyO',more:'KeyP',shoulder:'KeyU',run:'ShiftRight',stroll:'AltRight',crouch:'KeyM',view:'KeyY',map:'KeyN',satchel:'KeyH',
    journal:'Semicolon',way:'Period',photo:'Slash',walks:'Quote',look:'KeyB',label:'Comma'}};
/** Fixed: menus depend on them. */
const kept=/^(Escape|Tab|Enter|Arrow\w+|F\d+|Meta\w+|Control\w+|Bracket\w+|Digit\d|ContextMenu)$/;
const padNames=['A','B','X','Y','LB','RB','LT','RT','View','Start','L3','R3','▲','▼','◀','▶'];
const sonyNames=['✕','○','□','△','L1','R1','L2','R2','Create','Options','L3','R3','▲','▼','◀','▶'];

/** What was stored may be anything. Two actions never share a key. */
export function cleanKeys(raw){
  const out={key:{},pad:{}};
  for(const kind of ['key','pad'])for(const [id,v] of Object.entries(raw?.[kind]??{})){
    const a=byId.get(id);if(!a||a[kind]===null||v===a[kind])continue;
    if(kind==='key'?typeof v==='string'&&v.length<24&&!kept.test(v):Number.isInteger(v)&&v>=0&&v<12&&v!==8&&v!==9)out[kind][id]=v;
  }
  for(const kind of ['key','pad']){
    const seen=new Set();for(const a of actions)if(a[kind]!==null){const v=out[kind][a.id]??a[kind];if(seen.has(v)){out[kind]={};break}seen.add(v)}
  }
  return out;
}
/** Give an action a new key. Whoever had it takes the old one in exchange. */
export function rebind(keys,kind,id,to){
  const a=byId.get(id);if(!a||a[kind]===null||kind==='key'&&kept.test(to))return null;
  const out={key:{...keys.key},pad:{...keys.pad}},now=x=>out[kind][x.id]??x[kind],was=now(a);
  const other=actions.find(x=>x!==a&&x[kind]!==null&&now(x)===to);
  if(other)out[kind][other.id]=was;
  out[kind][id]=to;return cleanKeys(out);
}
/** Physical key to original key; null where a key no longer means anything. */
export function translation(keys){
  const map=new Map();
  for(const a of actions)if(keys.key[a.id])map.set(keys.key[a.id],a.key);
  for(const a of actions)if(keys.key[a.id]&&!map.has(a.key))map.set(a.key,null);
  // Most hands try M for the map first. It is a second key for it as long as nothing else wants it.
  if(!map.has('KeyM'))map.set('KeyM','KeyN');
  return map;
}
export const buttons=keys=>Object.fromEntries(actions.filter(a=>a.pad!==null).map(a=>[a.id,keys.pad[a.id]??a.pad]));

const words={Space:'Space',ShiftLeft:'Shift',ShiftRight:'Right Shift',AltLeft:'Alt',AltRight:'Right Alt',CapsLock:'Caps',Backquote:'`',Minus:'-',Equal:'=',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",Backslash:'\\'};
let layout=null; // letters as printed on this keyboard, where the browser tells
export const codeName=c=>words[c]??layout?.get(c)?.toUpperCase()??c.replace(/^(Key|Digit|Numpad)/,'');
const typed=c=>c==='Space'?' ':c.startsWith('Shift')?'Shift':c.startsWith('Alt')?'Alt':c.replace('Key','').toLowerCase();

let live={key:{},pad:{}},meant=new Map(),device='keyboard',sony=false;
/** What a key stands for once keys have been changed: menus and the map ask this. */
export const meaning=code=>meant.get(code)??code;
/** Hints are written with the original keys. This gives what to show instead. */
export function keyName(k){
  if(device==='gamepad'){const n=k==='Esc'?8:k==='N'?live.pad.map??9:k==='I'?14:k==='J'?15:padNames.indexOf(k);if(n>=0)return padName(n)}
  const a=actions.find(x=>x.key&&codeOf(k)===x.key);return a?codeName(live.key[a.id]??a.key):k;
}
const codeOf=k=>({Space:'Space',Shift:'ShiftLeft',Alt:'AltLeft'})[k]??(/^[A-Z]$/.test(k)?'Key'+k:null);
const padName=n=>(sony?sonyNames:padNames)[n]??'Button '+n;

/** Joins settings, keyboard, gamepad and hints. Called once, by src/ui/touch.js. */
export function attachControls(xp){
  const w=xp.walker,held=new Map(),ours=new WeakSet();let map=new Map();
  const apply=()=>{live=cleanKeys(xp.settings.keys);map=meant=translation(live);w.pads=buttons(live);w.lookPad=w.pads.shoulder;w.pads.shoulder=-1;bar()};
  // The bar at the top is built once: its keys are rewritten here.
  const bar=()=>{for(const k of xp.nav?.querySelectorAll('kbd')??[]){k.dataset.key??=k.textContent;k.textContent=keyName(k.dataset.key)}};
  apply();
  navigator.keyboard?.getLayoutMap?.().then(m=>{layout=m}).catch(()=>{});
  const busy=()=>!w.active||xp.modal||xp.map.isOpen||xp.story?.open;
  const send=(e,type,code)=>{const n=new KeyboardEvent(type,{code,key:typed(code),bubbles:true,cancelable:true,repeat:e.repeat,shiftKey:e.shiftKey});ours.add(n);(e.target??window).dispatchEvent(n)};
  addEventListener('keydown',e=>{
    if(ours.has(e)||waiting||!map.has(e.code)||e.metaKey||e.ctrlKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||busy()&&!held.has(e.code))return;
    e.stopImmediatePropagation();e.preventDefault();
    const code=map.get(e.code);if(code){held.set(e.code,code);send(e,'keydown',code)}
  },true);
  addEventListener('keyup',e=>{
    if(ours.has(e)||!held.has(e.code))return;
    const code=held.get(e.code);held.delete(e.code);e.stopImmediatePropagation();send(e,'keyup',code);
  },true);
  const drop=()=>held.clear();addEventListener('blur',drop);

  // The view the visitor chose is kept for the next visit.
  Object.defineProperty(w,'viewChoice',{get:()=>xp.settings.view,configurable:true});
  Object.defineProperty(w,'runToggles',{get:()=>xp.settings.run==='toggle',configurable:true});
  // The mouse and the stick each have their own speed.
  Object.defineProperty(w,'lookScale',{get:()=>w.activeInputDevice==='gamepad'?xp.settings.lookPad:xp.settings.look,set(){},configurable:true});
  w.onViewChoice=v=>{if(xp.visiting&&!w.guided&&xp.settings.view!==v)xp.set('view',v)};
  w.apply=apply;

  // Hints on screen follow the hands: keys, gamepad or thumbs.
  const told=w._onInputDeviceChange;
  w.onInputDeviceChange((dev,name)=>{
    device=dev;sony=/dualsense|dualshock|054c|playstation/i.test(name??'');
    document.body.classList.toggle('touch',dev==='touch');
    // On a telephone this comes while the touch controls are still being made.
    if(xp.touch)xp.touch.on=dev==='touch';
    told?.(dev,name);bar();xp.coach?.show();if(xp.tour)xp._card();
  });

  // A short knock in the hands for a landing, a wall under the palms, a gallop.
  const knock=(strong,weak,ms)=>{
    if(!xp.settings.rumble||w.activeInputDevice!=='gamepad'||busy())return;
    for(const p of navigator.getGamepads?.()??[])if(p?.connected&&p.vibrationActuator){p.vibrationActuator.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:strong,weakMagnitude:weak})?.catch?.(()=>{});break}
  };
  w.knock=knock;
  on('land',({height=0})=>{if(height>.15)knock(Math.min(1,.2+height*.5),.2,90+height*60)});
  on('jump',({height})=>{if(height)knock(.1,.35,80)});
  on('hoof',({gait})=>{if(gait!=='walk')knock({canter:.28,gallop:.34}[gait]??.16,.05,45)});
}

let waiting=null;
/** The help page. Every line comes from the table above. */
export function controlsPage(xp,{h,key}){
  const again=()=>xp.openMenu('controls'),keys=cleanKeys(xp.settings.keys);
  const save=k=>{if(k){xp.set('keys',k);xp.walker.apply?.()}again()};
  const listen=(kind,a,el)=>{
    waiting?.();el.classList.add('listening');el.textContent=kind==='key'?'Press a key':'Press a button';let raf=0,free=false;
    const down=e=>{e.preventDefault();e.stopImmediatePropagation();stop();if(e.code==='Escape')return again();const k=rebind(keys,'key',a.id,e.code);if(k)save(k);else{again();xp.toast('That key has a fixed use. Choose another.')}};
    const poll=()=>{
      const p=[...navigator.getGamepads?.()??[]].find(Boolean),n=p?p.buttons.findIndex(b=>b.pressed):-1;
      if(n<0)free=true;else if(free){stop();const k=rebind(keys,'pad',a.id,n);if(k)save(k);else again();return}
      raf=requestAnimationFrame(poll);
    };
    const stop=()=>{removeEventListener('keydown',down,true);cancelAnimationFrame(raf);waiting=null};
    waiting=stop;addEventListener('keydown',down,true);if(kind==='pad')poll();
  };
  const table=(name,rows,note)=>h('section.keys',null,h('h3',null,name),note&&h('p.note',null,note),h('dl',null,rows.flatMap(([k,v])=>[h('dt',null,k),h('dd',null,v)])));
  const change=(kind,a,label)=>{const b=h('button.plain.bind',{'aria-label':a.name+': '+label+'. Change'},h('kbd',null,label));b.onclick=()=>listen(kind,a,b);return b};
  const fixed=(...k)=>k.map(x=>x==='or'?' or ':h('kbd',null,x));
  const pick=(k,name,options)=>{const row=h('div.choices',{role:'radiogroup','aria-label':name},options.map(([v,label])=>h('button',{role:'radio','aria-checked':String(xp.settings[k]===v),onclick(){
    xp.set(k,v);if(k==='view')xp.walker.guided||xp.walker.active&&xp.under!=='title'&&xp.walker.setThirdPerson(v==='third');for(const b of row.children)b.setAttribute('aria-checked',String(b===this))}},label)));return h('div.setting',null,h('span',null,name),row)};
  const pad=buttons(keys);
  return [h('p.note',null,'To change a key or a button, choose it here and press the new one. If it was in use, the two change places.'),
    pick('view','See the city',[['third','From behind Lykos'],['first','Through his eyes']]),
    pick('run','Run',[['hold','While held'],['toggle','Press on, press off']]),
    pick('rumble','Gamepad trembles',[[true,'On'],[false,'Off']]),
    table('Keyboard and mouse',[...actions.filter(a=>a.key&&!a.old).map(a=>[change('key',a,codeName(keys.key[a.id]??a.key)),a.name]),
      [fixed('Mouse'),'Look. Click to hold the pointer, wheel to come nearer'],[fixed('←','↑','↓','→'),'Look without a mouse'],[fixed('Tab'),'Map'],[fixed('[','or',']'),'Earlier, later'],[fixed('P'),'Painted or bare marble'],[fixed('M'),'Sound'],[fixed('F2'),'Hide everything on screen'],[fixed('F3'),'Studio controls'],[fixed('Esc'),'Free the mouse, then menu']]),
    table('Gamepad',[[fixed('L'),'Walk. A little for a stroll, all the way to stride'],[fixed('R'),'Look'],...actions.filter(a=>a.pad!==null&&a.pad<8||a.pad===11).map(a=>[change('pad',a,padName(pad[a.id])),a.name]),
      [fixed('RT'),'Run, pressed right down: sprint'],[fixed('L3'),'Run until you stop'],[fixed('▲'),'In the story: ask the way'],[fixed('▼'),'What else is possible here'],[fixed('◀'),'The satchel'],[fixed('▶'),'The Journal'],[fixed(padName(9)),'Map'],[fixed(padName(8)),'Menu']]),
    table('Touch',[[fixed('Left thumb'),'Slide to walk, further to run'],[fixed('Right thumb'),'Slide to look'],[fixed('Two fingers'),'Pinch to come nearer'],[fixed('Button'),'Tap for the obvious thing, hold for what else is possible'],[fixed('Look about'),'Names, the hour, the day, what you are doing']]),
    h('p.note',null,h('button.plain',{onclick:()=>{xp.set('keys',{});xp.walker.apply?.();again()}},'Return to the original keys and buttons'))];
}
