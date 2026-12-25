// Painted sprays for the grown trees and shrubs in trees.js. Each species has a
// 2 × 2 atlas of one twig, with every leaf cut out, shaded from base to tip and
// veined. The twig starts at the middle of the lower edge and grows upwards.
// Leaf outlines follow the living species; the arrangement is drawn from a seed.
import * as T from 'three';
import {RNG} from '../core/rng.js';
import {paintBlade,vineShoot} from './leaf-blades.js';
import {LEAF_SPREAD} from './leaf-size.js';
import {climbSprays,orchardSpray,treeForms} from './tree-forms.js';

const TAU=Math.PI*2,hex=h=>[h>>16&255,h>>8&255,h&255];
const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const css=(c,k=1)=>`rgb(${c.map(v=>Math.max(0,Math.min(255,Math.round(v*k)))).join()})`;

// Outlines in leaf lengths: stalk at 0,0 and tip at 0,1.
export function blade(c,s,len,w){
  const {form,lobes=5,cut=.5,teeth=0}=s;
  c.beginPath();
  if(form==='palm'){
    // Lobes fan out from the head of the stalk.
    c.moveTo(0,0);
    for(let i=0;i<lobes;i++){
      const t=(i/(lobes-1)-.5)*2,a=t*(s.fan??1.75),r=len*(1-.42*t*t),n=t+1/(lobes-1),v=len*cut*(1-.3*n*n);
      const half=.21*(s.broad??1);
      c.lineTo(Math.sin(a-half)*r*.72,Math.cos(a-half)*r*.72);
      c.lineTo(Math.sin(a)*r,Math.cos(a)*r);
      c.lineTo(Math.sin(a+half)*r*.72,Math.cos(a+half)*r*.72);
      if(i<lobes-1)c.lineTo(Math.sin(n*(s.fan??1.75))*v,Math.cos(n*(s.fan??1.75))*v);
    }
  }else{
    const n=teeth||10,peak=s.peak??.42,at=t=>w*len*Math.pow(Math.sin(Math.PI*Math.pow(t,Math.log(.5)/Math.log(peak))),s.blunt?.62:.9);
    c.moveTo(0,0);
    for(let i=1;i<=n;i++){const t=i/n;if(teeth)c.lineTo(at((i-.5)/n)*1.10,len*(i-.62)/n);c.lineTo(at(t),len*t)}
    for(let i=n-1;i>=0;i--){const t=i/n;c.lineTo(-at(t),len*t);if(teeth)c.lineTo(-at((i+.5)/n)*1.10,len*(i+.38)/n)}
  }
  c.closePath();
}

function leaf(c,rng,s,x,y,angle,len,light){
  const w=(s.width??.24)*rng.range(.82,1.15),under=rng.chance(s.under??.12);
  const base=under&&s.back?hex(s.back):blend(hex(rng.pick(s.leaf)),hex(s.fresh??s.leaf.at(-1)),rng.range(0,.35)*light);
  const dry=rng.chance(s.dry??.05)?blend(base,hex(0xa58a45),rng.range(.35,.85)):base;
  c.save();c.translate(x,y);c.rotate(angle);
  // A leaf seen at a slant is narrower.
  const slant=rng.range(s.form==='palm'?.62:.7,1);c.scale(slant,-1);
  blade(c,s,len,w);
  const g=c.createLinearGradient(-w*len,0,w*len,len*.4);
  const k=.60+.46*light;
  g.addColorStop(0,css(dry,k*.86));g.addColorStop(.49,css(dry,k));g.addColorStop(.51,css(dry,k*1.13));g.addColorStop(1,css(dry,k*1.02));
  c.fillStyle=g;c.fill();
  c.strokeStyle=css(blend(dry,[222,226,170],.42),k*1.02);c.lineWidth=Math.max(.7,len*.018);
  c.beginPath();
  if(s.form==='palm'){
    const n=s.lobes??5;
    for(let i=0;i<n;i++){const t=(i/(n-1)-.5)*2,a=t*(s.fan??1.75),r=len*(1-.42*t*t)*.86;c.moveTo(0,0);c.lineTo(Math.sin(a)*r,Math.cos(a)*r)}
  }else{
    c.moveTo(0,0);c.lineTo(0,len*.93);
    if(len>26)for(let i=1;i<5;i++)for(const q of [-1,1]){const t=i/6;c.moveTo(0,len*t);c.lineTo(q*w*len*.72,len*(t+.17))}
  }
  c.stroke();
  c.restore();
}

function fruit(c,rng,s,x,y,r){
  if(s.bunch){
    // A bunch of grapes hangs from its stalk, broad at the shoulder.
    const col=rng.pick(s.colours);
    for(let j=0;j<8;j++)for(let i=0,n=Math.max(1,5-Math.abs(j-2)*.8|0);i<n;i++)fruit(c,rng,{colours:[col]},x+(i-(n-1)/2+rng.range(-.15,.15))*r*1.7,y+j*r*1.55,r*rng.range(.92,1.1));
    return;
  }
  const col=hex(rng.pick(s.colours));
  const g=c.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r*1.1);
  g.addColorStop(0,css(blend(col,[255,246,214],.42)));g.addColorStop(.45,css(col));g.addColorStop(1,css(col,.52));
  c.fillStyle=g;c.beginPath();c.ellipse(x,y,r,r*(s.tall??1),0,0,TAU);c.fill();
  if(s.crown){c.fillStyle=css(col,.7);c.beginPath();c.moveTo(x-r*.35,y+r*.9);c.lineTo(x-r*.3,y+r*1.5);c.lineTo(x,y+r*1.15);c.lineTo(x+r*.3,y+r*1.5);c.lineTo(x+r*.35,y+r*.9);c.fill()}
}

// Open flowers seen from in front: rose, honeysuckle, caper and mallow.
function bloom(c,rng,s,x,y,r,f){
  const petal=(a,d,w,l,k)=>{c.save();c.translate(x,y);c.rotate(a);const g=c.createLinearGradient(0,0,0,-r*(d+l));g.addColorStop(0,css(f,k*.68));g.addColorStop(1,css(f,k));c.fillStyle=g;c.beginPath();c.ellipse(0,-r*d,r*w,r*l,0,0,TAU);c.fill();c.restore()};
  const turn=rng.range(0,TAU);
  if(s.trumpet){for(let i=0;i<7;i++){const a=turn+i*TAU/7;petal(a,.62,.13,.55,rng.range(.88,1.05))}return}
  if(s.double){
    for(const [n,d,w,k] of [[6,.60,.46,.92],[5,.40,.38,1],[4,.22,.28,1.08]])for(let i=0;i<n;i++)petal(turn+i*TAU/n+d*3,d,w,w*.92,k*rng.range(.93,1.05));
  }else for(let i=0;i<(s.stamens?4:5);i++)petal(turn+i*TAU/(s.stamens?4:5),.52,.48,.50,rng.range(.92,1.05));
  if(s.stamens)for(let i=0;i<22;i++){const a=rng.range(0,TAU),l=r*rng.range(.5,1.05);c.strokeStyle=css(hex(s.stamens));c.lineWidth=Math.max(1,r*.06);c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()}
  c.fillStyle=css(hex(s.eye??0xe2bc5e));c.beginPath();c.arc(x,y,r*.16,0,TAU);c.fill();
}

// One twig in a square of side S with its foot at the lower centre.
function spray(c,S,s,rng){
  const wood=css(hex(s.twig??0x6b5a40));
  c.lineCap='round';c.lineJoin='round';
  const tips=[];
  const twig=(x,y,a,len,width,depth)=>{
    const n=9,bend=rng.range(-.35,.35)+(s.droop??0)*Math.sign(Math.sin(a)||1);
    const pts=[[x,y,a]];
    for(let i=1;i<=n;i++){const b=a+bend*(i/n);x+=Math.sin(b)*len/n;y-=Math.cos(b)*len/n;pts.push([x,y,b])}
    c.strokeStyle=wood;c.lineWidth=width;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(const p of pts)c.lineTo(p[0],p[1]);c.stroke();
    tips.push(pts);
    if(depth)for(let i=0;i<(s.side??4);i++){
      const p=pts[2+Math.floor(i*(n-2)/(s.side??4))],q=i%2?1:-1;
      twig(p[0],p[1],p[2]+q*rng.range(.55,1.05)*(s.open??1),len*rng.range(.42,.66),width*.6,depth-1);
    }
  };
  twig(S*.5,S*.985,rng.range(-.12,.12),S*(s.reach??.60),S*.012,1);
  if(s.form==='needle'){
    // Needles stand in open tufts: a star of bundles at the tip, a few pairs
    // behind it, lit from above. From below one sees them against the sky, and
    // a dense brush runs together there into a lobed leaf. So each ray is a
    // narrow bundle, its length many times the gap beside it, and the twig
    // between two tufts stays bare.
    for(let pass=0;pass<2;pass++)for(const pts of tips){
      const last=pts.length-1;
      for(const back of [.54,.36,.18,0]){
        const [x,y,a]=pts[Math.round(last*(1-back))],n=back?s.far?4:2:5;
        for(let i=0;i<n;i++){
          const fan=back?(i%2?1:-1)*rng.range(.62,1.0):(i/(n-1)-.5)*2.5+rng.range(-.10,.10);
          const reach=rng.range(.80,1)*(1-.16*Math.abs(fan)),shade=.62+.42*pass+rng.range(-.12,.14),col=rng.chance(.04)?hex(0x9a7c46):hex(rng.pick(s.leaf));
          for(let k=0;k<(s.count??3);k++){
            const o=k/((s.count??3)-1)-.5,b=a+fan+.075*o+rng.range(-.012,.012),len=S*s.len*1.06*reach*(1-.10*Math.abs(o))*rng.range(.94,1);
            c.strokeStyle=css(col,shade*(1+.16*o));c.lineWidth=S*(s.far?.021:.0062);
            c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.sin(b)*len*.55,y-Math.cos(b)*len*.55,x+Math.sin(b+.05)*len,y-Math.cos(b+.05)*len+S*.004);c.stroke();
          }
        }
      }
    }
    return;
  }
  const spots=[];
  for(const pts of tips){
    const n=s.count;
    for(let i=0;i<n;i++){
      const t=(i+.6)/n,q=t*(pts.length-1),k=Math.min(pts.length-2,Math.floor(q)),f=q-k,A=pts[k],B=pts[k+1];
      const x=A[0]+(B[0]-A[0])*f,y=A[1]+(B[1]-A[1])*f,side=i%2?1:-1;
      if(s.opposite)for(const e of [-1,1])spots.push([x,y,A[2]+e*rng.range(.5,1.1)]);
      else spots.push([x,y,i===n-1?A[2]:A[2]+side*rng.range(.55,1.25)]);
    }
  }
  for(let i=spots.length-1;i>0;i--){const j=rng.int(0,i);[spots[i],spots[j]]=[spots[j],spots[i]]}
  spots.forEach(([x,y,a],i)=>{
    const light=i/spots.length,len=S*s.len*rng.range(...LEAF_SPREAD);
    // The stalk holds the blade off the twig, and gravity turns it down.
    const stalk=len*(s.stalk??.12),b=a+(s.hang??0)*Math.sign(Math.sin(a)||1);
    const u=x+Math.sin(a)*stalk,v=y-Math.cos(a)*stalk;
    if(stalk>3){c.strokeStyle=css(hex(s.leaf[1]),.8);c.lineWidth=Math.max(1,S*.004);c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
    leaf(c,rng,s,u,v,b,len,light);
    if(s.fruit&&rng.chance(s.fruit.chance))fruit(c,rng,s.fruit,x+rng.range(-.03,.03)*S,y+S*.03,S*s.fruit.size*rng.range(.8,1.1));
    if(s.flower&&light>.6&&rng.chance(s.flower.chance)){
      const r=S*s.flower.size,f=hex(s.flower.colours?rng.pick(s.flower.colours):s.flower.colour);
      if(s.flower.double||s.flower.trumpet||s.flower.stamens||s.flower.eye)return bloom(c,rng,s.flower,u,v,r,f);
      for(let k=0;k<5;k++){c.fillStyle=css(f,rng.range(.86,1));c.beginPath();c.ellipse(u+Math.cos(k*TAU/5)*r*.62,v+Math.sin(k*TAU/5)*r*.62,r*.52,r*.4,k*TAU/5,0,TAU);c.fill()}
      c.fillStyle='#d9b75a';c.beginPath();c.arc(u,v,r*.24,0,TAU);c.fill();
    }
  });
}

// One thin olive shoot with a few side shoots. Leaves sit in pairs, each pair
// turned a quarter from the last, so half of them are seen nearly edge-on.
function lanceShoot(c,S,s,rng){
  const wood=hex(s.twig),drops=[];
  const lance=(x,y,a,len,w,col,k)=>{
    c.save();c.translate(x,y);c.rotate(a);c.scale(1,-1);
    const g=c.createLinearGradient(-w,0,w,0);g.addColorStop(0,css(col,k*.80));g.addColorStop(.47,css(col,k*.98));g.addColorStop(.53,css(col,k*1.16));g.addColorStop(1,css(col,k*1.02));
    c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(w*1.25,len*.24,w*1.15,len*.66,0,len);c.bezierCurveTo(-w*1.15,len*.66,-w*1.25,len*.24,0,0);c.fill();
    c.strokeStyle=css(blend(col,[226,228,190],.35),k);c.lineWidth=Math.max(.7,w*.18);c.beginPath();c.moveTo(0,0);c.lineTo(0,len*.95);c.stroke();c.restore();
  };
  const shoot=(x,y,a,len,pairs,width,bend)=>{
    const n=24,pts=[[x,y,a]];
    for(let i=1;i<=n;i++){a+=bend/n;x+=Math.sin(a)*len/n;y-=Math.cos(a)*len/n;pts.push([x,y,a])}
    c.strokeStyle=css(wood);c.lineCap='round';
    for(let i=1;i<=n;i++){c.lineWidth=Math.max(1,width*(1-.7*i/n));c.beginPath();c.moveTo(pts[i-1][0],pts[i-1][1]);c.lineTo(pts[i][0],pts[i][1]);c.stroke()}
    const turn=rng.range(0,3.14);
    for(let k=0;k<pairs;k++){
      const f=.07+.93*(k+.5)/pairs,[u,v,b]=pts[Math.round(f*n)],open=Math.abs(Math.cos(turn+k*Math.PI/2+.35*rng.range(-1,1)));
      for(const q of [-1,1]){
        if(rng.chance(.05))continue;
        const back=rng.chance(.30),col=back?hex(s.back):hex(rng.pick(s.leaf)),l=S*s.len*rng.range(.72,1.06)*(1-.30*f*f)*(.74+.26*open);
        lance(u,v,b+q*(.20+.62*open)*rng.range(.75,1.2),l,S*s.width*rng.range(.85,1.15)*(.5+.5*open),col,rng.range(.80,1.14)*(back?1.08:1));
      }
      if(f<.72&&rng.chance(.055))drops.push([u,v,b]);
    }
    return pts;
  };
  const main=shoot(S*.5,S*.985,rng.range(-.10,.10),S*.86,s.pairs,S*.011,rng.range(-.30,.30));
  for(let i=0;i<4;i++){const [x,y,a]=main[3+4*i],q=i%2?1:-1;shoot(x,y,a+q*rng.range(.48,.80),S*rng.range(.30,.44)*(1-.09*i),Math.round(s.pairs*.42),S*.006,-q*rng.range(-.1,.4))}
  for(const [x,y] of drops)fruit(c,rng,{colours:s.fruit,tall:1.4},x+rng.range(-.012,.012)*S,y+S*.024,S*.0125*rng.range(.85,1.1));
}

// The vine is painted leaf by leaf from the shoot that the close models follow.
function vineSpray(c,S,s,rng,k,kind){
  const {twigs,leaves}=vineShoot(k,kind);c.lineCap='round';c.strokeStyle=css(hex(s.twig));
  for(const {pts,w} of twigs){c.lineWidth=w*S;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x*S,(1-y)*S):c.moveTo(x*S,(1-y)*S));c.stroke()}
  for(const q of leaves){c.strokeStyle=css(hex(0x8a7a48));c.lineWidth=S*.005;c.beginPath();c.moveTo(q.from[0]*S,(1-q.from[1])*S);c.lineTo(q.x*S,(1-q.y)*S);c.stroke();
    c.save();c.translate(q.x*S,(1-q.y)*S);c.rotate(q.turn);c.scale(q.slant,1);paintBlade(c,q.name,q.len*S,rng,{light:q.light});c.restore();
    if(s.fruit&&rng.chance(s.fruit.chance))fruit(c,rng,s.fruit,q.from[0]*S,(1-q.from[1]+.03)*S,S*s.fruit.size)}
}

const made=new Map();
/** `far` paints needles as whole brushes: single ones thin out to nothing in the
 * small copies of the picture, and the crown of a distant pine fell apart (B255).
 * The larger size is for trees. The climbers pass 512 and have their own sprays. */
export function leafAtlas(kind,size=1024,far=false){
  const key=kind+size+far;
  if(made.has(key))return made.get(key);
  const px=1024,s=size===512?climbSprays[kind]:(far?{...treeForms[kind].spray,far}:treeForms[kind]?.spray??orchardSpray),mid=hex(s.leaf[s.leaf.length>>1]);
  // Without a page, or with one that cannot paint, a leaf has only its mean colour.
  let map;const cv=typeof document==='undefined'?null:document.createElement('canvas'),c=cv?.getContext?.('2d',{willReadFrequently:true});
  if(!c)map=new T.DataTexture(new Uint8Array([...mid,255]),1,1);
  else{
    cv.width=cv.height=px;const S=px/2;
    for(let k=0;k<4;k++){
      c.save();c.beginPath();c.rect((k%2)*S+3,(k>>1)*S+3,S-6,S-6);c.clip();c.translate((k%2)*S,(k>>1)*S);
      const rng=new RNG(`leaf-atlas/${kind}/${k}`);
      if(k===3&&s.wood){
        c.fillStyle=css(hex(s.wood));c.fillRect(0,0,S,S);
        for(let i=0;i<260;i++){c.strokeStyle=css(hex(s.wood),rng.range(.55,1.35));c.lineWidth=rng.range(1,3);const x=rng.range(0,S),y=rng.range(0,S);c.beginPath();c.moveTo(x,y);c.lineTo(x+rng.range(-5,5),y+rng.range(20,70));c.stroke()}
      }else if((kind==='vine'||kind==='ivy')&&size===512)vineSpray(c,S,s,rng,k,kind);
      else if(s.form==='lance')lanceShoot(c,S,s,rng);
      else spray(c,S,s,rng);
      c.restore();
    }
    const {data}=c.getImageData(0,0,px,px);
    // Give the clear pixels the leaf's own colour so no dark rim appears
    // in the distance.
    for(let i=0;i<data.length;i+=4)if(data[i+3]<10){data[i]=mid[0]*.8;data[i+1]=mid[1]*.8;data[i+2]=mid[2]*.8}
    map=new T.DataTexture(new Uint8Array(data.buffer),px,px);
    map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=8;
  }
  map.colorSpace=T.SRGBColorSpace;map.name='spray · '+kind;map.needsUpdate=true;
  made.set(key,map);
  return map;
}
