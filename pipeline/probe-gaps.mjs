// The coarse grid samples the city every ~22 m. A sample enclosed by solid
// masonry receives no light at all, yet can darken an entire wall outside
// the solid. Bridge one-cell holes only, on the same terrain-relative level.
// Do not spread a lit sample through successive walls or up from a basement.
export function bridgeProbeGaps(rgb,grade,nx,ny,nz,dy){
  if(rgb.length!==nx*ny*nz*12||grade.length!==nx*nz||!(dy>0))throw Error('Invalid city probe grid');
  const lit=new Uint8Array(nx*ny*nz);
  for(let i=0;i<lit.length;i++){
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
