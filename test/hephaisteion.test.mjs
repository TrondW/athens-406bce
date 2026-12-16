import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {buildHephaisteion,hephaisteionPlan,hephaisteionLevel} from '../src/arch/hephaisteion.js';
import {getSculptedFigureGeometry} from '../src/world/athens_sculptures.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';

const p=hephaisteionPlan(),site=MONUMENTS_406BCE.hephaisteion;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b);
const world=new AthensCollisionWorld();
const temple=buildHephaisteion({figure:getSculptedFigureGeometry});
before(async()=>{
  const fetch=globalThis.fetch;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  world.populateMonumentsAndProps();
});

test('Hephaisteion has two columns between the antae on each end and six by thirteen outside',()=>{
  assert.equal(temple.inst.get('columns').matrices.length,34);
  assert.equal(p.zs.length,13);
  assert.equal(p.xs.length,6);
  const porch=temple.inst.get('porchColumns').matrices;
  assert.equal(porch.length,4);
  for(const [i,m] of porch.entries()){
    near(m.elements[12],(i%2 ? 1:-1)*1.145);
    near(m.elements[13],p.floorY);
    near(m.elements[14],i<2?p.zs.at(-3):p.zPorchB);
  }
  near(p.z1-p.z0-2*p.t,12.145);
  near(p.cw-2*p.t,6.230);
  const walls=new Mesh(temple.marble.geometry(),new MeshBasicMaterial({side:DoubleSide}));
  const ray=new Raycaster(new Vector3(0,1.9,p.az),new Vector3(0,0,-1));
  near(ray.intersectObject(walls)[0].point.z,p.z0+p.t);
});

test('open hall is the default, with a separate two-tier Stevens reconstruction',()=>{
  assert.ok(!temple.inst.has('innerLower'));
  const alt=buildHephaisteion({interior:'stevens'});
  for(const key of ['innerLower','innerUpper']){
    const supports=alt.inst.get(key).matrices;
    assert.equal(supports.length,16);
    near(supports[1].elements[14]-supports[0].elements[14],1.553);
    near(supports[0].elements[12],-1.5*1.553);
    near(supports.at(-1).elements[12],.5*1.553);
  }
});

test('both bronzes stand on the top slab clear of the ceiling',()=>{
  for(const key of ['cult-warrior','cult-athenaMini']){
    const {geometry,matrices}=temple.inst.get(key);
    const bounds=geometry.boundingBox.clone().applyMatrix4(matrices[0]);
    near(bounds.min.y,p.floorY+.012+p.dais.height);
    assert.ok(bounds.max.y<5.569);
    assert.ok(bounds.min.x>-p.dais.width/2 && bounds.max.x<p.dais.width/2);
    assert.ok(bounds.min.z>p.dais.z-p.dais.depth/2 && bounds.max.z<p.dais.z+p.dais.depth/2);
  }
});

test('Hephaisteion collision keeps east access, blocks the west wall and follows every shaft',()=>{
  const [X,Z]=site.enu,a=bearingToRotY(site.bearingDeg),c=Math.cos(a),s=Math.sin(a);
  const y=hephaisteionLevel(heightAt)+p.floorY+.02;
  const hit=(x,z)=>world.resolveCapsule(X+x*c+z*s,Z-x*s+z*c,y).hitTag;
  for(let z=p.az+.5;z>0;z-=.12)assert.equal(hit(0,z),null,'z='+z);
  for(const [x,z] of p.positions)assert.equal(hit(x,z),'monument:hephaisteion-col');
  for(const x of p.pxs)for(const z of [p.zPorchF,p.zPorchB])
    assert.equal(hit(x,z),'monument:hephaisteion-col');
  for(const leaf of p.doors)assert.equal(hit(leaf.x,leaf.z),'monument:hephaisteion-door');
  for(const side of [-1,1]){
    const x=side*(p.ax+p.cw/2)/2;
    for(let z=-p.az+1;z<p.az-1;z+=.2)assert.equal(hit(x,z),null,'flank '+x+', '+z);
  }
  for(const wall of p.walls)assert.equal(hit(wall.x,wall.z),'monument:hephaisteion-wall');
  assert.equal(hit(0,p.dais.z),'monument:hephaisteion-dais');
  assert.equal(hit(0,p.zPorchB),null);
});

test('walkable batch covers temple steps and chamber without the roof or deep foundations',()=>{
  const mesh=new Mesh(temple.mb.paving.geometry(),new MeshBasicMaterial({side:DoubleSide}));
  mesh.geometry.computeBoundingBox();
  near(mesh.geometry.boundingBox.max.y,p.floorY);
  assert.ok(mesh.geometry.boundingBox.min.y>-1.12);
  const sample=z=>new Raycaster(new Vector3(0,10,z),new Vector3(0,-1,0))
    .intersectObject(mesh)[0].point.y;
  near(sample(0),p.floorY);
  near(sample(p.zPorchF),p.floorY);
  assert.ok(Math.abs(sample(p.az))<.03);
  assert.ok(Math.abs(sample(p.L/2+.25)+.36)<.03);
});
