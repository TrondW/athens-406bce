// What stands in the picture hardly changes from one frame to the next, yet
// 2,600 batches sorted out their 600,000 copies anew whenever the lens moved by
// a hair: a fifth of all the work of a frame. Here the choice is made for a
// slightly wider lens a hand behind the eye, and holds until the eye has gone
// SWAY metres or turned out of that lens. Too much can be chosen, never too
// little.
import {Matrix4,Vector3} from 'three';
import {viewPlanes} from './view-planes.js';
/** How far the eye may go. Whoever hides things from it must allow for twice this (gl-horizon.js, gl-street-walls.js). */
export const SWAY=.3;
const TURN=3*Math.PI/180;
export function steadyView(){
  const planes=new Float64Array(24),at=new Vector3(),p=new Vector3(),ray=new Vector3(),anchor=new Vector3(),wide=new Matrix4(),clip=new Matrix4(),back=new Matrix4();
  const lens={isCamera:true,isPerspectiveCamera:true,matrixWorld:new Matrix4(),matrixWorldInverse:new Matrix4(),projectionMatrix:wide,coordinateSystem:0,reversedDepth:false,userData:{}};
  let ready=false,kx=0,ky=0;
  const stats={held:0,taken:0};
  function holds(camera,projection){
    if(!ready||lens.coordinateSystem!==camera.coordinateSystem||lens.reversedDepth!==camera.reversedDepth)return false;
    const e=projection.elements;
    // A longer or shorter lens wants a choice of its own.
    if(Math.abs(e[0]/kx-1)>.03||Math.abs(e[5]/ky-1)>.03)return false;
    at.setFromMatrixPosition(camera.matrixWorld);
    // Up and down count more: a wall ends at eye height, a floor does not.
    if(at.distanceToSquared(anchor)>SWAY*SWAY||Math.abs(at.y-anchor.y)>.1)return false;
    for(let i=0;i<16;i+=4)if(planes[i]*at.x+planes[i+1]*at.y+planes[i+2]*at.z+planes[i+3]<0)return false;
    for(let c=0;c<4;c++){
      ray.set(((c&1?1:-1)+e[8])/e[0],((c&2?1:-1)+e[9])/e[5],-1).transformDirection(camera.matrixWorld);
      for(let i=0;i<16;i+=4)if(planes[i]*ray.x+planes[i+1]*ray.y+planes[i+2]*ray.z<0)return false;
    }
    return true;
  }
  // `ahead`: the lens looks so far round to the left of the eye, where the head is turning. Less than `turn`, or it would not cover the eye itself.
  function take(camera,projection,turn=TURN,ahead=0){
    const e=projection.elements;kx=e[0];ky=e[5];
    const half=k=>Math.atan(1/k),open=k=>Math.tan(half(k))/Math.tan(Math.min(1.45,half(k)+turn));
    const sx=open(kx),sy=open(ky),b=SWAY/Math.sin(Math.min(half(kx),half(ky))+turn);
    wide.makeScale(sx,sy,1).multiply(projection).multiply(back.makeTranslation(0,0,-b));
    lens.matrixWorld.copy(camera.matrixWorld);lens.matrixWorldInverse.copy(camera.matrixWorldInverse);lens.coordinateSystem=camera.coordinateSystem;lens.reversedDepth=camera.reversedDepth;lens.userData=camera.userData;
    anchor.setFromMatrixPosition(camera.matrixWorld);
    if(ahead){
      lens.matrixWorld.setPosition(0,0,0).premultiply(back.makeRotationY(ahead)).setPosition(anchor);
      lens.matrixWorldInverse.copy(lens.matrixWorld).invert();
    }
    viewPlanes(planes,clip.multiplyMatrices(wide,lens.matrixWorldInverse).elements,lens.coordinateSystem,lens.reversedDepth);
    ready=true;
  }
  return {lens,stats,planes,
    /** True while the last choice still covers all that this camera sees. */
    holds(camera,projection){const ok=camera.isPerspectiveCamera&&holds(camera,projection);if(ok)stats.held++;return ok},
    take(camera,projection,turn,ahead){take(camera,projection,turn,ahead);stats.taken++;return lens},
    drop(){ready=false},
  };
}
