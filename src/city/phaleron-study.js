// Diagnostic 406 BCE approach only. Ficuciello [11] §2.9 fig. 10, nn. 504–512,
// Costaki & Theocharaki pp. 59–60. Neither the edge nor this width is excavated.
// Do not register the comparison as a city road, route, gate or crossing.
import {Group,Mesh,MeshStandardMaterial,BufferGeometry,Float32BufferAttribute,Color} from 'three';

export const phaleronAxis=[[244,286],[238,365],[221,445],[185,541]];
const pitch=2400/512,half=.8;
const lengths=phaleronAxis.slice(1).map(([x,z],i)=>Math.hypot(x-phaleronAxis[i][0],z-phaleronAxis[i][1]));
const normals=lengths.map((m,i)=>[(phaleronAxis[i][1]-phaleronAxis[i+1][1])/m,(phaleronAxis[i+1][0]-phaleronAxis[i][0])/m]);
const offsets=phaleronAxis.map((_,i)=>{
 const a=normals[i-1]||normals[0],b=normals[i]||normals.at(-1),k=1+a[0]*b[0]+a[1]*b[1];
 return [(a[0]+b[0])/k,(a[1]+b[1])/k];
});
const section=(i,t,s)=>phaleronAxis[i].map((a,k)=>a*(1-t)+phaleronAxis[i+1][k]*t+s*(offsets[i][k]*(1-t)+offsets[i+1][k]*t));
// Clip a terrain face in XZ. Interpolate Y on the same triangle, including the
// B–C diagonal. Densifying the centreline alone can bury parts of the strip.
function clip(poly,[x,z],[u,v]){
 const out=[],side=([a,,b])=>(a-x)*(v-z)-(b-z)*(u-x);
 let p=poly.at(-1),h=side(p);
 for(const q of poly){
  const d=side(q);
  if((h<0)!==(d<0))out.push(p.map((a,k)=>a+(q[k]-a)*h/(h-d)));
  if(d>=0)out.push(q);
  p=q;h=d;
 }
 return out;
}
export function buildPhaleronStudy(heightAt){
 const group=new Group(),pos=[],colors=[],cache=new Map();
 group.name='Phaleron • local approach study';
 group.userData={id:'roads-f011',uncertainty:65,confidence:'low',studyOnly:true,walkable:false,
   length:lengths.reduce((a,b)=>a+b),graphicWidth:2*half,gate:false,source:'Ficuciello §2.9 fig. 10'};
 function vertex(x,z){
  const key=x+','+z;
  if(!cache.has(key)){
   const y=Math.fround(heightAt(x,z));
   if(!Number.isFinite(y))throw Error('Missing Phaleron study terrain');
   cache.set(key,[x,y,z]);
  }
  return cache.get(key);
 }
 function strip(i,t0,t1,l,r,color){
  const q=[section(i,t0,l),section(i,t0,r),section(i,t1,r),section(i,t1,l)];
  const grid=(k,op)=>Math.floor(op(...q.map(p=>p[k]))/pitch);
  for(let u=grid(0,Math.min);u<=grid(0,Math.max);u++)for(let v=grid(1,Math.min);v<=grid(1,Math.max);v++){
   const x=u*pitch,z=v*pitch;
   const a=vertex(x,z),b=vertex(x+pitch,z),c=vertex(x,z+pitch),d=vertex(x+pitch,z+pitch);
   for(let p of [[a,c,b],[b,c,d]]){
    for(let j=0;j<4&&p.length;j++)p=clip(p,q[j],q[(j+1)%4]);
    for(let k=2;k<p.length;k++){
     const tri=[p[0],p[k-1],p[k]].map(point=>point.map(Math.fround));
     const [[ax,,az],[bx,,bz],[cx,,cz]]=tri;
     if((bz-az)*(cx-ax)-(bx-ax)*(cz-az)<1e-8)continue;
     for(const [X,Y,Z] of tri){pos.push(X,Y+.012,Z);colors.push(color.r,color.g,color.b)}
    }
   }
  }
 }
 const soil=new Color(0xc09e72),dash=new Color(0x388a83);
 lengths.forEach((m,i)=>{
  const n=Math.ceil(m/4);
  for(let j=0;j<n;j++){
   const t0=j/n,t1=(j+1)/n;
   strip(i,t0,t1,-.69,.69,soil);
   for(const [l,r] of [[-half,-.69],[.69,half]])strip(i,t0,t1,l,r,j%2?soil:dash);
  }
 });
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('color',new Float32BufferAttribute(colors,3));
 g.computeVertexNormals();g.computeBoundingBox();
 const bed=new Mesh(g,new MeshStandardMaterial({vertexColors:true,roughness:1}));
 bed.name='F011 • hypothetical study swath';
 bed.receiveShadow=true;
 bed.userData={...group.userData};
 group.add(bed);
 return group;
}
