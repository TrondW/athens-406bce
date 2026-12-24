// High relief for the small Ionic friezes, from the project's own casts.
//
// The old figures were squeezed to a seventh of their height and lit by the
// normals of that squeezed shape, so they read as paper cut-outs. Here a
// figure keeps most of its roundness in front, ends in a flat back as the
// pieces of the Erechtheion do, and takes its light from the full round form.
import {BufferAttribute,BufferGeometry,Vector3} from 'three';

const smooth=(v,a,b)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
// height in metres; relief: greatest projection from the ground, in metres;
// bury: share of the figure's depth that stays in the block;
// wide: stretch along the wall; tint: colour of the stone or paint.
export function reliefFigure(source,{height,relief,yaw=0,mirror=1,wide=1,tint=[.90,.87,.80],bury=.30}){
  const g=new BufferGeometry();
  g.setAttribute('position',source.attributes.position.clone());g.setIndex(source.index.clone());
  if(yaw)g.rotateY(yaw);
  g.computeBoundingBox();
  const size=g.boundingBox.getSize(new Vector3()),mid=g.boundingBox.getCenter(new Vector3()),s=height/size.y;
  g.translate(-mid.x,-g.boundingBox.min.y,-g.boundingBox.min.z);
  g.scale(mirror*s*wide,s,s);
  if(mirror<0){const a=g.index.array;for(let i=0;i<a.length;i+=3){const t=a[i];a[i]=a[i+1];a[i+1]=t}}
  g.computeVertexNormals();
  const {position:p,normal:n}=g.attributes,round=size.z*s,cut=round*bury,scale=relief/(round-cut),colour=new Float32Array(3*p.count);
  for(let i=0;i<p.count;i++){
    const z=(p.getZ(i)-cut)*scale,t=Math.min(1,Math.max(0,z/relief));
    // Everything behind the cut lies in the face of the wall.
    p.setZ(i,z>0?z:-.004);
    // Creases and the turn of the body towards the ground receive less sky.
    const shade=(.42+.58*smooth(t,.0,.70))*(.86+.14*Math.max(0,n.getZ(i)))*(.93+.07*Math.max(0,n.getY(i)));
    for(let k=0;k<3;k++)colour[3*i+k]=Math.min(1,tint[k]*shade);
  }
  g.deleteAttribute('uv');
  g.setAttribute('color',new BufferAttribute(colour,3));
  return g;
}
