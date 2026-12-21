import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DoubleSide,Group,Matrix4,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {buildHephaisteion,hephaisteionPlan,hephaisteionLevel,hephaisteionCourt} from '../src/arch/hephaisteion.js';
import {buildHephaisteionPediments,getSculptedFigureGeometry} from '../src/world/athens_sculptures.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {StreetWalkerController} from '../src/core/walker_controller.js';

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

test('on both flanks the walker dates the bronze pair independently of the temple and chamber restoration',async t=>{
  const {sites}=JSON.parse(readFileSync(new URL('../data/history/athens.json',import.meta.url)));
  const entry=sites.find(s=>s.id==='monument-hephaisteion');
  assert.match(entry.evidence,/construction sequence is disputed/i);
  assert.match(entry.period,/Fifth century BCE, cult images installed about 416\/415 BCE/);
  const [x,z]=site.enu,dir=bearingToRotY(site.bearingDeg);
  const prior=Object.getOwnPropertyDescriptor(globalThis,'location');
  t.after(()=>{if(prior)Object.defineProperty(globalThis,'location',prior);else delete globalThis.location;});
  for(const mode of ['open','stevens']){
    const search=mode==='open'?'':'?hephaisteion=stevens';
    Object.defineProperty(globalThis,'location',{value:{search},configurable:true});
    const chamber=await import('../src/arch/hephaisteion.js?label-check='+mode);
    assert.equal(chamber.interiorMode,mode);
    const walker=Object.create(StreetWalkerController.prototype);
    walker.active=true;
    walker.collisionWorld=world;
    const focus=walker._ensureLandmarks().find(m=>m.name===site.name);
    for(const u of [-8.5,8.5]){
      walker.worldPos=new Vector3(x+u*Math.cos(dir),chamber.hephaisteionLevel(heightAt)-1.04+1.65,z-u*Math.sin(dir));
      walker.lookDir=new Vector3(focus.x,focus.y,focus.z).sub(walker.worldPos).normalize();
      const target=walker.getLookTarget();
      assert.equal(target.kind,'landmark');
      assert.equal(target.name,site.name);
      assert.equal(target.completed,entry.period);
      assert.equal(target.district,site.district);
      assert.ok(Math.abs(target.dist-8.57)<.01);
    }
  }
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

test('the outer Doric capitals have a plain round echinus above their flutes',()=>{
  const {geometry}=temple.inst.get('columns'),{position:q}=geometry.attributes;
  const D=p.D,seat=site.colH-.17*D,rings=new Map();
  for(let i=0;i<q.count;i++){
    const y=q.getY(i);
    if(y<seat-.215*D||y>seat-.02*D)continue;
    const r=Math.hypot(q.getX(i),q.getZ(i)),key=y.toFixed(4),ring=rings.get(key)??[r,r];
    rings.set(key,[Math.min(ring[0],r),Math.max(ring[1],r)]);
  }
  assert.ok(rings.size>3);
  for(const [lo,hi] of rings.values())assert.ok(hi-lo<1e-4,'carved relief '+(hi-lo));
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

test('both pediments preserve the cast winding and seat every figure on the true shelf',()=>{
  const relief=offlineMonument(buildHephaisteionPediments);
  near(relief.position.y,hephaisteionLevel(heightAt));
  const m=new Matrix4(),q=new Vector3(),counts=[0,0,0,0];
  const {origin,pitch,depth}=temple.info.pediments[0];
  const back=Math.abs(origin[2]),half=p.ax+p.ci.abacus*.485+.42*p.D;
  for(const batch of relief.children.filter(m=>m.isInstancedMesh)){
    const pos=batch.geometry.attributes.position;
    const reflected=batch.name.endsWith('|reflected');
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,m);
      assert.ok(m.determinant()>0,batch.name);
      counts[(m.elements[14]>0?0:2)+(reflected?1:0)]++;
      let foot=Infinity;
      for(let j=0;j<pos.count;j++){
        q.fromBufferAttribute(pos,j).applyMatrix4(m);
        const h=q.y-origin[1];
        foot=Math.min(foot,h);
        assert.ok(h<(half-Math.abs(q.x))*Math.tan(pitch));
        assert.ok(Math.abs(q.z)>back+.03);
        if(h<.001)assert.ok(Math.abs(q.z)<back+depth+.05);
      }
      near(foot,0);
    }
  }
  assert.ok(counts.every(n=>n>=4));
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
  const sample=(z,x=0)=>new Raycaster(new Vector3(x,10,z),new Vector3(0,-1,0))
    .intersectObject(mesh)[0].point.y;
  near(sample(0),p.floorY);
  near(sample(p.zPorchF),p.floorY);
  assert.ok(Math.abs(sample(p.az))<.03);
  // Broad courses to either side, a shorter flight in the middle.
  for(const x of [-1.20,1.20])assert.ok(Math.abs(sample(p.L/2+.25,x)+.36)<.03);
  near(sample(p.L/2+.25),-.169);
});

test('all 38 drums rest on dressed stone across the full bearing, with level capitals',()=>{
  const paving=new Mesh(temple.mb.paving.geometry());
  const probe=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.04);
  for(const [name,d,level] of [['columns',p.D,0],['porchColumns',p.pD,p.floorY]]){
    const {geometry,matrices}=temple.inst.get(name);
    geometry.computeBoundingBox();
    for(const m of matrices){
      for(let j=0;j<=8;j++){
        const angle=Math.PI*j/4,r=j===8?0:.499*d;
        probe.ray.origin.set(r*Math.cos(angle),geometry.boundingBox.min.y,r*Math.sin(angle)).applyMatrix4(m);
        near(probe.ray.origin.y,level);
        probe.ray.origin.y+=.02;
        const hit=probe.intersectObject(paving)[0];
        assert.ok(hit,'unsupported shaft at '+probe.ray.origin.toArray());
        near(hit.point.y,level);
        near(hit.face.normal.y,1);
      }
      const top=new Vector3(0,geometry.boundingBox.max.y,0).applyMatrix4(m);
      near(top.y,p.colH);
    }
  }
});

test('side aisles and the approach to both porches have no sunken bed or missing flags',()=>{
  const paving=new Mesh(temple.mb.paving.geometry()),ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  function check(x,z,level){
    ray.ray.origin.set(x,level+.06,z);
    const hit=ray.intersectObject(paving)[0];
    assert.ok(hit&&hit.distance<.06301&&hit.distance>.05999,'bad flag at '+[x,z]);
  }
  for(const sign of [-1,1]){
    for(let z=-p.az;z<=p.az;z+=.063)check(sign*5.016,z,0);
    const porch=sign>0?p.zPorchF:p.zPorchB;
    for(let z=porch+.83*sign;Math.abs(z)<p.az;z+=.056*sign)check(.1,z,0);
    for(let z=porch;Math.abs(z)>.03;z-=.062*sign)check(.13,z,p.floorY);
  }
});

test('the inner backing slab stays below the dressed pavement and its rolled joints',()=>{
  const paving=new Mesh(temple.mb.paving.geometry());
  for(const [x,z] of [[5.016,1.5],[-5.016,1.89],[.125,-13.53],[-.74,12.41]]){
    const ray=new Raycaster(new Vector3(x,.05,z),new Vector3(0,-1,0),0,.06);
    const hits=ray.intersectObject(paving);
    assert.equal(hits.length,2);
    near(hits[0].point.y,0);
    assert.ok(hits[1].point.y<-.005);
  }
});

test('the outer corners of the sloping cornice have one face and both slopes meet at the ridge',()=>{
  const marble=new Mesh(temple.marble.geometry());
  const {origin,pitch}=temple.info.pediments[0];
  const half=p.ax+p.ci.abacus*.485+.42*p.D;
  const face=p.az+half-p.ax;
  for(const side of [-1,1])for(const end of [-1,1]){
    for(const [x,h] of [[half-.12,.128],[half-.08,.164],[.018,half*Math.tan(pitch)+.032]]){
      const ray=new Raycaster(new Vector3(side*x,origin[1]+h,end*(face+.5)),new Vector3(0,0,-end),0,.6);
      const hits=ray.intersectObject(marble);
      assert.equal(hits.length,1);
      near(hits[0].point.z,end*face);
    }
  }
});

import {addDoricPolychromyBands,buildHephaisteionTerrace} from '../src/world/athens_monuments.js';

test('ten eastern metopes and four per flank carry reliefs, leaving the west end plain',()=>{
  const materials=Object.fromEntries(
    ['stoaBlue','stoaRed','eggAndDart','weatheredGilt','parian','gold','bronze']
      .map(k=>[k,new MeshBasicMaterial()]));
  const g=new Group(),pose=new Matrix4();
  addDoricPolychromyBands(g,p.W,p.L,p.colH,6,13,13.5,{materials,emblems:false,hephaisteion:true,roofOrnaments:true});
  const strip=g.getObjectByName('doric:raking-sima-madder').geometry.attributes.position;
  const half=p.ax+p.ci.abacus*.485+.42*p.D;
  for(let i=0;i<strip.count;i++){
    const x=Math.abs(strip.getX(i));
    assert.ok(x<1e-5||Math.abs(x-half)<1e-5,'paint must stop at the mitred ends');
  }
  for(const name of ['carved-metopes','metope-fields']){
    const batch=g.getObjectByName('Hephaisteion:'+name);
    assert.equal(batch.count,18);
    const counts=[0,0,0];
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,pose);
      const {x,z}=new Vector3().setFromMatrixPosition(pose);
      if(z>p.az)counts[0]++;
      else{
        assert.ok(z>p.zs.at(-3)&&Math.abs(x)>p.ax);
        counts[x>0?1:2]++;
      }
    }
    assert.deepEqual(counts,[10,4,4]);
  }
});

import {buildAthensCrowds} from '../src/living/crowds.js';
import {slopeSurface} from '../src/city/peripatos-stone.js';

test('the west terrace clears the hillside and both temple approaches meet the walking surface',()=>{
  const group=offlineMonument(buildHephaisteionTerrace);
  group.updateMatrixWorld(true);
  const level=hephaisteionLevel(heightAt),ground=slopeSurface();
  near(group.position.y,level);
  const {walkableHeightAt:walk}=buildAthensCrowds(null,{monuments:group},{people:false});
  const hit=(x,z,y)=>world.resolveCapsule(x,z,y).hitTag;
  const pt=(x,z)=>group.localToWorld(new Vector3(x,0,z));
  const court=hephaisteionCourt;
  for(let i=0;i<=100;i++)for(const side of [-1,1]){
    const w=court.halfWidth+.28,d=court.edge+.28,k=i/50-1;
    for(const q of [pt(side*w,d*k),pt(w*k,side*d)]){
      assert.ok(level-ground(q.x,q.z)>1.10,'hillside through coping at '+q.toArray());
    }
  }
  const wall=pt(court.halfWidth-.01,6);
  assert.equal(hit(wall.x,wall.z,ground(wall.x,wall.z)),'monument:hephaisteion-podium');
  assert.equal(hit(wall.x,wall.z,walk(wall.x,wall.z)),null);
  for(const dx of [-.27,0,.27]){
    let prev,steps=0;
    for(let i=0;i<1450;i++){
      const q=pt(dx,31-i*.02),h=walk(q.x,q.z);
      assert.equal(hit(q.x,q.z,h),null,'blocked at '+[q.x,q.z,h]);
      if(prev!==undefined){
        assert.ok(Math.abs(prev-h)<.204,'broken approach at '+[q.x,q.z,h-prev]);
        if(h-prev>.135)steps++;
      }
      prev=h;
    }
    assert.ok(steps>=33);
    near(prev,level+p.floorY);
  }

  const altar=group.getObjectByName('Hephaisteion:east-altar');
  const basin=altar.getObjectByName('Hephaisteion:perirrhanterion');
  const checks=[[altar,0,0,2.24,1.74,.08,-.11,'altar'],[basin,court.basinX,court.basinZ,.43,.43,.16,-.14,'basin']];
  for(const [model,x,z,w,d,top,bottom,tag] of checks){
    const centre=model.localToWorld(new Vector3(x,0,z));
    assert.equal(hit(centre.x,centre.z,ground(centre.x,centre.z)),'monument:hephaisteion-'+tag);
    for(const a of [-1,1])for(const b of [-1,1]){
      const q=model.localToWorld(new Vector3(x+a*w,0,z+b*d)),floor=ground(q.x,q.z);
      assert.ok(q.y+top>floor+.025,tag+' buried');
      if(tag==='basin')assert.ok(q.y+bottom<floor,tag+' unsupported');
    }
  }
  const rim=group.worldToLocal(basin.localToWorld(new Vector3(court.basinX-.74,1.30,court.basinZ)));
  assert.ok(rim.x>court.stairWidth/2+.84+.38);
  const cheeks=group.getObjectByName('monument:approach-cheeks-hephaisteion-east-stairs');
  cheeks.geometry.computeBoundingBox();
  const toe=cheeks.geometry.boundingBox.max.z-.55;
  for(const side of [-1,1])for(const z of [court.edge+.12,toe]){
    const q=pt(side*(court.stairWidth/2+.32),z);
    assert.equal(hit(q.x,q.z,ground(q.x,q.z)),'monument:hephaisteion-newel');
  }
});
