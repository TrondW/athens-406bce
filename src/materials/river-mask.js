// Water transmits some of the terrain colour. Expose gravel under each
// drawn ribbon, even where its height changes with the surveyed bed.
// Both terrain and river are in absolute Athens metres after rebasing.
import {ANCIENT_STREAMS} from '../city/athens_master_plan.js';
import {openChannel} from '../world/eridanos-bed.js';
import {openDrain} from '../world/agora-drain.js';

const f=n=>n.toFixed(5);
const pair=([x,z])=>'vec2('+f(x)+','+f(z)+')';

// Nest short runs by their actual plan bounds. Most of the city rejects
// all three channels with a few comparisons. The ends overlap on a bend,
// where we need the closest point on either segment, including its tip.
function reach(pts,margin){
  const x=pts.map(p=>p[0]),z=pts.map(p=>p[1]);
  const lo=[Math.min(...x)-margin,Math.min(...z)-margin];
  const hi=[Math.max(...x)+margin,Math.max(...z)+margin];
  let body='';
  if(pts.length>5){
    const mid=pts.length>>1;
    body=reach(pts.slice(0,mid+1),margin)+reach(pts.slice(mid),margin);
  }else{
    for(let i=1;i<pts.length;i++)
      body+='d=min(d,arReach2(p,'+pair(pts[i-1])+','+pair(pts[i])+'));\n';
  }
  return 'if(all(greaterThanEqual(p,'+pair(lo)+'))&&all(lessThanEqual(p,'+pair(hi)+'))){\n'+body+'}\n';
}

function bed(runs,width,fade){
  const inner=width*.5+.08,outer=inner+fade;
  return 'd=1.e6;\n'+runs.map(pts=>reach(pts,outer)).join('')+
    'cover=max(cover,1.-smoothstep('+f(inner**2)+','+f(outer**2)+',d));\n';
}

const {ilissos,eridanos}=ANCIENT_STREAMS;
export const riverMaskGLSL=/* glsl */`
float arReach2(vec2 p, vec2 a, vec2 b){
  vec2 edge=b-a, delta=p-a;
  delta-=edge*clamp(dot(delta,edge)/dot(edge,edge),0.,1.);
  return dot(delta,delta);
}
float arRiverMask(vec2 p){
  float d,cover=0.;
  ${bed([ilissos.pts],ilissos.width,1.21)}
  ${bed(openChannel([eridanos.pts]),eridanos.width,.82)}
  ${bed([openDrain.pts],openDrain.surfaceWidth,.49)}
  return cover;
}`;
