// Fixed probes from docs/coordination/WATER-REVIEW.md. Test the actual
// meshes and walker's solids independently of wall-channels.js.
import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from 'three';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {eridanosBed} from '../src/world/eridanos-bed.js';
import {waterSegments} from '../src/geo/attic-waters.js';
import {fortificationRing} from '../src/geo/fortification-survey.js';
import {THEMISTOCLEAN_WALL_RING,LONG_WALLS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensFortifications} from '../src/city/themistoclean_wall.js';
import {buildSurveyFortifications,surveyLongWalls} from '../src/city/survey-fortifications.js';

const controls=[
  ['city','eridanos',520.809,-673.603,520.833,-673.611],
  ['north','eridanos',-2473.133,964.767],
  ['north','kephisos',-3591.689,1428.075],
  ['south','eridanos',-2636.517,1230.517],
  ['south','kephisos',-3676.945,1661.461],
  ['phaleric','ilissos',-1235.613,1782.890],
  ['city','eridanos',-712.713,-744.810,-707.547,-740.049],
];
const beds=waterSegments(),runs=[];
let ground;
before(async()=>{
  const {fetch}=globalThis;
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  try{await loadAthensTerrain()}finally{globalThis.fetch=fetch}
  const soil=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  ground=(x,z)=>atticaGround(x,z,soil);
  const city=offlineMonument(()=>buildAthensFortifications(soil));
  const study=buildSurveyFortifications(ground);
  for(const group of [city,study]){
    group.updateMatrixWorld(true);
    const world=new AthensCollisionWorld();
    if(group===city)world.populateFortificationWalls();
    else study.userData.populateCollision(world);
    const ring=group===city?THEMISTOCLEAN_WALL_RING:fortificationRing;
    const walls=group===city?LONG_WALLS:surveyLongWalls;
    const objects=id=>group===city?[group.getObjectByName(id==='city'?'themistoclean-city-wall':'long-wall-'+id)]
      :study.children.filter(m=>m.isInstancedMesh||m.name.startsWith('survey:dressed-stone-'));
    runs.push({world,objects,lines:{city:[...ring,ring[0]],...walls}});
  }
});

for(const [id,river,x0,z0,x1=x0,z1=z0] of controls){
  test(id+' · '+river+' at '+x0+' clears both faces in the walk and study',()=>{
    for(let i=0;i<2;i++){
      const {world,objects,lines}=runs[i],walls=objects(id);
      const x=i?x1:x0,z=i?z1:z0;
      const {dist,tx,tz}=distToPolylineWithTangent(x,z,lines[id]);
      assert.ok(dist<.002);
      const s=beds.find(b=>b.reach.river===river&&distToPolylineWithTangent(x,z,[[b.x,b.z],[b.u,b.v]]).dist<.002);
      assert.ok(s);
      const dx=s.dx/s.length,dz=s.dz/s.length,sin=Math.abs(tx*dz-tz*dx);
      const half=s.reach.width/2;
      const point=(u,v)=>[x+u*tx+v*dx,z+u*tz+v*dz];
      const solid=([a,b])=>world.resolveCapsule(a,b,ground(a,b),.4,1.72).hitTag;
      const down=([a,b])=>new Raycaster(new Vector3(a,ground(a,b)+30,b),new Vector3(0,-1,0),0,31).intersectObjects(walls,true);
      if(i===0&&id==='city'&&x>0){
        // The wall is carried over the inlet (B236): closed above and to walkers,
        // open to the water on both sides of the pier, and joined to both banks.
        assert.ok(down([x,z]).length,'no gap in the wall');
        for(let u=-6;u<=6;u+=.5)assert.ok(solid(point(u,0)),'a man walks through at '+u);
        const y=eridanosBed().stage(x);let free=0;
        for(let u=-half/sin+.3;u<half/sin-.3;u+=.05){
          const [p,q]=point(u,-3/sin);
          if(!new Raycaster(new Vector3(p,y,q),new Vector3(dx,0,dz),0,6/sin).intersectObjects(walls,true).length)free++;
        }
        assert.ok(free>25,'the water runs through, '+free);
        continue;
      }
      assert.equal(down([x,z]).length,0);
      // Sample the whole bed, at most 25 cm apart on the river normal.
      // Traverse obliquely through both wall faces out to 3 m either side.
      const n=Math.ceil(half*4);
      for(let j=-n;j<=n;j++){
        const u=j/n*half/sin;
        for(let k=-12;k<=12;k++)assert.equal(solid(point(u,k*.25/sin)),null,[i,u,k]);
      }
      // Horizontal rays at the bed and, for the wet reach, water level.
      for(const u of [-half/sin,0,half/sin]){
        const [a,b]=point(u,0);
        const levels=[ground(a,b)+.12];
        if(id==='city')levels.push(eridanosBed().stage(a));
        for(const y of levels)for(const sign of [-1,1]){
          const [p,q]=point(u,-sign*3/sin);
          const ray=new Raycaster(new Vector3(p,y,q),new Vector3(sign*dx,0,sign*dz),0,6/sin);
          assert.equal(ray.intersectObjects(walls,true).length,0,[i,u,y,sign]);
        }
      }
      // Removing an entire span would clear the bed but lose both banks.
      for(const sign of [-1,1]){
        const flank=point(sign*((half+1.2+2.8*Math.sqrt(1-sin*sin))/sin+2),0);
        assert.ok(solid(flank),[i,sign]);
        assert.ok(down(flank).length,[i,sign]);
      }
    }
  });
}
