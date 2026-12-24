// The hand that draws the trades is the one that draws all the works of this
// game: the kit in life/works-art. Here is only what the trades need besides:
// their few extra colours, lines through many points, and words that are never
// too small. Everything is drawn on a canvas in the units of craft.js.
import {C as K} from '../../works-art/brush.js';
export const C={...K,oil:'#c9a53a',lees:'#3b2520',stone:'#e9e2d2',dim:'#d3bb94'};
export const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const hex=c=>c[0]==='#'?[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)):c.match(/\d+/g).map(Number);
/** Between two colours. */
export function blend(a,b,t){const x=hex(a),y=hex(b);t=clamp(t);return `rgb(${x.map((v,i)=>Math.round(v+(y[i]-v)*t)).join()})`}
/** The same noise every time. */
export const noise=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
export function line(g,pts,w=2,c=C.ink,close=false){if(pts.length<2)return;g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);if(close)g.closePath();g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke()}
export function poly(g,pts,c){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=c;g.fill()}
export function disc(g,x,y,r,c,ry=r){g.beginPath();g.ellipse(x,y,Math.max(0,r),Math.max(0,ry),0,0,TAU);g.fillStyle=c;g.fill()}
export function ring(g,x,y,r,w,c,ry=r){g.beginPath();g.ellipse(x,y,Math.max(0,r),Math.max(0,ry),0,0,TAU);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
/** A smooth line through points: n steps for every stretch. */
export function smooth(p,n=10,close=false){
  const out=[],m=p.length,at=i=>close?p[(i+m)%m]:p[clamp(i,0,m-1)];
  for(let i=0;i<(close?m:m-1);i++)for(let k=0;k<n;k++){const t=k/n,[a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)];
    out.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)))}
  if(!close)out.push(p[m-1].slice());return out;
}
/** Words on the picture itself, in the face of the pages. */
// Nothing is written smaller than sixteen pixels of the screen, whatever its size.
let least=0;export const lettering=units=>{least=units};
export function word(g,text,x,y,{size=20,c=C.pale,align='center',italic=false,within}={}){g.font=(italic?'italic ':'')+Math.max(size,least)+'px "Iowan Old Style",Palatino,Georgia,serif';g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;within?g.fillText(text,x,y,within):g.fillText(text,x,y)}
/** A size of letters in units that is never less than sixteen pixels. */
export const legible=n=>Math.max(n,least);
/** From one line of words to the next: small screens draw them larger. */
export const under=n=>Math.max(n,least*1.25);
