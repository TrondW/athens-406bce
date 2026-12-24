// Cloth over a woman's head, cut once for the mean head of kin.js and carried
// to every other by folk.js (FOLK_DRIFT). Rings run outwards from an axis
// through the middle of the opening round the face, so the front edge is one
// clean line.
//
// kerchief: drawn tight and knotted at the nape, as working women wear it on
// red-figure vases. bag: the sakkos, full at the back. mantle: the himation
// drawn over the hair, as wives and mourners stand on gravestones and
// lekythoi. The names are attested, the exact cut is our reading of the pictures.
import * as T from 'three';

const smooth=T.MathUtils.smoothstep,clamp=T.MathUtils.clamp;
/** How far the skin stands from a point inside the skull, in every direction. */
export function skullField(K,C){
  const {a}=K,rows=46,cols=72,grid=new Float32Array(rows*cols),d=new T.Vector3();
  const dirs=[];for(let i=0;i<a.ref.length/3;i++){if(a.kind[i]===1)continue;d.set(a.ref[3*i]-C[0],a.ref[3*i+1]-C[1],a.ref[3*i+2]-C[2]);const r=d.length();dirs.push(d.x/r,d.y/r,d.z/r,r)}
  const all=Float64Array.from(dirs);
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const p=(i+.5)/rows*Math.PI,q=j/cols*2*Math.PI,x=Math.sin(p)*Math.sin(q),y=Math.cos(p),z=Math.sin(p)*Math.cos(q);let top=0,sum=0,most=-2,far=0;
    for(let n=0;n<all.length;n+=4){const r=all[n+3],c=all[n]*x+all[n+1]*y+all[n+2]*z;if(c>most){most=c;far=r}if(c>.972){const k=(c-.972)**2;top+=k*r;sum+=k}}
    grid[i*cols+j]=sum?Math.max(top/sum,most>.995?far:0):far;
  }
  return d=>{
    const y=clamp(Math.acos(clamp(d.y,-1,1))/Math.PI*rows-.5,0,rows-1.001),x=((Math.atan2(d.x,d.z)/(2*Math.PI)+1)%1)*cols,i=Math.floor(y),j=Math.floor(x),t=y-i,s=x-j,at=(i,j)=>grid[i*cols+j%cols];
    return (at(i,j)*(1-s)+at(i,j+1)*s)*(1-t)+(at(i+1,j)*(1-s)+at(i+1,j+1)*s)*t;
  };
}
/** eye: middle of the body's eyes at rest; joint: numbers of the joints; band: a border woven in. */
export function headcloth(skull,C,{kind,eye,joint,band=true}){
  const mantle=kind==='mantle',bag=kind==='bag',back=mantle?.030:bag?.012:.020;
  const axis=new T.Vector3(0,mantle?-.20:-.42,1).normalize(),sx=new T.Vector3(1,0,0),sy=axis.clone().cross(sx).negate();if(sy.y<0)sy.negate();
  // Angle of the edge from the axis: b is 0 at the crown and pi under the chin.
  const [top,side,low]=mantle?[1.36,1.60,2.36]:[1.30,1.80,2.24],start=b=>{const u=Math.cos(b);return side+((u>0?top+back*4:low)-side)*Math.abs(u)**1.6+.012*Math.sin(b*5+1)};
  const rows=mantle?46:36,cols=120,P=[],U=[],I=[],Bi=[],Bw=[],d=new T.Vector3(),O=C.map((v,k)=>v+eye[k]);
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const b=j/cols*2*Math.PI-Math.PI,s0=start(b),t=i/rows,a=s0+(Math.PI-s0)*t,s=Math.sin(a);
    d.copy(axis).multiplyScalar(Math.cos(a)).addScaledVector(sx,Math.sin(b)*s).addScaledVector(sy,Math.cos(b)*s);
    const deep=(mantle?.024:.017)*smooth(t,0,.16)+(mantle?.0050:.0065),nape=smooth(-d.z,.2,.9)*smooth(-d.y,-.35,.45);
    const folds=mantle?.0045*Math.sin(b*9+3*t+Math.sin(t*7))*smooth(t,.04,.3)+.003*Math.sin(b*21-t*5)*t:.0028*Math.sin(b*7+a*9+1.5*Math.sin(b*3))*smooth(t,.05,.4)+.0016*Math.sin(b*19-a*11)*smooth(t,.1,.5);
    let r=skull(d)+deep+folds+(bag?.034*smooth(-d.z,.25,.85)*smooth(d.y,-.75,-.1)*(1-smooth(d.y,.35,.95)):mantle?.018*smooth(-d.z,.3,.9):.010*nape);
    // The rolled edge.
    if(i===0)r-=.0045;if(i===1)r+=.0012;
    let x=O[0]+d.x*r,y=O[1]+d.y*r,z=O[2]+d.z*r,w=1;
    if(mantle&&d.y<-.08){
      // Below the ears it hangs, opens over the shoulders and lies on them.
      const ye=axis.y*Math.cos(s0)+sy.y*Math.cos(b)*Math.sin(s0),k=Math.min(1,(-.08-d.y)/Math.max(.12,-.08-ye))*smooth(-ye,.12,.42),e=smooth(k,0,.35),az0=Math.atan2(d.x,d.z),az=az0-Math.sign(az0)*.34*k*Math.min(1,(Math.PI-Math.abs(az0))/1.1),flat=Math.hypot(d.x,d.z)*r;
      const out=flat*(1-e)+e*(.104+.062*k**1.4+(.011*Math.sin(az*9+k*2)+.005*Math.sin(az*21))*k+.038*k*k*Math.abs(Math.sin(az))**1.5);
      x=O[0]+Math.sin(az)*out;z=O[2]+.004+Math.cos(az)*out*.95;y=O[1]-.08*r-.30*k+.050*k*k*Math.abs(Math.sin(az));w=1-smooth(k,.12,.62);
    }
    P.push(x,y,z);U.push(b*.12,(a-s0)*.105);Bi.push(joint.Head,joint.Spine2,0,0);Bw.push(w,1-w,0,0);
  }
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const o=i*(cols+1)+j;I.push(o,o+1,o+cols+1,o+1,o+cols+2,o+cols+1)}
  if(!mantle&&!bag){ // Knot and two short ends at the nape.
    const at=new T.Vector3(0,-.62,-.78).normalize(),r=skull(at)+.014,k=new T.Vector3(...O).addScaledVector(at,r);
    const lump=(ox,oy,oz,sx,sy,sz)=>{const s=new T.SphereGeometry(1,14,10),q=s.attributes.position,o=P.length/3;for(let i=0;i<q.count;i++){const a=q.getX(i),b=q.getY(i),c=q.getZ(i);P.push(k.x+ox+a*sx*(1+.12*Math.sin(b*9)),k.y+oy+b*sy,k.z+oz+c*sz);U.push(a*.02,.3+b*.03);Bi.push(joint.Head,0,0,0);Bw.push(1,0,0,0)}for(const i of s.index.array)I.push(o+i)};
    lump(0,0,-.004,.017,.012,.012);lump(.018,-.030,-.006,.013,.030,.004);lump(-.016,-.026,-.005,.012,.026,.004);
  }
  const g=new T.BufferGeometry(),n=P.length/3;g.setIndex(I);g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(U),2));g.computeVertexNormals();
  g.setAttribute('trim',new T.BufferAttribute(Float32Array.from({length:n},(_,i)=>band&&i<(cols+1)*(rows+1)&&Math.floor(i/(cols+1))<4?1:0),1));
  g.setAttribute('bi',new T.BufferAttribute(new Uint8Array(Bi),4));g.setAttribute('bw',new T.BufferAttribute(new Float32Array(Bw),4));return g;
}
/**
 * A band laid round the hair: over the front of the head, above the ears and down to the nape. stephane: an upright
 * gilt arch over the brow, as brides, goddesses and wives in their best wear it on vases of the later fifth century.
 */
export function headband(skull,C,{eye,joint,stephane=false}){
  const O=C.map((v,k)=>v+eye[k]),cols=stephane?64:96,rows=stephane?5:4,P=[],U=[],I=[],d=new T.Vector3(),reach=stephane?1.38:Math.PI;
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const az=(j/cols*2-1)*reach,t=i/rows,e=(stephane?16+41*Math.cos(az):9.5+50.5*Math.cos(az))*Math.PI/180;
    // A ribbon is a flat strip with rounded edges; the stephane leans back a little and is highest in the middle.
    const high=stephane?.006+.027*Math.cos(az/reach*Math.PI/2)**1.3:.0135,up=(t-.5)*high,k=stephane?0:up/.10;
    d.set(Math.sin(az)*Math.cos(e+k),Math.sin(e+k),Math.cos(az)*Math.cos(e+k));
    // Its edges press into the hair, so that no sky shows below them.
    const r=skull(d)+(stephane?.0040+.0070*Math.min(1,t*4):.0052+(Math.cos(az)>0?.0056:.0076)*Math.sin((.12+.76*t)*Math.PI)**.45+.0005*Math.sin(az*23));
    P.push(O[0]+d.x*r,O[1]+d.y*r+(stephane?t*high*.95:0),O[2]+d.z*r-(stephane?t*high*.22:0));U.push(az*.10,t*high);
  }
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const o=i*(cols+1)+j;I.push(o,o+1,o+cols+1,o+1,o+cols+2,o+cols+1)}
  const g=new T.BufferGeometry(),n=P.length/3;g.setIndex(I);g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(U),2));g.computeVertexNormals();
  g.setAttribute('trim',new T.BufferAttribute(new Float32Array(n),1));
  g.setAttribute('bi',new T.BufferAttribute(Uint8Array.from({length:4*n},(_,i)=>i%4?0:joint.Head),4));g.setAttribute('bw',new T.BufferAttribute(Float32Array.from({length:4*n},(_,i)=>i%4?0:1),4));return g;
}
