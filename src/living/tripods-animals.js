import {streetPose,packDonkey} from './market-stock.js';

// The edge of the cart apron lies up to 9 cm above the terrain sampled
// by walkers. The nearby low scans must sit on the triangles we draw.
// Set the full tangent pose once, including the contact shadow. A later
// crowd refresh can then use the same world-space elevation.
export function tripodsAnimals(ground){
  function seat(x,z,yaw,sc,tint=0xffffff){
    const {ry,...pose}=streetPose(ground,x,z,yaw,sc);
    return {...pose,yaw:ry,tint};
  }
  return {
    // Keep the panniers in the loading alley between the two courtyard
    // houses. The corner north of the alley is part of Nikias's front wing.
    donkey_laden:[seat(packDonkey.x,packDonkey.z,packDonkey.ry,packDonkey.sc)],
    dog_standing:[seat(216.9,57.7,.65,.96)],
    dog_resting:[seat(215.45,56.45,1.22,1)],
    cat_resting:[seat(220.55,59.45,-2.1,1.08)],
    chicken_peck:[
      seat(215.8,59,.85,.98,0xfff0d0),
      // Keep the russet hen's head clear of the kid's sweeping horn.
      seat(216.06,58.42,-1.43,.96,0xc87446),
      seat(216.4,57.7,-.55,.94,0x6e7682),
    ],
    chicken_stand:[seat(215.9,57.9,-1.65,.98)],
    pigeon_pecking:[seat(218.12,56.96,.75,1.05),seat(218.28,56.18,.45,1.02,0xeef0f2)],
    // Stay on the soil side of the raised kerb beside the offerings.
    pigeon_perched:[seat(218.64,55.86,-1.55,1,0xf4f2ee)],
  };
}
