import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BufferAttribute,Mesh,Raycaster,Vector3} from 'three';
import {atticaGround} from '../src/world/attica-ground.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry,buildAtticaBasinGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';

test('standalone and live placements hit the same basin, overlap and refined corridor faces',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync(new URL('..'+url,import.meta.url))));
  await loadAthensTerrain();
  const probes=[
    // The old olive root was 17 m above this side of the ridge.
    [1260.21,-1141.16],[1250.58,-965.19],[1191.71,292.84],[-1043.45,1188.94],
    [-1171.875,190],[-1171.8749,440],[-1171.876,440],[-1200,16],[-1200.01,184],
    [-1199.9,184],[-1747.72,586.77],[-1796.875,117],[-1796.88,342],
    [1200,1170.698],[1200,1201],[1170.1,-1107.81],[1340.224,492.73],
    [-3254.3,3221.31],[956.5,-1360.73],[-1521.56,198.4],
  ];
  const offline=probes.map(([x,z])=>atticaGround(x,z));
  const core=buildAtticaCoreGeometry(),basin=buildAtticaBasinGeometry();
  const surface=terrainSurface(core.attributes.position,heightAt);
  const p=basin.attributes.position.array,k=385**2*3;
  const coarse=terrainSurface(new BufferAttribute(p.subarray(0,k),3),heightAt);
  const ground=terrainSurface(new BufferAttribute(p.subarray(k,k+129**2*3),3),coarse);
  await t.test('both cut edges stay below the other mesh on all four sides of the city',()=>{
    // Along an edge the difference in height is piecewise linear.
    // Inspect every vertex and every crossing of a triangle diagonal,
    // including those in the smaller Long Walls grid.
    for(const d of [1171.875,1200]){
      for(const side of [-d,d]){
        const cuts=new Set([-d,d]);
        for(const pitch of [2400/512,30000/384,30000/(384*16)]){
          for(const offset of [0,-side]){
            for(let n=Math.ceil((-d-offset)/pitch);n*pitch+offset<d;n++)cuts.add(n*pitch+offset);
          }
        }
        for(const u of cuts){
          for(const [x,z] of [[side,u],[u,side]]){
            // Evaluate each edge from the side containing its last face.
            const city=surface(x*(1-1e-10),z*(1-1e-10));
            const outer=ground(x*(1+1e-10),z*(1+1e-10));
            const cover=d===1200?outer-city:city-outer;
            assert.ok(cover>.035,'exposed terrain edge '+[x,z,cover]);
          }
        }
      }
    }
  });
  const terrain=[new Mesh(core),new Mesh(basin)];
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(const [i,[x,z]] of probes.entries()){
    ray.ray.origin.set(x,700,z);
    const floor=ray.intersectObjects(terrain)[0].point.y;
    assert.ok(Math.abs(offline[i]-floor)<1e-4);
    assert.ok(Math.abs(atticaGround(x,z,surface)-floor)<1e-4);
  }
});
