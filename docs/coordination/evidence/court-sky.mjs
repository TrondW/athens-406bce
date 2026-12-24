// Diagnostic for template 12 at the Skambonidai pilot only. Measure
// vertically projected shelter over the inside faces of the court.
// The foundation top (0.70) lies below the earthen finish (0.707–0.82).
// Dressed wall edges and low returns are part of the enclosing shell.
export function openSky(shell,pose,rows,cols=0){
  const left=-2.2,right=4.54,back=-1.56,front=2.30;
  const dz=(front-back)/rows;
  const strips=Array.from({length:rows},()=>[]);
  for(const {geometry:{index,attributes:{position:p}}} of shell){
    for(let i=0;i<(index?.count??p.count);i+=3){
      const ids=[0,1,2].map(j=>index?index.getX(i+j):i+j);
      if(ids.every(j=>p.getY(j)<.706))continue;
      const z=ids.map(j=>p.getZ(j)),x=ids.map(j=>p.getX(j));
      if(Math.max(...x)<=left||Math.min(...x)>=right)continue;
      const j0=Math.max(0,Math.ceil((Math.min(...z)-back)/dz-.5));
      const j1=Math.min(rows,Math.ceil((Math.max(...z)-back)/dz-.5));
      for(let j=j0;j<j1;j++){
        const at=back+(j+.5)*dz;
        let lo=right,hi=left;
        for(let a=0;a<3;a++){
          const b=(a+1)%3;
          if((z[a]<=at)===(z[b]<=at))continue;
          const cut=x[a]+(x[b]-x[a])*(at-z[a])/(z[b]-z[a]);
          lo=Math.min(lo,cut);
          hi=Math.max(hi,cut);
        }
        if(hi>lo)strips[j].push([Math.max(left,lo),Math.min(right,hi)]);
      }
    }
  }
  // Merge projected intervals once, even under overlapping roofs and
  // balconies. Optionally count the same cell centres as court-reader.
  let width=0,open=0;
  const dx=cols?(right-left)/cols:0;
  for(const row of strips){
    let cursor=left;
    for(const [a,b] of row.sort((u,v)=>u[0]-v[0]).concat([[right,right]])){
      if(a>cursor){
        width+=a-cursor;
        if(cols)open+=Math.ceil((a-left)/dx-.5)-Math.ceil((cursor-left)/dx-.5);
      }
      cursor=Math.max(cursor,b);
    }
  }
  const factor=dz*pose.scaleX*pose.scaleZ;
  return {area:width*factor,open,gridArea:open*dx*factor};
}
