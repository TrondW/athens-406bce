// The shelters are west of the city soil chart. In this short stretch
// red measures sky occlusion and green measures wear at the openings.
// Use the same unre-based metres as the wall, cloth and household props.
import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RGFormat,Vector4} from 'three/webgpu';
import {campPoint,campRow,cookSite} from './long-wall-camp.js';
import {LONG_WALLS,wallTowers} from './athens_master_plan.js';

const x0=-1384,z0=520,spanX=224,spanZ=104;
// Resolve a 25 cm jar base with two samples in either direction. Tight
// contact can then sit inside the broad shelter occlusion instead of
// smearing across half a metre when the field is bilinearly sampled.
const width=spanX*8,height=spanZ*8;
export const campBounds=new Vector4(x0,z0,1/spanX,1/spanZ);
const sx=spanX/width,sz=spanZ/height;
const chartScaleX=sx/8.75,chartScaleZ=sz/8.125;
let chart;

function stamp(x,z,angle,half,depth,falloff,shade,wear){
  const c=Math.cos(angle),s=Math.sin(angle);
  const w=Math.abs(c)*half+Math.abs(s)*depth+falloff;
  const h=Math.abs(s)*half+Math.abs(c)*depth+falloff;
  const {data}=chart.image;
  const right=Math.min(width-2,Math.floor((x+w-x0)/sx));
  const last=Math.min(height-2,Math.floor((z+h-z0)/sz));
  for(let j=Math.max(1,Math.floor((z-h-z0)/sz));j<=last;j++){
    const dz=z0+(j+.5)*sz-z;
    for(let i=Math.max(1,Math.floor((x-w-x0)/sx));i<=right;i++){
      const dx=x0+(i+.5)*sx-x;
      const u=Math.max(0,Math.abs(c*dx-s*dz)-half);
      const v=Math.max(0,Math.abs(s*dx+c*dz)-depth);
      const r=(u*u+v*v)/(falloff*falloff);
      if(r>=1)continue;
      // Fade the wall out on all four borders, including mip levels.
      const edge=Math.min(1,i*chartScaleX,(width-1-i)*chartScaleX,j*chartScaleZ,(height-1-j)*chartScaleZ);
      const k=2*(i+j*width),gain=(1-r)**3*edge*edge*(3-2*edge);
      data[k]=Math.max(data[k],Math.round(gain*shade));
      data[k+1]=Math.max(data[k+1],Math.round(gain*wear));
    }
  }
}

// Paths leave each doorway at right angles before bending round the
// cooking stones. Keep the outside edges soft, with gaps in the wear.
function wornPath(door,u,v,pressure){
  const [x,z]=campPoint(door,0,door.depth+.6);
  const [a,b]=campPoint(door,0,door.depth+4);
  const [tx,tz]=campPoint(cookSite,u,v);
  const steps=Math.ceil((Math.hypot(a-x,b-z)+Math.hypot(tx-a,tz-b))/.24);
  for(let i=0;i<=steps;i++){
    const t=i/steps,s=1-t;
    const strength=.79+.11*Math.sin(i*.29)+.1*Math.cos(i*.68);
    const px=s*s*x+2*t*s*a+t*t*tx+.08*Math.sin(i*.31);
    const pz=s*s*z+2*t*s*b+t*t*tz+.09*Math.cos(i*.47);
    stamp(px,pz,0,.07,.06,.88+.25*strength,0,pressure*strength);
  }
}

export function campTexture(){
  if(chart)return chart;
  chart=new DataTexture(new Uint8Array(width*height*2),width,height,RGFormat);
  chart.name='Long Walls · shelter and foot traffic';
  chart.magFilter=LinearFilter;
  chart.minFilter=LinearMipmapLinearFilter;
  chart.generateMipmaps=true;
  const wall=LONG_WALLS.south;
  for(let i=0;i<2;i++){
    const [x,z]=wall[i],[u,v]=wall[i+1],a=-Math.atan2(v-z,u-x);
    stamp((x+u)/2,(z+v)/2,a,Math.hypot(u-x,v-z)/2,2.12,3.8,197,0);
    for(const t of wallTowers(wall,i,0,0))
      stamp(t.x,t.z,a,t.half,t.half,2.4,206,0);
  }
  for(const site of campRow){
    const {x,z,rotY,half:w,depth:d,shade}=site;
    stamp(x,z,rotY,w-.11,d-.15,2.75,148,58);
    stamp(x,z,rotY,w+.044,d+.018,1.24,255,106);
    stamp(...campPoint(site,0,d+.86),rotY,.33,.84,1.16,0,176);
    if(shade)stamp(...campPoint(site,shade*(w+.64),0),rotY,.59,1,1.17,151,147);
  }
  wornPath(campRow[3],-1.2,-.52,175);
  wornPath(campRow[4],0,-1.12,224);
  wornPath(campRow[5],1.26,-.4,155);
  stamp(cookSite.x,cookSite.z,cookSite.rotY,.68,.61,2.6,38,229);
  stamp(cookSite.x,cookSite.z,cookSite.rotY,.21,.22,.82,249,239);
  chart.needsUpdate=true;
  return chart;
}

// Called at construction, with the actual local centres of objects.
export function campContact(site,u,v,radius){
  const map=campTexture();
  const [x,z]=campPoint(site,u,v);
  stamp(x,z,site.rotY,radius,radius,.48+radius,141,122);
  stamp(x,z,site.rotY,.79*radius,.79*radius,.19+.5*radius,255,107);
  map.needsUpdate=true;
}
