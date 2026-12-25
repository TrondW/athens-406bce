// Small drawings by the same graver: silver with a dark contour and a few flat tones.
// The kit (brush.js) draws on a sheet that keeps his strokes as an SVG text
// instead of colouring pixels, so the journal and the bag can use the same
// people, jars and ships as the large works, and a drawing is sharp at any size.
import {C,SILVER,trace,stroke,strokes,pen,shape,dot,ring} from './brush.js';
const r1=v=>{v=Math.round(v*10)/10;return v===0?'0':String(v).replace(/^(-?)0\./,'$1.')},PI=Math.PI;let clips=0;
const keep=['fillStyle','strokeStyle','lineWidth','lineCap','lineJoin','globalAlpha','dash','within'];
/** Looks like a canvas to the brush. */
class Sheet{
  constructor(){this.out=[];this.p='';this.m=[1,0,0,1,0,0];this.stack=[];this.fillStyle=this.strokeStyle='#000';this.lineWidth=1;this.lineCap='butt';this.lineJoin='miter';this.globalAlpha=1;this.dash=null;this.within='';this.at=null;this.run=[];this.open=false}
  save(){const s={m:[...this.m]};for(const k of keep)s[k]=this[k];this.stack.push(s)}
  restore(){const s=this.stack.pop();if(s)Object.assign(this,s)}
  transform(a,b,c,d,e,f){const m=this.m;this.m=[m[0]*a+m[2]*b,m[1]*a+m[3]*b,m[0]*c+m[2]*d,m[1]*c+m[3]*d,m[0]*e+m[2]*f+m[4],m[1]*e+m[3]*f+m[5]]}
  translate(x,y){this.transform(1,0,0,1,x,y)}scale(x,y=x){this.transform(x,0,0,y,0,0)}rotate(a){const c=Math.cos(a),s=Math.sin(a);this.transform(c,s,-s,c,0,0)}
  get size(){const m=this.m;return Math.sqrt(Math.abs(m[0]*m[3]-m[1]*m[2]))}
  q(x,y){const m=this.m;return [m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]}
  put(c,...a){let s=c;a.forEach((v,i)=>{const t=r1(v);s+=i&&t[0]!=='-'?' '+t:t});this.p+=s}
  // A run of short straight steps is kept only where it bends.
  flush(){const R=this.run;if(R.length>1){const far=(a,b)=>{let m=.13,k=0;const [x,y]=R[a],u=R[b][0]-x,v=R[b][1]-y,l=Math.hypot(u,v);for(let i=a+1;i<b;i++){const d=l>.5?Math.abs((R[i][0]-x)*v-(R[i][1]-y)*u)/l:Math.hypot(R[i][0]-x,R[i][1]-y);if(d>m){m=d;k=i}}if(k){far(a,k);far(k,b)}else this.put('L',...R[b])};far(0,R.length-1);this.at=R.at(-1)}this.run=[]}
  beginPath(){this.p='';this.run=[];this.open=false}
  moveTo(x,y){this.flush();const a=this.q(x,y);this.put('M',...a);this.at=a;this.open=true}
  lineTo(x,y){if(!this.open)return this.moveTo(x,y);if(!this.run.length)this.run.push(this.at);this.run.push(this.at=this.q(x,y))}
  bezierCurveTo(a,b,c,d,x,y){const o=this.at,A=this.q(a,b),B=this.q(c,d),e=this.q(x,y),u=e[0]-o[0],v=e[1]-o[1],l=Math.hypot(u,v)||1,off=p=>Math.abs((p[0]-o[0])*v-(p[1]-o[1])*u)/l;if(off(A)<.06&&off(B)<.06)return this.lineTo(x,y);this.flush();this.put('C',...A,...B,...e);this.at=e}
  quadraticCurveTo(a,b,x,y){this.flush();const e=this.q(x,y);this.put('Q',...this.q(a,b),...e);this.at=e}
  closePath(){this.flush();if(this.p)this.p+='Z';this.open=false}
  ellipse(x,y,a,b,turn=0,from=0,to=PI*2){
    to=Math.max(from-PI*2,Math.min(from+PI*2,to));const n=Math.max(1,Math.ceil(Math.abs(to-from)/(PI/2)-.01)),d=(to-from)/n,k=4/3*Math.tan(d/4),c=Math.cos(turn),s=Math.sin(turn),P=(u,v)=>[x+u*a*c-v*b*s,y+u*a*s+v*b*c];
    const S=P(Math.cos(from),Math.sin(from));this.open?this.lineTo(...S):this.moveTo(...S);
    for(let i=0;i<n;i++){const A=from+d*i,B=A+d;this.bezierCurveTo(...P(Math.cos(A)-k*Math.sin(A),Math.sin(A)+k*Math.cos(A)),...P(Math.cos(B)+k*Math.sin(B),Math.sin(B)-k*Math.cos(B)),...P(Math.cos(B),Math.sin(B)))}
  }
  arc(x,y,r,a,b){this.ellipse(x,y,r,r,0,a,b)}
  rect(x,y,w,h){this.moveTo(x,y);this.lineTo(x+w,y);this.lineTo(x+w,y+h);this.lineTo(x,y+h);this.closePath()}
  setLineDash(d){this.dash=d.length?d:null}
  get rest(){return (this.globalAlpha<1?` opacity="${r1(this.globalAlpha)}"`:'')+(this.within?` clip-path="url(#${this.within})"`:'')}
  fill(){this.flush();if(this.p)this.out.push(`<path d="${this.p}" fill="${this.fillStyle}"${this.rest}/>`)}
  stroke(){this.flush();if(!this.p)return;const z=this.size;this.out.push(`<path d="${this.p}" fill="none" stroke="${this.strokeStyle}" stroke-width="${r1(this.lineWidth*z)}"${this.lineCap==='butt'?'':` stroke-linecap="${this.lineCap}"`}${this.lineJoin==='miter'?'':` stroke-linejoin="${this.lineJoin}"`}${this.dash?` stroke-dasharray="${this.dash.map(v=>r1(v*z)).join(' ')}"`:''}${this.rest}/>`)}
  clip(){this.flush();const id='slip'+ ++clips;this.out.push(`<clipPath id="${id}"${this.within?` clip-path="url(#${this.within})"`:''}><path d="${this.p}"/></clipPath>`);this.within=id}
  own(f){const p=this.p,o=this.open,a=this.at,h=this.run;this.beginPath();f();this.p=p;this.open=o;this.at=a;this.run=h}
  fillRect(x,y,w,h){this.own(()=>{this.rect(x,y,w,h);this.fill()})}
  strokeRect(x,y,w,h){this.own(()=>{this.rect(x,y,w,h);this.stroke()})}
}
/** A drawing of w by h as SVG text; paint(g) draws it. label: what it is, where no words stand beside it. */
export function slip(w,h,paint,{label='',cls=''}={}){const g=new Sheet();paint(g);return `<svg viewBox="0 0 ${w} ${h}"${label?` role="img" aria-label="${label}"`:' aria-hidden="true"'}${cls?` class="${cls}"`:''} xmlns="http://www.w3.org/2000/svg">${g.out.join('')}</svg>`}
/** The few flat colours of the small drawings. They lie on silver pages and on dark boards, so every one has a middle tone and a dark contour. */
export const T={line:'#1c2316',thin:'#6d7972',slip:'#f0f4f2',stone:'#c0cac5',shade:'#8b9892',clay:'#c07a56',lit:'#dba184',red:'#b8473b',wine:'#85303b',ochre:'#dcb44e',wood:'#a29a6c',dark:'#4c4a30',sea:'#93afab',deep:'#54767a',leaf:'#a3b65f',green:'#5f7636',iron:'#86918d',glaze:'#1a1813',grey:'#a9b4b0',cloth:'#a5b19a',dim:'#7f8d7b',sheen:'#73807a'};
/** The silver palette with the line of a small brush: things in words of the kit. */
export const SLIP={...SILVER,body:'#e0e7e3',cloth:T.slip,line:T.line,thin:T.thin,hair:T.dark,rim:T.line,wood:T.wood,edge:T.line};
export {C,trace,stroke,strokes,pen,shape,dot,ring};
