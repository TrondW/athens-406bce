// The crag of Lykabettos. The survey of the terrain gives the hill its height and
// place, but as an even cone; this lays the bare limestone over the upper slopes:
// beds that break off in scarps, with earth and scrub left on the ledges between.
//
// Evidence. The hill is a steep crag of grey limestone over schist, its cliffs to
// the south and west (its shape today, quarried in part in modern times). Plato has
// it once joined to the Acropolis by soil since washed away (Kritias 112a), and
// Xenophon names it for dry and stony land (Oikonomikos 19.6). No building of 406
// is known on it and none is shown. Which bed breaks off where is conjectural.
import {BufferAttribute,BufferGeometry} from 'three';
import {kit} from './sanctuary-surface.js';

export const cragAt=[1480,-1170],CRAG=[235,175];
const hash=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296};
const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b};
const step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};

/** Height of the rock at x, z metres from the top, for a slope that lies at g; below g the slope covers it. */
export function cragHeight(x,z,g){
  const q=Math.hypot(x/CRAG[0],z/CRAG[1])/(.82+.36*noise(x*.011+4,z*.011+9));if(q>1.04)return g-3;
  // Cliffs to the south and west, broken ground to the north-east.
  const face=step(-.7,.5,(z*.8-x*.6)/(Math.hypot(x,z)+20)),bare=step(.46,.70,noise(x*.017+13,z*.017)*.62+.22*noise(x*.05,z*.05+31)+.30*face+.34*(1-q));
  // A ridge with a saddle and a second, lower head to the west, not a needle.
  const head=9*Math.exp(-((x-6)**2/900+(z-3)**2/420))+11*Math.exp(-((x+58)**2/620+(z+8)**2/360))-5*Math.exp(-((x+30)**2/240+z**2/900));
  const lift=head+(3+6*face)*(1-step(.35,1,q)),fold=.13*x+.08*z+17*noise(x*.013+2,z*.013)+7*noise(x*.034,z*.034+5)+1.6*noise(x*.09,z*.09+5);
  const layer=15,s=(g+lift+fold)/layer,i=Math.floor(s),f=s-i,edge=.55+.2*hash(i,7),shelf=(i+.12*f+.88*step(edge,edge+.17,f))*layer-fold;
  let y=Math.min(shelf-1.6+2.4*bare*face,g+13-2.5*step(0,20,Math.hypot(x,z))+1.5*noise(x*.2,z*.2)+(q<.12?0:6));
  // Gullies down the slope open the beds into separate buttresses.
  const a=Math.atan2(z,x)*6+2.6*noise(x*.02,z*.02+7),gully=Math.abs(a/2-Math.round(a/2))*2;
  y-=(1-step(.03,.22,gully))*4*step(.3,.6,q);
  y+=(noise(x*.16,z*.16)-.5)*2.2+(noise(x*.5,z*.5+3)-.5)*.7;
  return g+(y-g)*bare*(1-step(.86,1.02,q))-3*(1-bare)-2.5*step(.86,1.02,q);
}
// Weathered rock: neighbouring faces share half of their light, so that the net of triangles does not show.
function soften(g){
  g.computeVertexNormals();const p=g.attributes.position.array,n=g.attributes.normal.array,all=new Map();
  for(let i=0;i<p.length;i+=3){const k=p[i]+','+p[i+2],s=all.get(k)??[0,0,0];for(let c=0;c<3;c++)s[c]+=n[i+c];all.set(k,s)}
  for(let i=0;i<p.length;i+=3){const s=all.get(p[i]+','+p[i+2]),l=Math.hypot(...s)||1,v=[0,1,2].map(c=>.3*n[i+c]+.7*s[c]/l),m=Math.hypot(...v)||1;for(let c=0;c<3;c++)n[i+c]=v[c]/m}
}
/** One mesh over the terrain, heights above `y`. */
export function lykabettosRock(ground){
  const [X,Z]=cragAt,y0=ground(X,Z),cell=3.4,nx=Math.round(2*CRAG[0]*1.12/cell),nz=Math.round(2*CRAG[1]*1.12/cell),W=nx+1,high=new Float32Array(W*(nz+1)),soil=new Float32Array(high.length);
  const at=(i,j)=>[(i-nx/2)*cell+(hash(i,j)-.5)*1.1,(j-nz/2)*cell+(hash(j+99,i)-.5)*1.1];
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const [x,z]=at(i,j),n=j*W+i;soil[n]=ground(X+x,Z+z);high[n]=cragHeight(x,z,soil[n])}
  const sets=[[],[],[]],p=(i,j)=>{const [x,z]=at(i,j);return [x,high[j*W+i]-y0,z]};
  const put=(a,b,c)=>{
    const nx=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),nz=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),up=ny/(Math.hypot(nx,ny,nz)||1);
    // Fresh faces pale, weathered ones grey, the tops of the ledges with earth in them.
    sets[up>.80?2:noise(a[0]*.05,a[2]*.05+20)>.56?1:0].push(...a,...b,...c);
  };
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const n=j*W+i;if([n,n+1,n+W,n+W+1].every(q=>high[q]<soil[q]-.5))continue;
    const a=p(i,j),b=p(i+1,j),c=p(i,j+1),d=p(i+1,j+1);
    if(Math.abs(a[1]-d[1])<Math.abs(b[1]-c[1])){put(a,c,d);put(a,d,b)}else{put(a,c,b);put(b,c,d)}
  }
  const k=kit('lykabettos/rock');
  k.as('rock',()=>{for(const [i,pos] of sets.entries()){if(!pos.length)continue;const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));soften(g);k.add(g,[[.40,.375,.325],[.475,.435,.365],[.37,.335,.235]][i],[],[],1,.02,.10)}});
  return {geometry:k.done(),y:y0};
}
