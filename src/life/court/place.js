// The panel's court in the walled yard north-east of the square, in a frame of
// its own: u runs along the back wall, v from the benches out to the gate. The
// yard and its benches are built by src/city/lost-sites.js ('lost-lawcourt')
// and world/sanctuary-kit.js (jury); a test holds the two together.
const at=[-229.39316712864004,-436.0952241350584],angle=-1.8515909217897255,c=Math.cos(angle),s=Math.sin(angle),mid=[9,8.2];
export const court=(u,v)=>[at[0]+c*(u-mid[0])+s*(v-mid[1]),at[1]-s*(u-mid[0])+c*(v-mid[1])];
/** The way the jurors look: from the benches towards the gate. */
export const courtYaw=angle;
/** Places on the benches: [x,z,height above the yard,yaw]. Four rows in front, four steps on each side. */
export function benches(){
  const out=[];
  [-5.4,-4.3,-3.2,-2.1].forEach((z,i)=>{for(const side of [-1,1])for(let x=-2.85;x<=2.86;x+=.57)out.push([...court(9+side*3.8+x,8.2+z),.22*(3-i),angle])});
  for(const side of [-1,1])for(let i=0;i<4;i++)for(let z=-2.2;z<=2.21;z+=.55)out.push([...court(9+side*(7.3-.95*i),8.2+z+.1),0,angle-side*Math.PI/2]);
  return out;
}
