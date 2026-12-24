// Outlines of the farm plots. Pure data, so that the register of reserved
// ground and the plans that plant these fields read the same lines.
// origin and the two directions u, v lie on the map (x, z); extent and the way
// in are in metres along u and v.
export const orchard={origin:[-945,-985],u:[-.716,-.698],v:[-.698,.716],extent:{u:[-4,214],v:[-1,101]},
  // The way in bends round a grave plot by the road.
  way:[[91.2,-35],[91.2,-25],[96,-13],[96,1]],half:2};
export const vineyard={origin:[-1130,-430],u:[-.682,.731],v:[-.731,-.682],extent:{u:[0,200],v:[8,136]},
  way:[[96,6],[96,9]],half:2.6};

export const pointOf=({origin:o,u:a,v:b},u,v)=>[o[0]+a[0]*u+b[0]*v,o[1]+a[1]*u+b[1]*v];
export function localOf({origin:o,u:a,v:b},x,z){const p=x-o[0],q=z-o[1];return [p*a[0]+q*a[1],p*b[0]+q*b[1]]}
function toSegment(u,v,[a,b],[c,d]){
  const p=c-a,q=d-b,t=Math.max(0,Math.min(1,((u-a)*p+(v-b)*q)/(p*p+q*q)));
  return Math.hypot(u-a-p*t,v-b-q*t);
}
/** True on the plot's land and on the way that leads into it. */
export function onPlot(plot,x,z,pad=0){
  const [u,v]=localOf(plot,x,z),{u:[a,b],v:[c,d]}=plot.extent;
  if(u>a-pad&&u<b+pad&&v>c-pad&&v<d+pad)return true;
  for(let i=1;i<plot.way.length;i++)if(toSegment(u,v,plot.way[i-1],plot.way[i])<plot.half+pad)return true;
  return false;
}
