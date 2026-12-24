// Where the hero's house stands: the gap of 16.8 m beside Myrto's house on the
// west side of the potters' street inside the Dipylon (block
// inner-kerameikos-1-b762). No house was removed for it; only the yard wall
// that closed the gap gives way to the house's own.
//
// The plot has a frame of its own: x runs north along the street (towards
// Myrto's), z out into the street, y=0 is the level floor. The street line is
// z=0. This file is plain numbers, for the soil, the plants and the tests.
export const HOME={
  x:-613.2058,z:-772.3989,yaw:1.8718318311335687,level:52.95,
  west:-8.32,east:8.32,back:-12.55,front:-.02,
  // The ends of the yard wall that stood here (cityPlan().blocks).
  wall:[[-615.6963978679521,-780.42123998368],[-610.7152886842248,-764.3766598614147]],
};
const c=Math.cos(HOME.yaw),s=Math.sin(HOME.yaw);
/** From the frame of the plot to the city, and back. */
export const homeAt=(x,z)=>[HOME.x+x*c+z*s,HOME.z-x*s+z*c];
export const inHome=(x,z)=>{const a=x-HOME.x,b=z-HOME.z;return [a*c-b*s,a*s+b*c]};
export const homeYaw=yaw=>HOME.yaw+yaw;
export const onPlot=(x,z,more=0)=>{const [u,v]=inHome(x,z);return u>HOME.west-more&&u<HOME.east+more&&v>HOME.back-more&&v<HOME.front+more};
/** The level floor for feet; null beyond the plot. */
export const homeFloor=(x,z)=>x<-630||x>-600||z<-790||z>-760||!onPlot(x,z)?null:HOME.level;
/** The soil is opened under the floor. */
export const homeHole=()=>[[[HOME.west,HOME.back],[HOME.east,HOME.back],[HOME.east,HOME.front],[HOME.west,HOME.front]].map(p=>homeAt(...p))];
/** Is this the yard wall that the house replaces? */
export const homeWall=(a,b)=>Math.hypot(a[0]-HOME.wall[0][0],a[1]-HOME.wall[0][1])<.05&&Math.hypot(b[0]-HOME.wall[1][0],b[1]-HOME.wall[1][1])<.05;
/** The same ground as one box, so that nothing is sown or set down on it. */
export const homeBase=()=>{const [cx,cz]=homeAt((HOME.west+HOME.east)/2,(HOME.back+HOME.front)/2);
  return {cx,cz,rotY:HOME.yaw,halfW:(HOME.east-HOME.west)/2,halfD:(HOME.front-HOME.back)/2}};
