// What he has to do now, on the big map and on the small one: the same struck sign that stands over the head in the
// city (signs.js), its point on the place, with the name of the matter, and who and how far on a strip of olive ground.
// Nothing else on the sheet looks like that. Where he has to search, the ground is shaded and has no point. When the
// place lies beyond the edge, the sign waits at the edge and an arrow says where.
import {olive,white,leaf,night,veil,NAME,READ,oliveMid,pale} from './look.js';
import {picture} from './signs.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),up=t=>t[0].toUpperCase()+t.slice(1);
export const metres=n=>n<950?Math.max(5,Math.round(n/5)*5)+' m':(n/1000).toFixed(1)+' km';
/** Who, and how far: 'Kerdon, 40 m'. */
export function distance(m,p){const d=metres(Math.hypot(m.at[0]-p.x,m.at[1]-p.z));return m.area?'Somewhere here, '+d:(m.called&&!m.name.includes(m.called.replace(/^the /,''))?up(m.called)+', ':'')+d}

/** The view on opening: he in the middle, and wide enough that the first errand is on the sheet as well. */
export function fit(v,p,w,h){
  if(!p)return v;const dx=Math.abs(p.at[0]-v.x)+p.area,dz=Math.abs(p.at[1]-v.z)+p.area,tall=v.span*h/w;
  if(dx<v.span*.38&&dz<tall*.34)return v;
  const span=clamp(Math.max(dx*1.5,dz*1.75*w/h)*1.12,v.span*.8,15000);return {x:(v.x+p.at[0])/2,z:(v.z+p.at[1])/2,span};
}
function ground(g,u,v,r,safe){
  const f=g.createRadialGradient(u,v,r*.35,u,v,r),c=safe?'#1d4f91':oliveMid;f.addColorStop(0,veil(c,.40));f.addColorStop(.75,veil(c,.26));f.addColorStop(1,veil(c,.06));
  g.beginPath();g.arc(u,v,r,0,7);g.fillStyle=f;g.fill();g.setLineDash([7,6]);g.lineWidth=2;g.strokeStyle=veil(olive,.8);g.stroke();g.setLineDash([]);
}
/** Finds its room on the sheet before the other names look for theirs. Returns what draw() needs. */
export function lay(p,{g,X,Y,s,W,H,side,words,pos,boxes}){
  const u0=X(p.at[0]),v0=Y(p.at[1]),k=1+(words-1)*.45,size=46*k,edge={a:side+34,b:W-34,c:size+22,d:H-46};
  const u=clamp(u0,edge.a,edge.b),v=clamp(v0,edge.c,edge.d),out=u!==u0||v!==v0,far=distance(p,pos),r=p.area?Math.max(p.area*s,30):0;
  // On a narrow sheet with large letters the strip is as wide as the sheet, and the letters as large as that allows.
  let big=18*words,low=16*words;const wide=()=>{g.font='600 '+big+'px '+NAME;const a=g.measureText(p.name).width;g.font=low+'px '+READ;return Math.max(a,g.measureText(far).width)+22},room=W-side-20;let w=wide();if(w>room){const q=room/w;big*=q;low*=q;w=wide()}
  const h=big*1.3+low*1.3+11;
  boxes.push({p,firm:true,a:u-size*.45,b:u+size*.45,c:v-size,d:v+6});
  // The other ways to do it come first, or his own name would lie over them.
  const more=p.area?[]:(p.things??[]).filter(a=>a[0]!==p.at[0]||a[1]!==p.at[1]).map(a=>[X(a[0]),Y(a[1])]);for(const [a,c] of more)boxes.push({p:null,firm:true,a:a-size*.3,b:a+size*.3,c:c-size*.62,d:c+4});
  const spots=[[u+size*.5,v-size*.86],[u-size*.5-w,v-size*.86],[u-w/2,v-size-h-7],[u-w/2,v+12]],free=([a,c])=>a>side+6&&a+w<W-6&&c>6&&c+h<H-6;
  const hit=([a,c])=>boxes.reduce((n,o)=>n+(o.p!==p&&a<o.b&&a+w>o.a&&c<o.d&&c+h>o.c?(o.firm?3:1):0),0);
  const put=spots.filter(free).sort((a,b)=>hit(a)-hit(b))[0]??[clamp(u-w/2,side+8,W-w-8),clamp(v+12,8,H-h-8)],box={p,firm:true,a:put[0],b:put[0]+w,c:put[1],d:put[1]+h};boxes.push(box);
  return {p,more,u,v,u0,v0,out,far,r,size,big,low,box,w,h};
}
export function shade(g,o,safe){if(o.r)ground(g,o.u0,o.v0,o.r,safe)}
export function draw(g,o){
  const {p,u,v,size,box,big,low}=o;
  if(o.out){const a=Math.atan2(o.v0-(v-size*.55),o.u0-u);g.save();g.translate(u,v-size*.55);g.rotate(a);g.beginPath();g.moveTo(size*.86,0);g.lineTo(size*.6,-10);g.lineTo(size*.6,10);g.closePath();g.fillStyle=olive;g.strokeStyle=white;g.lineWidth=2.5;g.stroke();g.fill();g.restore()}
  // A light of its own under it, so that it stands out from the ink.
  const f=g.createRadialGradient(u,v-size*.56,size*.2,u,v-size*.56,size*.95);f.addColorStop(0,veil('#ffffff',.95));f.addColorStop(.5,veil('#f4f8ee',.6));f.addColorStop(1,veil('#f4f8ee',0));g.fillStyle=f;g.beginPath();g.arc(u,v-size*.56,size*.95,0,7);g.fill();
  g.imageSmoothingQuality='high';for(const [a,c] of o.more)g.drawImage(picture(false),a-size*.32,c-size*.64,size*.64,size*.64);
  g.drawImage(picture(!!(p.who||p.called)),u-size/2,v-size,size,size);
  g.fillStyle=olive;g.fillRect(box.a,box.c,o.w,o.h);g.fillStyle=leaf;g.fillRect(box.a,box.c,3,o.h);
  g.textBaseline='alphabetic';g.textAlign='left';g.font='600 '+big+'px '+NAME;g.fillStyle=white;g.fillText(p.name,box.a+12,box.c+6+big*.98);
  g.font=low+'px '+READ;g.fillStyle=pale;g.fillText(o.far,box.a+12,box.c+6+big*1.3+low*.95);
}
/** On the small round map: at(x,z) gives the place in pixels from the middle, R its radius, k pixels a metre. */
export function small(g,m,[u,v],R,k,pos,words=1){
  const l=Math.hypot(u,v)||1,out=l>R-15,q=out?(R-15)/l:1,x=R+u*q,y=R+v*q,size=Math.min(30,R*.34);
  if(m.area&&l<R+m.area*k){g.save();g.beginPath();g.arc(R,R,R-3,0,7);g.clip();ground(g,R+u,R+v,Math.max(12,m.area*k),false);g.restore()}
  const f=g.createRadialGradient(x,y,3,x,y,size*.85);f.addColorStop(0,veil('#ffffff',.95));f.addColorStop(1,veil('#ffffff',0));g.fillStyle=f;g.beginPath();g.arc(x,y,size*.85,0,7);g.fill();
  if(out){const a=Math.atan2(v,u);g.save();g.translate(R+Math.cos(a)*(R-1),R+Math.sin(a)*(R-1));g.rotate(a);g.beginPath();g.moveTo(0,0);g.lineTo(-7,-6);g.lineTo(-7,6);g.closePath();g.fillStyle=olive;g.fill();g.restore()}
  g.drawImage(picture(!!(m.who||m.called)),x-size/2,out?y-size*.5:y-size,size,size);
}
/** How far, under the small map. */
export const under=(m,pos)=>m?metres(Math.hypot(m.at[0]-pos.x,m.at[1]-pos.z)):'';
