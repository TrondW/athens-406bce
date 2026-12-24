// The face of the old olive-wood Athena (src/arch/polias-figure.js), worn by two centuries of washing and oil.
//   node pipeline/polias-head.mjs     writes src/data/polias-head.js
// Nobody describes her features, so they are ours: a plain face of the sixth century, its edges rubbed soft. From a point
// in the middle of the skull every direction meets the wood once, so the head is a table of distances.
import fs from 'node:fs';
import {classicalHead} from '../src/sculpt/face.js';
import {sd,smin,smax,sstep} from '../src/sculpt/sdf.js';
const out=new URL('../src/data/polias-head.js',import.meta.url);
if(!fs.existsSync(out))fs.writeFileSync(out,'export default null;\n');
const {headGrid,headAt}=await import('../src/arch/polias-figure.js');

const face=classicalHead({sex:'f',hair:'none',pupils:false}).sdf;
// Old faces smile: the corners of the mouth lie higher, the eyes stand a little wider and slant.
const old=(x,y,z)=>{
  const ax=Math.abs(x),mouth=Math.exp(-(((y+.30)/.07)**2)),eye=Math.exp(-((y/.09)**2)-(((ax-.117)/.10)**2));
  return face(x*(1-.06*eye),y-mouth*.35*x*x-eye*.06*(ax-.117),z);
};
// Hair in the wood: a cap with long shallow waves over the brow, that runs back over the ears.
const cap=(x,y,z)=>{
  const ax=Math.abs(x),d=sd.ellipsoid(x,y-.12,z+.075,.375,.415,.455);
  if(d>.12)return d;
  const line=.235-.30*sstep(.13,.31,ax)*sstep(.36,.05,z)-.55*sstep(.10,-.22,z);
  const wave=.016*Math.abs(Math.sin(Math.atan2(ax,Math.max(.02,z+.25))*13))**.7*sstep(-.35,.25,z)+.010*Math.abs(Math.sin((y-line)*46))**.8;
  return smax(d-wave,line-y,.03);
};
const head=(x,y,z)=>smin(old(x,y,z),cap(x,y,z),.02);

const {nu,nv}=headGrid,r=new Float64Array(nu*nv);
for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
  const [dx,dy,dz]=headAt(i,j);let t=.9;
  for(let k=0;k<200;k++){const d=head(dx*t,dy*t-.02,dz*t+.03);if(d<2e-4)break;t-=Math.min(d,.03)*.6;if(t<.05)break}
  r[j*nu+i]=t;
}
// The rubbing of many hands: each point leans a little on its neighbours.
let a=r;
for(let pass=0;pass<1;pass++){const b=a.slice();
  for(let j=1;j<nv-1;j++)for(let i=0;i<nu;i++){const q=(di,dj)=>a[(j+dj)*nu+(i+di+nu)%nu];b[j*nu+i]=.6*a[j*nu+i]+.1*(q(-1,0)+q(1,0)+q(0,-1)+q(0,1))}a=b}
const lo=Math.min(...a),hi=Math.max(...a),bytes=Buffer.alloc(nu*nv*2);
a.forEach((v,i)=>bytes.writeUInt16LE(Math.round((v-lo)/(hi-lo)*65535),2*i));
fs.writeFileSync(out,
  `// Distances from the middle of the head to its skin, in heads. Written by pipeline/polias-head.mjs.\nexport default {lo:${lo.toFixed(5)},hi:${hi.toFixed(5)},skin:'${bytes.toString('base64')}'};\n`);
console.log('head',nu,nv,lo.toFixed(3),hi.toFixed(3),(bytes.length*4/3/1e3).toFixed(1)+' KB');
