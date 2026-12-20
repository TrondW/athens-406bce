// Firing yards around the Industrial District and the inner Kerameikos.
// These are interpretive sitings. The original grid reservations sometimes
// fall under an older house or staircase. Keep those reservations in the
// seeded housing pass but set the structures on clear adjacent ground.
// [east, south, bearing of the firebox, scale of the shared updraft kiln]
export const kilnPlots=[
  [-463.53,-813.82,0,0.85],
  [-465.91,-801.58,1.485,0.807],
  [-596.7,-767.18,1.4,0.927],
  [-583.13,-751.28,2.1,0.756],
  [-474.08,-776.25,4.371,0.941],
  [-451.32,-755.09,5.071,0.782],
  [-508.1,-737.07,4.985,0.881],
  [-518.75,-695.2,4.9,0.863],
  [-490.94,-698.75,5.6,0.796],
  [-579.38,-652.05,0.017,0.934],
  [-762.1,-645.54,5.429,0.755],
  [-442.79,-637.5,1.417,0.936],
  [-652.49,-613.81,1.331,0.684],
  [-799.01,-605.28,3.602,0.868],
  [-703.22,-589.96,5.088,0.876],
  [-639.64,-580.38,4.217,0.786],
  [-708.52,-584.56,4.917,0.831],
  [-823.25,-575.5,4.831,0.756],
  [-658.91,-562.28,0.034,0.93],
  [-608.34,-557.78,0.734,0.802],
  [-579.02,-561.83,0.648,0.855],
  [-713.55,-560.02,2.134,0.78],
  [-651.21,-549.33,3.619,0.777],
  [-702.66,-536.41,3.534,0.943],
  [-574.24,-535.47,4.234,0.542],
  [-690.16,-511.21,5.719,0.922],
  [-507.7,-517.72,0.136,0.814],
  [-834.29,-501.08,0.05,0.842],
  [-443.18,-493.6,6.248,0.9],
  [-641.03,-484.52,2.236,0.769],
  [-759.77,-485.19,2.15,0.945],
  [-570.22,-479.41,2.85,0.654],
  [-838.35,-467.59,5.121,0.913],
  [-629.77,-451.81,4.25,0.826],
  [-614.82,-454.96,4.95,0.829],
  [-795.15,-449.6,5.65,0.91],
  [-627.99,-417.4,0.067,0.763],
  [-678.96,-409.02,0.767,0.945],
  [-530.99,-417.3,1.467,0.768],
  [-634.09,-380.88,2.167,0.902],
  [-906.91,-367.78,2.867,0.839],
  [-503.12,-384.13,3.567,0.817],
  [-636.28,-355.24,4.267,0.92],
  [-600.86,-362.92,4.967,0.759],
  [-474.4,-377.42,1.74,0.619],
  [-890.47,-346.98,0.084,0.775],
  [-581.77,-348.42,0.784,0.891],
  [-527.35,-358.06,1.484,0.852],
  [-612.05,-337.18,0.613,0.805],
  [-764.34,-333.86,2.884,0.928],
  [-882.74,-317.48,5.155,0.756],
  [-883.07,-312.25,5.069,0.832],
  [-734.55,-296.68,4.984,0.783],
  [-431.16,-298.07,5.684,0.879],
  [-815.48,-298.47,1.672,0.865],
  [-713.11,-286.21,1.586,0.794],
].map(([x,z,rotY,k])=>({x,z,rotY,k,c:Math.cos(rotY),s:Math.sin(rotY)}));

// Bury the rough lower course in the bank. The ware floor stays level
// and the stoking channel clears the highest point along both jambs.
export function kilnBase({x,z,k,c,s},soil){
  let y=soil(x,z)-.048*k;
  for(let j=0;j<24;j++){
    const a=j*Math.PI/12;
    y=Math.max(y,soil(x+2.19*k*Math.cos(a),z+2.19*k*Math.sin(a))-.37*k);
  }
  for(const u of [-.68,0,.68])for(const v of [1.72,2.45,3.42]){
    y=Math.max(y,soil(x+k*(u*c+v*s),z+k*(v*c-u*s))-.046*k);
  }
  return y;
}

export function* kilnFootprints(){
  for(const {x,z,k,c,s,rotY} of kilnPlots){
    // Two superimposed short runs approximate the circular floor.
    for(const a of [rotY,rotY+Math.PI/4]){
      yield {cx:x,cz:z,rotY:a,halfW:1.54*k,halfD:1.54*k,fade:1.28*k};
    }
    yield {cx:x+2.57*k*s,cz:z+2.57*k*c,rotY,halfW:.66*k,halfD:.94*k,fade:1.34*k};
  }
}

export function insideWorkshop(x,z,pad){
  if(x> -420-pad||x< -920-pad||z> -250-pad||z< -835-pad)return false;
  for(const t of kilnPlots){
    const dx=x-t.x,dz=z-t.z;
    if(Math.abs(dx)>4+pad||Math.abs(dz)>4+pad)continue;
    if(dx*dx+dz*dz<(2.18*t.k+pad)**2)return true;
    if(Math.abs(dx*t.c-dz*t.s)<.68*t.k+pad&&
       Math.abs(dx*t.s+dz*t.c-2.53*t.k)<.91*t.k+pad)return true;
  }
  return false;
}

export function workshopObstacles(world,soil){
  for(const plot of kilnPlots){
    const {x,z,k,rotY,c,s}=plot,y=kilnBase(plot,soil),minY=y-.84*k,tag='prop:artisan-kiln';
    world.addCylinder({cx:x,cz:z,radius:2.16*k,minY,maxY:y+3.52*k,tag});
    world.addOBB({cx:x+2.52*k*s,cz:z+2.52*k*c,rotY,halfW:.67*k,halfD:.89*k,minY,maxY:y+1.31*k,tag});
  }
}
