import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three/webgpu';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/interior_streamer.js';
import {press,atelier,wheel,mill} from '../src/streaming/workshop-layout.js';
import {antefix,carvingBench,olivePress,pottersWheel,hopperStone} from '../src/streaming/workshop-craft.js';

const material=new MeshBasicMaterial({side:DoubleSide});
function bounds(...geometries){
  const result=new Box3();
  for(const g of geometries){
    g.computeBoundingBox();
    result.union(g.boundingBox);
  }
  return result;
}
function vertical(g,x,z,y=3,sign=-1){
  const ray=new Raycaster(new Vector3(x,y,z),new Vector3(0,sign,0));
  return ray.intersectObject(new Mesh(g,material))[0]?.point.y;
}
const close=(a,b,tolerance=.00001)=>assert.ok(Math.abs(a-b)<tolerance,`${a} differs from ${b}`);

test('the single hand wheel holds a continuous vessel and leaves the rim accessible',()=>{
  const {stone,timber,head,vase,curls}=pottersWheel();
  assert.ok(bounds(...curls).min.y>=wheel.top-.0001);
  const {x,z,top,radius,seatOffset}=wheel;
  close(bounds(head).max.y,top);
  close(bounds(head).max.x-x,radius);
  close(bounds(vase).min.y,top);
  assert.ok(bounds(...stone).max.y>=bounds(...timber).min.y);
  assert.ok(bounds(...timber).max.y>=bounds(head).min.y);
  assert.ok(seatOffset-.17>radius);
  assert.ok(vertical(vase,x+.002,z)<top+.03,'vessel mouth must be open');
});

test('grain reaches the bed through a narrow slit running along the upper stone',()=>{
  const {stone}=hopperStone();
  for(const x of [-.13,0,.13]){
    assert.equal(vertical(stone,x,0),undefined);
    for(const s of [-1,1]){
      const throat=vertical(stone,x,s*.011);
      const shoulder=vertical(stone,x,s*.112);
      assert.ok(throat>0&&throat<.025);
      assert.ok(shoulder>.115&&shoulder<.145);
    }
  }
  assert.ok(vertical(stone,.21,0)>.14);
});

test('the press beam, pressure roller, cover, seven packs and bed have a continuous load path',()=>{
  const {materials:m}=olivePress();
  const [roller,,,beam]=m.darkTimber;
  const [disc]=m.cedar;
  let y=bounds(m.wellheadWornRim[0]).max.y;
  assert.equal(m.linenSack.length,7);
  for(const part of [...m.linenSack,disc,roller]){
    const b=bounds(part);
    close(y,b.min.y);
    y=b.max.y;
  }
  const x=.0087;
  const below=vertical(roller,x,press.z);
  const above=vertical(beam,x,press.z,y-.03,1);
  close(above,below,.0013);
  assert.ok(vertical(beam,press.pivot,press.z)>vertical(beam,press.weight,press.z));
  const [stone,rim,spill]=m.wellheadWornRim;
  assert.equal(vertical(rim,0,press.z+.58),undefined);
  assert.ok(vertical(stone,0,press.z+.52)>vertical(stone,0,press.z+.584));
  assert.ok(vertical(spill,0,press.z+.62)>vertical(spill,0,press.z+.825));
});

test('the complete carving preserves the scale and thirteen ribs of Ακρ. 3392',()=>{
  const {stone,guide,leaves}=antefix('finished');
  const extents=bounds(...stone).getSize(new Vector3());
  close(extents.x,.34); close(extents.y,.49); close(extents.z,.24);
  assert.equal(guide.length,0);
  assert.equal(leaves.length,13);
  assert.equal(antefix('layout').leaves.length,0);
  const work=antefix('carving');
  assert.ok(work.guide.length&&work.leaves.length&&work.leaves.length<13);
});

test('all workshop solids clear their room floor and fit the static batch budget',()=>{
  for(const [build,floor] of [[carvingBench,atelier.floor],[olivePress,0]]){
    const {materials}=build();
    const geometries=Object.values(materials).flat();
    close(bounds(...geometries).min.y,floor);
    assert.ok(Object.keys(materials).length<=10);
    assert.ok(geometries.reduce((n,g)=>n+(g.index||g.attributes.position).count/3,0)<30000);
    for(const g of geometries){
      for(const attr of [g.attributes.position,g.attributes.normal])
        assert.ok(attr.array.every(Number.isFinite));
    }
  }
});

test('rotated fixtures block the walking capsule without blocking the doorway or the inside camera',()=>{
  const cases={
    pottery_workshop:[[wheel.x+.04,wheel.z]],
    bakery:[[mill.inset-4.9,mill.z]],
    olive_press:[[press.pivot,press.z],[press.weight,press.z],[0,press.z],[0,press.z+.88]],
    sculptor_atelier:[[.1,atelier.z],[-1.8,-3.5],[2.34,-1.98]],
  };
  for(const [name,probes] of Object.entries(cases)){
    const spec=HERO_ENTERABLE_BUILDINGS.find(s=>s.archetype===name);
    const world=new AthensCollisionWorld();
    world.populateEnterableBuildings([{spec,floorY:98,doorOpenT:1}]);
    function sample(x,z){
      const c=Math.cos(spec.rotY),s=Math.sin(spec.rotY);
      return world.resolveCapsule(spec.x+x*c+z*s,spec.z-x*s+z*c,98);
    }
    for(const [x,z] of probes)assert.equal(sample(x,z).hitTag,'interior-prop:'+spec.id);
    for(let i=0;i<=30;i++)assert.equal(sample(0,2.2+.1*i).hitCount,0);
  }
});

test('each dry olive mat has tucked binding ends and a raised edge between them',()=>{
  const {materials:m}=olivePress();
  const mats=m.linenSack.map(g=>new Mesh(g,material));
  const stitches=m.hempRope.filter(g=>g.type==='TubeGeometry'&&!g.parameters.closed);
  const boxes=mats.map(({geometry})=>bounds(geometry));
  const count=mats.map(()=>0);
  for(const g of stitches){
    const {position}=g.attributes;
    const {tubularSegments:n,radialSegments:s}=g.parameters;
    // Average each cross section, excluding the closing UV seam.
    const centre=t=>{
      const v=new Vector3();
      for(let j=0;j<s;j++)v.add(new Vector3().fromBufferAttribute(position,t*(s+1)+j));
      return v.divideScalar(s);
    };
    const start=centre(0);
    const pack=boxes.findIndex(box=>box.containsPoint(start));
    assert.ok(pack>=0);
    count[pack]++;
    const inset=t=>{
      const pt=centre(t);
      const origin=new Vector3(0,pt.y,press.z);
      const dir=pt.clone().sub(origin);
      const dist=dir.length();
      const wall=new Raycaster(origin,dir.normalize()).intersectObject(mats[pack])[0];
      return wall.distance-dist;
    };
    assert.ok(inset(0)>.004 && inset(n)>.004,'both cut ends lie inside the fibre');
    assert.ok(inset(Math.floor(n/2))<0,'the binding wraps over the exposed edge');
  }
  assert.ok(count.every(n=>n>=30));
});
