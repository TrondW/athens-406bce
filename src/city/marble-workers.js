// Local patches of crushed stone mixed into the hardpan. Young records
// workshop spoil (Hesperia 20, p. 271). The compacted road finish uses
// Shear's fifth-century Road V as a comparison, not a find at this address.
// Each reconstructed repair has its own edge, reach and residual fines.
import {Float32BufferAttribute} from 'three/webgpu';

const repairs=[
  // Segment, station along it, lateral offset, half-axes and density.
  [2,70.8,1.2,6.7,1.55,.94],
  [2,56,-1.45,3.4,1.15,.74],
  [2,33,.5,8.5,2.35,.86],
  [1,64,-1.1,5.2,1.47,.81],
  [3,48.5,1.1,5.1,1.78,.88],
];

// Project across the actual road mesh. The interpolation is continuous
// through the wheel marks, with no second, floating layer of triangles.
export function marbleRepairs(geometry,road){
  const pos=geometry.getAttribute('position');
  const field=new Float32Array(pos.count);
  for(const [segment,station,offset,length,width,density] of repairs){
    const [u,v]=road.pts[segment],[endU,endV]=road.pts[segment+1];
    const n=Math.hypot(endU-u,endV-v),a=(endU-u)/n,b=(endV-v)/n;
    const x=u+station*a-offset*b,z=v+station*b+offset*a;
    for(let i=0;i<pos.count;i++){
      const dx=pos.getX(i)-x,dz=pos.getZ(i)-z;
      const r=Math.hypot((dx*a+dz*b)/length,(dz*a-dx*b)/width);
      if(r<1)field[i]=Math.max(field[i],density*(1-r*r));
    }
  }
  geometry.setAttribute('marbleFines',new Float32BufferAttribute(field,1));
}
