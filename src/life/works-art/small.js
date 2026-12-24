// What stands in the small drawings: people with a line heavy enough for a
// drawing as large as a thumb, animals, letters cut in stone, an owl. Each at
// x,y, its feet or its foot there. The palette is that of the white clay.
import {T,SLIP,C,shape,strokes,pen,dot,ring,trace} from './slip.js';
import {figure,lying} from './figure.js';
import {strap} from './things.js';
export const S=(g,p,fill=T.slip,w=1.3,line=T.line)=>shape(g,p,fill,line,w);
export const L=(g,list,c=T.line)=>strokes(g,list,c);
export const box=(g,x,y,w,h,fill=T.stone,e=1.3)=>S(g,[[x,y,1],[x+w,y,1],[x+w,y+h,1],[x,y+h,1]],fill,e);
/** A wash without a contour: where the brush was full of water. */
export const wash=(g,p,c=T.shade,a=.55)=>{g.save();g.globalAlpha=a;shape(g,p,c);g.restore()};
// The outline as a row of points, and what a straight-sided field leaves of it.
const flat=p=>{const o=[];let x0,y0;trace({moveTo(x,y){o.push([x0=x,y0=y])},bezierCurveTo(a,b,c,d,x,y){for(let j=1;j<9;j++){const t=j/8,u=1-t;o.push([u*u*u*x0+3*u*u*t*a+3*u*t*t*c+t*t*t*x,u*u*u*y0+3*u*u*t*b+3*u*t*t*d+t*t*t*y])}x0=x;y0=y},closePath(){}},p);return o};
const within=(p,f)=>{const turn=Math.sign(f.reduce((n,a,i)=>{const b=f[(i+1)%f.length];return n+a[0]*b[1]-b[0]*a[1]},0));f.forEach((a,i)=>{const b=f[(i+1)%f.length],d=q=>((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]))*turn,o=[];p.forEach((q,j)=>{const r=p[(j+1)%p.length],m=d(q),n=d(r);if(m>=0)o.push(q);if(m>=0!==n>=0){const t=m/(m-n);o.push([q[0]+(r[0]-q[0])*t,q[1]+(r[1]-q[1])*t])}});p=o});return p};
/** A body with its shaded side: what lies in the field dim (straight sides, nowhere hollow) gets a second wash. */
export function mass(g,p,fill,dim,{c=T.shade,a=.6,w=1.3,line=T.line}={}){
  shape(g,p,fill);const q=within(flat(p),dim);
  if(q.length>2){g.save();g.globalAlpha=a;g.beginPath();q.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));g.closePath();g.fillStyle=c;g.fill();g.restore()}
  if(w)shape(g,p,null,line,w);
}
/** The ground he stands on: one stroke of thin slip. */
export const soil=(g,y,a=6,b=114,c=T.thin)=>L(g,[[[[a,y],[a+(b-a)*.4,y+.5],[b,y-.2]],1.9,.4,.3]],c);
// The folds in a deeper tone of the cloth itself, as on the white flasks; in brown they would close up at this size.
const FOLD={[T.red]:'#7c2f1d',[T.ochre]:'#9c6f2c',[T.sea]:'#587d7f',[T.slip]:'#9a6b45',[T.leaf]:'#5d693f',[T.clay]:'#97552d',[T.stone]:'#9a7a55'};
/** Somebody, H high. z: how much heavier the line is than in a large picture. */
export function who(g,x,y,H,pose,o={},z=1.75){g.save();g.translate(x,y);g.scale(z,z);const r=o.reach,R=p=>p&&[(p[0]-x)/z,(p[1]-y)/z];figure(g,0,0,H/z,pose,{k:SLIP,line:FOLD[o.cloth??T.slip],...o,...(r?{reach:{near:R(r.near),far:R(r.far)}}:{})});g.restore()}
/** Only what is above a line of him: a head on a pillar, a rider, a centaur. */
export function upTo(g,y,paint){g.save();g.beginPath();g.rect(-50,-60,400,y+60);g.clip();paint(g);g.restore()}
export const lies=(g,x,y,H,o={},z=1.75)=>{g.save();g.translate(x,y);g.scale(z,z);lying(g,0,0,H/z,{k:SLIP,line:FOLD[o.cloth??T.slip],...o});g.restore()};
// ---- animals, all looking to the right (dir -1: to the left) ----
const turn=(g,x,y,s,dir,f)=>{g.save();g.translate(x,y);g.scale(s*dir,s);f();g.restore()};
/** A horse in step. Its own size: 76 long, 74 high. body only: for a centaur. */
export function horse(g,x,y,s=1,{dir=1,tone=T.slip,mane=T.dark,w=1.3/s,rein=T.red,man=false}={}){turn(g,x,y,s,dir,()=>{
  S(g,[[19,-32],[27,-27],[34,-23],[36.5,-18],[32.6,-11],[33.5,-7.4],[30,-5],[27.4,-8],[29,-12.6],[30.4,-18],[25,-20],[16,-24]],tone,w);
  S(g,[[-22,-28],[-18,-18],[-21,-11],[-27,-4.4],[-25,-.2],[-31.4,-.2],[-31.6,-4],[-27,-13],[-28.6,-20],[-31,-30]],tone,w);
  S(g,[[-31,-44],[-38,-45],[-44,-36],[-46,-20],[-42,-8],[-39.6,-14],[-37,-26],[-33,-36],[-29,-39]],mane,w*.8);
  const legs=[[17,-34],[18.4,-24],[20.6,-17.4],[18.2,-9],[18.4,-4.4],[22,-.2,1],[15.2,-.2,1],[14.6,-5],[14.4,-11],[14.6,-18],[8,-27.5],[-4,-26.6],[-13,-29.6],[-17,-25],[-20.4,-19.6],[-26,-15],[-25.6,-7],[-24.6,-3.6],[-21,-.2,1],[-28.4,-.2,1],[-30,-6],[-32.6,-15.6],[-31,-24],[-34.4,-36],[-32,-46],[-24,-51.6],[-10,-50.6],[3,-52]];
  if(man)S(g,[[21,-46],[21,-39],...legs,[12,-53]],tone,w);
  else{S(g,[[22,-52],[21.4,-44],[20,-38],...legs,[11,-59],[17,-69],[22,-74.6],[23.6,-79.6,1],[26,-75.4,1],[31,-70],[38.4,-59],[41.6,-54],[39.4,-50.4],[35,-51],[29.6,-54.4],[25.4,-55]],tone,w);
    // the mane stands up, cut short
    S(g,[[2,-53],[7,-60],[13,-70],[20.6,-78],[23,-75.6],[17,-68],[11,-58.6],[4,-51.4]],mane,w*.7);
    L(g,[[[[38.6,-56.6],[39.8,-55.4]],w*1.2,.9,.9],[[[39.8,-52.4],[36,-53.6]],w*.7]]);dot(g,29.6,-67.4,w*.95,T.line);L(g,[[[[26.6,-68.6],[29.4,-70],[32,-67.6]],w*.7]]);
    if(rein)L(g,[[[[36.4,-61.6],[34.6,-52.4]],w*.9,.9,.9],[[[26,-73],[27.6,-64],[35.4,-56]],w*.9,.9,.9],[[[35.4,-55],[24,-50],[8,-52]],w*.8,.9,.9]],rein)}
  L(g,[[[[14,-49],[17,-42],[13,-33]],w*.8],[[[-14,-31],[-20,-37],[-22,-45]],w*.8],[[[-31,-29],[-25,-22]],w*.6]],T.thin);
})}
/** A goat; beard and horns say it. 60 long, 58 high. */
export function goat(g,x,y,s=1,{dir=1,tone=T.slip,w=1.3/s}={}){turn(g,x,y,s,dir,()=>{
  for(const [a,b] of [[13,3],[-17,-3]])S(g,[[a,-20],[a+b*.6+1,-10],[a+b+1,0,1],[a+b-3,0,1],[a+b*.5-3,-10],[a-5,-20]],tone,w);
  L(g,[[[[21,-46],[17,-56],[8,-57]],w*2.4,.9,.2],[[[23,-46],[22,-57],[14,-62]],w*2.4,.9,.2]],T.dark);
  S(g,[[14,-33],[17,-26],[14,-20],[10.6,-17],[10,-9],[11,0,1],[6.4,0,1],[5,-9],[4,-17],[-10,-15.6],[-16,-17],[-18.6,-11],[-17,0,1],[-21.6,0,1],[-23.4,-10],[-25,-19],[-27,-28],[-25,-35.6],[-29,-41],[-25,-41.6],[-20,-37],[-4,-35.4],[8,-37],[13,-44],[17.6,-48],[14,-51.6],[20,-50.4],[25,-47],[32,-39],[31.6,-35.4],[27,-35],[20,-38]],tone,w);
  L(g,[[[[26.6,-35.4],[27,-31],[25,-27]],w*1.5,.9,.1],[[[28,-35],[29.4,-31],[28.6,-28]],w*1.1,.9,.1],[[[31.6,-37.4],[28,-37.6]],w*.7]]);dot(g,23.6,-43.6,w*.8,T.line);
  L(g,[[[[8,-35],[12,-28],[8,-20]],w*.8],[[[-12,-18],[-18,-24],[-19,-33]],w*.8],[[[-8,-32],[-6,-27]],w*.7],[[[-1,-32],[1,-27]],w*.7],[[[-5,-25],[-3,-20]],w*.7]],T.thin);
})}
/** The owl of the city, body from the side, eyes at you. 40 high. */
export function owl(g,x,y,s=1,{tone=T.slip,w=1.3/s,dir=1}={}){turn(g,x,y,s,dir,()=>{
  L(g,[[[[-1,-6],[-2,-1]],w*1.5,.9,.8],[[[4,-7],[4,-1]],w*1.5,.9,.8],[[[-5,-.4],[-2,-1.6],[1.6,-.2]],w,.7,.4],[[[1.6,-.4],[4,-1.6],[8,-.2]],w,.7,.4]]);
  S(g,[[9,-26],[9.6,-18],[6,-9.6],[0,-6.4],[-6,-7.4],[-16,-1.6],[-18.4,-3.6],[-14,-10],[-11.4,-18],[-8.6,-27],[-9.6,-34],[-5,-39.4],[2,-40.4],[9,-38.4],[12,-33],[11,-28]],tone,w);
  for(const e of [-3.4,6])(dot(g,e,-33,3.9,T.slip),ring(g,e,-33,3.9,w*.9,T.line),dot(g,e,-33,1.8,T.line));
  S(g,[[1.3,-32,1],[3,-30.6],[1.4,-26.8,1],[-.2,-30.6]],T.line,w*.3);
  L(g,[[[[-8,-26],[-2,-20],[-5,-12],[-14,-5]],w,.4,.3],[[[-6,-22],[-6.6,-15],[-12,-8]],w*.8,.4,.3]]);
  const D=[];for(const [a,b] of [[2,-22],[6,-21],[3.6,-18],[7,-16.6],[1.4,-14.4],[5,-13],[1.6,-10.4]])D.push([[[a,b],[a-.6,b+1.8]],w*.9,.8,.6]);L(g,D,T.thin);
})}
/** A dove on its feet, round in the breast. 34 long. */
export function dove(g,x,y,s=1,{dir=1,tone=T.slip,wing=T.grey,w=1.3/s}={}){turn(g,x,y,s,dir,()=>{
  L(g,[[[[0,-6],[-1,0]],w*1.2,.9,.8],[[[4,-6],[4,0]],w*1.2,.9,.8],[[[-3,0],[2,-.5]],w],[[[2,0],[7,-.5]],w]],T.red);
  S(g,[[-9,-13],[-21,-9.4,1],[-22.4,-6.6],[-21,-4.6,1],[-9,-7]],wing,w);L(g,[[[[-20,-7],[-11,-10]],w*.7]]);
  S(g,[[15.4,-22.6,1],[12.6,-23.6],[11,-26],[7.4,-27],[4,-24.6],[3.4,-20.4],[-1,-17.6],[-10,-13.6],[-10,-8],[-4,-5],[5,-5],[11,-9.4],[12.4,-15],[11,-19],[12.6,-21.6]],tone,w);
  S(g,[[4,-16.4],[-4,-15.6],[-15,-9],[-5,-7.4],[2,-9.4],[5.4,-13]],wing,w*.9);L(g,[[[[1,-13],[-4,-11],[-10,-9.4]],w*.7],[[[2,-11],[-2,-9.4],[-6,-8.6]],w*.7]]);
  L(g,[[[[3.4,-19.4],[7,-18.4],[11,-19]],w*1.3,.7,.7]],T.red);dot(g,9.4,-23.6,w*.9,T.line);
})}
// ---- letters, as the masons cut them ----
const GL={'Α':[[[0,1],[.5,0,1],[1,1]],[[.2,.66],[.82,.6]]],'Β':[[[0,0],[0,1]],[[0,0],[.8,.2],[0,.46,1],[.9,.72],[0,1]]],'Γ':[[[0,1],[0,0,1],[.8,0]]],'Δ':[[[0,1,1],[.5,0,1],[1,1,1],[0,1]]],'Ε':[[[0,0],[0,1]],[[0,0],[.75,0]],[[0,.5],[.7,.5]],[[0,1],[.75,1]]],'Η':[[[0,0],[0,1]],[[1,0],[1,1]],[[0,.5],[1,.5]]],'Θ':'o.','Κ':[[[0,0],[0,1]],[[.85,0],[0,.5,1],[.9,1]]],'Λ':[[[0,1],[.5,0,1],[1,1]]],'Μ':[[[0,1],[.06,0,1],[.5,.62,1],[.94,0,1],[1,1]]],'Ι':[[[.5,0],[.5,1]]],'Φ':[[[.5,-.12],[.5,1.12]],[[.5,.18],[.04,.5],[.5,.82],[.96,.5],[.5,.18]]],'Ν':[[[0,1],[.05,0,1],[.9,.86,1],[.95,0]]],'Ο':'o','Ρ':[[[0,0],[0,1]],[[0,0],[.8,.22],[0,.52]]],'Σ':[[[.9,0],[0,.12,1],[.6,.42,1],[0,.7,1],[.9,1]]],'Τ':[[[0,0],[1,0]],[[.5,0],[.5,1]]],'Υ':[[[0,0],[.5,.5,1],[1,0]],[[.5,.5],[.5,1]]],'Χ':[[[0,0],[1,1]],[[1,0],[0,1]]],'Ω':[[[0,1],[.3,.9],[.02,.4],[.5,0],[.98,.4],[.7,.9],[1,1]]]};
export function letters(g,text,x,y,h,{c=T.line,w=h*.16,gap=.62,wide=.72}={}){let a=x;for(const t of text){const q=GL[t];if(typeof q==='string'){ring(g,a+h*wide*.5,y+h*.5,h*wide*.48,w*.8,c,h*.44);if(q[1])dot(g,a+h*wide*.5,y+h*.5,w*.6,c)}else if(q)L(g,q.map(p=>[p.map(v=>[a+v[0]*h*wide,y+v[1]*h,v[2]]),w,.7,.6]),c);a+=h*(wide+gap*.5)}return a}
/** Writing too small to read: rows of short strokes. */
export function rows(g,x,y,w,n,dy,{c=T.thin,t=1.2,seed=1,mark=-1}={}){for(let r=0;r<n;r++){const l=[];let a=x,i=0;while(a<x+w-3){const q=Math.min(x+w-a,4+((seed*7+r*5+i*11)%7));l.push([[[a,y+r*dy],[a+q,y+r*dy-.3]],t,.8,.6]);a+=q+2.4;i++}L(g,l,r===mark?T.red:c)}}
/** Leaves on both sides of a twig from a to b. */
export function sprig(g,p,{n=5,l=9,c=T.leaf,fruit=0,w=1.4,line=T.line}={}){
  pen(g,p,w*1.3,T.dark,.9,.4);const at=t=>{const i=Math.min(p.length-2,Math.floor(t*(p.length-1))),u=t*(p.length-1)-i,a=p[i],b=p[i+1];return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,Math.atan2(b[1]-a[1],b[0]-a[0])]};
  for(let i=0;i<n;i++)for(const s of [-1,1]){const [x,y,q]=at(.1+.86*(i+(s>0?.4:0))/n),r=q+s*.72,L2=l*(1-.22*i/n);g.save();g.translate(x,y);g.rotate(r);S(g,[[0,0,1],[L2*.45,-L2*.19],[L2,0,1],[L2*.45,L2*.17]],c,w*.75,line);L(g,[[[[L2*.1,0],[L2*.75,0]],w*.5]],line);g.restore()}
  const [x,y,q]=at(1);g.save();g.translate(x,y);g.rotate(q);S(g,[[-1,0,1],[l*.4,-l*.17],[l*.9,0,1],[l*.4,l*.17]],c,w*.75,line);g.restore();
  for(let i=0;i<fruit;i++){const [a,b]=at(.2+.6*i/Math.max(1,fruit-1));L(g,[[[[a,b],[a+1,b+l*.4]],w*.6]]);g.save();g.translate(a+1,b+l*.62);S(g,[[0,-l*.27],[l*.19,0],[0,l*.27],[-l*.19,0]],i%2?T.wine:T.green,w*.75,line);g.restore()}
}
export {T,SLIP,C,shape,strokes,pen,dot,ring,trace,strap};
