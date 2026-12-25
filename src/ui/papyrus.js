// The ground of the map: a sheet of silver, rubbed smooth, into which the city
// is cut. The file keeps the name of its first ground, which was papyrus. Here
// too: the colours and letters as the settings have them now, and the signs
// that he scratches in himself.
import {night,olive,oliveMid,silver,silver3,white,ink,soft,leafInk,copperInk,NAME,READ,veil} from './look.js';
const rnd=s=>()=>((s=Math.imul(s^s>>>15,1|s))^(s+=Math.imul(s^s>>>7,61|s)),((s^s>>>14)>>>0)/4294967296);
const page=(n,m=n)=>{const c=document.createElement('canvas');c.width=n;c.height=m;return c};
export const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));

/** What the page shows now: more contrast, safe marks and plain letters each change something. */
let last=null;
export const newLetters=()=>{last=null};
export function shown(){
  const b=document.body,key=b?.className??'';if(last?.key===key)return last;
  const s=globalThis.getComputedStyle?.(b),v=(n,d)=>{const t=s?.getPropertyValue(n).trim();return /^#[0-9a-f]{6}$/i.test(t)?t:/^#[0-9a-f]{3}$/i.test(t)?'#'+[...t.slice(1)].map(c=>c+c).join(''):d},plain=/\bplain-font\b/.test(key),strong=/\bstrong\b/.test(key);
  const face=(n,d)=>s?.getPropertyValue(n).trim()||d,read=face('--read',READ),name=plain?read:NAME;
  // The letters of the text face stand low for their size. The page evens that out by itself, a canvas does not.
  const g=page(1).getContext('2d');if(g)g.font='100px '+read;const x=g?.measureText?.('x')?.actualBoundingBoxAscent;
  return last={key,strong,plain,read,name,tall:plain||!x?1:Math.max(1,Math.min(1.25,48.5/x)),silver:v('--silver',silver),ink:v('--ink',ink),soft:v('--soft',soft),danger:v('--copper-ink',copperInk),way:strong?olive:leafInk};
}

let rubbed=null;
/** The fine lines that rubbing leaves in the metal, light and dark. Drawn once, laid over the relief as a pattern. */
export function rubbing(){
  if(rubbed)return rubbed;const n=512,c=page(n),g=c.getContext('2d'),r=rnd(406);g.lineCap='round';
  for(let k=0;k<760;k++){
    const x=r()*n,y=r()*n,l=30+r()*190,d=l*(-.21+(r()-.5)*.05);g.strokeStyle=r()>.45?veil(white,.03+r()*.10):veil(night,.008+r()*.022);g.lineWidth=.5+r()*.6;
    for(const a of [0,-n])for(const b of [0,n]){g.beginPath();g.moveTo(x+a,y+b);g.lineTo(x+a+l,y+b+d);g.stroke()}
  }
  return rubbed=c;
}
const seas=new Map();
/** Water: rows of small waves, each a dark cut with a light edge below it. r: device pixels to one of the page. */
export function waves(r=1){
  let c=seas.get(r);if(c)return c;const w=56,h=28;seas.set(r,c=page(w*r,h*r));const g=c.getContext('2d');g.scale(r,r);g.lineCap='round';
  for(const [dy,tone,wide] of [[1,veil(silver3,.55),.9],[0,veil(night,.5),1]]){g.strokeStyle=tone;g.lineWidth=wide;
    for(const [y,at] of [[7,0],[21,w/2]])for(const o of [-w,0,w]){g.beginPath();for(let i=0;i<3;i++){const x=o+at+i*11+6;g.moveTo(x,y+dy);g.quadraticCurveTo(x+5.5,y+4.6+dy,x+11,y+dy)}g.stroke()}}
  return c;
}
/** A sprig of olive: the mark of a grove. */
export function sprig(r=1){
  const c=page(20*r),g=c.getContext('2d');g.scale(r,r);g.lineCap='round';
  for(const [d,tone] of [[.9,veil(white,.85)],[0,oliveMid]]){g.save();g.translate(10+d,10+d);g.strokeStyle=tone;g.lineWidth=1.1;g.beginPath();g.moveTo(-2,8.5);g.quadraticCurveTo(1,3,.2,-1.5);g.stroke();
    for(const [x,y,a,l] of [[.2,-1,-1.42,8.4],[.3,2.4,-.42,8.6],[-.2,3.6,-2.72,8.4]]){g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(l*.25,-2.7,l*.7,-2.2,l,0);g.bezierCurveTo(l*.7,1.7,l*.25,2,0,0);g.fillStyle=tone;g.fill();g.restore()}g.restore()}
  return c;
}
/** One of the five signs, cut with a point, about 20 pixels wide. rim: the clear metal round it. */
export function signMark(g,kind,u,v,k=1,tone=ink,rim=null){
  g.save();g.translate(u,v);g.scale(k,k);g.lineCap=g.lineJoin='round';g.beginPath();
  if(kind===0){g.arc(0,0,8,0,7);g.moveTo(-5.6,-5.6);g.lineTo(5.6,5.6);g.moveTo(5.6,-5.6);g.lineTo(-5.6,5.6)}
  else if(kind===1){for(const y of [-5,0,5]){g.moveTo(-9,y);g.quadraticCurveTo(-4.5,y-5,0,y);g.quadraticCurveTo(4.5,y+5,9,y)}}
  else if(kind===2){g.moveTo(0,9);g.lineTo(0,0);g.moveTo(8,-3);g.arc(0,-3,8,0,Math.PI*2)}
  else if(kind===3){g.arc(0,-5,3.6,0,7);g.moveTo(-6.5,9);g.quadraticCurveTo(0,-5,6.5,9)}
  else{g.moveTo(0,-9);g.lineTo(9,7);g.lineTo(-9,7);g.closePath();g.moveTo(0,-3);g.lineTo(0,2);g.moveTo(0,4.4);g.lineTo(0,4.6)}
  if(rim){g.lineWidth=5;g.strokeStyle=rim;g.stroke()}
  g.lineWidth=1.8;g.strokeStyle=tone;g.stroke();g.restore();
}
