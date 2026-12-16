// The pitched roofs and individual households are interpretive. Leave
// an open strip beside the Piraeus road and passages to the wall.
export const campRow=[
  [-1217.4,236.9,.94,2.73],[-1225.54,234.46,1.06,2.92],
  [-1234.4,231.3,.84,2.63],[-1243.6,229.28,1.14,3.04],
  [-1257.88,219.22,1.05,2.97],[-1270.45,219.9,.88,3.08],
  [-1279.65,211.12,1.08,2.69],[-1289.3,218,1.07,2.91],
  [-1335.4,226.4,.92,-2.52],[-1344.8,233.7,1.14,-2.47],
  [-1354.88,240.15,.92,-2.44],[-1365.16,246.05,.95,-2.28],
  [-1381.47,263.38,1.08,-2.30],
].map(([x,z,scale,rotY],i)=>({
  x,z,rotY,scale,half:scale*(1.75+.13*(i%4)),depth:scale*(1.92+.12*(i%5)),
  eave:scale*(.89+.085*(i%3)),peak:scale*(2.33+.11*(i%4)),
  shade:i%3===1?-1:i%3===0?1:0,
}));

// Local axes follow the ridge with the doorway on +Z.
export function campPoint({x,z,rotY},u,v){
  const c=Math.cos(rotY),s=Math.sin(rotY);
  return [x+u*c+v*s,z-u*s+v*c];
}

export function campClearance(world,ground){
  for(const p of campRow){
    const {half,depth,peak,shade}=p;
    const y=ground(p.x,p.z);
    const wall=(u,v,w,d)=>world._addLocalOBB(p,u,v,w,d,y-1,y+peak,'camp:fabric');
    wall(0,-depth,half,.05);
    for(const side of [-1,1]){
      wall(side*half,0,.052,depth);
      wall(side*(half+.61)/2,depth,(half-.61)/2,.052);
      if(side===shade)for(const v of [-1.1,1.1])
        world._addLocalCyl(p,side*(half+1.34),v,.045,y-1,y+1.5,'camp:post');
    }
  }
}
