// Conservative visibility against the *rendered* solid heightfield. Every
// terrain cell contributes its lowest vertex to each grid square that the
// cell can touch, including the shifted vertices along the Acropolis cliffs.
// A lower bound over an entire ray bundle is safe even at a narrow ridge.
import {Box3,Vector3,Sphere} from 'three';
import {SWAY} from './steady-view.js';

// Every test holds for any eye within this many metres: for a choice that is
// kept until the eye has gone SWAY metres, and before that for as long as the
// answer was remembered. `place` changes in time for both. What hides something
// is a hill, so a metre and a half more or less costs little, and a walker
// then asks anew every 60 cm and not every 15.
export const SLACK=1.5;

export function terrainHorizon(points,root){
  const patch=points.corePatch,n=(patch?.stride??Math.sqrt(points.count))-1;
  if(!Number.isInteger(n)||n<2||(n&(n-1)))return null;
  const x0=points.getX(0),z0=points.getZ(0);
  const step=(points.getX(n)-x0)/n;
  if(!(step>0)||Math.abs((points.getZ(n*(n+1))-z0)/n-step)>.001)return null;
  const floor=new Float32Array(n*n).fill(Infinity);
  const ceil=new Float32Array(n*n).fill(-Infinity);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const v=i+j*(n+1);
    let minX=n,minZ=n,maxX=0,maxZ=0,low=Infinity,high=-Infinity;
    for(let k=0;k<4;k++){
      const id=v+(k&1)+(k>>1)*(n+1);
      const x=(points.getX(id)-x0)/step,z=(points.getZ(id)-z0)/step,y=points.getY(id);
      minX=Math.min(x,minX);maxX=Math.max(x,maxX);minZ=Math.min(z,minZ);maxZ=Math.max(z,maxZ);
      low=Math.min(low,y);high=Math.max(high,y);
    }
    // The inset lowers only the ground inside the four plots.
    if(patch&&i>=patch.i0&&j>=patch.j0&&i<patch.i0+patch.cells&&j<patch.j0+patch.cells)
      low=Math.min(low,patch.low);
    for(let z=Math.max(0,Math.floor(minZ));z<Math.min(n,maxZ);z++)
      for(let x=Math.max(0,Math.floor(minX));x<Math.min(n,maxX);x++){
        const k=x+n*z;
        floor[k]=Math.min(floor[k],low);
        ceil[k]=Math.max(ceil[k],high);
      }
  }
  const levels=[floor];
  for(let i=0;i<floor.length;i++)if(!Number.isFinite(floor[i]))floor[i]=-Infinity;
  for(let w=n;w>1;w>>=1){
    const src=levels.at(-1),next=new Float32Array(w*w/4);
    for(let j=0;j<w;j+=2)for(let i=0;i<w;i+=2){
      const k=i+j*w;
      next[(j/2)*(w/2)+i/2]=Math.min(src[k],src[k+1],src[k+w],src[k+w+1]);
    }
    levels.push(next);
  }
  const eye=new Vector3(),sphere=new Sphere(),further=[0,2,4,7,11];
  let active=false,edge,cx,cz,place=1;const anchor=new Vector3(Infinity,0,0);
  function begin(camera){
    eye.setFromMatrixPosition(camera.matrixWorld).sub(root.position);
    const x=Math.floor((eye.x-x0)/step),z=Math.floor((eye.z-z0)/step);
    // Inside a clipped slope or outside the domain there is no proof the
    // camera is above the terrain. Keep everything in these cases.
    const above=x>=0&&x<n&&z>=0&&z<n&&eye.y>ceil[x+z*n]+.02;
    if(above!==active||!(eye.distanceTo(anchor)<=(SLACK-SWAY)/2)){place++;anchor.copy(eye)}
    active=above;
    // The coarse steps can straddle the entire Acropolis ridge. This
    // ellipse approximates the plateau solely to choose extra sample
    // positions. Only the measured terrain can occlude a surface.
    cx=(eye.x+12)/135;
    cz=(eye.z+5)/70;
    // At the eastern sanctuaries and beyond the gates the long steps
    // can jump from the foot of the cliff straight past the summit.
    // The rim test still uses the real displaced terrain at this range.
    edge=active&&eye.y<145&&cx*cx+cz*cz>1.08;
    return active;
  }
  function occluded(localSphere,world){
    if(!active)return false;
    sphere.copy(localSphere).applyMatrix4(world);
    const p=sphere.center,r=sphere.radius;
    const x=p.x-root.position.x-eye.x,z=p.z-root.position.z-eye.z;
    const d=Math.max(Math.abs(x),Math.abs(z));
    if(d<36||d<2*r)return false;
    const dy=p.y-root.position.y+r-eye.y;
    // At fraction t every possible ray to the sphere lies inside a square
    // of edge 2*r*t. Choose a level that covers it with at most four cells.
    for(let dist=12;dist<d*.94;dist*=1.85){
      const t=dist/d,slack=(1-t)*SLACK,h=t*dy+eye.y+.24+slack;
      const radius=t*r+.04+slack;
      const level=Math.max(0,Math.ceil(Math.log2(2*radius/step)));
      if(level>=levels.length)break;
      const size=step*(1<<level),w=n>>level;
      const u=eye.x+x*t-x0,v=eye.z+z*t-z0;
      const a=Math.floor((u-radius)/size),b=Math.floor((u+radius)/size);
      const c=Math.floor((v-radius)/size),e=Math.floor((v+radius)/size);
      if(a<0||c<0||b>=w||e>=w)break;
      const layer=levels[level];
      if(h<layer[a+c*w]&&h<layer[b+c*w]&&h<layer[a+e*w]&&h<layer[b+e*w])return true;
    }
    if(!edge||eye.y+dy<90)return false;
    const vx=x/135,vz=z/70,b=cx*vx+cz*vz;
    if(b>=0)return false;
    const a=vx*vx+vz*vz,disc=b*b-a*(cx*cx+cz*cz-1);
    if(!(disc>0))return false;
    // Start one terrain cell plus the projected radius inside the rim.
    const rim=(-b-Math.sqrt(disc))/a;
    const t=rim+(r*rim+step)/d;
    // The rock drops behind the circuit wall, whose line bows in and out of
    // the ellipse. Look further in as well.
    for(let i=0;i<5;i++)if(buried(t+further[i]*step/d,x,z,r,dy))return true;
    return false;
  }
  function buried(t,x,z,r,dy){
    if(!(t>0&&t<1))return false;
    // Rays to the full sphere at fraction t form a smaller sphere.
    // Allow 20 cm above its centre and expand the radius by 4 cm.
    const radius=t*r+.04+(1-t)*SLACK,centre=eye.y+t*(dy-r)+.20;
    const level=Math.max(0,Math.ceil(Math.log2(radius/(2*step))));
    if(level>=levels.length)return false;
    const size=step*(1<<level),w=n>>level;
    const u=eye.x+x*t-x0,v=eye.z+z*t-z0;
    const left=Math.floor((u-radius)/size),right=Math.floor((u+radius)/size);
    const back=Math.floor((v-radius)/size),front=Math.floor((v+radius)/size);
    if(left<0||back<0||right>=w||front>=w)return false;
    // Check all cells the sphere could touch, up to five per axis.
    // Any intersection with the open space above a cell's minimum
    // height keeps the object visible, including at the disk's edge.
    const layer=levels[level];
    for(let j=back;j<=front;j++)for(let i=left;i<=right;i++){
      const low=layer[i+j*w];
      if(centre+radius<low)continue;
      const dx=Math.max(0,i*size-u,u-(i+1)*size);
      const dz=Math.max(0,j*size-v,v-(j+1)*size);
      const reach=Math.max(0,low-centre);
      if(dx*dx+dz*dz+reach*reach<=radius*radius)return false;
    }
    return true;
  }
  // The sphere enclosing a low street or retaining wall may reach
  // above the Acropolis. At fraction t along every possible sightline,
  // the section is a scaled copy of its world box. Reject only if the
  // highest corner lies below *every* cell the section overlaps.
  const hull=new Box3();
  function occludedBox(local,world){
    if(!active||local.isEmpty())return false;
    hull.copy(local).applyMatrix4(world);
    const dy=hull.max.y-root.position.y-eye.y;
    if(!(dy<-.5))return false;
    const x=eye.x+root.position.x,z=eye.z+root.position.z;
    const left=hull.min.x-x,right=hull.max.x-x,back=hull.min.z-z,front=hull.max.z-z;
    const nearest=Math.max(left,-right,back,-front);
    if(!(nearest>32))return false;
    const extent=Math.max(right-left,front-back);
    // A span of three cells can touch at most four cells along an axis.
    // Sampling steps start beyond the camera near plane. Include extra
    // margin for the rasterized edge and roundoff in rebased coordinates.
    slices: for(let d=12;d<nearest*.94;d*=1.85){
      const t=d/nearest;
      const level=Math.max(0,Math.ceil(Math.log2((t*extent+.1)/(3*step))));
      if(!(level<levels.length))break;
      const size=step*(1<<level),w=n>>level;
      const i0=Math.floor((eye.x-x0+left*t-.05)/size),i1=Math.floor((eye.x-x0+right*t+.05)/size);
      const j0=Math.floor((eye.z-z0+back*t-.05)/size),j1=Math.floor((eye.z-z0+front*t+.05)/size);
      if(i0<0||j0<0||i1>=w||j1>=w)break;
      const layer=levels[level],high=eye.y+dy*t+.28;
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
        if(!(high<layer[i+j*w]))continue slices;
      }
      return true;
    }
    return false;
  }
  return {begin,occluded,occludedBox,hidesWholes:true,get place(){return place}};
}
