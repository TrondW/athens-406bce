// Surfaces for the painted small things: altars, shrines, stelai, stalls and
// gifts. Each part of a model says what it is made of, and one material then
// draws marble, limestone, timber, plaster, clay, bronze and cloth in a single
// draw. The grain comes from the city's own CC0 photographs, packed into one
// small texture array. Stain, wear and damp are computed.
import {fillBasket} from './basket-fill.js';
import {at as addressOf} from '../core/address.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';
import {atticStroke} from '../arch/attic-lettering.js';

export const MADE={marble:0,poros:1,rock:2,wood:3,plaster:4,clay:5,bronze:6,cloth:7,leaf:8,ash:9,gold:10,water:11,earth:12,paint:13,hair:14,coat:15,sales:16,names:17,laws:18};
// [photograph, metres it covers]; the layer order is used by the shader.
// Three pages of small text follow them, each `rows` of `columns` letters.
const columns=28,rows=32,advance=.88;
// Goods, slaves and prices as on the Attic Stelai (IG I3 421-430; Pritchett,
// Hesperia 22, 1953): what the poletai sold in 414. Some prices are lost.
const sales=`ΗΔΔΔΠ ΘΡΑΙΤΤΑ|ΗΗΔΔΔΔ ΣΥΡΟΣ|ΗΠ ΚΑΡ|ΗΗΔΔ ΘΡΑΙΤΤΑ|ΗΔΠ ΘΡΑΙΧΣ|       ΣΚΥΘΕΣ|       ΙΛΛΥΡΙΟΣ|       ΚΟΛΧΟΣ|       ΚΑΡ ΠΑΙΣ|       ΚΑΡΙΚΟΝ ΠΑΙΔΙΟΝ|       ΛΥΔΕ
ΚΕΦΑΛΑΙΟΝ ΣΥΝ ΕΠΟΝΙΟΙΣ|ΑΛΚΙΒΙΑΔΟ ΤΟ ΚΛΕΙΝΙΟ|ΣΚΑΜΒΟΝΙΔΟ ΣΚΕΥΕ ΤΑΔΕ|       ΚΛΙΝΕ|       ΚΛΙΝΑΙ ΜΙΛΕΣΙΟΥΡΓΕΣ|       ΤΡΑΠΕΖΑΙ|       ΧΑΜΕΥΝΑ|       ΠΡΟΣΚΕΦΑΛΑΙΑ|       ΘΡΟΝΟΣ
       ΟΙΝΟ ΑΜΦΟΡΕΣ|       ΠΙΘΟΙ ΕΝ ΑΓΡΟΙ|       ΜΕΔΙΜΝΟΙ ΠΥΡΟΝ|       ΚΡΙΘΟΝ|ΑΧΣΙΟΧΟ ΤΟ ΑΛΚΙΒΙΑΔΟ|ΣΚΑΜΒΟΝΙΔΟ ΧΟΡΙΟΝ|       ΟΙΚΙΑ ΚΑΙ ΚΕΠΟΣ|ΔΔΔ    ΒΟΕ ΕΡΓΑΤΑ|ΔΔΠ    ΣΜΕΝΕ ΜΕΛΙΤΤΟΝ|ΚΕΦΙΣΟΔΟΡΟ ΜΕΤΟΙΚΟ|ΕΜ ΠΕΙΡΑΙΕΙ|ΚΕΦΑΛΑΙΟΝ`.split(/[|\n]/);
// Everyday Attic men's names, not the list of one year.
const names=`ΦΙΛΟΝ|ΚΑΛΛΙΑΣ|ΔΕΜΕΤΡΙΟΣ|ΑΡΙΣΤΟΝ|ΝΙΚΙΑΣ|ΣΟΣΤΡΑΤΟΣ|ΛΥΣΙΑΣ|ΘΕΟΔΟΡΟΣ|ΚΤΕΣΙΑΣ|ΑΝΤΙΦΟΝ|ΚΕΦΙΣΟΔΟΡΟΣ|ΜΕΝΟΝ|ΤΙΜΟΚΡΑΤΕΣ|ΔΙΟΔΟΡΟΣ|ΠΟΛΥΣΤΡΑΤΟΣ|ΣΜΙΚΡΟΣ
ΕΥΘΥΜΑΧΟΣ|ΑΡΙΣΤΟΚΛΕΣ|ΔΟΡΟΘΕΟΣ|ΦΙΛΙΝΟΣ|ΕΠΙΤΕΛΕΣ|ΝΙΚΟΣΤΡΑΤΟΣ|ΘΡΑΣΥΒΟΛΟΣ|ΑΝΤΙΦΑΝΕΣ|ΚΑΛΛΙΚΛΕΣ|ΔΙΟΤΙΜΟΣ|ΣΤΡΑΤΟΝ|ΤΙΜΟΘΕΟΣ|ΛΥΣΙΜΑΧΟΣ|ΠΡΟΤΑΡΧΟΣ|ΗΙΕΡΟΝ|ΕΥΚΛΕΣ`.split(/[|\n]/);
// The law of Drakon as cut again in 409/8, letter under letter (IG I3 104).
const law='ΚΑΙΕΑΜΜΕΕΚΠΡΟΝΟΙΑΣΚΤΕΝΕΙΤΙΣΤΙΝΑΦΕΥΓΕΝΔΙΚΑΖΕΝΔΕΤΟΣΒΑΣΙΛΕΑΣΑΙΤΙΟΝΦΟΝΟΕΑΝΤΙΣΑΙΤΙΑΤΑΙΒΟΛΕΥΣΑΝΤΑΤΟΣΔΕΕΦΕΤΑΣΔΙΑΓΝΟΝΑΙΑΙΔΕΣΑΣΘΑΙΔΕΑΜΜΕΝΠΑΤΕΡΕΙΕΑΔΕΛΦΟΣΕΗΥΕΣΗΑΠΑΝΤΑΣΕΤΟΝΚΟΛΥΟΝΤΑΚΡΑΤΕΝ';
const laws=Array.from({length:rows},(_,r)=>law.repeat(8).slice(r*columns,(r+1)*columns));
function pageOf(text){
  const c=new OffscreenCanvas(SIZE,SIZE).getContext('2d',{willReadFrequently:true}),w=SIZE/columns,h=SIZE/rows;c.lineWidth=1.9;c.lineCap='round';c.beginPath();
  text.slice(0,rows).forEach((line,r)=>[...line].forEach((letter,i)=>{
    for(const path of (atticStroke(letter)??'').split(' '))for(let j=0;j<path.length;j+=2){
      const x=(i+.5+(path[j]-5)/8*.66)*w,y=(r+.5-(path[j+1]-5)/8*.68)*h;j?c.lineTo(x,y):c.moveTo(x,y);
    }
  }));
  c.stroke();return c.getImageData(0,0,SIZE,SIZE).data;
}
const plates=['marble_01','coast_sand_rocks_02','rock_boulder_dry','rough_wood','beige_wall_001','clay_plaster'],SIZE=512;

// What a colour of the older kits stands for, when a part does not say.
const known=[];
export function madeOf(colours,kind){for(const c of colours)known.push([c,MADE[kind]])}
madeOf([[.66,.63,.57],[.70,.69,.66],[.63,.60,.54],[.60,.57,.50],[.72,.70,.65]],'marble');
madeOf([[.52,.44,.31],[.40,.385,.35],[.27,.285,.29],[.60,.53,.40],[.46,.44,.40],[.50,.48,.43],[.42,.38,.31],[.42,.35,.25]],'poros');
madeOf([[.41,.325,.255],[.40,.265,.20]],'rock');
madeOf([[.20,.125,.066],[.37,.265,.155],[.115,.083,.055],[.27,.175,.078],[.20,.175,.075]],'wood');
madeOf([[.68,.64,.55],[.56,.47,.36]],'plaster');
madeOf([[.46,.20,.093],[.52,.36,.20]],'clay');
madeOf([[.30,.19,.07],[.055,.05,.047]],'bronze');
madeOf([[.56,.50,.38],[.42,.075,.06],[.50,.43,.31]],'cloth');
madeOf([[.085,.15,.05],[.095,.16,.055],[.13,.17,.05],[.14,.17,.06]],'leaf');
madeOf([[.30,.285,.265],[.024,.021,.019]],'ash');
madeOf([[.55,.36,.09]],'gold');
madeOf([[.05,.075,.07]],'water');
madeOf([[.30,.225,.145],[.46,.37,.25],[.40,.31,.20]],'earth');
madeOf([[.33,.065,.038],[.055,.12,.27],[.47,.29,.075],[.33,.07,.04],[.07,.13,.24]],'paint');
const remembered=new Map();
export function kindOf(c){
  const key=c.map(v=>Math.round(v*200)).join();if(remembered.has(key))return remembered.get(key);
  // Compare hue and depth, so a lighter or darker stone is still that stone.
  const l=Math.hypot(...c)||1;let best=9,kind=MADE.paint;
  for(const [q,k] of known){const m=Math.hypot(...q),d=Math.hypot(...q.map((v,i)=>v/m-c[i]/l))+.22*Math.abs(Math.log(m/l));if(d<best){best=d;kind=k}}
  if(best>.2)kind=MADE.paint;remembered.set(key,kind);return kind;
}

// A block with its arrises rubbed off. The faces keep their own normals, so
// the light runs round the narrow bevel instead of breaking at it.
function block(w,h,d,e){
  const p=[],n=[],half=[w/2,h/2,d/2],axes=[[1,0,0],[0,1,0],[0,0,1]];
  const at=(s,a)=>s.map((v,i)=>v*(half[i]-(i===a?0:e)));
  const tri=(A,B,C,a,b,c)=>{
    const u=A.map((v,i)=>B[i]-v),v=A.map((q,i)=>C[i]-q),x=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],m=axes[0].map((_,i)=>a[i]+b[i]+c[i]);
    if(x[0]*m[0]+x[1]*m[1]+x[2]*m[2]<0)[B,C,b,c]=[C,B,c,b];
    p.push(...A,...B,...C);n.push(...a,...b,...c);
  };
  const quad=(q,m)=>{tri(q[0],q[1],q[2],m[0],m[1],m[2]);tri(q[0],q[2],q[3],m[0],m[2],m[3])};
  for(let a=0;a<3;a++)for(const s of [-1,1]){
    const b=(a+1)%3,c=(a+2)%3,m=axes[a].map(v=>v*s),v=(i,j)=>{const q=[0,0,0];q[a]=s;q[b]=i;q[c]=j;return at(q,a)};
    quad([v(-1,-1),v(1,-1),v(1,1),v(-1,1)],[m,m,m,m]);
  }
  for(let a=0;a<3;a++){const b=(a+1)%3,c=(a+2)%3;for(const s of [-1,1])for(const t of [-1,1]){
    const v=(i,f)=>{const q=[0,0,0];q[a]=i;q[b]=s;q[c]=t;return at(q,f)},nb=axes[b].map(v=>v*s),nc=axes[c].map(v=>v*t);
    quad([v(-1,b),v(1,b),v(1,c),v(-1,c)],[nb,nb,nc,nc]);
  }}
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])tri(at([x,y,z],0),at([x,y,z],1),at([x,y,z],2),[x,0,0],[0,y,0],[0,0,z]);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));return g;
}

// Lay the grain in metres on each face. Timber runs along the longest side.
function chart(g,kind,rng,script){
  if(script)return chartScript(g,kind,script);
  const p=g.attributes.position,n=p.count,uv=new Float32Array(n*2),surf=new Float32Array(n*2),seed=rng.random(),ox=rng.range(0,9),oy=rng.range(0,9);
  g.computeBoundingBox();const s=g.boundingBox.getSize(new T.Vector3()).toArray(),long=kind===MADE.wood?s.indexOf(Math.max(...s)):-1,a=p.array;
  for(let i=0;i<n;i+=3){
    const q=i*3,ux=a[q+3]-a[q],uy=a[q+4]-a[q+1],uz=a[q+5]-a[q+2],vx=a[q+6]-a[q],vy=a[q+7]-a[q+1],vz=a[q+8]-a[q+2];
    const f=[Math.abs(uy*vz-uz*vy),Math.abs(uz*vx-ux*vz),Math.abs(ux*vy-uy*vx)];if(long>=0)f[long]*=.2;
    const m=f.indexOf(Math.max(...f));let u=m===0?2:0,v=m===1?2:1;if(long===u)[u,v]=[v,u];
    for(let j=0;j<3;j++){uv[2*(i+j)]=a[q+3*j+u]+ox;uv[2*(i+j)+1]=a[q+3*j+v]+oy;surf[2*(i+j)]=kind;surf[2*(i+j)+1]=seed}
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('surf',new T.BufferAttribute(surf,2));return g;
}

// Small text lies in even rows on a panel of its own, a hair before the stone.
// The panel keeps the tone and stains of the stone behind it.
function chartScript(g,kind,{pitch,host,first,wide,high,at}){
  const n=g.attributes.position.count,uv=new Float32Array(n*2),surf=new Float32Array(n*2);
  for(let i=0;i<n;i++){uv[2*i]=at.getX(i)*wide/(pitch*advance*columns);uv[2*i+1]=(first+(1-at.getY(i))*high/pitch)/rows;surf[2*i]=kind;surf[2*i+1]=(host?.kind??0)+(host?.seed??.5)*.98+.01}
  g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('surf',new T.BufferAttribute(surf,2));return g;
}

// The same tools as the older kit (src/world/small-kit.js), with one tone to
// a part, worn edges and a material for each colour.
export function kit(seed){
  const parts=[],rng=new RNG('kit/'+seed),pose=new T.Object3D(),grain=new RNG('grain/'+seed);let forced=null,script=null;
  function add(g,colour,[x=0,y=0,z=0]=[],[a=0,b=0,c=0]=[],scale=1,shade=.16){
    const out=g.index?g.toNonIndexed():g,kind=forced??kindOf(colour),at=out.attributes.uv;
    for(const name of Object.keys(out.attributes))if(name!=='position'&&name!=='normal')out.deleteAttribute(name);
    const v=script?script.host?.tone??1:1+(kind===MADE.marble?.55:1)*rng.range(-shade,shade);
    pose.scale.set(...(typeof scale==='number'?[scale,scale,scale]:scale));pose.position.set(0,0,0);pose.rotation.set(0,0,0);pose.updateMatrix();out.applyMatrix4(pose.matrix);
    chart(out,kind,grain,script&&{...script,at});out.userData={kind,tone:v,colour,seed:out.attributes.surf.getY(0)};
    pose.position.set(x,y,z);pose.rotation.set(a,b,c);pose.scale.setScalar(1);pose.updateMatrix();out.applyMatrix4(pose.matrix);
    const n=out.attributes.position.count,col=new Float32Array(n*3);
    for(let i=0;i<n;i++)for(let q=0;q<3;q++)col[3*i+q]=colour[q]*v;
    out.setAttribute('color',new T.BufferAttribute(col,3));parts.push(out);return out;
  }
  const box=(w,h,d,c,p,r)=>{const m=Math.min(w,h,d);return add(m<.045||m>50?new T.BoxGeometry(w,h,d):block(w,h,d,Math.min(.011,m*.13)),c,p,r)};
  const rod=(a,b,r,c,sides=6,end=r)=>{
    const p=new T.Vector3(...a),q=new T.Vector3(...b),l=p.distanceTo(q),g=new T.CylinderGeometry(end,r,l,Math.max(sides,r>.03?9:sides));
    const o=new T.Object3D();o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.clone().sub(p).normalize());
    add(g,c,p.add(q).multiplyScalar(.5).toArray(),[o.rotation.x,o.rotation.y,o.rotation.z]);
  };
  const cord=(pts,r,c,n=14,sides=5)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,sides),c);
  const turn=(profile,c,p,r,sides=14)=>add(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),Math.max(sides,profile.some(q=>q[0]>.12)?24:sides)),c,p,r);
  // Round things are smooth. Rough stones and lumps ask for detail 0 or 1.
  const ball=(r,c,p,s=[1,1,1],rot,detail=1)=>{const g=new T.IcosahedronGeometry(r,detail);
    if(detail>1||r<.06&&detail){const q=g.attributes.position,m=g.attributes.normal,v=new T.Vector3();for(let i=0;i<q.count;i++){v.fromBufferAttribute(q,i).normalize();m.setXYZ(i,v.x,v.y,v.z)}}
    return add(g,c,p,rot,s)};
  function basket(r,h,c,p,{flare=.16,fill,lump=.04}={}){
    const rows=Math.max(4,Math.round(h/.032));
    for(let i=0;i<rows;i++)add(new T.TorusGeometry(r*(1-flare+flare*i/(rows-1)),h/rows*.62,5,16),c,[p[0],p[1]+h*(i+.5)/rows,p[2]],[Math.PI/2,0,0],1,.2);
    add(new T.CylinderGeometry(r*.9,r*(1-flare),h*.7,14),c.map(v=>v*.45),[p[0],p[1]+h*.36,p[2]]);
    if(fill)fillBasket({add,ball},r,h,p,fill,lump);
  }
  // Parts made inside `f` are of this stuff, whatever their colour.
  const as=(kind,f)=>{const old=forced;forced=MADE[kind];try{return f()}finally{forced=old}};
  // Parts made inside `f` are panels of text: rows `pitch` apart on the part `host`.
  const text=(page,o,f)=>as(page,()=>{const old=script;script=o;try{return f()}finally{script=old}});
  return {rng,add,box,rod,cord,turn,ball,basket,as,text,done(){const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g}};
}

// Colours the older kits use beside those above: skins, food and glaze with a
// smooth face, straw and rope with a grain, and the clays of the potters.
const older=[
  ['hair',[[.205,.098,.044],[.30,.05,.036],[.62,.45,.34],[.36,.225,.17],[.36,.40,.42],[.20,.205,.20],[.68,.60,.50],[.70,.60,.41],[.33,.125,.045],[.16,.022,.045],[.016,.014,.014],[.05,.028,.016]]],
  ['wood',[[.41,.31,.17],[.52,.39,.17],[.30,.245,.11],[.36,.29,.14],[.30,.17,.085]]],
  ['clay',[[.50,.215,.09],[.31,.185,.105],[.17,.095,.055],[.21,.115,.066],[.085,.05,.036]]],
  ['earth',[[.17,.11,.066],[.27,.17,.10],[.24,.155,.092],[.36,.235,.135]]],
].flatMap(([kind,list])=>list.map(c=>[c,MADE[kind]]));
// One stuff for each hue of a model. Its faces differ only in how light they
// are, so the mean of a hue is the colour the maker gave, and no part is
// speckled with the stuff of its neighbours in the list.
function stuffs(c,n){
  const hues=new Map(),of=new Array(n/3);
  for(let i=0;i<n;i+=3){
    const q=i*3,l=Math.hypot(c[q],c[q+1],c[q+2])||1,key=Math.round(c[q]/l*160)*65536+Math.round(c[q+1]/l*160)*256+Math.round(c[q+2]/l*160);
    let h=hues.get(key);if(!h)hues.set(key,h={sum:[0,0,0],n:0});
    for(let j=0;j<3;j++)h.sum[j]+=c[q+j];h.n++;of[i/3]=h;
  }
  const list=[...older,...known];
  for(const h of hues.values()){
    const m=h.sum.map(v=>v/h.n),l=Math.hypot(...m)||1;let best=9;h.kind=MADE.paint;
    for(const [q,k] of list){const e=Math.hypot(...q),d=Math.hypot(...q.map((v,i)=>v/e-m[i]/l))+.22*Math.abs(Math.log(e/l));if(d<best){best=d;h.kind=k}}
    if(best>.2)h.kind=MADE.paint;
    if(m[1]>m[0]*1.04&&m[1]>m[2]*1.3)h.kind=MADE.leaf; // whatever is green grew
  }
  return of;
}

// The earth of a bed, written into the seed of its corners: the shader breaks it into crumbs.
export const HOED=50;
// Give a model from the older kit its stuffs, read back from its colours.
export function surfaced(g){
  if(g.attributes.surf)return g;
  const out=g.index?g.toNonIndexed():g,a=out.attributes.position.array,c=out.attributes.color.array,n=a.length/3,uv=new Float32Array(n*2),surf=new Float32Array(n*2),of=stuffs(c,n);
  for(let i=0;i<n;i+=3){
    const q=i*3,{kind}=of[i/3],ux=a[q+3]-a[q],uy=a[q+4]-a[q+1],uz=a[q+5]-a[q+2],vx=a[q+6]-a[q],vy=a[q+7]-a[q+1],vz=a[q+8]-a[q+2];
    const f=[Math.abs(uy*vz-uz*vy),Math.abs(uz*vx-ux*vz),Math.abs(ux*vy-uy*vx)],m=f.indexOf(Math.max(...f)),u=m===0?2:0,v=m===1?2:1;
    for(let j=0;j<3;j++){uv[2*(i+j)]=a[q+3*j+u];uv[2*(i+j)+1]=a[q+3*j+v];surf[2*(i+j)]=kind;surf[2*(i+j)+1]=.5}
  }
  out.setAttribute('uv',new T.BufferAttribute(uv,2));out.setAttribute('surf',new T.BufferAttribute(surf,2));
  for(const name of Object.keys(out.attributes))if(!['position','normal','color','uv','surf'].includes(name))out.deleteAttribute(name);
  return out;
}

// Six photographs in one array: brightness about its own mean, slope and
// roughness. Until they arrive the layers are plain, never missing.
let grains;
function grainArray(){
  if(grains)return grains;
  const layers=plates.length+3,data=new Uint8Array(SIZE*SIZE*4*layers);for(let i=0;i<data.length;i+=4){data[i]=data[i+1]=data[i+2]=128;data[i+3]=205}
  grains=new T.DataArrayTexture(data,SIZE,SIZE,layers);grains.wrapS=grains.wrapT=T.RepeatWrapping;grains.minFilter=T.LinearMipmapLinearFilter;grains.magFilter=T.LinearFilter;
  grains.generateMipmaps=true;grains.anisotropy=4;grains.needsUpdate=true;grains.name='kit-grains';
  if(typeof document==='undefined'||typeof OffscreenCanvas==='undefined')return grains;
  for(const [i,page] of [sales,names,laws].entries()){const d=pageOf(page),o=(plates.length+i)*SIZE*SIZE*4;for(let j=0;j<d.length;j+=4){data[o+j]=d[j+3];data[o+j+1]=data[o+j+2]=128}}
  const read=async url=>{const r=await fetch(url);if(!r.ok)throw Error(url);const b=await createImageBitmap(await r.blob(),{resizeWidth:SIZE,resizeHeight:SIZE,resizeQuality:'high',colorSpaceConversion:'none'});
    const x=new OffscreenCanvas(SIZE,SIZE).getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0);b.close();return x.getImageData(0,0,SIZE,SIZE).data};
  (async()=>{
    for(const [k,name] of plates.entries())try{
      const base='/external_assets/pbr-web/'+name+'/',[d,n,r]=await Promise.all([...['diff.webp','nor_gl.jpg','arm.jpg'].map(f=>read(addressOf(base+f)))]);
      let sum=0;for(let i=0;i<d.length;i+=4)sum+=d[i]*.3+d[i+1]*.59+d[i+2]*.11;const mean=sum/(d.length/4),o=k*SIZE*SIZE*4;
      for(let i=0;i<d.length;i+=4){data[o+i]=Math.min(255,128*(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/mean);data[o+i+1]=n[i];data[o+i+2]=n[i+1];data[o+i+3]=r[i+1]}
      await new Promise(f=>setTimeout(f,0));
    }catch(e){console.warn('grain',name,e.message)}
    grains.needsUpdate=true;
  })();
  return grains;
}

let material;
export function kitMaterial(){return material??=freshKit()}
/** The same surface anew, for whoever adds something of his own. A copy of the shared one would carry the city's lights twice. */
export function freshKit(){
  // Fetch the photographs now, not when the first piece comes into view.
  if(typeof document!=='undefined')grainArray();
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide,shadowSide:T.BackSide});
  m.name='kit-surface';m.userData.keepShader=true;
  m.customProgramCacheKey=()=>'kit-surface-10';
  m.onBeforeCompile=s=>{
    s.uniforms.ksGrain={value:grainArray()};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 surf;varying vec2 vKs,vKuv;varying vec3 vKp,vKn;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvKs=surf;vKuv=uv;vKp=position;vKn=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      precision highp sampler2DArray;uniform sampler2DArray ksGrain;varying vec2 vKs,vKuv;varying vec3 vKp,vKn;
      float kh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float kn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kh(i),kh(i+vec2(1,0)),f.x),mix(kh(i+vec2(0,1)),kh(i+vec2(1,1)),f.x),f.y);}
      // Rounded pebbles: slope, height and a number of its own for the one under a point.
      vec4 kPeb=vec4(0.);
      vec4 kPebbles(vec2 p){vec2 i=floor(p),f=fract(p);vec4 best=vec4(0.);
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=vec2(x,y);float h=kh(i+c+.5);vec2 o=c+.2+.6*vec2(h,fract(h*57.3))-f;
          float t=h*6.28,r=.30+.26*fract(h*91.7);vec2 e=vec2(cos(t)*o.x+sin(t)*o.y,(cos(t)*o.y-sin(t)*o.x)*1.45);float z=1.-dot(e,e)/(r*r);
          if(z>best.z)best=vec4(-o/r,z,h);}
        return best;}
      float kf(vec2 p){return .55*kn(p)+.29*kn(2.1*p+7.3)+.16*kn(4.3*p+1.7);}
      // Weathered limestone at arm's length, where the photograph has no more to say: hollows of a finger's breadth and sand. Height in metres.
      // Each layer lies askew to the last, or the squares of the noise would show.
      float kStone(vec2 p){p=mat2(.83,.56,-.56,.83)*p;float a=kn(p*19.);p=mat2(.76,.65,-.65,.76)*p+.31;a=.6*a+.4*kn(p*43.);p=mat2(.62,.78,-.78,.62)*p+.17;return .0036*a+.00050*kn(p*121.)+.00022*kn(p.yx*263.);}
      vec2 kFine=vec2(0.);`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      int kk=int(vKs.x+.5);vec2 kq=vKuv;float kSeed=vKs.y,kInk=0.;
      if(kk>=16){
        // The letters, cut and painted. Then the stone goes on as behind them.
        kInk=smoothstep(.12,.62,texture(ksGrain,vec3(kq,float(kk-10))).r);
        kk=int(kSeed);kSeed=(fract(kSeed)-.01)/.98;kq=vec2(vKp.x+vKp.z,vKp.y);
      }
      // layer, repeats a metre, contrast, relief
      vec4 kr=kk==0?vec4(0.,1.05,.75,.42):kk==1?vec4(1.,1.1,.42,.5):kk==2?vec4(2.,.62,.95,1.15):kk==3?vec4(3.,1.15,.95,.85):
        kk==4?vec4(4.,.8,.8,.6):kk==5?vec4(5.,1.9,.62,.4):kk==6||kk==10?vec4(5.,2.7,.45,.10):kk==12?vec4(5.,1.,.9,1.):kk==13||kk==15?vec4(4.,1.6,.6,.35):kk==9?vec4(2.,2.4,.8,.8):vec4(4.,1.4,.35,.2);
      float kfar=length(vViewPosition);
      // The bank of a stream carries its height over the water instead of a seed.
      // Hoed soil: a seed of HOED and more.
      bool kHoed=kk==12&&kSeed>40.;if(kHoed)kSeed=.37;
      float kShore=9.;if(kk==12&&kSeed>1.5){kShore=3.-kSeed;kSeed=.37;}
      vec4 ka=texture(ksGrain,vec3(kq*kr.y,kr.x)),kb=texture(ksGrain,vec3(kq.yx*kr.y*.27+kSeed,kr.x));
      float kl=ka.r*1.99*mix(1.,kb.r*1.99,.55);
      diffuseColor.rgb*=mix(1.,kl,kr.z*(kk==6||kk==10?.5:1.));
      vec3 kw=normalize(vKn);float up=kw.y,side=1.-smoothstep(.35,.75,abs(up));
      vec2 wall=vec2(abs(kw.x)>abs(kw.z)?vKp.z:vKp.x,vKp.y);
      float cloud=kf(vKp.xz*1.3+vKp.y*.9+kSeed*17.);
      float kRough=roughness,kMetal=0.;
      if(kk<=2||kk==4||kk==13||kk==15){
        // Rain runs down from the ledges, splashed earth climbs from the foot.
        float run=kf(vec2(wall.x*11.+kSeed*5.,wall.y*.5)),stain=side*smoothstep(.50,.80,run)*(.35+.65*smoothstep(.2,1.4,vKp.y));
        float foot=side*(1.-smoothstep(.02,.34+.34*(cloud-.3),vKp.y));
        float dust=smoothstep(.6,.95,up)*smoothstep(.40,.72,cloud);
        diffuseColor.rgb*=mix(vec3(1.),kk==0?vec3(.72,.66,.56):vec3(.66,.58,.48),kk==15?0.:.45*stain);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.180,.110),.50*foot);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.325,.225),.42*dust);
        diffuseColor.rgb*=.90+.22*cloud;
        if(kk==0){
          // Iron in the marble: a honey tone in clouds, and a few grey veins.
          diffuseColor.rgb*=mix(vec3(1.),vec3(1.0,.90,.74),.55*smoothstep(.40,.80,kf(kq*.9+kSeed*31.)));
          float v=abs(kn(kq*vec2(1.1,2.6)+2.2*kf(kq*1.7)+kSeed*9.)-.5);diffuseColor.rgb*=1.-.03*smoothstep(.35,.75,kn(kq*.8+kSeed*3.))*(1.-smoothstep(.0,.035,v));
          diffuseColor.rgb*=.88;
        }
        if(kk==2){
          float near=1.-smoothstep(2.2,7.,kfar);
          if(near>0.){
            float h=kStone(kq),e=.0018;vec2 bent=kq+.010*vec2(kn(kq*37.),kn(kq.yx*37.+5.));
            // Single pits, some wide and some no more than a pinhole, more of them on one side of a stone than on the other.
            vec4 wide=kPebbles(bent*27.+kSeed*9.),tiny=kPebbles(bent*83.+3.);float where=1.10-.75*smoothstep(.42,.80,kf(kq*7.+kSeed*31.));
            wide.z*=step(where-.06,wide.w)*(.4+.6*fract(wide.w*13.));tiny.z*=step(where-.10,tiny.w)*(.25+.75*fract(tiny.w*17.))*(1.-smoothstep(.9,3.2,kfar));
            kFine=near*(-vec2(kStone(kq+vec2(e,0.))-h,kStone(kq+vec2(0.,e))-h)/e-.42*wide.xy*smoothstep(0.,.6,wide.z)-.34*tiny.xy*smoothstep(0.,.6,tiny.z));
            // Dark in the pits, pale where it was rubbed, and rings of grey and ochre lichen on what sees the sky.
            diffuseColor.rgb*=(1.+near*(.13*(kn(mat2(.62,.78,-.78,.62)*kq*190.)-.5)+105.*(h-.0021)))*(1.-near*(.26*smoothstep(.0,1.,wide.z)+.26*smoothstep(.0,1.,tiny.z)));
            float ring=kf(kq*8.+kSeed*23.),moss=smoothstep(.57,.63,ring)*(1.-.55*smoothstep(.66,.74,ring))*(.35+.65*smoothstep(-.1,.7,up))*smoothstep(.30,.62,kn(kq*47.));
            diffuseColor.rgb=mix(diffuseColor.rgb,fract(kSeed*7.7)<.3?vec3(.36,.235,.075):vec3(.40,.405,.35),near*.50*moss);
          }
        }
        if(kk==1){float fade=1.-smoothstep(3.,9.,kfar);
          // Poros is full of small round holes, in swarms: each with a floor and a rim of its own, none a patch of paint.
          if(fade>0.){vec2 bent=kq+.004*vec2(kn(kq*61.),kn(kq.yx*61.+5.));float swarm=.94-.42*smoothstep(.35,.75,kn(kq*13.+kSeed*17.));
            vec4 hole=kPebbles(bent*78.+kSeed*9.),dot_=kPebbles(bent*171.+3.);hole.z*=step(swarm,hole.w)*(.45+.55*fract(hole.w*13.));dot_.z*=step(swarm-.05,dot_.w)*(1.-smoothstep(1.2,3.6,kfar));
            kFine=-fade*(.40*hole.xy*smoothstep(0.,.6,hole.z)+.24*dot_.xy*smoothstep(0.,.6,dot_.z));
            diffuseColor.rgb*=1.-fade*(.34*hole.z*hole.z*(3.-2.*hole.z)+.20*smoothstep(0.,1.,dot_.z));}
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.285,.22),.20*smoothstep(.48,.86,kf(vKp.xz*3.+vKp.yy*2.3+3.)));}
        if(kk==13){float chip=smoothstep(.70,.80,kf(kq*23.+kSeed*13.))*smoothstep(.40,.70,kf(kq*2.1+kSeed*5.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.54,.49,.40),.5*chip);}
        if(kk==15){float worn=smoothstep(.70,.82,kf(kq*31.+kSeed*13.))+.5*smoothstep(.66,.86,kf(kq*5.+3.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.54,.50,.42),.34*min(1.,worn));}
        kRough=kk==0?.50+.32*ka.a:.90;
      }else if(kk==3){
        float g=kf(vec2(kq.x*34.,kq.y*1.5)+kSeed*7.);diffuseColor.rgb*=.80+.42*g;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.12,1.04,.93),.26*cloud);kRough=.80;
      }else if(kk==5){diffuseColor.rgb*=.80+.42*cloud;kRough=.74;}
      else if(kk==6){float pat=smoothstep(.50,.80,kf(kq*7.+kSeed*11.));diffuseColor.rgb=mix(diffuseColor.rgb*1.02,vec3(.075,.105,.075),.42*pat);kMetal=.82*(1.-.5*pat);kRough=mix(.34,.62,pat)+.2*(ka.r-.5);}
      else if(kk==10){diffuseColor.rgb*=.85+.3*cloud;kMetal=.86;kRough=.32+.2*(ka.r-.3);}
      else if(kk==7){vec2 w=kq*230.;float near=1.-smoothstep(1.2,4.5,kfar),t=.5+.5*sin(w.x)*sin(w.y);diffuseColor.rgb*=(.80+.36*cloud)*mix(1.,.72+.5*t,near);kRough=.95;}
      else if(kk==8){diffuseColor.rgb*=.72+.6*cloud;kRough=.72;}
      else if(kk==9){diffuseColor.rgb*=.55+.95*kf(kq*21.);kRough=1.;}
      else if(kk==11){kRough=.08;diffuseColor.rgb*=.80+.40*kf(kq*5.+kSeed*9.);}
      else if(kk==12){diffuseColor.rgb*=.78+.44*cloud;kRough=1.;
        float crumb=kHoed?1.-smoothstep(8.,22.,kfar):0.;
        if(crumb>0.){
          // Clods and crumbs, with dark gaps between them.
          vec2 bent=vKp.xz+.040*vec2(kn(vKp.xz*15.),kn(vKp.zx*15.+9.))+.022*vec2(kn(vKp.xz*53.),kn(vKp.zx*53.+4.));
          kPeb=kPebbles(bent*13.);vec4 fine=kPebbles(bent*37.+17.);
          float gap=1.-smoothstep(0.,.34,max(kPeb.z,.85*fine.z));if(fine.z>kPeb.z)kPeb=fine;
          diffuseColor.rgb*=(1.-.44*crumb*gap)*mix(1.,.88+.18*fract(kPeb.w*7.3)+.16*(kn(vKp.xz*110.)-.5),crumb*smoothstep(.04,.36,kPeb.z));kPeb.z*=crumb;
        }
        if(kShore<8.){
          // Silt in fans, gravel washed together in drifts, and a dark wet strip at the water.
          float silt=kf(vKp.xz*vec2(3.1,2.7)+11.),drift=smoothstep(.36,.60,kf(vKp.xz*1.7+5.)+.16*(1.-smoothstep(.02,.17,kShore)));
          float near=1.-smoothstep(9.,24.,kfar);diffuseColor.rgb*=.70+.44*silt;
          if(near>0.){
            // The outlines are bent a little, so that no two stones are the same egg.
            vec2 bent=vKp.xz+.022*vec2(kn(vKp.xz*17.),kn(vKp.zx*17.+9.))+.007*vec2(kn(vKp.xz*61.),kn(vKp.zx*61.+4.));
            kPeb=kPebbles(bent*17.);vec4 big=kPebbles(bent*5.9+31.);
            float few=step(.76,big.w);if(few*big.z>.02)kPeb=big*vec4(1.,1.,few,1.);
            kPeb.z*=near*max(drift,step(.76,big.w)*step(.01,big.z)*.8);
            vec3 pale=mix(vec3(.15,.135,.11),vec3(.29,.255,.195),fract(kPeb.w*7.3));pale=mix(pale,vec3(.21,.145,.105),step(.88,fract(kPeb.w*3.7)));
            diffuseColor.rgb*=1.-.30*near*drift*(1.-smoothstep(0.,.25,kPeb.z));
            diffuseColor.rgb=mix(diffuseColor.rgb,pale*(.84+.32*kn(vKp.xz*47.)),smoothstep(.06,.42,kPeb.z)*.62);
          }
          float soak=1.-smoothstep(.05,.15,kShore+.09*(silt-.5));
          diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.385,.34),soak);kRough=mix(1.,.56,soak);
        }}
      else if(kk==14){kRough=.6;}
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.052,.030)*(.8+.4*cloud),kInk*(.62+.34*smoothstep(.25,.6,cloud)));`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(kRough,.06,1.);')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=kMetal;')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 e=-vViewPosition,q0=dFdx(e),q1=dFdy(e);vec2 s0=dFdx(kq),s1=dFdy(kq);
       vec3 c1=cross(q1,normal),c0=cross(normal,q0),t=c1*s0.x+c0*s1.x,b=c1*s0.y+c0*s1.y;float d=max(dot(t,t),dot(b,b)),k=d==0.?0.:inversesqrt(d);
       vec2 g=(ka.gb*2.-1.)*kr.w*(1.-smoothstep(14.,42.,kfar))+kFine;normal=normalize(normal+k*(t*g.x+b*g.y));
       if(kPeb.z>.05){vec3 lean=(viewMatrix*vec4(kPeb.x,0.,kPeb.y,0.)).xyz;normal=normalize(normal+.62*smoothstep(.05,.3,kPeb.z)*lean);}}`)
      // Water in a basin stands below its rim beside walls and trees: little of the
      // open sky of the light probe is mirrored in it.
      .replace('#include <opaque_fragment>','if(kk==11)outgoingLight-=.62*reflectedLight.indirectSpecular;\n#include <opaque_fragment>');
  };
  return m;
}
