// The Attic Ionic capital of the later fifth century, drawn as its mason laid it
// out: one hollow channel between fillets, wound three times into the eye. Both
// faces, the cushions behind them and the abacus follow from that one curve.
//
// Known. A corner capital carries volutes on two adjoining sides, the shared one
// turned out on the diagonal (Erechtheion, British Museum, Smith 1892, no. 408).
// In the Erechtheion a gilt bronze rose was set into a sunk eye (the same, under
// no. 445), over an egg and dart and a pearl string. Its base is .464 of the
// distance between the columns in the east porch, .398 in the north porch and
// .483 at the temple of Athena Nike (Coulton, JHS 99, 1979).
// Ours: the widening of the whorl, the depth of the channel, the number of
// flutes on the cushion, and the small palmettes.
import {surface,box,lathe,sweep,lerp,clamp} from './geom.js';

const TAU=Math.PI*2,turns=3,K=Math.SQRT1_2;
const count=(detail,lo,hi)=>Math.max(lo,Math.round(lerp(lo,hi,clamp(detail,0,1))));

/** Measures in lower diameters, upwards from the head of the shaft. */
export const capital=Object.freeze({
  height:.38, abacus:Object.freeze([1.36,1.12,.07]), top:.31,
  centre:.62, radius:.28, eye:.042, axis:.03, face:.5,
  // Echinus: pearls, eggs, and on the Erechtheion a plaited cushion above them.
  plain:Object.freeze({pearl:[0,.06],egg:[.06,.19]}),
  rich:Object.freeze({pearl:[0,.045],egg:[.045,.137],plait:[.137,.205]}),
  corner:Object.freeze({thick:.10,bend:.06,out:.32}),
});
const {centre,radius,eye,axis,face:front,top}=capital;

/** Outer edge of the whorl, a radians on from its highest point. */
export const whorl=a=>eye+(radius-eye)*Math.max(0,1-a/(TAU*turns))**1.42;
/** How far the face swells towards the eye. */
const swell=a=>.024*Math.max(0,a/(TAU*turns))**1.3;

// Section of the channel from the outer edge (0) to the next whorl (1):
// from, height, to, height, hollow, steps.
const sections={
  plain:[[0,-.012,.012,.030],[.012,.030,.15,.030],[.15,.030,.175,.012],[.175,.012,1,.012,.021,6]],
  rich:[[0,-.012,.01,.031],[.01,.031,.085,.031],[.085,.031,.10,.014],[.10,.014,.42,.014,.018,4],
    [.42,.014,.435,.026],[.435,.026,.485,.026],[.485,.026,.5,.017],[.5,.017,.515,.026],[.515,.026,.565,.026],
    [.565,.026,.58,.014],[.58,.014,1,.014,.018,4]],
};

/** Lower edge of the channel between the volutes, q = 0 in the middle and 1 over an eye. */
const channelFoot=(()=>{
  const end=axis+whorl(TAU),slope=(whorl(TAU-.01)-whorl(TAU+.01))/.02/whorl(TAU),sag=.034;
  return q=>{const t=1-Math.min(1,q);return end+slope*centre*(t*t*t-2*t*t+t)-sag*(3*t*t-2*t*t*t);};
})();

/** Plan of the outer face of a corner capital: straight, then turned out along the diagonal. */
const bent=(()=>{
  const {thick,bend,out}=capital.corner,x=front-thick*K,r=bend/Math.tan(Math.PI/8);
  const s1=x-bend,s2=s1+r*Math.PI/4;
  return {
    from:s1,to:s2,centre:s2+out-bend,
    middle:x+out*K+thick*K/2,
    at(s,h){
      if(s<=s1)return [s,front+h];
      if(s<s2){const a=(s-s1)/r;return [s1+(r-h)*Math.sin(a),front+r-(r-h)*Math.cos(a)];}
      const l=s-s2+bend;
      return [x+(l-h)*K,front+(l+h)*K];
    },
    /** How deep the stone is behind the face, down to the diagonal. */
    deep(s){
      const [x0,z0]=this.at(s,0),a=clamp((s-s1)/r,0,Math.PI/4);
      return Math.min(.30,(z0-x0)/(Math.cos(a)+Math.sin(a)));
    },
  };
})();

/**
 * One face with its volutes. place(x,y,h) puts a point of the flat face into space.
 * left, right: distance of the eyes from the middle; half: the left volute alone;
 * deep(x): how far the stone reaches back over the echinus.
 */
function drawFace(mb,place,{section,detail,flip,left=centre,right=centre,half=false,sunk=false,deep=()=>.30}){
  const first=count(detail,14,46),steps=[];
  for(const [k,share] of [1,.72,.5].entries())
    for(let i=0,n=Math.round(first*share);i<n;i++)steps.push(1+TAU*(k+i/n));
  steps.push(1+TAU*turns);
  // Between the eyes, with closer steps where a corner capital turns.
  const n0=count(detail,4,10),mid=[];
  if(right===left)for(let i=0;i<=n0;i++)mid.push(2*i/n0-1);
  else{
    for(let i=0;i<n0;i++)mid.push(-1+i/n0*(1+bent.from/right));
    for(let i=0,n=count(detail,3,8);i<=n;i++)mid.push(lerp(bent.from,bent.to,i/n)/right);
    mid.push(1);
  }
  const run=steps.map(t=>-t).reverse();
  if(!half)run.push(...mid.slice(1,-1),...steps);
  const lo=run[0],hi=run.at(-1),us=run.map(t=>(t-lo)/(hi-lo));
  const width=radius-whorl(TAU);
  const at=(t,v,h)=>{
    const a=Math.abs(t)-1,c=t<0?left:right;
    if(a<=0)return place(t*c,lerp(top,channelFoot(a+1),v),h);
    const r0=whorl(a),r1=whorl(a+TAU),r=lerp(r0,r1,v);
    return place(Math.sign(t)*(c+r*Math.sin(a)),axis+r*Math.cos(a),swell(a)+h*(.60+.40*(r0-r1)/width));
  };
  const strip=([v0,h0,v1,h1,hollow=0,n=1],where,range)=>{
    const rows=hollow?Math.max(2,Math.round(n*lerp(.5,1,detail))):1;
    surface(mb,(u,v,out)=>{
      const p=where(lerp(range[0],range[1],u),lerp(v0,v1,v),lerp(h0,h1,v)-hollow*Math.sin(Math.PI*v)**.85);
      out[0]=p[0];out[1]=p[1];out[2]=p[2];
    },1,rows,{us:range[2],flip,aux:(u,v)=>hollow?[.18+.62*Math.sin(Math.PI*v),0,.2,0]:h0===h1?[0,.5,.2,0]:[.5,0,.2,0]});
  };
  for(const s of section)strip(s,at,[lo,hi,us]);
  if(!half){
    // The fillet under the channel, and the bed behind it.
    const range=[-1,1,mid.map(t=>(t+1)/2)],w=whorl(TAU)-whorl(2*TAU);
    const below=(t,v,h)=>{const q=t*(t<0?left:right);return place(q,channelFoot(Math.abs(t))-v*w,lerp(h,-deep(q),clamp((-h-.02)/.28,0,1)));};
    const e=section[1][2],h=section[1][1];
    for(const s of [[0,-.012,.012,h],[.012,h,e,h],[e,h,e+.02,-.012],[e+.02,-.012,e+.02,-.30]])strip(s,below,range);
  }
  // The eyes: a button, or a sunk disc that takes a metal rose.
  const ring=count(detail,10,26),r=eye*1.02,base=swell(TAU*turns);
  const disc=sunk?[[1,-.01],[1,.027],[.80,.027],[.78,-.004],[0,-.004]]
    :detail<.3?[[1,-.01],[1,.024],[0,.034]]:[[1,-.01],[1,.020],[.86,.030],[.5,.037],[0,.039]];
  for(const s of half?[-1]:[-1,1])for(let i=1;i<disc.length;i++){
    const c=s<0?left:right;
    surface(mb,(u,v,out)=>{
      const a=u*TAU,q=r*lerp(disc[i-1][0],disc[i][0],v);
      const p=place(s*c+q*Math.sin(a),axis+q*Math.cos(a),base+lerp(disc[i-1][1],disc[i][1],v));
      out[0]=p[0];out[1]=p[1];out[2]=p[2];
    },ring,1,{closedU:true,flip,aux:[sunk&&i>2?.6:0,.3,.2,0]});
  }
}

/** Where the astragals of a cushion lie: their middle, half width, and share of the outline. */
export const cushion=Object.freeze({rim:.035,saddle:z=>.95-.11*(1-(z/(front-.035))**2),
  rich:Object.freeze([-.2325,0,.2325]),band:.021});

/** The cushion behind a volute, from one face to the other. */
function drawCushion(mb,place,{rich,detail,flip}){
  const e=front-cushion.rim,strips=[[front,1,e,1],[e,1,e,.95]],hollow=l=>.045*Math.min(1,l/.12);
  const rings=rich?cushion.rich:[-.035,.035],w=rich?cushion.band:.016;
  let z=e;
  for(const m of [...rings].reverse()){
    const a=cushion.saddle(m+w),b=cushion.saddle(m-w);
    strips.push([z,cushion.saddle(z),m+w,a,hollow(z-m-w),6],[m+w,a,m-w,b,-.034,3]);
    z=m-w;
  }
  strips.push([z,cushion.saddle(z),-e,.95,hollow(z+e),6],[-e,.95,-e,1],[-e,1,-front,1]);
  const n=count(detail,14,40);
  for(const [z0,r0,z1,r1,deep=0,k=1] of strips)surface(mb,(u,v,out)=>{
    const a=u*TAU,r=whorl(a)*(lerp(r0,r1,v)-deep*Math.sin(Math.PI*v));
    const p=place(centre+r*Math.sin(a),axis+r*Math.cos(a),lerp(z0,z1,v));
    out[0]=p[0];out[1]=p[1];out[2]=p[2];
  },n,k===1?1:Math.max(2,Math.round(k*lerp(.4,1,detail))),{flip,
    aux:(u,v)=>deep>0?[.12+.38*Math.sin(Math.PI*v),0,.2,0]:z0===z1?[.55,0,.2,0]:[0,.4,.2,0]});
}

/** Outline of a cushion at depth z: point and outward normal, a radians from its top. */
export function cushionEdge(a,z,lift=0){
  const r=whorl(a)*cushion.saddle(z)+lift;
  return {x:centre+r*Math.sin(a),y:axis+r*Math.cos(a),n:[Math.sin(a),Math.cos(a)]};
}

/**
 * Capital on the head of the shaft at y0, whose radius there is r1. Returns its height.
 * o.detail 0..1; o.rich: double channels, sunk eyes and fluted cushions, as on the
 * Erechtheion; o.corner: volutes on +Z and +X with the shared one between them;
 * o.banded: pearls, eggs and plait are laid on by ornament-bands.js, here only their bed.
 */
export function ionicCapital(mb,D,r1,y0,o={}){
  const detail=o.detail??1,rich=Boolean(o.rich),section=sections[rich?'rich':'plain'];
  const head=r1/D,sides=count(detail,20,56);
  mb.push();mb.translate(0,y0,0);mb.scale(D);
  // Pearl string and echinus.
  const {pearl,egg,plait}=capital[rich?'rich':'plain'],bed=o.banded?.965:1;
  const round=(y,r,h,n)=>Array.from({length:n+1},(_,i)=>{const a=Math.PI*(i/n-.5);return [(r+h/2*Math.cos(a))*bed,y+h/2+h/2*Math.sin(a),i===0||i===n?.6:.05,0];});
  lathe(mb,round(pearl[0],head*1.01,pearl[1],6),sides);
  const wide=plait?.585:.61,high=egg[1]-egg[0];
  const bell=v=>lerp(head*1.0,wide,Math.sin(v*Math.PI/2)**.9)*bed;
  if(o.banded||detail<.3)
    lathe(mb,Array.from({length:6},(_,i)=>[bell(i/5),egg[0]+high*i/5,.35*(1-i/5),0]),sides);
  else{
    const eggs=20;
    surface(mb,(u,v,out)=>{
      const a=u*TAU,k=(u*eggs)%1,oval=Math.max(0,1-((k-.5)/.38)**2)**.6;
      const r=bell(v)+Math.sin(Math.PI*v)*.02*(oval-.6*(1-oval));
      out[0]=r*Math.sin(a);out[1]=egg[0]+v*high;out[2]=r*Math.cos(a);
    },count(detail,60,160),count(detail,4,8),{closedU:true,
      aux:u=>{const k=(u*eggs)%1;return [(1-Math.max(0,1-((k-.5)/.38)**2)**.5)*.7,0,.2,0];}});
  }
  if(plait)lathe(mb,round(plait[0],.553,plait[1]-plait[0],8),sides);
  lathe(mb,[[wide*bed,plait?plait[1]:egg[1],.6,0],[.30,plait?plait[1]:egg[1],.6,0]],sides);

  const faces={section,detail,sunk:rich};
  const ahead=(x,y,h)=>[x,y,front+h],behind=(x,y,h)=>[-x,y,-front-h];
  const across=f=>(...p)=>{const [x,y,z]=f(...p);return [z,y,x];};
  const cushions={rich,detail};
  if(!o.corner){
    drawFace(mb,ahead,{...faces,flip:true});
    drawFace(mb,behind,{...faces,flip:true});
    drawCushion(mb,(x,y,z)=>[x,y,z],{...cushions,flip:false});
    drawCushion(mb,(x,y,z)=>[-x,y,z],{...cushions,flip:true});
  }else{
    const outer=(x,y,h)=>{const [a,b]=bent.at(x,h);return [a,y,b];};
    const west=(x,y,h)=>[x,y,-front-h],pillow=(x,y,z)=>[-x,y,z];
    for(const [turn,mirror] of [[f=>f,false],[across,true]]){
      drawFace(mb,turn(outer),{...faces,flip:!mirror,right:bent.centre,deep:x=>bent.deep(x)});
      drawFace(mb,turn(west),{...faces,flip:mirror,half:true});
      drawCushion(mb,turn(pillow),{...cushions,flip:!mirror});
    }
    // The heart of the block, seen where the two inner volutes cross.
    box(mb,[-.60,.19,-.60],[.46,top,.46],0,[.6,0,.2,0]);
    // The edge between the two faces of the diagonal volute.
    const n=count(detail,16,48),half=capital.corner.thick/2;
    surface(mb,(u,v,out)=>{
      const a=u*TAU*1.04,w=2*v-1,r=whorl(a)*(1-.05*(1-w*w)),s=bent.middle+r*Math.sin(a)*K;
      out[0]=s-w*half*K;out[1]=axis+r*Math.cos(a);out[2]=s+w*half*K;
    },n,count(detail,2,4),{flip:true,aux:(u,v)=>[.35*(1-(2*v-1)**2),0,.2,0]});
  }
  // Abacus: a quarter round under a narrow fillet.
  const h=capital.abacus[2],lap=.036;
  const edge=o.banded?[[-lap-.003,0,.4,0,true],[-.003,h*.86,.2,0,true],[0,h*.86,.2,0,true],[0,h,0,.4]]:detail<.3?[[-lap*.6,0,.3,0,true],[0,h*.5,0,0],[0,h,0,.4]]
    :[[-lap,0,.4,0,true],...Array.from({length:4},(_,i)=>{const a=(i+1)/4*Math.PI/2;return [-lap+lap*Math.sin(a),h*.70*(1-Math.cos(a)),.2,0,i===3];}),[0,h,0,.5]];
  sweep(mb,edge,abacusPath(o.corner),top,{closed:true});
  for(const up of [false,true]){
    const n=up?1:-1,y=up?top+h:top,m=o.corner?.52:0,aux=[up?0:.5,0,.2,0];
    const c=mb.v(m,y,m,0,n,0,aux),ids=abacusPath(o.corner,up?0:o.banded?lap+.003:detail<.3?lap*.6:lap).map(([x,z])=>mb.v(x,y,z,0,n,0,aux));
    ids.forEach((a,i)=>{const b=ids[(i+1)%ids.length];if(up)mb.t(c,b,a);else mb.t(c,a,b);});
  }
  mb.pop();
  return capital.height*D;
}

/**
 * The faces of a capital in its own frame, for whatever is painted or pinned on. at(q,h): plan
 * [x,z] of a point q along the face and h in front of it; eyes: where the volutes are centred;
 * hand: -1 where the face is drawn in mirror image. half: only the left volute is seen.
 */
export function capitalFaces({corner=false}={}){
  const ahead={at:(q,h)=>[q,front+h],eyes:[-centre,centre],hand:1};
  if(!corner)return [ahead,{at:(q,h)=>[-q,-front-h],eyes:[-centre,centre],hand:1}];
  const outer={at:bent.at,eyes:[-centre,bent.centre],hand:1};
  return [outer,{...outer,at:(q,h)=>bent.at(q,h).reverse(),hand:-1}];
}

/** Eyes of the volutes: position, and the outward direction of the face there. */
export function capitalEyes(o){
  const h=swell(TAU*turns);
  return capitalFaces(o).flatMap(({at,eyes})=>eyes.map(q=>{
    const [x,z]=at(q,h),[u,w]=at(q,h+1);
    return {at:[x,axis,z],out:[u-x,0,w-z]};
  }));
}

/** The cushions: place(x,y,z) as in cushionEdge, and -1 for a mirror image. */
export function capitalCushions({corner=false}={}){
  const left={place:(x,y,z)=>[-x,y,z],hand:-1};
  return [left,corner?{place:(x,y,z)=>[z,y,-x],hand:1}:{place:(x,y,z)=>[x,y,z],hand:1}];
}

/** Outline of the abacus, clockwise from above. That of a corner reaches out over the shared volute. */
export function abacusPath(corner=false,inset=0){
  const [w,d]=capital.abacus,lip=d/2-front;
  const turn=[.16,.4,.64,.88].map(t=>bent.from+(bent.to-bent.from)*t).concat(bent.centre+radius*.45).map(s=>bent.at(s,lip));
  const path=corner?[[-w/2,-w/2],[d/2,-w/2],...turn.map(([x,z])=>[z,x]),...turn.reverse(),[-w/2,d/2]]
    :[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];
  if(!inset)return path;
  return path.map((p,i)=>{
    const way=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[1]-a[1])/l,(a[0]-b[0])/l];};
    const a=way(path.at(i-1),p),b=way(p,path[(i+1)%path.length]),k=inset/(1+a[0]*b[0]+a[1]*b[1]);
    return [p[0]-(a[0]+b[0])*k,p[1]-(a[1]+b[1])*k];
  });
}

/** Section of an Attic base in lower diameters: middle and half height of each torus. */
export function baseSection(spread=1.365){
  const low=.0625,high=.0415,more=spread/2-.6825;
  return {low,high,lower:.62+more,scotia:.555+more*.72,upper:.53+more*.55,foot:2*low+.018+.085+.012};
}

/** Attic base: torus, hollow, torus. reeds: number of level flutes round the upper torus. */
export function atticBase(mb,D,o={}){
  const detail=o.detail??1,sides=count(detail,20,60),flat=o.plinth!==false?.17:0;
  const s=baseSection(o.spread),pr=[],y=flat,mid=y+2*s.low+.018;
  mb.push();mb.scale(D);
  if(flat)box(mb,[-.7,0,-.7],[.7,flat,.7],.012,[.1,0,.2,0]);
  const torus=(r,c,h,n,from=-1)=>{for(let i=0;i<=n;i++){const a=lerp(from,1,i/n)*Math.PI/2;pr.push([r+h*Math.cos(a),c+h*Math.sin(a),i===0?.5:0,0]);}};
  torus(s.lower,y+s.low,s.low,count(detail,5,12));
  pr.push([s.lower-.02,y+2*s.low+.005,.4,.3,true],[s.lower-.02,mid,.2,.3,true]);
  const n=count(detail,4,9);
  for(let i=1;i<=n;i++){
    const t=i/n;
    pr.push([lerp(s.lower-.02,s.scotia,t)-.048*Math.sin(Math.PI*t**.86),mid+.085*t,.62*Math.sin(Math.PI*t),0]);
  }
  pr.push([s.scotia,y+s.foot,.3,.3,true]);
  const c=y+s.foot+s.high;
  if(o.reeds&&detail>.45){
    // Hollows with sharp edges between them, as on the bases of the east porch.
    const m=o.reeds,k=5;
    for(let j=0;j<m;j++)for(let i=j?1:0;i<=k;i++){
      const a=((j+i/k)/m*1.9-.95)*Math.PI/2,h=s.high*(1-.17*Math.sin(Math.PI*i/k));
      pr.push([s.upper+h*Math.cos(a),c+h*Math.sin(a),.55*Math.sin(Math.PI*i/k),i===0||i===k?.6:0,i===k]);
    }
  }else torus(s.upper,c,s.high,count(detail,5,9));
  pr.push([.5,c+s.high+.004,.5,0,true]);
  lathe(mb,pr,sides,{streak:.2});
  mb.pop();
  return (c+s.high+.004)*D;
}
