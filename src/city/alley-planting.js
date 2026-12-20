// +Z points south. In summer a wall shields its northern foot around
// noon. Weight only this component so opposite E/W faces stay balanced.
export const shadeAtFoot = normalZ => .5-.5*normalZ;

// Keep the walked strip between opposing foundations open. Work in
// the actual rotated rectangles, including the corner of a projecting
// terrace. A house and its own plinth face the same way, so they can't
// form a false alley. Return the available radius at a proposed root.
export function alleyPlanting(footings){
  const grid=new Map(),width=3.36,cell=x=>Math.floor(x/12);
  for(const {cx,cz,rotY,halfW,halfD} of footings){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    const w=Math.abs(c)*halfW+Math.abs(s)*halfD+width;
    const d=Math.abs(s)*halfW+Math.abs(c)*halfD+width;
    const box={cx,cz,c,s,halfW,halfD};
    for(let i=cell(cx-w);i<=cell(cx+w);i++)for(let j=cell(cz-d);j<=cell(cz+d);j++){
      const key=i+1024*j;
      if(!grid.has(key))grid.set(key,[]);
      grid.get(key).push(box);
    }
  }
  const ax=[],az=[],distance=[];
  return (x,z)=>{
    const nearby=grid.get(cell(x)+1024*cell(z));
    if(!nearby)return Infinity;
    let count=0,limit=Infinity;
    for(const {cx,cz,c,s,halfW,halfD} of nearby){
      const dx=x-cx,dz=z-cz;
      const u=c*dx-s*dz,v=s*dx+c*dz;
      const a=u-Math.min(halfW,Math.max(-halfW,u));
      const b=v-Math.min(halfD,Math.max(-halfD,v));
      const r2=a*a+b*b;
      if(r2>=width*width)continue;
      if(r2===0)return 0;
      const r=Math.sqrt(r2),nx=a*c+b*s,nz=b*c-a*s;
      for(let i=0;i<count;i++){
        const span=r+distance[i];
        if(span>width||nx*ax[i]+nz*az[i]>-.60*r*distance[i])continue;
        const edge=Math.min(r,distance[i]);
        // Leave at least 1.2 metres between crowns. Only short tufts
        // take hold in the thin strip of soil below each wall.
        limit=Math.min(limit,.22,span*.5-.6-edge,.64-edge);
        if(limit<.11)return 0;
      }
      ax[count]=nx;az[count]=nz;distance[count++]=r;
    }
    return limit;
  };
}
