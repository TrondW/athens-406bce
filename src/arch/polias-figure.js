// The old image of Athena Polias: a small figure of olive wood, so thickly dressed that little of the wood is seen.
//
// Known. It was of olive wood, and people said that it had fallen from heaven (Pausanias 1.26.6). The women of the
// Praxiergidai dressed it in the robe, took off its dress once a year, veiled it and washed it (IG I3 7; Plutarch,
// Alkibiades 34). It wore a diadem, earrings, a band on the neck, five necklaces, a gold owl, a gold aegis, a gold
// gorgoneion, and held a gold bowl in its hand (inventories of the years about 370, IG II2 1424a, after J. H. Kroll,
// Hesperia Suppl. 20, 1982). In 406 the same things are likely, not attested.
// Ours: that it stood (some see it seated), its height of 1.15 m, its face, the colours and pictures of the robe, and
// where the owl sat. The pictures on it, gods against giants, belong to the robe of the Panathenaia.
//
// Metres of the figure: sole at y = 0, looking along +z, its right hand towards -x.
import {surface,ellipsoid,lathe,tube} from './geom.js';
import skull from '../data/polias-head.js';

export const poliasHeight=1.15;
const H=.166,neck=.985,clamp=(x,a,b)=>x<a?a:x>b?b:x,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
const TAU=Math.PI*2;

// ---- the head: distances from the middle of the skull, denser in front ----
export const headGrid=Object.freeze({nu:80,nv:72});
const lon=u=>TAU*(u-.5)-.62*Math.sin(TAU*(u-.5)),lat=v=>.02+2.62*v;
export function headAt(i,j){
  const a=lon(i/headGrid.nu),b=lat(j/(headGrid.nv-1));
  return [Math.sin(b)*Math.sin(a),Math.cos(b),Math.sin(b)*Math.cos(a)];
}
let radii=null;
function skin(){
  if(radii)return radii;const s=atob(skull.skin),n=s.length/2;radii=new Float32Array(n);
  for(let i=0;i<n;i++)radii[i]=skull.lo+(skull.hi-skull.lo)*(s.charCodeAt(2*i)+256*s.charCodeAt(2*i+1))/65535;
  return radii;
}
const headAtHeight=neck+H*.5;   // middle of the skull above the sole
function head(m,step){
  const {nu,nv}=headGrid,r=skin(),pt=(i,j,q)=>{const k=((i%nu)+nu)%nu,d=headAt(k,j),l=r[j*nu+k]*H;q[0]=d[0]*l;q[1]=headAtHeight+d[1]*l-.02*H;q[2]=d[2]*l+.03*H;return q};
  const us=[],vs=[];for(let i=0;i<=nu;i+=step)us.push(i);for(let j=0;j<nv;j+=step)vs.push(j);if(vs.at(-1)!==nv-1)vs.push(nv-1);
  const base=m.count,a=[0,0,0],b=[0,0,0],c=[0,0,0],d=[0,0,0],p=[0,0,0];
  for(const j of vs)for(const i of us){
    pt(i,j,p);pt(i-1,j,a);pt(i+1,j,b);pt(i,Math.max(0,j-1),c);pt(i,Math.min(nv-1,j+1),d);
    const tx=b[0]-a[0],ty=b[1]-a[1],tz=b[2]-a[2],sx=d[0]-c[0],sy=d[1]-c[1],sz=d[2]-c[2];
    let x=sy*tz-sz*ty,y=sz*tx-sx*tz,z=sx*ty-sy*tx;const l=Math.hypot(x,y,z)||1;
    // The hollows keep the oil and the smoke.
    const k=((i%nu)+nu)%nu,here=r[j*nu+k],near=(r[j*nu+(k+2)%nu]+r[j*nu+(k+nu-2)%nu]+r[Math.max(0,j-2)*nu+k]+r[Math.min(nv-1,j+2)*nu+k])/4;
    m.v(p[0],p[1],p[2],x/l,y/l,z/l,[clamp((near-here)*34,0,1),clamp((here-near)*26,0,.8),0,0]);
  }
  const W=us.length;for(let j=0;j<vs.length-1;j++)for(let i=0;i<W-1;i++){const q=base+j*W+i;m.q(q,q+W,q+W+1,q+1)}
}

// ---- the robe ----
// Half width, half depth and middle of the dressed figure at each height.
const skirt=y=>{const t=y/.74;return [mix(.176,.146,smooth(0,.55,t))+.006*smooth(.6,.9,t),mix(.140,.104,smooth(0,.6,t)),mix(.012,.004,t)]};
const round=(a,w,d)=>{const c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)),n=2.35;return (c**n/d**n+s**n/w**n)**(-1/n)};
const arm=.98,hitch=a=>Math.exp(-(((Math.abs(a)-arm)/.27)**4));   // the forearms lift the hem beside the front
const pleat=(a,n,sharp=.65)=>{const s=Math.sin(a*n/2);return 2*Math.abs(s)**sharp-1};
/** Angle 0 is the front, positive to her left (+x). */
function skirtAt(a,t,q,flat=0){
  const y=mix(.040,.745,t),[w,d,z]=skirt(y),b=Math.abs(a),free=smooth(.40,.56,b);   // the band of pictures hangs flat
  const n=30,amp=mix(.0125,.0040,smooth(0,.95,t))*free,r=round(a,w,d)+amp*pleat(a+.10*Math.sin(3*a+1.3)*(1-t),n)+.004*Math.sin(a*5+t*3)*free*(1-t)+flat;
  q[0]=r*Math.sin(a);q[1]=y+(t===0?.004*pleat(a,n)*free:0);q[2]=z+r*Math.cos(a);return q;
}
const fold=a=>.560+.018*Math.cos(2*a)+.150*hitch(a)-.030*Math.exp(-(((Math.abs(a)-1.75)/.30)**2));
function overAt(a,t,q,out=0){
  // From the neck over the shoulder, then down.
  const s=clamp(t/.34,0,1),k=Math.sin(s*Math.PI/2),g=clamp((t-.34)/.66,0,1),front=Math.max(0,Math.cos(a)),hem=fold(a);
  const top=mix(.972-.020*front,.905,(1-Math.cos(s*Math.PI/2))),y=t<.34?top:mix(.905,hem,g);
  const w=mix(.050,.196,k)+.016*smooth(0,1,g),d=mix(.050,.097,k)+.012*smooth(0,.5,g)*front+.008*g;
  // Pleats spread from the pins on the shoulders and open towards the hem.
  const open=smooth(.22,.9,t),pins=Math.exp(-(((Math.abs(a)-1.45)/.55)**2)),n=26;
  const p=pleat(a+.22*Math.sin(2*a)*(1-open),n,.7),amp=mix(.0016,.0088,open)*(1-.35*pins*(1-open));
  const lift=.030*hitch(a)*smooth(.45,.95,t),r=round(a,w,d)+amp*p+lift+out;
  const zag=t>.985?.006*p:0;
  q[0]=r*Math.sin(a);q[1]=y+zag;q[2]=.004+r*Math.cos(a);return q;
}
const uvs=(u,v,sway)=>[u,v,sway,0];
/** Cloth: aux holds u, v of the picture and how far the wool may stir. The picture: pipeline/polias_peplos.py. */
export const robeMap=Object.freeze({band:[.595,.995,.004,.996],skirt:[.004,.575,.004,.590],over:[.004,.575,.612,.996]});
function robe(m,k){
  const {band,skirt:s,over}=robeMap,edge=.42,open=Math.PI;
  // The pictures down the front, then the rest of the skirt from there round the back, mirrored right and left.
  surface(m,(u,v,q)=>skirtAt(mix(-edge,edge,u),v,q),Math.max(4,Math.round(12*k)),Math.max(6,Math.round(16*k)),{aux:(u,v)=>uvs(mix(band[0],band[1],u),mix(band[2],band[3],v),.05*(1-v))});
  for(const side of [-1,1])surface(m,(u,v,q)=>skirtAt(side*mix(edge,open,u),v,q),Math.max(18,Math.round(76*k)),Math.max(5,Math.round(12*k)),{flip:side<0,aux:(u,v)=>uvs(mix(s[0],s[1],u),mix(s[2],s[3],v),.05*(1-v))});
  for(const side of [-1,1])surface(m,(u,v,q)=>overAt(side*mix(0,open,u),1-v,q),Math.max(20,Math.round(84*k)),Math.max(8,Math.round(20*k)),{flip:side<0,aux:(u,v)=>uvs(mix(over[0],over[1],u),mix(over[2],over[3],v),.06*smooth(.5,0,v))});
}

// ---- wood that shows: neck, forearms, hands, feet, locks on the back ----
const line=(...p)=>(t,q)=>{const n=p.length-1,i=Math.min(n-1,Math.floor(t*n)),f=t*n-i,g=k=>p[clamp(k,0,n)],[a,b,c,d]=[g(i-1),g(i),g(i+1),g(i+2)];
  for(let k=0;k<3;k++)q[k]=.5*(2*b[k]+(c[k]-a[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f*f+(3*b[k]-a[k]-3*c[k]+d[k])*f*f*f)};
export const hands=Object.freeze({right:[-.150,.700,.262],left:[.150,.706,.246]});
function hand(m,side,k){
  const [x,y,z]=side<0?hands.right:hands.left,e=[side*.176,.668,.030],n=Math.max(6,Math.round(11*k)),l=Math.max(4,Math.round(9*k));
  tube(m,line(e,[side*.170,.676,.110],[side*.156,y-.009,z-.066],[x,y-.006,z-.034]),t=>mix(.027,.0165,smooth(0,.85,t)),l,n);
  // An open palm, the fingers a little bent: she takes what is brought.
  m.push().translate(x,y-.006,z-.012).rotateX(-.10);ellipsoid(m,.0225,.0085,.030,n,6);m.pop();
  for(let i=0;i<4;i++){const u=x+(i-1.5)*.0112,r=.0056-.0004*Math.abs(i-1.3),far=z+.052-.004*Math.abs(i-1.4);
    tube(m,line([u,y-.007,z+.008],[u,y-.004,z+.030],[u,y+.006,far]),t=>r*(1-.35*t),Math.max(3,Math.round(6*k)),Math.max(5,Math.round(7*k)));ellipsoidAt(m,u,y+.006,far,r*.66,k)}
  tube(m,line([x-side*.017,y-.006,z-.020],[x-side*.029,y,z-.004],[x-side*.031,y+.009,z+.014]),t=>.0068*(1-.3*t),Math.max(3,Math.round(6*k)),Math.max(5,Math.round(7*k)));
  ellipsoidAt(m,x-side*.031,y+.009,z+.014,.0048,k);
}
const ellipsoidAt=(m,x,y,z,r,k)=>{m.push().translate(x,y,z);ellipsoid(m,r,r,r,Math.max(5,Math.round(7*k)),4);m.pop()};
function wood(m,k){
  head(m,k>.8?1:k>.4?2:4);
  const n=Math.max(8,Math.round(20*k));
  tube(m,line([0,.930,-.010],[0,.985,-.008],[0,neck+.045,-.004]),t=>mix(.047,.038,t),4,n);
  for(const s of [-1,1]){
    hand(m,s,k);
    // Straight toes on a plank, side by side.
    m.push().translate(s*.052,.016,.128);ellipsoid(m,.031,.020,.062,n,6);m.pop();
    if(k>.8)for(let i=0;i<5;i++){m.push().translate(s*(.030+.0115*i),.012,.184-.0062*i-(i===0?-.002:0));ellipsoid(m,i?.0056:.0078,.0078,.016,7,5);m.pop()}
  }
  // Long locks, cut as rows of beads, over the back.
  if(k>.4){
    const bead=t=>.0098*(.80+.20*Math.abs(Math.sin(t*Math.PI*13)))*(1-.35*smooth(.85,1,t));
    for(let i=0;i<9;i++){const a=Math.PI+(i-4)*.30,x=Math.sin(a),z=Math.cos(a);
      tube(m,line([x*.060,neck+.070,z*.066-.008],[x*.062,neck+.010,z*.062-.008],[x*.100,.915,z*.092-.006],[x*.108,.815,z*.104-.008]),bead,k>.8?40:14,Math.max(5,Math.round(6*k)))}
  }
}

// ---- gold ----
/** A point on the front of the dressed breast. a, r: angle and distance round (0, .845). */
const breast=(x,y,out,q=[0,0,0])=>{
  // The nearest height on the cloth, without its pleats.
  const g=clamp((.905-y)/(.905-.578),0,1),s=y>.905?clamp(1-(y-.905)/.05,0,1):1,w=y>.905?mix(.050,.196,Math.sin(s*Math.PI/2)):.196+.016*smooth(0,1,g),d=y>.905?mix(.050,.097,Math.sin(s*Math.PI/2)):.097+.012*smooth(0,.5,g)+.008*g;
  const n=2.35,c=clamp(Math.abs(x)/w,0,.98);q[0]=x;q[1]=y;q[2]=.004+d*(1-c**n)**(1/n)+out;return q;
};
function regalia(m,k){
  const n=Math.max(12,Math.round(40*k)),fine=k>.8;
  // Diadem: a band that rises over the brow, with a beaded edge and flowers.
  const ring=(a,h,o)=>{const rise=.014*Math.exp(-((a/.9)**2)),w=.0655+o,d=.0790+o;return [w*Math.sin(a),neck+.110+h*(.024+rise)-.006*Math.cos(a)+.004,d*Math.cos(a)-.010+.006*h]};
  surface(m,(u,v,q)=>{const p=ring(TAU*(u-.5),v,.0016);q[0]=p[0];q[1]=p[1];q[2]=p[2]},n+8,2,{closedU:true});
  surface(m,(u,v,q)=>{const p=ring(TAU*(u-.5),v,-.0006);q[0]=p[0];q[1]=p[1];q[2]=p[2]},n+8,1,{closedU:true,flip:true});
  if(k>.4)for(const h of [0,1])tube(m,(t,q)=>{const p=ring(TAU*(t-.5),h,.0010);q[0]=p[0];q[1]=p[1];q[2]=p[2]},.0021,n+8,fine?6:4);
  if(fine)for(let i=-5;i<=5;i++){const a=i*.27,p=ring(a,.5,.0022);m.push().translate(...p).rotateY(a).rotateX(Math.PI/2);
    lathe(m,[[.0075,0,.4,0],[.0062,.0016],[.0034,.0010,.5,0],[.0026,.0030],[.0004,.0036]],10);m.pop()}
  // Earrings: a disc, and a drop on a wire.
  for(const s of [-1,1]){
    m.push().translate(s*.0615,neck+.056,.012);m.push().rotateZ(-s*Math.PI/2);lathe(m,[[.0095,0],[.0098,.0016],[.0060,.0022,.4,0],[.0045,.0040],[.0004,.0046]],fine?16:8);m.pop();
    if(k>.4){m.push().translate(s*.0022,-.020,0);lathe(m,[[.0004,-.017],[.0040,-.013],[.0052,-.007],[.0030,0],[.0010,.004],[.0010,.013]],fine?10:6);m.pop()}
    m.pop();
  }
  // The band on the neck, and five chains, each a little longer.
  tube(m,(t,q)=>{const a=TAU*t;q[0]=.0415*Math.sin(a);q[1]=neck+.006;q[2]=-.008+.0415*Math.cos(a)},.0036,n,fine?7:4);
  if(k>.4)for(let i=0;i<5;i++){
    const w=.052+.0125*i,drop=.012+.0175*i,beads=22+5*i,f=(t,q)=>{const s=2*t-1,x=w*Math.sin(s*Math.PI/2),y=.962-.004*i-drop*(1-s*s)**1.1-.004*i*(1-Math.abs(s));breast(x,y,.0050+.0012*i,q)};
    tube(m,f,t=>.0020+(i%2?.0014:.0008)*Math.abs(Math.sin(t*Math.PI*beads*1.5+.6)),fine?beads*3:beads,fine?5:4);
    if(fine&&i%2===0)for(let j=1;j<beads/2;j++){const q=[0,0,0];f(2*j/beads,q);m.push().translate(q[0],q[1]-.0045,q[2]+.001);ellipsoid(m,.0019,.0045,.0019,6,4);m.pop()}
  }
  // The aegis: a round collar of gold scales with snakes along its edge, and the Gorgon's head in the middle.
  const cx=0,cy=.842,R=.094,at=(a,r,o,q)=>breast(cx+Math.sin(a)*r*1.18,cy+Math.cos(a)*r*.84,o,q);
  surface(m,(u,v,q)=>{const a=TAU*(u-.5),r=mix(.030,R,v),rows=7,row=v*rows,f=row-Math.floor(row),c=Math.abs(Math.sin((a*13+Math.floor(row)*Math.PI/2)));at(a,r,.0100+(fine?.0016*(f*(1-.55*c)):0),q)},fine?104:Math.round(40*k),fine?21:4,{closedU:true,aux:(u,v)=>[.2,.5,0,0]});
  if(k>.4){
    tube(m,(t,q)=>{at(TAU*t,R,.0098,q)},.0030,fine?64:36,fine?5:4);
    for(let i=0;i<18;i++){const a=TAU*(i+.5)/18;tube(m,(t,q)=>{const c=t*Math.PI*1.45;at(a+.10*Math.sin(c*1.3)*(i%2?1:-1),R+.016*Math.sin(c*.72),.0100+.0050*Math.sin(t*Math.PI),q)},t=>.0024*(1-.55*t),fine?12:5,fine?6:4)}
  }
  gorgon(m,cx,cy,k);
  bowl(m,k);owl(m,k);
  // Pins of the robe on her shoulders.
  for(const s of [-1,1]){const q=overAt(s*1.42,.17,[0,0,0],.004);m.push().translate(...q).rotateZ(-s*.55);ellipsoid(m,.0085,.0050,.0085,fine?12:7,5);m.pop()}
}
function gorgon(m,x,y,k){
  const z=breast(x,y,.012)[2],fine=k>.8;
  m.push().translate(x,y,z).rotateX(-.10);
  // A broad face with its tongue out: round, so that every hollow catches the lamp.
  surface(m,(u,v,q)=>{
    const a=TAU*(u-.5),r=.031*v,X=r*Math.sin(a),Y=r*Math.cos(a),e=(cx,cy,sx,sy,h)=>h*Math.exp(-(((X-cx)/sx)**2)-(((Y-cy)/sy)**2));
    let h=.0085*Math.sqrt(Math.max(0,1-v*v))+e(.0105,.0055,.0046,.0036,.0040)+e(-.0105,.0055,.0046,.0036,.0040)+e(0,-.0005,.0040,.0060,.0042)
      +e(.0110,.0122,.0070,.0020,.0024)+e(-.0110,.0122,.0070,.0020,.0024)-e(0,-.0110,.0130,.0032,.0034)+e(0,-.0165,.0042,.0070,.0042)+e(.0155,-.0050,.0060,.0060,.0020)+e(-.0155,-.0050,.0060,.0060,.0020);
    if(v>.80)h+=.0020*Math.abs(Math.sin(a*9));
    q[0]=X;q[1]=Y;q[2]=h},fine?54:18,fine?15:5,{closedU:true,aux:(u,v)=>[.25,.4,0,0]});
  m.pop();
}
/** The phiale in her right hand, with its boss. */
function bowl(m,k){
  const [x,y,z]=hands.right;m.push().translate(x,y+.0055,z+.012).rotateX(.05).rotateZ(-.03);
  lathe(m,[[.0004,.0125],[.0070,.0112],[.0100,.0040,.5,0,true],[.030,.0052],[.046,.0125],[.0555,.0215,0,.6,true],[.0565,.0205],[.047,.0090],[.032,.0010],[.0004,0]],Math.max(12,Math.round(36*k)));
  m.pop();
}
/** The gold owl on her left hand. */
function owl(m,k){
  const [x,y,z]=hands.left,fine=k>.8,n=fine?16:8;
  m.push().translate(x,y+.004,z+.002).scale(1.12);
  m.push().translate(0,.029,-.002).rotateX(-.22);ellipsoid(m,.0150,.0250,.0150,n,fine?12:6);m.pop();
  m.push().translate(0,.057,.003);ellipsoid(m,.0150,.0128,.0128,n,fine?10:5);
  for(const s of [-1,1]){m.push().translate(s*.0062,.0012,.0108);if(fine)lathe2(m);else ellipsoid(m,.0048,.0048,.0022,8,4);m.pop()}
  if(k>.4)tube(m,(t,q)=>{q[0]=0;q[1]=.0015-.0065*t;q[2]=.0125+.0040*Math.sin(t*2.2)},t=>.0020*(1-.8*t),4,5);
  m.pop();
  if(k>.4)for(const s of [-1,1]){m.push().translate(s*.0135,.030,-.006).rotateX(-.26).rotateZ(s*.10);ellipsoid(m,.0046,.0220,.0115,fine?12:7,fine?8:5);m.pop();
    m.push().translate(s*.0062,.004,.008);ellipsoid(m,.0036,.0034,.0062,7,4);m.pop()}
  m.push().translate(0,.008,-.020).rotateX(.62);ellipsoid(m,.0070,.0150,.0030,8,5);m.pop();
  m.pop();
}
const lathe2=m=>{m.push().rotateX(Math.PI/2);lathe(m,[[.0058,0,.5,0],[.0050,.0022],[.0034,.0012,.6,0],[.0024,.0030],[.0003,.0036]],14);m.pop()};

/** Lays the dressed image on three builders. k: 1 at hand, .5 across the room, .3 from outside. */
export function polias({wood:w,gold,cloth},k=1){wood(w,k);if(gold)regalia(gold,k);robe(cloth,k)}
