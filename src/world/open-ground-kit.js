// What people do with the open strips between the houses: a kitchen garden with
// its well sweep, a few fruit trees behind a low wall, a building site, a pen for
// goats, a washing place, drying boards, firewood, hives, the rubbish heap.
// Each is one model and one draw, streamed like the other trades
// (city/public-places.js); where they stand is in data/open-ground.js.
//
// Attested: the sweep (kelonion, Herodotos 1.193 and 6.119); clay hives, set by
// law three hundred feet from a neighbour's (Plutarch, Solon 23) and found in
// Attica from the fifth century on; tiles, lime and mud brick in the building
// accounts; dung, sherds and sweepings carried out by the koprologoi, not to be
// dropped within ten stades of the wall (Ath. Pol. 50.2), so the heaps here
// wait for the cart. Conjecture: every spot, and how each place is laid out.
// Metres, ground at y = 0, front towards +z. Linear colours.
import {BoxGeometry,BufferGeometry,CylinderGeometry,Float32BufferAttribute,LatheGeometry,RingGeometry,Vector2} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {kit} from './sanctuary-surface.js';
import {blockStone} from './block-stone.js';
import {hungCloth,jar,stackWood,stool} from './trade-parts.js';

const wood=[.20,.125,.066],pale=[.37,.265,.155],bark=[.115,.083,.055],clay=[.46,.20,.093],buff=[.52,.36,.20],soot=[.024,.021,.019],poros=[.50,.42,.30],lime=[.72,.70,.65],
  willow=[.27,.175,.078],rush=[.20,.175,.075],linen=[.56,.50,.38],hemp=[.41,.31,.17],straw=[.52,.39,.17],ash=[.30,.285,.265],water=[.05,.075,.07],earth=[.105,.066,.040],mud=[.30,.225,.145],brick=[.40,.31,.20];
const dyes=[[.56,.50,.38],[.27,.085,.065],[.40,.29,.13],[.13,.17,.21],[.60,.55,.44],[.30,.33,.15]];
const TAU=2*Math.PI;

// From some thirty metres off, without the small things and with plain fences.
let far=false;
const slab=(k,w,h,d,c,p,r)=>k.add(new BoxGeometry(w,h,d),c,p,r);
// One field stone as it lies in a wall: a swelling face towards +z with an uneven outline, its edges worn round by weather and
// by the plough, and where it once broke a flatter place or two whose edges are worn as well. Its back is in the wall and is
// not drawn. The light on it is that of the round form and not of the few triangles it is drawn with.
const SIDES=9;
function fieldStone(rng){
  const n=7,rim=[],step=[],high=[],turn=rng.range(-.2,.2);
  for(let i=0;i<n;i++){rim.push(turn*rng.range(.5,1));step.push(rng.range(.90,1.05));high.push([rng.range(.56,.80),rng.range(.72,1)])}
  const lean=[rng.range(-.2,.2),rng.range(-.2,.2)],top=rng.range(.86,1.12);
  // Round the stone the seven draws run into each other without a corner.
  const along=(l,a)=>{const f=((a/TAU*n-.5)%n+n)%n,i=Math.floor(f),u=f-i,w=u*u*(3-2*u);return l[i]*(1-w)+l[(i+1)%n]*w};
  const breaks=[0,2,5].map((i,j)=>{const a=(i+.5)/n*TAU+9*rim[i],d=.72+1.6*(high[i][0]-.56);return [Math.cos(a)*d,Math.sin(a)*d,.70+.10*j+.75*(high[i][1]-.72)]});
  const lies=(x,y)=>{
    const r=Math.hypot(x,y);let z=top*Math.pow(Math.max(0,1-Math.pow(Math.min(1,r),2.3)),1/2.1)*(1+lean[0]*x+lean[1]*y);
    // A break is a plane across the round form; the two meet in a worn edge, never in a sharp one.
    for(const [u,v,h] of breaks){const q=h-.80*(u*x+v*y),e=.07,k=Math.max(0,Math.min(1,.5+.5*(q-z)/e));z=q*(1-k)+z*k-e*k*(1-k)}
    return Math.max(0,z);
  };
  const at=(a,r)=>{const c=Math.cos(a),s=Math.sin(a),q=along(step,a)/Math.pow(Math.abs(c)**3.2+Math.abs(s)**3.2,1/3.2);return [c*r,s*r,q]};
  const point=(a,r)=>{const [x,y,q]=at(a,r);return [x*q,y*q,r>.999?0:lies(x,y)]};
  const normal=(a,r)=>{
    const [x,y,q]=at(a,r),e=.035,zx=(lies(x+e,y)-lies(x-e,y))/(2*e*q),zy=(lies(x,y+e)-lies(x,y-e))/(2*e*q);
    let m=[-zx,-zy,1],l=Math.hypot(...m);m=m.map(v=>v/l);if(r<.999)return m;m=[Math.cos(a)*.97,Math.sin(a)*.97,.24];return m;
  };
  const p=[],N=[],put=(...l)=>{for(const [a,r] of l){p.push(...point(a,r));N.push(...normal(a,r))}},O=[],R=[];
  // The ring between the rim and the middle runs in and out, so that its nine points lie where the form turns.
  for(let i=0;i<SIDES;i++){O.push((i+.5)/SIDES*TAU+rim[i%n]*.6);R.push(i%3===1?.60:.80)}O.push(O[0]+TAU);R.push(R[0]);
  for(let i=0;i<SIDES;i++){const a=O[i],b=O[i+1],q=R[i],r=R[i+1];put([a,1],[b,1],[b,r],[a,1],[b,r],[a,q],[a,q],[b,r],[0,0])}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('normal',new Float32BufferAttribute(N,3));return g;
}
const fields=[[.40,.365,.30],[.35,.335,.295],[.44,.385,.29],[.33,.30,.255],[.42,.345,.265]];
/**
 * Dry-stone wall from a to b, its foot at y0: field stones as they were cleared
 * from the ground, large ones low, small ones in the gaps, an uneven row on top.
 * No two courses keep a joint or a height. `outer` leaves out the inner side,
 * where the wall holds earth: outward is then to the right of the way from a to b.
 */
export function dryWall(k,[x0,z0],[x1,z1],high,{y0=-.22,thick=.32,outer=false}={}){
  const L=Math.hypot(x1-x0,z1-z0),u=(x1-x0)/L,v=(z1-z0)/L,turn=-Math.atan2(v,u),r=k.rng,h=high-y0;
  const at=(s,y,o)=>[x0+u*s-v*o,y,z0+v*s+u*o],tint=()=>{const c=fields[r.random()*fields.length|0],q=r.range(.80,1.14);return c.map(e=>e*q)};
  k.as('rock',()=>{
    // Earth and rubble in the heart of it, in shade behind the stones.
    slab(k,L,h-.07,thick*.62,[.15,.125,.095],at(L/2,y0+(h-.07)/2,0),[0,turn,0]);
    for(const side of outer?[1]:[1,-1]){
      const yaw=turn+(side>0?0:Math.PI),out=thick*.30;
      for(let y=y0,row=0;y<high-.10;row++){
        const tall=Math.min(high-.05-y,r.range(.19,.29)*(y<high-.55?1.2:.92));
        for(let s=-r.range(0,.22);s<L-.04;){
          const l=r.range(.18,.56)*(y<high-.55?1.25:1),e=Math.min(l,L+.06-s),c=s+e/2,q=r.range(.84,1.12);
          if(e>.08)k.add(fieldStone(r),tint(),at(c,y+tall/2+r.range(-.018,.018),side*out),[0,yaw+r.range(-.08,.08),r.range(-.09,.09)],[e*.52,tall*.53*q,r.range(.075,.125)],.10);
          // A chip wedged into the joint now and then.
          if(y>high-.6&&r.random()<.3){const b=r.range(.03,.055);k.add(fieldStone(r),tint(),at(s+e,y+r.range(.02,.05),side*(out+.05)),[0,yaw,r.range(-.6,.6)],[b*1.4,b,.045],.10)}
          s+=l*.97;
        }
        y+=tall*.94;
      }
    }
    // Flat stones on top, laid across, some proud and some sunk.
    for(let s=-.03;s<L-.03;){
      const l=Math.min(L+.05-s,r.range(.20,.46));if(l<.07)break;
      const g=fieldStone(r);g.rotateX(-Math.PI/2);
      k.add(g,tint(),at(s+l/2,high-.085+r.range(-.022,.022),r.range(-.02,.02)),[r.range(-.07,.07),turn+r.range(-.12,.12),r.range(-.06,.06)],[l*.53,r.range(.075,.12),thick*r.range(.56,.66)],.10);
      s+=l*.98;
    }
  });
}
function stones(k,a,b,high){
  if(!far)return dryWall(k,a,b,high);
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),turn=-Math.atan2(b[1]-a[1],b[0]-a[0]);
  k.as('rock',()=>slab(k,L,high+.2,.3,[.36,.33,.275],[(a[0]+b[0])/2,high/2-.1,(a[1]+b[1])/2],[0,turn,0]));
}
// Hurdle: stakes with split willow woven between them.
function hurdle(k,[x0,z0],[x1,z1],high=.85){
  const L=Math.hypot(x1-x0,z1-z0),n=Math.max(2,Math.round(L/.62)),at=t=>[x0+(x1-x0)*t,z0+(z1-z0)*t],v=(z1-z0)/L,u=(x1-x0)/L,r=k.rng;
  if(far)return k.as('wood',()=>slab(k,L,high,.04,willow,[(x0+x1)/2,high/2,(z0+z1)/2],[0,-Math.atan2(v,u),0]));
  k.as('wood',()=>{
    for(let i=0;i<=n;i++){const [x,z]=at(i/n);k.rod([x,-.2,z],[x+r.range(-.03,.03),high+r.range(-.04,.16),z+r.range(-.03,.03)],.024,bark,5,.017)}
    for(let y=.10,row=0;y<high-.04;y+=.105,row++)for(let i=0;i<n;i++){
      const a=at(i/n),b=at((i+1)/n),e=((i+row)%2?1:-1)*.026;
      const l=L/n+.02;slab(k,l,.074,.024,row%3?willow:pale,[(a[0]+b[0])/2,y+r.range(-.012,.012),(a[1]+b[1])/2],[0,-Math.atan2(v,u)+2*e/l,r.range(-.03,.03)]);
    }
  });
}
// A fence round w by d with a way in at the front, g wide, its middle at x = m.
const round=(draw,k,w,d,m,g,high)=>{for(const [a,b] of [[[-w,-d],[w,-d]],[[-w,-d],[-w,d]],[[w,-d],[w,d]],[[-w,d],[m-g/2,d]],[[m+g/2,d],[w,d]]])if(Math.hypot(b[0]-a[0],b[1]-a[1])>.4)draw(k,a,b,high)};
// Loose stuff lying in a low heap.
function heap(k,x,z,r,h,n,draw){if(far)n=n/5|0;for(let i=0;i<n;i++){const a=i*2.4,q=Math.sqrt((i+.3)/n);draw(x+Math.cos(a)*q*r,h*(1-q*q)*k.rng.range(.72,1),z+Math.sin(a)*q*r*.86,a,q)}}
// What was shovelled out here: a rounded top, lumps and runnels, a foot that has
// slumped and lies thin and dusty on the soil, with some that rolled farther.
function mound(k,made,c,x,z,r,h){
  const rings=far?4:16,sides=far?12:44,p=[],index=[],dust=c.map((v,i)=>v*.45+[.33,.26,.17][i]*.55),seed=x*3.7+z*1.9+20;
  const lie=(u,v)=>{const a=Math.atan2(v,u),q=Math.hypot(u,v)/(r*(1.06+.24*(lump(1.4*Math.cos(a)+seed,1.4*Math.sin(a)+seed)-.5))),run=.5+.5*Math.sin(9*a+5*lump(u*2+seed,v*2));
    return h*(1.02*Math.exp(-3.4*q*q)-.034)*(1-.10*run*ease(.1,.5,q))+h*.13*(lump(u*5+seed,v*5)-.5)*ease(1.1,.5,q)+.030*(lump(u*17+seed,v*17)-.5)*ease(1.15,.8,q)-.010};
  for(let j=0;j<=rings;j++)for(let i=0;i<sides;i++){const a=(i+.5*(j%2))/sides*TAU,q=1.32*r*Math.max(.004,(j/rings)**.9),u=Math.cos(a)*q,v=Math.sin(a)*q;p.push(u,lie(u,v)-(j===rings?.10:0),v)}
  for(let j=0;j<rings;j++)for(let i=0;i<sides;i++){const n=(i+1)%sides,a=j*sides+i,b=j*sides+n,d=a+sides,e=b+sides;index.push(...(j%2?[a,b,e,a,e,d]:[a,b,d,b,e,d]))}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setIndex(index);g.computeVertexNormals();
  const local=index.flatMap(i=>p.slice(3*i,3*i+3));
  k.as(made==='plaster'?'earth':made,()=>paintOver(k.add(g,c,[x,0,z],[],1,0),local,(u,y,v)=>{
    const n=.55*lump(u*6+seed,v*6+9*y)+.45*lump(u*21,v*21+30*y);
    return blend(c.map(q=>q*(.72+.42*n)),dust,(1-ease(0,.13*h+.03,y+.05*(n-.5)))*.95);
  }));
  if(!far)k.as(made==='plaster'?'earth':made,()=>{for(let i=0;i<70;i++){const a=i*2.4,q=r*(i%3?k.rng.range(.72,1.35):k.rng.range(.2,.9)),u=Math.cos(a)*q,v=Math.sin(a)*q,s=k.rng.range(.008,.030)*(i%9?1:1.7);
    k.ball(s,blend(c.map(o=>o*k.rng.range(.75,1.05)),dust,.3),[x+u,Math.max(0,lie(u,v))+.3*s,z+v],[k.rng.range(.8,1.4),k.rng.range(.5,.85),1],[a,2*a,0],0)}});
}
// A low bank of hoed earth, drawn up round a trunk to hold the water: uneven in
// width and height, damp within, a few clods left on it.
function wateringRing(k,x,z){
  const bank=(a,r)=>{const at=.78+.05*Math.sin(2*a+x)+.03*Math.sin(5*a+z),t=(r-at)/(r<at?.13:.19);return (.068+.018*Math.sin(3*a+2*z)+.010*Math.sin(7*a+x))*Math.exp(-t*t)};
  for(const [r0,r1,rows,c] of [[.02,.68,4,[.205,.158,.098]],[.68,1.16,8,[.285,.222,.140]]]){
    const g=new RingGeometry(r0,r1,30,rows).rotateX(-Math.PI/2),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const X=p.getX(i),Z=p.getZ(i),r=Math.hypot(X,Z),a=Math.atan2(Z,X);p.setY(i,.010+bank(a,r)-.05*Math.max(0,(r-1)/.16)**2)}
    g.computeVertexNormals();k.as('earth',()=>k.add(g,c,[x,0,z]));
  }
  k.as('earth',()=>{for(let i=0;i<11;i++){const a=i*2.4+x,r=.74+.24*k.rng.random();k.ball(k.rng.range(.018,.042),[.26,.20,.125],[x+Math.cos(a)*r,bank(a,r)+.012,z+Math.sin(a)*r],[1.2,.7,1],[a,a*2,0],0)}});
}
// A refuse heap grew basket by basket: several low tips beside and over each
// other, with a rim that runs out into the ground at a different width all round.
const lump=(x,z)=>{const s=(i,j)=>{const q=Math.sin(i*127.1+j*311.7)*43758.5453;return q-Math.floor(q)},i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return (s(i,j)*(1-a)+s(i+1,j)*a)*(1-b)+(s(i,j+1)*(1-a)+s(i+1,j+1)*a)*b};
const tips=[[-.45,-.42,.95,.34],[.30,-.55,.80,.27],[-.05,.12,.85,.25],[.80,.10,.60,.22],[-1.45,.45,.66,.15]];
function tipHeight(x,z,v){
  let h=0;const X=x+.16*(lump(x*2.3+v*7,z*2.3)-.5),Z=z+.16*(lump(x*2.3,z*2.3+9+v*7)-.5);
  // The larger one counts, softly, so that the hollows between them stay.
  for(const [a,b,r,e] of tips){const q=Math.hypot(X-a,Z-b)/r;h=Math.hypot(h,e*Math.max(0,1-q*q)**1.35)}
  return h*.92+.075*(lump(x*3.1+20,z*3.1+v)-.5)+.035*(lump(x*8.3,z*8.3+4)-.5)-.045;
}
// Paint a finished part point by point; `how` gets the place on the part as it was made.
const paintOver=(out,local,how)=>{const c=out.attributes.color;for(let i=0;i<c.count;i++){const q=how(local[3*i],local[3*i+1],local[3*i+2]);c.setXYZ(i,...q)}return out};
const blend=(a,b,t)=>{const q=Math.max(0,Math.min(1,t));return a.map((v,i)=>v+(b[i]-v)*q)},ease=(a,b,v)=>{const q=Math.max(0,Math.min(1,(v-a)/(b-a)));return q*q*(3-2*q)};
function refuse(k,v){
  const rings=far?6:26,sides=far?16:72,p=[],index=[];
  for(let j=0;j<=rings;j++)for(let i=0;i<sides;i++){
    const a=(i+.5*(j%2))/sides*TAU,q=Math.max(.004,j/rings)*(1+.16*(lump(3*Math.cos(a)+7,3*Math.sin(a)+v)-.5)),x=-.15+Math.cos(a)*2.15*q,z=-.10+Math.sin(a)*1.55*q;
    p.push(x,tipHeight(x,z,v)-(j===rings?.12:0),z);
  }
  for(let j=0;j<rings;j++)for(let i=0;i<sides;i++){const n=(i+1)%sides,a=j*sides+i,b=j*sides+n,c=a+sides,d=b+sides;for(const f of j%2?[[a,b,d],[a,d,c]]:[[a,b,c],[b,d,c]])if(Math.max(...f.map(e=>p[3*e+1]))>-.04)index.push(...f)}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setIndex(index);g.computeVertexNormals();
  const local=index.flatMap(i=>p.slice(3*i,3*i+3));
  // Ash where the hearths were emptied, dung and straw, earth that dried pale, and
  // along the rim the dust of the yard drifted over it: there one runs into the other.
  k.as('earth',()=>paintOver(k.add(g,[.165,.118,.076],[0,0,0],[],1,0),local,(x,y,z)=>{
    const n=lump(x*4.1+3,z*4.1+v),f=lump(x*13,z*13),m=.6*n+.4*f,q=Math.hypot(x-.80,z-.10)/.60+1.1*(m-.5);
    let c=blend([.112,.082,.054],[.195,.146,.095],ease(.25,.75,m));
    c=blend(c,[.225,.170,.095],.7*ease(.55,.75,lump(x*1.7+40,z*1.7)+.4*(f-.5)));
    c=blend(c,blend([.150,.142,.132],[.270,.258,.240],f),1-ease(.62,1.05,q));
    return blend(c,[.335,.262,.172],1-ease(-.02,.085,y+.07*(m-.5)));
  }));
  if(far)return;
  // Clods, grit and cinders, thick at the rim and thinner out on the ground.
  k.as('earth',()=>{for(let i=0;i<130;i++){
    const a=k.rng.range(0,TAU),q=i%3?k.rng.range(.72,1.12):k.rng.random(),x=-.15+Math.cos(a)*1.95*q,z=-.10+Math.sin(a)*1.42*q,r=k.rng.range(.008,.030)*(i%7?1:1.5),c=[[.20,.150,.098],[.30,.235,.155],[.13,.095,.062],[.075,.066,.058],[.34,.29,.21]][i%5];
    k.ball(r,c,[x,Math.max(0,tipHeight(x,z,v))+.25*r,z],[k.rng.range(.8,1.4),k.rng.range(.5,.8),1],[a,3*a,0],0);
  }});
}
// A withered strip of leaf or peel: thin at both ends, arched and curled.
function peel(k,[x,y,z],l,w,c){
  const n=5,a=k.rng.range(0,TAU),curl=k.rng.range(.3,1.5)*(k.rng.random()<.5?-1:1),rise=l*k.rng.range(.10,.42),roll=k.rng.range(-.5,.5),rows=[],p=[];
  for(let i=0;i<=n;i++){const t=i/n*2-1,e=a+curl*t,s=l*t,b=w*Math.sqrt(Math.max(0,1-t*t*.96));
    const m=[x+Math.cos(e)*s,y+rise*(1-t*t)*.6+rise*.5*Math.max(0,t)**3,z+Math.sin(e)*s];
    rows.push([[m[0]-Math.sin(e)*b,m[1]+roll*b,m[2]+Math.cos(e)*b],[m[0]+Math.sin(e)*b,m[1]-roll*b,m[2]-Math.cos(e)*b]])}
  for(let i=1;i<=n;i++){const [a0,b0]=rows[i-1],[a1,b1]=rows[i];p.push(...a0,...a1,...b0,...b0,...a1,...b1,...a0,...b0,...a1,...b0,...b1,...a1)}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.computeVertexNormals();k.add(g,c,[0,0,0],[],1,.18,.10);
}
// The belly has a hole with a ragged edge; earth clings to what lay below.
const HOLE=2.0;
function brokenJar(k,at,turn){
  const sides=far?12:26,out=[[.085,0],[.105,.012],[.150,.10],[.245,.22],[.335,.37],[.372,.52],[.366,.66],[.318,.80],[.232,.92],[.192,.975],[.200,1.0],[.238,1.022],[.246,1.045],[.232,1.062],[.196,1.055]],inn=[[.176,.99],[.215,.91],[.300,.79],[.347,.66],[.353,.52],[.316,.37],[.225,.23],[.10,.10],[.004,.09]];
  const g=new LatheGeometry([...out,...inn].map(([x,y])=>new Vector2(x,y)),sides),I=g.index.array,P=g.attributes.position,keep=[];
  // Where it cracked: the side that shows, turned to the sky and to the path.
  for(let i=0;i<I.length;i+=3){
    let x=0,y=0,z=0;for(let q=0;q<3;q++){x+=P.getX(I[i+q])/3;y+=P.getY(I[i+q])/3;z+=P.getZ(I[i+q])/3}
    const a=Math.atan2(x,z),e=Math.atan2(Math.sin(a-HOLE),Math.cos(a-HOLE)),n=lump(a*5+30,y*13);
    if(Math.hypot(e/.66,(y-.64)/.20)+.7*(n-.5)>=1)keep.push(I[i],I[i+1],I[i+2]);
  }
  g.setIndex(keep);const local=keep.flatMap(i=>[P.getX(i),P.getY(i),P.getZ(i)]),N=g.attributes.normal,inward=keep.map(i=>P.getX(i)*N.getX(i)+P.getZ(i)*N.getZ(i)<0);let q=0;
  paintOver(k.add(g,[.36,.175,.09],at,turn,1,0),local,(x,y,z)=>{
    const a=Math.atan2(x,z),n=.6*lump(5*Math.cos(a)+9,5*Math.sin(a)+6*y)+.4*lump(14*Math.cos(a),14*Math.sin(a)+17*y);
    if(inward[q++])return [.115,.068,.040];
    // Wheel lines, weathered patches, dried mud on the side it lies on.
    return blend(blend([.300,.150,.080],[.40,.215,.120],n+.12*Math.sin(70*y)),[.215,.162,.106],ease(.45,.72,n+.35*Math.cos(a-HOLE-Math.PI)));
  });
}
// A piece of a broken pot: five uneven sides, bent as the wall of the pot was.
function sherd(k,c,r,at,[a=0,b=0]=[]){
  const n=5,turn=k.rng.range(0,TAU),bend=k.rng.range(.10,.30)*(k.rng.random()<.5?-1:1),lie=k.rng.range(0,3.14),p=[];
  const rim=Array.from({length:n},(_,i)=>{const t=turn+(i+k.rng.range(-.28,.28))/n*TAU,q=r*k.rng.range(.62,1.12),x=Math.cos(t)*q,z=Math.sin(t)*q*.8,u=x*Math.cos(lie)+z*Math.sin(lie);return [x,-bend*u*u/r*2.2,z]});
  const w=.011;for(let i=0;i<n;i++){const [x,y,z]=rim[i],[X,Y,Z]=rim[(i+1)%n];p.push(0,0,0,X,Y,Z,x,y,z,x,y,z,X,Y,Z,X,Y-w,Z,x,y,z,X,Y-w,Z,x,y-w,z)}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.computeVertexNormals();k.add(g,c,at,[a,0,b],1,.14);
}
// Sherds as they were tipped out: a few from the same pot together, lying on
// the slope and half trodden in. `high` gives the ground under a point.
function sherds(k,n,x,z,rx,rz,high){
  if(far)n=n/5|0;let c=clay,X=x,Z=z;
  for(let i=0;i<n;i++){
    if(i%6===0){const a=k.rng.range(0,TAU),q=Math.sqrt(k.rng.random());X=x+Math.cos(a)*q*rx;Z=z+Math.sin(a)*q*rz;c=[clay,buff,[.40,.18,.085],clay,soot][k.rng.random()*5|0]}
    const u=X+k.rng.range(-.2,.2),v=Z+k.rng.range(-.17,.17),e=.05,y=high(u,v);
    const lean=(p,q)=>Math.max(-.6,Math.min(.6,Math.atan2(p-q,2*e)))+k.rng.range(-.16,.16);
    sherd(k,c.map(q=>q*k.rng.range(.8,1.1)),k.rng.range(.035,.085),[u,y+.012,v],[lean(high(u,v-e),high(u,v+e))*-1,lean(high(u-e,v),high(u+e,v))*-1]);
  }
}
// Roof tiles: flat pans with raised rims, standing on edge in a row.
function tiles(k,x,z,n,turn=0){
  const c=Math.cos(turn),s=Math.sin(turn);
  k.as('clay',()=>{for(let i=0;i<n;i++){const u=(i-n/2)*.062,q=k.rng.range(.82,1.12),t=k.rng.range(-.03,.03);
    slab(k,.034,.60,.48,clay.map(v=>v*q),[x+c*u,.29,z-s*u],[0,turn,-.11+t]);
  }});
}
function bricks(k,x,z,nx,nz,rows,turn=0){
  const c=Math.cos(turn),s=Math.sin(turn);
  k.as('earth',()=>{for(let y=0;y<rows;y++)for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){if(y===rows-1&&(i*3+j)%4===0)continue;
    const u=(i-(nx-1)/2)*.47,v=(j-(nz-1)/2)*.49,q=k.rng.range(.86,1.14);slab(k,.42,.10,.44,brick.map(e=>e*q),[x+c*u+s*v,.05+.108*y,z-s*u+c*v],[0,turn+k.rng.range(-.05,.05),0])}});
}
const logs=(k,x,z,wide,high,long,turn=0)=>k.as('wood',()=>stackWood(k,[x,0,z],{wide,high,long,turn,r:[.042,.078],plain:far,tones:{bark,wood,pale}}));
const bucket=(k,x,y,z)=>k.as('wood',()=>{k.turn([[0,0],[.10,0],[.135,.25],[.12,.25],[.09,.03]],pale,[x,y,z],[],10);k.cord([[x-.13,y+.24,z],[x,y+.40,z],[x+.13,y+.24,z]],.007,hemp,6,4)});
// The lip of a well: nine hewn stones in a ring, their joints a finger's nail wide and closed behind, the edge towards the water worn round by hands
// and jars, and three runs in it where the rope has gone over the stone for a lifetime. Stone i of the ring, its middle at +z.
function lipStone(i){
  const half=Math.PI/9,U=[-1.05,-1,-.94,-.6,-.2,.2,.6,.94,1,1.05],V=[[.368,-.10],[.366,.30],[.369,.365],[.382,.402],[.408,.420],[.470,.424],[.512,.414],[.532,.386],[.538,.33],[.540,-.10]],up=.006*Math.sin(i*2.4);
  const at=(u,v)=>{
    const a=u*half,all=i/9*TAU+a,[r,y]=V[v],joint=Math.max(0,Math.min(1,(Math.abs(u)-.94)/.06))*.009+(Math.abs(u)>1?.034:0),mid=.454;let q=r,h=y;
    if(y>.2)for(const [c,d] of [[.5,.020],[1.15,.014],[3.9,.017]]){const e=Math.atan2(Math.sin(all-c),Math.cos(all-c))/.055,w=Math.exp(-e*e)*d;if(r<.48){h-=w*(r>.40?.8:1);q+=r<.40?w*.8:0}}
    q+=Math.sign(mid-q)*joint;h+=y>.2?up-joint:0;return [Math.sin(a)*q,h,Math.cos(a)*q];
  };
  const p=[],index=[],n=V.length;for(let u=0;u<U.length;u++)for(let v=0;v<n;v++)p.push(...at(U[u],v));
  for(let u=0;u+1<U.length;u++)for(let v=0;v+1<n;v++){const a=u*n+v,b=a+1,c=a+n,d=c+1;index.push(a,b,c,b,d,c)}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setIndex(index);g.computeVertexNormals();return g;
}
// Well with a sweep: a beam on a forked post, a stone at its short end.
function sweep(k,x,z,turn){
  const c=Math.cos(turn),s=Math.sin(turn),at=(u,y)=>[x+c*u,y,z-s*u];
  k.as('poros',()=>{for(let i=0;i<9;i++){const a=i/9*TAU;if(far)k.box(.34,.52,.17,poros,[x+Math.sin(a)*.45,.16,z+Math.cos(a)*.45],[0,a,0]);else k.add(lipStone(i),poros,[x,0,z],[0,a,0])}});
  k.as('water',()=>k.turn([[0,.02],[.40,.02]],water,[x,0,z],[],12));
  k.as('wood',()=>{
    k.rod(at(-2.1,-.3),at(-2.1,1.9),.075,bark,8,.06);for(const e of [-1,1])k.rod(at(-2.1,1.6),[at(-2.1,0)[0]+s*.15*e,2.12,at(-2.1,0)[2]+c*.15*e],.042,bark,6);
    k.rod(at(-3.45,1.16),at(.02,2.96),.052,wood,7,.030);k.cord([at(.0,2.95),at(.02,1.8),at(.03,.78)],.010,hemp,8,4);
  });
  k.as('rock',()=>k.ball(.24,[.41,.325,.255],at(-3.38,1.05),[1,.8,.9],[0,1,0],1));k.as('wood',()=>k.cord([at(-3.3,1.32),at(-3.6,1.06),at(-3.38,.82),at(-3.2,1.06),at(-3.3,1.32)],.012,hemp,9,4));
  bucket(k,...at(.03,.42));
}
const chaff=(k,x,z,r,n)=>far||k.as('wood',()=>{for(let i=0;i<n;i++){const a=i*2.4,q=r*Math.sqrt((i+.5)/n);slab(k,k.rng.range(.08,.2),.005,.007,straw,[x+Math.cos(a)*q,.012,z+Math.sin(a)*q],[0,a*3,0])}});
const dung=(k,x,z,r,n)=>far||k.as('earth',()=>{for(let i=0;i<n;i++){const a=i*2.4,q=r*Math.sqrt((i+.5)/n);k.ball(k.rng.range(.014,.022),[.06,.045,.028],[x+Math.cos(a)*q,.012,z+Math.sin(a)*q],[1,.7,1],[],0)}});

// Half sizes of the ground each takes.
export const openSizes={garden:[4.8,3.6],orchard:[4.4,3.4],building:[3.4,2.5],pen:[3.6,2.7],washing:[3.3,2.0],drying:[3.5,2.3],wood:[2.0,1.3],hives:[1.9,.9],play:[1.8,1.5],dump:[2.1,1.6]};
/** What stops a walker, [x, z, half width, half depth, height] in the frame of the model. */
export const openSolids={
  garden:(v,[w,d]=openSizes.garden)=>[[0,-d,w,.12,.9],[-w,0,.12,d,.9],[w,0,.12,d,.9],[-1.6,d,3.2,.12,.9],[3.75,d,1.05,.12,.9],[3.55,-2.25,.55,.55,.5],[1.45,-2.25,.12,.12,2]],
  orchard:(v,[w,d]=openSizes.orchard)=>[[0,-d,w,.2,.8],[-w,0,.2,d,.8],[w,0,.2,d,.8],[-2.6,d,1.8,.2,.8],[2.6,d,1.8,.2,.8]],
  building:()=>[[-2.1,-1.5,.95,.4,.6],[-.1,-1.55,.75,.4,.6],[2.2,-1.35,.95,.75,.65],[-2.3,.7,.8,.65,.5],[.35,.55,.75,.45,.3],[2.35,1.25,.6,.4,.5]],
  pen:(v,[w,d]=openSizes.pen)=>[[0,-d,w,.1,.95],[-w,0,.1,d,.95],[w,0,.1,d,.95],[-1.95,d,1.65,.1,.95],[2.35,d,1.25,.1,.95],[-2.5,-1.9,.7,.3,.45]],
  washing:()=>[[-3,-1.5,.08,.08,2],[0,-1.5,.08,.08,2],[3,-1.5,.08,.08,2],[-1.7,.5,.6,.45,.4],[.3,.8,.42,.42,.8],[2.1,.6,.7,.25,.45]],
  drying:()=>[[-1.7,-1.25,1.5,.32,.5],[1.75,-1.25,1.5,.32,.5],[-1.7,.05,1.5,.32,.5],[2.2,.7,.95,.75,.5]],
  wood:()=>[[-.7,-.45,1,.55,.8],[1.35,.2,.45,.4,.7]],
  hives:()=>[[0,-.3,1.75,.35,.95]],
  play:()=>[[0,-1.1,1.1,.2,.42]],
  dump:()=>[[-.2,-.3,1.1,.8,.4]],
};
// The washing line sags between its posts, three metres apart.
const hung=x=>{const t=(((x+3)%3)/1.5)-1;return 1.74+.16*t*t};
// A wet cloth doubled over the line: tight at the top, wider folds toward the hem.
// The outside of both halves faces outward, so that it is lit and casts a shadow.
const wash=(k,x,W,H,colour,seed)=>hungCloth(k,{x,z:-1.5,W,H,colour,seed,line:hung,far});
const make={
  garden(k,v){
    const [w,d]=openSizes.garden;round(hurdle,k,w,d,2.15,1.1,.82);
    sweep(k,3.55,-2.25,0);
    // A dam of clay leads the water to the beds.
    k.as('earth',()=>{for(const e of [-1,1])k.rod([3.0,.03,-2.2+e*.12],[2.0,.02,-1.2+e*.14],.05,earth,6);k.box(.8,.02,.10,[.07,.05,.033],[2.5,.03,-1.7],[0,.79,0])});
    jar(k,4.1,-1.0,.52,buff);k.as('wood',()=>{k.basket(.20,.20,willow,[3.9,0,.5],{fill:v%2?[.33,.125,.045]:[.13,.17,.05],lump:.04});k.rod([4.55,0,1.5],[4.72,1.35,1.55],.016,pale,6);k.box(.13,.02,.10,[.055,.05,.047],[4.52,.04,1.42],[.3,.2,0])});
    chaff(k,3.4,1.2,1.1,26);
  },
  orchard(k,v){
    const [w,d]=openSizes.orchard;round(stones,k,w,d,0,1.6,.66);
    // A watering ring of earth round each trunk; the trees are library plants.
    if(!far)for(const [x,z] of openTrees[v%openTrees.length])wateringRing(k,x,z);
    k.as('wood',()=>{k.basket(.21,.22,willow,[1.0,0,1.9],{fill:[.16,.045,.07],lump:.034});for(const e of [-.17,.17])k.rod([-3.1+e,0,2.3],[-3.0+e*.6,1.9,1.75+.55],.02,pale,6);for(let i=1;i<6;i++)k.rod([-3.27,.3*i,2.3],[-2.87,.3*i,2.3],.013,pale,5)});
    jar(k,1.55,2.35,.5,buff);chaff(k,0,.6,1.6,20);
  },
  building(k,v){
    tiles(k,-2.1,-1.5,26);tiles(k,-.1,-1.55,20);
    k.as('clay',()=>{for(let i=0;i<5;i++)k.box(.60,.034,.48,clay.map(q=>q*(.86+.05*i)),[-.7,.02+.036*i,-.72],[0,.05*i,0])});
    bricks(k,2.2,-1.35,4,3,6);
    // Slaked lime in its pit, trodden mud beside it, a hoe left standing.
    mound(k,'plaster',lime.map(v=>v*.70),-2.3,.7,.82,.50);k.as('wood',()=>{for(const [x,z,W,D] of [[-1.05,.35,.05,1.1],[-1.05,1.45,1.3,.05]])k.box(W,.18,D,pale,[x+(W>1?-.65:0),.08,z+(W>1?.0:.5)]);k.rod([-2.0,.32,.95],[-1.55,1.45,1.25],.017,pale,6)});
    k.as('plaster',()=>{for(let i=0;i<20;i++){const a=i*2.4,q=1.25*Math.sqrt(i/20);k.ball(k.rng.range(.015,.05),lime,[-2.1+Math.cos(a)*q,.01,.9+Math.sin(a)*q],[1.4,.5,1.2],[],0)}});
    k.as('poros',()=>{k.box(1.15,.44,.62,poros,[.35,.22,.55],[0,.12,0]);k.box(.72,.38,.55,poros,[-.05,.60,.52],[0,-.2,0])});for(let i=0;i<34;i++){const a=i*2.4,q=1.1*Math.sqrt(i/34),r=k.rng.range(.02,.055);k.as('poros',()=>k.box(r*1.7,r*.6,r,poros,[.5+Math.cos(a)*q,.012,.8+Math.sin(a)*q],[0,a,0]))}
    k.as('wood',()=>{for(let i=0;i<4;i++)k.rod([1.2+.17*(i%3),.09+.15*(i>2),1.95+.02*i],[3.35+.05*i,.09+.15*(i>2),1.65+.16*(i%3)],.08,i%2?wood:pale,8);k.basket(.24,.20,rush,[2.35,0,.75],{fill:mud,lump:.05});k.basket(.24,.20,rush,[1.85,0,1.1])});
    jar(k,1.35,-.15,.55,buff);
    if(v%2)k.as('wood',()=>{for(const x of [-3,-1.9])for(const e of [-1,1])k.rod([x,0,1.95+e*.3],[x,.62,1.95+e*.06],.03,wood,6);k.box(1.6,.06,.24,pale,[-2.45,.65,1.95])});
  },
  pen(k,v){
    const [w,d]=openSizes.pen;round(hurdle,k,w,d,.4,1.35,.95);
    // The gate hurdle, swung in.
    hurdle(k,[1.12,d-.05],[.85,d-1.25],.85);
    k.as('wood',()=>{k.box(1.35,.07,.42,pale,[-2.5,.13,-1.9]);for(const e of [-1,1])k.box(1.35,.24,.05,pale,[-2.5,.25,-1.9+e*.22],[e*.2,0,0]);k.rod([-3.0,.0,-1.9],[-3.0,.2,-1.9],.05,wood);k.rod([-2.0,.0,-1.9],[-2.0,.2,-1.9],.05,wood)});
    k.as('leaf',()=>heap(k,-2.5,-1.9,.55,.12,26,(x,y,z,a)=>k.box(.17,.012,.03,[.14,.17,.06],[x,.30+y,-1.9+(z+1.9)*.3],[a*.3,a,.2])));
    // A shade of cut boughs in the corner.
    k.as('wood',()=>{for(const [x,z] of [[1.4,-2.5],[3.3,-2.5],[1.4,-.9],[3.3,-.9]])k.rod([x,-.2,z],[x,1.55,z],.045,bark,6);for(let i=0;i<30;i++)k.rod([1.1+.082*i,1.58+k.rng.range(0,.05),-2.85],[1.1+.082*i+k.rng.range(-.1,.1),1.60+k.rng.range(0,.07),-.6],.026,i%3?rush:willow,4)});
    k.as('wood',()=>heap(k,2.4,-1.9,.8,.17,60,(x,y,z,a)=>k.box(.26,.012,.012,straw,[x,y+.015,z],[a*.2,a*3,.2])));
    k.as('clay',()=>k.turn([[0,0],[.24,0],[.30,.18],[.32,.24],[.27,.24],[.24,.08],[0,.06]],buff,[-.9,0,-2.1],[],16));k.as('water',()=>k.turn([[0,.18],[.285,.18]],water,[-.9,0,-2.1],[],16));
    chaff(k,0,.2,2.3,70);dung(k,-.3,.4,2.4,80);
  },
  washing(k,v){
    k.as('wood',()=>{for(const x of [-3,0,3]){k.rod([x,-.3,-1.5],[x,1.92,-1.5],.045,bark,7);for(const e of [-1,1])k.rod([x,1.72,-1.5],[x+e*.13,1.98,-1.5],.022,bark,5)}
      for(const x of [-3,0])k.cord([0,.75,1.5,2.25,3].map(u=>[x+u,hung(x+u),-1.5]),.009,hemp,8,4)});
    // Cloaks and tunics, each one sheet doubled over the line in its own soft folds.
    let x=-2.75;k.as('cloth',()=>{for(let i=0;x<2.55;i++){const W=k.rng.range(.55,1.05),H=k.rng.range(.75,1.35);if(Math.abs(x+W/2)<W/2+.12)x=.14;
      wash(k,x,W,H,dyes[(i*2+v)%dyes.length],i*2.7+v);x+=W+k.rng.range(.10,.3)}});
    // Trampling trough, the basin on its stand, a bench for the wrung linen.
    k.as('poros',()=>{k.box(1.2,.09,.9,poros,[-1.7,.05,.5]);for(const e of [-1,1]){k.box(1.2,.34,.10,poros,[-1.7,.2,.5+e*.4]);k.box(.10,.34,.7,poros,[-1.7+e*.55,.2,.5])}});k.as('water',()=>k.box(1.0,.01,.7,water,[-1.7,.27,.5]));
    k.as('clay',()=>{k.turn([[0,0],[.23,0],[.15,.08],[.11,.55],[.16,.64],[.40,.72],[.43,.80],[.39,.80],[.34,.75],[0,.72]],clay,[.3,0,.8],[],18)});k.as('water',()=>k.turn([[0,.765],[.37,.765]],water,[.3,0,.8],[],18));
    k.as('wood',()=>{k.box(1.35,.05,.4,pale,[2.1,.42,.6]);for(const a of [1.55,2.65])for(const e of [-1,1])k.rod([a,0,.6+e*.15],[a,.42,.6+e*.13],.025,wood,6);k.basket(.26,.24,willow,[1.0,0,1.5],{fill:linen,lump:.09});k.basket(.23,.2,willow,[2.9,0,1.45])});
    k.as('cloth',()=>{for(let i=0;i<4;i++)k.box(.36-.02*i,.045,.30,dyes[(i+v)%dyes.length],[1.75+.03*i,.47+.046*i,.6],[0,.1*i,0]);k.box(.42,.08,.28,linen,[2.4,.49,.6],[0,.3,0])});
    jar(k,-.6,1.35,.55);
  },
  drying(k,v){
    // Boards of new pots in rows, the clay they come from under wet mats.
    const pots=[[[0,0],[.05,0],[.085,.06],[.075,.13],[.04,.16],[.05,.19],[.04,.19]],[[0,0],[.045,0],[.03,.02],[.10,.07],[.105,.085],[.09,.08],[0,.04]],[[0,0],[.04,0],[.06,.09],[.03,.15],[.025,.21],[.04,.22],[.02,.22]]];
    for(const [r,[x,z]] of [[-1.7,-1.25],[1.75,-1.25],[-1.7,.05]].entries()){
      k.as('wood',()=>{for(const e of [-1,1])k.box(3.0,.035,.22,pale,[x,.36,z+e*.14]);for(const u of [-1.2,0,1.2])k.box(.12,.34,.5,wood,[x+u,.17,z])});
      const p=pots[(r+v)%pots.length];k.as('clay',()=>{for(let i=0;i<13;i++)for(const e of [-1,1])if(k.rng.random()>.12)far?slab(k,.15,.15,.15,clay,[x-1.38+.23*i,.45,z+e*.13]):k.turn(p,i%5?[.50,.33,.18]:clay,[x-1.38+.23*i,.378,z+e*.13],[],10)});
    }
    mound(k,'earth',[.46,.30,.17],2.2,.7,.95,.55);k.as('wood',()=>{k.box(1.1,.015,.7,[.34,.27,.13],[2.12,.50,.72],[.10,.3,.04]);k.rod([3.05,.1,1.3],[2.75,1.25,.9],.017,pale,6)});
    k.as('clay',()=>{sherds(k,30,-2.6,1.55,.55,.4,()=>0)});
    stool(k,.4,1.15);jar(k,.95,.55,.48,buff);
  },
  wood(k,v){
    logs(k,-.7,-.45,1.86,.74-.12*(v%2),1.0);k.as('wood',()=>{for(const x of [-1.72,.32])k.rod([x,-.2,-.45],[x,.95,-.45],.035,bark,6);
      for(const s of [-1,1]){k.rod([1.35-.3*s,0,.2-.28],[1.35+.3*s,.78,.2-.28],.03,wood,6);k.rod([1.35-.3*s,0,.2+.28],[1.35+.3*s,.78,.2+.28],.03,wood,6)}k.rod([1.35,.56,-.5],[1.35,.60,.95],.075,bark,8);
      for(let i=0;i<30;i++)k.box(k.rng.range(.03,.10),.008,k.rng.range(.02,.05),pale,[1.2+k.rng.range(-.6,.6),.01,.4+k.rng.range(-.6,.6)],[0,i,0])});
    for(let j=0;j<2;j++)k.as('wood',()=>{for(let i=0;i<15;i++){const a=i*2.4,q=.12*Math.sqrt(i/15);k.rod([-1.2+j*.42,.15+Math.sin(a)*q,.45+Math.cos(a)*q*.4],[-1.15+j*.42+k.rng.range(-.05,.05),.15+Math.sin(a)*q*1.2,1.2],.011,i%3?bark:pale,4)}});
  },
  hives(k,v){
    // Clay hives lie on their sides on a low wall, stopped with a disc of wood.
    stones(k,[-1.7,-.3],[1.7,-.3],.5);k.as('poros',()=>k.box(3.5,.06,.62,poros,[0,.50,-.3]));
    for(let i=0;i<5;i++){const x=-1.36+.68*i;if(i===3-v%3)continue;
      k.as('clay',()=>k.turn([[.02,-.28],[.13,-.28],[.155,-.24],[.17,.24],[.195,.28],[.16,.28],[.15,.20]],i%2?clay:buff,[x,.70,-.3],[Math.PI/2,0,0],15));
      k.as('wood',()=>{k.turn([[0,0],[.155,0],[.155,.02],[0,.02]],pale,[x,.70,-.05],[Math.PI/2,0,0],14);k.box(.10,.02,.01,soot,[x,.575,-.027])})}
    k.as('clay',()=>k.turn([[0,0],[.10,0],[.13,.05],[.11,.05],[0,.02]],buff,[1.2,0,.45],[],12));
  },
  play(k,v){
    // A squared log to sit on, three field stones a third in the earth, a ring scratched in the dust, five knucklebones.
    k.as('wood',()=>{k.box(2.1,.24,.30,bark,[0,.29,-1.1],[.03,.02,0]);for(const x of [-.75,.75])k.box(.3,.2,.34,wood,[x,.08,-1.1])});
    k.as('earth',()=>{for(let i=0;i<30;i++){const a=i/30*TAU;k.box(.13,.012,.022,[.18,.125,.080],[Math.sin(a)*.62,.004,Math.cos(a)*.62+.1],[0,a,0])}});
    k.as('plaster',()=>{for(let i=0;i<5;i++)k.ball(.017,[.72,.64,.50],[.17*Math.sin(i*2.4),.018,.1+.15*Math.cos(i*1.7)],[1.5,.8,.9],[0,i,0],1)});
    k.as('rock',()=>{for(const [x,z,s] of [[-1.35,.55,.20],[1.4,.35,.23],[.95,1.15,.16]])k.add(blockStone(k.rng,2),[.41,.345,.27],[x,s*.22,z],[0,x*3,0],[s*2.5,s*1.45,s*2],.10,.05)});
  },
  dump(k,v){
    const high=(x,z)=>Math.max(0,tipHeight(x,z,v));
    refuse(k,v);
    k.as('clay',()=>sherds(k,64,-.15,-.2,1.3,1.1,high));
    // A cracked storage jar lies on its side, half sunk in the rubbish on
    // falling ground, a worn-out basket beside it.
    k.as('clay',()=>brokenJar(k,[-1.45,.17,.42],[0,.5,1.45]));
    k.as('wood',()=>{k.basket(.24,.17,willow,[1.42,.0,-.85],{});if(!far)k.rod([.55,high(.55,-.8)+.02,-.8],[1.5,.05,-1.3],.022,bark,7,.013);chaff(k,.4,.9,1.0,24)});
    if(far)return;
    // Gnawed bones, some sticking out of the heap, and what the kitchens threw out.
    k.as('plaster',()=>{for(let i=0;i<9;i++){
      const a=i*2.4+v,q=.35+.75*k.rng.random(),x=-.1+Math.cos(a)*q*1.2,z=-.1+Math.sin(a)*q,l=k.rng.range(.05,.10),e=k.rng.range(0,TAU),u=Math.cos(e)*l,w=Math.sin(e)*l,c=[.50,.43,.31].map(o=>o*k.rng.range(.75,1.1));
      const A=[x-u,high(x-u,z-w)+.004-.02*(i%3),z-w],B=[x+u,high(x+u,z+w)+.012,z+w];
      k.rod(A,B,.0065,c,6,.0055);for(const s of [-1,1])k.ball(.0098,c,[B[0]-Math.sin(e)*.006*s,B[1],B[2]+Math.cos(e)*.006*s],[1,.85,1],[],0);
    }});
    k.as('leaf',()=>{for(let i=0;i<34;i++){
      const a=i*2.4,q=.25+.95*Math.sqrt(k.rng.random()),x=-.1+Math.cos(a)*q,z=-.25+Math.sin(a)*q*.8;
      peel(k,[x,high(x,z)+.006,z],k.rng.range(.035,.085),k.rng.range(.008,.020),[[.14,.165,.055],[.27,.215,.095],[.21,.13,.060],[.36,.27,.13]][i%4]);
    }});
  },
};
/** Trunks of the fruit trees in an orchard, in its frame. */
export const openTrees=[[[-2.3,-1.2],[2.2,-1.0]],[[-2.2,-.9],[2.5,-1.5]]];
/** `beds` draws dug beds of half size w by d (city/place-shapes.js). */
export function openGroundModel(use,v,beds,distant=false){
  far=distant;const k=kit('open/'+use+'/'+v);
  if(far)k.basket=(r,h,c,p)=>k.add(new CylinderGeometry(r,r*.84,h,9),c,[p[0],p[1]+h/2,p[2]]);
  try{
    make[use](k,+v);
    // Of the beds one sees ridges and rows of green from there.
    if(far&&use==='garden')for(let r=0;r<3;r++){k.as('earth',()=>slab(k,5.2,.14,1.15,earth,[-1.45,0,(r-1)*1.5]));k.as('leaf',()=>{for(const e of [-.24,.24])for(let u=-3.8;u<1;u+=.6)k.ball(.2,r%2?[.13,.17,.05]:[.095,.16,.055],[u,.17,(r-1)*1.5+e],[1.2,.8,.8],[0,u,0],0)})}
  }finally{far=false}
  if(use!=='garden'||distant)return k.done();
  const bed=beds({seed:'open garden/'+v,w:2.5,d:2.2});bed.translate(-1.45,0,0);
  return mergeGeometries([k.done(),bed]);
}
