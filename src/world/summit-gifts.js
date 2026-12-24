// Dedications on the Acropolis that written sources or cuttings vouch for.
// Figures are baked by pipeline/summit-gifts.mjs from public-domain casts and
// the project's animals. Their poses are ours: Pausanias (1.22-28) names the
// subject and often the maker, about 150 AD, and G. P. Stevens (Hesperia 5,
// 1936) publishes the cuttings. Where a cutting and a name are joined, the
// link is his or conjectural, as noted at each entry.
//
// Left out because they came after 406: Konon and Timotheos, Zeus by Leochares,
// Io and Kallisto, the Attalid groups, the Agrippa pillar, the inscription of
// Ge and the Chalkotheke. Kylon and Herakles have no known spot.
import {erechtheionFrame,erechtheionPlan} from '../arch/erechtheion-plan.js';
import {BufferAttribute,BufferGeometry,BoxGeometry,CylinderGeometry,SphereGeometry,CanvasTexture,Group,Mesh,MeshStandardMaterial,SRGBColorSpace} from 'three';
import {MADE,kit,kitMaterial} from './sanctuary-surface.js';
import {atticStroke} from '../arch/attic-lettering.js';
import {RNG} from '../core/rng.js';
import {courtGrade} from '../arch/civic-courts.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {declareRole} from '../core/roles.js';
import {eastGifts} from '../data/summit-east.js';

// Middle of the base, quarter turn of its front (0 looks south), size of the
// top course and height. `s` scales the figures; `model` borrows another's.
export const gifts=[
  // North of the way, on the left as one enters, before the gate (Hdt. 5.77).
  {name:'quadriga',pos:[-165.6,-34.6],yaw:-1.30,w:3.3,d:4.5,h:1.15,s:1.12,text:'ΔΕΣΜΟΙΕΝΑΧΛΥΟΕΝΤΙΣΙΔΕΡΕΟΙΕΣΒΕΣΑΝΗΥΒΡΙΝ'},
  // In the sanctuary of Artemis (Paus. 1.23.8). The spot inside it is ours.
  {name:'horse',pos:[-113,-4.6],yaw:2.45,w:2.3,d:4.6,h:.95,text:'ΧΑΙΡΕΔΕΜΟΣΕΥΑΓΓΕΛΟΕΚΚΟΙΛΕΣΑΝΕΘΕΚΕΝ'},
  // Over the cutting east of the altar of Hygieia (Stevens p. 456).
  {name:'diitrephes',pos:[-112.8,-17.7],yaw:2.9,w:.98,d:1.0,h:.62,text:'ΗΕΡΜΟΛΥΚΟΣΔΙΕΙΤΡΕΦΟΣΑΠΑΡΧΕΝ'},
  // Either side of the small gateway, cuttings M and R (Stevens pp. 481-483).
  {name:'marsyas',pos:[-84.2,-15.1],yaw:2.95,w:3.0,d:1.25,h:.55,s:.94},
  {name:'minotaur',pos:[-69.3,-14.2],yaw:2.85,w:3.0,d:1.15,h:.55,s:.94},
  // Cuttings 14 and 15 by the Promachos where Stevens puts these
  // two groups tentatively (p. 510, figs. 42, 43).
  {name:'rock',pos:[-91.3,-41.0],yaw:-.25,w:2.7,d:1.35,h:.42,s:.92},
  {name:'bull',pos:[-95.0,-37.9],yaw:-.25,w:3.5,d:1.35,h:.42,s:.98},
  // By the north-east corner of the porch, next to the Lemnian Athena
  // (Stevens p. 514, fig. 63: tentative).
  {name:'perikles',pos:[-118.6,-39.7],yaw:1.1,w:1.0,d:1.0,h:1.0,text:'ΠΕΡΙΚΛΕΟΣΚΡΕΣΙΛΑΣΕΠΟΙΕ'},
  // Square cuttings in a row along the north side of the Parthenon (Stevens
  // fig. 66). Pausanias passes these gifts here in this order (1.24.2-3).
  {name:'phrixos',pos:[-16.2,-20.6],yaw:2.92,w:2.5,d:1.15,h:.60,s:.95},
  {name:'ox',pos:[-8.4,-22.3],yaw:1.35,w:1.05,d:2.0,h:.85,s:1.05,text:'ΗΕΒΟΛΕΗΕΕΧΣΑΡΕΙΟΠΑΓΟ'},
  {name:'prokne',pos:[-.2,-24.2],yaw:2.9,w:1.25,d:1.05,h:.80,text:'ΑΛΚΑΜΕΝΕΣΑΝΕΘΕΚΕΝ'},
  // By the corner of the temple and opposite its front: the chariot of
  // Pronapes, Apollo, Xanthippos and Anakreon.
  ...eastGifts,
  // "By the temple of Athena, large bronze figures of men facing one another
  // for a fight" (Paus. 1.27.4).
  {name:'fighters',pos:[-1.5,-70.6],yaw:0,w:4.9,d:1.75,h:.60,s:1.2},
];
// Rock-cut beds for stelai inside the north wall of the court: D (seven, set
// at right angles to it), B, C and T, and the row by the steps of Artemis
// (Stevens pp. 459, 475-480, figs. 28, 29). What stood in them is unknown.
export const courtStelai=[
  ...[0,1,2,3,4,5,6].map(i=>({x:-71.75+.05*(i%3),z:-10.6+.60*i,yaw:.10,w:.50+.045*(i*5%4),h:1.30+.17*(i*3%5),t:.13,deed:i%3})),
  {x:-66.6,z:-12.35,yaw:-.18,w:.62,h:1.62,t:.15,deed:1},{x:-64.9,z:-12.75,yaw:-.18,w:.55,h:1.42,t:.14,deed:2},
];
// The first two great stones of the Tribute Lists, 454/3 to 440/39 (IG I3
// 259-280): 3.66 by 1.11 by .39 m and 2.19 by 1.47 by .35 m. Where they stood
// is unknown. They are shown by the terrace of the Promachos, near a cutting
// that Stevens left without a name (fig. 42, no. 16); its larger bed is late (p. 510).
export const tributeStones=[
  {x:-80.2,z:-24.75,yaw:-.12,w:1.11,h:3.66,t:.39,deed:'first'},
  {x:-85.2,z:-25.2,yaw:-.15,w:1.47,h:2.19,t:.35,deed:'second'},
];
// The precinct of Zeus Polieus. Barley mixed with wheat lay on his altar, and
// the ox that came up to eat it was killed with an axe, which was then tried
// for the killing (Paus. 1.24.4, 1.28.10). Which of the walls on the spot are
// his, and everything inside but the grain, the ox and the axe, is conjectural.
const polieus=MONUMENTS_406BCE.zeus_polieus;
const yardAt=(u,v)=>{const a=bearingToRotY(polieus.bearingDeg),c=Math.cos(a),s=Math.sin(a);return {pos:[polieus.enu[0]+c*u+s*v,polieus.enu[1]-s*u+c*v],yaw:a}};
export const zeusYard={altar:yardAt(0,-3.4),ox:yardAt(.25,-.55),stand:yardAt(-4.6,-6.2),pen:yardAt(5.2,-7.6)};
export function polieusYard(ground){
  const k=kit('zeus polieus'),y=courtGrade(polieus,ground).floor,grain=[.46,.34,.15],oak=[.24,.16,.10],earth=[.215,.155,.098];
  const {W,L}=polieus;
  // Earth brought in over the paving, so that hoofs hold.
  const floor=new BoxGeometry(W-2.3,.05,L-2.3,10,1,14),p=floor.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setY(i,.025+.014*Math.sin(p.getX(i)*1.9)*Math.cos(p.getZ(i)*1.3));
  k.add(floor,earth,[0,.012,0]);
  k.box(3.6,.20,2.3,marble,[0,.13,-3.4]);k.box(3.0,.20,1.7,marble,[0,.33,-3.4]);
  k.box(2.5,.62,1.2,marble,[0,.74,-3.4]);k.box(2.74,.11,1.42,marble,[0,1.105,-3.4]);
  for(const j of [-1,1])k.add(new CylinderGeometry(.11,.11,1.36,14),marble,[j*1.24,1.25,-3.4],[Math.PI/2,0,0]);
  // The heap of grain, with a sprinkling over the edge.
  const heap=new SphereGeometry(1,18,6,0,Math.PI*2,0,Math.PI/2);k.as('earth',()=>{
    k.add(heap,grain,[0,1.155,-3.3],[0,.3,0],[.78,.15,.44]);
    for(let i=0;i<70;i++)k.box(.012,.007,.006,grain,[k.rng.range(-1,1),1.166,-3.4+k.rng.range(-.6,.6)],[0,k.rng.range(0,3),0]);
  });
  // Table with the axe and a basin, a pen of hurdles, straw bedding.
  k.box(1.5,.07,.62,marble,[-4.6,.80,-6.2]);for(const j of [-1,1])k.box(.16,.74,.52,marble,[-4.6+j*.5,.40,-6.2]);
  k.rod([-5.12,.862,-6.3],[-4.30,.862,-6.12],.017,oak,7);k.as('bronze',()=>{k.box(.075,.035,.20,[.42,.30,.15],[-4.36,.866,-6.13],[0,.2,0]);k.turn([[0,.84],[.10,.845],[.17,.90],[.185,.93],[.17,.925],[.09,.86],[0,.855]],[.44,.31,.15],[-4.12,-.005,-6.2])});
  for(const [a,b] of [[[3.0,-9.2],[3.0,-6.2]],[[3.0,-6.2],[5.4,-6.2]]]){
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(l/1.0);
    for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n;k.rod([x,-.02,z],[x,1.25,z],.04,oak,7,.032)}
    for(const h of [.38,.72,1.06])k.rod([a[0],h,a[1]],[b[0],h+.03,b[1]],.027,oak,6);
  }
  k.as('earth',()=>k.add(new SphereGeometry(1,20,5,0,Math.PI*2,0,Math.PI/2),[.47,.36,.17],[5.3,.02,-7.9],[0,0,0],[2.0,.07,1.3]));
  k.box(1.5,.34,.5,marble,[7.0,.19,-9.3]);
  const g=k.done();g.rotateY(bearingToRotY(polieus.bearingDeg));g.translate(polieus.enu[0],y,polieus.enu[1]);
  return g;
}
export function* giftFootprints(){
  yield {pos:zeusYard.altar.pos,rot:zeusYard.altar.yaw,halfW:1.8,halfD:1.15,h:2};
  yield {pos:zeusYard.ox.pos,rot:zeusYard.ox.yaw,halfW:.45,halfD:1.15,h:2.2};
  yield {pos:zeusYard.stand.pos,rot:zeusYard.stand.yaw,halfW:.8,halfD:.36,h:1.6};
  for(const {pos,yaw,w,d,h} of gifts)yield {pos,rot:yaw,halfW:w/2+.16,halfD:d/2+.16,h:h+1.9};
  for(const {x,z,yaw,w,h,t} of [...courtStelai,...tributeStones])yield {pos:[x,z],rot:yaw,halfW:w/2+.06,halfD:t/2+.06,h};
}

// ---- The old temple of Athena: walls down, foundations in the ground. ----
// Corners from Stevens fig. 66 after Dorpfeld: a ring of hard grey limestone
// under the colonnade and bluer blocks under the cella. Persians burnt it in
// 480. How much of the west room still stood in 406 is disputed, so only the
// beds that survive today are laid.
const ring=[[-10.9,-61.1],[-8.1,-38.8],[-51.7,-32.7],[-55,-55.5]],cella=[[-16.3,-55.3],[-14.3,-42.2],[-47.7,-37.4],[-49.6,-50.7]];
const along=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const rows=[
  ...[0,.86].flatMap(o=>ring.map((a,i)=>({a,b:ring[(i+1)%4],off:o,w:.80,keep:.62}))),
  ...cella.map((a,i)=>({a,b:cella[(i+1)%4],off:0,w:1.0,keep:.80})),
  // The two cross walls and the wall between the inner rooms.
  ...[.36,.64].map(t=>({a:along(cella[1],cella[2],t),b:along(cella[0],cella[3],t),off:0,w:.95,keep:.74})),
  {a:along(along(cella[1],cella[2],.64),along(cella[0],cella[3],.64),.5),b:along(cella[2],cella[3],.5),off:0,w:.8,keep:.66},
];
// The terrace beside the Erechtheion is paved; there the beds lie under the flags.
const frame=erechtheionFrame(),{court:precinct}=erechtheionPlan();
const underPaving=(x,z,r)=>{const [u,v]=frame.local(x,z);return u>precinct.terrace-.5-r&&v>precinct.gate-.6-r&&v<15.2+r};
// A block of the bed: rubbed edges and broken corners, its foot in the rock.
function bedBlock({len,w,tilt:[a,b]},rng){
  const ring=[],P=[],ix=[],cut=()=>rng.chance(.3)?rng.range(.07,.17):rng.range(.012,.04);
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const p=cut(),q=cut(),x=i*len/2,z=j*w/2,A=[x,z-j*q],B=[x-i*p,z],mid=[x-i*p*.38,z-j*q*.38];
    ring.push(...(i*j>0?[A,mid,B]:[B,mid,A]));
    // A nick somewhere along the edge that follows.
    const t=rng.range(.3,.7),d=rng.range(.004,.03);
    ring.push(j<0&&i<0||j>0&&i>0?[i<0?-len/2+t*len:len/2-t*len,j*(w/2-d)]:[i*(len/2-d),j<0?-w/2+t*w:w/2-t*w]);
  }
  const n=ring.length,top=(x,z,d)=>a*x*2/len+b*z*2/w-d;
  P.push(0,top(0,0,.004),0);
  for(const [x,z] of ring){const k=1-.022/Math.hypot(x,z);P.push(x*k,top(x*k,z*k,rng.range(0,.006)),z*k)}
  for(const [x,z] of ring)P.push(x,top(x,z,rng.range(.014,.024)),z);
  for(const [x,z] of ring)P.push(x,-.5,z);
  for(let i=0;i<n;i++){const j=(i+1)%n;ix.push(0,1+j,1+i);for(const r of [1,1+n])ix.push(r+i,r+j,r+n+i,r+j,r+n+j,r+n+i)}
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(P),3));g.setIndex(ix);
  const flat=g.toNonIndexed();flat.computeVertexNormals();return flat;
}
export function oldTempleBlocks(ground,blocked=()=>false){
  const rng=new RNG('old temple'),out=[];
  for(const {a,b,off,w,keep} of rows){
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],n=[u[1],-u[0]];
    // Rows shift inward from the outer line, whichever way it runs.
    const mx=-31.6,mz=-47,side=Math.sign((mx-a[0])*n[0]+(mz-a[1])*n[1])||1;
    for(let s=.3;s<l-.5;){
      const len=rng.range(.62,1.42),run=rng.random()+.55*(Math.sin(s*.31+a[0])*.5+.5)-.28,x=a[0]+u[0]*(s+len/2)+n[0]*side*off,z=a[1]+u[1]*(s+len/2)+n[1]*side*off;
      s+=len+rng.range(.02,.09);
      if(run>keep||s>l||blocked(x,z,Math.max(len,w)/2)||underPaving(x,z,Math.max(len,w)/2))continue;
      const h=[[0,0],[len/2,0],[-len/2,0]].map(([p])=>ground(x+u[0]*p,z+u[1]*p)),lo=Math.min(...h),hi=Math.max(...h);
      if(hi-lo>.16)continue;
      const reveal=rng.range(.012,.05),yaw=Math.atan2(-u[1],u[0])+rng.range(-.03,.03),wide=w*rng.range(.94,1.02);
      // The bed was cut for the block: it leans with the rock, but no more than
      // the eye takes for level, and shows the same low edge on every side.
      const c=Math.cos(yaw),s0=Math.sin(yaw),at=(p,q)=>ground(x+c*p*len/2+s0*q*wide/2,z-s0*p*len/2+c*q*wide/2),
        pts=[-1,0,1].flatMap(p=>[-1,0,1].map(q=>[p,q,at(p,q)])),slope=k=>pts.reduce((t,v)=>t+v[k]*v[2],0)/6,
        lean=(k,half)=>Math.max(-.035*half,Math.min(.035*half,slope(k))),tilt=[lean(0,len/2),lean(1,wide/2)],over=pts.map(([p,q,y])=>y-tilt[0]*p-tilt[1]*q);
      if(Math.max(...over)-Math.min(...over)>.085)continue;
      out.push({x,z,y:Math.max(...over)+reveal*.7,yaw,len,w:wide,tilt,blue:off===0&&w>.9});
    }
  }
  return out;
}

// ---- Bases ----
const marble=[.66,.615,.53],grey=[.37,.35,.315],poros=[.36,.315,.245],red=[.33,.10,.06];
function drawText(k,text,w,y,z,size){
  const n=text.length,step=Math.min(size*.86,w/n),x0=-step*n/2;
  for(let i=0;i<n;i++)for(const path of atticStroke(text[i]).split(' '))for(let j=2;j<path.length;j+=2){
    const p=[path[j-2],path[j-1]].map(Number),q=[path[j],path[j+1]].map(Number),X=v=>x0+step*(i+.12+.76*(v-1)/8),Y=v=>y+size*(v-1)/8;
    const ax=X(p[0]),ay=Y(p[1]),bx=X(q[0]),by=Y(q[1]),l=Math.hypot(bx-ax,by-ay),g=new BoxGeometry(l+.004,size*.10,.002);
    k.add(g,red,[(ax+bx)/2,(ay+by)/2,z],[0,0,Math.atan2(by-ay,bx-ax)],1,.05);
  }
}
export function giftBases(ground){
  const all=[];
  for(const o of gifts){
    const k=kit('gift base/'+o.name),{w,d,h}=o,[x,z]=o.pos,c=Math.cos(o.yaw),s=Math.sin(o.yaw);
    let lo=Infinity,hi=-Infinity;for(const a of [-.5,0,.5])for(const b of [-.5,0,.5]){const y=ground(x+c*a*w+s*b*d,z-s*a*w+c*b*d);lo=Math.min(lo,y);hi=Math.max(hi,y)}
    o.top=hi+h;
    // On a slope the bed shows as courses of blocks, each set a little out.
    for(let y=0,i=0,deep=hi-lo+.75;y<deep-.01;i++){
      const t=deep-y<.8?deep-y:.44,out=.62+.05*i,m=deep<1.2?1:Math.max(1,Math.round((w+out)/1.25));
      for(let j=0;j<m;j++)k.box((w+out)/m-(m>1?.005:0),t-.004,d+out,deep<1.2?grey:poros,[(w+out)*((j+.5)/m-.5),-h+.05-y-t/2,0]);
      y+=t;
    }
    const low=o.h<.7,foot=low?0:.16;
    if(foot)k.box(w+.28,foot,d+.28,marble,[0,-h+.05+foot/2,0]);
    // Blocks as long as the quarry gave, clamped side by side.
    const n=Math.max(1,Math.round(w/1.5)),cap=low?0:.13,body=h-.05-foot-cap;
    for(let i=0;i<n;i++)k.box(w/n-.004,body,d,marble,[w*((i+.5)/n-.5),-cap-body/2,0]);
    if(cap){k.box(w+.10,.045,d+.10,marble,[0,-cap+.02,0]);for(let i=0;i<n;i++)k.box((w+.20)/n-.004,.09,d+.20,marble,[(w+.2)*((i+.5)/n-.5),-.045,0])}
    if(o.text){const size=Math.min(.085,body*.4,(w-.1)/o.text.length*1.5),lines=o.text.length>26?2:1,q=Math.ceil(o.text.length/lines),big=Math.min(.085,(w-.12)/q*1.35);
      for(let i=0;i<lines;i++)drawText(k,o.text.slice(i*q,(i+1)*q),w-.10,-cap-body*.24-big*(.6+1.45*i),d/2+.0015,big||size)}
    const g=k.done();g.rotateY(o.yaw);g.translate(x,o.top,z);all.push(g);
  }
  return all;
}

// ---- Inscribed stones. Letters are painted into one picture. ----
const spelt='ΕΔΟΧΣΕΝΤΕΙΒΟΛΕΙΚΑΙΤΟΙΔΕΜΟΙΟΙΝΕΙΣΕΠΡΥΤΑΝΕΥΕΤΙΜΟΝΙΔΕΣΕΓΡΑΜΜΑΤΕΥΕΑΝΤΙΚΛΕΣΕΠΕΣΤΑΤΕΚΑΤΑΤΑΔΕΤΟΝΗΟΡΚΟΝΟΜΟΣΑΙΑΘΕΝΑΙΟΝΤΕΝΒΟΛΕΝΚΑΙΤΟΣΔΙΚΑΣΤΑΣ';
const towns='ΑΒΥΔΕΝΟΙ ΑΙΓΙΝΕΤΑΙ ΑΙΝΙΟΙ ΑΚΑΝΘΙΟΙ ΑΝΔΡΙΟΙ ΑΡΓΙΛΙΟΙ ΑΣΤΑΚΕΝΟΙ ΒΥΖΑΝΤΙΟΙ ΓΑΛΕΦΣΙΟΙ ΔΑΡΔΑΝΕΣ ΔΙΚΑΙΟΠΟΛΙΤΑΙ ΕΡΕΤΡΙΕΣ ΕΡΥΘΡΑΙΟΙ ΕΦΕΣΙΟΙ ΘΑΣΙΟΙ ΙΚΙΟΙ ΚΑΡΥΣΤΙΟΙ ΚΕΙΟΙ ΚΛΑΖΟΜΕΝΙΟΙ ΚΝΙΔΙΟΙ ΚΟΛΟΦΟΝΙΟΙ ΚΥΖΙΚΕΝΟΙ ΚΥΜΑΙΟΙ ΛΑΜΦΣΑΚΕΝΟΙ ΛΙΝΔΙΟΙ ΜΑΡΟΝΙΤΑΙ ΜΕΝΔΑΙΟΙ ΜΙΛΕΣΙΟΙ ΜΥΚΟΝΙΟΙ ΜΥΡΙΝΑΙΟΙ ΝΑΧΣΙΟΙ ΟΛΥΝΘΙΟΙ ΠΑΡΙΟΙ ΠΕΡΙΝΘΙΟΙ ΠΟΤΕΙΔΕΑΤΑΙ ΣΕΛΥΜΒΡΙΑΝΟΙ ΣΕΡΙΦΙΟΙ ΣΙΓΕΙΕΣ ΣΙΦΝΙΟΙ ΣΚΙΟΝΑΙΟΙ ΣΤΑΓΙΡΙΤΑΙ ΣΥΡΙΟΙ ΤΕΝΕΔΙΟΙ ΤΕΝΙΟΙ ΤΟΡΟΝΑΙΟΙ ΧΑΛΚΕΔΟΝΙΟΙ ΧΑΛΚΙΔΕΣ'.split(' ');
const sums=['ΗΗΗ','Η','ΧΧΧ','ΔΔΔ','Χ','ΗΗ','ΔΔ','ΧΗ','ΗΗΔ','ΧΧ'];
// u, v, width and height in the picture, in pixels of 2048.
const panes={first:[4,4,622,2040],second:[640,4,816,1216],0:[1470,4,280,784],1:[1760,4,280,784],2:[1470,800,280,784],plain:[1770,800,270,780]};
function picture(){
  if(typeof document==='undefined')return null;
  const e=document.createElement('canvas');e.width=e.height=2048;const c=e.getContext('2d'),rng=new RNG('deeds');
  c.fillStyle='#cfc6b2';c.fillRect(0,0,2048,2048);
  for(let i=0;i<900;i++){const x=rng.range(0,2048),y=rng.range(0,2048),r=rng.range(20,170),g=c.createRadialGradient(x,y,0,x,y,r),t=rng.random();
    g.addColorStop(0,t<.5?'rgba(150,120,78,.10)':t<.8?'rgba(240,234,220,.12)':'rgba(92,92,84,.07)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
  for(let i=0;i<9000;i++){c.fillStyle=rng.random()<.6?'rgba(80,64,42,.16)':'rgba(255,250,238,.18)';c.fillRect(rng.range(0,2048),rng.range(0,2048),rng.range(1,3),rng.range(1,3))}
  c.lineCap='round';
  const letter=(t,x,y,s)=>{if(!atticStroke(t))return;const a=rng.range(.45,.8),ink=rng.random()<.5?`rgba(120,40,26,${a})`:`rgba(70,56,42,${a})`;
    for(const [w,o,st] of [[Math.max(1,s*.15),0,ink],[Math.max(.7,s*.07),s*.09,'rgba(250,244,230,.55)']]){c.strokeStyle=st;c.lineWidth=w;c.beginPath();
      for(const p of atticStroke(t).split(' '))for(let i=0;i<p.length;i+=2){const X=x+s*(p[i]-1)/9+o,Y=y-s*(p[i+1]-1)/9+o;i?c.lineTo(X,Y):c.moveTo(X,Y)}c.stroke()}};
  // Quotas on the left, the city on the right, in close columns.
  const list=([x,y,w,h],columns,size)=>{
    const each=w/columns;for(let q=0;q<columns;q++)for(let r=0,py=y+size*3.6;py<y+h*.965;r++,py+=size*1.42){
      if(r%27===0){[...'ΕΠΙΤΕΣΑΡΧΕΣΗΕΙ'].slice(0,Math.floor(each/size)-1).forEach((t,i)=>letter(t,x+q*each+size*(.7+i),py,size));continue}
      const sum=sums[rng.int(0,sums.length-1)],town=towns[rng.int(0,towns.length-1)];
      [...sum].forEach((t,i)=>letter(t,x+q*each+size*(.5+.8*i),py,size*.86));
      [...town].forEach((t,i)=>{const X=x+q*each+size*(3.4+.92*i);if(X<x+(q+1)*each-size*.9)letter(t,X,py,size*.86)})}
    [...'ΑΠΑΡΧΕΤΕΙΘΕΟΙ'].forEach((t,i)=>letter(t,x+w*.18+i*size*2.6,y+size*2.4,size*1.6))};
  list(panes.first,4,9.4);list(panes.second,6,9.4);
  for(const [i,size] of [[0,15],[1,12.5],[2,14]]){const [x,y,w,h]=panes[i],n=Math.floor((w-24)/(size*1.12)),full=h*(i===1?.80:.62);let j=i*17;
    [...'ΘΕΟΙ'].forEach((t,q)=>letter(t,x+30+q*(w-70)/3.4,y+90,21));
    for(let py=y+130;py<y+90+full;py+=size*1.28)for(let q=0;q<n;q++)letter(spelt[j++%spelt.length],x+13+q*size*1.12,py,size)}
  const t=new CanvasTexture(e);t.colorSpace=SRGBColorSpace;t.anisotropy=8;t.name='summit-deeds';return t;
}
export function inscribedStones(ground){
  const P=[],N=[],U=[],I=[];
  for(const {x,z,yaw,w,h,t,deed} of [...courtStelai,...tributeStones]){
    const big=typeof deed==='string',c=Math.cos(yaw),s=Math.sin(yaw),y0=Math.min(ground(x,z),ground(x+c*w/2,z-s*w/2),ground(x-c*w/2,z+s*w/2)),y1=ground(x,z)+h;
    const quad=(q,n,[a,b,W,H],flip)=>{const at=P.length/3;q.forEach(([u,v,d])=>{P.push(x+c*u+s*d,v,z-s*u+c*d);N.push(c*n[0]+s*n[2],n[1],-s*n[0]+c*n[2])});
      for(const [e,f] of [[0,1],[1,1],[1,0],[0,0]])U.push((a+W*e)/2048,1-(b+H*f)/2048);I.push(at,at+1,at+2,at,at+2,at+3)};
    // Slabs taper a little toward the top.
    const slab=(hw,ht,a,b,face,lean=0)=>{const A=hw,B=hw-lean,p=panes.plain,fit=(w,h)=>[p[0]+8,p[1]+8,Math.min(250,w*560),Math.min(740,h*560)];
      quad([[-A,a,ht],[A,a,ht],[B,b,ht],[-B,b,ht]],[0,0,1],face??fit(2*A,b-a));quad([[A,a,-ht],[-A,a,-ht],[-B,b,-ht],[B,b,-ht]],[0,0,-1],fit(2*A,b-a));
      quad([[A,a,ht],[A,a,-ht],[B,b,-ht],[B,b,ht]],[1,0,0],fit(2*ht,b-a));quad([[-A,a,-ht],[-A,a,ht],[-B,b,ht],[-B,b,-ht]],[-1,0,0],fit(2*ht,b-a));
      quad([[-B,b,ht],[B,b,ht],[B,b,-ht],[-B,b,-ht]],[0,1,0],fit(2*B,2*ht))};
    slab(w/2+(big?.16:.11),t/2+(big?.15:.10),y0-.5,ground(x,z)+(big?.16:.05));
    slab(w/2,t/2,ground(x,z),y1-(big?.0:.10),panes[deed],big?0:.012);
    if(!big){slab(w/2+.012,t/2+.018,y1-.10,y1-.055);slab(w/2+.028,t/2+.034,y1-.055,y1)}
  }
  const g=new BufferGeometry();for(const [k,a,n] of [['position',P,3],['normal',N,3],['uv',U,2]])g.setAttribute(k,new BufferAttribute(new Float32Array(a),n));g.setIndex(I);return g;
}

// A bay of scaffolding coming down at the south wall of the Erechtheion. The
// accounts of 409 to 407 pay for putting it up, moving it and taking it down
// (IG I3 475-476). The bay itself, poles and lashings, is conjectural.
export const works={x:-13.6,z:-57.9,yaw:.07};
function scaffold(ground){
  const k=kit('scaffold'),wood=[.34,.235,.135],plank=[.46,.35,.215],rope=[.42,.33,.19],{x,z,yaw}=works,c=Math.cos(yaw),s=Math.sin(yaw),f=(u,v)=>ground(x+u*c+v*s,z-u*s+v*c)-ground(x,z);
  for(const u of [-2.1,0,2.1])for(const v of [-.62,.62]){const top=u===2.1?2.9:4.7+.3*Math.sin(u*3+v);k.rod([u,f(u,v)-.1,v],[u+.03,top,v+.02],.055,wood,7,.042)}
  for(const y of [1.95,3.75])for(const v of [-.62,.62]){if(y>3&&v>0)continue;k.rod([-2.5,y,v+.06],[y>3?.5:2.5,y+.03,v+.06],.045,wood,7,.036)}
  for(const u of [-2.1,0,2.1])k.rod([u+.06,2.03,-.95],[u+.06,2.03,.9],.040,wood,7);
  for(let i=0;i<4;i++)k.box(4.7-.35*(i%2),.045,.235,plank,[.1*(i%3)-.1,2.09,-.42+.27*i],[0,.012*(i-1.5),0]);
  k.rod([-2.1,.2,.68],[0,3.6,.68],.036,wood,6);
  for(const u of [-2.1,0,2.1])for(const v of [-.62,.62])for(const y of [1.95])for(let j=0;j<3;j++)k.add(new BoxGeometry(.135,.016,.135),rope,[u+.01,y-.04+.03*j,v+.03],[.2,.5*j,.1]);
  // Ladder, poles already down, planks and a coil of rope.
  for(const v of [-.19,.19])k.rod([1.2+v,f(1.2,1.5)-.02,1.55],[1.2+v,2.75,.72],.028,wood,6);
  for(let i=0;i<8;i++){const t=(i+.6)/8.6;k.rod([1.0,2.75*t,1.55-.83*t],[1.4,2.75*t,1.55-.83*t],.016,wood,5)}
  for(let i=0;i<9;i++){const r=i<5?0:1,v=2.35+.13*(i-(r?4.5:0)),y=f(-1,v)+.055+.10*r;k.rod([-2.6+.13*(i%3),y,v],[1.6+.2*(i%4),y+.01,v+.04*(i%2)],.052,wood,7,.040)}
  for(let i=0;i<5;i++)k.box(2.6,.045,.24,plank,[4.4,f(4.4,.3)+.03+.047*i,.3+.02*(i%2)],[0,.03*(i%3),0]);
  const pts=[];for(let i=0;i<70;i++){const a=i*.42,r=.20+.05*(i%15)/15;pts.push([3.6+Math.cos(a)*r,f(3.6,1.8)+.03+.0022*i,1.8+Math.sin(a)*r])}k.cord(pts,.014,rope,150,5);
  const g=k.done();g.rotateY(yaw);g.translate(x,ground(x,z),z);return g;
}

// ---- Baked figures ----
const stuffs=[[[.27,.165,.062],MADE.bronze],[[.17,.105,.045],MADE.bronze],[[.70,.665,.60],MADE.marble],[[.40,.375,.34],MADE.rock],[[.55,.36,.09],MADE.gold],[[.20,.115,.060],MADE.coat]];
export function readGifts(buffer){
  const size=new DataView(buffer).getUint32(0,true),list=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size))),from=4+size,out={};
  const open=({at,n,m,lo,span},seed)=>{
    const p16=new Uint16Array(buffer.slice(from+at,from+at+n*6)),b=new Int8Array(buffer,from+at+n*6,n*4),k=new Uint8Array(buffer,from+at+n*10,n);
    const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),U=new Float32Array(n*2),S=new Float32Array(n*2);
    for(let i=0;i<n;i++){for(let c=0;c<3;c++){P[3*i+c]=lo[c]+p16[3*i+c]/65535*span;N[3*i+c]=b[4*i+c]/127}
      const [tone,kind]=stuffs[k[i]],shade=.30+.80*(b[4*i+3]&255)/255,ax=Math.abs(N[3*i]),ay=Math.abs(N[3*i+1]),az=Math.abs(N[3*i+2]);
      for(let c=0;c<3;c++)C[3*i+c]=tone[c]*shade;S[2*i]=kind;S[2*i+1]=seed;
      U[2*i]=P[3*i+(ax>az&&ax>ay?2:0)];U[2*i+1]=P[3*i+(ay>ax&&ay>az?2:1)]}
    const g=new BufferGeometry();for(const [name,a,w] of [['position',P,3],['normal',N,3],['color',C,3],['uv',U,2],['surf',S,2]])g.setAttribute(name,new BufferAttribute(a,w));
    g.setIndex(new BufferAttribute(new Uint16Array(buffer.slice(from+at+n*12,from+at+n*12+m*2)),1));g.computeBoundingSphere();return g;
  };
  list.forEach((e,i)=>{out[e.name]={near:open(e.near,.13+.07*i%1),far:open(e.far,.13+.07*i%1),feet:e.feet,size:e.size}});
  return out;
}

const merged=gs=>{let n=0;for(const g of gs)n+=g.attributes.position.count;const out=new BufferGeometry();
  for(const name of ['position','normal','color','uv','surf']){const w=gs[0].attributes[name].itemSize,a=new Float32Array(n*w);let at=0;for(const g of gs){a.set(g.attributes[name].array,at);at+=g.attributes[name].array.length}out.setAttribute(name,new BufferAttribute(a,w))}return out};
export function createSummitGifts({root,ground,collisionWorld}){
  const group=new Group();group.name='summit-gifts';declareRole(group,{front:'own'});root.add(group);
  const add=(name,g,m,shadow=true)=>{const mesh=new Mesh(g,m);mesh.name='acropolis:'+name;mesh.castShadow=shadow;mesh.userData.castShadow=shadow;mesh.receiveShadow=true;group.add(mesh);return mesh};
  const stone=kitMaterial();
  add('gift-bases',merged([...giftBases(ground),scaffold(ground),polieusYard(ground)]),stone);
  const deeds=new MeshStandardMaterial({map:picture(),roughness:.80});deeds.name='summit-deeds';deeds.userData.keepShader=true;
  add('inscribed-stones',inscribedStones(ground),deeds);
  const free=(x,z,r)=>!!collisionWorld?.resolveCapsule(x,z,ground(x,z),r*.8).hitTag;
  const k=kit('old temple beds');
  for(const b of oldTempleBlocks(ground,free))k.add(bedBlock(b,k.rng),b.blue?[.235,.235,.24]:poros,[b.x,b.y,b.z],[0,b.yaw,0],1,.2);
  const beds=add('old-temple-beds',k.done(),stone,false);
  const placed=[];
  const load=typeof fetch==='undefined'?Promise.resolve():fetch(new URL('../data/summit-gifts.bin',import.meta.url)).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(b=>{
    const models=readGifts(b);
    for(const o of gifts){const m=models[o.model??o.name],mesh=add('gift-'+o.name,m.far,stone);mesh.position.set(o.pos[0],o.top-.006,o.pos[1]);mesh.rotation.y=o.yaw;mesh.scale.setScalar(o.s??1);
      mesh.visible=false;placed.push({mesh,near:m.near,far:m.far,x:o.pos[0],z:o.pos[1]})}
    const {near,far}=models.zeusOx,{pos,yaw}=zeusYard.ox,ox=add('zeus-ox',far,stone);
    ox.position.set(pos[0],courtGrade(polieus,ground).floor+.03,pos[1]);ox.rotation.y=yaw+Math.PI;ox.visible=false;
    placed.push({mesh:ox,near,far,x:pos[0],z:pos[1]});
  }).catch(e=>console.warn('summit gifts',e.message));
  let turn=0;
  return {group,ready:load,update(camera){
    const x=camera.position.x-root.position.x,z=camera.position.z-root.position.z,y=camera.position.y-root.position.y;
    const near=Math.hypot(x+45,z+20)<330;group.visible=near||y>200&&Math.hypot(x+45,z+20)<520;if(!group.visible)return;
    beds.visible=Math.hypot(x+31,z+47)<120;
    if(!placed.length)return;const o=placed[turn++%placed.length],d=Math.hypot(o.x-x,o.z-z);
    o.mesh.visible=d<300;const g=d<(o.mesh.geometry===o.near?27:23)?o.near:o.far;if(o.mesh.geometry!==g)o.mesh.geometry=g;
  }};
}
