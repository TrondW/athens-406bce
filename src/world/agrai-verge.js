// The retaining wall on the slope below the Ilissos temple projects
// beyond the three visible steps. Follow the bearing of that footing
// for both the damp soil edge and the low grass outside the coping.
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {originX,originZ,planSpan} from '../city/house-approaches.js';
import {RNG} from '../core/rng.js';

const {enu:[x,z],bearingDeg,W,L}=MONUMENTS_406BCE.artemis_agrotera;
const angle=bearingToRotY(bearingDeg),c=Math.cos(angle),s=Math.sin(angle);
// The upper retaining course projects 2.1 m, then the lip another 0.4 m.
const half=W/2+2.5,end=L/2+2.5;

export function shadeAgrai(chart){
  const {width:n,data}=chart.image;
  const step=planSpan/n;
  const span=Math.ceil((Math.hypot(half,end)+2.4)/step);
  const col=Math.floor((x-originX)/step),row=Math.floor((z-originZ)/step);
  for(let j=Math.max(1,row-span);j<=Math.min(n-2,row+span);j++){
    for(let i=Math.max(1,col-span);i<=Math.min(n-2,col+span);i++){
      const dx=originX+(i+.5)*step-x,dz=originZ+(j+.5)*step-z;
      const u=c*dx-s*dz,v=s*dx+c*dz;
      const corner=Math.max(0,Math.abs(u)-half),side=Math.max(0,Math.abs(v)-end);
      const r2=corner*corner+side*side;
      const run=1.43+.28*Math.sin(2*u+.7*v)+.27*Math.cos(.8*u-1.47*v);
      if(r2>run*run)continue;
      const k=2*(j*n+i),contact=1-r2/(run*run);
      data[k]=Math.max(data[k],Math.round(159*contact**3));
      data[k+1]=Math.max(data[k+1],Math.round(119*contact));
    }
  }
  chart.needsUpdate=true;
}

// Irregular clumps below the long sides, with shorter cuts at the
// corners. Keep the whole approach clear in front of the stair cheeks.
export function agraiTufts(spots,soil){
  const rng=new RNG('Agrai / limestone verge');
  for(const sign of [-1,1])for(let i=0;i<14;i++){
    const cross=i>=10;
    const along=cross?(i-11.5)*2.45+rng.range(-.92,.92):
      (i-4.5)*2.3+rng.range(-.91,1.1);
    const spread=rng.range(.34,1.57);
    const mature=rng.random()**1.8;
    const tint=rng.pick([0xb19a66,0xb19455,0x9c8949,0x898044,0xb69e61]);
    const count=rng.int(7,15);
    for(let j=0;j<count;j++){
      const [a,b]=rng.disk();
      const line=along+a*1.67;
      const offset=spread+.94*b+.33*a;
      const u=cross?line:sign*(half+offset),v=cross?sign*(end+offset):line;
      if(offset<.49||(v>0&&Math.abs(u)<3.5))continue;
      const px=x+c*u+s*v,pz=z-s*u+c*v;
      const size=rng.range(.42,.89)*(1-.42*(a*a+b*b));
      const rise=size*(.83+.69*mature)*rng.range(.76,1.15);
      spots.push({x:px,z:pz,y:soil(px,pz),size,rise,tint,wind:.13*sign,
        yaw:rng.random()*2*Math.PI,gain:rng.range(.65,1.07)});
    }
  }
}
