// Walls of Kerameikos Z2, shared by the builder and by the floors underfoot.
// A fitted hypothesis: see kerameikos-z.js and docs/KERAMEIKOS_Z.md.
// Long outside wall parallel to the local city curtain. Negative local z
// faces the alley by the river. Leave the forecourt open on the same side.
const rotY=-Math.atan2(130,157);
// Register against the gate wall, retaining the surveyed bank order.
const origin=[-730.078,-703.217];
export const wings=[
  // [west, east, front, back, turn of court-facing facade, doors from facade centre]
  [-8,-3.55,-7.8,6.2,1,[-4.9,-1.6]],
  [-3.55,3.3,-4.7,-.35,0,[-1.72,1.87]],
  [9.1,13.7,-1.2,6.2,-1,[-1.7,1.3]],
  [-8,13.7,6.2,10.65,2,[-4.15,-.52,3.3]]
];
// INTERPRETATION from here on: the excavated rooms cannot be told apart by use
// in what is published without the large plan. Each wing is divided by light
// crosswalls, its doors stand open, and it holds what a big house of about 410
// may have held. [x0,z0,x1,z1, distance of the opening]
export const divisions=[[-8,-3.1,-3.55,-3.1,1.1],[-8,2.4,-3.55,2.4],[-.1,-4.7,-.1,-.35],[9.1,2.35,13.7,2.35],
  [-3.6,6.2,-3.6,10.65,2.9],[1.5,6.2,1.5,10.65],[5.25,6.2,5.25,10.65],[9.4,6.2,9.4,10.65,1.3]];

// The same rooms in the form that quarter-rooms.js reads: lines are the
// middles of walls, 0.42 m thick outside and 0.28 m between rooms.
const T=.42,half=T/2;
const within=([l,r,f,b],[x,z,u,v])=>(x+u)/2>l&&(x+u)/2<r&&(z+v)/2>f&&(z+v)/2<b;
export const zPlan={
  id:'east-z2',origin,rotY,outer:T,inner:.28,
  // The verge of the street lies under the south range, so these floors are
  // made up to their highest corner instead of being cut into the slope.
  raised:([,t])=>t>6?.135:.045,
  wings:wings.map(w=>({rect:[w[0]+half,w[2]+half,w[1]-half,w[3]-half],doors:[],
    partitions:divisions.filter(d=>within(w,d)).map(([x,z,u,v])=>[x,z,u,v])})),
  edges:[],
  doors:[
    ...wings.flatMap(([l,r,f,b,quarter,doors])=>doors.map(u=>{
      const yaw=quarter*Math.PI/2,out=(quarter%2?r-l:b-f)/2-half;
      return {at:[(l+r)/2+Math.cos(yaw)*u+Math.sin(yaw)*out,(f+b)/2-Math.sin(yaw)*u+Math.cos(yaw)*out],
        n:quarter%2?[1,0]:[0,1],width:1.07,T};
    })),
    ...divisions.filter(d=>d[4]).map(([x,z,u,v,s])=>x===u?{at:[x,z+s],n:[1,0],width:1,T:.28}:{at:[x+s,z],n:[0,1],width:1,T:.28}),
  ],
};
