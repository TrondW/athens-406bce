// People, as the vase painter draws them: in true profile, seven and a half
// heads high, always dressed. A figure is a handful of joints; the outline,
// the folds and the face follow from them, so that a rower rows and a man at
// a lever pushes. Units: 100 is his height, 0 the ground under him, forward
// is +x. A pose says where hip, hands and feet are ([x, height, turn]).
import {C,RED,trace,strokes,shape,dot,mix,at,clamp,noise,lay} from './brush.js';
const THIGH=24.5,SHIN=23.5,UPPER=16.5,FORE=14.5,TRUNK=30,PI=Math.PI;
const P=(hip,lean,near,far,fn,ff,more={})=>({hip,lean,bow:0,head:0,near,far,fn,ff,en:1,ef:1,...more});
/** The poses; blend() goes from one to another. */
export const poses={
  stand:P([0,50.6],.02,[5,45],[11,50],[4,0,0],[-7,0,0]),
  hug:P([0,50.4],.05,[8,62],[11,57],[4,0,0],[-7,0,0],{head:.14}),
  talk:P([0,50.4],.03,[21,68],[9,49],[6,0,0],[-8,0,.12]),
  give:P([1,49.6],.16,[27,58],[24,55],[12,0,0],[-11,0,.18]),
  walk:P([0,49.4],.05,[14,56],[17,60],[13,0,-.12],[-13,0,.42]),
  walk2:P([0,50.2],.05,[14,56],[17,60],[1,0,0],[-6,5,.5]),
  run:P([0,51],.20,[-13,62],[20,72],[21,5,-.2],[-22,12,.95],{en:1}),
  run2:P([0,49],.22,[15,66],[-12,62],[-8,0,.35],[9,12,.35]),
  carry:P([0,49.8],.07,[8,90],[17,62],[10,0,0],[-11,0,.35],{high:1,en:-1}),
  bear:P([0,49],-.06,[17,55],[18,51],[8,0,0],[-9,0,.1]),
  push:P([2,43],.62,[34,58],[36,64],[9,0,0],[-25,0,.42],{bow:.12,head:-.35}),
  heave:P([0,38],.34,[22,40],[24,36],[13,0,0],[-13,0,.3],{bow:.2,head:-.1}),
  haul:P([-2,44],-.34,[27,57],[33,60],[22,0,-.18],[-1,0,0],{head:.22}),
  haul2:P([2,45],.28,[33,58],[39,60],[18,0,0],[-9,0,.2],{head:-.1}),
  oarIn:P([0,27],.50,[34,48],[37,47],[27,7,-.5],[25,7,-.5],{head:-.25}),
  oarOut:P([0,27],-.30,[17,51],[20,50],[27,7,-.5],[25,7,-.5],{head:.12}),
  sit:P([0,27],.04,[17,40],[19,44],[21,0,0],[15,0,0]),
  squat:P([-4,17],.62,[13,16],[16,14],[7,0,.25],[-4,0,.3],{head:-.45}),
  kneel:P([0,26],.12,[17,44],[20,42],[15,0,0],[-22,0,1.25]),
  frog:P([-6,16],.72,[15,3],[19,3],[4,0,.35],[-6,0,.45],{head:-.62}),
  leap:P([0,66],.10,[16,104],[-15,100],[11,29,.75],[-13,26,.9],{high:1,en:-1,ef:-1,head:-.1}),
  lunge:P([4,45],.10,[33,80],[-24,76],[22,0,0],[-19,0,.35],{high:1,ef:-1,en:-1}),
  kick:P([-3,50],-.14,[27,82],[-23,70],[24,20,-.25],[-5,0,0],{ef:-1,en:-1}),
  aloft:P([0,50.4],.02,[15,104],[9,48],[7,0,0],[-7,0,.1],{high:1,en:-1,head:-.18}),
  prop:P([0,50],.03,[13,103],[15,104],[6,0,0],[-8,0,.12],{high:1,en:-1,ef:-1,head:-.2}),
  pipe:P([0,50.6],-.02,[17,80],[18,76],[5,0,0],[-6,0,0],{head:.04}),
  drink:P([0,50.4],-.05,[13,84],[14,80],[7,0,0],[-7,0,0],{head:-.12}),
  stamp:P([0,49.6],.04,[17,63],[14,58],[10,15,0],[-3,0,0]),
  clap:P([0,49.8],.05,[17,72],[18,73],[6,0,0],[-6,0,.1]),
  lie:P([0,8],1.42,[23,3],[34,5],[-46,1,1.3],[-44,2,1.2],{head:-.9,bow:-.1}),
  lean:P([0,49],.10,[12,62],[14,59],[4,0,0],[-9,0,.2],{head:.12}),
  slump:P([0,27],.40,[17,33],[20,31],[21,0,0],[15,0,0],{bow:.30,head:.42}),
  reach:P([0,48.6],.26,[33,52],[30,49],[14,0,0],[-13,0,.35],{head:.12}),
};
const lerp=(a,b,t)=>typeof a==='number'?a+(b-a)*t:a.map((v,i)=>v+((b[i]??0)-v)*t);
/** Running: q goes from 0 to 1 over two steps, left foot and right foot. */
export function stride(q,a='run',b='run2'){const A=poses[a],B=poses[b],swap=p=>({...p,near:p.far,far:p.near,fn:p.ff,ff:p.fn}),L=strides[a]??=[A,B,swap(A),swap(B)];q=(((q%1)+1)%1)*4;const i=Math.floor(q);return blend(L[i],L[(i+1)%4],q-i)}
const strides={};
export function blend(a,b,t){a=poses[a]??a;b=poses[b]??b;t=clamp(t);if(!t)return a;const o={...a,...b};for(const k in o)o[k]=k==='en'||k==='ef'||k==='high'?(t<.5?a[k]:b[k]):lerp(a[k]??0,b[k]??0,t);return o}
// ---- joints ----
function joint(a,b,l,m,bend){
  let x=b[0]-a[0],y=b[1]-a[1],d=Math.hypot(x,y)||.01;const far=(l+m)*.998;if(d>far){x*=far/d;y*=far/d;d=far}else if(d<Math.abs(l-m)+1)d=Math.abs(l-m)+1;
  const k=(l*l-m*m+d*d)/(2*d),h=Math.sqrt(Math.max(0,l*l-k*k)),D=Math.hypot(x,y)||1;x/=D;y/=D;return [[a[0]+x*k-bend*y*h,a[1]+y*k+bend*x*h],[a[0]+x*d,a[1]+y*d]];
}
// The outline of a limb with one joint: how thick in front and behind, at stations along both bones.
function limb(a,j,b,front,back){
  const u=[j[0]-a[0],j[1]-a[1]],v=[b[0]-j[0],b[1]-j[1]],lu=Math.hypot(...u)||1,lv=Math.hypot(...v)||1;u[0]/=lu;u[1]/=lu;v[0]/=lv;v[1]/=lv;
  const turn=Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]),half=Math.abs(Math.tan(clamp(turn,-2.6,2.6)/2));
  const side=(list,s)=>{const out=[],inner=turn*s<0;let mid=false;
    for(const [t,r] of list){const one=t<1,d=one?(1-t)*lu:(t-1)*lv;if(inner&&d<r*half*1.02&&Math.abs(turn)>.25){if(!mid){mid=true;const bx=u[1]+v[1],by=-u[0]-v[0],l=Math.hypot(bx,by)||1,q=Math.min(r*Math.hypot(1,half),r*1.9);out.push([j[0]+bx/l*q*s,j[1]+by/l*q*s])}continue}
      const w=clamp(.5+(one?-d:d)/7,0,1),dx=mix(u[0],v[0],w),dy=mix(u[1],v[1],w),l=Math.hypot(dx,dy)||1,o=one?a:j,e=one?u:v,m=one?t*lu:(t-1)*lv;out.push([o[0]+e[0]*m+dy/l*r*s,o[1]+e[1]*m-dx/l*r*s])}
    return out};
  return {front:side(front,1),back:side(back,-1),u,v,turn};
}
const LEG=[[[.02,7.2],[.3,7.3],[.65,5.8],[.88,4.5],[1,4.5],[1.1,3.9],[1.28,3.2],[1.55,2.7],[1.85,2.1]],[[.02,7.4],[.3,6.5],[.65,5.0],[.9,3.8],[1.08,3.6],[1.28,4.7],[1.5,4.3],[1.8,2.2]]];
const ARM=[[[.04,4.6],[.35,4.1],[.7,3.3],[.95,2.8],[1.12,3.1],[1.35,3.0],[1.7,2.0],[1.96,1.7]],[[.04,4.8],[.35,3.7],[.7,3.2],[1,2.9],[1.2,3.1],[1.4,2.8],[1.7,2.0],[1.96,1.8]]];
const thin=(l,f)=>l.map(([t,r])=>[t,r*f]);
const FOOT=[[2.7,-1.6],[4.6,.2],[8.2,1.3],[11.4,2.0],[12.6,2.9],[11.8,3.55],[7.6,3.5],[3.4,3.2],[0,3.55],[-2.8,3.5],[-3.7,2.0],[-2.7,-1.4]];
// ---- hands, in units of the figure, fingers forward ----
const HANDS={
  fist:{p:[[-.6,-1.9],[2,-2.5],[4.6,-2.1],[5.5,-.4],[5.1,1.6],[3.2,2.6],[1,2.3],[-.6,1.9]],l:[[[2.2,-1.4],[5.2,-1.2]],[[2.1,-.2],[5.5,0]],[[2.1,1.0],[5,1.2]],[[2.2,-2.2],[1.7,0],[2.1,2.2]]]},
  open:{p:[[-.6,-1.8],[2.2,-2.2],[3.2,-3.9],[4.3,-4.5],[4.4,-3.6],[4,-2],[7.4,-1.6],[9.8,-.9],[9.9,-.2],[8.6,.6],[6,1.4],[3,2.1],[-.6,1.8]],l:[[[4.4,-.9],[9.4,-.4]],[[4.4,.2],[8.6,.4]]]},
  flat:{p:[[-.6,-1.7],[3,-1.7],[7,-1.3],[10,-.5],[9.9,.3],[6.5,.9],[3,1.6],[-.6,1.7]],l:[[[4.2,-.4],[9.4,-.1]],[[3.6,.6],[7.4,.5]]]},
  point:{p:[[-.6,-1.8],[2.4,-2.3],[4.4,-2.2],[7.4,-2.0],[9.6,-1.5],[9.5,-.7],[5.4,-.6],[5.0,1.3],[3.2,2.4],[1,2.2],[-.6,1.8]],l:[[[2.4,.1],[5,.2]],[[2.3,1.1],[4.8,1.1]]]},
  cup:{p:[[-.6,-1.7],[1.8,-1.5],[3.6,-.6],[6.2,-1.2],[8.4,-3],[9.1,-2.7],[8.4,-.4],[6.4,1.6],[3.2,2.6],[-.6,1.8]],l:[[[4.4,.6],[7.6,-.7]]]},
};
const turned=(p,o,c,s)=>[o[0]+p[0]*c-p[1]*s,o[1]+p[0]*s+p[1]*c,p[2]];
/** A hand alone, near and large: the same drawing. s: pixels for one unit. */
export function handAt(g,x,y,s,kind,turn,{k=RED,dir=1}={}){g.save();g.translate(x,y);g.rotate(turn);g.scale(s*dir,s);const h=HANDS[kind],w=Math.max(.3,1/s);shape(g,h.p,k.body,k.line,w);strokes(g,h.l.map(p=>[p,w*.9,.5,.3]),k.line);g.restore()}
/** A large hand and its forearm coming in from outside the picture; the grip is at x,y, turn is where the fingers point. */
export function reachIn(g,x,y,s,kind,turn,{k=RED,flip=1,cloth=null,long=44}={}){
  g.save();g.translate(x,y);g.rotate(turn);g.scale(s,s*flip);g.translate(kind==='fist'?-2.6:0,0);const w=Math.max(.24,1.3/s),h=HANDS[kind];
  g.beginPath();trace(g,[[0,-1.8],[-5,-2.4],[-13,-3.8],[-24,-4.4],[-long,-5],[-long,5.4],[-24,4.8],[-13,4.0],[-5,2.4],[0,1.8]],false);g.fillStyle=k.body;g.fill();g.strokeStyle=k.line;g.lineWidth=w;g.lineJoin='round';g.stroke();
  g.beginPath();trace(g,h.p);g.fill();g.beginPath();trace(g,h.p,false);g.stroke();strokes(g,h.l.map(p=>[p,w*.9,.5,.3]),k.line);strokes(g,[[[[-5,-1],[-12,-1.6],[-20,-1.2]],w*.9],[[[-8,1.4],[-16,2.0],[-24,1.6]],w*.8]],k.thin);
  if(cloth){const e=[[-20,-6.4],[-21.6,-3],[-20.4,0],[-22,3],[-20.6,6.4]];shape(g,[...e,[-long,8.6],[-long,-8.2]],cloth,k.line,w);strokes(g,[[[[-21.4,-3],[-32,-3.6],[-long,-4]],w],[[[-20.6,.4],[-30,.4],[-long,.8]],w],[[[-22,3.4],[-34,4.4],[-long,4.6]],w]],k.line)}
  g.restore();
}
// ---- the figure ----
/** Draws a figure of height H with its feet at x,y. Returns where hands, head, mouth and shoulder came to be.
 *  dress: tunic | exomis | long | cloak | peplos | padded; head: youth | man | old | woman | boy; wears: cap, band, wreath, veil, frog, frogUp, blade, weed; mask: the actor's mask.
 *  by: [keep, name, every]: whoever moves is painted on a canvas of the work's own (Keep in brush.js), in every second frame; every 1: in each, because something lies in his hands.
 *  reach: {near, far} in the picture's own units; under(g): what is held, painted between body and near arm. */
export function figure(g,x,y,H,pose,o={}){
  const k=o.k??RED,dir=o.dir??1,s=H/100,q=typeof pose==='string'?poses[pose]:pose,J=joints(q,o,x,y,s,dir),out=p=>[x+p[0]*s*dir,y+p[1]*s];
  const body=g=>{g.save();g.translate(x,y);g.scale(s*dir,s);people(g,k,q,J,o,s,H);g.restore()},key=sign(J,o,k,H,dir);
  if(o.by&&globalThis.document?.createElement&&g.drawImage)own(g,o.by,x,y,s,dir,J,o,key,body);else
  // Whoever stands still is painted once and laid down, pixel on pixel; whoever moves is painted anew.
  if(key&&seen(key)){const [a,b,c,d]=room(J,o);
    const X=Math.round(x),Y=Math.round(y),w=(c-a)*s;g.save();g.translate(X,Y);lay(g,key,Math.floor(dir>0?a*s:-c*s),Math.floor(b*s),Math.ceil(w)+1,Math.ceil((d-b)*s)+1,g=>{g.translate(-x,-y);body(g);g.translate(x,y)});g.restore()}
  else body(g);
  return {near:out(J.hn),far:out(J.hf),head:out(J.crown),mouth:out(J.mouth),shoulder:out(J.sn),hip:out(J.hip),neck:out(J.neck),knee:out(J.kn),s};
}
/** How much room somebody takes, in his own units: left, top, right, bottom. */
function room(J,o){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of [J.hip,J.hn,J.hf,J.kn,J.kf,J.an,J.af,J.crown,J.sh]){a=Math.min(a,p[0]);c=Math.max(c,p[0]);b=Math.min(b,p[1]);d=Math.max(d,p[1])}a-=17;c+=17;b-=19;d+=8;if(o.wears){b-=6;a-=4}return [a,b,c,d]}
// Somebody who moves, on a canvas of his own (Keep in brush.js), pixel on pixel. The canvas only ever grows.
function own(g,[K,name,every=2],x,y,s,dir,J,o,key,body){
  const S=K.slot(name),m=g.getTransform?.();if(m?.a===undefined)return body(g);const z=Math.hypot(m.a,m.b)||1,flat=!m.b&&!m.c,px=flat?x*z+m.e:x*z,py=flat?y*z+m.f:y*z;
  if(S.at!==K.n&&(!S.c||(!key||key!==S.key||z!==S.z)&&(K.n%every===S.no%every))){
    const [a,b,c,d]=room(J,o),X=Math.floor(px+(dir>0?a:-c)*s*z)-1,Y=Math.floor(py+b*s*z)-1,W=Math.ceil((c-a)*s*z)+3,H=Math.ceil((d-b)*s*z)+3;
    if(!S.c){S.c=document.createElement('canvas');S.c.width=S.c.height=1;S.g=S.c.getContext?.('2d')}if(!S.g)return body(g);
    if(S.c.width<W||S.c.height<H){S.c.width=Math.max(S.c.width,Math.ceil(W/32)*32);S.c.height=Math.max(S.c.height,Math.ceil(H/32)*32)}
    const q=S.g;q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,S.c.width,S.c.height);q.setTransform(z,0,0,z,px-X-x*z,py-Y-y*z);body(q);Object.assign(S,{at:K.n,key,z,dx:px-X,dy:py-Y,W,H});
  }
  if(flat){g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(S.c,0,0,S.W,S.H,Math.round(px-S.dx),Math.round(py-S.dy),S.W,S.H);g.restore()}
  else g.drawImage(S.c,0,0,S.W,S.H,x-S.dx/z,y-S.dy/z,S.W/z,S.H/z);
}
const met=new Map();let ids=0;const named=new WeakMap();
function seen(key){const n=(met.get(key)??0)+1;met.delete(key);met.set(key,n);if(met.size>90)met.delete(met.keys().next().value);return n>2}
function sign(J,o,k,H,dir){
  if(!globalThis.document?.createElement)return '';let t=H.toFixed(1)+dir+(k.white?'w':'r');for(const n of ['hip','sh','hn','hf','en','ef','an','af','base'])t+=','+Math.round(J[n][0]*12)+','+Math.round(J[n][1]*12);t+=','+Math.round(J.tilt*60)+','+Math.round(J.rn*40)+','+Math.round(J.rf*40);
  for(const n in o){const v=o[n];if(v==null||n==='reach'||n==='dir'||n==='k'||n==='by')continue;if(typeof v==='function'){if(!v.still)return '';let i=named.get(v);if(!i)named.set(v,i=++ids);t+=n+i}else t+=n+(typeof v==='number'?Math.round(v*20):v)}return t;
}
function people(g,k,q,J,o,s,H){
  const w=Math.max(.62,.85/s),fine=H>95,cloth=o.cloth??k.cloth,D={g,k,w,fine,cloth,o,J,q},dress=o.dress??'tunic';D.body=o.skin??k.body;
  if(o.behind)o.behind(g,J);
  arm(D,J.sf,J.ef,J.hf,o.handF??'fist',q,true);if(o.between)o.between(g,J);
  leg(D,J.hip,J.kf,J.af,J.rf,true);leg(D,J.hip,J.kn,J.an,J.rn,false);
  trunk(D,dress);dresses[dress](D);
  if(o.under)o.under(g,J);
  const high=q.high||o.nearBehind;if(high)arm(D,J.sn,J.en,J.hn,o.handN??'fist',q,false);
  head(D);if(dress==='cloak')drape(D);
  if(!high)arm(D,J.sn,J.en,J.hn,o.handN??'fist',q,false);if(o.over)o.over(g,J);
}
const sole=f=>{const r=f[2]??0;return [f[0],-(f[1]+3.55*Math.cos(r)+(r>0?9.5*Math.sin(r):2.6*Math.sin(-r)))]};
function joints(q,o,x,y,s,dir){
  const lift=o.lift??0,hip=[q.hip[0],-q.hip[1]-lift],up=[Math.sin(q.lean),-Math.cos(q.lean)],a2=q.lean+(q.bow??0),u2=[Math.sin(a2),-Math.cos(a2)];
  const waist=[hip[0]+up[0]*TRUNK*.42,hip[1]+up[1]*TRUNK*.42],sh=[waist[0]+u2[0]*TRUNK*.58,waist[1]+u2[1]*TRUNK*.58],n=[u2[1],-u2[0]];
  // the chest is turned a little towards us
  const sn=[sh[0]+n[0]*1.6-u2[0]*1.2,sh[1]+n[1]*1.6-u2[1]*1.2],sf=[sh[0]-n[0]*2.6-u2[0]*.6,sh[1]-n[1]*2.6-u2[1]*.6],neck=[sh[0]+u2[0]*2.4-n[0]*.6,sh[1]+u2[1]*2.4-n[1]*.6];
  const local=p=>[(p[0]-x)/(s*dir),(p[1]-y)/s],r=o.reach??{},hn=r.near?local(r.near):[q.near[0],-q.near[1]-lift],hf=r.far?local(r.far):[q.far[0],-q.far[1]-lift];
  const [en,wn]=joint(sn,hn,UPPER,FORE,q.en??1),[ef,wf]=joint(sf,hf,UPPER,FORE,q.ef??1);
  const an=sole(q.fn),af=sole(q.ff);an[1]-=lift*(q.air?1:0);af[1]-=lift*(q.air?1:0);const [kn,An]=joint(hip,an,THIGH,SHIN,-1),[kf,Af]=joint([hip[0]+.8,hip[1]],af,THIGH,SHIN,-1);
  const t=a2*.55+(q.head??0)+(o.look??0),base=[neck[0]+u2[0]*3.2+.5,neck[1]+u2[1]*3.2],hs=.148*(o.big??1),c=Math.cos(t),S=Math.sin(t),put=(a,b)=>[base[0]+(a*c-b*S)*hs,base[1]+(a*S+b*c)*hs];
  return {hip,waist,sh,sn,sf,neck,en,ef,hn:wn,hf:wf,kn,kf,an:An,af:Af,rn:q.fn[2]??0,rf:q.ff[2]??0,up,u2,n,base,tilt:t,hs,crown:put(0,-56),mouth:put(46,-17),put,lean:q.lean};
}
function leg(D,hip,knee,ankle,turn,far){
  const {g,k,w,o,fine}=D,m=limb(hip,knee,ankle,LEG[0],LEG[1]),c=Math.cos(turn),s=Math.sin(turn),foot=FOOT.map(p=>turned(p,ankle,c,s)),tone=D.body;
  shape(g,[...m.front,...foot,...m.back.reverse()],tone,k.line,w*.9);
  if(!fine)return;const L=[],T=[],v=m.v,n=[v[1],-v[0]],K=(a,b)=>[knee[0]+v[0]*a+n[0]*b,knee[1]+v[1]*a+n[1]*b];
  L.push([[K(-2.4,3.2),K(-.4,1.2),K(2.2,3.0)],w*.7]);T.push([[K(5,-2.6),K(10,-1.6),K(15,-.9)],w*.7],[[K(3,1.6),K(10,1.4),K(18,.9)],w*.5]);
  const F=p=>turned(p,ankle,c,s);T.push([[F([-1,.2]),F([.6,-.6]),F([1.6,.6])],w*.8]);L.push([[F([10,1.9]),F([11,2.7]),F([12.2,2.9])],w*.55]);
  if(o.tights)for(const [a,r] of [[1.5,3],[3.4,3],[14,2.6],[16.5,2.2],[19,2]])T.push([[K(a,r),K(a+1,0),K(a,-r)],w*.7]);
  strokes(g,T,k.thin);strokes(g,L,k.line);
  if(o.shoes!==false){g.beginPath();trace(g,[F([-3.4,3.2]),F([0,3.7]),F([4,3.5]),F([8,3.8]),F([12.2,3.4])],false);g.strokeStyle=k.line;g.lineWidth=w*1.5;g.stroke();strokes(g,[[[F([4.2,3.4]),F([6.4,.7])],w*1.2,.8,.8],[[F([8.6,3.6]),F([8.9,1.5])],w*1.2,.8,.8],[[F([6.4,.7]),F([8.9,1.5])],w,.8,.8],[[F([-2.9,.8]),F([0,-.9]),F([3.6,-.6])],w*1.2,.8,.8]],k.line)}
}
function arm(D,sh,el,wr,kind,q,far){
  const {g,k,w,o,fine}=D,m=limb(sh,el,wr,ARM[0],ARM[1]),v=m.v,H=HANDS[kind]??HANDS.fist,tone=D.body,bent=far?o.wristF:o.wristN,a=Math.atan2(v[1],v[0])+(bent??0),c=Math.cos(a),s=Math.sin(a),flip=(far?o.flipF:o.flipN)?-1:1;
  const sleeve=o.dress==='padded'||o.sleeves,bare=o.dress==='exomis'&&!far,u=m.u,back=m.back.reverse(),cap=[sh[0]-u[0]*4.6,sh[1]-u[1]*4.6],all=[...m.front,...back,...(bare?[]:[cap])];
  g.beginPath();trace(g,all);g.fillStyle=tone;g.fill();g.beginPath();trace(g,bare?m.front:[cap,...m.front],false);trace(g,bare?back:[...back,cap],false);g.strokeStyle=k.line;g.lineWidth=w*.9;g.lineJoin='round';g.stroke();
  const hp=H.p.map(p=>turned([p[0],p[1]*flip],wr,c,s));g.beginPath();trace(g,hp);g.fill();g.lineWidth=w*.8;g.beginPath();trace(g,hp,false);g.stroke();
  if(!far&&SLEEVED.has(o.dress??'tunic')){const n=[u[1],-u[0]],q=(a,b)=>[sh[0]+u[0]*a+n[0]*b,sh[1]+u[1]*a+n[1]*b],hem=[q(8.4,5.9),q(9.6,3.4),q(8.7,1.2),q(9.9,-1.0),q(8.8,-3.4),q(9.4,-5.6)];
    shape(g,[q(-4.8,-1),q(-3.6,3.6),q(1,5.8),...hem,q(2,-5.4),q(-2.4,-4.8)],D.cloth,o.line??k.line,w*.9);strokes(g,[[[q(-4,1.4),q(2,2.8),q(9,3.0)],w*.8,.2,.5],[[q(-4.4,.2),q(3,.4),q(9.4,-.6)],w*.8,.2,.5],[[q(-3.4,-2),q(3,-2.4),q(8.6,-3)],w*.7,.2,.5]],o.line??k.line)}
  if(!fine)return;const n=[v[1],-v[0]],E=(a,b)=>[el[0]+v[0]*a+n[0]*b,el[1]+v[1]*a+n[1]*b],T=[[[E(3,-1.5),E(7,-.8),E(11,-.6)],w*.7]];
  if(sleeve)for(const a of [1,4,9,11.5])T.push([[E(a,2.4),E(a+.8,0),E(a,-2.4)],w*.7]);else T.push([[at(sh,el,.35),at(sh,el,.6),[mix(sh[0],el[0],.82)+n[0]*.6,mix(sh[1],el[1],.82)+n[1]*.6]],w*.7]);
  strokes(g,T,k.thin);strokes(g,[...H.l.map(l=>[l.map(p=>turned([p[0],p[1]*flip],wr,c,s)),w*.6,.6,.4]),...(Math.abs(m.turn)>.5?[[[E(.6,2.2),E(-.6,.8)],w*.7]]:[])],k.line);
}
const SLEEVED=new Set(['tunic','long','cloak','peplos']);
// Along the back: t from hip to shoulder, f in front (+) or behind (-) the spine.
const spine=(J,t,f)=>{const b=t<.42,o=b?J.hip:J.waist,d=b?J.up:J.u2,m=(b?t:t-.42)*TRUNK,w=clamp((t-.3)/.24),n=[mix(-J.up[1],-J.u2[1],w),mix(J.up[0],J.u2[0],w)];return [o[0]+d[0]*m+n[0]*f,o[1]+d[1]*m+n[1]*f]};
const FRONT=[[0,6.4],[.2,6.2],[.42,5.6],[.62,7.0],[.8,7.8],[.96,6.2],[1.06,3.6]],BACK=[[1.08,-3.4],[1.0,-5.6],[.82,-6.8],[.62,-6.2],[.42,-5.0],[.2,-6.4],[0,-8.2],[-.14,-7.4]];
function trunk(D){
  const {g,k,w,J,fine}=D;shape(g,[...FRONT,...BACK].map(([t,f])=>spine(J,t,f)),D.body,k.line,w*.9);
  // neck
  const a=spine(J,1.02,4.0),b=spine(J,1.02,-4.2),c=J.put(25,-1),d=J.put(-30,-24);shape(g,[a,at(a,c,.5),c,J.put(0,-30),d,[mix(b[0],d[0],.5)+.3,mix(b[1],d[1],.5)],b],D.body,k.line,w*.8);
  if(fine)strokes(g,[[[J.put(-8,-14),at(J.put(-8,-14),a,.6),spine(J,1.0,3)],w*.7]],k.thin);
}
// ---- clothes ----
// Folds come in twos and threes, not like the teeth of a comb.
const loose=(i,N,k=1)=>clamp((i+(noise(i,k)-.5)*1.1)/N,.03,.97);
const dirs=J=>{const f=(k,a)=>{const x=k[0]-J.hip[0],y=k[1]-J.hip[1],l=Math.hypot(x,y)||1;return [x/l,y/l]};const n=f(J.kn),a=f(J.kf),fn=Math.atan2(n[0],n[1])>=Math.atan2(a[0],a[1]);return {front:fn?n:a,back:fn?a:n,kf:fn?J.kn:J.kf,kb:fn?J.kf:J.kn}};
/** The short skirt of a tunic from the belt over both thighs, with its folds and the wavy hem. */
function skirt(D,L=18.5,{belt=.24,flare=1.6,fat=0,n=7}={}){
  const {g,J,k,w,o,fine}=D,d=dirs(J),sway=o.sway??0,off=(v,r)=>[v[1]*r,-v[0]*r],pt=(v,l,r,z=0)=>{const q=off(v,r);return [J.hip[0]+v[0]*l+q[0]+z,J.hip[1]+v[1]*l+q[1]]};
  const Wf=spine(J,belt,6.6+fat*.9),Wb=spine(J,belt,-6.2-fat*.5),F=pt(d.front,L,6.6+flare,sway*.7),B=pt(d.back,L,-6.4-flare,sway),mf=pt(d.front,L*.42,8.0+fat*.5),mb=pt(d.back,L*.30,-8.8-fat);
  const down=[(d.front[0]+d.back[0])/2,(d.front[1]+d.back[1])/2],dl=Math.hypot(...down)||1;down[0]/=dl;down[1]/=dl;const hem=[],N=n*2,sag=1.8+Math.abs(F[0]-B[0])*.05;
  for(let i=0;i<=N;i++){const t=i&&i<N?loose(i,N,3):i/N,p=at(F,B,t),b=Math.sin(t*PI)*sag+(i%2?-.5-.7*noise(i,5):.3+.6*noise(i,6));hem.push([p[0]+down[0]*b,p[1]+down[1]*b])}
  shape(g,[Wf,mf,...hem,mb,Wb,spine(J,belt+.04,0)],D.cloth,o.line??k.line,w*.9);
  const A=[],T=[];for(let i=1;i<N;i++){const t=loose(i,N,3),a=at(Wf,Wb,loose(i,N,4)),e=hem[i],c=at(mf,mb,t),half=i%2?0:.25+.4*noise(i,8),st=half?at(a,c,.8):a,main=[st,at(c,at(st,e,.5),half?.9:.35),[e[0]-down[0]*.3,e[1]-down[1]*.3]];(i%2?A:T).push([main,w*(i%2?.85:.7),i%2?.6:.2,.5])}
  if(fine)strokes(g,T,o.thin??k.thin);strokes(g,A,o.line??k.line);
  if(o.hem&&fine){const up=1.7;g.beginPath();trace(g,hem.map(p=>[p[0]-down[0]*up,p[1]-down[1]*up]),false);g.strokeStyle=o.line??k.line;g.lineWidth=w*1.8;g.stroke()}
  return {Wf,Wb,hem};
}
/** The upper part of a tunic, bloused over the belt. bare: the near shoulder free, as workmen wear it. */
function blouse(D,{belt=.24,bare=false,fat=0,sleeve=true}={}){
  const {g,J,k,w,o,fine}=D,S=(t,f)=>spine(J,t,f+(t<.6?Math.sign(f)*fat*Math.sin(clamp(t/.6)*PI*.8+.4):0)),line=o.line??k.line;
  const front=[S(1.05,3.6),S(.95,6.9),S(.8,8.4),S(.6,7.8),S(.42,7.4),S(.30,8.2),S(.21,7.4)],low=[S(.18,3),S(.17,-2),S(.21,-6.8)],back=[S(.30,-7.0),S(.42,-5.8),S(.62,-6.8)];
  const top=bare?[S(.74,-7.2),S(.64,-3),S(.68,1.4),S(.86,3.4),S(1.04,1.6)]:[S(.82,-7.4),S(1.0,-6.2),S(1.08,-3.6),S(1.0,.4)];
  shape(g,[...front,...low,...back,...top],D.cloth,line,w*.9);
  const A=[],T=[];
  if(bare){for(const [a,b,t] of [[[1.0,4.0],[.26,6.2],0],[[.95,3.4],[.23,3.8],0],[[.86,3.0],[.22,1.2],1],[[.72,1.6],[.21,-1.4],0],[[.66,-1.8],[.22,-3.8],1],[[.70,-5],[.25,-5.8],0]])(t?T:A).push([[S(...a),S((a[0]+b[0])/2,(a[1]+b[1])/2+.8),S(...b)],w*.8,.3,.4]);if(fine){A.push([[S(.86,6.6),S(.80,4.8),S(.80,3.6)],w*.7]);strokes(g,[[[S(.92,-1),S(.86,-3.4),S(.80,-4.6)],w*.7]],k.thin)}}
  else for(const [a,b,c,t] of [[[1.02,2.6],[.62,6.4],[.24,6.6],0],[[1.03,1.6],[.62,4.2],[.21,4.0],0],[[1.04,.6],[.62,2.4],[.20,2.2],1],[[1.05,-.6],[.62,.4],[.19,.2],0],[[1.05,-1.6],[.62,-2.0],[.19,-2.0],1],[[1.04,-2.6],[.62,-3.8],[.21,-4.2],0],[[1.0,-4.4],[.6,-5.4],[.24,-5.8],1]])(t?T:A).push([[S(...a),S(...b),S(...c)],w*.8,.3,.4]);
  if(fine)strokes(g,T,o.thin??k.thin);strokes(g,A,line);
  if(o.stripe){g.beginPath();trace(g,[S(1.02,-1.4),S(.62,.6),S(.2,1)],false);g.strokeStyle=o.stripe;g.lineWidth=2.6;g.stroke()}
}
/** From the belt to the ankles, straight folds beside each other, the knee showing through. */
function gown(D,{belt=.24,to=2.6,n=9,fat=0}={}){
  const {g,J,k,w,o,fine}=D,line=o.line??k.line,sway=o.sway??0,Wf=spine(J,belt,6.6+fat),Wb=spine(J,belt,-6.2),xs=[J.an[0],J.af[0]],lo=Math.min(-to,Math.max(J.an[1],J.af[1])+1.4),seat=J.kn[1]-J.hip[1]<14,fr=Math.max(...xs)+(seat?4.6:5.4),bk=Math.min(...xs)-5.2,d=dirs(J);
  const kneeF=[d.kf[0]+5.4,d.kf[1]-(seat?4.6:0)],mid=[Math.min(spine(J,-.02,-9.4)[0],mix(Wb[0],bk,.3)),spine(J,-.02,-9.4)[1]],F=[fr+sway*.5,lo],B=[bk+sway,lo],hem=[],N=n*2;
  for(let i=0;i<=N;i++){const t=i&&i<N?loose(i,N,3):i/N;hem.push([mix(F[0],B[0],t),lo+Math.sin(t*PI)*1.2+(i%2?-.4-.7*noise(i,5):.3+.6*noise(i,6))])}
  shape(g,[Wf,...(seat?[[J.hip[0]+7,J.hip[1]-7.6]]:[spine(J,-.02,7.8)]),kneeF,...(seat?[[kneeF[0]+.8,mix(kneeF[1],lo,.4)]]:[]),...hem,...(seat?[[J.hip[0]-2,J.hip[1]+9]]:[]),mid,Wb],D.cloth,line,w*.9);
  const A=[],T=[];
  if(seat){for(let i=1;i<N;i++){const t=i/N,a=at(Wf,Wb,t),e=hem[i],m=[mix(kneeF[0]-2,mid[0]+4,t),mix(kneeF[1]+3,J.hip[1]+7,t)];(i%2?A:T).push([i%2?[at(a,m,.2),m,e]:[at(m,e,.2),e],w*.8,.3,.5])}}
  else for(let i=1;i<N;i++){const t=loose(i,N,3),a=at(Wf,Wb,loose(i,N,4)),e=hem[i],m=[mix(kneeF[0]-1.6,mid[0]+3,t),mix(kneeF[1],mid[1]+12,t)],s=i%2?0:.2+.7*noise(i,8);(i%2?A:T).push([[at(a,m,s),at(m,at(a,e,.5),.5),e],w*(i%2?.85:.7),.4,.5])}
  if(fine)strokes(g,T,o.thin??k.thin);strokes(g,A,line);
  if(o.hem){g.beginPath();trace(g,hem.map(p=>[p[0],p[1]-2.4]),false);g.strokeStyle=line;g.lineWidth=w*2;g.stroke()}
}
/** The cloak over the tunic: a roll across the breast and long slanting folds. */
function cloak(D){
  const {g,J,k,w,o,fine}=D,line=o.line??k.line,c=o.over2??o.cloak??D.cloth,xs=[J.an[0],J.af[0]],seat=J.kn[1]-J.hip[1]<14,lo=Math.min(-13,Math.max(J.an[1],J.af[1])-8),S=(t,f)=>spine(J,t,f),d=dirs(J);
  const F=[Math.max(...xs)+(seat?6:6.6),lo+2],B=[Math.min(...xs)-6.2,lo-2.5],knee=[d.kf[0]+6.2,d.kf[1]-(seat?5:0)],hem=[];for(let i=0;i<=12;i++){const t=i/12,p=at(F,B,t);hem.push([p[0],p[1]+Math.sin(t*PI)*2.2+(i%2?-.7:.5)])}
  const butt=S(-.05,-10.2);shape(g,[S(1.04,3.4),S(.8,6.6),S(.5,9.4),S(.2,10),...(seat?[[J.hip[0]+8,J.hip[1]-8.4]]:[S(-.1,9.6)]),knee,...hem,...(seat?[[J.hip[0]-2,J.hip[1]+9]]:[]),butt,S(.3,-7.6),S(.58,-7.8),S(.52,-2),S(.62,2.4),S(.86,1.6)],c,line,w*.9);
  const A=[],T=[],hand=S(.42,8);for(let i=0;i<11;i++){const t=i/10,e=hem[1+Math.round(t*10)],a=at(hand,S(.36,-6.6),t),m=[mix(knee[0]-1,butt[0]+3,t),mix(knee[1]+2,butt[1]+10,t)];(i%2?T:A).push([[a,at(a,m,.55),at(m,e,.25),e],w*.85,.2,.4])}
  for(const [a,b,c2] of [[[.98,3.2],[.66,4.4],[.50,-1]],[[.9,4.6],[.58,6.2],[.42,-2]],[[.76,6],[.48,7.6],[.34,-3]]])A.push([[S(...a),S(...b),S(...c2),S(c2[0]+.03,-6.8)],w*.8,.4,.3]);
  if(fine)strokes(g,T,o.thin??k.thin);strokes(g,A,line);if(o.hem){g.beginPath();trace(g,hem.map(p=>[p[0],p[1]-2.2]),false);g.strokeStyle=line;g.lineWidth=w*2;g.stroke()}
}
// The end that falls from the far shoulder, with its zigzag edge.
function drape(D){
  const {g,J,k,w,o,fine}=D,line=o.line??k.line,c=o.cloak??D.cloth,S=(t,f)=>spine(J,t,f),a=S(1.05,1.2),b=S(.98,5.4),e=[b[0]+2.6+(o.sway??0)*.3,b[1]+27];
  const p=[a,b,at(b,e,.55),e,[e[0]-1.6,e[1]-3.4,1],[e[0]-2.4,e[1]+1.6,1],[e[0]-4,e[1]-3.6,1],[e[0]-5,e[1],1],[e[0]-6,e[1]-6],at(a,[e[0]-6,e[1]-6],.5)];shape(g,p,c,line,w*.9);
  strokes(g,[[[at(a,b,.7),at(at(a,b,.7),[e[0]-1.6,e[1]-3.4],.5),[e[0]-1.6,e[1]-3.4]],w*.8],[[at(a,b,.35),[e[0]-4,e[1]-3.6]],w*.8]],line);
}
const dresses={
  tunic(D){skirt(D);blouse(D);belt(D)},
  exomis(D){skirt(D,17.5);blouse(D,{bare:true});belt(D)},
  long(D){gown(D);blouse(D);belt(D)},
  cloak(D){gown(D,{to:4});blouse(D);cloak(D)},
  peplos(D){gown(D);over(D);},
  // the chorus: cushions before and behind, a tunic too short for them, everything a little too tight
  padded(D){const {g,J,k,w,fine}=D,S=(t,f)=>spine(J,t,f);skirt(D,12.5,{fat:6.5,flare:3.4,n:6});blouse(D,{fat:6.4});if(fine)strokes(g,[[[S(.34,11),S(.22,13),S(.10,12)],w*.7],[[S(.3,-10),S(.16,-13),S(.04,-13)],w*.7]],k.thin);belt(D,6)},
};
function belt(D,fat=0){const {g,J,k,w,o}=D;if(o.belt===false)return;const a=spine(J,.23,7.6+fat),b=spine(J,.23,-7-fat*.8);strokes(g,[[[a,spine(J,.185,0),b],w*1.6,.8,.8]],o.line??k.line)}
/** The fold that hangs over a woman's belt. */
function over(D){
  const {g,J,k,w,o,fine}=D,line=o.line??k.line,S=(t,f)=>spine(J,t,f),hem=[];for(let i=0;i<=12;i++){const t=i/12;hem.push(S(.02+Math.sin(t*PI)*-.05+(i%2?.025:-.02),mix(9.4,-9.6,t)))}
  shape(g,[S(1.06,3.4),S(.94,7.2),S(.78,9.2),S(.55,7.8),S(.3,8.2),...hem,S(.3,-7),S(.6,-6.8),S(.84,-7.4),S(1.02,-5.8),S(1.08,-3)],D.cloth,line,w*.9);
  const A=[],T=[];for(let i=1;i<12;i++){const t=i/12;(i%2?A:T).push([[S(1.02,mix(3,-3.6,t)),S(.6,mix(7.2,-6,t)),hem[i]],w*.8,.3,.5])}if(fine)strokes(g,T,o.thin??k.thin);strokes(g,A,line);
  if(o.hem){g.beginPath();trace(g,hem.map(p=>[p[0]-J.up[0]*-1.8,p[1]+J.up[1]*1.8]),false);g.strokeStyle=line;g.lineWidth=w*1.8;g.stroke()}
}
/** Somebody lying under his cloak, the head to the left (dir 1), the face up. */
export function lying(g,x,y,H,o={}){
  const d=o.dir??1,X=Math.round(x),Y=Math.round(y);g.save();g.translate(X,Y);lay(g,'lies'+[H.toFixed(1),d,o.head,o.cloth,o.cloak,o.wears,o.big].join(),-H*.62,-H*.36,H*1.24,H*.38,g=>lies(g,0,0,H,o));g.restore();
}
function lies(g,x,y,H,o){
  const k=o.k??RED,s=H/100,w=Math.max(.62,.85/s),cloth=o.cloak??o.cloth??k.cloth;g.save();g.translate(x,y);g.scale(s*(o.dir??1),s);
  shape(g,[[-52,-1],[-51,-4.5],[-30,-5.5],[0,-3],[50,-3],[52,0]],k.white?'#d9c49a':k.body,k.line,w*.9);strokes(g,[-44,-36,-20,-4,12,28,42].map(a=>[[[a,-.6],[a+2,-3]],w*.7]),k.thin);
  shape(g,[[-49,-5],[-50,-9.5],[-42,-11.5],[-33,-9],[-31,-5]],k.white?'#f3e6c8':k.body,k.line,w*.8);
  head({g,k,w,fine:H>95,o,body:k.body,J:{base:[-31.5,-11.6],tilt:-1.42,hs:.148*(o.big??1)}});
  const top=[[-30,-6],[-29.5,-13],[-24,-17],[-14,-15.4],[-2,-14],[8,-16.6],[20,-19.4],[27,-15],[36,-10.6],[44,-12.6],[48.6,-13],[50,-3]];shape(g,[...top,[20,-2.6],[-10,-2.6]],cloth,o.line??k.line,w*.9);
  strokes(g,[[[[-27,-14],[-14,-9],[2,-8],[20,-17]],w*.9,.2,.3],[[[-28,-9],[-10,-5],[12,-6],[25,-13]],w*.9,.2,.3],[[[24,-16],[30,-9],[44,-6]],w*.9,.2,.3],[[[47,-12],[40,-8],[34,-3.4]],w*.8,.2,.3]],o.line??k.line);strokes(g,[[[[-22,-15],[-8,-11],[10,-11]],w*.7],[[[14,-12],[22,-8],[32,-4]],w*.7]],o.thin??k.thin);g.restore();
}
// ---- the head ----
// Its own units: 100 from chin to crown, looking to +x, 0,0 where jaw and neck meet.
const SKIN=[[20,-92],[31,-81],[37.5,-68],[41,-57],[45,-49],[50.5,-39],[56,-32],[56.2,-28.6],[52.5,-26.6],[46.4,-26.4,1],[45,-23.4],[49,-19.6],[47.8,-16.8],[43.6,-16,1],[47.4,-13.8],[46.6,-10],[42.4,-7.6],[44,-2.6],[40.6,3],[32,5],[20,1.4],[6,-6],[-3,-17],[-8,-40],[0,-72]];
const HAIR=[[29,-86],[18,-101],[-4,-107],[-28,-99],[-44,-81],[-49,-58],[-45,-38],[-36,-22],[-25,-15],[-15,-22],[-11,-34],[-12,-50],[-5,-62],[5,-60],[9,-43],[13,-46],[14,-62],[20,-74],[27,-79]];
const UPDO=[[29,-86],[16,-101],[-6,-106],[-28,-99],[-41,-84],[-52,-82],[-64,-70],[-65,-54],[-55,-43],[-43,-44],[-34,-34],[-24,-26],[-15,-33],[-8,-46],[2,-52],[9,-57],[14,-66],[20,-74],[27,-79]];
const THIN=[[14,-101],[0,-105],[-24,-99],[-42,-80],[-48,-58],[-44,-38],[-35,-22],[-24,-16],[-15,-22],[-11,-34],[-12,-50],[-6,-62],[4,-60],[8,-44],[11,-48],[11,-62],[8,-76],[9,-90]];
const BEARD=[[8,-52],[14,-37],[24,-28],[37,-26.5],[47,-24.5],[50.5,-20.6],[46,-17.8],[38,-16.4,1],[41,-9],[46,-6],[50,4],[49,17],[41,27],[28,29],[14,20],[2,6],[-7,-10],[-11,-28],[-6,-44]];
function locks(p,from,to,n,len,turn,w){const out=[];for(let i=0;i<n;i++){const t=from+(to-from)*(i+.5)/n,j=Math.floor(t),a=p[j%p.length],b=p[(j+1)%p.length],m=at(a,b,t-j),l=len*(.7+.6*((i*7)%5)/5),q=turn+((i*3)%4-1.5)*.16;out.push([[m,[m[0]+Math.cos(q)*l*.5+1.5,m[1]+Math.sin(q)*l*.5],[m[0]+Math.cos(q+.5)*l,m[1]+Math.sin(q+.5)*l]],w,.9,.1])}return out}
function head(D){
  const {g,J,k,w,o,fine}=D,kind=o.head??'man',wears=o.wears,old=kind==='old',grey='#efe0c4';
  g.save();g.translate(...J.base);g.rotate(J.tilt);g.scale(J.hs,J.hs);const W=Math.max(3.4,w/J.hs*.85),min=.55*w/J.hs,rim=k.rim,hair=o.hair??(old?(k.white?'#e9dfca':grey):k.hair),skin=D.body;
  if(wears==='frog'){mask(g,k,W,fine);g.restore();return}
  const p=kind==='woman'?UPDO:old?THIN:HAIR,cover=wears==='cap'||wears==='veil';
  shape(g,SKIN,skin,k.line,W*.9);
  const mass=(q,c)=>{g.beginPath();trace(g,q);g.strokeStyle=rim;g.lineWidth=k.white?W*.9:W*1.9;g.lineJoin='round';g.stroke();g.fillStyle=c;g.fill()};
  if(!cover||wears==='cap'){mass(p,hair);
    if(fine){const c=old?k.thin:hair;strokes(g,[...locks(p,kind==='woman'?16:old?14.4:16,kind==='woman'?18.6:old?16.6:18.8,kind==='woman'?4:5,7,kind==='woman'?.7:.8,3.2),...(kind==='woman'?[]:locks(p,old?7.4:6.6,old?10:9,5,8,1.3,3.4))],c);
      const inner=old?k.thin:k.white?C.brown:'#5a3018',wave=[];for(let i=0;i<6;i++){const a=-2.5+i*.44,r=38;wave.push([[[-6+Math.cos(a)*8,-66+Math.sin(a)*8],[-6+Math.cos(a+.12)*r*.6,-64+Math.sin(a+.12)*r*.6],[-6+Math.cos(a)*r,-64+Math.sin(a)*r]],2,.3,.3])}strokes(g,wave,inner)}
    if(kind==='woman'){g.beginPath();trace(g,[[27,-84],[8,-84],[-14,-72],[-36,-52],[-46,-46]],false);g.strokeStyle=k.white?C.red:k.cloth;g.lineWidth=5;g.stroke();g.beginPath();trace(g,[[-42,-84],[-46,-66],[-40,-46]],false);g.stroke()}}
  if(kind==='man'||old){mass(BEARD,hair);strokes(g,locks(BEARD,9.4,15.5,fine?8:4,10,old?1.2:1.0,4),hair);if(old&&fine)strokes(g,[[[[14,-30],[22,-10],[26,14]],2.2],[[[26,-24],[34,-6],[38,16]],2.2],[[[4,-26],[10,-8],[16,10]],2.2]],k.thin);shape(g,[[41,-15.6,1],[46.6,-13.8],[45.6,-10.4],[40,-11.6]],skin)}
  // ear
  shape(g,[[2,-57],[-4,-63],[-12,-58],[-11,-46],[-6,-36],[-1,-39],[1,-48]],skin,k.line,W*.55);if(fine)strokes(g,[[[[-1,-55],[-7,-56],[-7,-47],[-3,-42]],2.4]],k.line);
  // eye, brow, nose, mouth: the eye seen from the side, wide open
  const e=Math.max(1,min/2.2),shut=o.shut,L=[];
  if(shut)L.push([[[19,-53],[27,-49],[36,-51.5]],3.2*e,.4,.4]);else{shape(g,[[19,-51.5],[26,-57.5],[34,-57],[37.4,-52.6],[34,-49],[26,-48.4]],k.white?'#fbf5e6':C.lit);dot(g,32,-53,4*Math.min(1.25,e),k.line);L.push([[[17,-51],[25,-58.4],[33.5,-58],[38.4,-52.6]],3.4*e,.5,.6]);if(fine)L.push([[[20,-50.6],[27,-47.6],[35.4,-49]],1.8*e,.4,.4],[[[19,-59],[27,-64.6],[36,-62]],1.6*e])}
  L.push([[[14,-66],[24,-73.5],[38.5,-68]],3*e,.5,.4],[[[45.6,-16.8],[40,-16.2],[35,-14.6]],2.6*e,.8,.3]);if(fine)L.push([[[46,-30.6],[49,-32.6],[51.6,-29.4]],2*e,.5,.5],[[[44,-26.8],[42,-31.4],[45,-35]],1.6*e,.6,.2]);
  if(o.sings)shape(g,[[38,-17],[46,-19],[48.5,-15],[45,-8],[39,-10]],k.line);
  strokes(g,L,k.line);if(fine&&old)strokes(g,[[[[24,-80],[32,-76]],2],[[[27,-86],[34,-81]],2],[[[14,-48],[10,-44],[9,-38]],2]],k.thin);
  if(kind==='woman'&&fine)dot(g,-4,-31,3,k.white?C.gold:C.white);
  // what he has on his head
  const cloth=o.capCloth??k.cloth;
  if(wears==='cap'){const q=[[33,-80],[30,-98],[14,-128],[2,-137],[-8,-131],[-32,-104],[-46,-76],[-48,-60],[-28,-68],[4,-76]];shape(g,q,cloth,k.line,W*.8);if(!k.white){g.beginPath();trace(g,q);g.strokeStyle=k.rim;g.lineWidth=1.2;g.stroke()}strokes(g,[[[[2,-132],[16,-104],[24,-84]],3],[[[0,-132],[-2,-104],[-6,-78]],3],[[[-3,-130],[-24,-102],[-36,-74]],3]],k.line)}
  if(wears==='band'){g.beginPath();trace(g,[[32,-79],[8,-86],[-18,-82],[-46,-66]],false);g.strokeStyle=o.band??C.white;g.lineWidth=7;g.lineCap='round';g.stroke();strokes(g,[[[[-46,-66],[-58,-54],[-60,-38]],4],[[[-46,-66],[-52,-50],[-50,-34]],4]],o.band??C.white)}
  if(wears==='wreath')for(let i=0;i<8;i++){const t=i/7,a=mix(-.35,-2.75,t),x=-6+Math.cos(a)*44,y=-64+Math.sin(a)*40;dot(g,x,y,8.5,o.band??(k.white?'#7d8a5a':C.white),3.4,a+1.1+(i%2?.9:-.2))}
  if(wears==='veil'){const q=[[32,-84],[22,-104],[-4,-112],[-34,-100],[-54,-72],[-58,-34],[-50,10],[-34,34],[-14,30],[-16,0],[-12,-34],[-4,-58],[12,-72]];shape(g,q,o.cloak??cloth,k.line,W*.9);strokes(g,[[[[18,-90],[-10,-88],[-32,-62],[-40,-20],[-38,18]],3.2],[[[8,-80],[-16,-68],[-26,-30],[-26,20]],2.6]],k.line)}
  if(o.mask){const M=[[14,-90],[36,-84],[48,-70],[52,-56],[58,-44],[55,-38],[53,-30],[60,-22],[56,-6],[46,8],[24,13],[4,4],[-6,-20],[-10,-52],[-2,-78]];if(!k.white){g.beginPath();trace(g,M);g.strokeStyle=k.rim;g.lineWidth=W*1.6;g.stroke()}shape(g,M,k.white?'#f8efda':C.pale,k.line,W*.9);shape(g,[[22,-60],[32,-66],[43,-61],[44,-53],[32,-49]],'#fffaf0',k.line,W*.6);dot(g,36,-57,4.6,k.line);strokes(g,[[[[14,-70],[28,-84],[46,-74]],6,.5,.6],[[[12,-34],[18,-14],[30,2]],3.4]],k.line);shape(g,[[34,-24],[50,-29],[60,-20],[54,-6],[40,-4],[32,-12]],k.line,k.line,W*.5);strokes(g,[[[[10,-80],[2,-62],[0,-40]],3]],k.thin)}
  if(wears==='blade'){const q=[[-16,-88],[-20,-118],[-32,-160],[-30,-206],[-8,-236],[14,-206],[18,-160],[8,-118],[6,-90]];shape(g,q,o.band??C.pale,k.line,W);if(!k.white){g.beginPath();trace(g,q);g.strokeStyle=k.rim;g.lineWidth=1.2;g.stroke()}strokes(g,[[[[-6,-92],[-8,-150],[-8,-222]],4]],k.line);g.beginPath();trace(g,[[32,-79],[8,-86],[-18,-82],[-46,-66]],false);g.strokeStyle=C.pale;g.lineWidth=6;g.stroke()}
  if(wears==='weed')for(let i=0;i<13;i++){const t=i/12,a=mix(-.1,-3.1,t),x=-6+Math.cos(a)*42,y=-62+Math.sin(a)*42,r=a+(i%2?.5:-.5);shape(g,[[x,y],[x+Math.cos(r+.35)*18,y+Math.sin(r+.35)*18],[x+Math.cos(r)*36,y+Math.sin(r)*36],[x+Math.cos(r-.35)*18,y+Math.sin(r-.35)*18]],k.white?'#7d8a5a':'#93a06a',k.line,W*.6)}
  if(wears==='frogUp'){g.save();g.translate(-22,-70);g.rotate(-.95);g.scale(.96,.96);mask(g,k,W,fine,true);g.restore()}
  g.restore();
}
/** The mask of the frogs: stiffened linen, painted, with heavy lids, and a mouth one can sing through. */
function mask(g,k,W,fine,up=false){
  const skin=k.white?'#c6c48f':C.clay,face=[[-26,20],[-44,-4],[-52,-36],[-42,-66],[-18,-82],[12,-85],[38,-78],[62,-64],[80,-50],[88,-39],[86,-31],[81,-26],[83,-17],[72,-3],[48,10],[18,17],[-4,24]];
  const eye=(x,y,r)=>{g.beginPath();g.ellipse(x,y,r*1.12,r,0,0,7);g.strokeStyle=k.rim;g.lineWidth=W*2;g.stroke();g.fillStyle=k.white?'#fbf5e6':C.pale;g.fill();dot(g,x+r*.30,y+r*.16,r*.62,k.line,r*.34);g.beginPath();g.ellipse(x,y,r*1.12,r,0,Math.PI*.98,Math.PI*2.04);g.closePath();g.fillStyle=skin;g.fill();g.beginPath();g.ellipse(x,y,r*1.12,r,0,0,7);g.strokeStyle=k.line;g.lineWidth=W*.85;g.stroke();strokes(g,[[[[x-r*1.1,y+r*.02],[x,y-r*.10],[x+r*1.1,y+r*.05]],W*1.5,.7,.6]],k.line)};
  eye(27,-84,13);if(!k.white){g.beginPath();trace(g,face);g.strokeStyle=k.rim;g.lineWidth=2;g.stroke()}shape(g,face,skin,k.line,W);
  shape(g,[[84,-28],[56,-36],[20,-36],[-16,-42],[-4,-27],[28,-11],[62,-9]],k.line);
  // the man behind it, in the open mouth
  if(!up){g.save();g.beginPath();trace(g,[[80,-27],[54,-34],[20,-34],[-6,-37],[4,-26],[30,-13],[60,-11]]);g.clip();shape(g,[[16,-38],[50,-38],[56,-28],[49,-26],[52,-22],[46,-19.5,1],[51,-15],[46,-6],[14,-6]],k.body,k.line,W*.5);strokes(g,[[[[48,-19.5],[36,-18]],3]],k.line);g.restore()}
  eye(-6,-83,16);
  if(fine){strokes(g,[[[[-16,-42],[-25,-46],[-28,-38]],3],[[[76,-46],[79,-50]],3.4,.8,.8],[[[-34,-52],[-42,-28],[-34,2]],2.6],[[[-14,15],[14,10],[46,3],[68,-7]],2.4]],k.line);
    for(const [x,y,r] of [[-26,-60,4],[-33,-36,3.4],[-10,-56,3.2],[16,-62,3.8],[42,-58,3.2],[62,-48,2.6],[-22,-14,3.2],[2,-6,2.8],[30,2,2.6],[-2,8,2.4]]){dot(g,x,y,r,k.thin);dot(g,x-.6,y-.6,r*.4,skin)}}
}
