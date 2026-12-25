// The graver. Every work done by hand in this game is drawn as the silversmiths
// of about 410 BCE drew on their cups: figures and things in silver, chased with
// fine dark lines and lit from the upper left, on a ground of olive-black; a few
// parts are gilded. Clay stays clay, fire fire and wine wine. Here are the tones,
// the line, the light, the ground and the one border of a picture. Figures are in
// figure.js, things in things.js. Everything is our own drawing, made of paths;
// nothing is loaded. What does not move is painted once on a sheet of its own and
// only laid down after that.
import {night,olive,oliveUp,silver,silver3,steel,white,leaf,copper,gold,NAME,READ} from '../../ui/look.js';
/** The tones of the pictures, all in this one place. Everything a player reads (bars, marks, words) takes them
 *  straight from look.js; what stands in a picture has a few steps of its own between silver and olive. */
export const C={
  // the ground and the lines cut into the silver
  night:'#192012',ink:'#0f140a',thin:'#5f6b64',fold:'#8b9791',
  // silver, from what stands out most to what stands back
  white:'#f6faf8',skin:'#dbe2de',silver:'#c5cfcb',stone:'#abb6b0',cloth:'#9ba78f',sleeve:'#8f9c8c',wood:'#929a75',iron:'#838e8b',deep:'#46533f',hair:'#3d4a40',
  // gilded
  gold:'#dfb343',bronze:'#bd9a49',brass:'#8a6d2c',
  // what is clay in truth: wet, fired, and where it is dark; the black gloss of the pots
  clay:'#bd7550',lit:'#d99a76',earth:'#7c4830',glaze:'#17140f',streak:'#2e2a22',
  // what keeps its colour
  hull:'#a9b19a',rope:'#b9bd96',crust:'#c39a5e',wine:'#8a2f38',red:'#bf5040',sea:'#7d9a93',leaf:'#8fa352',dark:'#2a3522',
  // words and signs, and what goes well
  pale:white,right:leaf};
/** What is wrong: copper, or blue for those who tell it badly from green (body.safe, as in look.css). Never without a second sign. */
export const wrong=()=>globalThis.document?.body?.classList?.contains?.('safe')?'#8fc1f2':copper;
/** What one reads, and what is a name. */
export const FACE=READ;
export {NAME};
/** How somebody is drawn: k in every function here. */
export const SILVER={body:C.skin,cloth:C.cloth,line:C.ink,thin:C.thin,hair:C.hair,rim:C.ink,ground:C.night,words:C.pale,sign:silver,wood:C.wood,edge:steel,metal:C.silver};
/** The people on a painted pot, and only there: spared in the clay, the ground glazed black. */
export const RED={body:'#c97a4e',cloth:'#c97a4e',line:'#130c08',thin:'#8d4a22',hair:'#130c08',rim:'#c97a4e',ground:C.glaze,words:'#e9c9a8',sign:'#e9c9a8',wood:'#c97a4e',edge:'#c97a4e',metal:'#c97a4e'};
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*(3-2*t)},at=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
export const noise=(i,k=1)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
// ---- the line ----
/** Lays a smooth outline through points into the open path. A third 1 in a point is a corner. */
export function trace(g,p,close=true){
  const n=p.length,q=i=>close?p[(i+n)%n]:p[i<0?0:i>=n?n-1:i],m=close?n:n-1;g.moveTo(p[0][0],p[0][1]);
  for(let i=0;i<m;i++){const b=q(i),c=q(i+1),a=b[2]?b:q(i-1),d=c[2]?c:q(i+2);g.bezierCurveTo(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,c[0],c[1])}
  if(close)g.closePath();
}
const px=new Float64Array(400),py=new Float64Array(400);
/** One stroke of the brush in the open path: it sets down thin, swells and leaves thin (a, b: how thin). */
export function stroke(g,p,w,a=.3,b=.15,n=0){
  const m=p.length;if(m<2)return;n||=m<3?2:Math.min(7,3+m>>1);let k=0;
  if(m===2){for(let j=0;j<=3;j++){px[k]=p[0][0]+(p[1][0]-p[0][0])*j/3;py[k++]=p[0][1]+(p[1][1]-p[0][1])*j/3}}
  else{for(let i=0;i<m-1;i++){const B=p[i],D=p[i+1],A=B[2]?B:p[i?i-1:0],E=D[2]?D:p[i+2<m?i+2:m-1];
    for(let j=0;j<n;j++){const t=j/n,t2=t*t,t3=t2*t;px[k]=.5*(2*B[0]+(D[0]-A[0])*t+(2*A[0]-5*B[0]+4*D[0]-E[0])*t2+(3*B[0]-A[0]-3*D[0]+E[0])*t3);py[k++]=.5*(2*B[1]+(D[1]-A[1])*t+(2*A[1]-5*B[1]+4*D[1]-E[1])*t2+(3*B[1]-A[1]-3*D[1]+E[1])*t3)}}
    px[k]=p[m-1][0];py[k++]=p[m-1][1]}
  const L=k-1,wide=i=>{const t=i/L;return w*.5*(t<.3?a+(1-a)*ease(t/.3):t>.6?b+(1-b)*ease((1-t)/.4):1)},side=(i,s)=>{const o=i?i-1:0,e=i<L?i+1:L,x=px[e]-px[o],y=py[e]-py[o],l=Math.hypot(x,y)||1,r=wide(i)*s;return [px[i]-y/l*r,py[i]+x/l*r]};
  for(let i=0;i<=L;i++){const q=side(i,1);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}for(let i=L;i>=0;i--){const q=side(i,-1);g.lineTo(q[0],q[1])}g.closePath();
}
// ---- the light ----
// Silver is raised from behind and chased from the front: every form is bright where it looks to the upper left,
// goes dark towards the lower right and catches a little light again at its last edge.
const LX=.62,LY=.78,tones=new Map(),two=v=>Math.round(clamp(v,0,255)).toString(16).padStart(2,'0');
const parts=c=>{if(typeof c!=='string')return null;if(c[0]==='#')return c.length===7?[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)):null;const m=/^rgb\(/.test(c)&&c.match(/[\d.]+/g);return m?m.map(Number):null};
/** A colour part of the way to another. */
export const toward=(c,to,t)=>{const a=parts(c),b=parts(to);return a&&b?'#'+a.map((v,i)=>two(v+(b[i]-v)*t)).join(''):c};
function steps(c){
  let s=tones.get(c);if(s!==undefined)return s;const q=parts(c);s=null;
  if(q){const l=(q[0]*.3+q[1]*.59+q[2]*.11)/255;if(l>.2){const up=(1-l)*.55+.16;const w=q[0]>q[2]+45?'#ffead9':'#ffffff';s=[toward(c,w,up),toward(c,w,up*.3),c,toward(c,'#161d10',.46),toward(c,'#161d10',.26)]}}
  if(tones.size>700)tones.clear();tones.set(c,s);return s;
}
/** The fill for a form through these points: its colour in relief. Dark colours, a sheet of text (slip.js) and a page without a canvas get it flat. */
export function relief(g,p,c,soft=0){
  const s=g.createLinearGradient&&p.length>2?steps(c):null;if(!s)return c;
  const m=g.getTransform?.(),at=m&&m.a!==undefined,vx=at?m.a*LX+m.b*LY:LX,vy=at?m.c*LX+m.d*LY:LY,n=p.length;let x=0,y=0,xx=0,xy=0,yy=0;
  for(const q of p){x+=q[0];y+=q[1]}x/=n;y/=n;for(const q of p){const a=q[0]-x,b=q[1]-y;xx+=a*a;xy+=a*b;yy+=b*b}
  // A long thin form is rounded across, not along.
  const e=(xx+yy)*.09+1e-9,A=xx+e,D=yy+e,det=A*D-xy*xy;let dx=(D*vx-xy*vy)/det,dy=(A*vy-xy*vx)/det;const l=Math.hypot(dx,dy);if(!(l>0))return c;dx/=l;dy/=l;
  let lo=1e9,hi=-1e9;for(const q of p){const v=(q[0]-x)*dx+(q[1]-y)*dy;if(v<lo)lo=v;if(v>hi)hi=v}if(!(hi>lo))return c;
  const G=g.createLinearGradient(x+dx*lo,y+dy*lo,x+dx*hi,y+dy*hi);if(!G?.addColorStop)return c;G.addColorStop(0,s[0]);G.addColorStop(.24,s[1]);G.addColorStop(.5,s[2]);G.addColorStop(.87,soft?toward(s[3],s[2],soft):s[3]);G.addColorStop(1,soft?toward(s[4],s[2],soft):s[4]);return G;
}
/** The same for a straight box. */
export const boxed=(g,x,y,w,h,c)=>relief(g,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],c);
/** Many strokes of one colour: [points, width, a, b]. A line cut into silver has a bright lip on the side away from the light. */
export function strokes(g,list,c){
  if(!list.length)return;
  if(c===C.ink&&g.createLinearGradient&&globalThis.Path2D){const P=new Path2D;for(const l of list)stroke(P,l[0],l[1],l[2],l[3]);const m=g.getTransform?.();
    if(m&&m.a!==undefined){const z=Math.hypot(m.a,m.b)||1,o=clamp(list[0][1]*z*.6,.5,1.5),d=m.a*m.d-m.b*m.c||1,X=LX*o,Y=LY*o,a=g.globalAlpha;g.save();g.translate((m.d*X-m.c*Y)/d,(m.a*Y-m.b*X)/d);g.globalAlpha=a*.5;g.fillStyle='#ffffff';g.fill(P);g.restore()}
    g.fillStyle=c;g.fill(P);return}
  g.beginPath();for(const l of list)stroke(g,l[0],l[1],l[2],l[3]);g.fillStyle=c;g.fill();
}
export const pen=(g,p,w,c,a,b)=>strokes(g,[[p,w,a,b]],c);
/** A form in relief with its contour. flat: without the light, for flames, holes and what is painted on. */
export function shape(g,p,fill,line=null,w=1,flat=false){g.beginPath();trace(g,p);if(fill){g.fillStyle=flat||typeof fill!=='string'?fill:relief(g,p,fill);g.fill()}if(line){g.strokeStyle=line;g.lineWidth=w;g.lineJoin='round';g.stroke()}}
export function dot(g,x,y,r,c,ry=r,turn=0){g.beginPath();g.ellipse(x,y,Math.max(0,r),Math.max(0,ry),turn,0,Math.PI*2);g.fillStyle=c;g.fill()}
export function ring(g,x,y,r,w,c,ry=r){g.beginPath();g.ellipse(x,y,Math.max(0,r),Math.max(0,ry),0,0,Math.PI*2);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
// ---- sheets: painted once ----
const sheets=new Map();let held=0;
const zoom=g=>{const m=g.getTransform?.();return m&&m.a!==undefined?Math.hypot(m.a,m.b)||1:1};
/** Paints a picture of x,y,w,h once for this key and size, and lays it down. Without a page it is painted every time. */
export function lay(g,key,x,y,w,h,paint){
  if(!globalThis.document?.createElement||!g.drawImage)return paint(g);const s=Math.min(3,zoom(g)),W=Math.ceil(w*s),H=Math.ceil(h*s);if(!(W>0&&H>0))return;
  const k=key+'|'+W+'|'+H;let c=sheets.get(k);
  if(!c){c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext?.('2d');if(!q)return paint(g);q.setTransform(s,0,0,s,-x*s,-y*s);paint(q);held+=W*H;sheets.set(k,c);for(const [o,v] of sheets){if(held<26e6||o===k)break;held-=v.width*v.height;sheets.delete(o)}}
  else{sheets.delete(k);sheets.set(k,c)}
  g.drawImage(c,x,y,W/s,H/s);
}
/** The canvases a work keeps for itself while it is played. What stands still is painted again only when its key
 *  changes; whoever moves (figure: by) is painted in every second frame or third, by turns, and laid down in
 *  every one. The eye does not see it, and people are nine tenths of the work. */
export class Keep{
  constructor(){this.n=0;this.of=new Map()}
  /** A new frame. */
  next(){this.n++;return this}
  slot(name){let S=this.of.get(name);if(!S){S={c:null,g:null,key:null,no:this.of.size};this.of.set(name,S)}return S}
  /** A still part. solid: it covers everything under it. */
  lay(g,name,key,x,y,w,h,paint,solid=false){
    if(!globalThis.document?.createElement||!g.drawImage)return paint(g);const s=zoom(g),W=Math.ceil(w*s),H=Math.ceil(h*s),S=this.slot(name);if(!(W>0&&H>0))return;
    if(S.key!==key||S.c.width!==W||S.c.height!==H){if(!S.c){S.c=document.createElement('canvas');S.g=S.c.getContext?.('2d',solid?{alpha:false}:undefined)}if(!S.g)return paint(g);S.c.width=W;S.c.height=H;S.key=key;S.g.setTransform(s,0,0,s,-x*s,-y*s);paint(S.g)}
    g.drawImage(S.c,x,y,W/s,H/s);
  }
}
// ---- grounds ----
/** The ground: olive-black metal, burnished in long level strokes, a little lighter where the light comes from.
 *  kind 'night' for a picture, 'olive' a step lighter, for the small ones and for what is seen close. */
export function ground(g,x,y,w,h,kind='night'){
  lay(g,'ground '+kind,x,y,w,h,g=>{
    const base=kind==='olive'?olive:C.night,up=kind==='olive'?oliveUp:'#2c3821',down=kind==='olive'?'#1c2414':night;g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
    const G=g.createLinearGradient?.(x,y,x+w*.62,y+h);if(G?.addColorStop){G.addColorStop(0,toward(base,up,.75));G.addColorStop(.5,base);G.addColorStop(1,down)}g.fillStyle=G?.addColorStop?G:base;g.fillRect(x,y,w,h);
    const n=Math.round(h/5);for(let i=0;i<n*3;i++){const yy=y+h*noise(i,2),l=w*(.18+.7*noise(i,3)),xx=x+w*noise(i,4)-l*.4,t=1+noise(i,5)*4;g.globalAlpha=.11*(.3+noise(i,6));stroke1(g,xx,yy,l,t,i%3?up:'#0d1208')}
    g.globalAlpha=1;g.restore();
  });
}
function stroke1(g,x,y,l,t,c){g.beginPath();stroke(g,[[x,y],[x+l*.35,y+t*.3],[x+l*.7,y-t*.2],[x+l,y+t*.2]],t,.5,.1);g.fillStyle=c;g.fill()}
// ---- borders: one on a picture, never two ----
/** One chased leaf from (x,y) in direction a: two halves, one in the light, and the rib between them. */
export function leafCut(g,x,y,a,l,c,dim=toward(c,C.night,.42),wide=.21){
  const w=l*wide;g.save();g.translate(x,y);g.rotate(a);const up=Math.cos(a)>0;
  for(const s of [-1,1]){g.beginPath();g.moveTo(0,0);g.bezierCurveTo(l*.28,s*w,l*.68,s*w*.95,l,0);g.closePath();g.fillStyle=(s<0)===up?c:dim;g.fill()}
  g.restore();
}
/** A running branch of olive, as on the coins and the crowns: leaves by twos, a fruit now and then. */
export function branch(g,x,y,w,h,k=SILVER){
  lay(g,'branch'+k.edge,x,y-1,w,h+2,g=>{
    const u=h*1.12,n=Math.max(4,Math.round(w/u)),q=w/n,m=y+h/2,wave=i=>m+Math.sin(i*.9)*h*.07,red=k===RED,stem=red?k.edge:'#7f9150',one=red?k.edge:'#93a45c',two=red?k.edge:'#a7b2ad';
    pen(g,Array.from({length:n*2+1},(_,i)=>[x+i*q/2,wave(i/2)]),Math.max(1.2,h*.085),stem,1,1);
    for(let i=0;i<n;i++){const X=x+(i+.1)*q,Y=wave(i+.1);leafCut(g,X,Y,-.50,h*1.02,i%2?one:two);leafCut(g,X+q*.42,wave(i+.5),.52,h*1.02,i%2?two:one);if(i%4===1){pen(g,[[X-q*.1,Y],[X-q*.02,Y-h*.26]],Math.max(.8,h*.05),stem,1,1);dot(g,X-q*.01,Y-h*.32,h*.095,one,h*.12)}}
  });
}
/** A row of tongues along an edge, as they stand round the lip of a cup. */
export function tongues(g,x,y,w,h,k=SILVER){
  lay(g,'tongues'+k.edge,x,y-1,w,h+2,g=>{
    const c=k.edge,u=h*.72,n=Math.max(4,Math.round(w/u)),q=w/n,t=Math.max(1,h*.07);g.fillStyle=c;g.fillRect(x,y,w,t);g.fillRect(x,y+h-t,w,t);
    for(let i=0;i<n;i++){const X=x+(i+.5)*q,a=y+t*2,b=y+h*.80,p=(r,z=0)=>{g.beginPath();g.moveTo(X-q*r,a);g.bezierCurveTo(X-q*(r+.04),y+h*.6,X-q*r*.55,b-z,X,b-z);g.bezierCurveTo(X+q*r*.55,b-z,X+q*(r+.04),y+h*.6,X+q*r,a);g.closePath()};
      p(.36);g.fillStyle=k===RED?c:toward(c,C.night,.35);g.fill();p(.2,h*.12);g.fillStyle=k===RED?k.ground:toward(c,'#ffffff',.25);g.fill();dot(g,X+q*.5,y+h*.80,Math.max(.8,q*.075),c)}
  });
}
/** Ground, one border and the line to stand on: the whole of a picture before anybody comes in. Returns the height of that line.
 *  border: 'branch' under the feet, 'tongues' along the top. low: how much of the height stays free under the line. */
/** Where the figures stand on such a ground: the y that frieze gives back. */
export const level=(h,{border='branch',low=0}={})=>Math.round(border==='branch'?h-Math.round(clamp(h*.042,14,24))-7-low:h-10-low);
export function frieze(g,w,h,{k=SILVER,kind='night',border='branch',low=0,line=true}={}){
  const b=Math.round(clamp(h*.042,14,24)),y=level(h,{border,low});ground(g,0,0,w,h,kind);
  if(border==='branch')branch(g,0,h-b-4,w,b,k);else if(border==='tongues')tongues(g,0,4,w,b+4,k);if(line)floor(g,0,y,w,k);return y;
}
/** The line the figures stand on. */
export const floor=(g,x,y,w,k=SILVER,t=2)=>{g.fillStyle=k.edge;g.fillRect(x,y,w,t)};
// ---- words and signs ----
export const face=(g,px,how='',of=FACE)=>{g.font=(how?how+' ':'')+px+'px '+of};
/** Words in the game's own letters, never smaller than 16 on the glass. */
export function say(g,text,x,y,{size=17,c=C.pale,align='center',base='alphabetic',how=''}={}){face(g,Math.max(16,size),how);g.textAlign=align;g.textBaseline=base;g.fillStyle=c;g.fillText(text,x,y)}
/** A word on a little plate of its own. */
export function plate(g,text,x,y,{size=26}={}){face(g,size,'600');const w=(g.measureText(text)?.width??text.length*size*.5)+size*1.5,h=size*1.6;g.fillStyle=olive;g.fillRect(x-w/2,y-h/2,w,h);g.strokeStyle=silver3;g.lineWidth=1.5;g.strokeRect(x-w/2+.75,y-h/2+.75,w-1.5,h-1.5);g.fillStyle=white;g.textAlign='center';g.textBaseline='middle';g.fillText(text,x,y+size*.05);return w}
/** Slanting cuts across a field: what is right is never said by its colour alone. */
export function hatch(g,x,y,w,h,c=C.ink,gap=7,t=1.2){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.beginPath();for(let i=-h;i<w;i+=gap){g.moveTo(x+i,y+h);g.lineTo(x+i+h*.5,y+h*.72)}g.strokeStyle=c;g.lineWidth=t;g.stroke();g.restore()}
/** The sunken bed of every bar and gauge, and the silver line round it. */
export const trough=(g,x,y,w,h)=>{g.fillStyle='#0d1208';g.fillRect(x,y,w,h)};
export const framed=(g,x,y,w,h,c=silver3)=>{g.strokeStyle=c;g.lineWidth=1.5;g.strokeRect(x,y,w,h)};
/** A rule to read the hand by. parts: [{to, word, on}]; q the needle, 0..1. The right part is green and hatched. */
export function rule(g,x,y,w,h,parts,q,{k=SILVER,size=17,mark}={}){
  trough(g,x,y,w,h);let a=0;
  for(const p of parts){const X=x+w*a,W=w*(p.to-a);if(p.on){g.fillStyle=C.right;g.fillRect(X,y,W,h);hatch(g,X,y,W,h)}
    if(p.word)say(g,p.word,X+W/2,y+h/2+1,{size,c:p.on?C.ink:C.pale,base:'middle'});a=p.to}
  framed(g,x,y,w,h);if(mark!==undefined){g.fillStyle=silver;g.fillRect(x+w*mark-1,y-4,2,h+8)}
  if(q!==undefined&&q!==null)needle(g,x+w*clamp(q),y,h,k);
}
/** The needle: a bright stroke edged in black, with a head above and below, so that it stands out on anything. */
export function needle(g,x,y,h){const t=Math.max(3,h*.12);g.beginPath();g.moveTo(x-t*2,y-t*2.4);g.lineTo(x+t*2,y-t*2.4);g.lineTo(x+t*.5,y);g.lineTo(x+t*.5,y+h);g.lineTo(x+t*2,y+h+t*2.4);g.lineTo(x-t*2,y+h+t*2.4);g.lineTo(x-t*.5,y+h);g.lineTo(x-t*.5,y);g.closePath();g.fillStyle='#ffffff';g.strokeStyle=C.ink;g.lineWidth=2.4;g.lineJoin='round';g.stroke();g.fill()}
/** The way there and how much of it is done: a stem that puts out its leaves as far as he has come, with a bead on it. marks: strokes for the others. */
export function course(g,x,y,w,q,marks=[],k=SILVER){
  q=clamp(q);g.fillStyle=k.edge;g.fillRect(x,y-1.5,w,3);const n=Math.round(w/15);for(let i=0;i<n;i++){const t=(i+.2)/n;if(t>q-.012)break;leafCut(g,x+w*t,y,(i%2?1:-1)*.55,17,i%4<2?C.right:'#c3cec8')}
  for(const s of [0,1]){g.fillStyle=k.edge;g.fillRect(x+w*s-1.5,y-8,3,16)}for(const m of marks){g.fillStyle=C.ink;g.fillRect(x+w*clamp(m)-3,y-10,6,20);g.fillStyle=k.sign;g.fillRect(x+w*clamp(m)-1.5,y-8.5,3,17)}dot(g,x+w*q,y,8.6,C.ink);dot(g,x+w*q,y,6.4,'#ffffff');
}
/** So many done, so many to do: strokes of a tally, the done ones filled. */
export function tally(g,x,y,n,all,s=9,k=SILVER,gap=1.9){for(let i=0;i<all;i++){const X=x+(i-(all-1)/2)*s*gap;g.beginPath();g.ellipse(X,y,s*.5,s*.5,0,0,Math.PI*2);g.fillStyle=i<n?k.sign:C.night;g.fill();g.strokeStyle=k.sign;g.lineWidth=1.6;g.stroke()}}
