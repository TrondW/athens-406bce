// Metres in the street. Leave the inside corner of the table visible
// between the copyist and the awning pole on the approach from the south.
export const copyistStand=Object.freeze({x:221.15,z:61.41,yaw:-1.34});
// The listener in the circle beside the tripod turns toward Lykon.
export const chorusListener=Object.freeze({x:216.25,z:54.45,yaw:-2.20});
export const jarVisit=Object.freeze([221.20,60.26,-1.243,-.557]);

// Shared capture bounds for the vendor, shade poles and boards.
export const atStand=(x,z)=>x>=220 && x<=225 && z>=56 && z<=62;

export function marketArrival(aspect=16/9){
  const x=218.24,z=62.83;
  const bearing=Math.atan2(copyistStand.x-x,z-copyistStand.z);
  // Keep the copyist on the right of the frame as the display narrows.
  // At portrait aspect, look over the table toward the open lane.
  const half=Math.atan(Math.tan(28*Math.PI/180)*aspect);
  const yaw=Math.min(-.526, -bearing+Math.max(0,.82*half-.055));
  return [x,z,yaw,-.105];
}

// Camera offsets from the foot ring, shared by the game and street set.
export function hydriaView(seconds,aspect,wide){
  const yaw=-1.097+.125*Math.sin(seconds*.51);
  const s=Math.sin(yaw),c=Math.cos(yaw),shift=wide ? .105*aspect : 0;
  // Leave the bottom half for the caption on a phone. The old tilt
  // pushed the near edge of the lip above the top of the frame.
  const radius=wide ? .685 : .83*Math.max(1,.42/aspect);
  return {
    eye:[radius*s,.338,radius*c], target:[shift*c,wide ? .224 : -.16,-shift*s],
    focus:radius-.128, vfov:wide ? 53 : 82,
  };
}
