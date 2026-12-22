// Local patches of crushed stone mixed into the hardpan. Young records
// workshop spoil (Hesperia 20, p. 271). The compacted road finish uses
// Shear's fifth-century Road V as a comparison, not a find at this address.
// Each reconstructed repair has its own edge, reach and residual fines.
import {Float32BufferAttribute} from 'three/webgpu';

// The workshop props are reconstructed dressing. Share their locations
// with collision and crowd avoidance. Keep the vine frame, table and the
// little group of tools outside the road at its narrowest point.
export const meliteStreet={
  herms:[[-425.7,-341],[-547.8,-106.1]],
  arbor:{x:-420.8,z:-330.4,ry:1.34},
  debate:{cx:-430.4,cz:-331.05,count:5,r:1.10},
  cart:{x:-539,z:-133.4,rotY:-.76},
  counters:[
    {x:-528.8,z:-127.5,ry:-.78,sc:.92,tint:0xd4c5aa},
    {x:-552.5,z:-123.5,ry:-.72,sc:.90,tint:0xc09b62},
  ],
};

// Seed stations are stable even when the travelled road bends. Pair the
// larger pithos with three smaller jars against the shop or stair return,
// rather than scattering a new cluster at each point of the bent line.
const stores=[
  [[-427.8,-338.8,.2]],
  [[-461.5,-304.3,.04],[-472,-277.6,1.13]],
  [[-491.6,-249.9,-.11],[-485.32,-178.2,-.4]],
  [[-510.6,-157.9,-.72],[-531,-124,-.71]],
  [[-567.74,-97.46,-1.38],[-632.24,-80.76,-1.47]],
];
export function workshopStore(segment,stop){
  const p=stores[segment]?.[stop];
  if(!p)return;
  const [x,z,yaw]=p,c=Math.cos(yaw),s=Math.sin(yaw);
  return [[0,0],[.61,.11],[-.66,.07],[-.25,-.53]].map(([u,v])=>({
    x:x+u*s+v*c,z:z+u*c-v*s,
  }));
}

const repairs=[
  // Station relative to the Melite fork, offset, half-axes and density.
  [-11.2,1.2,6.7,1.55,.94],
  [-26,-1.45,3.4,1.15,.74],
  [-51,.5,8.5,2.35,.86],
  [-90,-1.1,5.2,1.47,.81],
  [48.5,1.1,5.1,1.78,.88],
];

// Project across the actual road mesh. The interpolation is continuous
// through the wheel marks, with no second, floating layer of triangles.
export function marbleRepairs(geometry,road){
  const pos=geometry.getAttribute('position');
  const field=new Float32Array(pos.count);
  for(const [distance,offset,length,width,density] of repairs){
    let segment=road.widening.segment,station=distance;
    while(station<0&&segment>0){
      const [x,z]=road.pts[segment--],[u,v]=road.pts[segment];
      station+=Math.hypot(u-x,v-z);
    }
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
