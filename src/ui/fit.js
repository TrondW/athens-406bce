// Will the city run here? A phone does not have the memory for it, and a weak
// computer only for the light version. Said on the title page before anything
// large is sent (threshold.js), and again when a page closed in the middle.
// `?light=1` and `?light=0` decide for one visit, the setting for all of them.
import {loadSettings} from './settings.js';
const TRYING='athens.trying';
const asked=typeof location==='undefined'?null:new URLSearchParams(location.search).get('light');
/** The city with fewer things in it. */
export const light=()=>asked!=null?asked==='1':loadSettings().light;

/** What this device is: 'phone', 'tablet', 'weak' or ''. Browsers name memory only roughly, and some not at all. */
export function device({coarse=false,fine=true,touches=0,platform='',side=1000,memory=0,cores=0}={}){
  // An iPad says it is a Mac. No Mac has a touch screen.
  if(coarse&&!fine||/Mac/.test(platform)&&touches>1)return side<600?'phone':'tablet';
  return memory&&memory<=8||cores&&cores<4?'weak':'';
}
export const thisDevice=()=>{
  const is=q=>!!globalThis.matchMedia?.(q).matches,n=globalThis.navigator??{},s=globalThis.screen??{};
  return device({coarse:is('(pointer:coarse)'),fine:is('(any-pointer:fine)'),touches:n.maxTouchPoints??0,platform:n.platform??'',side:Math.min(s.width??1000,s.height??1000),memory:n.deviceMemory??0,cores:n.hardwareConcurrency??0});
};
/** The name of a graphics card that is none: the processor draws in its place, some pictures a minute. */
export const painted=name=>/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name??'');
/** 'none' without WebGL 2, 'slow' without a graphics card, otherwise ''. */
export function card(canvas=document.createElement('canvas')){
  const gl=canvas.getContext('webgl2');if(!gl)return 'none';
  const more=gl.getExtension('WEBGL_debug_renderer_info'),name=gl.getParameter(more?more.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return painted(name)?'slow':'';
}

// A page that runs out of memory is closed without a word. It leaves this note
// to itself, which lives as long as its tab, and takes it back when it is left in order.
const store=()=>{try{return globalThis.sessionStorage??null}catch{return null}};
/** Did this tab go down with the city in it? */
export const fell=(s=store())=>{try{return s?.getItem(TRYING)??null}catch{return null}};
export function trying(s=store(),page=globalThis){
  const put=()=>{try{s?.setItem(TRYING,light()?'light':'whole')}catch{}},take=()=>{try{s?.removeItem(TRYING)}catch{}};
  put();page.addEventListener?.('pagehide',take);page.addEventListener?.('pageshow',put);
  // Browsers put away pages that nobody looks at. That is no failure.
  page.document?.addEventListener('visibilitychange',()=>page.document.hidden?take():put());
}

const why={
  phone:['This city is made for a computer.','A phone will most likely run out of memory and close the page.'],
  tablet:['This city is made for a computer.','A tablet will most likely run out of memory and close the page.'],
  weak:['This computer may be too small for the city.','It fills about 12 GB of memory. The light version needs about 8.'],
  slow:['This browser draws without a graphics card.','The city will move very slowly. Look for “hardware acceleration” in the browser’s settings.'],
  none:['This browser cannot draw the city.','It needs WebGL 2. A current Chrome, Edge, Firefox or Safari on a computer has it.'],
  whole:['The page closed while the city was open.','That is usually a lack of memory. The light version needs about 8.'],
  light:['The light version closed too.','This device seems to have too little memory for the city. It needs a computer with 16 GB or more.'],
};
/** What to say, or null when all is well. `held`: nothing large is sent until the visitor has chosen. */
export function advice({kind='',gl='',fallen=null,light=false}={}){
  const touch=kind==='phone'||kind==='tablet',key=gl==='none'?'none':fallen==='light'?'light':fallen?'whole':touch?kind:gl||(kind==='weak'&&!light?kind:'');
  return key?{key,words:why[key],held:touch||key==='none'||!!fallen,touch}:null;
}
