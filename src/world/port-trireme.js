// A trireme hauled out on its slip, drawn to be walked round at arm's length.
//
// Length about 36 m and 5.4 m over the outriggers, which is what the slips at
// Zea allow (Loven 2011; Morrison, Coates and Rankov, The Athenian Trireme,
// 2000). Three levels of oars a side: 31 thranites through the outrigger, 27
// zygians, 27 thalamians through ports with leather sleeves. The marble eyes
// follow those found at Zea (Agora and Piraeus museums), the ram the Athlit
// casting. The run of the girding cables (hypozomata, IG II2 1604-1632) is
// disputed; they are shown along the side and made fast round the stern.
//
// x across, y up from the underside of the keel, z towards the ram.
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MeshBuilder,boxC,cylinder,lathe} from '../arch/geom.js';
import {pigment,portMaterial} from './port-model.js';

const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const STERN=-17.6,BOW=16.4;
// Keel, gunwale and half breadth along the ship.
const keel=z=>.0+5.0*Math.pow(smooth(-10.5,STERN-.6,z),1.7)*.72+.34*smooth(12.5,BOW,z);
const rail=z=>2.42+1.95*Math.pow(smooth(-9,STERN,z),1.5)+.62*Math.pow(smooth(9.5,BOW,z),1.4);
const half=z=>1.98*Math.max(0,1-Math.pow(Math.max(0,(z-1)/(BOW-1)),3))*(z<1?Math.pow(Math.max(0,1-Math.pow((1-z)/(1-STERN),3.2)),.72):1)+.055;
// Section: a deadrise floor, a round bilge and nearly upright sides.
const girth=h=>Math.pow(Math.sin(Math.min(1,h*1.06)*Math.PI/2),.72)*(1-.05*Math.max(0,h-.7));
const skin=(z,h)=>[half(z)*girth(h),keel(z)+(rail(z)-keel(z))*h,z];

export const TRIREME={length:36.5,beam:5.45,outrigger:2.02};
export function trireme(fine=true){
  const sets={};
  const B=(finish,color)=>(sets[finish+color]??={finish,color,b:new MeshBuilder()}).b;
  const plank=B('timber',0xa9713f),pitch=B('timber',0x61351a),wale=B('timber',0x6b3f22),red=B('timber',0x9c3526),blue=B('timber',0x2f527c),pine=B('timber',0xc29a66),
    dark=B('timber',0x1c1512),white=B('marble',0xefe9dc),bronze=B('bronze',0xb9853f),rope=B('textile-rope',0xb59a67),leather=B('timber',0x4c3021),cream=B('timber',0xe6d5ae),stone=B('stone:slip',0xcbb890);
  const nz=fine?64:18,rows=fine?18:6,Z=i=>STERN+(BOW-STERN)*i/nz;
  const hash=(a,b)=>{const v=Math.sin(a*12.98+b*78.23)*43758.5;return v-Math.floor(v)};
  const tangent=(z,h,s)=>{
    const e=.05,[x0,y0]=skin(z,Math.max(0,h-e)),[x1,y1]=skin(z,Math.min(1,h+e)),[xa]=skin(z-.2,h),[xb]=skin(z+.2,h);
    const n=[(y1-y0),-(x1-x0),-(xb-xa)/.4*(y1-y0)],l=Math.hypot(...n)||1;return [s*n[0]/l,n[1]/l,n[2]/l];
  };
  // Carvel strakes. Pitch below the waterline, oiled pine above, a red band
  // under the rail. Every plank has its own tone and there is a seam between.
  for(const s of [-1,1])for(let r=0;r<rows;r++){
    const h0=r/rows,h1=(r+1)/rows,mid=(h0+h1)/2;
    for(let i=0;i<nz;i++){
      const z0=Z(i),z1=Z(i+1),y=skin((z0+z1)/2,mid)[1];
      const b=y<1.12?pitch:mid>.93?blue:mid>.86?red:plank,tone=.80+.34*hash(r*3+s,Math.floor((i+r*5)/11));
      const put=(z,h)=>{const [x,yy]=skin(z,h),n=tangent(z,h,s);return b.v(s*x,yy,z,...n,[tone,0,.3*hash(r,s),0])};
      const seam=fine?.045/rows*(rows/18):0,a=put(z0,h0+seam),c=put(z1,h0+seam),d=put(z1,h1-seam),e=put(z0,h1-seam);
      if(s>0)b.q(a,c,d,e);else b.q(a,e,d,c);
      if(fine){
        const g=dark,q=(z,h)=>{const [x,yy]=skin(z,h);return g.v(s*(x-.008),yy,z,s,0,0,[1,0,0,0])};
        const m=q(z0,h1-.012),o=q(z1,h1-.012),p=q(z1,h1+.012),t=q(z0,h1+.012);if(s>0)g.q(m,o,p,t);else g.q(m,t,p,o);
      }
    }
  }
  // A run of timber that follows the side.
  const strip=(b,h,out,tall,from,to,n,tone=1)=>{
    for(const s of [-1,1]){
      let prev;
      for(let i=0;i<=n;i++){
        const z=from+(to-from)*i/n,[x,y]=skin(z,typeof h==='function'?h(z):h),e=x+out;
        const row=[[s*(x-.05),y-tall/2,z],[s*e,y-tall/2+.02,z],[s*e,y+tall/2-.02,z],[s*(x-.05),y+tall/2,z]];
        if(prev)for(let j=0;j<3;j++){const [a,c,d,q]=[prev[j],row[j],row[j+1],prev[j+1]];if(s>0)b.quadP(a,c,d,q,[tone,0,0,0]);else b.quadP(q,d,c,a,[tone,0,0,0])}
        prev=row;
      }
    }
  };
  const N=fine?44:12;
  strip(wale,.50,.10,.17,-17,16.2,N);strip(wale,.73,.09,.14,-17.2,16.2,N);strip(wale,1,.09,.12,-17.4,16.3,N,1.15);
  // Keel, stem and the ram.
  for(let i=0;i<nz;i++){const z0=Z(i),z1=Z(i+1);for(const s of [-1,1]){const a=[s*.09,keel(z0)-.16,z0],b1=[s*.09,keel(z1)-.16,z1],c=[s*.09,keel(z1)+.1,z1],d=[s*.09,keel(z0)+.1,z0];if(s>0)wale.quadP(a,b1,c,d,[.8,0,0,0]);else wale.quadP(d,c,b1,a,[.8,0,0,0])}
    wale.quadP([-.09,keel(z0)-.16,z0],[-.09,keel(z1)-.16,z1],[.09,keel(z1)-.16,z1],[.09,keel(z0)-.16,z0],[.7,0,0,0])}
  boxC(wale,0,2.0,BOW+.03,.17,2.65,.34,.03);
  // Bow timbers taper into the casting, with three fins at the waterline.
  for(const [y,h] of [[.86,.5]]){
    const ring=(z,w,t)=>[[-w,y-t],[w,y-t],[w,y+t],[-w,y+t]].map(([a,b])=>[a,b,z]);
    const tube=(b,A,C,tone)=>{for(let j=0;j<4;j++){const k=(j+1)%4;b.quadP(A[k],A[j],C[j],C[k],[tone,0,0,0]);b.quadP(A[j],A[k],C[k],C[j],[tone,0,0,0])}};
    tube(wale,ring(BOW-2.6,.42,.34),ring(BOW+.5,.21,h/2+.02),.9);
    tube(bronze,ring(BOW-.3,.27,h/2+.09),ring(BOW+1.75,.155,h/2-.02),1);
    for(const e of [-.2,0,.2])boxC(bronze,0,y+e,BOW+1.45,.44,.055,1.35,.012,[1.05,0,0,0]);
    boxC(bronze,0,y,BOW+2.05,.09,.52,.3,.02,[1.15,0,0,0]);
    for(const z of [BOW-.28,BOW+.7])boxC(bronze,0,y,z,.56,.64-.12*(z>BOW),.06,.01,[.85,0,0,0]);
    // The second, smaller point above it.
    boxC(wale,0,2.25,BOW+.45,.22,.26,.8,.03);boxC(bronze,0,2.25,BOW+.86,.26,.3,.3,.03);
  }
  // Curled stem post.
  const curve=(b,pts,w,t0,t1)=>{for(let i=1;i<pts.length;i++){const [z0,y0]=pts[i-1],[z1,y1]=pts[i],l=Math.hypot(z1-z0,y1-y0);b.push().translate(0,(y0+y1)/2,(z0+z1)/2).rotateX(-Math.atan2(y1-y0,z1-z0));boxC(b,0,0,0,w,t0+(t1-t0)*i/pts.length,l+.05,.015,[.95,0,0,0]);b.pop()}};
  curve(wale,[[BOW+.02,3.2],[BOW+.10,3.55],[BOW+.02,3.85],[BOW-.18,4.02],[BOW-.38,3.98]],.16,.32,.14);
  // Eyes of marble, painted, let into the bow on both sides.
  for(const s of [-1,1]){
    const z=14.55,[x,y]=skin(z,.79),slope=Math.atan2(skin(z-.6,.79)[0]-skin(z+.6,.79)[0],1.2);
    const disc=(b,r,d,sx,color)=>{b.push().translate(s*(x+.035),y,z).rotateY(s*(Math.PI/2-slope)).scale(sx,1,1).rotateX(Math.PI/2);lathe(b,[[0,d,1],[r*.92,d,1],[r,d-.02,.9],[r,-.05,.8]].reverse(),fine?26:10,{aux:color});b.pop()};
    disc(dark,.285,.025,1.5);disc(white,.25,.05,1.42);disc(red,.155,.058,1);disc(dark,.10,.066,1);disc(white,.022,.072,1);
  }
  // Oar ports. Thalamians sit low with sleeves (askomata); the zygians' ports
  // open under the outrigger.
  const pitchZ=.888,port=(z,h,r,sleeve)=>{
    for(const s of [-1,1]){
      const [x,y]=skin(z,h),n=tangent(z,h,s),lean=Math.asin(Math.max(-1,Math.min(1,n[1])));
      for(const [b,R,o] of sleeve?[[wale,r*1.42,.012],[leather,r*1.12,.055],[dark,r*.55,.07]]:[[wale,r*1.3,.012],[dark,r,.02]]){
        b.push().translate(s*(x+o),y,z).rotateY(s*Math.PI/2).rotateX(-lean);
        if(sleeve&&b===leather)lathe(b,[[R,-.05,.9],[R*.95,.02,1],[r*.6,.05,1.1],[0,.05,1]].map(v=>v),fine?12:6,{});
        else {const c=b.count,k=fine?14:6;b.v(0,0,0,0,0,1,[1,0,0,0]);for(let i=0;i<k;i++){const a=i/k*2*Math.PI;b.v(R*Math.cos(a),R*Math.sin(a),0,0,0,1,[1,0,0,0])}for(let i=0;i<k;i++)b.t(c,c+1+i,c+1+(i+1)%k)}
        b.pop();
      }
    }
  };
  for(let i=0;i<27;i+=fine?1:2){const z=-11.4+pitchZ*i;port(z,.615,.115,true);port(z+.44,.80,.088,false)}
  // Outrigger: two rails and a row of stanchions on brackets, closed in front
  // by the ear timber that took the shock of another ship.
  const y0=2.06,y1=2.92,o0=2.0,o1=2.70,zA=-12.6,zB=11.9;
  const reach=z=>Math.min(1,smooth(zA-1.2,zA+1.4,z)*.35+.65)*o1;
  for(const s of [-1,1]){
    const seg=fine?28:8;
    for(let i=0;i<seg;i++){
      const a=zA+(zB-zA)*i/seg,b=zA+(zB-zA)*(i+1)/seg,z=(a+b)/2,x=s*reach(z);
      boxC(wale,x,y0,z,.13,.17,b-a+.01,.01,[1.1,0,0,0]);boxC(red,x,y1,z,.12,.15,b-a+.01,.01);
      boxC(blue,x+s*.005,y1-.13,z,.09,.06,b-a+.01,0);
      boxC(pine,s*(o0+reach(z))/2-s*.05,y0+.06,z,reach(z)-o0+.24,.035,b-a-.02,0,[.9+.2*hash(i,s),0,0,0]);
    }
    for(let i=0;i<32;i++){
      const z=-12.35+.783*i,x=reach(z);
      if(z>zB-.1)break;
      if(!fine&&i%2)continue;
      boxC(plank,s*x,(y0+y1)/2,z,.075,y1-y0-.1,.085,0,[.85+.3*hash(i,s),0,0,0]);
      if(fine&&i<31){boxC(pine,s*x,y1+.13,z+.39,.05,.15,.05,.008);boxC(leather,s*(x-.02),y1+.095,z+.44,.09,.03,.07,.005)}
      if(fine&&i%2===0){wale.push().translate(s*(x+o0-.15)/2,y0-.27,z).rotateZ(s*.62);boxC(wale,0,0,0,.92,.09,.09,0,[.9,0,0,0]);wale.pop()}
    }
    // Leather side screens rolled up under the deck.
    if(fine)for(let i=0;i<7;i++){const z=-10.6+3.35*i;leather.push().translate(s*1.62,3.30,z).rotateX(Math.PI/2).translate(0,-1.5,0);cylinder(leather,.075,.075,0,3,7,{capTop:true,capBottom:true});leather.pop()}
    boxC(wale,s*(o0+o1)/2,(y0+y1)/2,zB+.16,o1-o0+.30,y1-y0+.32,.42,.04);
    // Its beams run in to the side of the hull.
    for(const y of [y0+.02,y1-.06])boxC(wale,s*(half(zB)+o0)/2,y,zB+.16,o0-half(zB)+.5,.19,.24,.02);
    boxC(wale,s*(o0+reach(zA))/2-.0,(y0+y1)/2,zA-.1,reach(zA)-o0+.5,y1-y0+.2,.18,.03);
  }
  // Rowers' space, seen through the open side: dark, with thwarts.
  for(let i=0;i<nz;i++){const z0=Z(i),z1=Z(i+1);if(z0<-15.6||z1>14.6)continue;const a=half(z0)*.93,c=half(z1)*.93,ya=rail(z0)-.62,yb=rail(z1)-.62;dark.quadP([-a,ya,z0],[a,ya,z0],[c,yb,z1],[-c,yb,z1],[1.3,0,0,0])}
  if(fine)for(let i=0;i<31;i++){const z=-12+.783*i;for(const s of [-1,1]){boxC(pine,s*1.35,rail(z)-.02,z,.95,.05,.21,.006,[.8+.3*hash(i,s),0,0,0]);boxC(plank,s*.72,rail(z)-.32,z,.07,.62,.07,0)}}
  // Deck for ten marines, on stanchions; it leaves the sides open.
  const deck=(z)=>3.42+.55*smooth(-9,-15,z)+.12*smooth(8,14,z),wide=z=>Math.min(1.72,half(z)*.93);
  const nd=fine?52:12;
  for(let i=0;i<nd;i++){const z0=-14.4+28.2*i/nd,z1=-14.4+28.2*(i+1)/nd,z=(z0+z1)/2;boxC(pine,0,deck(z),z,2*wide(z),.055,z1-z0-.012,0,[.82+.32*hash(i,2),0,0,0]);for(const s of [-1,1])boxC(wale,s*wide(z),deck(z)-.02,z,.07,.14,z1-z0+.01,0)}
  for(let i=0;i<(fine?19:7);i++){const z=-13.4+26*i/(fine?18:6);for(const s of [-1,1])boxC(plank,s*wide(z)*.97,(rail(z)+deck(z))/2-.03,z,.075,deck(z)-rail(z)+.06,.075,0)}
  // Stern: the captain's place, two steering oars lashed up, and the fan of
  // the aphlaston curving in over the helmsman.
  for(let j=0;j<5;j++){
    const a=j*.075,pts=[];
    for(let i=0;i<=8;i++){const t=i/8;pts.push([STERN-.32+a*1.3+1.55*t*t+.25*t,3.75+a*.4+1.35*t-.62*t*t*t*(1+j*.12)])}
    curve(j%2?red:wale,pts,.10,.20,.07);
  }
  boxC(wale,0,3.35,STERN-.12,.2,1.5,.42,.03);
  lathe((()=>{white.push().translate(0,4.05,STERN-.28).rotateX(-1.2);return white})(),[[.16,0,.9],[.17,.03,1],[.05,.05,1.05],[0,.05,1]],fine?16:8,{});white.pop();
  for(const s of [-1,1]){
    boxC(wale,s*(half(-13.6)+.24),rail(-13.6)-.08,-13.6,.75,.17,.24,.02);boxC(wale,s*(half(-12.4)+.22),rail(-12.4)-.05,-12.4,.6,.15,.2,.02);
    for(const b of [pine,red])b.push().translate(s*(half(-13.6)+.38),rail(-13.6)-.25,-13.4).rotateX(.42);
    boxC(pine,0,0,.2,.095,.095,3.4,.02);boxC(red,0,-.02,-2.2,.055,.52,2.0,.02);boxC(pine,0,0,-1.8,.075,.1,2.4,.01);
    for(const b of [pine,red])b.pop();
    cylinder((()=>{pine.push().translate(s*(half(-13.6)+.38),rail(-13.6)+.45,-11.95).rotateZ(-s*Math.PI/2);return pine})(),.022,.022,-.02,.55,6,{});pine.pop();
  }
  // Girding cables along the side, hove tight round the stern.
  strip(rope,z=>.565,.062,.055,-17,16.1,N);strip(rope,z=>.445,.062,.055,-17,16.1,N);
  if(fine)for(const y of [.445,.565])for(let j=0;j<2;j++){const [,yy]=skin(-16.9,y);boxC(rope,0,yy+.06*j,-17.25-.04*j,.62,.055,.055,.012)}
  // Name board: owners and dates are known for some ships, none for this one.
  // Blocks under the keel and shores against the bilge.
  for(let z=-9;z<=13.5;z+=2.25){boxC(pitch,0,-.31,z,.5,.30,.34,.01,[2.2,0,0,0]);if(!fine)continue;
    if(Math.round(z*4)%3===0)for(const s of [-1,1]){const [x,y]=skin(z,.46);pine.push().translate(s*(x+.36),(y-.42)/2,z).rotateZ(s*.36);cylinder(pine,.065,.055,-(y+.42)/2-.03,(y+.42)/2,7,{});pine.pop();boxC(stone,s*(x+.72),-.40,z,.36,.12,.34,.01)}}
  const parts={};
  for(const {finish,color,b} of Object.values(sets))if(!b.empty){const g=pigment(b.geometry(),color);(parts[finish]??=[]).push(g)}
  return Object.entries(parts).map(([key,list])=>({key,geometry:list.length>1?mergeGeometries(list):list[0],material:portMaterial(key)}));
}
