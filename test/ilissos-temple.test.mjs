import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {ilissosOptions} from '../src/arch/ilissos.js';
import {prostyleTemple} from '../src/arch/temple.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {LONG_WALLS} from '../src/city/athens_master_plan.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';

const s=MONUMENTS_406BCE.artemis_agrotera;
const options=ilissosOptions(s),p=options.plan;
const world=new AthensCollisionWorld();
before(async()=>{
  const fetch=globalThis.fetch;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  world.populateMonumentsAndProps();
  world.populateFortificationWalls();
});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b);
test('measured room and asymmetric vestibule fit the two four-column elevations',()=>{
  const building=prostyleTemple(options);
  const columns=building.inst.get('columns').matrices;
  assert.equal(columns.length,8);
  for(const [i,m] of columns.entries()){
    near(m.elements[12],p.xs[i%4]);
    near(m.elements[14],i<4?p.zP:-p.zP);
  }
  near(p.xs[1]-p.xs[0],1.730);
  near(p.xs[2]-p.xs[1],1.679);
  near(p.cw-2*p.t,4.678);
  near(p.z1-p.z0-2*p.t,4.681);
  near(p.frontAntae,2.977);
  near(p.backAntae,0);
  // Probe actual geometry, not just the plan. The rear has no portal.
  const m=new MeshBasicMaterial({side:DoubleSide});
  const walls=[building.marble,building.mb.interior].map(b=>new Mesh(b.geometry(),m));
  const ray=new Raycaster(new Vector3(0,1,0),new Vector3(0,0,-1));
  near(ray.intersectObjects(walls)[0].distance,-p.z0-p.t);
  ray.ray.direction.z=1;
  assert.equal(ray.intersectObjects(walls).length,0);
});

test('the rear wall and all columns are solid, the front approach stays clear',()=>{
  const r=bearingToRotY(s.bearingDeg);
  const hit=(x,z)=>world.resolveCapsule(s.enu[0]+Math.cos(r)*x+Math.sin(r)*z,
    s.enu[1]-Math.sin(r)*x+Math.cos(r)*z,heightAt(...s.enu)+1.1);
  assert.equal(hit(0,p.z0+.15).hitTag,'monument:ilissos-wall');
  for(const z of [p.zP,-p.zP])for(const x of p.xs)
    assert.equal(hit(x+.01,z).hitTag,'monument:ilissos-column');
  for(let z=0;z<=p.zP+1;z+=.05)assert.equal(hit(0,z).hitCount,0);
});

test('the Phaleric curtain blocks passage through the rendered wall along its full course',()=>{
  const pts=LONG_WALLS.phaleric;
  for(let i=1;i<pts.length;i++){
    const [ax,az]=pts[i-1],[bx,bz]=pts[i];
    for(const t of [.1,.5,.9]){
      const x=ax+t*(bx-ax)+.12,z=az+t*(bz-az);
      assert.equal(world.resolveCapsule(x,z,heightAt(x,z)).hitTag,'wall:long-phaleric');
    }
  }
});
