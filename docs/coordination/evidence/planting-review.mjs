// Independent plan checks. The default run does not build the city.
// Supply a paired old trace module and cylinder JSON for historical replay.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {residentialPaths,directPoints} from '../../../src/city/residential-paths.js';
import {residentialTreeReserve,maxTrunkRadius} from '../../../src/world/house-clearance.js';
import {computeAthensSkyState} from '../../../src/geo/ephemeris.js';
import {caperBush,caperBloom} from '../../../src/world/field-flowers.js';

const digest=data=>createHash('sha256').update(data).digest('hex').slice(0,16);
const pathDigest=digest(readFileSync(new URL('../../../src/city/residential-paths.js',import.meta.url)));

// Store segments by the cells their expanded bounds touch. Each root
// queries only its own cell, counting the same trace at most once.
function index(paths,points,padding){
  const cells=new Map(),cell=x=>Math.floor(x/8),key=(i,j)=>i+131072*j;
  let samples=0,segments=0;
  function add(id,[x,z],[u,v],half){
    const dx=u-x,dz=v-z,len2=dx*dx+dz*dz;
    const n=Math.ceil(Math.hypot(dx,dz)/.12);
    const edge={x,z,dx,dz,len2,n,id,half};
    const r=half+padding;
    if(n)segments++;
    samples+=n+1;
    for(let i=cell(Math.min(x,u)-r);i<=cell(Math.max(x,u)+r);i++)
      for(let j=cell(Math.min(z,v)-r);j<=cell(Math.max(z,v)+r);j++){
        const k=key(i,j);
        if(!cells.has(k))cells.set(k,[]);
        cells.get(k).push(edge);
      }
  }
  for(const [id,{pts,width}] of paths.entries())
    for(let i=1;i<pts.length;i++)add(id,pts[i-1],pts[i],width/2);
  for(const [i,p] of points.entries())add('door '+i,p,p,.42);
  return {samples,segments,near:(x,z)=>cells.get(key(cell(x),cell(z)))??[]};
}

// The nearest location in the recorded equal-step sweep is the nearest
// integer multiple of 1/n to the projected fraction of the segment.
function gap(edge,x,z,r=0){
  const a=x-edge.x,b=z-edge.z;
  const t=Math.min(1,Math.max(0,(a*edge.dx+b*edge.dz)/(edge.len2||1)));
  const d=f=>Math.hypot(a-f*edge.dx,b-f*edge.dz)-r;
  return {exact:d(t),sampled:d(Math.round(t*edge.n)/(edge.n||1))};
}

function trunks(paths,points,trees,radius){
  const grid=index(paths,points,Math.max(...trees.map(t=>t.r)));
  const exact=new Set(),sampled=new Set(),wear=new Set(),doors=new Set();
  for(const {x,z,r} of trees)for(const edge of grid.near(x,z)){
    const g=gap(edge,x,z,r);
    if(typeof edge.id==='string'){
      if(g.exact<.42)doors.add(edge.id);
      continue;
    }
    if(g.exact<radius)exact.add(edge.id);
    if(g.sampled<radius)sampled.add(edge.id);
    if(g.exact<edge.half)wear.add(edge.id);
  }
  return {trees:trees.length,treeHash:digest(JSON.stringify(trees)),radius,
    traces:paths.length,samples:grid.samples,segments:grid.segments,
    exact:exact.size,sampled:sampled.size,wear:wear.size,directHits:doors.size,
    missed:[...exact].filter(id=>!sampled.has(id))};
}

// Call with the loaded scene before the first distance filter. Count
// projected root centres only. This cannot determine player collision.
export function inspectRootCenters(flora){
  const grid=index(residentialPaths,directPoints,0),rows={};
  flora.traverse(m=>{
    const layer=m.name.match(/^(meadow-grove-|meadow-caper|attica-maquis-cards:|attica-lavender-cards:)/)?.[1];
    if(!layer||!m.isInstancedMesh)return;
    const row=rows[layer]??={total:0,onWear:0,nearAxis:0,closest:null};
    const p=m.instanceMatrix.array;
    for(let i=0;i<m.count;i++){
      row.total++;
      const x=p[i*16+12],z=p[i*16+14];
      let best;
      for(const edge of grid.near(x,z)){
        const d=gap(edge,x,z).exact;
        if(d<edge.half&&(!best||d<best.d))best={x,z,id:edge.id,d};
      }
      if(!best)continue;
      row.onWear++;
      if(best.d<.42)row.nearAxis++;
      if(!row.closest||best.d<row.closest.d)row.closest=best;
    }
  });
  return {pathDigest,trunks:trunks(residentialPaths,directPoints,flora.userData.treeColliders,.42),rows};
}

if(import.meta.main){
  const grid=index(residentialPaths,directPoints,0),reserve=residentialTreeReserve();
  let probes=0;
  for(const {pts,width} of residentialPaths)for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[u,v]=pts[i],dx=u-x,dz=v-z;
    const scale=(width/2+maxTrunkRadius-.0001)/Math.hypot(dx,dz);
    for(const s of [-scale,scale]){
      assert(reserve((x+u)/2+s*dz,(z+v)/2-s*dx));
      probes++;
    }
  }
  for(const [x,z] of directPoints)for(const s of [-1,1]){
    assert(reserve(x+s*(.42+maxTrunkRadius-.0001),z));
    probes++;
  }
  console.log({pathDigest,paths:residentialPaths.length,direct:directPoints.length,
    segments:grid.segments,expectedSamples:grid.samples,reservedSideProbes:probes});
  // Old trace 1161 on 7558f100d52b0c4e and root from db36b8f104aea838.
  const old=index([{width:1.38,pts:[[341,-496.25],[333.75,-496.75]]}],[],.36);
  const x=336.37299515690466,z=-497.3098540741882;
  const g=gap(old.near(x,z)[0],x,z,.36);
  console.log({oldTrace:1161,...g});
  assert(g.exact<.38&&g.sampled>.38);
  const caper=caperBush();
  const blooms=[6,7,8,9.5,12,17,18,19,20].map(localSolarHour=>{
    const {sun:{dir:[x,y]}}=computeAthensSkyState({localSolarHour});
    caperBloom(caper,{x,y});
    return [localSolarHour,caper.userData.caperStages.indexOf(caper.drawRange.count)];
  });
  console.log({blooms});
  if(process.argv[2]){
    const {residentialPaths:paths,directPoints:points}=await import(pathToFileURL(process.argv[2]));
    const trees=JSON.parse(readFileSync(process.argv[3]));
    console.log({oldPaths:digest(readFileSync(process.argv[2])),...trunks(paths,points,trees,.38)});
  }
}
