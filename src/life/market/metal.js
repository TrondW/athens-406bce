// Struck silver. Each die is cut here as a picture of heights, the way an
// engraver works in reverse: domes, rounded shapes, tapering strokes, dots. A
// coin is a lump of a flan that has met two dies, not quite in the middle, and
// has been through many hands since. From the heights come the slopes, and from
// the slopes the light. No browser is needed for any of this; coin-view.js puts the
// result on a canvas.
// What is on them: tetradrachm of the later fifth century, Athena in a crested
// Attic helmet with three olive leaves and a spiral palmette, her eye seen from
// the front; owl, olive sprig, small crescent, ΑΘΕ, in a sunk square. The
// three obols show the owl from the front between two sprigs. Attested types,
// drawn from general knowledge of them and not after any one coin.
const TAU=Math.PI*2,S=1.16;
const smooth=(pts,closed,k=6)=>{const n=pts.length,o=[],g=i=>closed?pts[(i+n)%n]:pts[Math.max(0,Math.min(n-1,i))];
  for(let i=0;i<(closed?n:n-1);i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);for(let j=0;j<k;j++){const t=j/k,u=t*t,v=u*t;o.push([0,1].map(q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*u+(3*b[q]-a[q]-3*c[q]+d[q])*v)))}}
  if(!closed)o.push(pts[n-1]);return o};
class Die{
  constructor(n){this.n=n;this.H=new Float32Array(n*n);this.lean()}
  /** What is cut from here on is k times larger, leans by a and stands off by x, y. */
  lean(k=1,a=0,x=0,y=0){this.k=k;this.c=k*Math.cos(a);this.s=k*Math.sin(a);this.a=a;this.x=x;this.y=y;return this}
  to(x,y){return [x*this.c-y*this.s+this.x,x*this.s+y*this.c+this.y]}
  each(x0,y0,x1,y1,f){const n=this.n,q=n/(2*S),a=v=>Math.max(0,Math.min(n-1,v));
    const i0=a(Math.floor((x0+S)*q)),i1=a(Math.ceil((x1+S)*q)),j0=a(Math.floor((y0+S)*q)),j1=a(Math.ceil((y1+S)*q));
    for(let j=j0;j<=j1;j++){const y=(j+.5)/q-S;for(let i=i0;i<=i1;i++)f((i+.5)/q-S,y,j*n+i)}}
  /** how: 'on' raises to at least base+h, 'add' lays h on top, 'cut' takes it away. */
  put(k,v,how,base){const H=this.H;if(how==='add')H[k]+=v;else if(how==='cut')H[k]-=v;else{const t=base+v,d=H[k]-t,w=.012;H[k]=d>w?H[k]:d<-w?t:Math.max(H[k],t)+(w-Math.abs(d))**2/(4*w)}}
  dome(x,y,rx,ry=rx,rot=0,h=.1,{how='on',base=0,flat=.5}={}){[x,y]=this.to(x,y);rx*=this.k;ry*=this.k;rot+=this.a;const c=Math.cos(rot),s=Math.sin(rot),m=Math.max(rx,ry);
    this.each(x-m,y-m,x+m,y+m,(a,b,k)=>{const u=((a-x)*c+(b-y)*s)/rx,v=((b-y)*c-(a-x)*s)/ry,d=1-u*u-v*v;if(d>0)this.put(k,h*d**flat,how,base)});return this}
  ring(x,y,r,w,h,o={}){[x,y]=this.to(x,y);r*=this.k;w*=this.k;const {how='on',base=0}=o,m=r+w;this.each(x-m,y-m,x+m,y+m,(a,b,k)=>{const d=1-((Math.hypot(a-x,b-y)-r)/w)**2;if(d>0)this.put(k,h*Math.sqrt(d),how,base)});return this}
  /** A closed outline with a rounded shoulder of width r. */
  shape(p,r,h,{how='on',base=0,curve=true,hold=null}={}){p=p.map(([x,y])=>this.to(x,y));r*=this.k;const q=curve?smooth(p,true,4):p,n=q.length;let x0=9,y0=9,x1=-9,y1=-9;for(const [x,y] of q){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    this.each(x0,y0,x1,y1,(x,y,k)=>{let inn=false,m=9;for(let i=0,j=n-1;i<n;j=i++){const ax=q[j][0],ay=q[j][1],bx=q[i][0]-ax,by=q[i][1]-ay,px=x-ax,py=y-ay;if((q[i][1]>y)!==(ay>y)&&px<bx*py/by)inn=!inn;const t=Math.max(0,Math.min(1,(px*bx+py*by)/(bx*bx+by*by||1))),dx=px-t*bx,dy=py-t*by,d=dx*dx+dy*dy;if(d<m)m=d}
      if(!inn)return;const t=Math.min(1,Math.sqrt(m)/r);this.put(k,h*Math.sqrt(1-(1-t)**2)*(hold?hold(x,y):1),how,base)});return this}
  /** A stroke whose half width runs from r0 to r1. */
  line(p,r0,r1=r0,h=.05,{how='on',base=0,curve=true,mid=0}={}){p=p.map(([x,y])=>this.to(x,y));r0*=this.k;r1*=this.k;mid*=this.k;const q=curve&&p.length>2?smooth(p,false,p.length>8?2:4):p,n=q.length-1,R=Math.max(r0,r1,mid);let x0=9,y0=9,x1=-9,y1=-9;for(const [x,y] of q){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    this.each(x0-R,y0-R,x1+R,y1+R,(x,y,k)=>{let best=0;for(let i=0;i<n;i++){const ax=q[i][0],ay=q[i][1],bx=q[i+1][0]-ax,by=q[i+1][1]-ay,px=x-ax,py=y-ay,t=Math.max(0,Math.min(1,(px*bx+py*by)/(bx*bx+by*by||1))),g=(i+t)/n,w=(r0+(r1-r0)*g)+(mid?(mid-(r0+r1)/2)*4*g*(1-g):0),d=1-((px-t*bx)**2+(py-t*by)**2)/(w*w);if(d>best)best=d}
      if(best>0)this.put(k,h*Math.sqrt(best),how,base)});return this}
  dots(list,r,h,o){for(const [x,y,k=1] of list)this.dome(x,y,r*k,r*k,0,h*k,o);return this}
}
const letters=(d,at,s,h=.075,odd=0)=>{const w=s*.15,L=(x,y,p)=>d.line(p.map(([a,b])=>[x+a*s,y+b*s]),w*.8,w*1.25,h,{curve:false});
  const [a,t,e]=at;L(a[0],a[1],[[0,-.52],[-.4,.5]]);L(a[0],a[1],[[0,-.52],[.4,.5]]);L(a[0],a[1],[[-.24,.14],[.26,.14]]);
  d.ring(t[0],t[1],s*.38,w*1.15,h).dome(t[0],t[1],w*1.1,w*1.1,0,h);
  const f=odd?-1:1;L(e[0],e[1],[[-.3*f,-.5],[-.3*f,.5]]);for(const y of [-.44,0,.44])L(e[0],e[1],[[-.3*f,y],[(y?.34:.22)*f,y]]);return d};
const leaf=(d,x,y,a,l,w,h=.07,o={})=>{const c=Math.cos(a),s=Math.sin(a),p=t=>[x+c*l*t,y+s*l*t];return d.line([p(0),p(.5),p(1)],w*.25,w*.12,h,{mid:w,...o}).line([p(.1),p(.92)],w*.13,w*.08,h*.28,{how:'cut'})};
// ---- the owl of the four drachmas and of the drachma ----
const owl=(d,{moon=true,odd=0}={})=>{
  d.lean(1.07,.10,-.02,.06);
  // tail, body leaning forward, the far wing just seen
  d.shape([[-.30,.40],[-.17,.50],[-.33,.74],[-.45,.70]],.05,.10);for(const t of [0,.5,1])d.line([[-.26+t*.07,.47+t*.04],[-.42+t*.07,.70+t*.02]],.012,.018,.022,{how:'cut'});
  d.shape([[-.20,-.24],[.02,-.27],[.19,-.17],[.25,.02],[.21,.24],[.10,.42],[-.06,.53],[-.22,.53],[-.32,.42],[-.35,.18],[-.30,-.06]],.24,.25);
  // breast: rows of dots that follow the swell of it
  for(let r=0;r<9;r++){const y=-.13+r*.066;for(let i=0;i<4;i++){const x=.205-i*.056-(r>4?(r-4)**2*.0085:0)-(r<2?(2-r)*.028:0);d.dome(x,y+i*.02+(r%2)*.008,.0225,.0265,0,.033,{how:'add'})}}
  // wing, folded, its point beside the tail
  d.shape([[-.24,-.19],[-.07,-.17],[.0,-.02],[-.02,.2],[-.14,.42],[-.36,.62],[-.385,.42],[-.375,.12],[-.33,-.07]],.09,.075,{how:'add'});
  for(let r=0;r<6;r++)for(let i=0;i<5;i++){const y=-.115+r*.058,x=-.265+i*.056+(r%2)*.028-r*.008;if(x<-.045-(r<1?.03:0)&&x>-.35)d.dome(x,y,.0235,.026,0,.032,{how:'add'})}
  for(let i=0;i<5;i++){const x=-.335+i*.068;d.line([[x,.235+(i%2)*.008],[x-.012,.36],[-.355+i*.032,.565-i*.034]],.026,.012,.036,{how:'add'})}
  d.line([[-.345,.225],[-.2,.245],[-.04,.215]],.013,.013,.03,{how:'cut'});
  // thighs, shins, claws on the ground
  d.dome(-.06,.52,.075,.10,.15,.13);d.dome(.07,.47,.07,.105,-.05,.14);
  for(const [x,y] of [[-.065,.58],[.075,.55]]){d.line([[x,y],[x+.012,.735]],.03,.026,.085);for(const [a,b] of [[.13,.0],[.115,.052],[-.055,.03]])d.line([[x+.01,.725],[x+a*.55,.728+b*.5],[x+a,.752+b]],.024,.012,.07)}
  // head from the front, wider than high, with a rim of dots over the brow
  d.shape([[-.31,-.47],[-.24,-.63],[-.08,-.695],[.08,-.695],[.24,-.63],[.30,-.47],[.26,-.29],[.12,-.185],[-.10,-.185],[-.27,-.29]],.21,.285);
  for(let r=0;r<3;r++)for(let i=0;i<9-r;i++){const t=(i-(8-r)/2)/4.6;d.dome(t*.25,-.655+r*.042+t*t*(.10-r*.01),.0185,.0185,0,.022,{how:'add'})}
  for(const s of [-1,1]){const e=odd?.013:0;
    d.dome(s*.122-.003,-.425,.123,.118,0,.055,{how:'cut',flat:1});
    d.ring(s*.122-.003,-.425,.098+e,.024,.052,{how:'add'});d.dome(s*.122-.003,-.425,.066,.066,0,.10,{how:'add'});d.dome(s*.122-.003,-.425,.020,.020,0,.035,{how:'cut'});
    d.line([[s*.012,-.40],[s*.05,-.545],[s*.17,-.575],[s*.265,-.52]],.016,.021,.04,{how:'add'});
    d.line([[s*.272,-.41],[s*.262,-.34],[s*.215,-.275]],.014,.010,.022,{how:'add'});}
  d.shape([[-.034,-.42],[.034,-.42],[.026,-.34],[0,-.262],[-.026,-.34]],.03,.085,{how:'add'});
  d.lean();
  // olive, two leaves and the fruit, and the small moon
  if(moon){d.line([[-.80,-.70],[-.66,-.60],[-.55,-.535]],.022,.015,.06);leaf(d,-.69,-.60,-.42,.33,.062,.085);leaf(d,-.70,-.60,1.05,.33,.062,.085);d.dome(-.525,-.505,.047,.058,-.7,.085);
    d.each(-.56,-.44,-.30,-.12,(x,y,k)=>{const a=Math.hypot(x+.435,y+.285),b=Math.hypot(x+.395,y+.325),t=Math.min(.088-a,b-.078);if(t>0)d.put(k,.07*Math.min(1,Math.sqrt(t/.022)),'on',0)});}
  else{d.line([[-.72,-.72],[-.56,-.50],[-.50,-.32]],.022,.014,.06);leaf(d,-.63,-.60,-.35,.31,.062,.08);leaf(d,-.61,-.58,1.9,.33,.062,.08);d.dome(-.485,-.28,.048,.06,0,.08)}
  return letters(d,[[.50,-.30],[.55,.10],[.52,.50]],.27,.085,odd);
};
// ---- three obols: the owl from the front between two sprigs ----
const facing=d=>{
  d.lean(.86,0,0,-.02);
  d.shape([[-.21,-.22],[.21,-.22],[.31,.05],[.23,.38],[.08,.58],[-.08,.58],[-.23,.38],[-.31,.05]],.24,.25);
  for(let r=0;r<9;r++)for(let i=-2;i<=2;i++)if(Math.abs(i)<3-(r>6))d.dome(i*.062+(r%2)*.0,-.12+r*.068+Math.abs(i)*.012,.026,.029,0,.034,{how:'add'});
  for(const s of [-1,1]){d.shape([[s*.17,-.16],[s*.29,-.04],[s*.33,.15],[s*.24,.44],[s*.16,.50],[s*.18,.2]],.06,.06,{how:'add'});for(let i=0;i<3;i++)d.line([[s*(.21+i*.04),.02+i*.02],[s*(.215+i*.035),.22],[s*(.185+i*.02),.44-i*.03]],.018,.010,.028,{how:'add'});
    d.line([[s*.08,.54],[s*.085,.70]],.034,.03,.09);for(const a of [-.07,0,.07])d.line([[s*.085,.69],[s*.085+a,.765]],.022,.013,.07);
    // sprigs, stalks crossed below
    d.line([[s*.16,.86],[s*.52,.62],[s*.66,.2],[s*.60,-.28],[s*.50,-.5]],.024,.015,.065);[[.60,.44,-.55],[.655,.12,-.75],[.63,-.16,-1.0]].forEach(([x,y,a])=>{const f=s>0?a:Math.PI-a;leaf(d,s*x,y,f,.26,.055,.075);leaf(d,s*x,y,s>0?-2.15:-.99,.22,.05,.075)});leaf(d,s*.5,-.48,s>0?-1.75:-1.39,.22,.05,.075)}
  d.shape([[-.31,-.46],[-.22,-.64],[0,-.70],[.22,-.64],[.31,-.46],[.24,-.26],[0,-.17],[-.24,-.26]],.2,.285);
  for(const s of [-1,1]){d.dome(s*.13,-.43,.125,.12,0,.055,{how:'cut',flat:1});d.ring(s*.13,-.43,.10,.026,.052,{how:'add'});d.dome(s*.13,-.43,.068,.068,0,.10,{how:'add'});d.line([[s*.012,-.40],[s*.05,-.56],[s*.17,-.59],[s*.27,-.53]],.017,.022,.04,{how:'add'})}
  d.shape([[-.036,-.43],[.036,-.43],[0,-.26]],.03,.085,{how:'add',curve:false});
  return letters(d,[[-.36,-.79],[0,.90],[.36,-.79]],.2,.075);
};
// ---- Athena ----
const athena=(d,{plain=false,odd=0}={})=>{
  // crest behind the bowl, its hair combed outwards
  const crest=[[.40,-.80],[.10,-.96],[-.28,-.94],[-.62,-.74],[-.86,-.40],[-.94,.02],[-.90,.42],[-.80,.40],[-.74,.02],[-.66,-.30],[-.46,-.56],[-.18,-.72],[.10,-.74],[.36,-.66]];
  d.shape(crest,.06,.085);
  for(let i=0;i<(plain?18:34);i++){const a=-1.17-i*(plain?.128:.0675),c=Math.cos(a),s=Math.sin(a);d.line([[-.10+c*.68,-.02+s*.74],[-.10+c*.86,-.02+s*.97]],.012,.015,.03,{how:'cut'})}
  // neck
  d.shape([[-.36,.20],[.16,.22],[.20,.46],[.26,.66],[.34,.88],[.0,.97],[-.46,.90],[-.44,.55]],.22,.17);
  // face: brow and nose in one line, full lips, strong round chin
  d.shape([[.36,-.34],[.445,-.16],[.505,-.02],[.565,.115],[.535,.165],[.478,.182],[.522,.222],[.520,.262],[.482,.283],[.518,.312],[.510,.360],[.462,.386],[.486,.432],[.474,.508],[.385,.560],[.24,.535],[.06,.46],[-.10,.32],[-.12,.0],[.05,-.30]],.17,.24);
  d.dome(.235,.235,.19,.20,.2,.045,{how:'add',flat:1.2});d.dome(.42,.475,.08,.075,0,.03,{how:'add',flat:1.2});
  // nose wing and the line beside it, mouth turned up at the end
  d.dome(.492,.118,.042,.036,.3,.03,{how:'add'});d.line([[.445,.075],[.432,.135],[.448,.170]],.012,.012,.022,{how:'cut'});
  d.line([[.535,.274],[.45,.281],[.385,.262],[.352,.232]],.013,.009,.05,{how:'cut'});d.line([[.52,.243],[.45,.246],[.385,.228]],.024,.010,.024,{how:'add'});d.line([[.51,.318],[.45,.322],[.395,.290]],.026,.010,.024,{how:'add'});
  d.dome(.335,.225,.022,.026,0,.02,{how:'cut'});
  // the eye: an almond seen from the front, heavy lids, a round ball
  d.dome(.318,-.045,.135,.085,.12,.040,{how:'cut',flat:1});
  d.shape([[.19,-.035],[.255,-.083],[.335,-.092],[.425,-.040],[.345,.004],[.255,.006]],.035,.045,{how:'add'});
  d.line([[.178,-.035],[.25,-.098],[.338,-.108],[.438,-.040]],.0145,.0145,.042,{how:'add'});d.line([[.178,-.035],[.25,.018],[.345,.018],[.438,-.040]],.0125,.0125,.036,{how:'add'});
  d.dome(.318,-.042,.036,.040,0,.03,{how:'add'});d.line([[.165,-.120],[.25,-.178],[.345,-.180],[.43,-.125]],.014,.018,.030,{how:'add'});
  // hair in waves under the rim, from the brow to the ear
  for(let r=0;r<(plain?2:3);r++){const p=[];for(let i=0;i<=12;i++){const t=i/12;p.push([.405-t*.44-r*.01*(1-t),-.245+t*t*.27+r*.042*(.55+t*.45)+(i%2?.011:-.011)])}d.line(p,.021,.021,.045,{how:'add'})}
  // helmet: bowl, rim, neck guard
  d.shape([[.43,-.335],[.385,-.50],[.22,-.655],[-.02,-.715],[-.27,-.68],[-.49,-.53],[-.62,-.28],[-.655,.02],[-.62,.26],[-.67,.46],[-.52,.50],[-.36,.40],[-.24,.28],[-.13,.12],[-.02,-.08],[.16,-.225],[.32,-.29]],.26,.285);
  d.line([[.445,-.322],[.30,-.278],[.14,-.205],[-.02,-.065],[-.13,.13],[-.24,.295],[-.37,.415],[-.54,.51]],.021,.021,.05,{how:'add'});
  d.line([[-.645,.20],[-.50,.215],[-.33,.17],[-.215,.06]],.015,.012,.036,{how:'add'});
  // three olive leaves upright on the brow
  for(const [x,y,a] of [[.30,-.325,-1.18],[.155,-.285,-1.32],[.02,-.195,-1.46]])leaf(d,x,y,a,.255,.056,.062,{how:'add'});
  // palmette: a spiral tendril and five petals at the back of the bowl
  if(!plain){const sp=[];for(let i=0;i<=26;i++){const t=i/26,a=.5+t*8.2,r=.155*(1-t)+.018;sp.push([-.275+Math.cos(a)*r,-.215+Math.sin(a)*r])}d.line([[-.03,-.17],[-.08,-.09],...sp],.017,.014,.042,{how:'add'});
    for(let i=0;i<5;i++){const a=2.35+i*.36;leaf(d,-.44+Math.cos(a)*.02,-.16+Math.sin(a)*.02,a,.155,.030,.045,{how:'add'})}}
  else d.line([[-.05,-.15],[-.2,-.32],[-.38,-.22],[-.32,-.08],[-.22,-.15]],.022,.016,.042,{how:'add'});
  // locks on the nape, ear, earring of dots, necklace
  for(let i=0;i<4;i++)d.line([[-.40+i*.062,.44-i*.045],[-.415+i*.066,.60],[-.39+i*.07,.74]],.026,.018,.04,{how:'add'});
  d.dome(-.045,.155,.052,.085,.15,.06,{how:'add'});d.dome(-.04,.16,.024,.05,.15,.045,{how:'cut'});
  d.ring(-.02,.305,.056,.019,.05,{how:'add'});d.dome(-.02,.305,.027,.027,0,.06,{how:'add'});for(let i=0;i<8;i++){const a=i/8*TAU;d.dome(-.02+Math.cos(a)*.087,.305+Math.sin(a)*.087,.014,.014,0,.025,{how:'add'})}
  for(let i=0;i<9;i++){const t=i/8;d.dome(-.30+t*.57,.745+Math.sin(t*3.1)*.055-t*.03,.027,.027,0,.045,{how:'add'})}
  return d;
};
const cutters={owl:d=>owl(d),drachma:d=>owl(d,{moon:false}),half:d=>facing(d),obol:d=>owl(d,{moon:false}),foreign:d=>owl(d,{odd:1}),head:d=>athena(d),small:d=>athena(d,{plain:true})};
const kept=new Map();
/** The heights of a die, cut once. fine: for one coin that fills the hand. */
export function die(name,fine=false){const n=fine?420:150,k=name+n;let d=kept.get(k);if(!d){d=cutters[name](new Die(n));kept.set(k,d)}return d}
export const dies=Object.keys(cutters);
const rnd=seed=>{let x=2166136261;for(const c of String(seed))x=Math.imul(x^c.charCodeAt(0),16777619);return()=>{x=Math.imul(x^x>>>15,2246822519);x=Math.imul(x^x>>>13,3266489917);return ((x^=x>>>16)>>>0)/4294967296}};
const grain=(()=>{const g=new Float32Array(4096),r=rnd('grain');for(let i=0;i<4096;i++)g[i]=r();return g})();
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),g=(p,q)=>grain[((q&63)<<6)|(p&63)];return (g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b};
const blur=(src,n,r)=>{const t=new Float32Array(n*n),o=new Float32Array(n*n),w=2*r+1,c=v=>v<0?0:v>=n?n-1:v;
  for(let j=0;j<n;j++){let s=0;for(let i=-r;i<=r;i++)s+=src[j*n+c(i)];for(let i=0;i<n;i++){t[j*n+i]=s/w;s+=src[j*n+c(i+r+1)]-src[j*n+c(i-r)]}}
  for(let i=0;i<n;i++){let s=0;for(let j=-r;j<=r;j++)s+=t[c(j)*n+i];for(let j=0;j<n;j++){o[j*n+i]=s/w;s+=t[c(j+r+1)*n+i]-t[c(j-r)*n+i]}}return o};
const half=.905,WALL=.085;
/**
 * One coin, ready for the light. name: the die. c: turn (degrees), off ([x,y], a tenth of a tenth of its size),
 * wear 0 to 1, copper (all of it), edge (silver skin gone, red shows), scratch, cut, seed.
 */
export function flan(name,n,c={}){
  const fine=n>200,d=die(name,fine),D=d.H,dn=d.n,head=name==='head'||name==='small',r=rnd(c.seed??name+(c.turn??0)),wear=c.wear??.3;
  const ph=[r(),r(),r(),r(),r()].map(v=>v*TAU),amp=[.020,.014,.008,.004],flat=r()*TAU,split=[[r()*TAU,.10+.10*r()],[r()*TAU,.05+.06*r()]];
  const E=a=>{let e=.965+amp[0]*Math.cos(2*a+ph[0])+amp[1]*Math.cos(3*a+ph[1])+amp[2]*Math.cos(5*a+ph[2])+amp[3]*Math.cos(9*a+ph[3]);const f=Math.cos(a-flat);if(f>.8)e=Math.min(e,.925/f);return e};
  const ET=new Float32Array(1025);for(let i=0;i<=1024;i++)ET[i]=E(i/1024*TAU);const R=a=>{const t=((a/TAU)%1+1)%1*1024,i=t|0;return ET[i]+(ET[i+1]-ET[i])*(t-i)};
  const H=new Float32Array(n*n),A=new Float32Array(n*n),T=new Uint8Array(n*n),q=2/(n*half),t0=(c.turn??0)*Math.PI/180,ct=Math.cos(t0),st=Math.sin(t0),ox=(c.off?.[0]??0)*.012,oy=(c.off?.[1]??0)*.012,cap=.36-.13*wear,soft=q*1.1,ex=c.edge?.62+r()*.25:9;
  const sc=1.04;
  for(let j=0;j<n;j++){const y=(j+.5-n/2)*q+.035;for(let i=0;i<n;i++){const x=(i+.5-n/2)*q,k=j*n+i,rr=Math.hypot(x,y),a=Math.atan2(y,x);let e=R(a);
    for(const [sa,len] of split){let u=a-sa;u-=Math.round(u/TAU)*TAU;const g=Math.abs(u)*rr+noise(rr*22,sa*9)*.012-.006,w=.020*(rr-(e-len))/len;if(w>0&&g<w)e=Math.min(e,e-len*(1-g/w)*1.0)}
    const m=e-rr;
    if(m<-soft){ // below the face: the thick side of the lump
      const y2=y-WALL,r2=Math.hypot(x,y2),e2=R(Math.atan2(y2,x)),b=e2-r2;if(y>0&&b>-soft){A[k]=Math.min(1,(b+soft)/(2*soft));T[k]=1;H[k]=-.30-Math.min(.2,-m*1.5)+noise(x*38,y*9)*.02}else H[k]=-.5;continue}
    A[k]=y>.0?1:Math.min(1,(m+soft)/(2*soft));
    const dx=(x-ox)/sc,dy=(y-oy)/sc,u=dx*ct+dy*st,v=dy*ct-dx*st;let h=0;
    const pu=(u/S+1)*.5*dn-.5,pv=(v/S+1)*.5*dn-.5,iu=Math.floor(pu),iv=Math.floor(pv);
    if(iu>=0&&iv>=0&&iu<dn-1&&iv<dn-1){const fu=pu-iu,fv=pv-iv,z=iv*dn+iu;h=(D[z]*(1-fu)+D[z+1]*fu)*(1-fv)+(D[z+dn]*(1-fu)+D[z+dn+1]*fu)*fv}
    const high=h;if(h>cap-.06){const o=h-(cap-.06);h=cap-.06+.06*(1-Math.exp(-o/.06))+o*(.42-.3*wear)}h*=1-.12*wear;
    // the square of the lower die has bitten into the lump
    if(!head){const sq=Math.max(Math.abs(u+.0),Math.abs(v)),w=.80+noise(a*3+9,2)*.03,g=(w-sq)/.05;h+=g>1?0:g<-1?.095:.0475*(1-g*(1.5-.5*g*g))}
    else h-=.05*rr*rr;
    const dd=Math.max(0,Math.min(1,m/.15));h+=.16*(Math.sqrt(1-(1-dd)**2)-1);
    h+=(noise(x*2.3+ph[0],y*2.3+ph[1])-.5)*.035+(noise(x*9+ph[2],y*9)-.5)*.007+(fine?(noise(a*30,rr*7+ph[3])-.5)*.0035*rr+(noise(x*57,y*57+ph[3])-.5)*.0014:0);
    if(c.scratch){const s=Math.abs((x+.42)*.62+(y-.60)*.78);if(s<.012&&x>-.72&&x<-.2)h-=.03*(1-s/.012)}
    // under the skin
    if(c.copper)T[k]=2;
    if(c.edge){let u2=a-ex;u2-=Math.round(u2/TAU)*TAU;const rag=(noise(x*11+ph[4],y*11)-.5)*.16+(noise(x*31,y*31+ph[4])-.5)*.06,rim=.155-Math.abs(u2)*.125+rag-m;let bare=rim;
      const px=head?.235:.0,py=head?.18:-.05,wx=(u-px)/.19,wy=(v-py)/.17;bare=Math.max(bare,(high-.2)*.4+.075-.075*(wx*wx+wy*wy)+rag*.55-.03);if(bare>0){T[k]=2;h-=Math.min(.018,bare*.5)}}
    if(c.cut){const s=(x*.707-y*.707)+(noise(x*9,y*9)-.5)*.012,l=(x+y)*.707,w=.095*(1-Math.min(1,Math.abs(l+.04)/.93)**2);if(w>0&&Math.abs(s)<w*1.35){const g=Math.abs(s)/w;if(g<1){h=Math.min(h,.2)-.17*(1-g)*(w/.095);T[k]=c.edge||c.kind==='bad'?3:4}else h+=.035*(1-(g-1)/.35)}}
    H[k]=h;
  }}
  // slopes and hollows
  const z=1/(2*q),N=new Float32Array(n*n*3),O=new Float32Array(n*n),b1=blur(H,n,Math.max(1,Math.round(n*.012))),b2=blur(H,n,Math.max(2,Math.round(n*.045)));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i;if(!A[k])continue;const l=i?k-1:k,g=i<n-1?k+1:k,u=j?k-n:k,w=j<n-1?k+n:k;let nx=-(H[g]-H[l])*z*1.25,ny=-(H[w]-H[u])*z*1.25,nz=1;if(T[k]===1){const x=(i+.5-n/2)*q;nx=x*1.1+(H[g]-H[l])*z*.4;ny=1;nz=.42}
    const m=1/Math.hypot(nx,ny,nz);N[k*3]=nx*m;N[k*3+1]=ny*m;N[k*3+2]=nz*m;O[k]=Math.max(-1,Math.min(1,(H[k]-b1[k])*14+(H[k]-b2[k])*5))}
  return {n,A,T,N,O,wear};
}
const tones=[[232,227,214],[196,189,174],[172,106,74],[204,104,66],[246,244,236]];
const P1=new Float32Array(1025),P2=new Float32Array(1025);for(let i=0;i<=1024;i++){P1[i]=(i/1024)**9;P2[i]=(i/1024)**60}
/** Light on a coin. px: the bytes of a picture n by n. l: where the light stands, x right, y down, z towards the eye. */
export function shine(f,px,lx=-.55,ly=-.62,lz=.62){
  const {n,A,T,N,O}=f,m=1/Math.hypot(lx,ly,lz);lx*=m;ly*=m;lz*=m;const hm=1/Math.hypot(lx,ly,lz+1),hx=lx*hm,hy=ly*hm,hz=(lz+1)*hm;
  for(let k=0,p=0,v=0;k<n*n;k++,p+=4,v+=3){const a=A[k];if(!a){px[p+3]=0;continue}
    const x=N[v],y=N[v+1],z=N[v+2],o=O[k],t=tones[T[k]],D=x*lx+y*ly+z*lz,h=x*hx+y*hy+z*hz,i=h>0?(h*1024)|0:0,cav=o<0?1+o*.62:1+o*.10;
    const dif=(.15+.12*(z-y)+.52*(D>0?D:0)+.10*(x*-lx+y*-ly>0?x*-lx+y*-ly:0))*cav,sp=(P1[i]*.36+P2[i]*.40)*(o<0?1+o*.8:1)*(T[k]===1?.3:1),w=o<0?-o:0;
    px[p]=t[0]*dif*1.2*(1-w*.10)+255*sp;px[p+1]=t[1]*dif*1.2*(1-w*.15)+250*sp;px[p+2]=t[2]*dif*1.2*(1-w*.24)+238*sp;px[p+3]=a*255}
  return px;
}
