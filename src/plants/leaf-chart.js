// Leaves of climbers whose colour is kept in the vertices: one small linear
// chart for each kind. The left half is a leaf cut out along its lobes, with
// pale veins from the petiole. The right half is plain, for stems, soil, fruit
// and the kites of a plant seen from afar.
import * as T from 'three';
import {mulberry32} from '../core/rng.js';
import {blades} from './leaf-blades.js';

const CHART=128,LEAF={x:-.80,y:-.46,span:1.60};
export const leafUV=(u,v)=>[(u-LEAF.x)/LEAF.span/2,(v-LEAF.y)/LEAF.span];
export const plainUV=(u=.5,v=.5)=>[.53+.44*Math.min(1,Math.max(0,u)),Math.min(.97,Math.max(.03,v))];
// Five lobes as on a creeping shoot of ivy: pointed, with shallow bays between them.
const HALF=[[0,1],[.055,.86],[.13,.68],[.195,.50],[.225,.44],[.31,.455],[.47,.455],[.68,.385],[.60,.25],[.47,.12],[.375,.035],[.385,-.03],[.43,-.13],[.47,-.27],[.35,-.285],[.21,-.235],[.09,-.14],[0,-.06]];
const EDGES={ivy:()=>[...HALF,...HALF.slice(1,-1).reverse().map(([x,y])=>[-x,y])],vine:()=>blades.vine.shape().line.filter((_,i)=>i%2)};
// Metres of the chart inside the margin of the leaf, negative outside it.
function inside(EDGE,x,y){
  let d=9,within=false;
  for(let i=0,j=EDGE.length-1;i<EDGE.length;j=i++){
    const [a,b]=EDGE[j],[c,e]=EDGE[i],s=Math.min(1,Math.max(0,((x-a)*(c-a)+(y-b)*(e-b))/((c-a)**2+(e-b)**2)));
    d=Math.min(d,Math.hypot(x-a-s*(c-a),y-b-s*(e-b)));
    if((b>y)!==(e>y)&&x<(c-a)*(y-b)/(e-b)+a)within=!within;
  }
  return within?d:-d;
}
const made=new Map();
export function leafChart(kind){
  if(made.has(kind))return made.get(kind);
  const EDGE=EDGES[kind]();
  const n=CHART,data=new Uint8Array(2*n*n*4),rng=mulberry32(341),{veins}=blades[kind].shape(),rib=new Float32Array(n*n);
  const px=LEAF.span/n,at=i=>(i+.5)*px;
  for(const {w,p} of veins)for(let i=1;i<p.length;i++){
    const [a,b]=p[i-1],[c,d]=p[i],l=(c-a)**2+(d-b)**2||1,r=.030*(w<.5?.62:1)*(1-.5*(i-1)/p.length)+px*.6;
    const x0=Math.floor((Math.min(a,c)-r-LEAF.x)/px),x1=Math.ceil((Math.max(a,c)+r-LEAF.x)/px),y0=Math.floor((Math.min(b,d)-r-LEAF.y)/px),y1=Math.ceil((Math.max(b,d)+r-LEAF.y)/px);
    for(let y=Math.max(0,y0);y<Math.min(n,y1);y++)for(let x=Math.max(0,x0);x<Math.min(n,x1);x++){
      const X=LEAF.x+at(x),Y=LEAF.y+at(y),s=Math.min(1,Math.max(0,((X-a)*(c-a)+(Y-b)*(d-b))/l)),k=(w<.5?.5:1)*Math.max(0,1-Math.hypot(X-a-s*(c-a),Y-b-s*(d-b))/r);
      if(k>rib[y*n+x])rib[y*n+x]=k;
    }
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const X=LEAF.x+at(x),Y=LEAF.y+at(y),edge=inside(EDGE,X,Y),v=rib[y*n+x];
    // Darker beside the veins, a little lighter toward the margin.
    const pulp=.60+.07*Math.sin(9*X+5*Y)*Math.cos(11*Y-4*X)+.09*(rng()-.5)+.10*Math.exp(-Math.max(0,edge)/.07);
    const set=(k,rgb,a)=>{for(let c=0;c<3;c++)data[k+c]=Math.min(255,255*rgb[c]);data[k+3]=a};
    set((y*2*n+x)*4,[pulp+.60*v,pulp+.36*v,pulp+.40*v],255*Math.min(1,Math.max(0,.5+edge/px/1.6)));
    const q=.69+.16*(rng()-.5);set((y*2*n+n+x)*4,[q,q,q],255);
  }
  const map=new T.DataTexture(data,2*n,n);
  map.name=kind+' leaf';
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.anisotropy=4;
  map.needsUpdate=true;
  made.set(kind,map);return map;
}
