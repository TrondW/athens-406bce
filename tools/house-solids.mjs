// Reads off every house type with an open porch, arcade or forecourt what of it stands in a man's way, and writes src/data/house-solids.js.
// node tools/house-solids.mjs [--check]   Run it after a change to a house type in src/city/athens_neighborhoods.js.
import {readFileSync,writeFileSync} from 'node:fs';
import {BufferGeometry,Float32BufferAttribute} from 'three';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {drawnSolids} from '../src/core/drawn-solid.js';
const file=new URL('../src/data/house-solids.js',import.meta.url),out={},HEAD=1.78,round=v=>+v.toFixed(3);
offlineMonument(()=>buildHouseArchetypes()).forEach((a,type)=>{
  if(a.wall.userData.streetBay)return;                       // measured by hand in the house type itself
  a.wall.computeBoundingBox();const b=a.wall.boundingBox,all=[],tops=new Map();
  for(const g of [a.wall,a.socle,a.wood,a.recess,a.roof]){
    if(!g)continue;const P=g.attributes.position,I=g.index,N=I?I.count:P.count;
    for(let k=0;k<N;k++){const i=I?I.getX(k):k;all.push(P.getX(i),P.getY(i),P.getZ(i))}
  }
  // The floor is the largest level face at the height of a plinth.
  for(let k=0;k<all.length;k+=9){
    const [ax,ay,az,bx,by,bz,cx,cy,cz]=all.slice(k,k+9),up=(bz-az)*(cx-ax)-(bx-ax)*(cz-az);
    if(up>0&&Math.max(ay,by,cy)-Math.min(ay,by,cy)<.01&&ay>.4&&ay<.8){const y=round(ay);tops.set(y,(tops.get(y)??0)+up/2)}
  }
  const [top]=[...tops].sort((p,q)=>q[1]-p[1])[0];
  // It runs out under the eaves, past the walls.
  const f=[Infinity,Infinity,-Infinity,-Infinity];
  for(let k=0;k<all.length;k+=9)if([1,4,7].every(q=>Math.abs(all[k+q]-top)<.01))for(const q of [0,3,6]){const u=all[k+q],v=all[k+q+2];f[0]=Math.min(f[0],u);f[1]=Math.min(f[1],v);f[2]=Math.max(f[2],u);f[3]=Math.max(f[3],v)}
  const floor=[(f[0]+f[2])/2,(f[1]+f[3])/2,(f[2]-f[0])/2,(f[3]-f[1])/2].map(round);
  for(let k=1;k<all.length;k+=3)all[k]-=top;
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(all,3));
  const parts=drawnSolids(g,{most:40});
  // Where can he stand under the outline, and how high is it there?
  const n=80,open=[],low=new Float32Array(n*n).fill(99),dx=(b.max.x-b.min.x)/n,dz=(b.max.z-b.min.z)/n;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=b.min.x+(i+.5)*dx,z=b.min.z+(j+.5)*dz;if(!parts.some(p=>p[4]<.1&&Math.abs(x-p[0])<=p[2]&&Math.abs(z-p[1])<=p[3]))open.push(j*n+i)}
  // A type that is one block but for a hand's breadth along its front stays the block it was.
  if(open.length*dx*dz<3||parts.some(p=>4*p[2]*p[3]>.9*n*n*dx*dz))return;
  for(let k=0;k<all.length;k+=9){
    const t=[0,3,6].map(q=>all.slice(k+q,k+q+3)),e=Math.max(...t.map((p,i)=>Math.hypot(p[0]-t[(i+1)%3][0],p[2]-t[(i+1)%3][2]))),m=Math.max(1,Math.ceil(e/.08));
    if(Math.max(...t.map(p=>p[1]))<HEAD)continue;
    for(let i=0;i<=m;i++)for(let j=0;j<=m-i;j++){const u=i/m,v=j/m,w=1-u-v,y=t[0][1]*w+t[1][1]*u+t[2][1]*v;if(y<HEAD+.05)continue;const p=Math.floor((t[0][0]*w+t[1][0]*u+t[2][0]*v-b.min.x)/dx),q=Math.floor((t[0][2]*w+t[1][2]*u+t[2][2]*v-b.min.z)/dz);if(p>=0&&q>=0&&p<n&&q<n)low[q*n+p]=Math.min(low[q*n+p],y)}
  }
  const over=open.map(k=>low[k]).sort((p,q)=>p-q),lid=over[Math.floor(over.length/2)]<90?round(over[Math.floor(over.length*.1)]):null;
  out[type]={top,floor,lid,parts:parts.map(p=>[...p.slice(0,5),p[5]>HEAD-.1?null:p[5]])};
  console.log(type,'open',(open.length*dx*dz).toFixed(1)+' m²','floor',top,floor.join(' '),'lid',lid,parts.length+' parts');
});
const text='// Made by tools/house-solids.mjs from the house types themselves. In metres, in the frame of each type, by its number.\n// top: the floor over the foot of the house, floor: how far it reaches [u, v, half width, half depth]. lid: from here up the outline is full again, null for an open court.\n// parts, over the floor: [u, v, half width, half depth, from, to], to=null for what goes up to the roof.\nexport const houseSolids={\n'+Object.entries(out).map(([k,v])=>k+':'+JSON.stringify(v)).join(',\n')+'\n};\n';
if(process.argv.includes('--check')){const same=readFileSync(file,'utf8')===text;console.log(same?'up to date':'out of date: run node tools/house-solids.mjs');process.exit(same?0:1)}
writeFileSync(file,text);console.log(Object.keys(out).length+' types, '+Math.round(text.length/1024)+' KB');
