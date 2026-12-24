import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MeshBasicMaterial} from 'three';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaBasinGeometry} from '../src/world/athens_terrain_mesh.js';
import {basinSampler} from '../src/world/harbour-terrain.js';
import {ATTIC_RIVERS} from '../src/geo/attic-waters.js';
import {buildAtticRivers,carveAtticRivers} from '../src/world/attic-rivers.js';

test('Eleonas gravel shares one bank section without a wedge or overlap',async()=>{
  const saved=globalThis.fetch;
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  try{await loadAthensTerrain()}finally{globalThis.fetch=saved}
  const terrain=buildAtticaBasinGeometry();
  carveAtticRivers(terrain,basinSampler(terrain,heightAt));
  assertSeam(buildAtticRivers(terrain,new MeshBasicMaterial()));
});

test('Eleonas plan join is independent of basin slope',()=>{
  const terrain=buildAtticaBasinGeometry();
  carveAtticRivers(terrain,()=>31);
  assertSeam(buildAtticRivers(terrain,new MeshBasicMaterial()));
});

function assertSeam(group){
  const {x,z}=ATTIC_RIVERS.kephisos.controls.find(c=>c.id==='eleonas-crossing');
  function seam(id,first){
    const g=group.getObjectByName('attic-kephisos-'+id+'-gravel').geometry;
    const {position:p,uv,color}=g.attributes;
    const start=first?0:p.count-1,step=first?1:-1;
    const row=[];
    for(let i=start;uv.getY(i)===uv.getY(start);i+=step){
      row.push([p.getX(i),p.getY(i),p.getZ(i),color.getX(i),color.getY(i),color.getZ(i)]);
    }
    assert.ok(row.some(([a,,b])=>Math.hypot(a-x,b-z)<.001));
    // Both sides of the turn must stay face up, including the outer rim.
    const count=(row.length-1)*6,tri=first?0:g.index.count-count;
    for(let i=tri;i<tri+count;i+=3){
      const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2);
      const area=(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))-
        (p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a));
      assert.ok(area>0);
    }
    return first?row:row.reverse();
  }
  const a=seam('upper',false),b=seam('lower',true);
  assert.deepEqual(a,b);
}
