// Hypothetical paths across the open Agora, between the Way, the
// merchants and the western walkway. Nothing in the square is raised.
// Both renderers already read this field in city metres for compacted
// soil and the shelter at the foot of a wall.
import {originX,originZ,planSpan} from './house-approaches.js';
import {stallBearings} from './market-pitches.js';

export function streetWear({width,data}){
  const scale=width/planSpan;
  function daub(x,z,r,strength,channel=1){
    const u=(x-originX)*scale-.5,v=(z-originZ)*scale-.5,d=r*scale;
    for(let row=Math.ceil(v-d);row<=v+d;row++)for(let col=Math.ceil(u-d);col<=u+d;col++){
      const a=(col-u)/d,b=(row-v)/d,t=1-a*a-b*b;
      if(t<=0)continue;
      const k=2*(col+row*width)+channel;
      // The old tracks break up at their edges. Keep the branching
      // centre readable even when the ground is seen at a low angle.
      const grit=Math.sin(col*17.73+row*39.41)*.064+Math.sin(col*.85-row*.69)*.08;
      const tone=Math.min(1,Math.max(0,strength+grit));
      data[k]=Math.max(data[k],Math.round(255*tone*t*t));
    }
  }
  // A route widens near a counter and tapers as it meets the next path.
  // Interpolate all four parameters for a continuous dusty margin.
  function walk(pts){
    for(let i=1;i<pts.length;i++){
      const a=pts[i-2]??pts[0],b=pts[i-1],c=pts[i],d=pts[i+1]??c;
      const n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/.34);
      for(let j=0;j<n;j++){
        const t=j/n;
        const at=k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k])));
        const x=at(0),z=at(1),r=at(2);
        const bend=Math.sin(x*.52+z*.73);
        daub(x+.115*Math.sin(z*1.7),z+.164*bend,r*(1+.115*bend),at(3));
      }
    }
  }
  return {walk,daub};
}

// The two open counters either side of the east bend. Foot traffic
// comes through a missing kerb stone, fans out along the trestle, then
// curls round one end to the seller's side. Follow the fitted posts.
export function wearTripods(image,counters){
  const {daub,walk}=streetWear(image);
  for(const {x,z,ry,scaleX,scaleZ} of counters){
    if(x<215||x>241||z< -119||z> -102)continue;
    const c=Math.cos(ry),s=Math.sin(ry);
    const at=(u,v,...a)=>[x+c*u*scaleX+s*v*scaleZ,z-s*u*scaleX+c*v*scaleZ,...a];
    for(const u of [-1.65,1.65])for(const v of [1.1,-1.05])daub(...at(u,v,.96,.85,0));
    for(let i=-1.25;i<=1.25;i+=.5)daub(...at(i,.16,1.29,.52,0));
    walk([at(-1.96,2.85,1.2,.22),at(-1.42,1.72,1.04,.82),at(-.51,1.22,1.45,.94),
      at(.62,1.19,1.17,.83),at(1.46,1.65,1.08,.68),at(1.88,2.82,1.18,.19)]);
    walk([at(-1.7,1.93,.93,.52),at(-2.13,.51,1.05,.68),at(-1.92,-.53,1.02,.59),
      at(-.6,-.73,1.15,.77),at(.76,-.64,1.26,.62),at(2.32,-1.42,1.48,.17)]);
  }
}

export function wearAgora(image,stalls){
  const {daub,walk}=streetWear(image);
  walk([[-312,-406,2,.1],[-325,-405.2,3.1,.57],[-335,-405.8,3.8,.78],
    [-343,-408.8,3.15,.84],[-355,-411.6,3.65,.68],[-372,-413,4.2,.61],
    [-383,-416.5,3.4,.75],[-397,-418,2.6,.16]]);
  walk([[-344,-384,1.8,.12],[-347,-392,2.7,.63],[-348.4,-399,2.4,.74],
    [-344,-408.8,3.6,.62],[-341.6,-418,2.9,.78],[-336,-427,2.3,.52],[-328,-433,2,.09]]);
  walk([[-335,-400.5,1.7,.15],[-340,-400.5,2,.54],[-345,-400.8,2.3,.67],
    [-351,-400.2,2.4,.51],[-366,-395.5,2.6,.62],[-372,-394.8,2.3,.48],[-381,-396,2,.13]]);
  walk([[-367,-395,1.7,.19],[-369,-402,2.3,.57],[-367,-412,3,.59],
    [-362,-424,3.4,.7],[-361,-428,2.2,.32]]);
  walk([[-384,-424,1.5,.25],[-377,-423,2.3,.6],[-363,-425.3,3,.62],
    [-351,-425.6,2.5,.74],[-341,-423.4,2.8,.48],[-338,-422,1.5,.1]]);

  // The stock at the south edge occupies the gap between two paths.
  daub(-345,-398,2.8,.31,0);
  for(const {x,z,type,rotY} of stalls){
    if(x<-392||x>-321||z<-440||z>-373)continue;
    const [w,d]=stallBearings[type],c=Math.cos(rotY),s=Math.sin(rotY);
    const spot=(u,v,r,t,channel)=>daub(x+u*c+v*s,z-u*s+v*c,r,t,channel);
    for(const side of [-1,1])for(const end of [-1,1])spot(side*w*.5,end*d*.5,.93,.63,0);
    for(let u=-w*.44;u<=w*.44;u+=.5){
      spot(u,0,2.28,.32,0);
      spot(u,d*.5+.68,1.62,.63,1);
    }
  }
}
