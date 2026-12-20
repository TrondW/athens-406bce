// Independent of the generated atlas. Run from the repository root after
// route generation to check the three reported failures and fitted limits.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {strict as assert} from 'node:assert';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {nearIndex} from '../pipeline/side-entries.mjs';
import {residentialPaths,directPoints,plotAccess} from '../src/city/residential-paths.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {heightAt} from '../src/world/athens_heightfield.js';

const report='out/reconstruction/residential-paths.json',module='src/city/residential-paths.js';
const digest=path=>createHash('sha256').update(readFileSync(path)).digest('hex').slice(0,16);
const {summary,plots,pockets}=JSON.parse(readFileSync(report));
assert.equal(summary.plots,plotAccess.length);
assert.equal(summary.routed,residentialPaths.length);
assert.equal(summary.alreadyOnRoute,directPoints.length);
const counts=Object.create(null);
for(const {type} of plotAccess)counts[type]=(counts[type]??0)+1;
const gaps=plots.filter(p=>p.reason);
assert.equal(gaps.length,summary.unservedPlots);
const causes=Object.create(null);
for(const p of gaps){
  const cause=p.reason.split('. ').at(-1);
  causes[cause]=(causes[cause]??0)+1;
}

const {obstacles}=await cityLayout();
const near=nearIndex(obstacles,6.1),ground=(x,z)=>atticaGround(x,z,heightAt);
const controls=[[9.46,628.5],[402.12,417.13],[-712.5,-27.7]].map(point=>({point,offset:Infinity}));
let nearest={gap:Infinity},steep={grade:0};
const clamp=t=>Math.max(0,Math.min(1,t));
for(const [index,{pts}] of residentialPaths.entries())for(let j=1;j<pts.length;j++){
  const [x,z]=pts[j-1],[u,v]=pts[j],dx=u-x,dz=v-z,dd=dx*dx+dz*dz;
  assert.ok(dd>0);
  const grade=Math.abs(ground(x,z)-ground(u,v))/Math.sqrt(dd);
  if(grade>steep.grade)steep={grade,index,x,z,u,v};
  for(const site of controls){
    const [a,b]=site.point,t=clamp(((a-x)*dx+(b-z)*dz)/dd);
    const offset=Math.hypot(a-x-t*dx,b-z-t*dz);
    if(offset<site.offset)Object.assign(site,{offset,index,nearest:[x+t*dx,z+t*dz]});
  }
  // Include both segment ends and projections onto all four corners.
  // The distance is to a rectangle in its own axes. The test suite also
  // clips the complete segment to detect any crossing of a face.
  for(const {cx,cz,halfW:w,halfD:d,rotY} of near((x+u)/2,(z+v)/2)){
    const c=Math.cos(rotY),s=Math.sin(rotY),a=c*(x-cx)-s*(z-cz),b=s*(x-cx)+c*(z-cz);
    const du=dx*c-dz*s,dv=dx*s+dz*c;
    const check=t=>{
      const gap=Math.hypot(Math.max(0,Math.abs(a+t*du)-w),Math.max(0,Math.abs(b+t*dv)-d));
      if(gap<nearest.gap)nearest={gap,index,point:[x+t*dx,z+t*dz],cx,cz};
    };
    check(0);
    check(1);
    for(const i of [-w,w])for(const k of [-d,d])check(clamp(((i-a)*du+(k-b)*dv)/dd));
  }
}
assert.ok(nearest.gap>=.38&&steep.grade<=.461);
console.log(JSON.stringify({module:digest(module),report:digest(report),summary,counts,causes,
  pockets:pockets.slice(0,3).map(p=>p.unservedCenters.length),controls,nearest,steep},
  (_,v)=>typeof v==='number'?+v.toFixed(8):v,2));
