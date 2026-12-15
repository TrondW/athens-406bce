// One tie collects a narrow band of warp at the unfinished edge. The two
// banks hang on opposite sides of the shed, staggered to avoid touching.
export function loomWarp(z){
  const ties=[];
  for(let i=0;i<22;i++){
    const x=(i-10.5)*.1;
    const top=.772+.038*(i%2)+.012*Math.sin(4.12*i);
    const plane=z+(i%2?.075:-.039);
    const ends=[];
    for(let j=0;j<6;j++)ends.push([x+(j-2.5)*.016,.944,z+.02]);
    ties.push({knot:[x,top-.006,plane],foot:[x,top-.124,plane],ends});
  }
  return ties;
}
