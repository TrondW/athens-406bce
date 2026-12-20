import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DirectionalLight,Matrix3,Matrix4,PerspectiveCamera,Raycaster,Scene,Triangle,Vector2,Vector3} from 'three';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {createBatchPass,prepareGLBatch} from '../src/core/gl-batches.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaTerrainGroup} from '../src/world/athens_terrain_mesh.js';
import {buildAcropolisWalls} from '../src/world/athens_monuments.js';
import {buildAcropolisWallMasonryDetail} from '../src/world/athens_acropolis_detail.js';
import {circuitRuns} from '../src/arch/summit-circuit.js';
import {slopeSurface} from '../src/city/peripatos-stone.js';

const previous=globalThis.fetch;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=previous}
const wall=offlineMonument(buildAcropolisWalls);
const relief=offlineMonument(buildAcropolisWallMasonryDetail);
const terrain=offlineMonument(buildAtticaTerrainGroup);
const crags=terrain.getObjectByName('attic-limestone-cliff-crags');
const ground=slopeSurface(),runs=circuitRuns(heightAt);
const objects=[wall,relief,crags];
for(const g of objects)g.updateMatrixWorld(true);
const ray=new Raycaster(),down=new Vector3(0,-1,0);
const point=(r,x,y,z)=>new Vector3(x,y,z).applyMatrix4(r.frame);
const instance=(mesh,i)=>{
  const matrix=new Matrix4();
  mesh.getMatrixAt(i,matrix);
  return matrix;
};
const drums=wall.getObjectByName('acropolis:north-wall-spolia-drums');
const glyphs=wall.getObjectByName('acropolis:north-wall-spolia-triglyphs');
const beds=wall.getObjectByName('acropolis:north-wall-spolia-beds');
const cap=wall.getObjectByName('acropolis:wall-parapet-coping');

test('the southwest ledges below the circuit bury every downward face in the visible slope',()=>{
  const anchors=[[-146,34],[-126,46],[-102,56],[-78,62]];
  const p=new Vector3(),n=new Vector3(),tri=new Triangle();
  for(const [x,z] of anchors){
    let shown=0,buried=0;
    for(const name of ['acropolis-cliff-ledges','acropolis-cliff-buttresses']){
      const mesh=crags.getObjectByName(name),position=mesh.geometry.attributes.position;
      for(let i=0;i<mesh.count;i++){
        const m=instance(mesh,i);
        p.setFromMatrixPosition(m);
        if(Math.hypot(p.x-x,p.z-z)>6)continue;
        for(let j=0;j<position.count;j+=3){
          tri.setFromAttributeAndIndices(position,j,j+1,j+2);
          for(const v of [tri.a,tri.b,tri.c])v.applyMatrix4(m);
          tri.getNormal(n);
          // A triangle can span several terrain cells. Check the whole
          // lip, including between its corners and across its interior.
          for(let a=0;a<=8;a++)for(let b=0;b<=8-a;b++){
            p.copy(tri.a).multiplyScalar(a/8).addScaledVector(tri.b,b/8).addScaledVector(tri.c,(8-a-b)/8);
            const rise=p.y-ground(p.x,p.z);
            if(rise<=0){buried++;continue}
            assert.ok(rise<1.8&&n.y>0,'suspended lip at '+p.toArray());
            shown++;
          }
        }
      }
    }
    assert.ok(shown>500&&buried>4*shown,'missing or unseated rock at '+[x,z]);
  }
});

test('nine corner mitres share their endpoints from the toe to the crest',()=>{
  assert.equal(runs.length,10);
  for(let i=1;i<runs.length;i++){
    const a=runs[i-1],b=runs[i];
    for(const z of [-2,-1.72,-1.5,-1,-.52,.25,1.5,2]){
      const p=point(a,a.right(z),-a.top,z),q=point(b,b.left(z),-b.top,z);
      assert.ok(p.distanceTo(q)<1e-6);
    }
    for(const z of [-1.61,-1.12,-.55]){
      for(const [r,x] of [[a,a.right(z)-.012],[b,b.left(z)+.012]]){
        ray.set(point(r,x,8,z),down);
        const [hit]=ray.intersectObject(wall);
        assert.ok(hit&&hit.object===cap);
        assert.ok(Math.abs(hit.point.y-r.top-1.24)<.0001);
      }
    }
  }
  for(const r of runs)for(const z of [-2,0,2]){
    for(let i=0;i<=40;i++){
      const x=r.left(z)+(r.right(z)-r.left(z))*i/40;
      const p=point(r,x,-16.5,z);
      assert.ok(p.y<ground(p.x,p.z)-.5);
    }
  }
});

test('the 26 unfluted cylinders fit matching holes in the north wall',()=>{
  assert.equal(drums.count,26);
  assert.equal(relief.getObjectByName(drums.name),undefined);
  const r=runs[2],inv=r.frame.clone().invert();
  const p=drums.geometry.attributes.position,b=beds.geometry.attributes.position;
  const ring=new Map();
  for(let i=0;i<p.count;i++){
    const v=new Vector3().fromBufferAttribute(p,i);
    if(v.z!==1||v.lengthSq()<1.1)continue;
    assert.ok(Math.abs(Math.hypot(v.x,v.y)-1)<1e-6);
    ring.set([Math.round(v.x*1e5),Math.round(v.y*1e5)].join(','),v);
  }
  assert.equal(ring.size,48);
  const sockets=[];
  for(let i=0;i<b.count;i++){
    const v=new Vector3().fromBufferAttribute(b,i);
    if(v.x> -20&&Math.abs(v.clone().applyMatrix4(inv).z+.52)<.00003)sockets.push(v);
  }
  let last=-Infinity;
  for(let i=0;i<drums.count;i++){
    const m=instance(drums,i),centre=new Vector3().setFromMatrixPosition(m);
    const local=centre.clone().applyMatrix4(inv);
    assert.ok(centre.x> -15&&centre.x<37&&local.x-last>1.96);
    assert.ok(local.z< -1.67&&local.z> -1.77);
    last=local.x;
    const bed=sockets.filter(v=>Math.abs(v.x-centre.x)<1.4);
    for(const v of ring.values()){
      const rim=v.clone().applyMatrix4(m);
      assert.ok(bed.some(q=>q.distanceToSquared(rim)<1e-9));
      const front=new Vector3(v.x,v.y,0).applyMatrix4(m);
      ray.set(new Vector3(front.x,185,front.z),down);
      const rock=ray.intersectObject(crags)[0]?.point.y??0;
      assert.ok(front.y>Math.max(ground(front.x,front.z),rock)+.24);
    }
  }
});

test('both spans of reused stone are visible above the north crags',()=>{
  for(const [r,mesh] of [[runs[1],glyphs],[runs[2],drums]]){
    const inv=r.frame.clone().invert();
    for(let i=0;i<mesh.count;i++){
      const m=instance(mesh,i),p=new Vector3(0,mesh===glyphs?.45:0,0).applyMatrix4(m);
      const x=p.clone().applyMatrix4(inv).x;
      for(const offset of [-4,4]){
        const from=point(r,x+offset,-5.2,-21);
        ray.set(from,p.clone().sub(from).normalize());
        const [hit]=ray.intersectObjects(objects);
        assert.ok(hit&&hit.object===mesh&&hit.instanceId===i);
      }
    }
  }
});

test('the Old Temple fragments have two deep glyphs, six drops and recessed metopes',()=>{
  assert.equal(glyphs.count,25);
  for(let i=0;i<glyphs.count;i++){
    const m=instance(glyphs,i),inv=m.clone().invert();
    const f=new Vector3(0,0,1).transformDirection(m);
    function read(x,y){
      ray.set(new Vector3(x,y,-.6).applyMatrix4(m),f);
      const [hit]=ray.intersectObject(wall);
      assert.ok(hit);
      return [hit.object,hit.point.applyMatrix4(inv).z];
    }
    for(let j=-2;j<=2;j++){
      const [member,depth]=read(j*.64/6+.0001,.44);
      assert.ok(member===glyphs);
      assert.ok(Math.abs(depth-(j%2?.052:0))<.0002);
    }
    for(let k=0;k<6;k++){
      const [member,z]=read((k-2.5)*.104,-.156);
      assert.ok(member===glyphs&&z<.02);
    }
    if(i+1<glyphs.count){
      const [member,z]=read(.88,.44);
      assert.ok(member===beds&&z>.099&&z<.105);
    }
  }
});

test('the facing stones key into the core and every stone channel slopes outward',()=>{
  const blocks=relief.getObjectByName('acropolis:wall-ashlar-quoins');
  const spouts=relief.getObjectByName('acropolis:wall-drainage-gargoyles');
  assert.ok(blocks.count>1500&&spouts.count>=30);
  for(let i=0;i<blocks.count;i++){
    const m=instance(blocks,i);
    const centre=new Vector3(0,0,-.5).applyMatrix4(m);
    const inward=new Vector3(0,0,1).transformDirection(m);
    ray.set(centre,inward);
    const [hit]=ray.intersectObject(wall);
    // At the piers the front face passes through the facing course.
    const end=new Vector3(0,0,0).applyMatrix4(m);
    if(hit&&hit.distance<.1)assert.ok(end.distanceTo(hit.point)>.02);
    else{
      ray.set(centre.clone().addScaledVector(inward,-1.2),inward);
      const [pier]=ray.intersectObject(wall);
      assert.ok(pier&&pier.distance<1.2);
    }
  }
  for(let i=0;i<spouts.count;i++){
    const m=instance(spouts,i);
    function height(x,z){
      ray.set(new Vector3(x,.3,z).applyMatrix4(m),down);
      const [hit]=ray.intersectObject(relief);
      assert.ok(hit&&hit.object===spouts&&hit.instanceId===i);
      return hit.point.y;
    }
    const inner=height(0,-.04),outer=height(0,-.66);
    assert.ok(inner-outer>.04);
    for(const x of [-.167,.167])assert.ok(height(x,-.66)-outer>.094);
  }
});

test('distant shaded joints keep their stone coverage without single-sample flashes',()=>{
  const site=offlineMonument(buildAcropolisWallMasonryDetail);
  const blocks=site.getObjectByName('acropolis:wall-ashlar-quoins');
  const source=blocks.geometry,count=blocks.count;
  // Council v039. Each of these four pixels crosses a thin return
  // that can face due west in the late afternoon.
  const eye=new PerspectiveCamera(47,16/9,.45,2500),light=new DirectionalLight();
  eye.position.set(-252,75.227716,-299);
  eye.quaternion.set(.002999399,.969843889,.011950559,-.243415321);
  const sun=new Vector3(-.841194741,.535097832,.077857029);
  const scene=new Scene(),pass=createBatchPass(light,eye);
  const renderer={domElement:{height:810},shadowMap:{enabled:true,needsUpdate:false}};
  scene.add(eye,site,light);
  scene.updateMatrixWorld(true);
  prepareGLBatch(blocks);
  assert.ok(blocks.userData.filteredTrees);
  pass.batches.push(blocks);
  pass.beforeRender(renderer,scene,eye);
  const distant=blocks.geometry;
  assert.notEqual(distant,source);
  assert.equal(blocks.count,count);
  assert.ok(distant.index.count<source.index.count);
  assert.deepEqual(Object.keys(distant.attributes),Object.keys(source.attributes));
  distant.computeBoundingBox();source.computeBoundingBox();
  assert.ok(distant.boundingBox.equals(source.boundingBox));
  const m=new Matrix3(),v=new Vector3(),ray=new Raycaster();
  for(const [x,y] of [[577,142],[557,158],[609,164],[612,167]]){
    for(let j=0;j<10;j++){
      ray.setFromCamera(new Vector2((x+.05+j*.1)/720-1,1-(y+.5)/405),eye);
      const [hit]=ray.intersectObject(blocks);
      assert.ok(hit,`gap at ${x},${y}, sample ${j}`);
      m.getNormalMatrix(instance(blocks,hit.instanceId));
      v.fromBufferAttribute(distant.attributes.normal,hit.face.a).applyNormalMatrix(m);
      assert.ok(v.dot(sun)<.01,`bright return at ${x},${y}`);
    }
  }
  pass.restore();
  assert.equal(blocks.geometry,source);
  pass.beforeRender(renderer,scene,eye.clone());
  assert.equal(blocks.geometry,source,'reflection uses the original returns');
  renderer.domElement.height=2160;
  pass.beforeRender(renderer,scene,eye);
  assert.equal(blocks.geometry,source,'a resolved edge keeps the full bevel');
  pass.restore();
});
