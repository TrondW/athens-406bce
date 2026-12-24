// Temple in the City Eleusinion, above the Panathenaic Way. Its foundation is
// 11.00 by 17.70 m, with a large room to the south and a narrow one behind
// (Thompson, Hesperia 29, 1960, pp. 334-338, fig. 3). Nothing above the
// foundation stands. Four Ionic columns at each end follow the restoration in
// Miles, Agora XXXI, known here from a summary. Column height, spacing and
// mouldings are fitted. The doors are shut, as what was inside was not told.
export const eleusinionTemple={x:-158,z:-232,W:9.56,L:16.26,colH:6.5,D:.8,steps:3,stepH:.29,tread:.36};
export function eleusinionOptions(){
  const {W,L,colH,D,steps,stepH,tread}=eleusinionTemple,ax=W/2-.6*D,t=.62,z1=L/2-2.55;
  return {name:'agora:EleusinionTemple',order:'ionic',porch:4,amphi:true,W,L,colH,D,steps,stepH,tread,
    plan:{xs:[-ax,-1.36,1.36,ax],zP:L/2-.6*D,z0:-z1,z1,cw:2*ax+D*.86,t,doorW:1.9,frontAntae:1.1,backAntae:.9,solidBack:true,eastSwing:0},
    variant:'pentelic',roofTint:0xe4ddcf,frieze:'plain',detail:.85,flankStatues:false,seed:31};
}
