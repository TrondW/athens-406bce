// The visitor's choices and progress, kept in this browser only.
const settingsKey='athens.settings.1', visitKey='athens.visit.1';
export const defaults=Object.freeze({
  quality:'high',    // high · balanced · fast: how many pixels are drawn
  motion:'subtle',   // off · subtle · full: how much the head moves in walking
  fov:56, invertY:false,
  look:1, lookPad:1, // how fast the mouse and the stick turn the view
  arm:0,             // how far the camera stands behind him, in metres; 0 is as it was made
  text:1,            // size of all words on screen
  said:1,            // what is spoken and told, on top of that
  safe:false,        // marks told apart by dark and light, not by red and green
  calm:false,        // the works of the hands: more time and wider marks
  contrast:false,    // solid panels, plain white text
  captions:false,    // describe nearby sounds in words
  hints:true, markers:true,
  smallMap:false,    // a small round map beside the picture
  volume:.8, ambience:1, voices:1, steps:1, music:1,
  people:true,
  light:false,       // the city with fewer things in it, for little memory (fit.js)
  view:'third',      // third · first: behind Lykos, or through his eyes
  run:'hold',        // hold · toggle
  rumble:true,
  year:'summer',     // summer · autumn · winter · spring: for whoever walks without the story
  day:'normal',      // short · normal · long · still: how fast the hours go in the story
  pressure:'full',   // full · gentle · off: gates, debts and hunger
  font:'book',       // book · plain
  guide:false,       // a line of marks on the ground to what is wanted next
  signs:true,        // a sign over whoever he has to see now, and over what he has to do
  compass:false,     // the compass always, not only when it is asked for
  holds:'hold',      // hold · toggle: keys that are held down
  hand:'both',       // both · left · right
  taught:{},         // hints that are no longer needed
  keys:{},           // what the visitor has changed, see src/game/hero-controls.js
});
const choices={quality:['high','balanced','fast'],motion:['off','subtle','full'],view:['third','first'],run:['hold','toggle'],day:['short','normal','long','still'],year:['summer','autumn','winter','spring'],pressure:['full','gentle','off'],font:['book','plain'],holds:['hold','toggle'],hand:['both','left','right']};
const ranges={fov:[45,80],look:[.3,2.5],lookPad:[.3,2.5],arm:[0,9],text:[1,2],said:[1,1.6],volume:[0,1],ambience:[0,1],voices:[0,1],steps:[0,1],music:[0,1]};

// Anything unreadable or out of range falls back to the default.
export function cleanSettings(raw){
  const out={...defaults};
  if(raw&&typeof raw==='object')for(const [k,v] of Object.entries(raw)){
    if(!(k in defaults))continue;
    if(choices[k]?choices[k].includes(v):ranges[k]?Number.isFinite(v)&&v>=ranges[k][0]&&v<=ranges[k][1]:typeof v===typeof defaults[k]&&v!==null)out[k]=v;
  }
  return out;
}
export function cleanVisit(raw,limits){
  const out={found:[],read:[],walked:[],walk:null,at:null};
  if(!raw||typeof raw!=='object')return out;
  for(const k of ['found','read','walked'])if(Array.isArray(raw[k]))out[k]=[...new Set(raw[k].filter(v=>typeof v==='string'))];
  if(raw.walk&&typeof raw.walk.id==='string'&&Number.isInteger(raw.walk.stop)&&raw.walk.stop>=0)out.walk={id:raw.walk.id,stop:raw.walk.stop};
  const a=raw.at;
  if(a&&['x','z','yaw','pitch','hour'].every(k=>Number.isFinite(a[k]))&&(!limits||a.x>=limits.west&&a.x<=limits.east&&a.z>=limits.north&&a.z<=limits.south))
    out.at={x:a.x,z:a.z,yaw:a.yaw,pitch:Math.max(-1.2,Math.min(1.1,a.pitch)),hour:((a.hour%24)+24)%24,place:typeof a.place==='string'?a.place:''};
  return out;
}
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
export const loadSettings=()=>{
  const raw=read(settingsKey);
  // A system request for less movement decides the first visit.
  if(!raw&&globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return {...defaults,motion:'off'};
  return cleanSettings(raw);
};
export const saveSettings=s=>write(settingsKey,s);
export const loadVisit=limits=>cleanVisit(read(visitKey),limits);
export const saveVisit=v=>write(visitKey,v);

// An ordinary visit starts with the title. Links that ask for a view, a spot
// or a study, which the review tools use, open straight there as before.
const direct=['view','shot','walk','spot','start','door','survey','review','phaleron','renderer','hdr','fantasy','crowd','test'];
export const isVisit=params=>params.get('title')==='1'||(params.get('title')!=='0'&&!direct.some(k=>params.has(k)));
