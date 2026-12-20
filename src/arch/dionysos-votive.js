// Scenic dedication beside the paths in the south court. The cast
// comes from Parthenon east pediment D. Its identity is uncertain and
// the forecourt placement, base, scale and decoration are conjectural.
// British Museum, Room 18 guide, pp. 42–43.
import {Float32BufferAttribute} from 'three';
import {MeshBuilder,box,lathe} from './geom.js';
import {rosette} from './ornament.js';
import {mulberry32} from '../core/rng.js';

export const recliningSite={x:97.22,z:131.42,rotation:.14};

export function recliningCast(source,scan=true){
  const g=source.clone();
  // KAS2115 was exported with the flat bed facing +Z, so the previous
  // view from the forecourt showed its underside. Preserve the fragment
  // and its occlusion colours. Only the museum scan needs this turn.
  if(scan)g.rotateX(Math.PI*.5);
  // The procedural stand-in reclines along +Z. Set the heel and
  // the supporting hip on the same bed while the scan streams.
  else g.rotateY(1.22).rotateZ(.022);
  g.computeBoundingBox();
  const {min,max}=g.boundingBox;
  const scale=Math.min(2.70/(max.x-min.x),1.6/(max.z-min.z));
  const shift=[-(min.x+max.x)*.5,-min.y-.008/scale,-(min.z+max.z)*.5];
  g.translate(...shift).scale(scale,scale,scale);
  return g;
}

export function recliningSteps(){
  // Two poros retaining courses are exposed downhill. The upper
  // marble steps must break joint, with no slit through the podium.
  const rand=mulberry32(4062115);
  function courses(rows){
    const m=new MeshBuilder(),colors=[];
    for(const [w,d,bottom,top,pieces] of rows){
      for(let i=0;i<pieces;i++){
        const x0=w*(i/pieces-.5),x1=w*((i+1)/pieces-.5);
        const first=m.count,shade=.91+.11*rand();
        box(m,[x0,bottom,-d/2],[x1,top,d/2],.006+.002*rand());
        for(let j=first;j<m.count;j++){
          const height=m.P.array[3*j+1];
          const c=shade*(height<bottom+.01?.79:1);
          colors.push(c,c*.993,c*.977);
        }
      }
    }
    const g=m.geometry();
    g.setAttribute('color',new Float32BufferAttribute(colors,3));
    return g;
  }
  return [
    courses([[4.80,2.80,-.94,-.241,4],[4.78,2.78,-.241,0,3]]),
    courses([[4.4,2.5,0,.30,4],[3.9,2.1,.30,.58,3]]),
  ];
}

export function recliningBolsters(){
  const m=new MeshBuilder();
  for(const x of [-1.602,1.602]){
    m.push().translate(x,.057,0);
    m.push().rotateX(Math.PI*.5);
    const profile=[[.155,-.814],[.169,-.804],[.169,-.776],[.153,-.77],
      [.148,-.735],[.132,-.30],[.128,-.042],[.144,-.036],[.144,0]];
    lathe(m,[...profile,...profile.slice(0,-1).reverse().map(([r,h])=>[r,-h])],
      24,{capTop:true,capBottom:true});
    m.pop();
    for(const front of [1,-1]){
      m.push().translate(0,0,front*.813).rotateY(front===1?0:Math.PI);
      rosette(m,.145,6,{detail:'low',depth:.027});
      m.pop();
    }
    m.pop();
  }
  return m.geometry();
}
