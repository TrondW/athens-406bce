// The same petioles, folded blades and Blender oat ribbons as the larger
// civic and street forms. Keep each small enough for the instanced margins.
import {RNG} from '../core/rng.js';
import {linear,species} from '../plants/species.js';
import {builder,faceFoliage,oatRibbons,mallowClump,summerSage} from '../world/civic-plants.js';

function yardGrass(r){
  const m=builder(),{position,normal,uv,index}=oatRibbons;
  const f=species.grass,root=linear(f.greenRoot);
  // One full crown and a lower ring of leaves with no second set of
  // panicles. The UV mask carries the same root-to-tip light variation.
  for(let j=0;j<2;j++){
    const angle=r.range(0,Math.PI)+j*2.4,c=Math.cos(angle),s=Math.sin(angle);
    const radial=j?.81:1.13,height=j?1.03:1.696;
    const faces=j?index.slice(0,17*5*3):index;
    const count=Math.max(...faces)+1;
    const tip=linear(j?f.green[1]:f.green[0]),dry=linear(f.dry[0]);
    let start;
    for(let i=0;i<count;i++){
      const k=i*3,x=position[k],y=position[k+1],z=position[k+2];
      const nx=normal[k],nz=normal[k+2],t=uv[2*i+1];
      // Keep the blades green in shelter, the August seed branches dry.
      const target=i>=17*7?dry:tip;
      const pigment=root.map((v,q)=>v+(target[q]-v)*t);
      const v=m.vertex((c*x-s*z)*radial,y<0?y*height-.95*Math.hypot(x,z):y*height,(s*x+c*z)*radial,
        [c*nx-s*nz,normal[k+1],s*nx+c*nz],pigment,uv[2*i]);
      start??=v;
    }
    for(const i of faces)m.index.push(start+i);
  }
  return faceFoliage(m.finish(''));
}

export function yardHerb(kind){
  const r=new RNG('yard:'+kind);
  if(kind==='grass')return yardGrass(r);
  return kind==='mallow'?mallowClump(r,true):summerSage(r);
}
