// What he has on his feet: laid on the skin of the feet he really has, strap by strap, when the piece is made. Whoever changes
// the feet (hero-skin.js) changes nothing here: the straps find the new skin by themselves.
//
//   await footwear(ctx, map, make) → {mesh, sole}    make: the numbers of life/wear/catalogue.js, kind 'sandal' | 'laced' | 'boot'
//   mesh.userData.sole   metres of leather between his skin and the ground (the body is lifted by .0095: hero.js)
//   mesh.userData.bend() lays the fore part of each sole under the toes as the pose has them now (follow() does it by itself)
// Skin: every skinned mesh under root with userData.foot, else his own body (hero-body), else ctx.body. It is read at rest.
// Every point of the straps follows the skin right under it. The sole bends in one line at the ball of the foot, on a bone of its
//   own: upwards with the toes, never down away from them. The skin is modelled with its toes off the ground, as in a shoe with a
//   turned-up tip; how far is measured here, and easeToes() lets them down on the sole by that much.
// f-laced, after the owner's picture: sole of two layers sewn together, toe band, two bands over the instep, a pair from the
//   heel, middle strap with a thong drawn through it, tongue up the shin, a quarter on each side from the sole to the tendon and the round heel bare, laces over the tongue and
//   round behind, bow at the outer front. Attic: laces to the calf, bow in front, X of side straps, nails. Ours: the wide tongue.
// f-boots: one soft hide, laced in front over a tongue, the top turned down in flaps, as riders on Attic pots have it.
// f-plain: one sole, toe thong, two straps, a thong round the heel, tied. Older than some of his friends; mended once.
import * as T from 'three';
import {Shell,Chart,Leather,leather,level,watched,SKIN,LAID} from './hero-leather.js';

const V=T.Vector3,PI=Math.PI,ramp=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
export const LIFT=.0095;  // hero.js holds his skin so high above the ground, for a sole of this thickness

/**
 * The faces of a skin as it is drawn from near. hero-skin.js keeps its lighter meshes in the same list, one after the other; a shoe
 * must not hang on those. In one skin every edge is there once in each direction: where one comes again the next mesh begins.
 */
export function finest(g){
  const I=g.index?.array??Uint32Array.from({length:g.attributes.position.count},(_,i)=>i);if(!g.userData.rest)return I;
  const seen=new Set(),n=g.attributes.position.count;for(let i=0;i<I.length;i+=3)for(let k=0;k<3;k++){const e=I[i+k]*n+I[i+(k+1)%3];if(seen.has(e))return I.subarray(0,i);seen.add(e)}
  return I;
}
/** One foot: its skin, its own axes (a along it from the ankle to the toes, b to the outside, y up) and the charts to lay straps by. */
export function footOf(ctx,side){
  const {pose,root,body}=ctx,sign=side==='L'?1:-1,A=pose.list[pose.at[side+'_Foot']].P0,B=pose.list[pose.at[side+'_Toe0']].P0,K=pose.list[pose.at[side+'_Calf']].P0;
  const f=new V(B.x-A.x,0,B.z-A.z);const ball=f.length();f.normalize();const s=new V(f.z,0,-f.x).multiplyScalar(sign),y=new V(0,1,0);
  // The skin of his feet: meshes marked userData.foot, or his own body by its name, or the man of the people kit. The shoe hangs on
  // the joints that this skin hangs on, those between the joints of the kit too, or a strap would leave the skin where it bends.
  const shell=new Shell(),skins=[],whole=m=>m?.isSkinnedMesh&&m.geometry.attributes.position?.count>0;
  root.traverse(m=>{if(whole(m)&&m.userData.foot)skins.push(m)});if(!skins.length)root.traverse(m=>{if(whole(m)&&m!==body&&m.name==='hero-body')skins[0]=m});if(!skins.length)skins.push(body);
  const {skeleton}=skins[0],names=new Map(skeleton.bones.map((b,i)=>[b.name,i]));
  const from=[];
  for(const m of skins){
    // `rest`: a skin that is pressed in under his shoes says how it is without them.
    const g=m.geometry,rest=g.userData.rest,p=rest?new T.BufferAttribute(rest,3):g.attributes.position,q=new Float32Array(p.count*3),x=new V(),base=from.length;
    // Points of a mesh bound elsewhere are brought into the space of root by its own bind matrix.
    const own=m===body||!m.bindMatrix?null:m.bindMatrix;
    for(let i=0;i<p.count;i++){x.fromBufferAttribute(p,i);if(own)x.applyMatrix4(own);q[3*i]=x.x;q[3*i+1]=x.y;q[3*i+2]=x.z}
    const si=g.attributes.skinIndex,sw=g.attributes.skinWeight,index=finest(g),to=m.skeleton.bones.map(b=>names.get(b.name)??0);
    const inside=i=>q[3*i]*sign>.005&&q[3*i+1]<.40;
    const first=shell.ref.length;shell.add(q,index,SKIN,(a,b,c)=>inside(a)&&inside(b)&&inside(c));
    for(let i=first;i<shell.ref.length;i++)shell.ref[i]+=base;
    for(let i=0;i<p.count;i++){const l=[];if(inside(i))for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(w>.001)l.push([to[si.getComponent(i,k)],w])}from.push(l)}
  }
  const foot=names.get(`Bip01_${side}_Foot`)??skeleton.bones.findIndex(b=>b.name.endsWith(side+'_Foot')),toe=skeleton.bones.findIndex(b=>b.name.endsWith(side+'_Toe0'));
  const at=(a,b,h,out=new V())=>out.copy(A).setY(0).addScaledVector(f,a).addScaledVector(s,b).addScaledVector(y,h),to=(p,out=[0,0,0])=>{const x=p.x-A.x,z=p.z-A.z;out[0]=x*f.x+z*f.z;out[1]=x*s.x+z*s.z;out[2]=p.y;return out};
  // The sole and what is sewn to it bend round the joint of the toes, and as softly there as the skin over it: that is asked how much
  // of it goes with the toes, centimetre by centimetre.
  const share=Array.from({length:14},()=>[0,0]),at_=[0,0,0];{const x=new V();for(let i=0;i<shell.ref.length;i++){if(shell.p[3*i+1]>.013)continue;to(x.fromArray(shell.p,3*i),at_);const k=Math.round((at_[0]-ball)/.01)+5,c=share[k];if(!c)continue;c[0]+=from[shell.ref[i]].reduce((n,[b,w])=>b===toe?n+w:n,0);c[1]++}}
  const soft=share.map(([w,n],k)=>n>3?w/n:ramp(k,1,9));for(let k=1;k<soft.length;k++)soft[k]=Math.max(soft[k-1],soft[k]);soft[0]=0;
  const bend=a=>{const k=clamp_((a-ball)/.01+5,0,soft.length-1.001),i=Math.floor(k);return mix(soft[i],soft[i+1],k-i)},tip=202+(sign>0?0:1),soleWeights=a=>{const w=bend(a);return [[foot,1-w],[tip,w]]};
  const under=(p,hit)=>{
    if(!hit)return soleWeights(to(p)[0]);
    const r=3*hit.tri,w=new Map(),l=[1-hit.u-hit.v,hit.u,hit.v];for(let k=0;k<3;k++)for(const [b,x] of from[shell.ref[r+k]]??[])w.set(b,(w.get(b)??0)+x*Math.max(0,l[k]));
    return w.size?[...w]:soleWeights(to(p)[0]);
  };
  // Charts. foot: u=a, w round the length of the foot, 0 on top; leg: u=height, 0 in front; front: up the instep and the shin.
  const knee=to(K),axis=h=>[mix(0,knee[0],Math.max(0,h-.10)/(K.y-.10))-.004+.012*ramp(h,.12,.06),mix(0,knee[1],Math.max(0,h-.10)/(K.y-.10))];
  const footline=[[-.09,-.045,.040],[-.04,-.035,.040],[.0,.0,.045],[.05,.045,.030],[.10,.10,.018],[.15,.15,.012],[.21,.19,.008]].map(([u,a,h])=>[u,at(a,(u>.05?-.006:0),h),y]);
  const leg=[0,.03,.06,.10,.16,.22,.30,.40].map(h=>[h,at(...axis(h),h),f]);
  const diag=(a,h,up,on)=>[at(a,0,h),new V().addScaledVector(y,up).addScaledVector(f,on).normalize()];
  const front=[[0,...diag(.165,.004,1,.1)],[.045,...diag(.12,.010,1,.12)],[.09,...diag(.078,.018,1,.30)],[.125,...diag(.050,.030,1,.55)],[.155,...diag(.022,.055,.8,.8)],[.185,...diag(.004,.090,.35,1)],[.215,...diag(axis(.125)[0],.125,.08,1)],[.25,...diag(axis(.16)[0],.16,0,1)],[.32,...diag(axis(.23)[0],.23,0,1)],[.39,...diag(axis(.30)[0],.30,0,1)]];
  // Round the heel, from the sole on the outside to the sole on the inside: w is up and down.
  const cup=[[0,.036,.022,.10,1,-.95],[.12,.030,.026,.0,1,-.18],[.25,.008,.036,-.40,1,.10],[.39,-.014,.040,-1,.55,.06],[.5,-.018,.041,-1,0,.04]],round=[...cup,...cup.slice(0,4).reverse().map(([t,a,h,x,b,z])=>[1-t,a,h,x,-b,z])].map(([t,a,h,x,b,z])=>{const d=new V().addScaledVector(f,x).addScaledVector(s,b).addScaledVector(y,z).normalize();return [t,at(a,0,h),d,y.clone().addScaledVector(d,-d.y).normalize()]});
  return {side,sign,skeleton,bow:200+(sign>0?0:1),droop:droop(shell,to,ball,B.y,bend),shell,weigh:under,soleWeights,bend,ball,at,to,f,s,y,foot,toe,charts:{foot:new Chart(footline,s),leg:new Chart(leg,s),front:new Chart(front,s),cup:new Chart(round)}};
}

/** How far the toes have to turn down at their joint until the first of their pads lies on the sole: 0 for a foot that stands on them. */
function droop(shell,to,ball,high,share){
  const p=shell.p,x=new V(),q=[0,0,0],l=[];for(let i=0;i<p.length;i+=3){if(p[i+1]>.030)continue;to(x.set(p[i],p[i+1],p[i+2]),q);const a=q[0]-ball;if(a>.018&&a<.075)l.push((Math.atan2(q[2]-high,a)-Math.asin(Math.min(0,.0006-high)/Math.hypot(a,q[2]-high)))/Math.max(.4,share(q[0])))}
  if(l.length<20)return 0;l.sort((a,b)=>a-b);return Math.min(.30,Math.max(0,l[Math.floor(l.length*.012)]));
}

/** The outline of the sole: the foot from below, drawn round with a pencil held m away. */
export function outline(F,m,N=84){
  const {shell,to}=F,p=shell.p,pts=[],x=new V(),q=[0,0,0];
  for(let i=0;i<p.length;i+=3){if(shell.kind[Math.floor(i/9)]!==SKIN||p[i+1]>.034)continue;to(x.set(p[i],p[i+1],p[i+2]),q);pts.push([q[0],q[1]])}
  let lo=9,hi=-9;for(const [a] of pts){lo=Math.min(lo,a);hi=Math.max(hi,a)}
  const M=44,wide=[new Float64Array(M+1).fill(-9),new Float64Array(M+1).fill(-9)],step=(hi-lo)/M;
  for(let i=0;i<=M;i++){const a=lo+i*step;for(const [pa,pb] of pts){const d=Math.abs(pa-a);if(d<step*1.6){wide[0][i]=Math.max(wide[0][i],pb);wide[1][i]=Math.max(wide[1][i],-pb)}}}
  // A shoemaker cuts a calm line: hollows are half filled, bumps stay inside.
  for(const w of wide){
    for(let i=0;i<=M;i++)if(w[i]<-1)w[i]=w[Math.max(0,i-1)]>-1?w[Math.max(0,i-1)]:.0;
    const hull=w.slice();for(let i=0;i<=M;i++)for(let j=i+2;j<=M;j++)for(let k=i+1;k<j;k++)hull[k]=Math.max(hull[k],w[i]+(w[j]-w[i])*(k-i)/(j-i));
    for(let i=0;i<=M;i++)w[i]=mix(w[i],hull[i],.72);for(let n=0;n<7;n++){const c=w.slice();for(let i=1;i<M;i++)w[i]=Math.max(c[i]-.0007,(c[i-1]+2*c[i]+c[i+1])/4)}
  }
  const ring=(side,a)=>{const w=wide[side];let best=-9;for(let i=0;i<=M*6;i++){const d=a-(lo+i*step/6);if(Math.abs(d)<=m){const j=Math.min(M-1,Math.floor(i/6)),f=i/6-j;best=Math.max(best,mix(w[j],w[j+1],f)+Math.sqrt(m*m-d*d))}}return best};
  const line=[],half=N/2;for(const side of [0,1])for(let i=0;i<=half;i++){const t=side?1-i/half:i/half,a=mix(lo-m,hi+m,(1-Math.cos(PI*t))/2),b=ring(side,Math.min(hi+m-1e-5,Math.max(lo-m+1e-5,a)));line.push([a,(b<-1?0:b)*(side?-1:1)])}
  // Evenly spaced and rounded: heel and tip are arcs, not corners.
  let P=line;for(let n=0;n<4;n++)P=even(P,N).map((p,i,l)=>{const a=l[(i+N-1)%N],b=l[(i+1)%N];return [(a[0]+2*p[0]+b[0])/4,(a[1]+2*p[1]+b[1])/4]});
  P=even(P,N);const k=P.map((p,i)=>{const a=P[(i+N-1)%N],b=P[(i+1)%N],d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d)||1;return {a:p[0],b:p[1],na:d[1]/l,nb:-d[0]/l}});
  const area=P.reduce((s,p,i)=>{const q=P[(i+1)%N];return s+p[0]*q[1]-q[0]*p[1]},0);if(area<0)for(const q of k){q.na*=-1;q.nb*=-1}
  return {ring:k,lo:lo-m,hi:hi+m,wide:a=>[ring(0,a),ring(1,a)]};
}
function even(P,N){
  const L=[0];for(let i=0;i<P.length;i++)L.push(L[i]+Math.hypot(P[(i+1)%P.length][0]-P[i][0],P[(i+1)%P.length][1]-P[i][1]));
  const out=[];let j=0;for(let i=0;i<N;i++){const s=L.at(-1)*i/N;while(L[j+1]<s)j++;const t=(s-L[j])/(L[j+1]-L[j]||1),p=P[j],q=P[(j+1)%P.length];out.push([mix(p[0],q[0],t),mix(p[1],q[1],t)])}
  return out;
}

/** Top, seam, two layers, underside. */
function sole(G,F,{colour,under,layers=2,rim=.0030,margin=.0052,dust=.35,nails=0,worn=0,edge=.35,heel=0}){
  const O=outline(F,margin),N=O.ring.length,bed=new T.Color(colour),mid=new T.Color(colour).lerp(new T.Color(0x9a7048),edge),low=new T.Color(under),dark=new T.Color(0x2a1a10),wt=F.soleWeights;
  const mitte=a=>{const [o,i]=O.wide(Math.min(O.hi-.004,Math.max(O.lo+.004,a)));return (o-i)/2};
  // One row for each height, from the middle of the top round the edge to the middle below: [inset, height, tilt of the normal (0 up, 1 out, 2 down), colour, light, dust]
  const seam=layers>1?mix(rim,-LIFT,.46):null,rows=[[1,-.0012,0,bed,.55,.1],[.62,-.0010,0,bed,.55,.15],[.0105,-.0002,.10,bed,.72,.5],[.0062,.55*rim,.16,bed,.95,.8],[.0026,.98*rim,.05,bed,1,.7],[.0010,rim-.0003,.42,mid,1.08,.4],[.0001,rim-.0016,.85,mid,1.05,.4],
    ...(seam===null?[[0,mix(rim,-LIFT,.55),1,mid,1,.6]]:[[.0000,seam+.0009,1,mid,.95,.5],[.0011,seam+.0002,1.1,dark,.45,.8],[.0011,seam-.0002,.9,dark,.45,.8],[-.0003,seam-.0010,1,low,1,.7]]),
    [-.0004,-LIFT+.0026,1.05,low,.95,1],[.0008,-LIFT+.0004,1.5,low,.9,1],[.0032,-LIFT,2,low,.85,1],[.0120,-LIFT,2,low,.8,.9],[.55,-LIFT+.0003,2,low,.75,.8],[1,-LIFT+.0003,2,low,.75,.8]];
  const grid=[];let run=0;
  for(let i=0;i<=N;i++){
    const q=O.ring[i%N],p=O.ring[(i+N-1)%N],line=[];if(i)run+=Math.hypot(q.a-p.a,q.b-p.b);
    for(const [inset_,h,tilt,c,light,dirt] of rows){
      // Where he comes down on his heel the lower edge is round.
      const inset=inset_+(inset_<.05?ramp(q.a,-.030,-.060)*(.45*heel+(h<-.002?heel*ramp(h,-.002,-LIFT):0)):0);
      const share=inset>.05,cb=mitte(q.a),ca=Math.min(O.hi-.03,Math.max(O.lo+.03,q.a)),a=share?mix(q.a,ca,inset):q.a-q.na*inset,b=share?mix(q.b,cb,inset):q.b-q.nb*inset;
      // Walked down at the outer edge of the heel and under the ball.
      const wear=h<-.004&&worn?worn*.0016*(ramp(a,-.02,-.07)*ramp(b,-.01,.03)+ramp(Math.abs(a-F.ball+.01),.04,.0)*ramp(-b,-.01,.04)):0;
      const sn=Math.sin(tilt*PI/2),cs=Math.cos(tilt*PI/2),n=new V().addScaledVector(F.f,q.na*sn).addScaledVector(F.s,q.nb*sn).addScaledVector(F.y,cs).normalize(),top=h>0&&tilt<.5&&!share;
      line.push({p:F.at(a,b,h+wear),n,colour:c,u:share||tilt===2||tilt<.2?a:run,v:share||tilt===2||tilt<.2?b:h,edge:top?1-inset/.02:tilt>1.4&&!share?.2:.0,half:.02,dust:dust*dirt,shade:light,weights:wt(a),stitch:top?1:0});
    }
    grid.push(line);
  }
  G.sheet(grid,{levels:[[1,1],[2,1],[4,2]]});
  // Nails under the hard places: heads as big as a lentil, bright where they walk.
  if(nails){const head=new T.SphereGeometry(.0028,6,2,0,PI*2,0,PI/2).rotateX(PI).scale(1,.55,1);for(const [a,b] of nailsAt(O,F,nails))G.solid(head,new T.Matrix4().makeTranslation(...F.at(a,b,-LIFT+.0006)),{colour:0x4a4038,weights:wt(a),dust:.45,metal:true,most:1})}
  return O;
}
function nailsAt(O,F,n){const l=[];for(const q of O.ring){const a=q.a-q.na*.013,b=q.b-q.nb*.013;if((a<-.012||a>F.ball-.045)&&!l.some(p=>Math.hypot(p[0]-a,p[1]-b)<.019))l.push([a,b])}for(const a of [F.ball-.02,F.ball+.005,F.ball+.03,-.045]){const [o,i]=O.wide(a);l.push([a,(o-i)/2])}return l.slice(0,n)}

/** Where the big toe parts from the second one: the lowest place between them. */
function cleft(F){
  const o=new V();let best=null;
  for(const a of [F.ball+.030,F.ball+.036]){
    // From below upwards: the last thing met is the top of the foot.
    const h=[];for(let b=-.046;b<=.030;b+=.0015){const x=F.shell.cast(F.at(a,b,-.02,o),F.y,.12,SKIN);h.push([b,x?x.t-.02:0])}
    for(let i=3;i<h.length-3;i++){const [b,y]=h[i];if(b<-.024||b>.012)continue;const drop=Math.min(Math.max(...h.slice(0,i).map(v=>v[1])),Math.max(...h.slice(i).map(v=>v[1])))-y;if(!best||drop>best.drop)best={b,drop,a}}
  }
  return best&&best.drop>.0008?best.b:-.012;
}

/** Everything on one foot. */
export async function shoe(G,F,make,breath=()=>{}){
  const {foot,leg,front,cup}=F.charts,{colour}=make,strap=new T.Color(make.strap).lerp(new T.Color(0x8a4f2b),make.kind==='laced'?.60:.35).getHex(),laced=make.kind==='laced',b0=cleft(F),wt=F.soleWeights;
  const lace=new T.Color(strap).multiplyScalar(laced?.94:.80).getHex(),pale=new T.Color(strap).lerp(new T.Color(0xc89a68),.22).getHex(),old=laced?0:1;
  // What is sewn into the sole goes with the sole there, with the skin above.
  const sewn=(ends)=>(t,w,p)=>{const y=p.y,k=1-ramp(y,.002,.020);if(k<=0||!ends(t))return w;const m=new Map(w.map(([b,x])=>[b,x*(1-k)]));for(const [b,x] of wt(F.to(p)[0]))m.set(b,(m.get(b)??0)+x*k);return [...m]};
  const dirty=laced?.13:.36,dust=(t,p)=>dirty*(1.5-ramp(p.y,.0,.10)),dark=(t,p)=>.62+.38*ramp(p.y,-.001,.012);
  const over=(path,wide,more={})=>G.band(foot,{path,wide,rows:5,thick:laced?.0021:.0017,colour:strap,tie:sewn(t=>t<.3||t>.7),dust,shade:dark,stitch:laced?1:0,...more});
  if(laced){
    const O=sole(G,F,{colour:0x74492b,under:0x4b3422,layers:2,rim:.0034,dust:.30,nails:26,worn:.4,edge:.12,heel:.0045});
    last(O,.0052);await breath();quarters();await breath();
    // From where the quarters meet it goes up the tendon to the first turn of the laces, which holds it there.
    G.band(leg,{path:[[.066,PI],[.090,PI],[.115,PI],[.137,PI]],wide:t=>mix(.0230,.0135,ramp(t,.08,.45)),rows:5,taut:false,stiff:.12,thick:.0018,colour:strap,round:[.006,.008],dust,stitch:1});
    // From the front corners of the quarters to the ring on the instep, one on each side; then the two bands and the broad one before the toes.
    for(const s of [1,-1])over([[-.010,s*1.74],[.012,s*1.46],[.034,s*.98],[.050,s*.46],[.060,s*.10]],t=>mix(.0150,.0115,t),{tie:null,round:[.006,0]});
    for(const s of [1,-1])over([[.046,s*down(.046,s)],[.048,s*1.72],[.052,s*1.35],[.059,s*.70],[.064,s*.12]],t=>mix(.0140,.0115,t));
    await breath();over([[.076,down(.076,1)],[.080,1.72],[.086,1.2],[.093,.45],[.096,0],[.093,-.45],[.090,-1.2],[.089,-1.72],[.088,-down(.088,-1)]],t=>.0155+.0025*Math.abs(2*t-1));
    await breath();over([[.104,down(.104,1)],[.114,1.25],[.126,.45],[.131,0],[.132,-.45],[.130,-1.2],[.126,-down(.126,-1)]],t=>.0205+.0060*Math.abs(2*t-1)**1.5,{thick:.0023});await breath();
    middle();await breath();
    for(const s of [1,-1])rivet(foot,-.0045,s*1.67);
    // ---- the laces ----
    // No two turns alike: pulled by hand, each a little otherwise, worn where they cross, dusty on the way down.
    let count=0;const cord=(path,{wide=.0085,...more}={})=>{
      const k=++count*2.4+F.sign,own=new T.Color(lace).multiplyScalar(.92+.22*Math.abs(Math.sin(k*1.7))),wave=(w,a)=>a*(.6*Math.sin(2*w+k)+.4*Math.sin(3*w+2.1*k));
      return G.band(leg,{path:null,lay:t=>{const [u,w]=path(t);return [u+wave(w,.0011),w]},wide:t=>wide*(1+.13*Math.sin(9*t*PI+k)+.07*Math.sin(23*t+2*k)),thick:.0014,rows:3,press:()=>.0009,colour:own.getHex(),dust:(t,p)=>.05+.08*Math.sin(t*17+k)**2+.12*ramp(p.y,.22,.10),shade:t=>.93+.10*Math.sin(t*29+k),far:.12,crown:.25,soft:14,...more})};
    const turn=(lo,hi,tilt=0,more={})=>cord(t=>{const w=t*2*PI;return [mix(hi,lo,(1-Math.cos(w))/2)+tilt*Math.sin(w),w]},{closed:true,n:48,...more});
    // One pair, as in the picture: both leave the instep, wind round the leg against each other, and so cross three times over the
    // tongue and as often behind. In front they climb, round the sides they go nearly level. 72 pieces a turn, or they are corners.
    turn(.1270,.1285,.0010,{n:72,wide:.0092}); // it holds the strap that comes up from the heel
    const X=3,low=.1195,step=.0325,wind=s=>cord(t=>{const w=X*2*PI*t,k=Math.round(w/(2*PI)),d=w-2*PI*k;return [low+step*(.26*w/(2*PI)+.74*(k+ramp(d,-.80,.80)-.5)+.37),s*w]},{n:72*X,wide:.0078});
    wind(1);await breath();wind(-1);await breath();
    turn(.2245,.2255,.0012,{n:72});turn(.2335,.2345,-.0010,{n:72});
    bow(leg,.229,.42);
  }else if(make.kind==='sandal'){
    sole(G,F,{colour:0x6b4a2e,under:0x4a3522,layers:1,rim:.0014,margin:.0040,dust:.75,worn:1});
    // A thong from between the toes, two straps, a strap round the heel that is tied outside.
    over([[.100,2.02],[.110,1.2],[.121,.42],[.126,0],[.127,-.42],[.126,-1.2],[.122,-2.05]],.0145,{n:36});
    over([[.040,2.0],[.052,1.3],[.066,.55],[.071,0],[.066,-.55],[.052,-1.3],[.040,-2.0]],.0135,{n:40});await breath();
    middle();await breath();
    for(const s of [1,-1])over([[.030,s*2.0],[.024,s*1.62],[.018,s*1.30]],.0125,{n:12,round:[0,.004]});
    G.band(leg,{path:[[.050,.95],[.056,1.6],[.063,2.4],[.066,PI],[.063,2*PI-2.4],[.056,2*PI-1.6],[.050,2*PI-.95]],wide:.0110,rows:3,thick:.0018,colour:strap,dust,round:[.004,.004]});
    G.band(leg,{path:null,lay:t=>{const w=t*2*PI;return [mix(.112,.074,(1-Math.cos(w))/2),w]},wide:.0085,rows:3,thick:.0017,colour:strap,dust,closed:true,n:56});
    // Mended: a thong wound three times round the strap where it tore.
    for(const [i,w] of [-.86,-.98,-1.10].entries())G.band(foot,{path:[[.0505+i*.0002,w],[.0675,w+.03]],wide:.0036,rows:2,thick:.0013,colour:pale,n:8,dust:.2,solid:false,taut:false});
    bow(leg,.094,1.30,.7);
  }else await boot();
  /**
   * A boot of one soft hide: the foot goes in as into a stocking, the front is open and laced over a tongue, the top is turned
   * down in four flaps. Rings round the foot, that turn about the ankle and go on up the leg; each is pulled round what is in it.
   */
  async function boot(){
    const O2=sole(G,F,{colour:0x5b3a24,under:0x3a281a,layers:2,rim:.0040,margin:.0058,dust:.55,nails:0,worn:.6});await breath();
    const {f,s:out,y,at}=F,s_=out,rings=[],K=28,turn=a=>new V().addScaledVector(y,Math.cos(a)).addScaledVector(f,Math.sin(a));
    const O=outline(F,.0010,60),long=O.hi;
    const along=[.985,.96,.925,.88,.83,.78,.72,.66,.60,.53,.46,.38,.31],X=along.length-9;
    for(const a of along)rings.push([at(long*a,(O.wide(long*a)[0]-O.wide(long*a)[1])/2,mix(.012,.026,ramp(a,.95,.35))),turn(0)]);
    for(const [k,phi] of [.2,.45,.70,.95,1.2,1.42].entries())rings.push([at(mix(.040,.006,k/5),0,mix(.034,.062,k/5)),turn(phi)]);
    const high=.262;for(let h=.092;h<=high+1e-6;h+=.0155){const o=new V(),d=new V();leg.at(h,0,o,d);rings.push([o.clone(),f.clone()])}
    const o=new V(),d=new V(),R=rings.map(([c,up],i)=>{
      const r=[],hits=[];for(let j=0;j<K;j++){const w=j/K*2*PI;d.copy(up).multiplyScalar(Math.cos(w)).addScaledVector(out,Math.sin(w));const h=F.shell.cast(c,d,.13,SKIN);r.push(h?h.t:NaN);hits.push(h?F.weigh(new V().copy(d).multiplyScalar(h.t).add(c),h):null)}
      for(let j=0;j<K;j++)if(r[j]!==r[j]){let k=1;while(k<K&&!(r[(j+k)%K]===r[(j+k)%K]))k++;r[j]=r[(j+k)%K]*.9}
      // Before the toes, which end one behind the other, it goes on as wide as the sole.
      if(along[i]>.5){const [p,q]=O.wide(long*along[i]),sx=(p+q)/2+.0005,sy=mix(.0105,.019,ramp(along[i],.985,.80));for(let j=0;j<K;j++){const w=j/K*2*PI;r[j]=Math.max(r[j],1/Math.sqrt((Math.sin(w)/sx)**2+(Math.cos(w)/sy)**2)-.003)}}
      // Leather spans the hollows between the toes and before the ankle.
      const flat=r.slice(),t=2*PI/K;for(let j=0;j<K;j++)for(let a=1;a<K/2-1;a++)for(let b=1;b<K/2-a;b++){const p=flat[(j-a+K)%K],q=flat[(j+b)%K],den=p*Math.sin(a*t)+q*Math.sin(b*t);if(den>1e-6)r[j]=Math.max(r[j],mix(flat[j],p*q*Math.sin((a+b)*t)/den,.85))}
      return {c,up,r,hits,i};
    });await breath();
    // Even along the foot too, and never through the sole. Soft hide sags in folds over the instep and round the ankle.
    for(let n=0;n<2;n++){const old=R.map(q=>q.r.slice());for(let i=1;i<R.length-1;i++)for(let j=0;j<K;j++)R[i].r[j]=Math.max(old[i][j],(old[i-1][j]+2*old[i][j]+old[i+1][j])/4)}
    const grid=R.map((q,i)=>Array.from({length:K+1},(_,j_)=>{
      i-=X;const j=j_%K,w=j/K*2*PI,back=Math.cos(w)<0,up=ramp(i,8,13),crease=up*(1-ramp(i,17,24))*.0017*Math.sin(i*2.35+1.3*Math.sin(w*2+1)+w)+.0010*Math.sin(w*3+i*.9)*up;d.copy(q.up).multiplyScalar(Math.cos(w)).addScaledVector(out,Math.sin(w));
      const loose=.0030+.0050*ramp(i,17,R.length-1-X)+crease+(back?.0006:0),p=new V().copy(d).multiplyScalar(q.r[j]+loose).add(q.c);const h=F.to(p)[2];if(h<.0005)p.y+=.0005-h;return {p,n:d.clone(),w,h};
    }));
    // No skin through it: looked for at nine places in every field, and the leather there moved out.
    {const m=new V(),e=new V(),n=new V(),mix3=(o,A,B,C,D,x,y)=>o.copy(A).lerp(B,x).lerp(n.copy(C).lerp(D,x),y);
    for(let pass=0;pass<3;pass++){for(let i=0;i+1<R.length;i++)for(let j=0;j<K;j++){
      const A=grid[i][j],B=grid[i][j+1],C=grid[i+1][j],D=grid[i+1][j+1];
      for(let x=.17;x<1;x+=.33)for(let y=.17;y<1;y+=.33){
        mix3(m,A.p,B.p,C.p,D.p,x,y);e.copy(R[i].c).lerp(R[i+1].c,y);d.copy(m).sub(e);const l=d.length();d.divideScalar(l);const h=F.shell.cast(e,d,.13,SKIN);
        const more=h?h.t+.0016-l:0;if(more>0&&more<.02)for(const [q,k] of [[A,(1-x)*(1-y)],[B,x*(1-y)],[C,(1-x)*y],[D,x*y]])q.p.addScaledVector(d,more*Math.min(1,k*2.2));
      }
    }for(const l of grid)l[K].p.copy(l[0].p.lerp(l[K].p,.5));await breath()}}
    // The tip closes in one row before the toes.
    const first=grid[0].map(q=>{const p=q.p.clone().lerp(R[0].c,.45).addScaledVector(f,.0075);if(p.y<.0005)p.y=.0005;return {p,n:q.n.clone().addScaledVector(f,2).normalize(),w:q.w,h:p.y}}),end=first.map(q=>({p:at(long+.0015,(O.wide(long*.985)[0]-O.wide(long*.985)[1])/2,.011),n:f.clone(),w:q.w,h:.011}));grid.unshift(end,first);
    // Sewn down all along the sole: near it the hide stands a little within its edge, everywhere the same.
    for(const l of grid)for(const q of l){
      const [a,b,h]=F.to(q.p);if(h>.024)continue;let best=9,o=null;for(const e of O2.ring){const e2=(e.a-a)**2+(e.b-b)**2;if(e2<best){best=e2;o=e}}
      const inset=(o.a-a)*o.na+(o.b-b)*o.nb,k=ramp(h,.006,.022),to=inset<.013?mix(.0030,Math.max(inset,.0002),k):inset,by=inset-to;
      q.p.addScaledVector(f,o.na*by).addScaledVector(out,o.nb*by);if(h<.017)q.p.y+=(h<.0005?.0005:inset<.013?mix(.0005,h,ramp(h,.004,.012)):h)-h;
    }
    const a=new V(),b=new V(),M=grid.length,cc=new T.Color(colour),strapc=new T.Color(make.strap);
    grid.forEach((l,i)=>l.forEach((q,j)=>{
      if(i>0){a.copy(grid[Math.min(M-1,i+1)][j].p).sub(grid[i-1][j].p);b.copy(l[(j+1)%K].p).sub(l[(j+K-1)%K].p);const n=new V().crossVectors(a,b);if(n.lengthSq()>1e-14){n.normalize();if(n.dot(q.n)<0)n.negate();q.n=n}}
      const src=R[Math.max(0,i-2)],w=src.hits[j%K]??wt(F.to(q.p)[0]),near=Math.abs(Math.atan2(Math.sin(q.w),Math.cos(q.w)))*(src.r[0]||.03),open=ramp(i-X,8,12)*(i-X>8?1:0);
      Object.assign(q,{colour:cc,u:i*.0145,v:q.w*.045,edge:i-X>7?1-Math.min(1,Math.abs(near-.011)/.03):0,half:.03,dust:.15*(1.5-ramp(q.h,0,.16)),shade:mix(1,.45,open*ramp(near,.013,.007))*(.6+.4*ramp(q.h,0,.012)),stitch:open>.95?1:0,weights:w});
    }));
    G.sheet(grid,{levels:[[1,1],[2,2],[4,4]]});await breath();
    // A strip of leather runs round the foot of the hide, sewn through it and the sole.
    {const N=O2.ring.length,strip=[];let run=0;for(let i=0;i<=N;i++){const q=O2.ring[i%N],p=O2.ring[(i+N-1)%N];if(i)run+=Math.hypot(q.a-p.a,q.b-p.b);const wave=.0012*Math.sin(run*61)+.0007*Math.sin(run*143+1);
      strip.push([[.0009,.0036,1,.6],[.0008,.0060,1,1],[.0012,.0105,.9,1.05],[.0021,.0132,.6,1.1],[.0036,.0142,.1,1],[.0062,.0125,-.3,.6]].map(([inset,h,out_,light],k)=>({p:at(q.a-q.na*inset,q.b-q.nb*inset,h+(k>1?wave:0)),n:new V().addScaledVector(f,q.na*out_).addScaledVector(s_,q.nb*out_).addScaledVector(y,1-Math.abs(out_)).normalize(),colour:new T.Color(0x5e3c25),u:run,v:h,edge:k===2?.5:.2,half:.006,dust:.2,shade:light,weights:wt(q.a),stitch:k<4?1:0})))}
    G.sheet(strip,{levels:[[1,1],[2,1],[4,1]]});await breath()}
    // What later pieces lie on.
    {const P=[],I=[];for(const l of grid)for(const q of l)P.push(q.p.x,q.p.y,q.p.z);for(let i=0;i+1<M;i++)for(let j=0;j<K;j++){const k=i*(K+1)+j;I.push(k,k+1,k+K+1,k+1,k+K+2,k+K+1)}F.shell.add(P,I,LAID)}
    // The turned-down top: four flaps, light side out, with an edge.
    const flaps=[],N=64;for(const [k,t] of [0,.12,.35,.6,.8,.97,1].entries())flaps.push(Array.from({length:N+1},(_,j)=>{
      const w=j/N*2*PI,lap=Math.abs(Math.sin(2*w)),drop=(.030+.034*Math.sqrt(lap)),h=high+.004-(k?drop*t:0);leg.at(Math.min(high-.004,h),w,o,d);const hit=F.shell.cast(o,d,.13),r=(hit?hit.t:.05)+(k?.0036+.0050*Math.sin(PI*Math.min(1,t*.8))*(.6+.4*lap):.0002)-(k===6?.0024:0);
      const p=new V().copy(d).multiplyScalar(r).add(o);p.y=o.y+(h>high-.004?h-high+.004:0);const under=F.shell.cast(o,d,.13,SKIN);
      return {p,n:d.clone().addScaledVector(y,k===0?1:k===6?-1:.1).normalize(),colour:new T.Color(colour).lerp(new T.Color(0xb98a62),.45),u:w*.05,v:h,edge:1-Math.min(1,(1-t)*drop/.03),half:.03,dust:.10,shade:k===6?.4:1,stitch:1,weights:F.weigh(p,under)};
    }));
    G.sheet(flaps,{levels:[[1,1],[2,2],[3,4]]});await breath();
    // Laced up the front, through holes on both sides of the slit.
    const holes=[.100,.122,.144,.166,.188,.208];
    for(let k=0;k+1<holes.length;k++)for(const s of [1,-1])G.band(leg,{path:[[holes[k],-s*.36],[(holes[k]+holes[k+1])/2,0],[holes[k+1],s*.36]],wide:.0048,rows:2,thick:.0017,colour:strapc.getHex(),n:12,round:[.002,.002],dust:.15});
    bow(leg,.214,.10,.9);
  }
  /** What a shoemaker works on: the foot at its widest carried straight down to the sole, so that no strap follows the skin in under it. */
  function last(O,m){
    const P=[],I=[],N=O.ring.length,h=[[.020,.0035],[.014,.0012],[.007,.0004],[-.004,.0004]],x=new V();
    for(let i=0;i<=N;i++){const q=O.ring[i%N];for(const [j,[y,k]] of h.entries()){F.at(q.a-q.na*(m+k),q.b-q.nb*(m+k),y,x);P.push(x.x,x.y,x.z);if(i<N&&j<3){const n=4*i+j;I.push(n,n+1,n+4,n+1,n+5,n+4)}}}
    F.shell.add(P,I,LAID);
  }
  /** How far round the foot, on side s, a strap at u has to go until it is in the sole. */
  function down(u,s){for(let w=1.6;w<2.9;w+=.03){const [o,d]=ray(foot,u,s*w),h=F.shell.cast(o,d,.13);if(!h||o.y+d.y*h.t<-.0015)return w}return 2.05}
  /**
   * The quarters, as in the owner's picture: a broad piece of hide on each side, sewn into the sole under the ankle, that runs back
   * and up to the tendon and leaves the round of the heel bare.
   */
  function quarters(){
    for(const s of [1,-1])G.band(leg,{path:(s>0?[[-.001,1.86],[.016,1.93],[.034,2.12],[.052,2.47],[.068,2.86],[.080,PI-.04]]:[[-.001,2.02],[.016,2.10],[.034,2.30],[.052,2.58],[.068,2.88],[.080,PI-.04]]).map(([u,w])=>[u,s*w]),
      wide:t=>mix(mix(.0340,.0290,ramp(t,.05,.45)),.0150,ramp(t,.45,.98)),rows:7,taut:false,stiff:.30,thick:.0021,colour:strap,tie:sewn(t=>t<.4),round:[0,.012],dust,shade:dark,stitch:1,n:28,onto:3});
  }
  function ray(chart,u,w){const o=new V(),d=new V();chart.at(u,w,o,d);return [o,d]}
  function rivet(chart,u,w){const [o,d]=ray(chart,u,w),h=F.shell.cast(o,d,.13);if(!h)return;const p=d.clone().multiplyScalar(h.t).add(o),q=new T.Quaternion().setFromUnitVectors(F.y,d);G.solid(new T.SphereGeometry(.0030,8,4,0,PI*2,0,PI/2).scale(1,.5,1),new T.Matrix4().compose(p,q,new V(1,1,1)),{colour:0x7a5a30,weights:F.weigh(p,F.shell.cast(o,d,.13,SKIN)),metal:true,dust:.15})}
  /** The middle strap: up between the toes, over the instep; of the laced ones on up the shin as a tongue. A thong is drawn through it. */
  function middle(){
    const k=t=>b0/.030*(1-ramp(t,0,.30));
    // Between the toes a thong stands in the sole.
    const a=F.ball+.031,foot0=F.at(a,b0,-.001),h=F.shell.cast(foot0,F.y,.06,SKIN),y=(h?h.t:.022),skin=F.weigh(F.at(a-.012,b0,y),F.shell.cast(F.at(a-.012,b0,-.001),F.y,.06,SKIN));
    G.thong([F.at(a+.0015,b0,-.001),F.at(a+.0015,b0,y*.55),F.at(a-.001,b0,y+.0012),F.at(a-.010,b0*.95,y+.0045),F.at(a-.020,b0*.8,y+.0085)],{wide:.0052,thick:.0036,colour:strap,normal:F.f.clone(),n:10,dust:.3,weights:t=>t<.3?wt(a):skin});
    const end=laced?.338:.150,ring=.118,lay=t=>{const u=mix(.012,end,t);return [u,k(t*end/.15)*.9]};
    G.band(front,{path:null,lay,wide:t=>{const u=mix(.012,end,t);return laced?mix(mix(.0085,.0150,ramp(u,.012,.050)),.0285,ramp(u,ring+.012,ring+.062)):mix(.0080,.0110,ramp(u,.012,.05))},rows:laced?7:5,thick:laced?.0023:.0018,colour:strap,n:laced?72:32,round:[.004,laced?.013:.004],dust:(t,p)=>dirty*(1.2-ramp(p.y,.02,.16)),stitch:laced?1:0,stiff:.7});
    // The thong in and out of it, and the ring where the straps meet.
    for(const u of laced?[.042,.060,.078]:[.034,.095])for(const s of [1,-1]){const w=.30;G.band(front,{path:[[u-.006*s,-w],[u,0],[u+.006*s,w]],wide:.0036,rows:2,thick:.0014,colour:lace,n:12,round:[.002,.002],dust:.2,solid:true})}
    if(laced)for(const u of [ring-.004,ring+.006])G.band(front,{path:[[u,-.34],[u,0],[u,.34]],wide:.0052,rows:3,thick:.0020,colour:lace,n:16,round:[.002,.002],dust:.2});
  }
  /** A knot with two loops and two ends at height u, w round the leg to the outside. */
  function bow(chart,u,w,size=1){
    const [o,d]=ray(chart,u,w),h=F.shell.cast(o,d,.13);if(!h)return;const p=d.clone().multiplyScalar(h.t+.001).add(o),s0=F.shell.cast(o,d,.13,SKIN),weights=F.weigh(p,s0),loose=[[F.bow,1]],side=new V().crossVectors(F.y,d).normalize(),k=(x,y,z)=>p.clone().addScaledVector(side,x*size).addScaledVector(F.y,y*size).addScaledVector(d,z*size),c={colour:lace,weights:loose,normal:d.clone(),dust:.16,wide:.0060,thick:.0015};F.knot={p:p.clone(),out:d.clone(),weights};
    G.solid(new T.SphereGeometry(.0050,8,6).scale(1.15,.85,.8),new T.Matrix4().compose(k(0,0,.0022),new T.Quaternion().setFromUnitVectors(new V(0,0,1),d),new V(size,size,size)),{colour:lace,weights,dust:.1});
    G.thong([k(0,0,.002),k(.012,.007,.007),k(.026,-.002,.010),k(.029,-.014,.009),k(.019,-.012,.006),k(.002,-.001,.003)],{...c,n:16});
    G.thong([k(0,0,.002),k(-.010,.006,.007),k(-.021,-.004,.011),k(-.023,-.017,.009),k(-.014,-.013,.006),k(-.001,-.001,.003)],{...c,n:16});
    G.thong([k(.001,0,.003),k(.009,-.013,.007),k(.013,-.029,.005),k(.017,-.045,.0035)],{...c,n:10});
    G.thong([k(-.001,0,.003),k(-.005,-.015,.007),k(-.004,-.030,.005),k(-.008,-.041,.0035)],{...c,n:10});
  }
}

export async function footwear(ctx,map,make){
  let G=null;const feet=[];
  for(const side of ['L','R']){
    const F=footOf(ctx,side);await ctx.breath();if(!G){G=new Leather(F.shell,F.weigh);G.roots=.014}else{G.shell=F.shell;G.weigh=F.weigh}
    await shoe(G,F,make,ctx.breath);feet.push(F);await ctx.breath();
  }
  // The ends of each bow hang on a bone of their own, beside the bones of the body.
  const g=G.done(),J=g.attributes.skinIndex.array,body=feet[0].skeleton,bones=body.bones.slice(),inverses=body.boneInverses.map(m=>m.clone()),n0=bones.length,names=body.bones.map(b=>b.name.replace(/^Bip01_/,'')),bows=[];
  for(const F of feet){const b=new T.Bone();b.name='hero-bow-'+F.side;ctx.root.add(b);const {p,out,weights}=F.knot;b.position.copy(p);bones.push(b);inverses.push(new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z));bows.push({b,p,out,by:weights.map(([j,w])=>[names[j],w]).filter(([n])=>ctx.pose.at[n]!==undefined),d:new V(0,-1,0),v:new V(),old:null,speed:new V()})}
  // And the fore part of each sole has one, at the joint of the toes.
  for(const F of feet){const b=F.tip=new T.Bone(),{P0}=ctx.pose.list[ctx.pose.at[F.side+'_Toe0']];b.name='hero-sole-'+F.side;ctx.root.add(b);b.position.copy(P0);bones.push(b);inverses.push(new T.Matrix4().makeTranslation(-P0.x,-P0.y,-P0.z))}
  for(let i=0;i<J.length;i++)if(J[i]>=200)J[i]=n0+J[i]-200;
  const skeleton=new T.Skeleton(bones,inverses),mesh=watched(ctx.put(g,leather(map),'hero-sandals',skeleton));mesh.userData.wet=[.55,-.28];mesh.userData.sole=LIFT;mesh.userData.bend=()=>easeToes(ctx.pose,9,feet,false);level(g,1);
  return {mesh,sole:LIFT,feet,follow:(dt,motion)=>{for(const w of bows)hang(ctx.pose,w,dt,motion)},reset(){for(const w of bows)w.old=null},dispose(){skeleton.dispose();for(const w of bows)w.b.removeFromParent();for(const F of feet)F.tip.removeFromParent()}};
}
const _q=new T.Quaternion(),_r=new T.Quaternion(),_a=new V(),_b=new V(),_n=new V(),_at=new V(),_w=new V();
/** The ends of a bow: they hang half as the leg has them and half as their weight wants, late in every step, and never into the leg. */
function hang(pose,w,dt,motion){
  let most=0,main=null;_at.set(0,0,0);let sum=0;for(const [n,x] of w.by){const b=pose.list[pose.at[n]];_a.copy(w.p).sub(b.P0).applyQuaternion(_q.copy(b.Q0).invert()).applyQuaternion(b.Q).add(b.P);_at.addScaledVector(_a,x);sum+=x;if(x>most){most=x;main=b}}if(!main)return;_at.divideScalar(sum);
  _q.copy(main.Q).multiply(_r.copy(main.Q0).invert());_n.copy(w.out).applyQuaternion(_q);_b.set(0,-1,0).applyQuaternion(_q);
  motion.toWorld(_at.x,_at.z,_w);_w.y=motion.y+_at.y*motion.scale;
  if(w.old&&dt>0){
    const c=Math.cos(motion.yaw),s=Math.sin(motion.yaw);_a.copy(_w).sub(w.old).divideScalar(dt);const ax=_a.x-w.speed.x,ay=_a.y-w.speed.y,az=_a.z-w.speed.z,k=clamp_(.030/dt/9.8,0,.4);w.speed.copy(_a);
    // Where it would hang now: the leg's own way, the weight, and what the step throws it back by.
    _a.set(-(ax*c-az*s)*k,-1-clamp_(ay*k,-.8,.8),-(ax*s+az*c)*k);_a.x=clamp_(_a.x,-1.2,1.2);_a.z=clamp_(_a.z,-1.2,1.2);_b.lerp(_a.normalize(),.60);
    for(let i=0;i<2;i++){const h=dt/2;w.v.addScaledVector(_b,230*h).addScaledVector(w.d,-230*h).multiplyScalar(Math.max(0,1-15*h));w.d.addScaledVector(w.v,h)}w.d.normalize();
  }else{w.d.copy(_b);w.v.set(0,0,0);w.speed.set(0,0,0)}
  _b.set(0,-1,0).applyQuaternion(_q);const in_=w.d.dot(_n)-_b.dot(_n)+.04;if(in_<0){w.d.addScaledVector(_n,-in_).normalize();const sp=w.v.dot(_n);if(sp<0)w.v.addScaledVector(_n,-sp)}
  (w.old??=new V()).copy(_w);w.b.position.copy(_at);w.b.quaternion.setFromUnitVectors(_b,w.d).multiply(_q);
}
const clamp_=(x,a,b)=>x<a?a:x>b?b:x;
/**
 * Toes bend up by half a right angle and not by a whole one, least of all in a sole; but never so little that they would go into the
 * road. feet: of footwear(). In shoes they do not bend down either, for the sole does not; they lie down on it (droop), and its fore
 * part goes with them. That lies only in what is drawn: the joint is where the sole is, and the walk reckons with the sole. lay false: the sole only, for toes that somebody else has bent.
 */
export function easeToes(pose,most,feet=null,lay=true){
  for(const [i,s] of ['L','R'].entries()){
    const F=pose.list[pose.at[s+'_Foot']],Z=pose.list[pose.at[s+'_Toe0']],shoe=feet?.[i];_q.copy(F.Q).multiply(_r.copy(F.Q0).invert());const rel=_r.copy(Z.Q0).invert().premultiply(Z.Q).premultiply(_i.copy(_q).invert());
    const pitch=Math.asin(clamp_(-_a.set(0,0,1).applyQuaternion(_q).y,-1,1)),bent=2*Math.acos(Math.min(1,Math.abs(rel.w))),up=(rel.w<0?-1:1)*rel.x<0;let to=bent;
    if(up&&bent>=most*.7){const a=most*.7;to=Math.min(bent,Math.max(a+most*.3*(1-Math.exp(-(bent-a)/(most*.3))),Math.min(bent,pitch)))}else if(!up&&shoe)to=Math.min(bent,.03);
    if(to<bent)rel.slerp(_i.identity(),1-to/bent);
    if(shoe){shoe.tip.position.copy(Z.P);shoe.tip.quaternion.copy(_q).multiply(rel);if(lay)Z.lies=shoe.droop>.004?shoe.lies??=new T.Quaternion().copy(Z.Q0).invert().multiply(_i.setFromAxisAngle(_a.set(shoe.f.z,0,-shoe.f.x),shoe.droop)).multiply(Z.Q0):null}else if(lay)Z.lies=null;
    if(to>=bent)continue;
    if(lay)pose.setQ(s+'_Toe0',_q.multiply(rel).multiply(Z.Q0));
  }
}
const _i=new T.Quaternion();
