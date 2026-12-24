// Marble figures for the street of tombs, modelled as distance fields and
// baked to generated/grave-marbles-v1.bin (node tools/bake.mjs graves).
//
// Reliefs: a seated woman and her maid with a jewel box (the scheme of
// Hegeso, Athens NM 3624, c. 410-400), a grandmother with a child on her arm
// (the scheme of Ampharete, Kerameikos P 695, c. 430-410), two hoplites
// (the scheme of Chairedemos and Lykeas, Piraeus 385, c. 412-405, dressed
// here in chitons) and a bearded man with a boy. The figures are new and
// carry no name. Poses, colours and places are conjectural.
// Free-standing: lion, hound and mourning siren. The best Attic examples are
// earlier (lions) or a generation or more later (Kerameikos hound, sirens).
// Their presence here in 406 is conjectural.
// Metres, front towards +z. Colours linear, with the hollows darkened.
import {BufferAttribute,BufferGeometry,Matrix4} from 'three';
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js';
import {makeFigure} from './figure.js';
import {helmet} from './athena.js';
import {classicalHead} from './face.js';
import {meshRegion,bakeAttributes,mergeGeos} from './bakeutil.js';
import {sd,smin,smax,sstep,clamp,cone,capsule,tube,bezier,vnoise3,add,scale,mv,norm,rotX,rotY,rotZ,mmul,mT} from './sdf.js';

const marble=[.64,.60,.53],skinF=[.62,.50,.39],skinM=[.42,.25,.15],hair=[.13,.066,.034],fair=[.24,.13,.055];
const dye={red:[.36,.075,.045],blue:[.07,.14,.29],ochre:[.50,.31,.09],white:[.62,.58,.49],green:[.14,.20,.11],plum:[.20,.065,.09],rose:[.50,.24,.19]};

function paint(g,colour,{wear=.24}={}){
  const {position:p,color:c}=g.attributes,out=new Uint8Array(3*p.count);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),ao=c.getX(i),cav=c.getY(i);
    // Old paint stays in the hollows and thins on the crests.
    const thin=clamp(wear*(1.1-.9*cav)+.34*Math.max(0,vnoise3(x*9,y*9,z*9)),0,.72),q=colour(x,y,z),k=(.34+.66*ao)*(1-.16*cav);
    for(let j=0;j<3;j++)out[3*i+j]=Math.round(255*clamp((q[j]+(marble[j]-q[j])*thin)*k,0,1));
  }
  g.setAttribute('color',new BufferAttribute(out,3,true));return g;
}
export async function lighten(g,triangles){
  await MeshoptSimplifier.ready;
  const at=g.attributes,n=at.position.count,index=Uint32Array.from(g.index.array),tone=new Float32Array(3*n);
  for(let i=0;i<n;i++)for(let j=0;j<3;j++)tone[3*i+j]=at.color.array[3*i+j]/255;
  const [cut]=MeshoptSimplifier.simplifyWithAttributes(index,new Float32Array(at.position.array),3,tone,3,[.35,.35,.35],null,Math.min(index.length,triangles*3),.02,[]);
  const map=new Map(),order=[],short=new (n<65536?Uint16Array:Uint32Array)(cut.length);
  cut.forEach((v,i)=>{if(!map.has(v)){map.set(v,order.length);order.push(v)}short[i]=map.get(v)});
  const out=new BufferGeometry();
  // Positions and normals as shorts, about a third of the bytes.
  g.computeBoundingBox();
  for(const name of ['position','normal','color']){const a=at[name],b=new a.array.constructor(3*order.length);order.forEach((v,i)=>{for(let j=0;j<3;j++)b[3*i+j]=a.array[3*v+j]});
    if(name==='normal'){const s=new Int8Array(3*order.length);for(let i=0;i<b.length;i++)s[i]=Math.round(127*clamp(b[i],-1,1));out.setAttribute(name,new BufferAttribute(s,3,true))}
    else out.setAttribute(name,new BufferAttribute(b,3,a.normalized))}
  out.setIndex(new BufferAttribute(short,1));return out;
}

const grip=(J,side)=>{const M=side==='R'?J.handR:J.handL,w=side==='R'?J.aR.wr:J.aL.wr;return {M,p:add(w,add(mv(M,0,.078,0),mv(M,0,0,-.034)))}};
const chair=()=>[{sdf:(x,y,z)=>{
  // Klismos with curved legs and a raking back.
  let d=sd.roundBox(x,y-.49,z+.03,.24,.022,.24,.012);
  for(const s of [-1,1]){
    d=Math.min(d,tube(x,y,z,bezier([s*.2,.49,.16],[s*.2,.24,.18],[s*.23,.01,.33],null,5),.028,.019),tube(x,y,z,bezier([s*.2,.49,-.22],[s*.2,.24,-.25],[s*.23,.01,-.42],null,5),.028,.019),
      tube(x,y,z,bezier([s*.2,.49,-.22],[s*.2,.78,-.25],[s*.2,1.0,-.36],null,5),.022,.018));
  }
  return Math.min(d,sd.roundBox(x,y-1.0,z+.355-.35*x*x,.24,.06,.016,.012),sd.roundBox(x,y-.075,z-.42,.2,.05,.14,.012));
}}];
const box=side=>J=>{const {p}=grip(J,side);return [{sdf:(x,y,z)=>{const q=[x-p[0],y-p[1]-.055,z-p[2]-.02];return Math.min(sd.roundBox(q[0],q[1],q[2],.12,.055,.08,.006),sd.roundBox(q[0],q[1]-.062,q[2],.128,.01,.088,.005))}}]};
const bird=side=>J=>{const {p}=grip(J,side);return [{sdf:(x,y,z)=>{const q=[x-p[0],y-p[1]-.05,z-p[2]];return smin(sd.ellipsoid(q[0],q[1],q[2],.028,.032,.06),smin(sd.sphere(q[0],q[1]-.04,q[2]-.045,.02),cone(q[0],q[1],q[2],[0,0,-.04],[0,-.015,-.12],.018,.008),.012),.02)}}]};
const infant=side=>J=>{const {p}=grip(J,side);return [{sdf:(x,y,z)=>{const q=[x-p[0]-.01,y-p[1]-.06,z-p[2]+.05];const wrap=cone(q[0],q[1],q[2],[-.02,-.06,-.02],[-.09,.10,0],.062,.06)-.004*Math.sin(q[1]*70+q[0]*60);return Math.min(wrap,smin(sd.ellipsoid(q[0]+.115,q[1]-.185,q[2]-.01,.05,.06,.055),sd.sphere(q[0]+.115,q[1]-.17,q[2]-.06,.012),.02))}}]};
const staff=side=>J=>{const {p}=grip(J,side);return [{sdf:(x,y,z)=>sd.capsule(x,y,z,p[0],0,p[2]+.02,p[0],1.62,p[2]-.02,.016)}]};
const spear=side=>J=>{const {p}=grip(J,side);return [{sdf:(x,y,z)=>Math.min(sd.capsule(x,y,z,p[0],.05,p[2]+.25,p[0],2.05,p[2]-.2,.014),cone(x,y,z,[p[0],2.03,p[2]-.196],[p[0],2.24,p[2]-.24],.028,.004))}]};
const round=(side,r=.30)=>J=>{
  const w=side==='L'?J.aL.wr:J.aR.wr,e=side==='L'?J.aL.el:J.aR.el,s=side==='L'?1:-1,n=norm([s,.05,.3]),c=add(scale(add(w,e),.5),scale(n,.055));
  return [{sdf:(x,y,z)=>{const q=[x-c[0],y-c[1],z-c[2]],h=q[0]*n[0]+q[1]*n[1]+q[2]*n[2],a=Math.hypot(q[0]-n[0]*h,q[1]-n[1]*h,q[2]-n[2]*h),dome=.075*(1-Math.min(1,(a/r)**2));
    return Math.min(Math.max(a-r,Math.abs(h-dome)-.014),Math.hypot(a-r,h)-.018)}}];
};
const figures={
  seated:{sex:'f',garment:'lap',weight:'R',seed:311,hair:'wavy',hip:{y:.6,roll:0},chest:{yaw:-.12,pitch:.06},head:{yaw:-.12,pitch:.26},
    weightAnkle:[-.10,.13,.42],freeAnkle:[.11,.13,.35],
    armR:{wrist:[-.16,1.18,.36],pole:[-1,-.5,-.2],fingers:[.1,.5,1],dorsal:[-.8,.4,0],curl:[.8,.9,.6],thumbCurl:.5},
    armL:{wrist:[.13,.86,.34],pole:[1,-.4,-.4],fingers:[-.2,-.1,1],dorsal:[.5,.8,0],curl:[.35,.35,.25]},
    extras:[chair],drape:{curtain:true,bodice:true,lapTop:.2}},
  granny:{sex:'f',garment:'lap',weight:'R',seed:347,hair:'wavy',hip:{y:.6,roll:0},chest:{yaw:-.2,pitch:.1},head:{yaw:-.3,pitch:.3},
    weightAnkle:[-.10,.13,.42],freeAnkle:[.11,.13,.33],
    armR:{wrist:[-.17,1.05,.38],pole:[-1,-.5,-.2],fingers:[.1,.6,1],dorsal:[-.8,.3,0],curl:[.8,.9,.6],thumbCurl:.5},
    armL:{wrist:[-.02,1.0,.30],pole:[1,-.6,-.2],fingers:[-1,.1,.3],dorsal:[0,-.3,1],curl:[.4,.4,.3]},
    extras:[chair,bird('R'),infant('L')],drape:{curtain:true,bodice:true,lapTop:.24}},
  maid:{sex:'f',garment:'peplos',weight:'L',seed:323,hair:'curly',hip:{roll:-.04},head:{yaw:.08,pitch:.30},
    armR:{wrist:[-.11,1.16,.31],pole:[-.6,-.5,-.4],fingers:[.1,.05,1],dorsal:[0,-1,0],curl:[.2,.2,.15]},
    armL:{wrist:[.12,1.15,.31],pole:[.6,-.5,-.4],fingers:[-.1,.05,1],dorsal:[0,-1,0],curl:[.2,.2,.15]},
    extras:[box('R')],drape:{mantle:false,hemY:.95}},
  hoplite:{sex:'m',garment:'chiton',weight:'L',seed:331,hair:'curly',beard:true,hip:{roll:-.03},chest:{pitch:.05},head:{yaw:0,pitch:.08},helmet:true,
    weightAnkle:[.1,.09,-.24],freeAnkle:[-.1,.08,.26],
    armR:{wrist:[-.25,1.1,.22],pole:[-.5,-.2,-1],fingers:[0,-.1,1],dorsal:[-1,0,0],curl:[1.2,1.3,.9],thumbCurl:.9,spread:0},
    armL:{wrist:[.30,1.1,.16],pole:[1,-.6,-.5],fingers:[0,.2,1],dorsal:[1,0,0],curl:[1.1,1.2,.8]},
    extras:[spear('R'),round('L')],drape:{skirtBottom:.6,hemY:1.05,belt:true,mantle:false,folds:24,foldAmp:.013}},
  hoplite2:{sex:'m',garment:'chiton',weight:'R',seed:337,hair:'curly',hip:{roll:.03},chest:{pitch:.03},head:{yaw:.05,pitch:.04},helmet:true,
    weightAnkle:[-.1,.09,-.2],freeAnkle:[.1,.08,.24],
    armR:{wrist:[-.25,1.12,.24],pole:[-.5,-.2,-1],fingers:[0,-.1,1],dorsal:[-1,0,0],curl:[1.2,1.3,.9],thumbCurl:.9,spread:0},
    armL:{wrist:[.30,1.12,.14],pole:[1,-.6,-.5],fingers:[0,.2,1],dorsal:[1,0,0],curl:[1.1,1.2,.8]},
    extras:[spear('R'),round('L')],drape:{skirtBottom:.6,hemY:1.05,belt:true,mantle:false,folds:24,foldAmp:.013}},
  elder:{sex:'m',garment:'himation',weight:'R',seed:349,hair:'curly',beard:true,hip:{roll:.04},head:{yaw:-.05,pitch:.26},
    armR:{wrist:[-.16,1.14,.34],pole:[-1,-.6,0],fingers:[.2,-.2,1],dorsal:[-.5,.8,0],curl:[.35,.4,.3]},
    armL:{wrist:[.26,1.16,.18],pole:[1,-.6,-.4],fingers:[0,.2,1],dorsal:[1,0,.1],curl:[1.2,1.3,.9],thumbCurl:.9,spread:0},
    extras:[staff('L')],drape:{himTop:1.3,himSlope:.5,himBottom:.3,fallBottom:.4}},
  boy:{sex:'m',garment:'himation',weight:'L',seed:353,hair:'curly',headScale:1.22,hip:{roll:-.04},head:{yaw:.05,pitch:-.2},
    armR:{wrist:[-.12,1.24,.32],pole:[-1,-.6,0],fingers:[.1,.4,1],dorsal:[-.6,.6,0],curl:[.35,.4,.3]},
    armL:{wrist:[.26,1.0,.1],pole:[.5,0,-1],fingers:[.1,-.6,1],dorsal:[1,0,0],curl:[.8,.9,.6]},
    extras:[],drape:{himTop:1.25,himSlope:.5,himBottom:.34,fallBottom:.45}},
};
const wardrobe={seated:['blue','white'],granny:['plum','ochre'],maid:['ochre','red'],hoplite:['red','ochre'],hoplite2:['white','red'],elder:['white','red'],boy:['ochre','blue']};

function person(id,cell=1){
  const {helmet:h,...spec}={mantleScale:.6,...figures[id]};
  spec.drape={mantleScale:.6,mantleBack:.05,mantleSideL:true,hemScallop:1.6,fine:.28,...spec.drape};
  spec.headScale??=spec.sex==='f'?1.07:1.04;
  if(h){spec.headExtras=[helmet({gilt:0,giltCrest:0,holes:false,band:true,crest:.8})];spec.headBoundsUp=.1;spec.helmeted=true}
  const ex=spec.extras;spec.extras=J=>ex.flatMap(f=>f(J));
  const f=makeFigure(spec),J=f.joints,props=spec.extras(J),[cloth,hem]=wardrobe[id].map(n=>dye[n]);
  const body=meshRegion(f.bodySdf,f.bounds,.0125*cell,{smooth:1}),head=meshRegion(f.headSdf,f.headBounds,.0056*cell,{smooth:1});
  bakeAttributes(body,f.sdf,null,{aoDist:.09,cavDist:.012});bakeAttributes(head,f.sdf,null,{aoDist:.05,cavDist:.008});
  const flesh=spec.sex==='f'?skinF:skinM,top=J.headC[1]+.02,foot=spec.garment==='chiton'?.6:.02;
  const eyes=[-1,1].map(s=>s);
  paint(head,(x,y,z)=>{
    if(y<J.neckBase[1]+.0&&f.clothSdf(x,y,z)<.006)return cloth;
    if(h&&y>top-.03&&f.hairSdf(x,y,z)>-.02)return [.33,.21,.075];
    if(f.hairSdf(x,y,z)<.004)return id==='granny'?[.34,.31,.27]:id==='maid'?fair:hair;
    return flesh;
  },{wear:.14});
  paint(body,(x,y,z)=>{
    if(props.some(p=>p.sdf(x,y,z,1)<.004)){const [px]=J.aL.wr;return h&&x>px-.05?(Math.hypot(y-J.aL.wr[1],z-J.aL.wr[2])<.2?dye.blue:dye.red):[.22,.115,.055]}
    if(f.clothSdf(x,y,z)<.007){const e=y-foot;return e>.05&&e<.085||e>.10&&e<.112?hem:cloth}
    return flesh;
  });
  return mergeGeos([body,head]);
}
// Flatten a turned figure on to the stone, and drop what sinks behind it.
function press(g,{x=0,y=0,yaw=0,size=.6,depth=.36,sink=.0}){
  const out=g.clone(),p=out.attributes.position,n=out.attributes.normal,c=Math.cos(yaw),s=Math.sin(yaw);
  for(let i=0;i<p.count;i++){
    const a=p.getX(i),b=p.getY(i),d=p.getZ(i),u=n.getX(i),v=n.getY(i),w=n.getZ(i);
    p.setXYZ(i,x+size*(a*c+d*s),y+size*b,size*depth*(d*c-a*s)+sink);
    const nx=u*c+w*s,nz=(w*c-u*s)/depth,l=Math.hypot(nx,v,nz)||1;n.setXYZ(i,nx/l,v/l,nz/l);
  }
  const q=[...out.index.array],keep=[];
  for(let i=0;i<q.length;i+=3)if(q.slice(i,i+3).some(k=>p.getZ(k)>-.004))keep.push(q[i],q[i+1],q[i+2]);
  out.setIndex(keep);return out;
}
const reliefs={
  // Field 1.0 m wide and 1.3 m high, ground line at y = 0.
  mistress:[['seated',{x:.21,yaw:-1.22,size:.70,sink:.035}],['maid',{x:-.27,yaw:1.12,size:.60,sink:.03}]],
  grandmother:[['granny',{x:.06,yaw:-1.16,size:.82,sink:.04}]],
  hoplites:[['hoplite2',{x:-.16,yaw:1.08,size:.60,sink:.015}],['hoplite',{x:.17,yaw:1.0,size:.60,sink:.055}]],
  farewell:[['elder',{x:-.2,yaw:1.05,size:.62,sink:.035}],['boy',{x:.27,yaw:-1.12,size:.45,sink:.03}]],
};

// ------------------------------------------------------------------ animals
const oval=(x,y,z,c,r,m)=>{let q=[x-c[0],y-c[1],z-c[2]];if(m)q=mv(m,...q);return sd.ellipsoid(...q,...r)};
const slab=(w,d,h)=>(x,y,z)=>sd.roundBox(x,y+h/2,z,w,h/2,d,.012);
// Head of a lion about its middle, muzzle towards +c. Also used in pipeline/statues/lion.mjs.
export function lionHead(a,b,c){
  const s=Math.abs(a);
  let d=sd.ellipsoid(a,b,c,.115,.125,.13);
  d=smin(d,sd.roundBox(a,b+.045,c-.125,.06,.048,.065,.032),.05);               // muzzle
  d=smin(d,sd.ellipsoid(s-.034,b+.055,c-.165,.04,.036,.038),.018);              // whisker pads
  d=smin(d,sd.ellipsoid(s-.052,b-.045,c-.102,.05,.026,.034),.03);               // brow
  d=smin(d,cone(a,b,c,[0,.05,.11],[0,-.012,.185],.032,.027),.025);              // nose ridge
  d=smin(d,sd.ellipsoid(a,b+.014,c-.196,.028,.016,.014),.01);
  d=smin(d,sd.ellipsoid(a,b+.105,c-.115,.046,.027,.06),.02);                    // jaw
  d=smax(d,-sd.ellipsoid(s-.052,b-.012,c-.122,.026,.014,.026),.012);            // sockets
  d=smin(d,sd.sphere(s-.05,b-.012,c-.112,.0155),.004);
  d=smax(d,-(Math.max(Math.abs(b+.082+.25*a*a)-.0055,Math.abs(c-.16)-.07,s-.058)),.008); // mouth
  d=smax(d,-Math.max(Math.abs(a)-.003,Math.abs(b+.055)-.026,.185-c),.005);
  for(const e of [-1,1]){const w=[a-e*.10,b-.115,c+.005];d=smin(d,Math.max(sd.ellipsoid(...w,.042,.045,.026),-sd.ellipsoid(w[0],w[1],w[2]-.022,.028,.03,.02)),.018)}
  return d;
}
// Couchant, the head turned to the road. Length along x.
function lion(){
  const HC=[.52,.60,.06],turn=mmul(rotX(.05),rotY(-.85)); // world to head, muzzle +z after turning
  const head=(x,y,z)=>lionHead(...mv(turn,x-HC[0],y-HC[1],z-HC[2]));
  const mane=(x,y,z)=>{
    const q=mv(turn,x-HC[0],y-HC[1],z-HC[2]);
    let d=smin(sd.ellipsoid(q[0],q[1]+.03,q[2]+.09,.205,.22,.15),oval(x,y,z,[.40,.47,.02],[.215,.255,.195]),.09);
    d=smin(d,oval(x,y,z,[.47,.33,.04],[.13,.18,.14]),.08);
    // Flame-shaped locks in overlapping rows, radiating from the face.
    const r=Math.hypot(q[0],q[1]),t=Math.atan2(q[0],q[1]),row=(r*.7-q[2]*.9+.25)*17,k=Math.floor(row),f=row-k;
    const lock=Math.abs(Math.sin(t*8+k*1.57+.9*Math.sin(f*2.4)))*Math.sin(Math.PI*Math.min(1,f*1.05));
    return (d-.022*lock-.004*Math.sin(t*46+f*4))/1.45;
  };
  const body=(x,y,z)=>{
    let d=oval(x,y,z,[.34,.38,0],[.24,.23,.165]);
    d=smin(d,oval(x,y,z,[.0,.36,0],[.34,.165,.14]),.12);
    d=smin(d,oval(x,y,z,[-.36,.36,0],[.24,.20,.165]),.12);
    for(const s of [-1,1]){
      d=smin(d,cone(x,y,z,[.40,.36,s*.10],[.34,.10,s*.15],.095,.062),.06);         // upper foreleg
      d=smin(d,cone(x,y,z,[.33,.075,s*.15],[.70,.062,s*.135],.062,.046),.035);
      d=smin(d,sd.roundBox(x-.76,y-.05,z-s*.135,.075,.05,.058,.04),.03);
      for(let i=-1;i<=1;i++)d=smin(d,sd.ellipsoid(x-.815,y-.046,z-s*.135-i*.034,.038,.034,.0175),.007);
      d=smin(d,oval(x,y,z,[-.33,.26,s*.13],[.20,.19,.085],rotZ(-.35)),.05);         // thigh
      d=smin(d,cone(x,y,z,[-.17,.16,s*.17],[-.44,.07,s*.185],.066,.045),.03);
      d=smin(d,cone(x,y,z,[-.44,.055,s*.19],[-.14,.05,s*.20],.045,.044),.03);
      for(let i=-1;i<=1;i++)d=smin(d,sd.ellipsoid(x+.085,y-.042,z-s*.20-i*.03,.038,.03,.016),.007);
    }
    for(let i=0;i<5;i++)d=smax(d,-(cone(x,y,z,[.14-.062*i,.44,.158],[.10-.062*i,.26,.158],.006,.006)),.025);
    d=smin(d,tube(x,y,z,bezier([-.56,.40,0],[-.72,.34,.02],[-.70,.10,.16],[-.44,.09,.262],9),.030,.022),.03);
    return smin(d,oval(x,y,z,[-.40,.09,.262],[.07,.04,.038]),.03);
  };
  const base=(x,y,z)=>slab(.80,.29,.10)(x-.10,y,z),f=(x,y,z)=>smin(Math.min(smin(body(x,y,z),mane(x,y,z),.03),base(x,y,z)),head(x,y,z),.02);
  return {f,size:{min:[-.96,-.11,-.36],max:[.96,.98,.42]},cell:.0125,fine:{sdf:f,size:{min:[.22,.36,-.2],max:[.80,.92,.40]}},
    colour:(x,y,z)=>{const q=mv(turn,x-HC[0],y-HC[1],z-HC[2]);if(y<.0)return marble;if(Math.hypot(Math.abs(q[0])-.05,q[1]-.012,q[2]-.112)<.018)return [.10,.045,.02];if(q[1]<-.06&&q[1]>-.10&&q[2]>.13&&Math.abs(q[0])<.06&&head(x,y,z)>-.02&&Math.abs(q[1]+.082)<.007)return dye.red;return mane(x,y,z)<head(x,y,z)&&mane(x,y,z)<.012?[.40,.17,.06]:[.56,.42,.24]},wear:.5};
}
// Molossian hound lying with its head up.
function hound(){
  const HC=[.56,.63,.03],turn=mmul(rotX(.10),rotY(-1.0));
  const head=(x,y,z)=>{
    const [a,b,c]=mv(turn,x-HC[0],y-HC[1],z-HC[2]),s=Math.abs(a);
    let d=sd.ellipsoid(a,b-.005,c+.01,.078,.078,.098);
    d=smin(d,cone(a,b,c,[0,-.022,.06],[0,-.04,.20],.052,.036),.04);
    d=smin(d,sd.ellipsoid(a,b+.027,c-.232,.022,.018,.014),.012);
    d=smin(d,cone(a,b,c,[0,-.062,.05],[0,-.074,.185],.030,.020),.014);
    d=smin(d,sd.ellipsoid(s-.034,b-.032,c-.072,.028,.017,.026),.018);
    d=smax(d,-sd.ellipsoid(s-.045,b-.010,c-.088,.017,.011,.016),.008);
    d=smin(d,sd.sphere(s-.040,b-.010,c-.078,.0125),.003);
    d=smax(d,-Math.max(Math.abs(b+.061+.05*(c-.12))-.0035,s-.04,.09-c),.006);
    d=smin(d,Math.min(oval(s,b,c,[.079,-.012,-.022],[.016,.062,.036],mmul(rotZ(.22),rotX(.35)))),.012);
    return d;
  };
  const f0=(x,y,z)=>{
    let d=cone(x,y,z,[.36,.44,0],[.52,.58,.015],.105,.072);
    d=smin(d,oval(x,y,z,[.28,.34,0],[.21,.19,.125]),.09);
    d=smin(d,oval(x,y,z,[-.04,.31,0],[.30,.115,.095]),.10);
    d=smin(d,oval(x,y,z,[-.35,.29,0],[.19,.15,.12]),.10);
    for(const s of [-1,1]){
      d=smin(d,cone(x,y,z,[.33,.30,s*.08],[.28,.09,s*.11],.070,.043),.05);
      d=smin(d,cone(x,y,z,[.27,.055,s*.11],[.63,.045,s*.10],.043,.030),.025);
      d=smin(d,sd.roundBox(x-.69,y-.036,z-s*.10,.052,.036,.038,.028),.02);
      for(let i=-1;i<=1;i++)d=smin(d,sd.ellipsoid(x-.735,y-.03,z-s*.10-i*.022,.027,.024,.012),.005);
      d=smin(d,oval(x,y,z,[-.33,.20,s*.095],[.165,.145,.062],rotZ(-.4)),.04);
      d=smin(d,cone(x,y,z,[-.19,.11,s*.125],[-.42,.05,s*.13],.045,.030),.022);
      d=smin(d,cone(x,y,z,[-.42,.04,s*.135],[-.14,.036,s*.145],.030,.028),.02);
    }
    for(let i=0;i<6;i++)d=smax(d,-cone(x,y,z,[.16-.052*i,.36,.108],[.12-.052*i,.235,.112],.004,.004),.022);
    d=smin(d,tube(x,y,z,bezier([-.50,.30,0],[-.66,.22,.04],[-.58,.05,.17],[-.30,.04,.205],9),.024,.011),.02);
    return d;
  };
  const collar=(x,y,z)=>{const n=norm([.72,.66,.05]),q=[x-.455,y-.52,z-.008],h=q[0]*n[0]+q[1]*n[1]+q[2]*n[2],r=Math.hypot(q[0]-n[0]*h,q[1]-n[1]*h,q[2]-n[2]*h);return Math.max(Math.abs(h)-.018,Math.abs(r-.092)-.012)};
  const base=(x,y,z)=>slab(.74,.24,.09)(x-.06,y,z),f=(x,y,z)=>Math.min(smin(f0(x,y,z),head(x,y,z),.03),collar(x,y,z),base(x,y,z));
  return {f,size:{min:[-.9,-.1,-.30],max:[.9,.84,.36]},cell:.0115,fine:{sdf:f,size:{min:[.36,.44,-.16],max:[.80,.80,.34]}},
    colour:(x,y,z)=>{const [a,b,c]=mv(turn,x-HC[0],y-HC[1],z-HC[2]);return y<0?marble:collar(x,y,z)<.006?dye.red:Math.hypot(Math.abs(a)-.04,b-.01,c-.078)<.016||Math.hypot(a,b+.027,c-.235)<.024?[.07,.045,.03]:[.55,.46,.33]},wear:.5};
}
// Woman above, bird below, one hand to her hair in mourning.
function siren(){
  const spec={sex:'f',garment:'chiton',weight:'L',seed:361,hair:'wavy',headScale:1.12,hip:{roll:0},head:{yaw:-.2,pitch:.26,roll:.1},
    armR:{wrist:[-.13,1.80,.13],pole:[-1,-.1,.1],fingers:[.75,.6,-.1],dorsal:[-.3,.2,1],curl:[.4,.4,.3]},
    armL:{wrist:[-.02,1.36,.17],pole:[1,-.7,0],fingers:[-1,.2,.1],dorsal:[0,0,1],curl:[.2,.25,.2]},
    drape:{mantle:false,hemY:1.0,folds:26,belt:true},extras:[]};
  const g=makeFigure(spec),J=g.joints,cut=.98;
  // Half-spread wings: a rounded leading edge from the shoulder blade, short
  // coverts on it, and nine long feathers that fan down from it.
  const lead=bezier([.05,1.34,-.13],[.16,1.62,-.20],[.40,1.66,-.22],null,6),quills=[];
  for(let i=0;i<9;i++){const t=i/8,q=t*(lead.length-1),k=Math.min(lead.length-2,Math.floor(q)),u=q-k,at=[0,1,2].map(j=>lead[k][j]+(lead[k+1][j]-lead[k][j])*u);
    quills.push([at,[.17+.44*t,.72+.62*t*t,-.21-.012*(i%2)],t])}
  const wing=(x,y,z)=>{
    const s=Math.abs(x);if(Math.hypot(s-.3,y-1.2,z+.2)>.95)return .3;
    let d=tube(s,y,z,lead,.052,.026,.03);
    for(const [a,b,t] of quills){
      const ax=b[0]-a[0],ay=b[1]-a[1],l=Math.hypot(ax,ay),u=clamp(((s-a[0])*ax+(y-a[1])*ay)/(l*l),0,1),off=((s-a[0])*ay-(y-a[1])*ax)/l,over=((s-a[0])*ax+(y-a[1])*ay)/l-l*u,w=.036+.014*Math.sin(Math.PI*u);
      const zc=a[2]+(b[2]-a[2])*u-.03*Math.sin(Math.PI*u)-off*.16;
      const f=smax(Math.hypot(Math.max(0,Math.abs(off)-w*.7),over)-w*.3,Math.abs(z-zc)-.011+.05*Math.abs(off)*.4-.004*Math.max(0,1-Math.abs(off)/.006),.008);
      d=smin(d,f/1.15,.004);
      const v=smax(Math.hypot(Math.max(0,Math.abs(off+.02)-.022),Math.max(0,-((s-a[0])*ax+(y-a[1])*ay)/l,((s-a[0])*ax+(y-a[1])*ay)/l-.16-.03*(quills.length*t%2)))-.014,Math.abs(z-zc-.016)-.010,.008);
      d=smin(d,v/1.15,.004);
    }
    return d;
  };
  const birdy=(x,y,z)=>{
    let d=oval(x,y,z,[0,.86,-.10],[.20,.27,.235],rotX(-.35));
    d-=.010*Math.abs(Math.sin(y*46+2.2*Math.abs(Math.sin(Math.atan2(x,z)*9))))*sstep(.3,.55,y);
    for(const s of [-1,1]){
      d=smin(d,cone(x,y,z,[s*.10,.68,-.06],[s*.11,.40,.02],.10,.038),.06);
      d=smin(d,cone(x,y,z,[s*.11,.40,.02],[s*.11,.04,-.01],.034,.026),.02);
      for(let i=-1;i<=1;i++)d=smin(d,cone(x,y,z,[s*.11,.045,.0],[s*.11+i*.06,.02,.15],.027,.015),.014);
      d=smin(d,cone(x,y,z,[s*.11,.045,0],[s*.11,.02,-.09],.024,.013),.014);
    }
    // Tail fan reaching the plinth behind, which carries the weight.
    const t=clamp((.85-y)/.8,0,1),w=.10+.13*t,c=-.25-.20*t;
    d=smin(d,smax(Math.max(Math.abs(x)-w,y-.86,.0-y),Math.abs(z-c)-.032-.010*Math.abs(Math.sin(x*46/(.6+t))),.015)/1.3,.04);
    return d;
  };
  const upper=(x,y,z)=>Math.max(g.sdf(x,y,z),cut-.02*Math.cos(x*14)-y);
  const base=(x,y,z)=>sd.roundBox(x,y+.05,z+.13,.33,.05,.40,.012);
  const f=(x,y,z)=>Math.min(smin(smin(upper(x,y,z),birdy(x,y,z),.045),wing(x,y,z),.02),base(x,y,z)),hb=g.headBounds;
  return {f,size:{min:[-.72,-.12,-.56],max:[.72,2.12,.36]},cell:.0135,fine:{sdf:f,size:hb},
    colour:(x,y,z)=>{
      if(y<0)return marble;
      if(wing(x,y,z)<.01&&birdy(x,y,z)>.012){const s=Math.abs(x),up=1.34+.5*Math.min(.36,s)-y+.25*Math.max(0,s-.4);return up<.10?dye.red:up<.27?dye.ochre:up<.42?dye.white:dye.blue}
      if(y>1.0){if(g.hairSdf(x,y,z)<.004&&y>J.neckBase[1])return hair;return g.clothSdf(x,y,z)<.007?dye.white:skinF}
      return y<.42?dye.ochre:[.30,.22,.16];
    },wear:.3,scale:.62};
}
const inside=(p,i,b,e=0)=>p.getX(i)>b.min[0]+e&&p.getX(i)<b.max[0]-e&&p.getY(i)>b.min[1]+e&&p.getY(i)<b.max[1]-e&&p.getZ(i)>b.min[2]+e&&p.getZ(i)<b.max[2]-e;
function animal({f,size,cell,fine,colour,wear,scale:k=1},coarse=1){
  // The head has a finer net. The two overlap a little inside each other.
  const body=meshRegion(f,size,cell*coarse,{smooth:1}),e=cell*1.2;
  const head=meshRegion((x,y,z)=>Math.max(f(x,y,z),fine.size.min[0]-x,x-fine.size.max[0],fine.size.min[1]-y,y-fine.size.max[1],fine.size.min[2]-z,z-fine.size.max[2]),fine.size,cell*.5*coarse,{smooth:1});
  const strip=(g,drop)=>{const q=g.index.array,keep=[];for(let i=0;i<q.length;i+=3)if(!drop(g.attributes.position,q[i],q[i+1],q[i+2]))keep.push(q[i],q[i+1],q[i+2]);g.setIndex(keep)};
  strip(body,(p,a,b,c)=>[a,b,c].every(i=>inside(p,i,fine.size,e)));
  strip(head,(p,a,b,c)=>[a,b,c].some(i=>!inside(p,i,fine.size,.0004)&&f(p.getX(i),p.getY(i),p.getZ(i))<-.004));
  for(const g of [body,head]){bakeAttributes(g,f,null,{aoDist:.11,cavDist:.012});paint(g,colour,{wear})}
  const g=mergeGeos([body,head]);if(k!==1)g.applyMatrix4(new Matrix4().makeScale(k,k,k));return g;
}

export async function buildGraveMarbles({only,coarse=1,log=()=>{}}={}){
  const out={},want=n=>!only||only.includes(n);
  for(const [name,parts] of Object.entries(reliefs))if(want(name)){
    const g=mergeGeos(parts.map(([id,pose])=>press(person(id,coarse),pose)));
    log(name,g.index.count/3);out[name]=await lighten(g,name==='grandmother'?9000:13000);log(' to',out[name].index.count/3);
  }
  for(const [name,make] of Object.entries({lion,hound,siren}))if(want(name)){
    const g=animal(make(),coarse);log(name,g.index.count/3);out[name]=await lighten(g,name==='siren'?15000:11000);log(' to',out[name].index.count/3);
  }
  return out;
}
