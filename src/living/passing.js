// Move the southern listener from the Agora conversation to the loose
// flowers. Only do this after the seeded population has been laid out, so
// leaving an aisle for Thaleia does not reshuffle the rest of the city.
export function placeGarlandShopper(actors, canPlaceAt) {
  const shopper = actors.find(a => a.kind === 'circle' && a.isPaired &&
    Math.hypot(a.x + 358, a.z + 470.9) < .18);
  if (!shopper) return;
  for (const [x,z] of [[-360.36,-470.89],[-360.69,-471.45],[-360.06,-470.56]]) {
    if (!canPlaceAt(x,z,.92)) continue;
    shopper.x=x;
    shopper.z=z;
    shopper.yaw=Math.atan2(-359.72-x,-471.69-z);
    shopper.isPaired=false;
    // Use the veiled model instead of Thaleia's hairstyle and belted dress.
    shopper.archIdx=4;
    shopper.chiton=0xd8bb8b;
    shopper.mantle=0x874433;
    break;
  }
}

// Estimate the direction of an encounter in the player's moving frame.
// Once a walker has chosen a shoulder to pass on, keep it until the two
// are clear of one another. A radial push reverses as they pass the eye.
export function passPlayer(actor,time,dx,dz,yaw){
  const r2=dx*dx+dz*dz;
  let state=actor.passing;
  if(r2>=3.6*3.6 && !state)return null;
  const dt=state?time-state.time:0;
  if(!state || dt<0 || dt>.45){
    if(r2>=3.6*3.6)return actor.passing=null;
    state=actor.passing={time,dx,dz,nx:0,nz:0,offset:0,x:0,z:0};
  }
  const r=Math.sqrt(r2);
  const u=Math.max(0,Math.min(1,(3.55-r)/2.5));
  const weight=u*u*(3-2*u);
  if(!state.nx&&!state.nz&&weight>0){
    // Use relative motion for oblique crossings. For a fresh arrival
    // there may be no previous position, so start across the lane.
    let vx=dx-state.dx,vz=dz-state.dz;
    let speed=Math.hypot(vx,vz);
    if(!speed&&r>2.85) return state;
    if(speed<1e-5){
      vx=Math.sin(yaw);vz=Math.cos(yaw);speed=1;
    }
    const side=dx*vz-dz*vx>=0?1:-1;
    state.nx=side*vz/speed;
    state.nz=-side*vx/speed;
  }
  const gap=dx*state.nx+dz*state.nz;
  const target=Math.min(1.01,Math.max(0,.94-gap))*weight;
  // Limit the rate of the sidestep even if the player suddenly turns.
  const step=1.56*Math.max(0,Math.min(.085,dt));
  const delta=target-state.offset;
  state.offset+=dt<=0||dt>.45?delta:Math.max(-step,Math.min(step,delta));
  state.x=state.nx*state.offset;
  state.z=state.nz*state.offset;
  state.time=time;state.dx=dx;state.dz=dz;
  if(r>=3.6 && !state.offset)return actor.passing=null;
  return state;
}
