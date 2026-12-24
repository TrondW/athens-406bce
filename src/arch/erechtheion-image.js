// What stands in the eastern cella of the Erechtheion: the old Athena, her table and lamp, and a few old gifts.
//
// Known (Pausanias 1.26.6-27.1; Strabo 9.1.16): the image of olive wood; the golden lamp of Kallimachos, which burnt a
// year on one filling, with a bronze palm over it that reached the roof and drew off the smoke; a wooden Hermes, hidden
// by boughs of myrtle and called a gift of Kekrops; a folding chair made by Daidalos. By 409/8 the old image already stood
// in this building (IG I3 474, line 1). The priestess had a chair in the temple (Herodotos 5.72).
// Likely: that lamp and gifts, seen five hundred years later, were here in 406. Pausanias also names the breastplate of
// Masistios and a sword of Mardonios here; lists of the fourth century keep such spoils in the Parthenon, so they are left out.
// Ours: every place in the room, every form, the table, the chest, the vessels for washing, and the rope with its fillets.
import {Group,Mesh,Float32BufferAttribute} from 'three';
import {MeshBuilder,box,boxC,ellipsoid,lathe,surface,tube} from './geom.js';
import {Bands} from './ornament-bands.js';
import {polias} from './polias-figure.js';
import {leafPlan,leaves} from './erechtheion-plan.js';
import {lampFlame} from '../core/cella-light.js';
import {woolMaterial} from '../materials/wool.js';
import {templeRope} from '../core/temple-rope.js';

const TAU=Math.PI*2,mix=(a,b,t)=>a+(b-a)*t;
/** Places in metres of the building, [u,v]. The image looks at the door. */
export const cellaPlaces=Object.freeze({image:[0,-.13],table:[0,1.12],hermes:[-2.62,-.28],stool:[-3.55,.75],chest:[-3.98,2.55],wash:[-3.92,3.75],seat:[2.75,3.75]});
const stand=.62;   // height of the base under the image
/** What the walker meets: [name,u,v,halfU,halfV,height above the floor]. */
export const cellaThings=Object.freeze([['image',...cellaPlaces.image,.52,.47,1.8],['table',...cellaPlaces.table,.58,.28,.76],['lamp',lampFlame[0],lampFlame[2],.24,.24,1.5],
  ['hermes',...cellaPlaces.hermes,.34,.34,1.2],['stool',...cellaPlaces.stool,.28,.24,.5],['chest',...cellaPlaces.chest,.34,.66,.66],['wash',...cellaPlaces.wash,.30,.40,.6],['seat',...cellaPlaces.seat,.29,.29,.9]]);

const at=(m,u,y,v,turn,f)=>{for(const q of m)q.push().translate(u,y,v).rotateY(turn);f();for(const q of m)q.pop()};
const bar=(m,a,b,r,n=6)=>tube(m,(t,q)=>{for(let i=0;i<3;i++)q[i]=mix(a[i],b[i],t)},r,1,n);

function lamp({metal,gold,soot},floor,ceiling,fine){
  const [u,flame,v]=lampFlame,n=fine?28:12;
  // A slender stand on three feet.
  at([metal],u,floor,v,0,()=>{
    for(let i=0;i<3;i++){const a=TAU*i/3+.5,c=Math.sin(a),s=Math.cos(a);tube(metal,(t,q)=>{const r=.03+.21*t;q[0]=c*r;q[2]=s*r;q[1]=.20*(1-t)**1.7+.022},t=>.016+.006*t,fine?10:4,fine?8:5);
      metal.push().translate(c*.24,.022,s*.24);ellipsoid(metal,.030,.022,.030,fine?10:6,5);metal.pop()}
    lathe(metal,[[.030,.17],[.040,.21],[.026,.25],[.024,.60],[.021,1.12],[.024,1.18],[.040,1.20],[.026,1.23],[.034,1.26],[.095,1.285],[.100,1.300,0,.6,true],[.0005,1.302]],n);
  });
  // The lamp itself: a great closed bowl for the oil, tongues along its shoulder, a short neck for the wick, two rings to lift it.
  const y=floor+1.302,neck=flame-.024;
  at([gold],u,0,v,0,()=>{
    lathe(gold,[[.055,y],[.058,y+.010],[.040,y+.016],[.082,y+.032],[.135,y+.062],[.152,y+.092,0,.4],[.146,y+.112],[.150,y+.117,.3,0,true],[.120,y+.127],[.070,y+.134],[.030,neck-.010],[.021,neck-.004],[.022,neck],[.014,neck],[.012,neck-.012],[.0005,neck-.012]],fine?40:14);
    if(fine)for(let i=0;i<24;i++){const a=TAU*i/24;gold.push().rotateY(a).translate(0,y+.066,.1335).rotateX(-.62);ellipsoid(gold,.0125,.034,.006,6,5);gold.pop()}
    if(fine)for(const s of [-1,1])tube(gold,(t,q)=>{const a=TAU*t;q[0]=s*(.166+.020*Math.cos(a));q[1]=y+.100+.026*Math.sin(a);q[2]=0},.0045,16,6);
  });
  // The palm: a bell that takes up the smoke, a hollow trunk with the scars of old leaves, and its crown under the open coffer.
  const foot=2.20,head=ceiling-.62;
  at([metal,soot],u,0,v,0,()=>{
    lathe(metal,[[.262,foot,0,.8],[.270,foot+.012],[.232,foot+.060],[.160,foot+.150],[.100,foot+.240],[.076,foot+.310]],n);
    lathe(soot,[[.076,foot+.310,1,0],[.100,foot+.238,1,0],[.158,foot+.146,1,0],[.258,foot+.002,.9,0]].map(p=>[p[0]-.004,p[1],p[2],p[3]]),fine?20:10);
    const rings=fine?26:9,profile=[];
    for(let i=0;i<=rings;i++){const h=mix(foot+.31,head,i/rings),r=mix(.070,.050,i/rings);profile.push([r+.010,h,.1,.5],[r,h+(head-foot-.31)/rings*.28,.5,0])}
    profile.push([.045,ceiling+.03]);lathe(metal,profile,fine?14:8);
    const fronds=fine?15:9,leaflets=fine?15:6;
    for(let i=0;i<fronds;i++){
      const a=TAU*(i+.5*(i%2))/fronds,low=i%3===0?.30:i%3===1?.12:0,p=t=>[.05+(.92-.10*low)*t,head+.02+.62*t*(1-t)*(1-low)-(.28+low)*t*t],dir=[Math.sin(a),Math.cos(a)];
      tube(metal,(t,q)=>{const [r,h]=p(t);q[0]=dir[0]*r;q[1]=h;q[2]=dir[1]*r},t=>.011*(1-.75*t),fine?9:4,fine?5:4);
      for(let j=1;j<=leaflets;j++){const t=.12+.88*j/leaflets,[r,h]=p(t),[r2,h2]=p(Math.min(1.12,t+.13)),long=.20*Math.sin(Math.PI*Math.min(.98,.14+t*.80));
        for(const s of [-1,1]){const o=[-dir[1]*s,dir[0]*s],root=[dir[0]*r,h,dir[1]*r],tip=[dir[0]*r2+o[0]*long,h2-.075-.05*t,dir[1]*r2+o[1]*long],w=.016,b=[root[0]+dir[0]*w*2.2,root[1]-.004,root[2]+dir[1]*w*2.2];
          metal.triP(root,b,tip,[.1,.4,0,0]);metal.triP(b,root,tip,[.4,.1,0,0])}}
    }
    if(fine)for(let i=0;i<4;i++){const a=TAU*i/4+.4;for(let j=0;j<16;j++){const b=j*2.4,r=.010+.028*Math.sqrt((j%8)/8);metal.push().translate(Math.sin(a)*.13+Math.sin(b)*r,head-.10-.012*j,Math.cos(a)*.13+Math.cos(b)*r);ellipsoid(metal,.011,.017,.011,6,4);metal.pop()}}
    // Boards round the opening, black with years of smoke.
    for(const [x,z,w,d] of [[0,-.345,.79,.13],[0,.345,.79,.13],[-.33,0,.13,.56],[.33,0,.13,.56]])boxC(soot,x,ceiling-.007,z,w,.014,d,.002,[.9,0,0,0]);
  });
}
/** A bronze arm from the wall holds the trunk. */
function arm(metal,wall,fine){
  const [u,,v]=lampFlame,y=3.05;
  bar(metal,[u+.05,y,v],[wall,y,v],.014,fine?8:5);
  tube(metal,(t,q)=>{q[0]=wall-.02-.62*t;q[1]=y-.46*(1-t)**1.8;q[2]=v},.011,fine?14:5,fine?7:5);
  boxC(metal,wall-.008,y-.20,v,.016,.62,.075,.004);
  lathe2(metal,u,y,v,.078,.045);
}
const lathe2=(m,u,y,v,r,h)=>{m.push().translate(u,y,v);lathe(m,[[r,-h/2,0,.5],[r+.006,0],[r,h/2,0,.5]],14);m.pop()};

function hermes({dark,marble,bands},floor,view){
  const [u,v]=cellaPlaces.hermes,green=new MeshBuilder(),fine=view==='near';
  box(marble,[u-.27,floor,v-.27],[u+.27,floor+.09,v+.27],.008);box(marble,[u-.22,floor+.09,v-.22],[u+.22,floor+.36,v+.22],.010);
  at([dark],u,floor+.36,v,.35,()=>{
    // A post with a head: older than faces.
    lathe(dark,[[.085,0,.4,0],[.092,.03],[.078,.30],[.088,.52],[.104,.60],[.090,.655],[.046,.690],[.042,.715],[.058,.745],[.066,.790],[.060,.840],[.040,.872],[.0005,.880]],fine?18:9);
    dark.push().translate(0,.785,.060);ellipsoid(dark,.010,.022,.014,7,5);dark.pop();
  });
  const twigs=view==='near'?34:16,leavesOn=view==='near'?15:8;let k=1;const rnd=()=>{k=Math.imul(k^k>>>15,2246822519)+0x6d2b79f5|0;return ((k^k>>>13)>>>0)/4294967296};
  for(let i=0;i<twigs;i++){
    const a=TAU*(i+.6*rnd())/twigs,r=.10+.05*rnd(),h=.62+.42*rnd(),out=.13+.13*rnd(),foot=floor+.36,p=t=>{const q=r+out*t**1.8;return [u+Math.sin(a+.5*t)*q,foot+h*t,v+Math.cos(a+.5*t)*q]};
    tube(dark,(t,q)=>{const s=p(t);q[0]=s[0];q[1]=s[1];q[2]=s[2]},t=>.0055*(1-.7*t),4,4);
    for(let j=0;j<leavesOn;j++){const t=.10+.90*(j+.6*rnd())/leavesOn,c=p(t),b=TAU*rnd(),e=.35+.7*rnd(),l=.034+.022*rnd(),w=l*.30,d=[Math.sin(b)*Math.cos(e),Math.sin(e),Math.cos(b)*Math.cos(e)],s=[Math.cos(b),0,-Math.sin(b)];
      const tip=c.map((x,n)=>x+d[n]*l*1.9),m1=c.map((x,n)=>x+d[n]*l*.9+s[n]*w),m2=c.map((x,n)=>x+d[n]*l*.9-s[n]*w),o=[.55*rnd(),0,0,0];
      green.triP(c,m1,tip,o);green.triP(c,tip,m2,o);green.triP(c,tip,m1,o);green.triP(c,m2,tip,o)}
  }
  bands.add(green.geometry(),'green');
  // A woollen fillet holds the boughs together.
  const tie=new MeshBuilder();tube(tie,(t,q)=>{const a=TAU*t;q[0]=u+Math.sin(a)*.168;q[1]=floor+.60+.012*Math.sin(3*a);q[2]=v+Math.cos(a)*.168},.011,fine?30:12,5);bands.add(tie.geometry(),'red');
}

function furniture({wood,metal,bands,cloth,marble},floor,view){
  const fine=view==='near',spice=new MeshBuilder(),fig=new MeshBuilder(),seat=new MeshBuilder();
  // The table: a plain board on three legs.
  {const [u,v]=cellaPlaces.table,h=.74,y=floor+h;
    box(wood,[u-.575,y-.034,v-.27],[u+.575,y,v+.27],.006);box(wood,[u-.50,y-.10,v-.21],[u+.50,y-.034,v+.21],.004);
    for(const [a,b] of [[-.48,-.18],[-.48,.18],[.46,0]])tube(wood,(t,q)=>{q[0]=u+a+Math.sign(a)*.030*Math.sin(t*Math.PI)*(1-t);q[1]=mix(y-.05,floor+.03,t);q[2]=v+b},t=>mix(.034,.019,t)+.012*Math.max(0,t-.88)*8,fine?10:4,fine?9:5);
    for(const [a,b] of [[-.48,-.18],[-.48,.18],[.46,0]])boxC(wood,u+a,floor+.018,v+b,.07,.036,.075,.008);
    // Barley cakes with a knob, figs, a jug and a shallow bowl.
    for(const [a,b,r] of [[-.36,.03,.075],[-.22,-.10,.070],[-.21,.12,.066],[-.33,-.13,.060]]){spice.push().translate(u+a,y,v+b);lathe(spice,[[r*.92,0],[r,.008],[r*.90,.022],[r*.35,.027],[r*.22,.040],[.0005,.044]].map(([a,b])=>[a,b,.45,0]),fine?18:9);spice.pop()}
    const heap=fine?14:6;for(let i=0;i<heap;i++){const a=i*2.4,r=.062*Math.sqrt((i%9)/9);fig.push().translate(u+.30+Math.sin(a)*r,y+.020+(i>8?.028:0),v+.06+Math.cos(a)*r).rotateZ(a);ellipsoid(fig,.019,.022,.019,7,5,[.95,0,0,0]);fig.pop()}
    metal.push().translate(u+.08,y,v-.08);lathe(metal,[[.040,0],[.044,.006],[.034,.012],[.070,.070],[.074,.105],[.052,.150],[.030,.176],[.030,.206],[.044,.226,0,.6,true],[.038,.222],[.026,.200],[.0005,.17]],fine?24:10);
    if(fine)tube(metal,(t,q)=>{q[0]=-.034-.052*Math.sin(t*Math.PI);q[1]=mix(.215,.10,t);q[2]=-.012},.006,10,6);metal.pop();
    metal.push().translate(u+.10,y,v+.13);lathe(metal,[[.030,0],[.075,.012],[.092,.030,0,.6,true],[.088,.029],[.070,.016],[.0005,.008]],fine?26:10);metal.pop();
  }
  // The folding chair that Daidalos made: two crossed frames and a hide.
  at([wood],cellaPlaces.stool[0],floor,cellaPlaces.stool[1],1.2,()=>{
    for(const z of [-.19,.19])for(const s of [-1,1])tube(wood,(t,q)=>{q[0]=s*mix(-.22,.22,t);q[1]=mix(.025,.455,t);q[2]=z*(1-.02*s)},t=>.017+.005*Math.sin(t*Math.PI),fine?6:2,fine?8:5);
    for(const s of [-1,1]){boxC(wood,s*.225,.462,0,.040,.034,.46,.010);bar(wood,[s*.20,.045,-.19],[s*.20,.045,.19],.011)}
  });
  at([seat],cellaPlaces.stool[0],floor,cellaPlaces.stool[1],1.2,()=>surface(seat,(u,v,q)=>{q[0]=mix(-.22,.22,v);q[1]=.482-.045*Math.sin(v*Math.PI);q[2]=mix(-.18,.18,u)},4,fine?10:4));
  // A chest for the older robes, some of them folded on its lid.
  {const [u,v]=cellaPlaces.chest,h=.50;
    box(wood,[u-.29,floor+.09,v-.60],[u+.29,floor+h,v+.60],.006);box(wood,[u-.32,floor+h,v-.63],[u+.32,floor+h+.055,v+.63],.008);
    for(const z of [-.53,.53]){boxC(wood,u,floor+.30,v+z,.61,.42,.10,.006);for(const x of [-.26,.26])boxC(wood,u+x,floor+.055,v+z,.08,.11,.10,.008)}
    if(fine)for(const z of [-.53,.53])for(let i=0;i<4;i++){metal.push().translate(u+.312,floor+.16+.10*i,v+z);ellipsoid(metal,.006,.014,.014,7,5);metal.pop()}
    let y=floor+h+.055;for(const [i,[w,t,d]] of [[.40,.050,.66],[.38,.042,.60],[.35,.036,.56]].entries()){
      const o=[.02+.17*i,.40+.05*i];surface(cloth,(a,b,q)=>{const s=TAU*a,n=3.6,c=Math.cos(s),e=Math.sin(s),r=(Math.abs(c)**n+Math.abs(e)**n)**(-1/n);q[0]=u-.02+.01*i+r*c*w/2;q[1]=y+t/2+r*e*t/2+.004*Math.sin(b*9+i);q[2]=v-.12+.03*i+mix(-d/2,d/2,b)},fine?26:10,fine?8:3,{closedU:true,flip:true,aux:(a,b)=>[.02+.25*b,o[1]+.10*a,0,0]});
      for(const s of [-1,1])surface(cloth,(a,b,q)=>{const p=TAU*a,n=3.6,c=Math.cos(p),e=Math.sin(p),r=b*(Math.abs(c)**n+Math.abs(e)**n)**(-1/n);q[0]=u-.02+.01*i+r*c*w/2;q[1]=y+t/2+r*e*t/2+.004*Math.sin((s>0?1:0)*9+i);q[2]=v-.12+.03*i+s*d/2},fine?26:10,1,{closedU:true,flip:s<0,aux:(a,b)=>[.02+.02*b,o[1]+.10*a,0,0]});
      y+=t}
  }
  // Bronze water jar and basin for the day of the washing.
  {const [u,v]=cellaPlaces.wash;metal.push().translate(u,floor,v+.17);lathe(metal,[[.075,0],[.080,.012],[.060,.024],[.130,.170],[.158,.275],[.150,.330],[.090,.385],[.058,.410],[.056,.470],[.084,.496,0,.6,true],[.074,.492],[.048,.465],[.0005,.44]],fine?28:12);
    if(fine)for(const s of [-1,1])tube(metal,(t,q)=>{q[0]=s*(.150+.050*Math.sin(t*Math.PI));q[1]=mix(.25,.33,t);q[2]=0},.009,10,6);metal.pop();
    metal.push().translate(u+.02,floor,v-.21);lathe(metal,[[.080,0],[.085,.014],[.060,.026],[.150,.070],[.205,.130],[.215,.138,0,.6,true],[.200,.134],[.145,.080],[.0005,.044]],fine?30:12);metal.pop();}
  // The chair of the priestess, turned to the door.
  at([wood,seat],cellaPlaces.seat[0],floor,cellaPlaces.seat[1],-1.05,()=>{
    for(const s of [-1,1]){tube(wood,(t,q)=>{q[0]=s*.20;q[1]=mix(.46,.015,t);q[2]=.19+.11*t*t},t=>mix(.024,.015,t),fine?8:3,fine?8:5);
      tube(wood,(t,q)=>{q[0]=s*.20;q[1]=mix(.015,.90,t);q[2]=t<.5?-.19-.11*(1-2*t)**2:-.19-.13*(2*t-1)**2},t=>.015+.010*Math.sin(t*Math.PI),fine?12:5,fine?8:5);boxC(wood,s*.20,.46,0,.040,.045,.42,.008)}
    for(const z of [-.19,.19])boxC(wood,0,.46,z,.40,.045,.040,.008);
    surface(wood,(a,b,q)=>{const x=mix(-.25,.25,a);q[0]=x;q[1]=mix(.76,.92,b);q[2]=-.315+x*x*1.3-.02*b},fine?12:5,2);surface(wood,(a,b,q)=>{const x=mix(-.25,.25,a);q[0]=x;q[1]=mix(.76,.92,b);q[2]=-.332+x*x*1.3-.02*b},fine?12:5,2,{flip:true});
    seat.push().translate(0,.500,0);ellipsoid(seat,.215,.034,.200,fine?18:9,6);seat.pop();
  });
  bands.add(spice.geometry(),'ochre');bands.add(fig.geometry(),'red');bands.add(seat.geometry(),'red');void marble;
}

function base({marble},floor){
  const [u,v]=cellaPlaces.image,put=(w,d,a,b,r=.006)=>box(marble,[u-w/2,floor+a,v-d/2],[u+w/2,floor+b,v+d/2],r);
  put(.98,.90,0,.13,.010);put(.74,.68,.13,.165,.012);put(.70,.64,.165,.19,.010);put(.64,.58,.19,stand-.075);put(.68,.62,stand-.075,stand-.045,.012);put(.72,.66,stand-.045,stand,.008);
}
const wool=()=>woolMaterial({file:'polias-peplos.webp',w:4.17,h:5});   // as large as the great robe, so that both share one shader
/** Colours and stir of a cloth lie in its aux; the wool wants them as uv and sway. */
export function clothMesh(b){
  const g=b.geometry(),a=g.attributes.aux,uv=new Float32Array(a.count*2),s=new Float32Array(a.count);
  for(let i=0;i<a.count;i++){uv[2*i]=a.getX(i);uv[2*i+1]=a.getY(i);s[i]=a.getZ(i)}
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setAttribute('sway',new Float32BufferAttribute(s,1));g.deleteAttribute('aux');
  return new Mesh(g,wool());
}

/** Everything in the room but the rope. Adds to the builders of the room and returns what needs a material of its own. */
export function furnishCella(plan,view,{marble,wood,metal,bands,soot}){
  const {floor,top,half}=plan.room,fine=view==='near',dark=new MeshBuilder(),gold=new MeshBuilder(),cloth=new MeshBuilder();
  const [u,v]=cellaPlaces.image;
  base({marble},floor);
  at([dark,gold,cloth],u,floor+stand,v,0,()=>{boxC(dark,0,.012,.02,.40,.024,.34,.006);
    for(const m of [dark,gold,cloth])m.translate(0,.024,0);polias({wood:dark,gold:view==='far'?null:gold,cloth},fine?1:view==='mid'?.5:.3)});
  if(view!=='far'){
    lamp({metal,gold,soot},floor,top-.17,fine);arm(metal,half,fine);
    hermes({dark,marble,bands},floor,view);furniture({wood,metal,bands,cloth,marble},floor,view);
  }
  return {dark,gold,cloth};
}

// ---- the rope between the open leaves ----
/** Free ends of the leaves of the east door, [u,v] each. */
export const leafEnds=plan=>leaves(plan).map(({x,z,turn,hand})=>[x+hand*Math.cos(turn)*(leafPlan.width-.08),z-hand*Math.sin(turn)*(leafPlan.width-.08)]).sort((a,b)=>a[0]-b[0]);
export function ropeOf(plan){
  const g=new Group(),y=plan.room.floor+1.06,[a,b]=leafEnds(plan),made=[];g.name='erechtheion:rope';
  for(const open of [false,true]){
    const s=new Bands({view:'mid'}),rope=new MeshBuilder(),red=new MeshBuilder(),white=new MeshBuilder(),v=a[1]-.02;
    // Closed it sags from ring to ring; open it hangs from the southern leaf.
    const way=open?(t,q)=>{q[0]=a[0]+.06+.035*Math.sin(t*7);q[1]=y+.02-(y-plan.room.floor-.06)*Math.min(1,t*1.55)+(t>.65?.03:0);q[2]=v-.03-.30*Math.max(0,t-.65)*Math.sin(t*20)}
      :(t,q)=>{q[0]=mix(a[0]+.03,b[0]-.03,t);q[1]=y-.62*t*(1-t);q[2]=mix(v,b[1]-.02,t)};
    tube(rope,way,t=>.0115+.0012*Math.sin(t*(open?260:420)),open?60:90,6);
    for(let i=0;i<(open?3:7);i++){const t=open?.10+.16*i:(i+.7)/7.4,q=[0,0,0];way(t,q);const m=i%2?white:red;m.push().translate(...q);ellipsoid(m,.022,.018,.022,8,5);
      for(const s of [-1,1])tube(m,(w,p)=>{p[0]=s*.012+.010*Math.sin(w*5+i);p[1]=-.17*w;p[2]=s*.006},w=>.0075*(1-.25*w),6,5);m.pop()}
    s.add(rope.geometry(),'ochre');s.add(red.geometry(),'red');s.add(white.geometry(),'marble');
    const m=s.mesh('erechtheion-rope');made.push(m);g.add(m);
  }
  templeRope.meshes=made;templeRope.show();return g;
}
