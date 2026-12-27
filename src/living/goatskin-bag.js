// The rower's bag: one shape for the man who wears it (game/hero-gear.js), for
// the boy who runs off with it (folk-props.js) and for the ground between them.
// Hung from its mouth at 0; metres. Its flat side is -z, its front with the flap +z. Two tabs hold the rings of the strap at
// RINGS: there the wire of the ring lies in the bend of the tab. The rings themselves are drawn with the strap (game/hero-strap.js).
//
//   goatskinBag()   {pouch, flap}: two plain geometries, for whoever paints it in one colour
//   sewnBag(G)      the same bag piece by piece into a builder of game/hero-leather.js: seams, a hem all round, the thickness
//                   of the hide, tabs, rings, toggle, and the strigil in its mouth unless he carries that beside it
//   sewnStrigil(G)  the strigil alone, hung at 0 by a thong through its handle: a curved gutter of bronze and a grip of one bent strip
import * as T from 'three';

/** Where the two tabs hold the rings of the strap, and how big these are. */
export const RINGS=[[-.071,-.0005,0],[.071,-.0005,0]],RING=.0150;
/** The tabs are turned outwards by this, so that the ring behind him faces who walks behind him. */
export const TURN=.80;
const PI=Math.PI,smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},DEEP=.186;
// Goatskin falls in soft folds from where it is held: from the two rings, and all round from the gathered mouth.
const fold=(x,y)=>.0024*Math.sin(x*105+y*62+1.2*Math.sin(y*31))*smooth(y,-.150,-.050)*smooth(Math.abs(x),.012,.055)+.0013*Math.sin(x*41-y*170+2.*Math.sin(x*27))*smooth(y,-.02,-.075);
/** What is in it shows: the foot of a cup, a scraper on edge, two small hard things. */
const lump=(X,y)=>{const l=(x,h,r,k)=>k*Math.exp(-(((X-x)**2+(y-h)**2)/(r*r)));return l(.020,-.150,.034,.013)+l(-.040,-.125,.013,.008)+l(-.026,-.172,.012,.008)};
const body=t=>{const round=Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,(t-.52)/.48),2.6))),neck=.62+.38*Math.min(1,t/.30)**.7;return [round,neck]};
/** The skin of the pouch. a: 0 at its right seam, PI/2 in front; t: 0 the mouth, 1 below. */
export function pouchAt(a,t,out=new T.Vector3()){
  const [round,neck]=body(t),y=-.012-DEEP*t,cs=Math.cos(a),sn=Math.sin(a),pleat=1+.055*(1-Math.min(1,t/.45))*Math.sin(a*13)*(1+.4*Math.sin(a*5+1)),w=.084*neck*round*(1+(pleat-1)*.6)*(1+.10*t),d=.034*(.7+.6*t)*round*pleat;
  const l=lump(cs*.079,y),seam=.0016*Math.exp(-((sn*9)**2))*round,x=(w+seam)*Math.sign(cs)*Math.abs(cs)**.82;
  // Rounded where it is empty: the front sags a little to one side.
  return out.set(x,y+.004*Math.sin(cs*2.1+.6)*smooth(t,.5,.75)*(1-smooth(t,.75,1)),(d+((sn>0?l:l*.4)+fold(x,y))*round)*sn);
}
/** How far the front of the pouch stands out at x, y. */
function front(x,y){
  const t=Math.min(.99,Math.max(0,(-.012-y)/DEEP)),[round,neck]=body(t),w=.084*neck*round*(1+.10*t),c=Math.min(.995,Math.abs(x)/Math.max(.001,w))**(1/.82);
  return pouchAt(Math.acos(Math.sign(x)*c),t,_p).z;
}
const _p=new T.Vector3();
/** The flap: u -1…1 from side to side, t 0 at the back of the mouth … 1 at its lower edge. */
export function flapAt(u,t,out=new T.Vector3()){
  const w=.075*(1-.20*smooth(t,.35,1)*Math.abs(u)-.16*smooth(t,.7,1)*Math.abs(u)),drop=t*.122*(1-.30*u*u),y=-.003-Math.max(0,drop-.018)-.004*u*u,x=u*w,over=Math.min(1,drop/.020);
  const z=-.022+over*(.052+.014*Math.sin(Math.min(1,drop/.11)*2.2))*(1-.30*u*u)+.004;
  // Near the mouth the hide is too stiff to follow the pouch: it stands off in one bow.
  const bow=(.0275-.0120*u*u)*(1-smooth(-y,.028,.072)),on=front(x,Math.min(-.012,y)),lies=.5*(on+bow+Math.sqrt((on-bow)**2+2.5e-5))+.0032+.0015*Math.sin(u*3+t*4)+.0065*Math.exp(-(((Math.abs(x)-.053)/.020)**2))*smooth(y,-.060,-.040)*(1-smooth(y,-.040,-.022)),k=smooth(drop,.012,.036);
  // Off the edge of the mouth it comes down on the pouch in one bend.
  return out.set(x,y+.004*Math.sin(over*PI)*(1-u*u),z*(1-k)+Math.max(lies,z*.35+lies*.65)*k);
}

const plain=(at,m,n,closed)=>{
  const P=[],I=[],v=new T.Vector3(),k=closed?n:n+1;
  for(let j=0;j<=m;j++)for(let i=0;i<k;i++){at(i/n,j/m,v);P.push(v.x,v.y,v.z);if(j<m&&(closed||i<n)){const p=j*k+i,q=j*k+(i+1)%k;I.push(p,q,p+k,q,q+k,p+k)}}
  const g=new T.BufferGeometry();g.setIndex(I);g.setAttribute('position',new T.Float32BufferAttribute(P,3));return g;
};
export function goatskinBag(){
  const pouch=plain((i,t,v)=>pouchAt(i*2*PI,t,v),22,36,true),flap=plain((i,t,v)=>flapAt(1-i*2,t,v),10,16,false);
  for(const q of [pouch,flap])q.computeVertexNormals();return {pouch,flap};
}

/** weights: what all of it hangs on, [[joint, 1]]. */
export function sewnBag(G,{hide=0x8a5a34,lid=0x6d4224,thong=0x4c2c18,bone=0xcdbb92,bronze=0x9a7434,weights=[[0,1]],strigil=true,hinge=null}={}){
  const V=T.Vector3,c=x=>new T.Color(x),A=c(hide),L=c(lid),e=1e-3,a=new V(),b=new V(),p0=new V(),N=(at,u,t,out,sign=1)=>{at(u+e,t,a).sub(at(u-e,t,b));const du=a.clone();at(u,Math.min(1,t+e),a).sub(at(u,Math.max(0,t-e),b));return out.crossVectors(du,a).normalize().multiplyScalar(sign)};
  // ---- the pouch: two halves sewn at the sides, the seam turned out; inside it is dark ----
  const M=40,K=72,grid=[];
  for(let i=0;i<=K;i++){
    const w=i/K*2*PI,line=[],side=Math.min(Math.abs(Math.sin(w/2)),Math.abs(Math.cos(w/2)));
    for(let j=-3;j<=M;j++){
      const t=Math.max(0,j/M),p=pouchAt(w,t);if(p.z>0)p.z*=.60+.40*smooth(t,0,.20);const n=N(pouchAt,w,Math.min(.985,Math.max(.012,t)),new V(),1);if(j===M)n.set(0,-1,0);if(n.dot(a.set(p.x,0,p.z))<0&&t<.8)n.negate();
      const [round]=body(t),sew=side*2*.05*round+.0004;let light=.60+.40*smooth(t,.0,.12),in_=t<.06?t*DEEP+.0002:sew;
      if(j<0){const k=[.88,.66,.0][j+3===0?2:j+3===1?1:0];p.multiplyScalar(k);p.y=-.012-[.004,.016,.030][-j-1];n.set(0,1,0);light=[.5,.2,.08][-j-1];in_=.02}
      line.push({p,n,colour:A,u:(Math.cos(w)*.079)*(Math.sin(w)>=0?1:-1),v:p.y,edge:1-Math.min(1,in_/.03),half:.03,dust:.10+.30*smooth(t,.55,1),shade:light*(1-.30*Math.exp(-((in_-.0065)**2)/1e-5)*(t>.06?1:0)),weights,stitch:t>.06?1:0});
    }
    grid.push(line);
  }
  G.sheet(grid,{levels:[[1,1],[1,2],[4,4]]});
  // ---- the flap, with a face, an edge and a back ----
  if(hinge)hinge.face=G.n;
  const m=22,n=26,H=.0026,face=[],back=[],rim=[],gap=(u,t)=>Math.max(.0002,Math.min((1-Math.abs(u))*.066,(1-t)*.115)),at=(i,j)=>{const u=i/n*2-1,t=j/m,p=flapAt(u,t),q=N(flapAt,Math.min(.98,Math.max(-.98,u)),Math.min(.98,Math.max(.02,t)),new V(),-1);return {p,q,u,t}};
  const cell=(o,lift,sign,light)=>({p:o.p.clone().addScaledVector(o.q,lift),n:o.q.clone().multiplyScalar(sign),colour:L,u:o.u*.075,v:o.t*.12,edge:1-Math.min(1,gap(o.u,o.t)/.03),half:.03,dust:.10,shade:light,weights,stitch:1});
  for(let i=0;i<=n;i++){const f=[],k=[];for(let j=0;j<=m;j++){const o=at(i,j);f.push(cell(o,H,1,1));k.push({...cell(o,0,-1,.35),stitch:0})}face.push(f);back.push(k)}
  G.sheet(face,{levels:[[1,1],[2,2],[4,5]]});G.sheet(back,{levels:[[2,2],null,null]});
  const loop=[];for(let j=0;j<=m;j++)loop.push([0,j]);for(let i=1;i<=n;i++)loop.push([i,m]);for(let j=m-1;j>=0;j--)loop.push([n,j]);
  loop.forEach(([i,j],k)=>{const o=at(i,j),x=at(...loop[Math.max(0,k-1)]).p,y=at(...loop[Math.min(loop.length-1,k+1)]).p,out=new V().crossVectors(y.clone().sub(x),o.q).normalize();rim.push([0,.35,.75,1].map((f,r)=>({p:o.p.clone().addScaledVector(o.q,H*f).addScaledVector(out,[0,.0008,.0008,0][r]),n:out.clone().multiplyScalar([.6,1,.9,.4][r]).addScaledVector(o.q,[-.8,0,.5,.9][r]).normalize(),colour:L,u:k*.005,v:f*.003,edge:.95,half:.03,dust:.05,shade:[.5,.9,1.05,1.05][r],weights,stitch:0})))});
  G.sheet(rim,{levels:[[1,1],[2,3],null]});
  if(hinge)hinge.edge=G.n;
  // ---- a bone toggle in a loop of thong ----
  const tip=flapAt(0,.93),low=-.137,z=front(0,low),bz=z+.0060;
  G.solid(new T.CapsuleGeometry(.0040,.020,4,10).rotateZ(PI/2),new T.Matrix4().makeTranslation(0,low,bz),{colour:bone,weights,most:1});
  if(hinge)hinge.loop=G.n;
  for(const s of [-1,1])G.thong([new V(s*.0045,tip.y+.010,tip.z+.0030),new V(s*.0050,tip.y-.006,tip.z+.0045),new V(s*.0048,low+.002,bz+.0052),new V(s*.0030,low-.005,bz+.0010),new V(0,low-.003,z+.0006)],{wide:.0030,thick:.0022,colour:thong,weights,n:14,levels:2});
  if(hinge)hinge.end=G.n;
  for(const s of [-1,1])G.thong([new V(s*.001,low,bz+.0041),new V(s*.0012,low-.0046,bz),new V(s*.0008,low-.001,z)],{wide:.0026,thick:.0020,colour:thong,weights,n:6,levels:1});
  // ---- a tab on each side holds a ring ----
  // From the front over the wire of the ring to the back, sewn down on both sides of the seam.
  for(const [rx,ry] of RINGS){
    const k=Math.sign(rx),f=front(k*.062,-.050)+.0016,r=.0036,o=(x,y,z)=>{const a=TURN*smooth(y,-.040,-.012),d=x-.0708;return new V(k*(.0708+d*Math.cos(a)+z*Math.sin(a)),y,z*Math.cos(a)-d*Math.sin(a))};
    G.thong([o(.0600,-.060,f+.0006),o(.0618,-.046,f+.0012),o(.0655,-.026,.0110),o(.0690,-.010,.0058),o(.0708,ry,r),o(.0710,ry+r,0),o(.0708,ry,-r),o(.0690,-.010,-.0058),o(.0655,-.026,-.0100),o(.0618,-.046,-.0165),o(.0600,-.060,-.0185)],{wide:.0190,thick:.0024,colour:lid,weights,normal:new V(0,0,1),n:34,sides:8,levels:3});
    G.solid(new T.SphereGeometry(.0034,8,5).scale(1,1,.45),new T.Matrix4().makeTranslation(k*.0625,-.044,f+.0024),{colour:bronze,weights,metal:true,most:1});
  }
  // ---- the strigil: a gutter of bronze that ends in a flat handle, bent back on itself ----
  if(strigil){
    const h=[[.046,-.075,-.004],[.050,-.030,-.008],[.056,.020,-.010],[.062,.058,-.010],[.0665,.070,-.010],[.0725,.066,-.010],[.0735,.050,-.010],[.0705,.012,-.010],[.0675,-.012,-.010]].map(q=>new V(...q));
    G.thong(h,{wide:.0118,thick:.0026,colour:bronze,weights,normal:new V(1,0,0),n:34,sides:8,metal:true,dust:.18});
    // The leaf at the end of the handle, riveted to it.
    G.solid(new T.SphereGeometry(.0034,8,5).scale(.55,1.7,1.5),new T.Matrix4().makeTranslation(.0690,-.002,-.010),{colour:bronze,weights,metal:true,most:1});
  }
}
/** Handle: a strip 13 mm wide bent into a long loop. Blade: a gutter 24 mm wide and 7 deep that bends forward like a sickle, its edges bright. */
export function sewnStrigil(G,{bronze=0xa87a34,thong=0x4c2c18,weights=[[0,1]]}={}){
  const V=T.Vector3,c=new T.Color(bronze),P=q=>q.map(x=>new V(0,x[0],x[1]));
  G.thong(P([[.002,.000],[-.012,.0035],[-.026,.0040],[-.0335,.000],[-.026,-.0035],[-.012,-.0030],[.001,-.0010]]),{wide:.0034,thick:.0024,colour:thong,weights,normal:new V(1,0,0),n:18,levels:2});
  const top=-.030;
  G.thong(P([[top-.128,.0024],[top-.108,.0030],[top-.080,.0062],[top-.045,.0086],[top-.012,.0072],[top-.0005,.0016],[top-.010,-.0050],[top-.045,-.0078],[top-.082,-.0072],[top-.106,-.0030],[top-.124,-.0002]]),{wide:.0130,thick:.0022,colour:bronze,weights,normal:new V(0,0,1),n:40,sides:8,metal:true,dust:.05});
  // The gutter. s along it, from the neck to its round tip.
  const curve=new T.CatmullRomCurve3(P([[top-.112,-.0012],[top-.132,.0006],[top-.162,.0085],[top-.190,.0260],[top-.208,.0500],[top-.213,.0680]])),n=22,m=12,face=[],back=[],p=new V(),t=new V(),side=new V(1,0,0),out=new V();
  for(let i=0;i<=n;i++){
    const s=i/n;curve.getPointAt(s,p);curve.getTangentAt(s,t);out.crossVectors(side,t).normalize();if(out.z>0)out.negate(); // its back looks away from where it bends to
    const w=(.0064+.0061*smooth(s,.0,.26))*Math.sqrt(Math.max(.0025,1-Math.max(0,(s-.86)/.14)**2)),d=.0074*(.10+.90*smooth(s,.02,.40))*Math.sqrt(Math.max(.02,1-Math.max(0,(s-.80)/.20)**2)),f=[],k=[];
    for(let j=0;j<=m;j++){const a=j/m*2-1,x=w*a,h=d*(1-a*a),q=p.clone().addScaledVector(side,x).addScaledVector(out,h),N=out.clone().multiplyScalar(w).addScaledVector(side,2*d*a).normalize();const at={colour:c,u:s*.12,v:x,edge:a,half:-Math.max(.004,w),dust:.12*(1-Math.abs(a)),weights};f.push({...at,p:q.clone().addScaledVector(N,.0009),n:N,shade:1});k.push({...at,p:q.clone().addScaledVector(N,-.0003),n:N.clone().negate(),shade:.62})}
    face.push(f);back.push(k);
  }
  G.sheet(face,{levels:[[1,1],[2,2],[6,4]]});G.sheet(back,{levels:[[1,1],[2,2],[6,4]]});
  for(const y of [-.114,-.123])G.solid(new T.SphereGeometry(.0021,7,5).scale(1,1,.6),new T.Matrix4().makeTranslation(0,top+y,.0040),{colour:bronze,weights,metal:true,most:0});
}
