// Refit a whole conversation after the seeded placements. Keeping its
// original offsets and headings keeps both speakers facing each other.
export function fitStreetGroups(groups,layout,canPlaceAt,reserved=[]){
  if(!layout?.houseColliders&&!reserved.length)return;
  const cells=new Map(),key=(i,j)=>4096*i+j;
  const cell=x=>Math.floor(x/24);
  // Index only cells in range of a candidate group or its 15 m search.
  for(const group of groups)for(const a of group){
    const i=cell(a.x??a.cx),j=cell(a.z??a.cz);
    for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)cells.set(key(u,v),[]);
  }
  function index(plot){
    const {cx,cz,halfW,halfD}=plot;
    // Include the full wandering circuit even in the neighbouring cell.
    const r=halfW+halfD+6;
    for(let i=cell(cx-r);i<=cell(cx+r);i++)for(let j=cell(cz-r);j<=cell(cz+r);j++){
      cells.get(key(i,j))?.push(plot);
    }
  }
  for(const p of reserved)index(p);
  for(const p of layout?.houseColliders??[]){
    index(p);
    if(p.fixtures)for(const f of p.fixtures)index(f);
  }
  for(const p of layout?.stairBases??[])index(p);
  const moved=[];
  function clear(a,u,v,search){
    const x=(a.x??a.cx)+u,z=(a.z??a.cz)+v;
    const r=a.kind==='wander'?a.wanderR:0;
    const list=cells.get(key(cell(x),cell(z)));
    if(list)for(const {cx,cz,halfW,halfD,rotY} of list){
      const dx=x-cx,dz=z-cz;
      const c=Math.cos(rotY),s=Math.sin(rotY);
      const pad=.52+r*(Math.abs(c)+Math.abs(s));
      if(Math.abs(dx*c-dz*s)<halfW+pad&&Math.abs(dx*s+dz*c)<halfD+pad)return false;
    }
    if(!search)return true;
    if(!canPlaceAt(x,z,1.54))return false;
    return !moved.some(p=>Math.hypot(p.x-x,p.z-z)<1.45+r+p.r);
  }
  for(const group of groups){
    if(group.every(a=>clear(a,0,0,false)))continue;
    search:for(let i=1;i<=30;i++)for(let j=0;j<24;j++){
      const angle=j*Math.PI/12;
      const u=.5*i*Math.cos(angle),v=.5*i*Math.sin(angle);
      if(!group.every(a=>clear(a,u,v,true)))continue;
      for(const a of group){
        if(a.x!==undefined){a.x+=u;a.z+=v}
        if(a.cx!==undefined){a.cx+=u;a.cz+=v}
        moved.push({x:a.x??a.cx,z:a.z??a.cz,r:a.kind==='wander'?a.wanderR:0});
      }
      break search;
    }
  }
}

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
