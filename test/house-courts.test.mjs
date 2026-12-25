// What one sees of a house from a stair, a roof or higher ground: its open court.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';

const STEP=.4;
/** What lies uppermost over each point of a grid, seen straight from above: name of the part and height. */
function fromAbove(parts,{min,max}){
  const top=new Map();
  for(const [name,g] of parts){
    const p=g.attributes.position,I=g.index?.array,n=I?I.length:p.count,at=i=>{const k=I?I[i]:i;return [p.getX(k),p.getY(k),p.getZ(k)]};
    for(let i=0;i<n;i+=3){
      const [a,b,c]=[at(i),at(i+1),at(i+2)],d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-7)continue;
      const lo=j=>Math.min(a[j],b[j],c[j]),hi=j=>Math.max(a[j],b[j],c[j]);
      for(let u=Math.max(0,Math.ceil((lo(0)-min.x)/STEP-.5));min.x+(u+.5)*STEP<=Math.min(hi(0),max.x);u++)for(let v=Math.max(0,Math.ceil((lo(2)-min.z)/STEP-.5));min.z+(v+.5)*STEP<=Math.min(hi(2),max.z);v++){
        const x=min.x+(u+.5)*STEP,z=min.z+(v+.5)*STEP,e=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,f=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;
        if(e<0||f<0||e+f>1)continue;
        const y=e*a[1]+f*b[1]+(1-e-f)*c[1],k=u+','+v;if(!(top.get(k)?.y>y))top.set(k,{y,name,x,z});
      }
    }
  }
  return [...top.values()];
}
test('every open court of the city has a floor under the sky, not the dark of a window recess (B281)',async()=>{
  const {fetch}=globalThis;let layout;
  try{globalThis.fetch=async p=>new Response(readFileSync(new URL('..'+p,import.meta.url)));await loadAthensTerrain();layout=buildAthensNeighborhoods({layoutOnly:true})}finally{globalThis.fetch=fetch}
  let courts=0;const dark=[];
  layout.archetypes.forEach((a,k)=>{
    a.wall.computeBoundingBox();
    const low=fromAbove(['wall','socle','roof','wood','recess'].filter(n=>a[n]).map(n=>[n,a[n]]),a.wall.boundingBox).filter(q=>q.y<1.1);
    // The basin of a fountain house is water, which has its place among the recesses.
    if(k!==11&&low.some(q=>q.name==='recess'))dark.push('type '+k+', '+layout.placements[k].length+' houses');
    if(low.filter(q=>q.name==='socle').length*STEP*STEP>8)courts+=layout.placements[k].length;
  });
  assert.deepEqual(dark,[],'courts with a dark sheet for a floor');
  assert.ok(courts>1500,'courts looked into: '+courts);
});
