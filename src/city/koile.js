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
    // A run of exposed limestone gives way to gravel again. Let fill
    // build up against alternate shoulders, while both wheels of a cart
    // follow the same gradual turns and keep their original separation.
    const coverage=.69+.18*Math.cos(.26*s)+.11*Math.sin(.57*s);
    const drift=.119*Math.sin(s*.15)+.041*Math.cos(s*.51);
    const exposed=smooth((exposure-.8)/.2);
    function copy(i){
      points.push(p.getX(i),p.getY(i),p.getZ(i));
      tex.push(uv.getX(i),uv.getY(i));
      wear.push(0,0);
    }
    function lane(offset,cut,wearDepth=0){
      const i=c+Math.sign(offset);
      const k=2*Math.abs(offset)/road.width;
      const X=x+(p.getX(i)-x)*k,Z=z+(p.getZ(i)-z)*k;
      const datum=y+(p.getY(i)-y)*k;
      const outcrop=coverage+.16*Math.sin(.44*s+offset*1.87);
      const rock=exposure*Math.min(1,outcrop);
      const shoulder=datum+.026*coverage;
      const depth=wearDepth*cut;
      const floor=Math.max(shoulder-depth,ground(X,Z)+.039);
      points.push(X,datum+(floor-datum)*exposure,Z);
      tex.push(.5+.88*offset/road.width,uv.getY(c));
      wear.push(rock,exposure*depth/.056);
    }
    copy(c-2);copy(c-1);
    for(const side of [-1,1]){
      if(side===1)lane(0,0);
      const centre=side*gauge+drift;
      const width=.176+.034*Math.sin(.39*s+side)+.015*Math.cos(1.2*s-side);
      const open=smooth(.32+.43*Math.sin(.3*s+side)+.26*Math.cos(.71*s-.4*side));
      // At each end the two depressions disappear together under soil.
      const depth=.033+exposed*(.03*open-.007);
      const slope=.1*Math.sin(.8*s+side);
      lane(centre-width,0);
      lane(centre-width*.51,.40+slope,depth);
      lane(centre,1,depth);
      lane(centre+width*.51,.40-slope,depth);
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
