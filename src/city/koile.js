// The Western Hills preserve wheel grooves in the exposed rock of Koile.
// https://athenswesternhills.org/en/ancient-remains/
// The 1.44 m spacing is a comparison with Th4 and Th27, not a measurement
// here. Depth, rock exposure and the ends of the cut are interpretations.
// https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf#page=79
import {BufferGeometry,Float32BufferAttribute} from 'three/webgpu';

export const KOILE_TRACK=1.44;
// Beside the long cheek of the entry flight facing Koile road. Local +Z
// is downhill. The street and the collision world use the same survey.
export const koileLoad={x:-706.0059415154864,z:240.21543689619364,rotY:3.6162229044729437};
export function koilePoint(u,v){
  const {x,z,rotY}=koileLoad,c=Math.cos(rotY),s=Math.sin(rotY);
  return [x+u*c+v*s,z-u*s+v*c];
}
const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t);

// Replace the inner span of the existing five-column road, retaining its
// edges and buried skirts. The cut and its shoulders are part of the same
// walkable mesh so neither a decal nor a second collision surface is needed.
export function koileSurface(ribbon,road,ground) {
  const {position:p,uv}=ribbon.attributes;
  const rows=p.count/5,cols=15;
  const points=[],tex=[],wear=[],faces=[];
  let distance=0;
  const stations=road.pts.map(([x,z],i)=>{
    if(i)distance+=Math.hypot(x-road.pts[i-1][0],z-road.pts[i-1][1]);
    return distance;
  });
  const gauge=KOILE_TRACK*.5;
  for(let row=0;row<rows;row++){
    const c=row*5+2,s=uv.getY(c)*10;
    const x=p.getX(c),z=p.getZ(c),y=p.getY(c);
    const exposure=smooth((s-stations[2])/14)*smooth((stations.at(-2)-s)/20);
    const coverage=.81+.12*Math.cos(.26*s)+.07*Math.sin(.57*s);
    const rock=exposure*coverage;
    const drift=.028*Math.sin(s*.15)+.012*Math.cos(s*.51);
    function copy(i){
      points.push(p.getX(i),p.getY(i),p.getZ(i));
      tex.push(uv.getX(i),uv.getY(i));
      wear.push(0,0);
    }
    function lane(offset,cut){
      const i=c+Math.sign(offset);
      const k=2*Math.abs(offset)/road.width;
      const X=x+(p.getX(i)-x)*k,Z=z+(p.getZ(i)-z)*k;
      const datum=y+(p.getY(i)-y)*k;
      const shoulder=datum+.026*coverage;
      const depth=.055*coverage*cut;
      const floor=Math.max(shoulder-depth,ground(X,Z)+.039);
      points.push(X,datum+(floor-datum)*exposure,Z);
      tex.push(.5+.88*offset/road.width,uv.getY(c));
      wear.push(rock,rock*cut);
    }
    copy(c-2);copy(c-1);
    for(const side of [-1,1]){
      if(side===1)lane(0,0);
      const centre=side*gauge+drift;
      const width=.121+.015*Math.sin(.39*s+side);
      lane(centre-width,0);
      lane(centre-width*.51,.34);
      lane(centre,1);
      lane(centre+width*.51,.40);
      lane(centre+width,0);
    }
    copy(c+1);copy(c+2);
    if(row+1<rows)for(let j=0;j<cols-1;j++){
      const a=row*cols+j,b=a+cols;
      faces.push(a,a+1,b,a+1,b+1,b);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(points,3));
  g.setAttribute('uv',new Float32BufferAttribute(tex,2));
  g.setAttribute('bedrock',new Float32BufferAttribute(wear,2));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}
