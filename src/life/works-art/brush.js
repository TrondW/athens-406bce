// The brush. One Attic vase painter of about 410 BCE draws every work done by
// hand in this game; here are his colours, his line, his grounds and his one
// border at a time. Figures are in figure.js, things in things.js. Everything
// is our own drawing, made of paths; nothing is loaded. What does not move is
// painted once on a sheet of its own and only laid down after that.
export const C={glaze:'#17110d',streak:'#33271b',clay:'#d0804c',lit:'#e3a474',thin:'#8d4a22',deep:'#6b3417',ink:'#130c08',pale:'#f4e2bf',white:'#efe5cd',wine:'#7c2d27',red:'#b4482c',gold:'#d8a548',cream:'#efe6d1',brown:'#4a2e1b',wash:'#a87c55'};
export const FACE='"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif';
/** How the painter works on a black pot, and on a white one. */
export const RED={body:C.clay,cloth:C.clay,line:C.ink,thin:C.thin,hair:C.ink,rim:C.clay,ground:C.glaze,words:C.pale,sign:C.pale,wood:C.clay,edge:C.clay,white:false};
export const WHITE={body:'#f5ecd9',cloth:'#f1e4c8',line:C.brown,thin:C.wash,hair:'#6e4527',rim:C.brown,ground:C.cream,words:'#3a2314',sign:'#3a2314',wood:'#d9b98c',edge:C.brown,white:true};
/** Black on the bare clay: for a thing seen close, where the clay itself is the ground. */
export const BLACK={body:C.lit,cloth:C.lit,line:C.ink,thin:C.thin,hair:C.ink,rim:C.ink,ground:C.clay,words:C.ink,sign:C.ink,wood:'#b9683a',edge:C.ink,white:false,black:true};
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
/** Many strokes of one colour: [points, width, a, b]. */
export function strokes(g,list,c){if(!list.length)return;g.beginPath();for(const l of list)stroke(g,l[0],l[1],l[2],l[3]);g.fillStyle=c;g.fill()}
export const pen=(g,p,w,c,a,b)=>strokes(g,[[p,w,a,b]],c);
/** A filled shape with its contour. */
export function shape(g,p,fill,line=null,w=1){g.beginPath();trace(g,p);if(fill){g.fillStyle=fill;g.fill()}if(line){g.strokeStyle=line;g.lineWidth=w;g.lineJoin='round';g.stroke()}}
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
/** The pot itself: black glaze, bare clay or white slip, with the strokes of the wide brush and the shade of the fire. */
export function ground(g,x,y,w,h,kind='glaze'){
  lay(g,'ground '+kind,x,y,w,h,g=>{
    const dark=kind==='glaze',base={glaze:C.glaze,clay:C.clay,white:C.cream}[kind];g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle=base;g.fillRect(x,y,w,h);
    const m=Math.max(w,h),n=Math.round(h/5);
    // The wide brush goes round with the wheel: long level strokes, a little uneven.
    for(let i=0;i<n*3;i++){const yy=y+h*noise(i,2),l=w*(.18+.7*noise(i,3)),xx=x+w*noise(i,4)-l*.4,t=1+noise(i,5)*(dark?5:4);g.globalAlpha=(dark?.10:.055)*(.3+noise(i,6));stroke1(g,xx,yy,l,t,dark?(i%3?C.streak:'#0b0705'):kind==='clay'?(i%2?'#a95c30':'#e8a576'):(i%2?'#d8c7a2':'#fbf6e8'))}
    g.globalAlpha=1;const f=(cx,cy,r,c,a)=>{const G=g.createRadialGradient(cx,cy,0,cx,cy,r);G.addColorStop(0,c+a);G.addColorStop(1,c+'00');g.fillStyle=G;g.fillRect(x,y,w,h)};
    if(dark){f(x+w*.14,y+h*.95,m*.34,'#5a2c16','2e');f(x+w*.86,y+h*.12,m*.30,'#3b2c1c','40');f(x+w*.5,y+h*.45,m*.5,'#2a2119','30')}
    else if(kind==='clay'){f(x+w*.9,y+h*.9,m*.42,'#8a4526','33');f(x+w*.1,y+h*.1,m*.36,'#f0b889','38')}
    else{f(x+w*.92,y+h*.95,m*.45,'#b98d5a','30');f(x+w*.05,y+h*.1,m*.4,'#c9a878','26');g.globalAlpha=.055;for(let i=0;i<12;i++){let a=x+w*noise(i,11),b=y+h*noise(i,12);const p=[[a,b]];for(let k=0;k<5;k++)p.push([a+=16*(noise(i*7+k,13)-.5)*2,b+=14+18*noise(i*7+k,14)]);pen(g,p,.9,C.brown,.6,.3)}g.globalAlpha=1}
    // Where the glaze lay thin the clay looks through.
    if(dark)for(let i=0;i<40;i++){g.globalAlpha=.16*noise(i,21);dot(g,x+w*noise(i,22),y+h*noise(i,23),.5+noise(i,24),C.clay)}g.globalAlpha=1;g.restore();
  });
}
function stroke1(g,x,y,l,t,c){g.beginPath();stroke(g,[[x,y],[x+l*.35,y+t*.3],[x+l*.7,y-t*.2],[x+l,y+t*.2]],t,.5,.1);g.fillStyle=c;g.fill()}
// ---- borders: one on a picture, never two ----
/** The key pattern of these years: three keys, then a square with a cross. */
export function meander(g,x,y,w,h,k=RED){
  lay(g,'meander'+k.edge,x,y-1,w,h+2,g=>{
    const c=k.edge,u=h*1.08,n=Math.max(4,Math.round(w/u)),q=w/n,t=Math.max(1,h*.115);g.fillStyle=c;g.fillRect(x,y-1,w,Math.max(1,t*.8));g.fillRect(x,y+h-t*.4,w,Math.max(1,t*.8));
    g.strokeStyle=c;g.lineWidth=t;g.lineJoin='miter';g.lineCap='butt';const a=y+h*.17,b=y+h*.83,m=(b-a);
    for(let i=0;i<n;i++){const X=x+i*q;if(i%4===3){g.strokeRect(X+q*.12,a,q*.76,m);g.beginPath();g.moveTo(X+q*.12,a);g.lineTo(X+q*.88,b);g.moveTo(X+q*.88,a);g.lineTo(X+q*.12,b);g.stroke();for(const [dx,dy] of [[.5,.2],[.5,.8],[.27,.5],[.73,.5]])dot(g,X+q*dx,a+m*dy,t*.62,c);continue}
      g.beginPath();g.moveTo(X,b);g.lineTo(X+q*.10,b);g.lineTo(X+q*.10,a);g.lineTo(X+q*.90,a);g.lineTo(X+q*.90,a+m*.72);g.lineTo(X+q*.42,a+m*.72);g.lineTo(X+q*.42,a+m*.40);g.lineTo(X+q*.62,a+m*.40);g.moveTo(X+q*.10,b);g.lineTo(X+q,b);g.stroke()}
  });
}
/** Egg and dart along an edge. */
export function eggs(g,x,y,w,h,k=RED){
  lay(g,'eggs'+k.edge,x,y-1,w,h+2,g=>{
    const c=k.edge,u=h*.72,n=Math.max(4,Math.round(w/u)),q=w/n,t=Math.max(1,h*.07);g.fillStyle=c;g.fillRect(x,y,w,t);g.fillRect(x,y+h-t,w,t);
    for(let i=0;i<n;i++){const X=x+(i+.5)*q,a=y+t*2,b=y+h*.80;g.beginPath();g.moveTo(X-q*.36,a);g.bezierCurveTo(X-q*.40,y+h*.6,X-q*.2,b,X,b);g.bezierCurveTo(X+q*.2,b,X+q*.40,y+h*.6,X+q*.36,a);g.closePath();g.fillStyle=c;g.fill();
      dot(g,X,y+h*.34,q*.15,k.ground,h*.22);dot(g,X+q*.5,y+h*.80,Math.max(.8,q*.075),c)}
  });
}
/** Ground, one border and the line to stand on: the whole of a picture before anybody comes in. Returns the height of that line.
 *  border: 'keys' under the feet, 'eggs' along the top. low: how much of the height stays free under the line. */
/** Where the figures stand on such a ground: the y that frieze gives back. */
export const level=(h,{border='keys',low=0}={})=>Math.round(border==='keys'?h-Math.round(clamp(h*.042,14,24))-7-low:h-10-low);
export function frieze(g,w,h,{k=RED,kind=k.white?'white':k.black?'clay':'glaze',border='keys',low=0,line=true}={}){
  const b=Math.round(clamp(h*.042,14,24)),y=level(h,{border,low});ground(g,0,0,w,h,kind);
  if(border==='keys')meander(g,0,h-b-4,w,b,k);else if(border==='eggs')eggs(g,0,4,w,b+4,k);if(line)floor(g,0,y,w,k);return y;
}
/** The line the figures stand on. */
export const floor=(g,x,y,w,k=RED,t=2)=>{g.fillStyle=k.edge;g.fillRect(x,y,w,t)};
// ---- words and signs ----
export const face=(g,px,how='')=>{g.font=(how?how+' ':'')+px+'px '+FACE};
/** Words in the game's own letters, never smaller than 16 on the glass. */
export function say(g,text,x,y,{size=17,c=C.pale,align='center',base='alphabetic',how='500'}={}){face(g,Math.max(16,size),how);g.textAlign=align;g.textBaseline=base;g.fillStyle=c;g.fillText(text,x,y)}
/** A word on a little plate of its own. */
export function plate(g,text,x,y,{size=26,k=RED}={}){face(g,size,'500');const w=(g.measureText(text)?.width??text.length*size*.5)+size*1.5,h=size*1.6;g.fillStyle=k.white?'#f8f0de':C.ink;g.fillRect(x-w/2,y-h/2,w,h);g.strokeStyle=k.white?C.brown:C.clay;g.lineWidth=1.5;g.strokeRect(x-w/2+.75,y-h/2+.75,w-1.5,h-1.5);g.fillStyle=k.words;g.textAlign='center';g.textBaseline='middle';g.fillText(text,x,y+size*.05);return w}
/** A rule to read the hand by. parts: [{to, word, on}]; q the needle, 0..1. The lit part is hatched as well as pale. */
export function rule(g,x,y,w,h,parts,q,{k=RED,size=17,mark}={}){
  g.fillStyle=k.white?'#fbf5e6':C.ink;g.fillRect(x,y,w,h);let a=0;
  for(const p of parts){const X=x+w*a,W=w*(p.to-a);if(p.on){g.fillStyle=k.white?'#d8a07a':C.clay;g.fillRect(X,y,W,h);g.save();g.beginPath();g.rect(X,y,W,h);g.clip();g.beginPath();for(let i=-h;i<W;i+=7){g.moveTo(X+i,y+h);g.lineTo(X+i+h*.5,y+h*.72)}g.strokeStyle=k.line;g.lineWidth=1.2;g.stroke();g.restore()}
    if(p.word)say(g,p.word,X+W/2,y+h/2+1,{size,c:p.on?C.ink:k.words,base:'middle'});a=p.to}
  g.strokeStyle=k.white?C.brown:C.clay;g.lineWidth=1.5;g.strokeRect(x,y,w,h);if(mark!==undefined)g.fillRect(x+w*mark-1,y-4,2,h+8);
  if(q!==undefined&&q!==null)needle(g,x+w*clamp(q),y,h,k);
}
/** The needle: a pale stroke edged in black, with a head above and below, so that it stands out on anything. */
export function needle(g,x,y,h,k=RED){const t=Math.max(3,h*.12);g.beginPath();g.moveTo(x-t*2,y-t*2.4);g.lineTo(x+t*2,y-t*2.4);g.lineTo(x+t*.5,y);g.lineTo(x+t*.5,y+h);g.lineTo(x+t*2,y+h+t*2.4);g.lineTo(x-t*2,y+h+t*2.4);g.lineTo(x-t*.5,y+h);g.lineTo(x-t*.5,y);g.closePath();g.fillStyle=k.white?C.ink:'#fff6e2';g.strokeStyle=k.white?'#fbf5e6':C.ink;g.lineWidth=2.4;g.lineJoin='round';g.stroke();g.fill()}
/** The way there and how much of it is done: a line with a bead on it. marks: smaller strokes for the others. */
export function course(g,x,y,w,q,marks=[],k=RED){g.fillStyle=k.edge;g.fillRect(x,y-1.5,w,3);for(const s of [0,1])g.fillRect(x+w*s-1.5,y-7,3,14);for(const m of marks){g.fillStyle=k.sign;g.fillRect(x+w*clamp(m)-1.5,y-7,3,14)}dot(g,x+w*clamp(q),y,8,k.ground);dot(g,x+w*clamp(q),y,6.4,k.sign)}
/** So many done, so many to do: strokes of a tally, the done ones filled. */
export function tally(g,x,y,n,all,s=9,k=RED,gap=1.9){for(let i=0;i<all;i++){const X=x+(i-(all-1)/2)*s*gap;g.beginPath();g.ellipse(X,y,s*.5,s*.5,0,0,Math.PI*2);g.fillStyle=i<n?k.sign:k.ground;g.fill();g.strokeStyle=k.sign;g.lineWidth=1.6;g.stroke()}}
