// The square of Hippodamos, the furniture of the avenues and the fort on
// Mounichia. Plans and evidence are in geo/port-places.js.
import {hermHead,setHermHead} from './small-places.js';
import {Color,CatmullRomCurve3,IcosahedronGeometry,Mesh,PlaneGeometry,Vector3} from 'three/webgpu';
import {MeshBuilder} from '../arch/geom.js';
import {columnGeometry} from '../arch/orders.js';
import {PORT_STREETS,grid} from '../geo/port-layout.js';
import {HILL_ROAD,onHill,toGrid,townStreet,unclaimed} from '../geo/port-town.js';
import {FORT,inFort,SQUARE,STOA,avenueThings,square} from '../geo/port-places.js';
import {tradeModel} from './trade-kit.js';
import {kitMaterial,surfaced} from './sanctuary-surface.js';
import {at,boxC,lathe,curtain,kit,scatter,spread,tower} from './port-kit.js';
import {pigment,portMaterial} from './port-model.js';
import {stool,trays} from './port-cargo.js';

const hash=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)};
const still=(root,geometry,material,name,{cast=false,max}={})=>{
  const mesh=new Mesh(geometry,material);
  mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=mesh.userData.castShadow=cast;
  if(max)mesh.userData.streetDetailMaxDist=max;
  root.add(mesh);return mesh;
};

// Rammed gravel, with a border and two crossing paths in flags.
function floor(root,ground){
  const gravel=new MeshBuilder(),flags=new MeshBuilder(),{w,d,lift}=SQUARE,n=1.1;
  const y=(u,v)=>ground(...square(u,v))+lift;
  const path=(u,v)=>Math.abs(u)>w-2.2||Math.abs(v)>d-2.2||Math.abs(v+16.2)<1.35&&u>-w+2||Math.abs(u+9.4)<1.2;
  const nu=Math.round(2*w/n),nv=Math.round(2*d/n);
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
    const u0=-w+2*w*i/nu,u1=-w+2*w*(i+1)/nu,v0=-d+2*d*j/nv,v1=-d+2*d*(j+1)/nv,flag=path((u0+u1)/2,(v0+v1)/2),b=flag?flags:gravel;
    const p=(u,v,o=0)=>{const [x,z]=square(u,v);return [x,y(u,v)+o,z]};
    if(flag){
      const g=.018,tone=.86+.22*hash(i*3,j);
      b.quadP(p(u0+g,v1-g,.012),p(u1-g,v1-g,.012),p(u1-g,v0+g,.012),p(u0+g,v0+g,.012),[tone,0,.6*hash(j,i),0]);
      gravel.quadP(p(u0,v1,-.012),p(u1,v1,-.012),p(u1,v0,-.012),p(u0,v0,-.012),[.62,0,0,0]);
    }else b.quadP(p(u0,v1),p(u1,v1),p(u1,v0),p(u0,v0),[1.02+.05*Math.sin(u0*.31+v0*.17)+.03*hash(i,j),0,0,0]);
  }
  // Open ground round about, trodden and gravelled as far as the houses.
  for(let u=-w-22;u<w+22;u+=1.5)for(let v=-d-22;v<d+24;v+=1.5){
    if(Math.abs(u+.75)<w&&Math.abs(v+.75)<d)continue;
    const [x,z]=square(u+.75,v+.75);
    if(Math.abs(u+.75)<w+3&&Math.abs(v+.75)<d+3?townStreet(x,z):!unclaimed(x,z))continue;
    const p=(a,b)=>{const [x,z]=square(a,b);return [x,ground(x,z)+.035,z]};
    gravel.quadP(p(u,v+1.5),p(u+1.5,v+1.5),p(u+1.5,v),p(u,v),[.90+.06*Math.sin(u*.23+v*.31)+.04*hash(u,v),0,0,0]);
  }
  // The edge, let into the ground.
  const rim=(a,b,c,e)=>{for(let t=0;t<40;t++){const u=k=>a+(c-a)*k/40,v=k=>b+(e-b)*k/40,p=(k,o)=>{const [x,z]=square(u(k),v(k));return [x,y(u(k),v(k))+o,z]};flags.quadP(p(t,-.3),p(t+1,-.3),p(t+1,.012),p(t,.012),[.8,0,0,0])}};
  rim(-w,-d,w,-d);rim(w,-d,w,d);rim(w,d,-w,d);rim(-w,d,-w,-d);
  still(root,pigment(gravel.geometry(),0xc9b48c),portMaterial('earth',.95),'port-town:square-gravel',{max:900});
  still(root,pigment(flags.geometry(),0xc6b797),portMaterial('stone:square',.88),'port-town:square-flags',{max:900});
}

// Doric in stuccoed poros, with one inner row, painted walls and a bench.
function stoa(root){
  const {u0,u1,back,front,floor:y0,riser,tread,steps,bays,height:h}=STOA,len=u1-u0,mid=(u0+u1)/2,gap=(len-.9)/bays;
  const place=at(...(([x,z])=>[x,y0,z])(square(mid,0)),SQUARE.yaw),zF=front-.55,zM=(back+front)/2,H=len/2;
  const paint={};
  const B=(key,color)=>(paint[key+'/'+color]??={key,color,b:new MeshBuilder()}).b;
  const stone=B('stone:stoa',0xd9c9a8),white=B('marble',0xece4d2),wall=B('plaster',0xefe6d2),red=B('plaster',0xa4412d),blue=B('plaster',0x3d5f86),
    wood=B('timber',0x7a5233),roof=B('terracotta',0xb9623c),ochre=B('plaster',0xc8963f);
  boxC(stone,0,-1.6,(back+front)/2,len+.8,3.2,front-back+.8,0,null,{bottom:false,top:false});
  for(let i=0;i<Math.round(len/1.5);i++)for(let j=0;j<7;j++)boxC(stone,-H-.4+(len+.8)*(i+.5)/Math.round(len/1.5),-.02,back-.4+(front-back+.8)*(j+.5)/7,(len+.8)/Math.round(len/1.5)-.012,.04+.004*hash(i,j),(front-back+.8)/7-.012,0,[.88+.18*hash(i*2,j),0,0,0],{bottom:false});
  for(let k=0;k<steps;k++){
    const top=-riser*(k+1),n=20;
    for(let i=0;i<n;i++)boxC(stone,-H-.4+(len+.8)*(i+.5)/n,top-.6,front+.0+tread*(k+.5)+.2,(len+.8)/n-.008,1.2,tread+.42,.012,[.86+.2*hash(i,k),0,0,0],{bottom:false,nz:false});
  }
  // Walls: dado, red field and a white frieze, over a bench of poros.
  boxC(wall,0,h/2+.4,back+.28,len,h+.8,.56,0);
  for(const s of [-1,1])boxC(wall,s*(H-.3),h/2+.4,(back+front)/2-.6,.6,h+.8,front-back-1.2,0);
  boxC(white,0,.55,back+.585,len-1.2,1.1,.05,0);
  boxC(red,0,2.1,back+.575,len-1.2,2.0,.04,0);
  boxC(blue,0,3.17,back+.58,len-1.2,.14,.05,0);
  for(let i=0;i<8;i++){const x=-H+3.2+(len-6.4)*i/7;boxC(wood,x,2.12,back+.615,2.3,1.34,.05,0);boxC(i%2?ochre:wall,x,2.12,back+.645,2.12,1.16,.02,0,[.95,0,0,0]);
    // Boards with figures only suggested; what hung here is unknown.
    for(let j=0;j<5;j++){const u=x-.8+.4*j,q=j%2?red:blue;boxC(q,u,1.98+.05*(j%3),back+.66,.15,.62,.012,.004,[.9,0,0,0]);boxC(red,u+.02,2.36+.05*(j%3),back+.66,.10,.13,.012,.004,[.7,0,0,0])}}
  boxC(stone,0,.40,back+.95,len-3,.10,.52,.012,[1.06,0,0,0]);
  for(let i=0;i<13;i++)boxC(stone,-H+2+(len-4)*i/12,.18,back+.95,.22,.36,.40,0,[.94,0,0,0],{bottom:false});
  // Entablature: architrave, triglyphs on a white frieze, and the cornice.
  for(const [z,d] of [[zF,.62],[zM,.44]])boxC(z===zF?white:wood,0,h+.24,z,len-.3,.48,d,0);
  boxC(white,0,h+.76,zF,len-.34,.54,.56,0);boxC(red,0,h+.50,zF+.32,len-.3,.05,.06,0);
  const tri=bays*2;for(let i=0;i<=tri;i++)for(const o of [-.13,0,.13])boxC(blue,-H+.45+(len-.9)*i/tri+o,h+.76,zF+.30,.10,.52,.07,.012);
  boxC(white,0,h+1.11,zF+.18,len+.3,.17,1.05,.02);
  // Ridge roof with cover tiles, on open rafters.
  const eF=front+.35,eB=back-.45,ridge=(eF+eB)/2,top=h+2.75,low=h+1.2;
  for(const [e,s] of [[eF,1],[eB,-1]]){
    const run=Math.hypot(e-ridge,top-low),a=Math.atan2(top-low,Math.abs(e-ridge));
    for(const b of [roof,wood])b.push().translate(0,(top+low)/2,(e+ridge)/2).rotateX(s*a);
    boxC(wood,0,-.06,0,len+.5,.05,run,0,[1.15,0,0,0]);
    boxC(roof,0,0,0,len+.6,.07,run,0,[.93,0,0,0]);
    const n=Math.round(len/.52);for(let i=0;i<=n;i++)boxC(roof,-H-.2+(len+.4)*i/n,.07,0,.19,.11,run,.03,[.92+.2*hash(i,s),0,0,0],{bottom:false});
    for(let i=0;i<=n/2;i++)boxC(wood,-H+(len)*i/(n/2),-.17,0,.12,.17,run,0,[.85,0,0,0]);
    for(const b of [roof,wood])b.pop();
  }
  boxC(roof,0,top+.08,ridge,len+.6,.16,.34,.04);
  for(const s of [-1,1])wall.quadP(...(s<0?[[-H,low-.2,eB+.4],[-H,low-.2,eF-.4],[-H,top-.12,ridge+.02],[-H,top-.12,ridge-.02]]:[[H,low-.2,eF-.4],[H,low-.2,eB+.4],[H,top-.12,ridge-.02],[H,top-.12,ridge+.02]]));
  boxC(wood,0,(h+top)/2+.2,zM,.2,.1,.1,0);
  for(const {key,color,b} of Object.values(paint)){
    const mesh=still(root,pigment(b.geometry(),color).applyMatrix4(place),portMaterial(key),'port-town:stoa-'+color.toString(16),{cast:true});
    mesh.userData.streetDetailMaxDist=1500;
  }
  const shaft=(o,color)=>{
    // The builder keeps the depth of the flutes in aux, which is no colour.
    const g=columnGeometry(o).geometry.clone();
    if(g.attributes.aux)g.attributes.aux.array.fill(0);
    return pigment(g,color);
  };
  const near=[],inner=[];
  for(let i=0;i<=bays;i++)near.push(at(...((p)=>[p[0],y0,p[1]])(square(u0+.45+gap*i,zF)),SQUARE.yaw));
  for(let i=1;i<bays;i+=2)inner.push(at(...((p)=>[p[0],y0,p[1]])(square(u0+len/bays*(i+1),zM)),SQUARE.yaw));
  root.add(scatter('port-town:stoa-doric',shaft({order:'doric',height:h,diameter:.72,detail:1},0xece4d2),portMaterial('marble'),near,{cast:true,max:1500}),
    scatter('port-town:stoa-ionic',shaft({order:'ionic',height:h,diameter:.52,detail:1},0xece4d2),portMaterial('marble'),inner,{cast:true,max:700}));
}

function furniture(root,ground){
  const all=avenueThings(),groups={};
  const lay=o=>at(o.x,ground(o.x,o.z)+.07,o.z,o.yaw);
  for(const o of all)(groups[o.kind]??=[]).push(o);
  const models={
    // Round well-head, worn by ropes, with a bucket and a trough.
    well(k){
      k.turn('stone',[[.42,.0],[.62,0],[.60,.10],[.52,.16],[.50,.62],[.60,.72],[.60,.80],[.43,.80],[.40,.70],[.40,.05]],'marble',[0,0,0],[0,0,0],28);
      k.turn('stone',[[0,.24],[.405,.24]].reverse(),0x22302f,[0,0,0],[0,0,0],20);
      for(const x of [-.86,.86]){k.rod('wood',[x,0,0],[x*.92,1.95,0],.055,'oak',8);k.box('stone',.34,.16,.34,'stone',[x,.08,0])}
      k.rod('wood',[-.95,1.93,0],[.95,1.93,0],.05,'pine',9);k.cord([[.06,1.95,.05],[.07,1.4,.06],[.05,1.05,.05]],.012);
      k.turn('wood',[[0,.80],[.12,.80],[.145,1.05],[.13,1.05],[.10,.83]],'oak',[.05,0,.05],[0,0,0],14);
      k.box('stone',1.0,.36,.46,'stone',[1.45,.18,.2]);k.box('stone',.82,.01,.30,0x2f4240,[1.45,.366,.2]);
      k.turn('clay',[[0,0],[.08,0],[.17,.2],[.16,.30],[.06,.38],[.06,.43],[.09,.45],[.04,.44]],'clay',[-1.25,0,.35],[0,0,0],20);
    },
    bench(k){k.box('stone',1.86,.13,.46,'marble',[0,.385,0]);for(const x of [-.66,.66])k.box('stone',.2,.36,.4,'marble',[x,.16,0])},
    herm(k){
      k.box('stone',.62,.16,.56,'stone',[0,.08,0]);k.box('stone',.30,1.22,.26,'marble',[0,.77,0]);k.box('stone',.46,.10,.12,'marble',[0,1.18,0]);
      k.cord([[-.21,1.20,.075],[-.10,1.10,.15],[.10,1.10,.15],[.21,1.20,.075]],.018,'green',12,5);
    },
  };
  // The heads of the herms are carved pieces, some of them struck and mended (small-places.js).
  for(const o of groups.herm??[])setHermHead(hermHead(o.x,o.z)??'mb-head-old',{x:o.x,y:ground(o.x,o.z)+.07+1.38,z:o.z,ry:o.yaw,scale:1.09});
  for(const [kind,model] of Object.entries(models)){
    if(!groups[kind])continue;
    const k=trays('street/'+kind);model(k);
    for(const m of spread('port-town:'+kind,k.done(),groups[kind].map(lay),{max:150,cast:true}))root.add(m);
  }
  const stalls=groups.stall??[],cloths=[0xe3d2ae,0xb5523c,0xd3a04c,0x5c7f8f,0xeee2c8,0x7f8c55].map(c=>new Color(c));
  // An awning of its own for each, over the goods.
  const poles=trays('street/awning'),sheet=trays('street/sheet');
  for(const x of [-1.15,1.15]){poles.rod('wood',[x,0,-.75],[x,2.05,-.75],.035,'oak');poles.rod('wood',[x,0,.95],[x,2.35,.95],.035,'oak');poles.rod('wood',[x,2.05,-.8],[x,2.36,1.02],.026,'pine')}
  poles.rod('wood',[-1.25,2.06,-.77],[1.25,2.06,-.77],.028,'pine');poles.rod('wood',[-1.25,2.37,.98],[1.25,2.37,.98],.028,'pine');
  stool(poles,1.0,-.55);
  const g=new PlaneGeometry(2.5,2.05,14,12);g.rotateX(-Math.PI/2);
  const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),t=(p.getZ(i)+1.025)/2.05;p.setXYZ(i,x,2.09+.32*t-.13*Math.sin(Math.PI*t)*(1-.3*Math.cos(5*x)),-.79+1.83*t+(t>.99?.05:0))}
  g.computeVertexNormals();sheet.add('cloth',g,0xffffff);
  for(const m of spread('port-town:awning',poles.done(),stalls.map(lay),{max:150,cast:true}))root.add(m);
  for(const m of spread('port-town:awning-cloth',sheet.done(),stalls.map(lay),{max:190,cast:true,colors:stalls.map((o,i)=>cloths[(i*5+2)%cloths.length])}))root.add(m);
  const goods=kitMaterial();
  for(const what of new Set(stalls.map(o=>o.goods)))root.add(scatter('port-town:goods-'+what,surfaced(tradeModel(what)),goods,stalls.filter(o=>o.goods===what).map(lay),{max:110,cast:true}));
}

// Hippias began to wall Mounichia about 511 (Ath. Pol. 19.2) and the hill had
// a garrison in 411 (Thuc. 8.92.5). No plan survives. Here a small enclosure in
// squared stone holds a guardhouse and a signal beacon.
function fort(root,ground){
  const {x,z,yaw,w,d}=FORT,C=Math.cos(yaw),S=Math.sin(yaw),walls=[],towers=[];
  const world=(u,v)=>[x+C*u+S*v,z-S*u+C*v];
  let top=-1e9;for(const u of [-w,0,w])for(const v of [-d,0,d])top=Math.max(top,ground(...world(u,v)));
  const y=top-.35;
  const run=(u0,v0,u1,v1,face)=>{const len=Math.hypot(u1-u0,v1-v0),n=Math.round(len/6);for(let i=0;i<n;i++){const t=(i+.5)/n,[a,b]=world(u0+(u1-u0)*t,v0+(v1-v0)*t);walls.push(at(a,y,b,yaw+face,{sx:len/n/6,sy:.62,sz:.86}))}};
  run(-w,-d,w,-d,Math.PI);run(-w,-d,-w,d,-Math.PI/2);run(w,-d,w,d,Math.PI/2);run(-w,d,-2.6,d,0);run(2.6,d,w,d,0);
  for(const [u,v,f] of [[-w,-d,Math.PI],[w,-d,Math.PI],[-w,d,0],[w,d,0],[-5.6,d,0],[5.6,d,0]]){const [a,b]=world(u,v);towers.push(at(a,y,b,yaw+f,{sx:.8,sy:.72,sz:.8}))}
  for(const m of spread('port:fort-wall',curtain(),walls,{cast:true}))root.add(m);
  for(const m of spread('port:fort-tower',tower(),towers,{cast:true}))root.add(m);
  // The guardhouse against the north wall, and the gate's lintel.
  const parts=kit(({wall,roof,timber,stone,earth})=>{
    const z0=-d+6.2;
    boxC(wall,0,1.6,z0,36,3.6,5.2,0,null,{bottom:false,top:false});
    for(const s of [-1,1]){roof.push().translate(0,3.95,z0+s*1.45).rotateX(s*.34);boxC(roof,0,0,0,36.8,.14,3.3,0);for(let i=0;i<60;i++)boxC(roof,-18+.61*i,.10,0,.17,.10,3.3,0,[.92+.16*hash(i,s),0,0,0]);roof.pop()}
    boxC(roof,0,4.5,z0,36.8,.14,.3,0);
    for(let i=0;i<6;i++){boxC(timber,-15+6*i,1.1,z0+2.62,1.1,2.2,.09,0,[.8,0,0,0]);boxC(timber,-12.3+6*i,2.2,z0+2.62,.55,.6,.08,0,[.6,0,0,0])}
    boxC(timber,0,3.75,d,5.6,.5,2.4,0);for(const s of [-1,1])for(let j=0;j<4;j++)boxC(timber,s*2.45,1.7,d-1.6-.52*j,.16,3.4,.5,0,[.85+.1*(j%2),0,0,0]);
    boxC(stone,14,1.0,6,3.2,2.0,3.2,.03);for(let j=0;j<4;j++)for(let i=0;i<4;i++){const q=j%2;boxC(timber,14+(q?0:(i-1.5)*.5),2.12+.2*j,6+(q?(i-1.5)*.5:0),q?2.2:.22,.18,q?.22:2.2,0,[.7,0,0,0])}
    boxC(earth,0,-.55,0,2*w,1.1,2*d,0,[1.02,0,0,0],{bottom:false});
  });
  for(const m of spread('port:fort-yard',parts,[at(x,y+.02,z,yaw)],{cast:true}))root.add(m);
}

// The links to the wharves and sheds cut across the grid. Beside them lies
// swept gravel, with kerb-high beds of thyme and rosemary against the walls.
function* verges(root,close,ground){
  const b=new MeshBuilder(),beds=[],seen=new Set(),g=1.4;
  for(const f of PORT_STREETS)if(/link|cross|avenue/.test(f.id))for(let k=1;k<f.pts.length;k++){
    const [i0,s0]=toGrid(...f.pts[k-1]),[i1,s1]=toGrid(...f.pts[k]),len=Math.hypot(i1-i0,s1-s0),r=f.width/2+12;
    for(let t=0;t<=len;t+=g){yield;for(let o=-r;o<=r;o+=g){
      const p=Math.floor((i0+(i1-i0)*t/len-(s1-s0)/len*o)/g),q=Math.floor((s0+(s1-s0)*t/len+(i1-i0)/len*o)/g),key=p*8192+q;
      if(seen.has(key))continue;
      seen.add(key);
      const [x,z]=grid((p+.5)*g,(q+.5)*g);
      if(!unclaimed(x,z,-.45))continue;
      const v=(a,c)=>{const [X,Z]=grid((p+a)*g,(q+c)*g);return [X,ground(X,Z)+.034,Z]};
      b.quadP(v(0,0),v(0,1),v(1,1),v(1,0),[.92+.07*Math.sin(x*.21+z*.17)+.05*hash(x,z),0,0,0]);
      // Thyme and lentisk gather at the foot of the walls; the middle is trodden.
      const wall=!unclaimed(x,z,1.7)&&Math.abs(o)>f.width/2+2.2;
      if(hash(x*3,z)<(wall?.42:.035)&&unclaimed(x,z,.3)&&Math.abs(o)>f.width/2+1.4)beds.push([x,z]);
    }}
  }
  yield;
  still(root,pigment(b.geometry(),0xbcae96),portMaterial('earth',.95),'port-town:verge',{max:900});
  yield;
  scrub(close,beds.map(([x,z],i)=>[x,z,.40+.28*hash(i,5)]),ground,'port-town:verge-herbs',190);
}

// Low evergreen scrub: thorny burnet, lentisk and thyme.
function bush(leaves,size){
  const b=new MeshBuilder();
  // A dark heart, so that no light shows through the middle.
  lathe(b,[[.80,0,.42],[.84,.18,.5],[.66,.42,.6],[.34,.57,.7],[0,.62,.75]],9,{});
  for(let i=0;i<leaves;i++){
    const a=i*2.39996,y=1-(i+.5)/leaves,r=Math.sqrt(1-y*y),k=.80+.26*hash(i,1),n=[r*Math.cos(a)*.7,.35+.65*y,r*Math.sin(a)*.7];
    const c=[r*Math.cos(a)*k,.06+.66*y*k,r*Math.sin(a)*k],w=size*(.7+.6*hash(i,2)),e=6.28*hash(i,3),f=1.5*(hash(i,4)-.5);
    const u=[Math.cos(e)*w,f*w,Math.sin(e)*w],v=[-Math.sin(e)*w*.45,.35*w,Math.cos(e)*w*.45],q=(m,o)=>b.v(c[0]+u[0]*m+v[0]*o,c[1]+u[1]*m+v[1]*o,c[2]+u[2]*m+v[2]*o,...n,[.72+.5*y+.3*hash(i,6),0,.6*hash(i,7),0]);
    b.q(q(-1,-.1),q(-.1,-1),q(1,.1),q(.1,1));
  }
  return pigment(b.geometry(),0xffffff);
}
function scrub(root,list,ground,name,max){
  const tone=[0x7d9158,0x8c9b5c,0x9ba36c,0x6f8854,0xa3a573].map(c=>new Color(c));
  const places=list.map(([x,z,s],i)=>at(x,ground(x,z)-.03,z,6.28*hash(i,8),{sx:s,sy:s*(.8+.4*hash(i,9)),sz:s*(.8+.4*hash(i,10))}));
  const colors=list.map((_,i)=>tone[(i*7)%5].clone().multiplyScalar(.85+.3*hash(i,11))),material=portMaterial('foliage-scrub',.95);
  root.add(scatter(name,bush(420,.085),material,places,{colors,tier:'near',reach:38,cast:true}),scatter(name+'-far',bush(46,.24),material,places,{colors,tier:'far',reach:38,max}));
}
// The way up from the hill road to the gate of the fort.
const climb=[[-6226.6,3440.5],[-6229,3470],[-6243,3512],[-6249,3548],[-6262,3575]];
const nearWay=(x,z)=>[[climb,2.4],[HILL_ROAD.pts,HILL_ROAD.width/2+1]].some(([pts,r])=>pts.slice(1).some((b,i)=>{
  const a=pts[i],u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v)));
  return Math.hypot(x-a[0]-t*u,z-a[1]-t*v)<r;
}));
function path(root,ground){
  const b=new MeshBuilder(),curve=new CatmullRomCurve3(climb.map(([x,z])=>new Vector3(x,0,z))).getSpacedPoints(110);
  const row=curve.map((p,i)=>{
    const a=curve[Math.max(0,i-1)],c=curve[Math.min(110,i+1)],l=Math.hypot(c.x-a.x,c.z-a.z),nx=-(c.z-a.z)/l,nz=(c.x-a.x)/l;
    return [-1,-.33,.33,1].map(o=>{const w=o*(1.45+.22*Math.sin(i*.7+o)),x=p.x+nx*w,z=p.z+nz*w;return [x,ground(x,z)+(Math.abs(o)<1?.05:-.03),z]});
  });
  for(let i=0;i<110;i++)for(let j=0;j<3;j++)b.quadP(row[i][j],row[i][j+1],row[i+1][j+1],row[i+1][j],[.92+.12*hash(i,j),0,0,0]);
  const g=b.geometry(),n=g.attributes.normal;
  let up=0;for(let i=0;i<n.count;i++)up+=n.getY(i);
  if(up<0){for(let i=0;i<n.count;i++)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));const k=g.index.array;for(let i=0;i<k.length;i+=3){const t=k[i];k[i]=k[i+1];k[i+1]=t}}
  still(root,pigment(g,0xbcae96),portMaterial('earth',.95),'port:fort-path',{max:500});
}
function hillside(root,ground){
  path(root,ground);
  const list=[];
  for(let n=0;n<5200&&list.length<2300;n++){
    const x=-6660+880*hash(n,3.1),z=3060+800*hash(n,8.3);
    if(!onHill(x,z)||nearWay(x,z))continue;
    // Thick in some places, open rock and grass in others.
    if(Math.sin(x*.031+1.7*Math.sin(z*.019))+Math.sin(z*.037+1.3*Math.sin(x*.023))<1.5*hash(n,5)-.85)continue;
    list.push([x,z,.7+1.35*hash(n,6)**2]);
  }
  // The crown itself: low cushions and weathered limestone round the fort.
  const stones=[];
  for(let n=0;n<2600;n++){
    const a=6.283*hash(n,21.7),r=30+165*Math.sqrt(hash(n,4.9)),x=FORT.x+r*Math.cos(a),z=FORT.z+r*Math.sin(a);
    if(!onHill(x,z)||inFort(x,z,2)||nearWay(x,z))continue;
    const patch=Math.sin(x*.11+1.4*Math.sin(z*.07))+Math.sin(z*.13+1.2*Math.sin(x*.09));
    if(n%3===0&&patch<.2)stones.push([x,z,.16+.62*hash(n,7)**3,n]);
    else if(patch>.35-1.1*hash(n,9))list.push([x,z,.38+.75*hash(n,11)**2]);
  }
  scrub(root,list,ground,'port:hill-scrub',900);
  const rock=new IcosahedronGeometry(1,2),p=rock.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.86+.12*Math.sin(3.1*x+2.3*z)+.10*Math.sin(4.7*y+2.9*x+1);
    p.setXYZ(i,x*k,y*k,z*k);
  }
  rock.computeVertexNormals();
  root.add(scatter('port:hill-rock',pigment(rock,0xffffff),portMaterial('fieldstone',.95),stones.map(([x,z,s,n])=>at(x,ground(x,z)+.08*s,z,6.28*hash(n,13),{sx:s*1.5,sy:s*(.45+.4*hash(n,14)),sz:s})),
    {colors:stones.map(([,,,n])=>new Color(0xc9c0a8).multiplyScalar(.8+.3*hash(n,15))),max:220}));
}

export function* portPlaces(root,close,ground){
  yield* verges(root,close,ground);yield;hillside(root,ground);yield;
  floor(root,ground);yield;stoa(root);yield;furniture(close,ground);yield;fort(root,ground);
}
