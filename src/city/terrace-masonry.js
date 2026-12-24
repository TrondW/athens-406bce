// Retaining walls on sloping residential plots. X and Z are fractions
// of the fitted plot, Y is in metres. Keep every cut inside the original
// outline so that cellar reveals and the neighbouring shutters still fit.
import {BufferGeometry,Float32BufferAttribute} from 'three/webgpu';
import {terraceSection} from './hillside-terraces.js';
import {mulberry32} from '../core/rng.js';

export function buildSteppedTerracePlatformGeo({splay=false,seed=0}={}){
  const {top,bottom,head,foot}=terraceSection;
  const rand=mulberry32(4099+seed);
  const plan=r=>splay?
    [[-r,-r],[-r,r-.039],[-.26,r],[.26,r],[r,r-.039],[r,-r]]:
    [[-r,-r],[-r,r],[r,r],[r,-r]];
  const n=plan(top).length;
  // Nick both returns of each quoin independently. On the four
  // narrow sites retain the two existing oblique cutbacks as well.
  const cuts=Array.from({length:n},()=>[.0032+.0048*rand(),.0032+.0048*rand()]);
  function ring(r,y,wear){
    const corners=plan(r);
    return corners.flatMap(([x,z],i)=>[-1,1].map((d,j)=>{
      const [a,b]=corners[(i+n+d)%n];
      const t=cuts[i][j]*(typeof wear==='number'?wear:wear[i])/Math.hypot(a-x,b-z);
      return [x+(a-x)*t,y,z+(b-z)*t];
    }));
  }
  const pos=[],uv=[];
  function tri(a,b,c){
    pos.push(...a,...b,...c);
    for(const [x,y,z] of [a,b,c])uv.push(.5+x,.5+z-y);
  }
  const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
  const low=ring(bottom,foot,.74),bed=ring(top,head,.87);
  // The break in a corner at hand height can be wider than the cut
  // directly below the cap. Keep the long faces on the cellar batter.
  // The long exposed corners are visible nearly end-on in steep lanes.
  // Keep each corner's two setbacks in proportion at each height so the
  // bevel remains planar across the diagonal of its two triangles.
  // Use a separate random stream to preserve the fitted coping above.
  const wear=mulberry32(32651+seed);
  // On the steepest plots the hill falls away below the lowest course: the
  // footing goes straight down from there.
  const courses=[ring(bottom,foot-3,.74),low];
  for(const drop of [3.14,2.41,2.33,1.96,1.53,1.46,1.04,.61,.55,.27]){
    const y=head-drop;
    const nick=drop===2.41||drop===1.46||drop===.61;
    const cutsAtHeight=Array.from({length:n},()=>.71+wear()*1.14+(nick?wear()*1.28:0));
    courses.push(ring(top+(bottom-top)*drop/(head-foot),y,cutsAtHeight));
  }
  courses.push(bed);
  const soffit=ring(.518,-.143,1.05),edge=ring(.518,-.046,1.47);
  const deck=ring(.5157,-.02,1.82);
  // Rub the upright edge unevenly, preserving the level bearing plane.
  // Keep one common perimeter for adjacent faces and shadow silhouettes.
  for(let i=0;i<edge.length;i++){
    soffit[i][1]+=.021*(rand()-.5);
    edge[i][1]-=.023*rand();
  }
  const centre=[0,-.02,0];
  for(let i=0;i<edge.length;i++){
    const j=(i+1)%edge.length;
    for(let k=1;k<courses.length;k++){
      const below=courses[k-1],above=courses[k];
      quad(below[i],below[j],above[j],above[i]);
    }
    tri(bed[i],bed[j],soffit[j]);
    // A few localised spalls turn the bevel into wider broken facets.
    // Interpolate along the splayed edges too, never bridge across them.
    const along=(a,b,t)=>a.map((v,k)=>v+t*(b[k]-v));
    const dx=edge[j][0]-edge[i][0],dz=edge[j][2]-edge[i][2];
    const len=Math.hypot(dx,dz);
    const nicks=len<.14?[]:len<.7?[.22+.52*rand()]:[.125+.22*rand(),.60+.26*rand()];
    const stops=nicks.flatMap(t=>[t-(.01+.013*rand())/len,t,t+(.01+.013*rand())/len]);
    let rim=edge[i],inner=deck[i],under=soffit[i];
    for(const t of [...stops,1]){
      const base=t===1?soffit[j]:along(soffit[i],soffit[j],t);
      const next=t===1?edge[j]:along(edge[i],edge[j],t);
      const upper=t===1?deck[j]:along(deck[i],deck[j],t);
      if(t!==1){
        // Unequally projecting shoulders either side of a chip break
        // the long ruler-straight edge even from a grazing angle.
        // Only recess the lip. Its underside still seats on the wall.
        const nick=nicks.includes(t);
        const bite=nick?.0032+.0016*rand():.0003+.0023*rand();
        next[1]-=nick?.032+.022*rand():.016*rand();
        next[0]+=dz/len*bite;
        next[2]-=dx/len*bite;
        upper[0]+=dz/len*bite*1.38;
        upper[2]-=dx/len*bite*1.38;
      }
      tri(bed[i],base,under);
      quad(under,base,next,rim);
      quad(rim,next,upper,inner);
      tri(centre,inner,upper);
      rim=next;inner=upper;under=base;
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}
