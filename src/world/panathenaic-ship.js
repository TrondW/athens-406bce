// The ship of the Panathenaic procession at rest on its wheels: sources and
// doubts in data/athena-festival.js. The robe that was its sail has been
// handed over, so the yard carries only a plain linen cover. The hull is that
// of a small round-sterned galley of the time; its size, paint and cradle are
// conjectural.
import {BufferGeometry,CylinderGeometry,Float32BufferAttribute,TorusGeometry} from 'three';
import {kit} from './sanctuary-surface.js';

const L=5.4,smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const oak=[.27,.175,.10],pine=[.42,.30,.17],pitch=[.050,.043,.040],red=[.36,.070,.042],blue=[.045,.105,.25],saffron=[.56,.33,.07],white=[.62,.57,.46],
  linen=[.57,.51,.39],rope=[.40,.31,.18],bronze=[.36,.22,.08],dry=[.20,.18,.075],dryer=[.27,.215,.10],stone=[.52,.44,.31];
// Bow at +x. Keel, rail and half breadth, in metres above the cradle.
const keel=x=>.0+1.25*smooth(-3.6,-L-.1,x)**1.8+.32*smooth(3.7,L,x)**1.5;
const rail=x=>1.42+1.05*smooth(-2.4,-L,x)**1.5+.55*smooth(2.6,L,x)**1.4;
const half=x=>1.24*(x<.2?Math.max(0,1-((.2-x)/(L+.28))**3)**.75:Math.max(0,1-((x-.2)/(L-.1))**2.7))+.05;
const girth=h=>Math.sin(Math.min(1,h*1.05)*Math.PI/2)**.7;
const skin=(x,h,s,out=0)=>[x,keel(x)+(rail(x)-keel(x))*h,s*(half(x)*girth(h)+out)];

// A strip of planking between two heights, slightly proud at its lower edge.
function strake(s,h0,h1,n,out=0){
  const p=[],nor=[],v=(x,h,o)=>{
    const e=.04,a=skin(x,Math.max(0,h-e),s),b=skin(x,Math.min(1,h+e),s),c=skin(x-.12,h,s),d=skin(x+.12,h,s);
    const t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[d[0]-c[0],d[1]-c[1],d[2]-c[2]];
    let m=[t[1]*w[2]-t[2]*w[1],t[2]*w[0]-t[0]*w[2],t[0]*w[1]-t[1]*w[0]];const l=Math.hypot(...m)*(m[2]*s<0?-1:1)||1;
    p.push(...skin(x,h,s,o));nor.push(...m.map(q=>q/l));
  };
  for(let i=0;i<n;i++){
    const x0=-L+2*L*i/n,x1=-L+2*L*(i+1)/n,a=[x0,h0,out+.012],b=[x1,h0,out+.012],c=[x1,h1,out],d=[x0,h1,out];
    for(const q of s>0?[a,b,c,a,c,d]:[a,c,b,a,d,c])v(...q);
  }
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('normal',new Float32BufferAttribute(nor,3));return g;
}

// `lift(u,v)`: height of the ground there against the floor of the stand.
export function panathenaicShip(lift=()=>0,fine=true){
  const k=kit('panathenaic ship'),r=k.rng,n=fine?44:16,floor=.98; // keel above the stand
  const at=([x,y,z])=>[x,y+floor,z];
  // ---- Hull: pitched below, painted above, a wale between ----
  const rows=fine?13:6;
  for(const s of [-1,1])for(let i=0;i<rows;i++){
    const h0=i/rows,h1=Math.min(1,(i+1)/rows+.008),mid=(h0+h1)/2,paint=mid>.52;
    const c=mid<.46?pitch:mid<.54?red:mid<.80?pine:mid<.92?blue:red;
    k.as(paint&&mid>.8||mid>=.46&&mid<.54?'paint':'wood',()=>k.add(strake(s,h0,h1,n,mid>=.46&&mid<.54?.028:0),c,[0,floor,0],[0,0,0],1,mid<.46?.12:.15));
  }
  for(const s of [-1,1])for(let i=0;i<4;i++)k.add(strake(s,i/4,(i+1)/4,fine?26:12,-.035),pitch,[0,floor,0],[0,0,0],1,.1); // the inner skin
  // White key-like teeth along the blue band, by hand and not quite even.
  if(fine)for(const s of [-1,1])for(let i=0;i<54;i++){
    const x=-4.7+i*.172,[,y,z]=skin(x,.845,s,.026),a=Math.atan2(half(x+.1)-half(x-.1),.2)*-s;
    k.as('paint',()=>k.box(.085,.052,.010,i%2?white:saffron,[x+r.range(-.006,.006),y+floor+(i%2?.018:-.018),z],[0,a,0]));
  }
  const edge=(h,s,rad,c,out=0,a=-L,b=L-.02)=>{const pts=[];for(let i=0;i<=24;i++)pts.push(at(skin(a+(b-a)*i/24,h,s,out)));k.cord(pts,rad,c,fine?60:20,fine?7:5)};
  for(const s of [-1,1]){edge(1,s,.052,oak,-.01);edge(.50,s,.043,oak,.02)}
  k.cord(Array.from({length:21},(_,i)=>at([-L-.02+(2*L+.04)*i/20,keel(-L+2*L*i/20)-.05,0])),.075,oak,48,7);
  // Deck, thwarts and the ribs that show above it.
  for(let i=0;i<34;i++){const x=-4.5+i*.268,w=half(x)*.93;if(w>.12)k.box(.262,.045,2*w,pine,[x,floor+rail(x)-.40,0])}
  if(fine)for(let i=0;i<18;i++)for(const s of [-1,1]){const x=-4.3+i*.5;k.box(.07,.40,.055,oak,[x,floor+rail(x)-.21,s*(half(x)-.07)])}
  for(let i=0;i<5;i++){const x=-2.7+i*1.25;if(Math.abs(x-.4)>.5)k.box(.24,.05,2*half(x)*.92,oak,[x,floor+rail(x)-.13,0])}
  // Bow: stem post, a small bronze-shod ram and the eyes that let her see.
  k.cord([at([L-.45,.17,0]),at([L-.05,.36,0]),at([L+.03,.9,0]),at([L+.03,1.5,0]),at([L+.06,2.0,0]),at([L+.02,2.4,0]),at([L-.24,2.68,0])],.125,oak,fine?34:12,fine?10:6);
  k.as('bronze',()=>{k.box(.60,.25,.15,bronze,at([L+.27,.44,0]));for(const dy of [-.095,0,.095])k.box(.34,.034,.27,bronze,at([L+.44,.44+dy,0]));k.box(.30,.30,.21,bronze,at([L+.06,.44,0]))});
  k.box(.75,.20,.16,oak,at([L-.02,.42,0]));
  for(const s of [-1,1]){
    const x=4.42,[,y,z]=skin(x,.69,s,.016),a=Math.atan2(half(x+.12)-half(x-.12),.24)*-s,turn=[s*.10,a,0];
    const disc=(rx,ry,d,c,dx=0)=>k.as('paint',()=>k.ball(1,c,[x+dx*Math.cos(a),y+floor,z+s*d],[rx,ry,.012],turn,3));
    disc(.215,.135,.004,pitch);disc(.19,.112,.011,white);disc(.088,.088,.018,blue,.02);disc(.046,.046,.026,pitch,.02);
    const q=[];for(let i=0;i<=8;i++){const u=-.25+.5*i/8,X=x+u,[,,Z]=skin(X,.74,s,.03);q.push([X,y+floor+.17+.05*Math.cos(u*6),Z])}
    k.as('paint',()=>k.cord(q,.017,red,16,5));
  }
  // Stern: five gilded slats fan inward over the helmsman's place.
  for(let j=0;j<5;j++){const a=j*.05;k.as(j%2?'paint':'gold',()=>k.cord([at([-L+.06,rail(-L)-.12+a,(j-2)*.05]),at([-L-.36+a,rail(-L)+.62,(j-2)*.09]),at([-L-.10+a*2,rail(-L)+1.22,(j-2)*.15]),at([-L+.52+a*2,rail(-L)+1.36-a,(j-2)*.21])],.040,j%2?red:[.55,.36,.09],20,6))}
  k.box(.62,.42,.72,pine,at([-4.35,rail(-4.35)-.18,0]));k.box(.70,.05,.80,oak,at([-4.35,rail(-4.35)+.05,0]));
  for(const s of [-1,1]){ // steering oars, lashed up
    k.rod(at([-4.2,rail(-4.2)+.55,s*(half(-4.2)+.13)]),at([-5.35,.52,s*(half(-5)+.30)]),.036,pine,8);
    k.box(.50,.78,.032,red,at([-5.40,.42,s*(half(-5)+.31)]),[0,0,-.85]);
    for(const d of [0,.09])k.cord([[-4.32-d,rail(-4.3)+floor+.10,s*half(-4.3)],[-4.36-d,rail(-4.3)+floor+.20,s*(half(-4.3)+.20)],[-4.32-d,rail(-4.3)+floor-.10,s*(half(-4.3)+.10)]],.012,rope,10,4);
  }
  // ---- Mast, yard and ropes ----
  const mx=.4,foot=floor+.35,top=floor+8.1,yard=floor+7.05;
  k.rod([mx,foot,0],[mx,top,0],.115,pine,12,.066);
  k.ball(.095,[.55,.36,.09],[mx,top+.06,0],[1,1.15,1],[0,0,0],2);
  for(const y of [rail(mx)+floor-.36,yard-.36,yard+.34])for(let i=0;i<4;i++)k.add(ring(y<4?.118:.082,.012),rope,[mx,y+i*.024,0],[Math.PI/2,0,0]);
  // The yard lies across the ship; the cover is a plain cloth laced along it.
  k.rod([mx+.14,yard,-3.05],[mx+.14,yard,0],.034,pine,9,.056);k.rod([mx+.14,yard,3.05],[mx+.14,yard,0],.034,pine,9,.056);
  const sag=z=>.05+.035*Math.sin(z*5.1)+.03*Math.sin(z*11+1);
  for(let i=0;i<20;i++){const z=-2.62+i*.262,w=z+.262;k.as('cloth',()=>k.rod([mx+.15,yard-sag(z),z],[mx+.15,yard-sag(w),w+.012],.120+.018*Math.sin(i*2.3),linen,fine?12:7,.120+.018*Math.sin((i+1)*2.3)))}
  for(let i=0;i<=20;i++){const z=-2.62+i*.262;k.add(ring(.135,.011),rope,[mx+.15,yard-sag(z),z])}
  for(const [z,l] of [[-2.0,.52],[-.7,.36],[1.3,.60],[2.45,.42]])k.as('cloth',()=>k.box(.030,l,.10,linen,[mx+.17,yard-.13-l/2,z],[.05,.2*z,.03]));
  const line=(a,b,s=.12,rad=.013)=>k.cord([a,[(a[0]+b[0])/2,(a[1]+b[1])/2-s,(a[2]+b[2])/2],b],rad,rope,fine?18:7,5);
  line([mx,top-.15,0],at([L-.16,rail(L)+.45,0]));line([mx,top-.15,0],at([-L+.35,rail(-L)+.05,0]),.18);
  for(const s of [-1,1]){
    for(const x of [-.5,.1,.9])line([mx,top-.30,0],at([x,rail(x)+.02,s*half(x)]),.05,.012);
    line([mx+.14,yard,s*2.95],[mx,top-.12,0],.03);                     // lifts
    line([mx+.14,yard,s*2.98],at([-3.7,rail(-3.7)+.02,s*half(-3.7)]),.45); // braces
  }
  // The halyard that raised the robe, made fast at the foot of the mast and coiled.
  line([mx-.09,yard+.2,0],[mx-.16,floor+rail(mx)-.05,.05],0,.016);
  for(let i=0;i<5;i++)k.add(ring(.17-.012*i,.017),rope,[mx-.48,floor+rail(mx)-.36+i*.03,.28],[Math.PI/2,0,0]);
  // ---- Garlands of the feast, now dry ----
  const swag=(a,b,drop)=>{
    const q=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-drop*4*t*(1-t),a[2]+(b[2]-a[2])*t],N=fine?15:5;
    k.cord([q(0),q(.25),q(.5),q(.75),q(1)],.016,dryer,12,4);
    for(let i=0;i<N;i++){const p=q((i+.5)/N);for(let j=0;j<(fine?3:1);j++){const f=r.range(0,6.28);
      k.as('leaf',()=>k.ball(1,j===1?dryer:dry,[p[0]+.035*Math.cos(f),p[1]+r.range(-.06,.02),p[2]+.045*Math.sin(f)],[.062,.012,.020],[r.range(-1,1),f,r.range(-1.1,.3)],0))}}
    k.as('cloth',()=>k.box(.030,.30,.007,r.random()<.5?saffron:red,[b[0],b[1]-.17,b[2]],[r.range(-.1,.1),r.range(-.5,.5),r.range(-.1,.1)]));
  };
  for(const s of [-1,1])for(let i=0;i<8;i++){const x=-4.3+i*1.08,y=x+1.08,o=.075;if(i===3&&s>0)continue; // one has come down
    swag(at([x,rail(x)-.03,s*(half(x)+o)]),at([y,rail(y)-.03,s*(half(y)+o)]),.23)}
  // ---- The wagon under her: two beams, four axles, solid wheels ----
  for(const s of [-1,1]){
    k.box(8.2,.24,.20,oak,[0,.70,s*.62]);
    for(const x of [-3.0,-1.0,1.0,3.0]){
      k.add(wheel(.44,.115),pine,[x,.44,s*1.02],[Math.PI/2,0,0]);
      k.as('bronze',()=>{k.add(ringed(.452,.10),[.12,.105,.095],[x,.44,s*1.02],[Math.PI/2,0,0]);k.rod([x,.44,s*1.07],[x,.44,s*1.17],.062,bronze,10)});
      for(const d of [-.19,.19])k.box(.60,.055,.03,oak,[x,.44+d,s*1.085]);
      for(const d of [-1,1])k.box(.30,.17,.24,stone,[x+d*.50,.06,s*1.02],[0,0,d*-.30]);   // chocks
    }
    for(const x of [-2.6,-.9,.9,2.6]){const [,y,z]=skin(x,.40,s);k.rod([x,.80,s*.70],[x,y+floor-.03,z*.96],.052,oak,8)}
  }
  for(const x of [-3.0,-1.0,1.0,3.0])k.box(.17,.17,2.1,oak,[x,.50,0]);
  for(const x of [-3.6,-1.8,0,1.8,3.6])k.box(.22,Math.max(.12,keel(x)+floor-.92),.95,oak,[x,.80+Math.max(.12,keel(x)+floor-.92)/2,0]);
  k.rod([4.0,.62,0],[6.25,.20,0],.066,oak,9);k.box(.10,.10,1.3,oak,[6.15,.24,0]);          // the draught pole, lowered
  // ---- Rail about the stand, a bench for the keeper, his jar ----
  const X=6.75,Z=2.55,posts=[];
  for(let i=0;i<=6;i++)for(const s of [-1,1])posts.push([-X+2*X*i/6,s*Z]);
  for(const s of [-1,1])posts.push([s*X,0]);
  for(const [x,z] of posts){const y=lift(x,z);k.box(.10,1.25,.10,oak,[x,y+.36,z],[r.range(-.02,.02),0,r.range(-.02,.02)]);k.box(.13,.04,.13,oak,[x,y+1.0,z])}
  const tie=(a,b)=>{const y=lift(...a)+.86,w=lift(...b)+.86;k.cord([[a[0],y,a[1]],[(a[0]+b[0])/2,(y+w)/2-.13,(a[1]+b[1])/2],[b[0],w,b[1]]],.019,rope,12,5)};
  for(let i=0;i<6;i++)for(const s of [-1,1])tie([-X+2*X*i/6,s*Z],[-X+2*X*(i+1)/6,s*Z]);
  for(const s of [-1,1])for(const e of [-1,1])tie([s*X,e*Z],[s*X,0]);
  const by=lift(-5.6,1.7);k.box(1.25,.055,.34,pine,[-5.6,by+.43,1.75]);for(const d of [-.5,.5])k.box(.07,.42,.28,oak,[-5.6+d,by+.21,1.75]);
  return k.done();
}
const ring=(r,t)=>new TorusGeometry(r,t,5,18);
const wheel=(r,t)=>new CylinderGeometry(r,r,t,26);
const ringed=(r,t)=>new CylinderGeometry(r,r,t,30,1,true);
