// Scenic paving, exposed limestone and dry growth on the south terrace.
// Follow the temple on the inner walk and the circuit wall on the outer
// one. Keep the earth between them open, including both stair approaches.
import {courtBlock} from '../city/court-courses.js';
import {mulberry32} from '../core/rng.js';
import {summitPoint,westYaw} from './parthenon-axis.js';

export function* southCourses(){
  // The outer face of the Parthenon podium reaches local X = -17.825.
  // Let each row extend slightly past the short eastern return.
  for(let row=0;row<3;row++){
    for(let col=-15;col<17;col++){
      const b=courtBlock(row,col);
      const [x,z]=summitPoint(-18.15+b.z,b.x);
      yield {...b,x,z,yaw:westYaw+Math.PI*.5};
    }
  }
  // The bed falls away sharply outside the southwestern corner. End
  // each row before the ground rolls over into the cliff.
  for(let row=0;row<3;row++){
    for(let col=-22+row;col<22-row;col++){
      const b=courtBlock(row,col);
      yield {...b,x:b.x,z:45.7+b.z,yaw:0};
    }
  }
}

// Pockets of dust catch in the broken limestone at the margins. Group
// oats there, leaving room for foot traffic even on the narrower return.
const margins=[
  [-44,36.8,1.08],[-41,38.3,.58],[-32,32.2,.73],[-24,37.5,.46],
  [-16,30.5,.62],[-1,37.9,.91],[7,24,.58],[19,30.6,.93],[21,31.6,.48],
  [29,18,.69],[36,37.9,.52],[38,36.7,1.12],[44,34.5,.65],[49,36.3,.82],
  [-45,47.6,.52],[-18,48.1,.87],[4,47.7,.53],[28,48,.98],[41,47.4,.78],
];

export function southMargins(ground){
  const rocks=[],oats=[],rng=mulberry32(406153);
  for(const [x,z,size] of margins){
    const yaw=.62*rng()-.31,scale=.8+.21*rng();
    const tone=.63+.31*rng();
    rocks.push({x,y:ground(x,z),z,yaw,sx:size*1.51,sy:size*.228,
      sz:size*scale,cr:tone,cg:tone*.96,cb:tone*.88});
    const count=2+Math.floor(rng()*3);
    for(let k=0;k<count;k++){
      const t=rng()*Math.PI*2,dx=(1+.36*rng())*size*Math.cos(t);
      const dz=(.42+.46*rng())*size*Math.sin(t);
      const u=x+dx*Math.cos(yaw)+dz*Math.sin(yaw);
      const v=z-dx*Math.sin(yaw)+dz*Math.cos(yaw);
      const s=.21+size*(.15+.49*rng());
      oats.push({x:u,y:ground(u,v)-.032,z:v,yaw:t,tiltX:0,tiltZ:0,
        sx:s*.96,sy:s*1.44,sz:s*.78,cr:tone,cg:tone*.91,cb:tone*.72});
    }
  }
  return {rocks,oats};
}
