// AGO 2116 fig. 1, image 2955 at 1000 × 608. Drawing axes, composite phases.
// Stop short of III and IV. Neither endpoint is an ancient route terminus.
export const picks = [[285,405],[220,406],[151,405],[79,403],[104,342],[121,281],[138,221],[161,176]];
export const corner = 3;
const dx = 708-347, dy = 50-90;
const baseline = Math.hypot(546,62)/8; // AGO 8637 fig. 20, 80 pixels per 10 metres.
const factor = baseline/(dx*dx+dy*dy);
export function local([x,y]){
  x-=347; y-=90;
  return [(dx*x+dy*y)*factor,(dx*y-dy*x)*factor];
}
const unit=([x,z])=>[x/Math.hypot(x,z),z/Math.hypot(x,z)];
const sub=([x,z],[u,v])=>[x-u,z-v];
const dot=([x,z],[u,v])=>x*u+z*v;
export function junction(width=4, grade=0){
  if(!(width>=3.5&&width<=4.5&&grade>=0&&grade<=.08)) throw RangeError('Outside study range');
  const origin=local(picks[corner]);
  const picked=picks.map(p=>sub(local(p),origin));
  // A 4 m landing clears the largest junction mitre. Smaller level turns
  // extend 0.6 m along each adjoining leg. Ramp ends are perpendicular.
  const axis=picked.slice(0,corner+1);
  const ramps=new Set(), readings=new Set(axis.map((_,i)=>i));
  for(let i=corner;i<picked.length-1;i++){
    const a=picked[i], b=picked[i+1], t=unit(sub(b,a));
    axis.push(a.map((x,k)=>x+t[k]*(i===corner?4:.6)));
    ramps.add(axis.length);
    if(i+1<picked.length-1)axis.push(b.map((x,k)=>x-t[k]*.6));
    readings.add(axis.length);axis.push(b);
  }
  const tangent=axis.slice(1).map((p,i)=>unit(sub(p,axis[i])));
  const positions=[], indices=[], stations=[];
  let climb=0;
  axis.forEach(([x,z],i)=>{
    const a=tangent[i-1]??tangent[0], b=tangent[i]??a;
    if(ramps.has(i))climb+=Math.hypot(...sub(axis[i],axis[i-1]));
    const normal=([u,v])=>[v,-u];
    const n=normal(a), m=normal(b);
    // Intersect two offset lines, preserving both requested perpendicular widths.
    const halfA=i<=corner?width/2:2, halfB=i<corner?width/2:2;
    const d=dot(n,m);
    const along=Math.abs(d-1)<1e-10?0:(halfB-halfA*d)/dot(a,m);
    const offset=[n[0]*halfA+along*a[0],n[1]*halfA+along*a[1]];
    stations.push({x,z,climb,reading:readings.has(i)});
    for(const sign of [-1,1])positions.push(x+sign*offset[0],climb*grade,z+sign*offset[1]);
    if(i){
      const k=i*2;
      indices.push(k-2,k,k-1,k-1,k,k+1);
    }
  });
  return {positions,indices,stations,origin};
}
