// The hut between the Long Walls, on the city wall's side of the road just
// where the bank begins. Everything that belongs to it is measured from its
// middle: u along the road toward the city, v out toward the road. No imports:
// the story asks here for places, the night builds it.
const at=[-2502.2,1069.8],along=[.924,-.383],out=[.383,.924];
export const hutYaw=Math.atan2(out[0],out[1]);
export const hutAt=(u,v)=>[+(at[0]+along[0]*u+out[0]*v).toFixed(2),+(at[1]+along[1]*u+out[1]*v).toFixed(2)];
/** The stone in the corner, and the top of it, where the lamp stands. */
export const stone={u:-.95,v:-.35,h:.46};
