// Scenic dedications on the shoulders of the sacred walk. The steepest
// banks get a shorter vine bay, keeping the clear headroom at full height.
const sites=positions=>positions.map(([x,z,rotY,span=1])=>({x,z,rotY,span}));
export const shadedSeats=sites([
  [24.44,101,.08,.64],[40,99.92,.12,.73],[32,115.52,.06,.86],[45,114.96,.10,.73],
  [120.72,80.08,1.47,.64],[127.42,107.04,.16,.64],[143.08,90.96,.39,.64],
  [-41.48,100.44,.04,.64],[20,91.68,-.05,.64],
]);
export const hillsideAltars=sites([
  [40,93.08,1.71],[150.16,88.32,-.84],[-6.64,92.8,1.63],
]);
export const hillsideTripods=sites([
  [61.2,84.72,0],[63.72,85.04,.03],[115.8,77.76,1.04],[129.42,79.96,1.56],
  [143.06,82.56,2.08],[130.79,110.71,3.07],[128.41,111.19,3.12],
]);
export const boundaryStones=sites([
  [-143.17,76.56,Math.PI+.42],[-64,89.95,Math.PI+.08],[-38,90.73,Math.PI+.04],
  [12,90.34,Math.PI-.06],[47.32,86.24,Math.PI+.16],[99.07,66.37,.02],
  [132,79.51,Math.PI-.14],[132.64,116.49,-.25],[179.71,68.47,-.18],
  [216.29,69.68,Math.PI-.45],[224.22,113.83,-.35],[230.24,52,-.15],
  [-427.73,-516.88,.35],[-410,-340,.15],[-380.61,-518.83,.08],
]);

export function arborJar({x,z,rotY,span}){
  const c=Math.cos(rotY),s=Math.sin(rotY);
  return {x:x+span*(2.12*c+.9*s),z:z+span*(.9*c-2.12*s)};
}

export function peripatosObstacles(world,ground){
  for(const [sites,w,d,z0,top,kind] of [
    [boundaryStones,.34,.21,0,1.62,'horos'],[hillsideTripods,.88,.88,0,4.35,'prize'],
    [hillsideAltars,1.45,1.515,.365,4.48,'altar'],
  ])for(const site of sites){
    const y=ground(site.x,site.z);
    world._addLocalOBB(site,0,z0,w,d,y-1,y+top,'peripatos:'+kind);
  }
  // Let the visitor walk through both bays of each trellis.
  for(const site of shadedSeats){
    const {x,z,span}=site,y=ground(x,z);
    for(const u of [-2.852,2.852])for(const v of [-1.936,1.936])
      world._addLocalOBB(site,u*span,v*span,.16*span,.16*span,y-.9,y+3.15,'peripatos:post');
    world._addLocalOBB(site,0,0,1.52*span,.28,y-.5,y+.53,'peripatos:bench');
    const jar=arborJar(site),foot=ground(jar.x,jar.z);
    world.addCylinder({cx:jar.x,cz:jar.z,radius:.265,minY:foot-.09,maxY:foot+.75,
      tag:'peripatos:jar',blocksCamera:false});
  }
}
