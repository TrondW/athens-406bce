// Single leaves for plants seen from less than a metre: grape, cowpea, bottle
// gourd and snake melon. One painted sheet holds every blade with its veins, a
// second holds their relief, and each leaf is a small curved surface that lets
// the sun through (finish 'leaf'). Everything one plant is made of shares the
// sheet: stems and fruit sample its plain corner and keep their vertex colours.
//
// Outlines and venation follow the living species. Leaf units: the petiole
// joins at 0,0 and the tip of a leaf lies near 0,1.
import * as T from 'three';
import {LEAF_SPREAD} from './leaf-size.js';
import {RNG} from '../core/rng.js';
import {declareFinish} from '../materials/finish.js';
import {species} from './species.js';
import {grows} from './year.js';

const V=T.Vector3,TAU=2*Math.PI,hex=h=>[h>>16&255,h>>8&255,h&255],mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),css=(c,a=1)=>`rgba(${c.map(v=>Math.max(0,Math.min(255,Math.round(v)))).join()},${a})`;
const COLS=4,ROWS=2,LEFT=-.75,LOW=-.42,SPAN=1.5;

// Lobes as [bearing from the tip, length, breadth].
const palmate=(lobes,teeth,cut,seed)=>{
  const r=new RNG('blade/'+seed),shift=lobes.map(()=>[r.range(-.07,.07),r.range(.93,1.06)]),all=lobes.flatMap(([a,l,w],i)=>a?[[a+shift[i][0],l*shift[i][1],w],[-a+shift[i][0]*.6,l*(2-shift[i][1]),w]]:[[shift[i][0]*.4,l,w]]);
  const reach=a=>Math.pow(all.reduce((s,[b,l,w])=>s+Math.pow(l*Math.exp(-(((a-b)/w)**2)*.62),5),0),.2);
  const line=[[0,0]];
  for(let i=0;i<=220;i++){const a=(i/220-.5)*5.5,k=i/220*teeth,t=k%1,d=reach(a)*(1+cut*(t<.62?t/.62:(1-t)/.38)*(.7+.6*Math.abs(Math.sin(Math.floor(k)*2.3)))-cut*.5);line.push([Math.sin(a)*d,Math.cos(a)*d])}
  const veins=[];
  for(const [a,l] of all){
    const bend=.10*Math.sin(a*1.7),at=t=>{const b=a+bend*t*t,d=reach(a)*.95*t;return [Math.sin(b)*d,Math.cos(b)*d]};
    veins.push({w:1-.25*Math.abs(a)/2.6,p:[0,.25,.5,.75,1].map(at)});
    for(let k=0;k<5;k++)for(const s of [-1,1]){
      const t=.24+.15*k+(s>0?.05:0),[x,y]=at(t),b=a+s*.78,len=l*.40*(1-t)+.05;
      veins.push({w:.42,p:[0,.5,1].map(e=>{const c=b-s*.35*e;return [x+Math.sin(c)*len*e,y+Math.cos(c)*len*e]})});
    }
  }
  return {line,veins};
};
const pinnate=(left,right)=>{
  const half=(t,w)=>w*Math.pow(Math.sin(Math.PI*Math.pow(t,.62)),.86)*(1+.10*Math.exp(-(((t-.2)/.1)**2))),line=[],veins=[{w:1,p:[0,.3,.6,.96].map(t=>[.012*Math.sin(5*t),t])}];
  for(let i=0;i<=70;i++)line.push([half(i/70,right),i/70]);for(let i=69;i>0;i--)line.push([-half(i/70,left),i/70]);
  for(let k=0;k<6;k++)for(const s of [-1,1]){const t=.05+.135*k+(s>0?.03:0),w=s>0?right:left,e=Math.min(.97,t+.20-.012*k);veins.push({w:k?.5:.68,p:[[0,t],[s*half(t+.08,w)*.55,t+.075],[s*half(e,w)*.93,e]]})}
  return {line,veins};
};
const vine=species.vine,bean=species.phaselos,gourd=species.gourd,melon=species.cucumber;
const IVY=[[0,1,.40],[1.02,.74,.42],[2.05,.50,.44]];
const VINE=[[0,1,.56],[.98,.87,.56],[1.92,.68,.52],[2.5,.50,.38]],GOURD=[[0,.88,.74],[1.0,.80,.66],[1.95,.72,.6],[2.55,.56,.38]],MELON=[[0,.82,.62],[1.02,.72,.5],[1.95,.60,.46],[2.55,.46,.36]];
export const blades={
  vine:  {cell:0,shape:()=>palmate(VINE,46,.10,'vine'),leaf:hex(vine.leaf[2]).map(v=>v*.80),edge:hex(vine.leaf[4]).map(v=>v*.84),vein:[196,208,132],pucker:1},
  vineB: {cell:1,shape:()=>palmate(VINE.map(([a,l,w])=>[a*.97,l*(a?1.04:.97),w*1.1]),40,.09,'vine b'),leaf:hex(vine.leaf[3]).map(v=>v*.82),edge:hex(0x97903e),vein:[206,206,136],pucker:1},
  bean:  {cell:2,shape:()=>pinnate(.33,.34),leaf:hex(bean.leaf[1]),edge:hex(bean.leaf[2]),vein:[166,190,112],pucker:.45},
  beanB: {cell:3,shape:()=>pinnate(.27,.40),leaf:hex(bean.leaf[0]),edge:hex(bean.leaf[2]),vein:[160,184,108],pucker:.45},
  gourd: {cell:4,shape:()=>palmate(GOURD,28,.03,'gourd'),leaf:hex(gourd.leaf[1]),edge:hex(gourd.leaf[2]),vein:[186,204,140],pucker:.75},
  gourdB:{cell:5,shape:()=>palmate(GOURD.map(([a,l,w])=>[a*1.03,l*(a?.98:1.03),w*.92]),24,.035,'gourd b'),leaf:hex(gourd.leaf[2]),edge:hex(0x9aa04c),vein:[190,204,138],pucker:.75},
  // Painted into the ivy spray only, so it needs no cell of the sheet.
  ivy:   {shape:()=>palmate(IVY,0,0,'ivy'),leaf:hex(species.ivy.leaf[2]),edge:hex(species.ivy.leaf[3]),vein:[148,172,120],pucker:.5},
  melon: {cell:6,shape:()=>palmate(MELON,34,.06,'melon'),leaf:hex(melon.leaf[1]),edge:hex(melon.leaf[2]),vein:[176,196,128],pucker:.8},
};
const PLAIN=7;
const cellUV=(cell,x,y)=>[((cell%COLS)+(x-LEFT)/SPAN)/COLS,((cell/COLS|0)+(LOW+SPAN-y)/SPAN)/ROWS];
const trace=(c,pts,close)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath()};

/** Paint one blade, its foot at 0,0, `s` pixels to a leaf length. `relief` draws its height instead. */
export function paintBlade(c,name,s,rng,{relief=false,light=1}={}){
  const b=blades[name],{line,veins}=b.made??=b.shape(),q=p=>p.map(([x,y])=>[x*s,-y*s]);
  c.save();c.lineCap=c.lineJoin='round';trace(c,q(line),true);
  if(relief){c.fillStyle='rgb(128,128,128)';c.fill()}
  else{const g=c.createRadialGradient(0,-.1*s,0,0,-.2*s,s);g.addColorStop(0,css(mix(b.leaf,b.edge,.35).map(v=>v*light)));g.addColorStop(.35,css(b.leaf.map(v=>v*light)));g.addColorStop(1,css(mix(b.leaf,b.edge,.75).map(v=>v*light)));c.fillStyle=g;c.fill()}
  c.save();c.clip();
  // The blade swells between its veins.
  const n=s>60?420:0;
  for(let i=0;i<n;i++){
    const a=rng.range(0,TAU),d=Math.sqrt(rng.random())*s,x=Math.sin(a)*d*.72,y=-(.3*s+Math.cos(a)*d*.66),r=s*rng.range(.012,.05),up=rng.chance(.6);
    c.fillStyle=relief?`rgba(${up?255:0},${up?255:0},${up?255:0},${.05*b.pucker})`:css(up?mix(b.leaf,[214,222,130],.5):b.leaf.map(v=>v*.5),.07);c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  for(const {w,p} of veins){
    const pts=q(p);
    for(const [k,a] of [[.060,.10],[.038,.14],[.020,.20]]){c.strokeStyle=relief?`rgba(0,0,0,${a*b.pucker*.9})`:css(b.leaf.map(v=>v*.52),a*.75);c.lineWidth=k*w*s;trace(c,pts);c.stroke()}
    c.strokeStyle=relief?`rgba(255,255,255,${.35*w})`:css(b.vein,.42+.40*w);
    // Each vein thins toward the margin.
    for(let i=1;i<pts.length;i++){c.lineWidth=Math.max(.6,s*.0135*w*(1-.7*(i-1)/(pts.length-1)));trace(c,pts.slice(i-1,i+1));c.stroke()}
  }
  c.restore();
  if(!relief&&s>60){c.strokeStyle=css(mix(b.edge,[150,130,70],.4),.5);c.lineWidth=s*.012;trace(c,q(line),true);c.stroke()}
  c.restore();
}
function sheet(S,relief){
  const cv=document.createElement('canvas');cv.width=S*COLS;cv.height=S*ROWS;
  const c=cv.getContext('2d',{willReadFrequently:true});
  for(const [name,b] of Object.entries(blades))if(b.cell!==undefined){
    c.save();c.beginPath();c.rect(b.cell%COLS*S+2,(b.cell/COLS|0)*S+2,S-4,S-4);c.clip();
    c.translate((b.cell%COLS-LEFT/SPAN)*S,((b.cell/COLS|0)+(LOW+SPAN)/SPAN)*S);
    paintBlade(c,name,S/SPAN,new RNG('blade paint/'+name),{relief});c.restore();
  }
  c.fillStyle=relief?'rgb(128,128,128)':'#fff';c.fillRect((PLAIN%COLS)*S,S,S,S);
  return c.getImageData(0,0,cv.width,cv.height);
}
let maps;
function bladeMaps(){
  if(maps)return maps;
  if(typeof document==='undefined'){const map=new T.DataTexture(new Uint8Array([...hex(vine.leaf[2]),255]),1,1);map.needsUpdate=true;return maps={map}}
  const finish=(data,w,h,name)=>{const t=new T.DataTexture(data,w,h);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.name=name;t.needsUpdate=true;return t};
  const paint=sheet(512,false),d=paint.data;
  // Clear pixels take the colour of their own leaf, so no dark rim appears far off.
  for(const b of Object.values(blades))if(b.cell!==undefined){const k=mix(b.leaf,b.edge,.5);for(let y=0;y<512;y++)for(let x=0;x<512;x++){const i=4*(((b.cell/COLS|0)*512+y)*paint.width+b.cell%COLS*512+x);if(d[i+3]<12){d[i]=k[0];d[i+1]=k[1];d[i+2]=k[2]}}}
  const map=finish(new Uint8Array(d.buffer),paint.width,paint.height,'leaf blades');map.colorSpace=T.SRGBColorSpace;
  const high=sheet(256,true),w=high.width,h=high.height,e=new Uint8Array(4*w*h),at=(x,y)=>{const i=4*(Math.min(h-1,Math.max(0,y))*w+Math.min(w-1,Math.max(0,x)));return high.data[i+3]>200?high.data[i]:128};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=(at(x-1,y)-at(x+1,y))/52,v=(at(x,y-1)-at(x,y+1))/52,k=1/Math.hypot(u,v,1),i=4*(y*w+x);e[i]=127.5+127.5*u*k;e[i+1]=127.5+127.5*v*k;e[i+2]=127.5+127.5*k;e[i+3]=255}
  return maps={map,normalMap:finish(e,w,h,'leaf blade relief')};
}
let made;
/** The one material of all plants built here: vertex colours over the leaf sheet. */
export function bladeMaterial(){
  if(made)return made;
  made=new T.MeshStandardMaterial({...bladeMaps(),alphaTest:.45,side:T.DoubleSide,roughness:.74,vertexColors:true});
  made.name='blade-fol-0';return grows(declareFinish(made,{kind:'leaf'}),'beds');
}

const PARTS=[['position',3],['normal',3],['color',3],['uv',2],['aCanopy',3]];
/** Gathers leaves, thin stalks and any vertex-coloured geometry into one mesh. */
export function bladeBuilder(){
  const data=Object.fromEntries(PARTS.map(([k])=>[k,[]])),index=[],S=new V(),N=new V(),A=new V(),p=new V(),n=new V(),count=()=>data.position.length/3;
  return {
    // `axis` runs to the tip, `face` is where the upper side looks. `droop` bends
    // the tip down, `cup` rolls the margins up (or down below zero).
    leaf(name,at,axis,face,size,{fine=true,plain=false,bare=false,droop=.25,cup=.18,fold=.12,wave=.04,turn=0,mirror=1,color=[1,1,1],canopy=[.9,1,.5]}={}){
      const {cell}=blades[name],slim=name.startsWith('bean'),nx=fine?4:bare?1:2,ny=fine?5:plain?1:3,wide=slim?.44:.74,low=slim?-.01:-.40,first=count();
      A.copy(axis).normalize();S.crossVectors(A,face).normalize();N.crossVectors(S,A).normalize();
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
        const x=(i/nx*2-1)*wide,y=low+(1.04-low)*j/ny,m=Math.abs(x),k=Math.sin(9*y+7*x+turn);
        const z=-droop*y*Math.abs(y)+cup*x*x+fold*m+wave*k,dx=2*cup*x+fold*Math.sign(x)+7*wave*Math.cos(9*y+7*x+turn),dy=-2*droop*Math.abs(y)+9*wave*Math.cos(9*y+7*x+turn);
        p.copy(at).addScaledVector(S,x*size).addScaledVector(A,y*size*(1-.16*Math.abs(droop)*Math.max(0,y))).addScaledVector(N,z*size);
        n.copy(N).addScaledVector(S,-dx).addScaledVector(A,-dy).normalize();
        data.position.push(p.x,p.y,p.z);data.normal.push(n.x,n.y,n.z);data.color.push(...color);data.uv.push(...cellUV(cell,x*mirror,y));data.aCanopy.push(...canopy);
        if(i&&j){const c=first+j*(nx+1)+i;index.push(c-nx-2,c-nx-1,c-1,c-nx-1,c,c-1)}
      }
    },
    stalk(a,b,r,color,canopy=[.8,1,.5],blades=2){
      p.copy(b).sub(a).normalize();S.crossVectors(p,Math.abs(p.y)>.9?new V(1,0,0):new V(0,1,0)).normalize();N.crossVectors(S,p);
      for(const w of blades>1?[S,N]:[S]){const k=count();for(const [q,s] of [[a,-1],[a,1],[b,-.7],[b,.7]]){data.position.push(q.x+w.x*r*s,q.y+w.y*r*s,q.z+w.z*r*s);const o=w===S?N:S;data.normal.push(o.x,o.y,o.z);data.color.push(...color);data.uv.push(...cellUV(PLAIN,0,.3));data.aCanopy.push(...canopy)}index.push(k,k+1,k+2,k+2,k+1,k+3)}
    },
    add(g){
      const k=count(),q=g.attributes,m=q.position.count;
      for(const name of ['position','normal','color'])for(let i=0;i<3*m;i++)data[name].push(q[name].array[i]);
      for(let i=0;i<m;i++){data.uv.push(...cellUV(PLAIN,0,.3));data.aCanopy.push(.92,1,.5)}
      if(g.index)for(const i of g.index.array)index.push(k+i);else for(let i=0;i<m;i++)index.push(k+i);
    },
    done(name=''){
      const g=new T.BufferGeometry();g.name=name;for(const [k,s] of PARTS)g.setAttribute(k,new T.Float32BufferAttribute(data[k],s));
      g.setIndex(index);g.computeBoundingBox();g.computeBoundingSphere();return g;
    },
  };
}

/** One leafy shoot of the vine (or ivy) in a square of side 1, foot below the middle: the
 *  sprays of leaf-atlas.js are painted from it and the close vines built from it. */
export function vineShoot(k,kind='vine'){
  const ivy=kind==='ivy',r=new RNG(kind+' shoot/'+k),twigs=[],leaves=[];
  const twig=(x,y,a,len,w,n,side)=>{
    const pts=[[x,y]],bend=r.range(-.4,.4);let b=a;
    for(let i=1;i<=6;i++){b=a+bend*i/6;x+=Math.sin(b)*len/6;y+=Math.cos(b)*len/6;pts.push([x,y,b])}
    twigs.push({pts,w});
    for(let i=0;i<n;i++){
      const t=(i+.8)/n,f=Math.min(5.999,t*6),j=f|0,e=f-j,A=pts[j],B=pts[j+1],s=(i+side)%2?1:-1,tip=i===n-1,turn=(tip?0:s*r.range(.7,1.25))+B[2],stalk=r.range(.035,.075),X=A[0]+(B[0]-A[0])*e,Y=A[1]+(B[1]-A[1])*e;
      leaves.push({from:[X,Y],x:X+Math.sin(turn)*stalk,y:Y+Math.cos(turn)*stalk,turn:turn+r.range(-.35,.35),len:(tip?.070:.092)*(ivy?1.02:1)*r.range(...LEAF_SPREAD),light:r.range(.78,1.10),name:ivy?'ivy':r.chance(.22)?'vineB':'vine',slant:r.range(.68,1),lift:r.range(-.16,.20),tilt:r.range(-.5,.5)});
    }
  };
  twig(.5,.02,r.range(-.12,.12),.62,.012,ivy?13:12,0);
  const main=twigs[0].pts;for(const [i,s] of [[1,-1],[2,1],[3,-1],[4,1]])twig(main[i][0],main[i][1],main[i][2]+s*r.range(.7,1.0),r.range(.26,.36),.007,6,s>0?1:0);
  return {twigs,leaves};
}
