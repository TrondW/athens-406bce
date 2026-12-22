// Stepped platforms for offerings on the upper sanctuary. Their places are
// in summit-paving.js.
import {MeshBuilder,box} from './geom.js';
import {mouldedBlock} from '../sculpt/props.js';

export function summitPlatform({w,d}){
  const bed=new MeshBuilder(),steps=new MeshBuilder();
  function course(m,width,depth,lo,hi,rows){
    const dz=depth/rows.length;
    for(const [r,count] of rows.entries()){
      const z=-depth/2+dz*r,dx=width/count;
      for(let i=0;i<count;i++){
        const x=-width/2+dx*i;
        box(m,[x,lo,z],[x+dx,hi,z+dz],.004);
      }
    }
  }
  // The buried footing carries a header course. Stagger its joints
  // with the marble above, without introducing gaps at the beds.
  box(bed,[-w/2-.10,-1.68,-d/2-.10],[w/2+.10,-.22,d/2+.10]);
  course(bed,w+.24,d+.24,-.22,.12,[4,3,4]);
  course(steps,w-.55,d-.55,.12,.42,[3,4,3]);
  steps.merge(mouldedBlock([
    [.047,.42],[.047,.446],[.039,.452],[.023,.458],[.006,.469],
    [0,.478],[0,.649],[.006,.658],[.016,.665],[.03,.67],
    [.034,.68],[.047,.685],[.047,.724],[.041,.73],
  ],(w-1.25)/2-.047,(d-1.25)/2-.047));
  return {bed:bed.geometry(),steps:steps.geometry()};
}
