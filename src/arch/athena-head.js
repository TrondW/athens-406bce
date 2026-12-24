// The head of the Athena Parthenos and all she wears on it, set on the body in
// cast-local metres (feet at y = 0, facing +Z, her left = +X).
// The face is that of the Lemnian Athena by the same master (see
// pipeline/parthenos_head.py); its use here is conjectural.
import {BufferAttribute,BufferGeometry,Matrix4,Vector3} from 'three';
import {MeshBuilder,surface,tube} from './geom.js';
import {addHelmet} from './athena-head-helmet.js';
import {turnVictory} from './athena-victory.js';
import {addAegis,addJewels,addLocks,chest,collar,onCollar,snake} from './athena-head-aegis.js';

const {PI,sin,cos,abs,sqrt,min,max,pow,hypot}=Math;
const ease=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
// The origin lies on the bridge of the nose, between the eyes. She looks out
// over the pool to the door, a little down to whoever stands there.
export const headFrame=new Matrix4().makeRotationY(.10).multiply(new Matrix4().makeRotationX(.075)).setPosition(.215,8.47,.79);

let face=null;
// PHF1: corners, faces; per corner x y z (1/3000 m, head frame), substance (0 gold, 1 ivory,
// up to 2 coloured ivory; hundredths) and the light that reaches it; then the faces.
export function readHead(bytes){
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(d.byteLength<12||d.getUint32(0)!==0x50484631)throw Error('Not a head');
  const n=d.getUint32(4,true),m=d.getUint32(8,true),p=new Float32Array(3*n),f=new Float32Array(2*n);
  if(d.byteLength<12+8*n+12*m)throw Error('Head cut short');
  for(let i=0,o=12;i<n;i++,o+=8){for(let k=0;k<3;k++)p[3*i+k]=d.getInt16(o+2*k,true)/3000;f[2*i]=d.getUint8(o+6)/100;f[2*i+1]=.06+.94*d.getUint8(o+7)/255}
  // The mouth of the marble slopes, for it was seen turned. To the front it lies level.
  for(let i=0;i<n;i++){const x=p[3*i],y=p[3*i+1],w=Math.exp(-(((y+.375)/.12)**2))*(1-ease(.13,.30,abs(x)))*ease(-.32,-.16,p[3*i+2]);p[3*i+1]=y+.094*x*w}
  const g=new BufferGeometry(),ix=new Uint32Array(3*m);for(let i=0,o=12+8*n;i<3*m;i++,o+=4)ix[i]=d.getUint32(o,true);
  // The scan is ragged where the lips end. There the marble is evened out, and
  // the red and the dark of the parting both run out before the corner.
  const near=new Map();for(let i=0;i<n;i++){const w=Math.exp(-(((abs(p[3*i])-.092)/.034)**2)-(((p[3*i+1]+.372)/.030)**2));if(p[3*i+2]>-.34&&w>.06)near.set(i,[w,new Set()])}
  for(let i=0;i<3*m;i+=3)for(let j=0;j<3;j++){const e=near.get(ix[i+j]);if(e){e[1].add(ix[i+(j+1)%3]);e[1].add(ix[i+(j+2)%3])}}
  for(let k=0;k<7;k++){const next=[];for(const [i,[w,s]] of near){const q=[0,0,0,0];for(const j of s){for(let c=0;c<3;c++)q[c]+=p[3*j+c]/s.size;q[3]+=f[2*j+1]/s.size}next.push([i,w*.8,q])}for(const [i,w,q] of next){for(let c=0;c<3;c++)p[3*i+c]+=(q[c]-p[3*i+c])*w;f[2*i+1]+=(q[3]-f[2*i+1])*w}}
  for(let i=0;i<n;i++)if(f[2*i]>.5){
    const x=abs(p[3*i]),y=p[3*i+1];
    if(f[2*i]>1)f[2*i]=1+(f[2*i]-1)*(1-ease(.070,.112,x));
    // The file holds light lifted to .3; ivory needs its hollows.
    let l=.10+.90*max(0,(f[2*i+1]-.342)/.658);
    if(p[3*i+2]>-.34&&abs(y+.372)<.05)l+=(max(l,.74)-l)*ease(.045,.095,x)*(1-ease(.030,.050,abs(y+.372)));
    f[2*i+1]=max(.085,l);
  }
  g.setAttribute('position',new BufferAttribute(p,3));g.setAttribute('finish',new BufferAttribute(f,2));g.setIndex(new BufferAttribute(ix,1));g.computeVertexNormals();
  return face=g;
}
export const headReady=()=>!!face;
export async function loadHead(){
  if(face)return;
  try{const r=await fetch(new URL('../../assets/sculpture/parthenos-head-face.bin',import.meta.url));if(r.ok)readHead(new Uint8Array(await r.arrayBuffer()))}
  catch(e){console.warn('The older head stays',e)}
}

// aux.x is what light reaches the place, aux.y what it is made of (see the ivory finish).
function finished(mb,matrix){
  const g=mb.geometry(),a=g.attributes.aux,f=new Float32Array(a.count*2);
  for(let i=0;i<a.count;i++){f[2*i]=a.getY(i);f[2*i+1]=a.getX(i)}
  g.setAttribute('finish',new BufferAttribute(f,2));g.deleteAttribute('aux');
  return matrix?g.applyMatrix4(matrix):g;
}
// Inlaid eyes: a white ball of ivory, a ring of dark stone round a grey-blue iris, a deep pupil.
// aux.y runs through the colours of the inlay: pupil .1, iris .3 to .5, white .72 to 1.
// The marble is not alike on both sides, so each eye has its own seat behind its lids.
export const eyes={r:.098,iris:.0430,pupil:.0155,seat:{'-1':[-.169,-.006,-.226,-.02],'1':[.178,-.014,-.207,-.03]}};
function addEyes(mb){
  for(const k of [-1,1]){
    const e=eyes;const [x,y,z,turn]=e.seat[k];mb.push().translate(x,y,z).rotateY(turn).rotateX(-.05);
    const part=(from,to,lift,tone,nu=32,nv=8)=>surface(mb,(u,v,out)=>{const a=u*2*PI,q=from+(to-from)*v,s=sin(q),c=cos(q);out[0]=sin(a)*s*(e.r+lift(v));out[1]=cos(a)*s*(e.r+lift(v));out[2]=c*(e.r+lift(v))},nu,nv,{closedU:true,aux:(u,v)=>[0,tone(v,cos(u*2*PI)),0,0]});
    const i=Math.asin(e.iris/e.r),p=Math.asin(e.pupil/e.r);
    part(i*.94,1.42,()=>0,(v,up)=>1-.20*ease(.25,1,v)-.10*max(0,up)*ease(0,.5,v),40,10);
    part(p*.9,i,v=>.0016*(1-v*v),v=>.52-.12*ease(.25,.62,v)-.20*ease(.70,.97,v)-.10*(1-ease(0,.18,v)),40,8);
    part(0,p,()=>.0019,()=>.10,24,3);
    mb.pop();
  }
}
// The ivory Medusa in the middle of the collar (Pausanias 1.24.7), in relief of her
// own: a broad round face, full cheeks, a flat nose, closed lids and short waves of
// hair, sunk into a gold setting. A calm type, as on the Strangford shield's better
// parts; its features and measures are conjectural.
const bell=(x,y,a,b)=>Math.exp(-((x/a)**2)-((y/b)**2));
function gorgon(X,Y){
  const ax=abs(X),r=hypot(X,Y),dome=.074*sqrt(max(0,1-pow(min(1,r),2.8)));
  const oval=hypot(X/.72,(Y+.17)/.76),skin=1-ease(.94,1.04,oval);
  const lid=.070+.055*((ax-.30)/.17)**2;                                   // the closed lids meet low, in a soft arc
  let h=.0125*bell(ax-.36,Y+.26,.24,.22)+.0060*bell(ax-.30,Y-.315+.35*(ax-.28)**2,.24,.055);
  h+=.0235*bell(X,0,.085+.06*ease(.12,-.14,Y),1)*ease(.30,-.10,Y)*(1-ease(-.13,-.225,Y))+.0125*bell(ax-.115,Y+.135,.060,.062);
  h+=-.0150*bell(ax-.30,Y-.135,.20,.135)+.0135*bell(ax-.30,Y-.120,.145,.080)-.0062*bell(ax-.30,Y-lid,.160,.017);
  h+=.0100*bell(X,Y+.375+.10*ax,.185,.036)+.0115*bell(X,Y+.475-.12*ax,.165,.044)-.0095*bell(X,Y+.420,.150,.0165)-.0050*bell(X,Y+.565,.17,.035);
  h+=.0130*bell(X,Y+.72,.20,.12);
  const a=Math.atan2(X,Y+.10),wave=sin(oval*30+2.2*sin(abs(a)*6.5)),part=bell(X,Y-.80,.030,.30);
  return dome+h*skin+(1-skin)*(.0135+.0075*wave-.012*part)-.0085*bell(oval-1,0,.055,1);
}
const MEDUSA={a:-.055,s:.60,rx:.158,ry:.172};
function addMedusa(mb,field){
  const M=MEDUSA,at=onCollar(field,M.a,M.s,.088,[0,0,0]),o=onCollar(field,M.a,M.s,0,[0,0,0]),n=[at[0]-o[0],at[1]-o[1],at[2]-o[2]],pitch=min(.46,Math.atan2(n[1],hypot(n[0],n[2])));
  mb.push().translate(...at).rotateY(Math.atan2(n[0],n[2])).rotateX(-pitch);
  surface(mb,(u,v,out)=>{const a=u*2*PI,q=.004+.996*v,X=sin(a)*q,Y=cos(a)*q;out[0]=X*M.rx;out[1]=Y*M.ry;out[2]=gorgon(X,Y)-.006},120,46,{closedU:true,aux:(u,v)=>{
    const a=u*2*PI,X=sin(a)*v,Y=cos(a)*v,d=.055;let m=0;for(let k=0;k<6;k++)m+=gorgon(X+d*sin(k*PI/3),Y+d*cos(k*PI/3))/6;
    return [min(.92,max(.12,.74-62*(m-gorgon(X,Y)))),1+.30*bell(X,Y+.42,.15,.06),0,0]}});
  // The setting: a collar of gold that goes down between the scales, and a beaded edge.
  surface(mb,(u,v,out)=>{const a=u*2*PI,w=v<.3?-.010+.030*v/.3:.020+.010*(v-.3)/.7,z=v<.3?.004+.018*sin(v/.3*PI/2):.022-.115*(v-.3)/.7;out[0]=sin(a)*(M.rx+w);out[1]=cos(a)*(M.ry+w);out[2]=z},96,9,{closedU:true,aux:(u,v)=>[v<.1?.35:.88-.45*ease(.4,1,v),0,0,0]});
  tube(mb,(t,out)=>{const a=t*2*PI;out[0]=sin(a)*(M.rx+.013);out[1]=cos(a)*(M.ry+.013);out[2]=.021},t=>.0052+.0040*abs(sin(t*PI*76)),304,5,{aux:t=>[.55+.40*abs(sin(t*PI*76)),0,0,0]});
  mb.pop();
  // A ring of gold snakes lies on the scales round her, two and two alike.
  const e=.02,A=onCollar(field,M.a+e,M.s,.05,[0,0,0]),B=onCollar(field,M.a,M.s+e,.05,[0,0,0]),c=onCollar(field,M.a,M.s,.05,[0,0,0]),la=hypot(A[0]-c[0],A[1]-c[1],A[2]-c[2])/e,ls=hypot(B[0]-c[0],B[1]-c[1],B[2]-c[2])/e;
  for(let k=0;k<12;k++){const a=(k+.5)/12*2*PI,d=a<PI?1:-1,big=1-.12*(k%2);
    snake(mb,field,(t,q)=>{const r=.150+.140*big*t,b=a+d*(.20*sin(t*5.4)-.06*t);q[0]=M.a+sin(b)*r*.98/la;q[1]=M.s-cos(b)*r*1.06/ls;q[2]=.052+.014*ease(.75,1,t)},.0135*big);
  }
}
export function headPieces(body){
  const worn=new MeshBuilder();addHelmet(worn);addEyes(worn);
  const laid=new MeshBuilder(),field=collar(chest(body));addAegis(laid,field,face?MEDUSA:null);addLocks(laid,field,headFrame);
  // Her neck goes on down under the collar.
  laid.push().apply(headFrame);
  // It takes up the girth of the scan (measured 12 to 16 cm under the jaw), starts
  // inside it and widens to the collar.
  const girth=[.229,.240,.264,.303,.318,.320,.310,.300,.295,.300,.305,.300,.276,.246,.226,.221],round=a=>{const x=a/(2*PI)*16,i=Math.floor(x),t=x-i,q=k=>girth[((i+k)%16+16)%16];return (q(-1)*(1-t)**3+q(0)*(4-6*t*t+3*t**3)+q(1)*(1+3*t+3*t*t-3*t**3)+q(2)*t**3)/6};
  surface(laid,(u,v,out)=>{const a=u*2*PI,y=-.64-.48*v,r=round(a)-.017*(1-ease(-.62,-.79,y))+.004*ease(-.70,-.80,y)+.15*pow(ease(-.72,-.94,y),1.2);out[0]=sin(a)*r;out[1]=y;out[2]=-.60+cos(a)*r},64,20,{closedU:true,flip:true,aux:(u,v)=>[.97-.50*ease(.42,.9,v),1,0,0]});
  laid.pop();
  const ring=(a,s,o)=>onCollar(field,a,-.045,.030,o);
  addJewels(laid,headFrame,{'-1':[-.343,-.205,-.535],'1':[.462,-.240,-.548]},ring);
  if(face)addMedusa(laid,field);
  const out=[finished(worn,headFrame),finished(laid)];
  if(face)out.unshift(face.clone().applyMatrix4(headFrame));
  return out;
}
// The older head leaves the body: what stands above the collar, but not the shoulders.
export function withoutHead(g){
  const p=g.attributes.position,f=g.attributes.finish,i=g.index.array,keep=[];
  for(let k=0;k<i.length;k+=3){
    let y=0,x=0,z=0;for(let j=0;j<3;j++){y+=p.getY(i[k+j])/3;x+=p.getX(i[k+j])/3;z+=p.getZ(i[k+j])/3}
    if(z>.78&&y>6.62&&y<7.30&&x>-.2&&x<.5&&f.getX(i[k])>.5)continue;      // the older Medusa
    if(x>-1&&(y>7.98||y>7.60&&hypot(x-.19,(z-.22)*.9)<.40||y>7.66&&f.getX(i[k])>.5))continue;
    keep.push(i[k],i[k+1],i[k+2]);
  }
  const out=g.clone();out.setIndex(keep);return turnVictory(out);
}
