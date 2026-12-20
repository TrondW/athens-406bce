// Ministry of Culture, Parthenon Alive, Archaic temple of Dionysus.
// The envelope, order and distyle arrangement are reported. Internal
// divisions, restored heights and the adaptation to this DEM are fitted.
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';

export function archaicDionysusPlan(ground){
  const {enu:[x,z],bearingDeg,W,L}=MONUMENTS_406BCE.dionysus_sanctuary;
  const rotY=bearingToRotY(bearingDeg),c=Math.cos(rotY),s=Math.sin(rotY);
  const point=(a,b)=>[x+a*c+b*s,z-a*s+b*c];
  const h=(a,b)=>ground(...point(a,b));
  let low=Infinity,high=-Infinity;
  for(let i=-5;i<=5;i++)for(let j=-8;j<=8;j++){
    const y=h(i*(W+.4)/10,j*(L+.4)/16);
    low=Math.min(low,y);high=Math.max(high,y);
  }
  const floor=high+.235;
  const ax=W/2-.53,end=L/2-.55,height=4.25,diameter=.84,wall=.66;
  const porchZ=3.0,columns=[-ax/3,ax/3];
  const stair={width:3.02,tread:.345,start:L/2,count:1};
  for(;stair.count<24;stair.count++){
    stair.toe=stair.start+stair.count*stair.tread;
    const feet=[-1.51,0,1.51].map(u=>h(u,stair.toe+.015));
    stair.rise=(floor-Math.min(...feet))/(stair.count+1);
    if(stair.rise<=.192)break;
  }
  const obstacles=[
    // Closed inner room, two projecting side walls and anta returns.
    [0,(porchZ-end)/2,W-.4,porchZ+end+wall,'cella'],
  ];
  for(const sign of [-1,1]){
    obstacles.push([sign*ax,(porchZ+end)/2,wall,end-porchZ,'wall']);
    obstacles.push([sign*ax,end,.87,.87,'anta']);
    // Stop lateral shortcuts from the earth into a high stone plinth.
    obstacles.push([sign*(stair.width/2+.145),(stair.toe+stair.start)/2,
      .29,stair.toe-stair.start,'stair']);
    obstacles.push([sign*(W+stair.width)/4,L/2-.065,(W-stair.width)/2,.17,'edge']);
  }
  return {x,z,W,L,rotY,c,s,point,low,high,floor,ax,end,height,diameter,wall,
    porchZ,columns,stair,obstacles};
}
