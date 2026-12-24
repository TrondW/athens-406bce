// A plain software renderer for looking at baked figures without a browser.
import {readFileSync,writeFileSync} from 'node:fs';import {PNG} from 'pngjs';
export function glb(f){const b=readFileSync(f),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),o=28+n,P=[];
  const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType],c={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],s=v.byteStride??T.BYTES_PER_ELEMENT*c,r=new T(a.count*c);
    for(let k=0;k<a.count;k++){const q=o+(v.byteOffset??0)+(a.byteOffset??0)+k*s;const t=new T(b.buffer.slice(b.byteOffset+q,b.byteOffset+q+c*T.BYTES_PER_ELEMENT));r.set(t,k*c)}return r};
  for(const m of j.meshes)for(const p of m.primitives){const q=acc(p.attributes.POSITION);if(p.indices!=null){for(const i of acc(p.indices))P.push(q[3*i],q[3*i+1],q[3*i+2])}else P.push(...q)}return P}
export function draw(img,x0,y0,S,P,yaw,opt={}){const c=Math.cos(yaw),s=Math.sin(yaw),z=new Float32Array(S*S).fill(-1e9);let lo=[1e9,1e9],hi=[-1e9,-1e9];const Q=new Float32Array(P.length);
  for(let i=0;i<P.length;i+=3){const X=P[i]*c+P[i+2]*s,Z=-P[i]*s+P[i+2]*c,Y=P[i+1]+.12*0;Q[i]=X;Q[i+1]=Y*.98-Z*.18;Q[i+2]=Z;lo=[Math.min(lo[0],X),Math.min(lo[1],Q[i+1])];hi=[Math.max(hi[0],X),Math.max(hi[1],Q[i+1])]}
  const f=.92*S/Math.max(hi[0]-lo[0],hi[1]-lo[1]),mx=(lo[0]+hi[0])/2,my=(lo[1]+hi[1])/2;
  for(let i=0;i<Q.length;i+=9){const a=[0,3,6].map(k=>[(Q[i+k]-mx)*f+S/2,S/2-(Q[i+k+1]-my)*f,Q[i+k+2]]);
    const u=[Q[i+3]-Q[i],Q[i+4]-Q[i+1],Q[i+5]-Q[i+2]],v=[Q[i+6]-Q[i],Q[i+7]-Q[i+1],Q[i+8]-Q[i+2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
    const g=n[2]<0&&!opt.two?20:40+200*Math.max(0,(.5*n[0]+.6*n[1]+.62*n[2])/l);const col=opt.col?opt.col(i/9):[1,1,1];
    const X0=Math.max(0,Math.floor(Math.min(a[0][0],a[1][0],a[2][0]))),X1=Math.min(S-1,Math.ceil(Math.max(a[0][0],a[1][0],a[2][0]))),Y0=Math.max(0,Math.floor(Math.min(a[0][1],a[1][1],a[2][1]))),Y1=Math.min(S-1,Math.ceil(Math.max(a[0][1],a[1][1],a[2][1])));
    const D=(a[1][0]-a[0][0])*(a[2][1]-a[0][1])-(a[2][0]-a[0][0])*(a[1][1]-a[0][1]);if(Math.abs(D)<1e-9)continue;
    for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){const w1=((x-a[0][0])*(a[2][1]-a[0][1])-(a[2][0]-a[0][0])*(y-a[0][1]))/D,w2=((a[1][0]-a[0][0])*(y-a[0][1])-(x-a[0][0])*(a[1][1]-a[0][1]))/D;if(w1<0||w2<0||w1+w2>1)continue;const d=a[0][2]+w1*(a[1][2]-a[0][2])+w2*(a[2][2]-a[0][2]);if(d<z[y*S+x])continue;z[y*S+x]=d;const k=4*((y+y0)*img.width+x+x0);for(let e=0;e<3;e++)img.data[k+e]=Math.min(255,g*col[e]);img.data[k+3]=255}}}
export function sheet(out,items,cols,S){const img=new PNG({width:cols*S,height:Math.ceil(items.length/cols)*S});for(let i=0;i<img.data.length;i+=4){img.data[i]=90;img.data[i+1]=110;img.data[i+2]=140;img.data[i+3]=255}items.forEach(([P,yaw,o],i)=>draw(img,(i%cols)*S,Math.floor(i/cols)*S,S,P,yaw,o));writeFileSync(out,PNG.sync.write(img))}
