// The reconstructed western stairs cross the two processional paths.
// Keep the surveyed contours of the main flights. Turn their nosings
// towards the hillside at each opening and continue them into the soil.
// These lateral connections are interpretive, like the western flight.
import {ExtrudeGeometry,Shape} from 'three';
import {treadDepth} from '../world/gateway.js';

export function gatewayOpenings(lower,foot,side){
  // Slopes are dz/distance out from the north wall. They follow the
  // terminal segments of the Way and ring in the gateway's local frame.
  // The turn of each nosing is fitted independently to the crossfall.
  const openings=side<0?[
    {flight:lower,start:25,count:14,slope:1.1763,turn:1.38},
    {flight:foot,start:11,count:17,slope:-.6695,turn:1.04},
  ]:[
    // Here the road already meets the last courses of the flared flight.
    {flight:foot,start:40,count:15},
  ];
  for(const entry of openings){
    const {flight,start,count}=entry;
    const depth=treadDepth(flight,side*flight.width);
    entry.depth=depth;
    entry.from=flight.from+depth*start;
    entry.to=entry.from+depth*count;
  }
  return openings;
}

// Intersect each inclined coping segment with the unbroken lengths of
// parapet. Interpolate the two cut ends on the original bearing line.
export function wallRuns(profile,openings){
  const runs=[];
  function cut(start,end){
    const run=[];
    for(let i=1;i<profile.length;i++){
      const [a,y]=profile[i-1],[b,h]=profile[i];
      const lo=Math.max(a,start),hi=Math.min(b,end);
      if(hi<=lo)continue;
      const point=z=>[z,y+(h-y)*(z-a)/(b-a)];
      if(!run.length)run.push(point(lo));
      run.push(point(hi));
    }
    if(run.length)runs.push(run);
  }
  let start=profile[0][0];
  for(const {from,to} of openings){
    cut(start,from);
    start=to;
  }
  cut(start,profile.at(-1)[0]);
  return runs;
}

export function approachStones(entry){
  const {flight,start,count,from,depth,slope,turn}=entry;
  if(!turn)return [];
  const stones=[],width=count*depth;
  // r is distance out from the north edge, t runs along that edge.
  // In plan a course occupies j*d <= t+(slope+turn)*r <= (j+1)*d.
  // The first few courses are wedges that end on the old risers.
  const rate=slope+turn,scale=Math.hypot(1,turn);
  // The final course is buried under the actual terrain on both sides.
  const reach=7.6,end=rate*reach;
  for(let j=0;j<count+Math.ceil(end/depth);j++){
    const a=j*depth,b=Math.min(a+depth,width+end);
    const shape=new Shape();
    function point(t,q,first=false){
      const r=(q-t)/rate;
      const x=-flight.width-r,z=from+t+slope*r;
      if(first)shape.moveTo(x,-z);
      else shape.lineTo(x,-z);
    }
    point(Math.max(0,a-end),a,true);
    if(a<end&&b>end)point(0,end);
    point(Math.max(0,b-end),b);
    if(b<width+end)point(Math.min(width,b),b);
    if(j>0)point(Math.min(width,a),a);
    shape.closePath();
    const y=flight.rows[start+j]??flight.rows.at(-1)-.18*(start+j-flight.rows.length+1);
    // Ease the nosing over a wider run than its height. The pedestrian
    // sampler rejects near-vertical faces, including overly steep bevels.
    const g=new ExtrudeGeometry(shape,{depth:3.2,bevelThickness:.0015,bevelSize:.007,bevelSegments:1});
    g.rotateX(-Math.PI/2).translate(0,y-3.2015,0);
    const edges=[];
    for(const t of [0,width]){
      const lo=Math.max(0,(a-t)/rate),hi=Math.min(reach,(b-t)/rate);
      if(hi<=lo)continue;
      const r=(lo+hi)/2;
      edges.push({x:-flight.width-r,z:from+t+slope*r,span:(hi-lo)*Math.hypot(1,slope),
        yaw:Math.atan(slope)});
    }
    stones.push({geometry:g,edges,y,depth:depth/scale,front:b/scale,x:-flight.width,z:from,
      dx:-turn/scale,dz:1/scale});
  }
  return stones;
}
