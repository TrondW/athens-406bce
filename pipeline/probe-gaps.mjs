// The coarse grid samples the city every ~22 m. A sample enclosed by solid
// masonry receives no light at all, yet can darken an entire wall outside
// the solid. Bridge one-cell holes only, on the same terrain-relative level.
// Do not spread a lit sample through successive walls or up from a basement.
// A probe in a closed room (`rooms`, see closedRooms) is never a source.
export function bridgeProbeGaps(rgb,grade,nx,ny,nz,dy,rooms=null){
  if(rgb.length!==nx*ny*nz*12||grade.length!==nx*nz||!(dy>0)||rooms&&rooms.length!==nx*ny*nz)throw Error('Invalid city probe grid');
  const lit=new Uint8Array(nx*ny*nz);
  for(let i=0;i<lit.length;i++){
    if(rooms?.[i])continue;
    for(let j=0;j<12;j++)if(rgb[12*i+j]!==0){lit[i]=1;break}
  }
  let filled=0;
  const sums=new Float64Array(12);
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const here=x+nx*(y+ny*z);
    if(lit[here])continue;
    sums.fill(0);
    let weight=0;
    for(const [dx,dz] of [[1,0],[0,1],[1,1],[1,-1]]){
      if(x<dx||x+dx>=nx||z<Math.abs(dz)||z+Math.abs(dz)>=nz)continue;
      const offset=dx+nx*ny*dz;
      if(!lit[here-offset]||!lit[here+offset])continue;
      const k=x+nx*z,d=dx+nx*dz;
      const rise=Math.max(Math.abs(grade[k-d]-grade[k]),Math.abs(grade[k+d]-grade[k]));
      if(rise>=dy)continue;
      const w=(1-rise/dy)/(dx*dx+dz*dz);
      for(let j=0;j<12;j++)sums[j]+=w*(rgb[12*(here-offset)+j]+rgb[12*(here+offset)+j]);
      weight+=2*w;
    }
    if(weight>0){
      for(let j=0;j<12;j++)rgb[12*here+j]=sums[j]/weight;
      filled++;
    }
  }
  return filled;
}

// The tracer counts, of 32 level rays from each probe, those that meet a wall
// within twelve metres, and gives zero to a probe without a roof overhead
// (Lighting::enclosure in baker.cpp). From 29 on the probe stands in a closed
// room or in solid masonry: at most one doorway is left. Stoas and porches
// score below that and lanes score zero, so honest shade is never touched.
export const closedRooms=walls=>Uint8Array.from(walls,n=>+(n>=29));

// A probe in a room holds the gloom of the room, and lends it to the outer
// faces of the walls around it. Give it the light of the open air next to it,
// taken from the eight neighbouring columns at the same height above the sea:
// beside the bastion of Nike the ground lies nine metres lower.
export function lightClosedRooms(rgb,grade,nx,ny,nz,dy,rooms){
  if(rgb.length!==nx*ny*nz*12||rooms.length!==nx*ny*nz||grade.length!==nx*nz||!(dy>0))throw Error('Invalid city probe grid');
  const source=rgb.slice(),open=k=>{
    if(rooms[k])return false;
    for(let j=0;j<12;j++)if(source[12*k+j]!==0)return true;
    return false;
  };
  let filled=0;
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const here=x+nx*(y+ny*z);
    if(!rooms[here])continue;
    const sum=new Float64Array(12);let weight=0;
    for(let b=Math.max(0,z-1);b<=Math.min(nz-1,z+1);b++)for(let a=Math.max(0,x-1);a<=Math.min(nx-1,x+1);a++){
      if(a===x&&b===z)continue;
      // Half a level of slack where the ground next door is higher.
      const level=Math.max(0,y+(grade[x+nx*z]-grade[a+nx*b])/dy+.5)-.5;
      if(level<-.499||level>ny-1)continue;
      const lo=Math.floor(Math.max(0,level)),t=Math.max(0,level)-lo;
      for(const [l,f] of [[lo,1-t],[lo+1,t]]){
        const k=a+nx*(l+ny*b);
        if(f<.001||!open(k))continue;
        const w=f/((a-x)**2+(b-z)**2);
        for(let j=0;j<12;j++)sum[j]+=w*source[12*k+j];
        weight+=w;
      }
    }
    if(!weight)continue;
    for(let j=0;j<12;j++)rgb[12*here+j]=sum[j]/weight;
    filled++;
  }
  return filled;
}

// On the summit the probes stand 1.5 m apart and the drums of the Parthenon are
// 1.9 m thick. A probe inside a drum or an architrave (`solid`: the tracer met
// stone within two metres on every side) receives next to nothing and paints a
// black smear down the shaft. Give it the mean of the open probes around it.
// Three must be lit, and none more than eight times as bright as another: a
// wall between daylight and the dark cella stays dark, and no day leaks in.
export function lightSolidProbes(rgb,nx,ny,nz,solid){
  if(rgb.length!==nx*ny*nz*12||solid.length!==nx*ny*nz)throw Error('Invalid probe grid');
  const source=rgb.slice(),level=k=>.2126*source[12*k]+.7152*source[12*k+1]+.0722*source[12*k+2];
  let filled=0;
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const here=x+nx*(y+ny*z);
    if(!solid[here])continue;
    const sum=new Float64Array(12);let weight=0,count=0,lo=Infinity,hi=0;
    for(let b=Math.max(0,z-1);b<=Math.min(nz-1,z+1);b++)for(let a=Math.max(0,x-1);a<=Math.min(nx-1,x+1);a++){
      const k=a+nx*(y+ny*b),v=level(k);
      if(solid[k]||!(v>0))continue;
      const w=1/((a-x)**2+(b-z)**2);
      for(let j=0;j<12;j++)sum[j]+=w*source[12*k+j];
      weight+=w;count++;lo=Math.min(lo,v);hi=Math.max(hi,v);
    }
    if(count<3||hi>8*lo)continue;
    for(let j=0;j<12;j++)rgb[12*here+j]=sum[j]/weight;
    filled++;
  }
  return filled;
}

// A ground texel is 8 m wide, broader than a lane. One that falls inside a
// closed house receives nothing, is never seen, and yet blackens the street
// beside it when the two are blended. Give it the light of the open ground
// next to it. A texel that no open ground touches stays dark.
export function lightSealedGround(rgb,w,h){
  if(rgb.length!==3*w*h)throw Error('Invalid ground light');
  const source=rgb.slice(),lit=k=>source[3*k]||source[3*k+1]||source[3*k+2];
  let filled=0;
  for(let z=0;z<h;z++)for(let x=0;x<w;x++){
    const k=x+w*z;
    if(lit(k))continue;
    const sum=[0,0,0];let weight=0;
    for(let b=Math.max(0,z-1);b<=Math.min(h-1,z+1);b++)for(let a=Math.max(0,x-1);a<=Math.min(w-1,x+1);a++){
      const j=a+w*b;if(!lit(j))continue;
      const q=1/((a-x)**2+(b-z)**2);
      for(let i=0;i<3;i++)sum[i]+=q*source[3*j+i];
      weight+=q;
    }
    if(!weight)continue;
    for(let i=0;i<3;i++)rgb[3*k+i]=sum[i]/weight;
    filled++;
  }
  return filled;
}
