import {WebGLCoordinateSystem} from 'three';
/** Six planes of a view as 24 numbers: normal and constant, the same sums as
    Frustum.setFromProjectionMatrix, for lists that ask every frame. */
export function viewPlanes(out,e,coordinateSystem=WebGLCoordinateSystem,reversedDepth=false){
  for(let p=0;p<6;p++){
    const row=p<2?0:p<4?1:2,add=p===1||p===2||p===5,alone=reversedDepth?p===4:p===5&&coordinateSystem!==WebGLCoordinateSystem,s=p===5&&reversedDepth?-1:add?1:-1;
    const x=alone?e[row]:e[3]+s*e[row],y=alone?e[4+row]:e[7]+s*e[4+row],z=alone?e[8+row]:e[11]+s*e[8+row],w=alone?e[12+row]:e[15]+s*e[12+row];
    const k=1/Math.sqrt(x*x+y*y+z*z);
    out[4*p]=x*k;out[4*p+1]=y*k;out[4*p+2]=z*k;out[4*p+3]=w*k;
  }
  return out;
}
