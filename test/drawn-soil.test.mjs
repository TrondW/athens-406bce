import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCity} from './support/city-rig.mjs';
import {atticaGround} from '../src/world/attica-ground.js';

// The soil he sees is a mesh of triangles, coarser than the survey it was cut from. Feet go by the mesh.
const city=await buildCity({trees:false});

test('open ground carries him at the height it is drawn at',()=>{
  let n=0,far=0,steep=0;const wrong=[];
  for(let i=0;i<9000;i++){
    const x=-900+(i*.618034%1)*1800,z=-900+i/9000*1800;
    const {ground}=city,y=city.floor(x,z);if(ground.on||[...ground.decks,...ground.cuts,...ground.pavings].some(s=>s.at(x,z)!=null))continue;
    const drawn=atticaGround(x,z,city.soil);if(!Number.isFinite(drawn)){steep++;continue}
    n++;if(Math.abs(y-atticaGround(x,z,city.height))>.12)far++;
    if(Math.abs(y-drawn)>.02)wrong.push([x.toFixed(1),z.toFixed(1),(y-drawn).toFixed(2)].join(' '));
  }
  assert(n>2000,'open spots: '+n);assert(far>50,'where survey and mesh part: '+far);assert(steep<n*.05,'pushed cliff faces: '+steep);assert(wrong.length<n*.002,wrong.length+' of '+n+': '+wrong.slice(0,8).join(' | '));
});
test('a man of common breadth can stand in every porch, on its floor, and nowhere sinks below it',()=>{
  const houses=city.houses.filter(h=>h.floor);let stood=0;const sunk=[],shut=[];
  assert(houses.length>400,'houses with a porch: '+houses.length);
  for(const h of houses){
    const f=h.floor,c=Math.cos(h.rotY),s=Math.sin(h.rotY);let free=0;
    for(let i=0;i<24;i++)for(let j=0;j<10;j++){
      const u=(i+.5)/12-1,v=1-(j+.5)/12,x=f.cx+u*f.halfW*c+v*f.halfD*s,z=f.cz-u*f.halfW*s+v*f.halfD*c,y=city.floor(x,z);
      if(city.world.resolveCapsule(x,z,y,.42,1.5).hitCount)continue;
      free++;if(y<f.y-.03)sunk.push([x.toFixed(1),z.toFixed(1),(y-f.y).toFixed(2)].join(' '));
    }
    if(free)stood++;else shut.push([h.cx.toFixed(1),h.cz.toFixed(1)].join(' '));
  }
  assert.deepEqual(sunk.slice(0,6),[]);assert(stood>houses.length*.97,'shut: '+shut.length+' '+shut.slice(0,8).join(' | '));
});
