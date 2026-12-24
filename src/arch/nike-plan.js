// Paired Ionic fronts, but a single entrance. The east wall is replaced by
// two piers. YSMA's restoration plan and Ione Mylonas Shear, Kallikrates, p. 401.
// Dimensions of the opening, lattice and closed doors are interpretations.
import {columnInfo} from './orders.js';
import {columnAxes} from './temple.js';
import {boxC} from './geom.js';

export function nikePlan({W,L,colH}){
  const {D}=columnInfo({order:'ionic',height:colH});
  const e=.6*D;
  return {xs:columnAxes(W-2*e,4,1),zP:L/2-e,radius:D*.69,
    cw:W-.30,t:.5,z0:-L/2+1.70,z1:L/2-1.67,doorW:1.4,
    openCeiling:true,solidBack:true,frontAntae:0,backAntae:0,screen:eastScreen};
}

function eastScreen(B,{cw,t,z1,h,doorW,doorH}){
  const width=.46,edge=cw/2-t,opening=doorW/2;
  const z=z1-t/2,span=edge-opening-width;
  for(const sign of [-1,1]){
    const x=sign*(opening+width/2);
    boxC(B.marble,x,(h-.23)/2,z,width,h-.23,t,.009);
    boxC(B.marble,x,h-.18,z,width+.058,.10,t+.075,.008);
    boxC(B.marble,x,h-.065,z,width+.11,.13,t+.14,.009);
    const mid=sign*(edge-span/2);
    boxC(B.marble,mid,.09,z,span,.18,t,.009);
    const grilleHeight=h-.46;
    for(let i=1;i<8;i++)boxC(B.bronze,sign*(edge-span*i/8),.18+grilleHeight/2,z,
      .017,grilleHeight,.02,.002);
    for(let i=0;i<=6;i++)boxC(B.bronze,mid,.19+(grilleHeight-.02)*i/6,z,
      span,.025,.032,.003);
    boxC(B.marble,mid,h-.14,z,span,.28,t,.008);
  }
  boxC(B.marble,0,(h+doorH)/2,z,doorW,h-doorH,t,.008);
  boxC(B.marble,0,doorH+.09,z1+.02,doorW+.25,.18,.12,.01);
}
