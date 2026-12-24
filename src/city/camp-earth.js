import {declareFinish} from '../materials/finish.js';
import {MeshBuilder} from '../arch/geom.js';
import {looseStone} from '../arch/loose-stone.js';
import {mulberry32} from '../core/rng.js';
import {atticaGround} from '../world/attica-ground.js';
import {campRow,campPoint} from './long-wall-camp.js';
import {campContact} from './camp-contacts.js';
import {paint,paintedMesh} from './household-objects.js';

// A shallow bank of swept soil and occasional stones hold down the
// cloth. Follow the canvas folds, leaving space for feet at the flap.
function bank(m,ground,rng,site,i){
  const {half:w,depth:d}=site;
  const strip=(start,end,n,nx,nz,at)=>{
    const phase=6.28*rng();
    for(let j=0;j<=n;j++){
      const u=j/n,t=start+(end-start)*u,[x,z]=at(t);
      const drift=.4+.23*Math.cos(phase+11*u)+.37*rng();
      const h=!j||j===n?-.026:.026+.073*drift;
      const k=m.count;
      const edge=(r,lift,slope,light)=>{
        const a=x+nx*r,b=z+nz*r;
        m.v(a,ground(a,b)+lift,b,nx*slope,1,nz*slope,paint(0xf6e2c6,light));
      };
      edge(-.086,h,.51,.081);
      edge(.042+.098*drift,h*.62,.27,.31+.17*rng());
      edge(.24+.27*drift+.14*rng(),-.023,0,.74+.27*rng());
      if(j)for(let a=k;a<k+2;a++)m.q(a-3,a-2,a+1,a);
    }
  };
  const weight=(x,z,r)=>{
    campContact(site,x,z,.71*r);
    looseStone(m,x,z,ground,r,r*(.46+.24*rng()),paint(0xfff2e1,.86+.58*rng()),rng);
  };
  strip(w+.16,-w-.16,9,0,-1,x=>[x,-d]);
  for(const side of [-1,1]){
    strip(side*(d+.12),-side*(d+.12),14,side,0,z=>{
      const t=.5+.5*z/d;
      return [side*(w+.072*Math.sin(30*t+i)*Math.sin(Math.PI*t)),z];
    });
    strip(side===1?.69:-w-.14,side===1?w+.14:-.69,6,0,1,x=>[x,d]);
    for(const end of [-1,1]){
      const x=side*(w+.16),z=end*(d-.12-.26*rng());
      weight(x,z,.159+.072*rng());
      for(let j=0;j<3;j++){
        weight(x+side*(.19+.37*rng()),z+.83*(rng()-.5),.044+.074*rng());
      }
      if(rng()<.6)weight(side*(w+.62),end*(d+.31),.104+.045*rng());
    }
    if(side!==site.shade)weight(side*(w+.147),d*(rng()-.5),.156+.085*rng());
  }
}

export function campEarth(){
  const m=new MeshBuilder(),rng=mulberry32(406279);
  const cx=-1290,cz=228,cy=atticaGround(cx,cz);
  for(const [i,site] of campRow.entries()){
    const y=atticaGround(site.x,site.z);
    m.push().translate(site.x-cx,y-cy,site.z-cz).rotateY(site.rotY);
    bank(m,(u,v)=>atticaGround(...campPoint(site,u,v))-y,rng,site,i);
    m.pop();
  }
  const mesh=paintedMesh(m,'long-walls:packed-earth');declareFinish(mesh.material,{kind:'earth'});
  mesh.position.set(cx,cy,cz);
  mesh.userData.streetDetailMaxDist=175;
  mesh.castShadow=mesh.userData.castShadow=false;
  return mesh;
}
