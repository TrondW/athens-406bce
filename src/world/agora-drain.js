import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {ANCIENT_STREAMS} from '../city/athens_master_plan.js';
import {atticaGround} from './attica-ground.js';

// Keep the original reservation used for seeding the square. Carry the
// exposed channel past the eastern steps of the archives and stop at a
// covered inlet before the projecting wings of the Stoa of Zeus. Both
// this short detour and the length of the covered drain are inferred.
const {pts,width}=ANCIENT_STREAMS.greatDrain;
// Let the water overlap the inner stone face by four centimetres so
// that a dressed chamfer never leaves a dry line down the channel.
export const openDrain={width,surfaceWidth:width+.2,pts:[
  pts[0],pts[1],[-402.4,-389],[-400.4,-391.5],[-400.4,-398],
  [-395.6,-421.8],[-395.4,-425],[-397.8,-439],[-397.8,-452],
]};

// End the western kerb at each approach. The eastward turn hugs the
// channel, leaving the north end clear of the stoa steps.
export const westKerb=[
  [[-397.2,-379],[-397.2,-354],[-394.5,-322]],
  [[-397.2,-399],[-397.2,-402],[-392.1,-423],[-394.3,-439],[-394.3,-452]],
];

function frame(z){
  const p=openDrain.pts;
  const k=Math.max(1,p.findIndex(q=>q[1]<=z));
  const [a,b]=p[k-1],[u,v]=p[k];
  const x=a+(u-a)*(z-b)/(v-b);
  const yaw=-Math.atan2(u-a,b-v),c=Math.cos(yaw),s=Math.sin(yaw);
  const point=(i,j)=>[x+c*i+s*j,z-s*i+c*j];
  return {x,z,yaw,point};
}

// The second bridge approaches the council houses from their south
// forecourt. Its old west end terminated in the east archive wall.
export const drainCrossings=[frame(-384),frame(-394.5)];

export function drainMasonry(parts){
  function slab({x,z,yaw},u,y,v,w,h,d,r=.009){
    parts.push(new RoundedBoxGeometry(w,h,d,1,r).translate(u,y,v)
      .rotateY(yaw).translate(x,0,z));
  }
  for(const axis of drainCrossings){
    const ground=(u,v)=>atticaGround(...axis.point(u,v));
    const span=1.88,half=1.67,board=.218;
    let seat=-Infinity;
    for(const side of [-1,1])for(const v of [-half,0,half])
      for(const w of [.96,1.26,1.59])seat=Math.max(seat,ground(side*w,v)+.692);
    const deck=seat+board;
    // One slab spans the channel. Avoid light leaks between the
    // weathered arrises and carry the ends on a full stone course.
    for(let k=-2;k<=2;k++)
      slab(axis,0,seat+board/2,k*half*.4,2*span,board,half*.4+.001);
    for(const side of [-1,1]){
      slab(axis,side*1.43,seat-.54,0,.90,1.08,half*2);
      const tread=.353,low=ground(side*(span+6*tread),0);
      for(let j=1;j<=6;j++){
        const u=side*(span+(j-.5)*tread),top=deck+(low-deck)*j/7;
        const base=ground(u,0)-.25;
        slab(axis,u,(top+base)/2,0,tread+.001,top-base,half*2);
      }
      for(let j=-1;j<=1;j++)
        slab(axis,2*span*j/3,deck+.075,side*(half-.113),2*span/3,.15,.226);
    }
  }
  // Stone throats conceal the ends of the water sheet. Each lintel
  // bridges the wet opening with short returns into the bank.
  for(const side of [-1,1]){
    const axis=frame((side>0?openDrain.pts.at(-1):openDrain.pts[0])[1]);
    const level=atticaGround(axis.x,axis.z);
    const soffit=level+.575;
    slab(axis,0,level-.01,-side*.235,3.15,1.17,.51);
    for(const sign of [-1,1])slab(axis,1.25*sign,level-.01,side*.845,.64,1.17,1.7);
    for(let k=0;k<3;k++)slab(axis,0,soffit+.141,side*(.30+k*.56),3.17,.282,.562);
    for(let k=-2;k<=2;k++)slab(axis,k*.65,soffit+.341,side*.85,.65,.118,1.74);
  }
}
