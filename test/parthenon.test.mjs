import {sanctuary,plinthTop} from '../src/arch/naos.js';
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {approaches,buildParthenon,parthenonFloor,plan,parthenon} from '../src/arch/parthenon.js';
import {applyParthenonLight,readVisibility} from '../src/arch/parthenon-light.js';
import {ensureStoneUV} from '../src/arch/temple-distance.js';
import {distantDoric} from '../src/core/gl-distant-columns.js';
import {declareRole} from '../src/core/roles.js';
import {Group,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {summitPoint,summitLocal,westBay} from '../src/world/parthenon-axis.js';

let profile,temple,world;
before(async()=>{
  const fetch=globalThis.fetch;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  const {W,L}=parthenon;
  const grid=[-.5,0,.5];
  const base=Math.max(heightAt(...summitPoint(0,0))+1.55,...grid.flatMap(i=>grid.map(j=>
    heightAt(...summitPoint(i*(W+4),j*(L+4)))+.45)));
  profile=approaches(base,heightAt);
  temple=buildParthenon(profile);
  world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
});
test('each rendered shaft has a collider at its real centre, including the contracted bays',()=>{
  const cylinders=[...new Set([...world.grid.values()].flat())].filter(item=>item.tag==='monument:parthenon-col');
  assert.equal(cylinders.length,58);
  for(const key of ['columns','porchColumns']) for(const m of temple.inst.get(key).matrices){
    const [x,z]=summitPoint(m.elements[12],m.elements[14]);
    assert.ok(cylinders.some(c=>Math.hypot(c.cx-x,c.cz-z)<1e-5));
  }
});
test('the west flight lines up with the middle pair of columns and the doorway',()=>{
  const west=profile.flights.find(f=>f.sign<0);
  assert.equal(west.axis,westBay);
  assert.equal(west.axis,0);
  assert.ok(Math.abs((plan.xs[3]+plan.xs[4])/2-west.axis)<1e-7);
});
test('neither aisle cuts through a column, floats at the toe or steps through a ledge',()=>{
  for(const {sign,rows,half,axis} of profile.flights){
    assert.ok(rows.length>4);
    for(const side of [-.95,0,.95]){
      let previous;
      for(let i=0;i<=720;i++){
        const z=sign*(63.96-i*.05), x=axis+half*side;
        const pt=summitPoint(x,z);
        const height=Math.max(heightAt(...pt),parthenonFloor(profile,...pt)??-Infinity);
        if(i)assert.ok(Math.abs(height-previous)<.226,JSON.stringify({x,z,height,previous}));
        previous=height;
        if(!side)assert.equal(world.resolveCapsule(...pt,height).hitTag,null);
      }
    }
  }
  assert.equal(parthenonFloor(profile,180,58),null);
  assert.ok(Math.abs(summitLocal(...summitPoint(0,-36))[1]+36)<1e-6);
});
test('Blender visibility binds to the shipped stone and both instanced column meshes',()=>{
  const bytes=readFileSync(new URL('../src/data/parthenon-light.bin',import.meta.url));
  const counts=[temple.mb.dressed.count,...['columns','porchColumns'].map(k=>temple.inst.get(k).geometry.attributes.position.count),temple.mb.tiles.count];
  const blocks=readVisibility(bytes,counts);
  assert.deepEqual(blocks?.map(b=>b.length),counts);
  for(const b of blocks)assert.ok(b.some(v=>v>150)&&b.some(v=>v<35));
  assert.equal(readVisibility(bytes.slice(0,-1),counts),null);
  assert.equal(readVisibility(bytes,counts.reverse()),null);
});

test('the distant peristyle preserves the surface-weighted colour of the baked columns',()=>{
  const group=new Group(),stone=new MeshStandardMaterial({vertexColors:true});
  for(const key of ['dressed','columns','porchColumns','tiles']){
    const geometry=temple.inst.get(key)?.geometry.clone()??temple.mb[key].geometry();
    const part=new Mesh(geometry,stone);
    part.name='Parthenon:'+key;
    group.add(part);
  }
  applyParthenonLight(group,readFileSync(new URL('../src/data/parthenon-light.bin',import.meta.url)),stone);
  const mesh=group.getObjectByName('Parthenon:columns');
  ensureStoneUV(mesh.geometry);
  declareRole(mesh,{distant:'parthenon'});
  const near=mesh.geometry,far=distantDoric(mesh).geometry;
  assert.deepEqual(Object.keys(far.attributes),Object.keys(near.attributes));
  assert.equal(far.index.count/3,252);
  function mean(g){
    const {position:p,normal:n,color:c}=g.attributes,ix=g.index.array;
    const a=new Vector3(),b=new Vector3(),v=new Vector3(),sum=new Vector3();
    let weight=0;
    for(let i=0;i<ix.length;i+=3){
      a.fromBufferAttribute(p,ix[i]);
      b.fromBufferAttribute(p,ix[i+1]);
      v.fromBufferAttribute(p,ix[i+2]);
      const area=b.sub(a).cross(v.sub(a)).length();
      for(let j=i;j<i+3;j++){
        const id=ix[j];
        if(Math.abs(n.getY(id))>.85)continue;
        sum.addScaledVector(v.fromBufferAttribute(c,id),area);
        weight+=area;
      }
    }
    return sum.divideScalar(weight);
  }
  const original=mean(near),reduced=mean(far);
  assert.ok(original.x<.93&&original.z<original.x);
  assert.ok(original.distanceTo(reduced)<.01,'distant white flash at the tier change');
  const {position:p,color:c}=far.attributes;
  for(let i=0;i<p.count;i++)if(p.getY(i)<.001){
    assert.ok(c.getX(i)<reduced.x-.04&&c.getZ(i)<c.getX(i),'warm occlusion at the foot');
  }
});

test('west Ionic columns and the two eastern tiers stay on opposite sides of the partition',()=>{
  const instances=name=>temple.inst.get(name).matrices.map(m=>m.elements);
  const west=instances('westIonic'), lower=instances('eastLower'), upper=instances('eastUpper');
  assert.equal(west.length,4);
  assert.ok(west.every(m=>m[14]<-7.7));
  assert.equal(lower.length,23);
  assert.ok(lower.every(m=>m[14]>-6.7));
  assert.deepEqual(lower.map(m=>[m[12],m[14]]),upper.map(m=>[m[12],m[14]]));
});

test('all nine compact relief models have finite vertices and valid faces',async()=>{
  const {readFigures}=await import('../src/arch/parthenon-relief.js');
  const bytes=readFileSync(new URL('../src/data/parthenon-relief.bin',import.meta.url));
  const figures=readFigures(bytes);
  assert.equal(figures.length,9);
  for(const g of figures){
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    assert.ok(g.index.count%3===0&&g.index.array.every(i=>i<g.attributes.position.count));
  }
  assert.throws(()=>readFigures(bytes.subarray(0,-1)));
  const corrupt=Buffer.from(bytes);
  corrupt.writeFloatLE(NaN,12);
  assert.throws(()=>readFigures(corrupt),/Invalid carving data/);
  figures[4].computeBoundingBox();
  assert.ok(figures[4].boundingBox.min.y>.11,'remove the museum plinth before relief compression');
});

test('a result with stills alone cannot pass the Parthenon gate',async()=>{
  const {technicalIssues}=await import('../tools/city-gate.mjs');
  const {selectLocation}=await import('../tools/city-scenes.mjs');
  const scene=selectLocation('parthenon');
  const record={scene:scene.id,round:'clear',visible:true,backend:'WebGPU',width:1440,height:810,
    errors:[],failedResources:[],frames:scene.views.map(({id})=>({id,hour:15,ms:2000,frames:75,p95:33,worst:50,post:true}))};
  assert.ok(technicalIssues(scene,record).some(issue=>issue.includes('climb')));
  record.ascent={station:-27.1,offset:.1,rise:7.8,footsteps:Array(28).fill('stone'),
    climb:{path:Array(371),collisions:[],displacement:37,fps:34,p95:40,worst:77}};
  assert.ok(technicalIssues(scene,record).some(issue=>issue.includes('doors')));
  const crossing={path:Array(124),collisions:[],displacement:12.3,fps:34,p95:42,worst:77};
  Object.assign(record.ascent,{inside:-14.3,outside:-27.4,inward:crossing,outward:crossing});
  assert.ok(technicalIssues(scene,record).some(issue=>issue.includes('Athena')));
  record.east={inside:9.5,outside:29.1,footsteps:Array(30).fill('stone'),
    inward:{...crossing,displacement:24},outward:{...crossing,displacement:19}};
  record.east.outward.inputLost=true;
  assert.ok(technicalIssues(scene,record).some(issue=>issue.includes('east outward')));
  record.east.outward.inputLost=false;
  assert.deepEqual(technicalIssues(scene,record),[]);
  record.ascent.climb.collisions.push('column');
  record.ascent.climb.worst=154;
  assert.equal(technicalIssues(scene,record).length,2);
});

test('the hillside only occludes the audience when no sector can be seen',async()=>{
  const {audienceSightline}=await import('../src/living/theatre-sightline.js');
  const visible={intersectsBox:()=>true};
  const rows=[{x:100,y:80,z:90,isTheatre:true},{x:125,y:85,z:140,isTheatre:true}];
  const high=audienceSightline(rows,()=>150);
  assert.equal(high(0,152,0,visible),false);
  assert.equal(high(95,90,122,visible),true);
  assert.equal(high(0,220,0,visible),true);
  assert.equal(high(0,152,0,null),true);
  const opening=audienceSightline(rows,(x,z)=>z>x?65:150);
  assert.equal(opening(0,152,0,visible),true);
});

test('the real summit blocks the tier arc, while the orchestra and aisles retain it',async()=>{
  const {audienceSightline}=await import('../src/living/theatre-sightline.js');
  const {getTheatreTierLayout}=await import('../src/world/athens_monuments.js');
  const {MONUMENTS_406BCE}=await import('../src/data/monuments_406bce.js');
  const {bearingToRotY}=await import('../src/geo/enu.js');
  const {enu,bearingDeg}=MONUMENTS_406BCE.theatre_dionysus;
  const A=bearingToRotY(bearingDeg), seats=[];
  const {aStart,tierSpan,tiers,bowlCenterZ,curvOff}=getTheatreTierLayout();
  for(const t of tiers)for(let i=0;i<=100;i++){
    const a=aStart+tierSpan*(.05+.93*i/100);
    const r=t.rMid+curvOff(a,t.idx)-.26;
    const u=Math.cos(a)*r,v=bowlCenterZ-Math.sin(a)*r;
    seats.push({x:enu[0]+u*Math.cos(A)+v*Math.sin(A),z:enu[1]-u*Math.sin(A)+v*Math.cos(A),
      y:heightAt(...enu)+t.seatTopY-.3,isTheatre:true});
  }
  const sees=audienceSightline(seats,heightAt);
  const from=(x,z)=>sees(x,heightAt(x,z)+2,z,{intersectsBox:()=>true});
  for(const pt of [[92,106],[100,146],[132,166]])assert.ok(from(...pt));
  for(const pt of [[-36,6],[32,-10],[54,-15],[-22,18]])assert.ok(!from(...pt));
});

test('both doors admit a walking capsule and both chambers retain their walls and furnishings',()=>{
  const hit=(x,z)=>world.resolveCapsule(...summitPoint(x,z),profile.base+plan.floorY).hitTag;
  for(const sign of [-1,1]){
    for(let i=0;i<170;i++){
      const z=sign*(27.6-.1*i);
      for(const x of [-.36,0,.36])assert.equal(hit(x,z),null,JSON.stringify({x,z}));
    }
    for(const side of [-1,1]){
      assert.equal(hit(side*(plan.cw-plan.t)/2,sign*14),'monument:parthenon-anta');
      assert.equal(hit(side*4.75,sign*25),'monument:parthenon-wall');
      assert.equal(hit(side*1.94,sign*23.16),'monument:parthenon-door');
    }
  }
  for(const [x,z,part] of [[0,-7.2,'partition'],[-3.41,-19.95,'inner'],[6.74,6.74,'inner'],
    [0,2.41,'plinth'],[-2.05,-10.3,'lamp'],[4.65,3.7,'lamp'],[3.87,2.47,'plinth'],[4.15,-9.2,'chest']])
    assert.equal(hit(x,z),'monument:parthenon-'+part);
});

test('both leaves clear the outer wings and the pedestal from the east steps',async()=>{
  const {Mesh,Raycaster,Vector3}=await import('three');
  const {SHOTS}=await import('../tools/city-views.mjs');
  const {posXZ:[x,z],dy}=SHOTS.find(s=>s.id===14);
  const [u,v]=summitLocal(x,z);
  const eye=new Vector3(u,heightAt(x,z)+dy-profile.base,v);
  const bronze=new Mesh(temple.mb.bronze.geometry());
  // Stop just beyond the doors. The wing tips and corners of the dais
  // give the widest rays from this approach, far outside the central aisle.
  for(const side of [-1,1]){
    for(const point of [[3.82,9.30,1.25],[3.98,4,2.42],[4.0325,1.65,2.65]]){
      const target=new Vector3(side*point[0],point[1],point[2]);
      const ray=new Raycaster(eye,target.sub(eye).normalize(),0,20);
      assert.equal(ray.intersectObject(bronze).length,0,'door obscures '+[side,point]);
    }
    const a=parthenon.eastSwing,r=plan.doorW*.46;
    const leafX=side*(plan.doorW/2-r*Math.cos(a)+.07*Math.sin(a));
    const leafZ=plan.z1-plan.t-.1-r*Math.sin(a)-.07*Math.cos(a);
    const feet=profile.base+plan.floorY;
    assert.equal(world.resolveCapsule(...summitPoint(leafX,leafZ),feet).hitTag,'monument:parthenon-door');
    assert.equal(world.resolveCapsule(...summitPoint(side*1.47,leafZ),feet).hitTag,null);
  }
  bronze.geometry.dispose();
  bronze.material.dispose();
});

test('the outer Doric echinus flares evenly without an egg-and-dart relief',()=>{
  const {position:p}=temple.inst.get('columns').geometry.attributes;
  // Examine horizontal sections between the annulets and abacus. The
  // shaft below is fluted and the slab above is square.
  const rings=new Map();
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),drop=(parthenon.colH-y)/plan.D;
    if(drop<=.171||drop>=.389)continue;
    if(!rings.has(y))rings.set(y,[]);
    rings.get(y).push(Math.hypot(p.getX(i),p.getZ(i)));
  }
  assert.ok(rings.size>5);
  let last=0;
  for(const [,radii] of [...rings].sort(([a],[b])=>a-b)){
    assert.ok(radii.length>=40);
    assert.ok(Math.max(...radii)-Math.min(...radii)<1e-5);
    assert.ok(radii[0]>last);
    last=radii[0];
  }
});

test('both stair returns are bonded across risers and support every coping',async()=>{
  const {DoubleSide,Raycaster}=await import('three');
  const stairs=new Mesh(temple.mb.dressed.geometry());
  stairs.material.side=DoubleSide;
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.19);
  for(const {rows,axis,sign,half} of profile.flights)for(const side of [-1,1]){
    // A ray outside the continuous stair bed should cross the coping
    // and immediately meet its supporting block without a visible gap.
    for(const [i,y] of rows.entries()){
      ray.ray.origin.set(axis+side*(half+.394),y+.28,sign*(parthenon.L/2+(i+.5)*.39));
      const hits=ray.intersectObject(stairs,false);
      assert.ok(hits.some(h=>Math.abs(h.point.y-y-.26)<1e-5&&h.face.normal.y>.99));
      for(const facing of [-1,1])assert.ok(hits.some(h=>
        Math.abs(h.point.y-y-.115)<1e-5&&facing*h.face.normal.y>.99));
    }
  }
  const {axis,half}=profile.flights[0];
  const {position:p,normal:n}=stairs.geometry.attributes,index=stairs.geometry.index.array;
  // On the exposed west flight, compare the two full courses at eye
  // level. End joints must alternate and no face may span two courses.
  for(const side of [-1,1]){
    const joints=new Map();
    for(let i=0;i<index.length;i+=3){
      const ids=index.subarray(i,i+3);
      if(!ids.every(k=>n.getX(k)*side>.999&&Math.abs((p.getX(k)-axis)*side-half-.41)<.004))continue;
      const z=Array.from(ids,k=>-p.getZ(k)-parthenon.L/2);
      if(Math.max(...z)<2.5)continue;
      const ys=Array.from(ids,k=>p.getY(k));
      assert.ok(Math.max(...ys)-Math.min(...ys)<.54,'full-height post in a stair wall');
      const top=Math.max(...ys);
      if(top< -3.0||top> -1.9||Math.max(...z)>7)continue;
      if(!joints.has(top))joints.set(top,new Set());
      joints.get(top).add(Math.max(...z));
    }
    const bonded=[...joints.values()].map(row=>[...row].filter(z=>z>3)).filter(r=>r.length>=2);
    // The surveyed terrace leaves ten steps, whose sides are mostly buried.
    if(profile.flights[0].rows.length>14)assert.ok(bonded.length>=2);
    const [a=[],b=[]]=bonded;
    for(const x of a)for(const y of b)assert.ok(Math.abs(x-y)>.4,'aligned joints');
  }
  stairs.geometry.dispose();
  stairs.material.dispose();
});

test('riser faces sit clear of the backing masonry on both staircases',async()=>{
  const {Mesh,Raycaster,Vector3}=await import('three');
  const stairs=new Mesh(temple.mb.dressed.geometry());
  for(const {rows,axis,sign} of profile.flights){
    for(const i of [2,Math.floor(rows.length/2),rows.length-2]){
      const front=sign*(parthenon.L/2+(i+1)*.39);
      // Probe along the step normal at mid-height, away from the joints.
      const ray=new Raycaster(new Vector3(axis+.123,rows[i]-.086,front+sign*.1),
        new Vector3(0,0,-sign),0,.155);
      const hits=ray.intersectObject(stairs,false);
      assert.ok(hits.length>=2);
      assert.ok(Math.abs(hits[0].distance-.1)<.001);
      assert.ok(hits[1].distance-hits[0].distance>.015,'Core overlaps a dressed stone');
    }
  }
  stairs.geometry.dispose();
});

test('the opposite room stays hidden and indoor sound starts only beyond a portal',async()=>{
  const {chamberVisibility}=await import('../src/arch/parthenon.js');
  const {Group,Object3D}=await import('three');
  const group=new Group();
  for(const name of [...temple.inst.keys(),...Object.keys(temple.mb)]){
    const part=new Object3D();
    part.name='Parthenon:'+name;
    group.add(part);
  }
  group.userData.parthenon=profile;
  const visit=chamberVisibility(group);
  function check(u,v,west,east,inside,height=2){
    const [x,z]=summitPoint(u,v);
    assert.equal(visit(x,profile.base+height,z),inside);
    for(const key of ['westIonic','timber','eastLower','eastUpper'])
      assert.equal(group.getObjectByName('Parthenon:'+key).visible,key.startsWith('east')?east:west);
  }
  check(0,-30,true,false,false);
  check(0,-16,true,false,true);
  check(12,-16,true,false,false);
  check(0,15,false,true,true);
  check(0,35,false,true,false);
  check(0,-7.2,true,true,false,15);
  check(0,-30,true,false,false);
});

test('the cast sits on the dais, clears the beams and retains two finishes and cavity detail',async()=>{
  const {castPosition:[x,y,z],readCast}=await import('../src/arch/parthenon-cast.js');
  const bytes=readFileSync(new URL('../src/data/parthenon-cast.bin',import.meta.url));
  const cast=readCast(bytes);
  cast.computeBoundingBox();
  const {min,max}=cast.boundingBox;
  assert.ok(Math.max(Math.abs(min.x+x),Math.abs(max.x+x))<sanctuary.halfWidth && min.z+z>-1.45 && max.z+z<2.65);
  assert.ok(Math.abs(min.y+y-plinthTop)<.002 && Math.abs(max.y+y-12.014)<.003);
  assert.ok(cast.index.count%3===0 && cast.index.count<=3*89000);
  const a=cast.attributes.finish;
  assert.equal(a.count,cast.attributes.position.count);
  assert.ok(a.array.every(k=>k>=0&&k<=1));
  assert.ok(a.array.some((k,i)=>i%2===0&&k>.95));
  assert.ok(a.array.some((k,i)=>i%2===0&&k<.01));
  assert.ok(a.array.some((k,i)=>i%2===1&&k<.4));
  assert.throws(()=>readCast(bytes.subarray(0,-2)));
  const wrong=Buffer.from(bytes);
  wrong.writeUInt16LE(65535,wrong.length-2);
  assert.throws(()=>readCast(wrong),/index/);
});

test('both chambers have a separate surface above the floor bedding and below the lamp feet',()=>{
  const tiles=temple.mb.tiles.geometry();
  tiles.computeBoundingBox();
  const {min,max}=tiles.boundingBox;
  assert.ok(min.y>=plan.floorY+.008 && max.y<plan.floorY+.061);
  assert.ok(min.z< -24 && max.z>24 && min.x< -9 && max.x>9);
  assert.ok(!temple.mb.timber.empty);
});

test('every inner shaft rests on one dressed block, with its capital bearing against the beam',async()=>{
  const {Mesh,Raycaster,Vector3}=await import('three');
  const floor=new Mesh(temple.mb.tiles.geometry());
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,1);
  for(const [name,top,r] of [['westIonic',9.74,.725],['eastLower',6.76,.545],['eastUpper',12.61,.365]]){
    const {geometry,matrices}=temple.inst.get(name);
    geometry.computeBoundingBox();
    for(const {elements:m} of matrices){
      const [x,base,z]=m.slice(12,15);
      assert.ok(Math.abs(geometry.boundingBox.max.y+base-top)<1e-5);
      assert.ok(Math.abs(geometry.boundingBox.min.y)<1e-5);
      if(name==='eastUpper'){assert.equal(base,7.41);continue}
      for(let j=0;j<8;j++){
        const u=x+r*Math.cos(j*Math.PI/4),v=z+r*Math.sin(j*Math.PI/4);
        ray.ray.origin.set(u,1,v);
        const hits=ray.intersectObject(floor,false);
        assert.ok(hits.length && Math.abs(hits[0].point.y-base)<1e-5,'missing or intersecting bed '+[u,v]);
        assert.ok(Math.abs(parthenonFloor(profile,...summitPoint(u,v))-profile.base-base)<1e-5);
      }
      assert.equal(world.resolveCapsule(...summitPoint(x,z),profile.base+base).hitTag,'monument:parthenon-inner');
    }
  }
  floor.geometry.dispose();
});

test('far columns retain the stone lighting and return to full detail under zoom',async()=>{
  const {BufferAttribute}=await import('three');
  const {templeDistance,ensureStoneUV}=await import('../src/arch/temple-distance.js');
  const geometry=temple.inst.get('columns').geometry.clone();
  geometry.setAttribute('color',new BufferAttribute(new Float32Array(geometry.attributes.position.count*3).fill(.75),3));
  ensureStoneUV(geometry);
  const obj={geometry};
  const children=[-1,1].map(sign=>({userData:{axis:'z',face:sign*33}}));
  const adjust=templeDistance(k=>k==='columns'?obj:k==='stone-reliefs'?{children}:null,plan);
  adjust(0,3,440,900);
  assert.ok(obj.geometry.index.count<geometry.index.count);
  assert.ok(obj.geometry.attributes.color.array.every(v=>v===.75));
  assert.deepEqual(children.map(o=>o.visible),[false,true]);
  const far=obj.geometry;
  const layout=g=>Object.entries(g.attributes).map(([k,v])=>[k,v.itemSize,v.normalized]);
  assert.deepEqual(layout(far),layout(geometry));
  const {uv,position}=far.attributes;
  assert.equal(uv.count,position.count);
  for(let i=0;i<position.count;i++){
    assert.ok(Math.abs(uv.getX(i)-(position.getX(i)+position.getZ(i))*.5)<1e-5);
    assert.equal(uv.getY(i),position.getY(i)*.5);
  }
  adjust(0,3,440,1900);
  assert.equal(obj.geometry,far);
  adjust(0,3,440,3400);
  assert.equal(obj.geometry,geometry);
  adjust(0,18,-17,900);
  assert.ok(children.every(o=>o.visible));
  far.dispose();
  geometry.dispose();
});

test('each inner column has one contact patch confined to the dressed face of its slab',()=>{
  const {position,aux}=temple.mb.tiles.geometry().attributes;
  const seats=[];
  for(const [key,radius,half] of [['eastLower',.545,.74],['westIonic',1.06*.6825,.877]]){
    for(const {elements:m} of temple.inst.get(key).matrices){
      seats.push({x:m[12],z:m[14],y:m[13],radius,half,tones:new Set(),centre:0,edge:0});
    }
  }
  assert.equal(seats.length,27);
  for(let i=0;i<position.count;i++){
    const foot=aux.getZ(i),tone=aux.getW(i);
    assert.ok(foot>=0&&foot<=1&&tone>=-.083&&tone<=.043);
    if(!foot)continue;
    const x=position.getX(i),z=position.getZ(i);
    const found=seats.filter(s=>Math.abs(x-s.x)<s.half&&Math.abs(z-s.z)<s.half);
    assert.equal(found.length,1);
    const s=found[0],distance=Math.hypot(x-s.x,z-s.z);
    assert.ok(Math.abs(position.getY(i)-s.y)<1e-5);
    assert.ok(distance<s.radius+.14801);
    if(distance<s.radius){assert.equal(foot,1);s.centre++}
    else if(foot<1)s.edge++;
    s.tones.add(tone);
  }
  for(const s of seats){
    assert.equal(s.tones.size,1);
    assert.ok(s.centre>0&&s.edge>0);
  }
  assert.equal(new Set(seats.map(s=>[...s.tones][0])).size,27);
});

test('the east roof clears the crest and closes against both walls above the portico',async()=>{
  const {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3}=await import('three');
  const material=new MeshBasicMaterial({side:DoubleSide});
  const shell=['interior','marble','gold'].map(key=>new Mesh(temple.mb[key].geometry(),material));
  const ray=new Raycaster(new Vector3(),new Vector3(0,1,0),0,4);
  for(const x of [-2.25,.04,1.17])for(const z of [-.13,.65,1.1]){
    ray.ray.origin.set(x,10,z);
    const hit=ray.intersectObjects(shell,false)[0];
    assert.ok(hit && hit.point.y>=sanctuary.ceiling-.342 && hit.point.y<=sanctuary.ceiling+.002);
    assert.ok(hit.point.y-sanctuary.pavement-sanctuary.crest>1.2);
  }
  for(const sign of [-1,1]){
    ray.ray.direction.set(sign,0,0);
    for(const y of [12.85,12.939,12.99,13.12,13.33]){
      ray.ray.origin.set(8.31*sign,y,7.6);
      const hit=ray.intersectObjects(shell,false)[0];
      assert.ok(hit && Math.abs(Math.abs(hit.point.x)-(plan.cw/2-plan.t))<.031,'open wall at '+[sign,y]);
    }
  }
  for(const m of shell)m.geometry.dispose();
  material.dispose();
});

test('a visitor can circle the full pedestal in either direction without touching the lamps',()=>{
  for(const sign of [-1,1]){
    const path=[[0,12],[0,5.4],[5.58,5.4],[5.58,-2.6],[0,-2.6]];
    for(let j=1;j<path.length;j++){
      const [x,z]=path[j-1],[u,v]=path[j];
      const steps=Math.ceil(Math.hypot(u-x,v-z)/.08);
      for(let k=0;k<=steps;k++){
        const point=[sign*(x+(u-x)*k/steps),z+(v-z)*k/steps];
        const coords=summitPoint(...point);
        const y=parthenonFloor(profile,...coords);
        assert.ok(Math.abs(y-profile.base-sanctuary.pavement)<.002,'step on path at '+point);
        assert.equal(world.resolveCapsule(...coords,y).hitTag,null,'walking path at '+point);
      }
    }
  }
});

test('Nike, the stone inlays, locks and recessed figures survive the single-draw cast',async()=>{
  const {shoulderLocks}=await import('../src/arch/athena-hair.js');
  const {athenaSpear,athenaSleeveCuffs,athenaHelmetCrests,athenaEyes}=await import('../src/arch/athena-regalia.js');
  const {athenaRoundel}=await import('../src/arch/athena-roundel.js');
  const {pandoraRelief}=await import('../src/arch/pandora.js');
  const {castPosition,readCast,templeCast}=await import('../src/arch/parthenon-cast.js');
  const {reliefFigures}=await import('../pipeline/parthenon-bands.mjs');
  const base=readCast(readFileSync(new URL('../src/data/parthenon-cast.bin',import.meta.url)));
  const figures=reliefFigures(),sculpture=templeCast(base,figures);
  const {position,finish}=sculpture.attributes;
  assert.equal(position.count,finish.count);
  assert.ok(sculpture.index.count>base.index.count && sculpture.index.array.every(i=>i<position.count));
  // After the scan and the closed cuts of its left arm the parts follow in this order.
  const pandora=pandoraRelief(figures),locks=shoulderLocks();
  const parts=[['shield',athenaRoundel(base,figures)],['field',pandora.gold],['field',pandora.ivory],
    ['spear',athenaSpear()],['sleeves',athenaSleeveCuffs()],['locks',locks],['crests',athenaHelmetCrests()],['eyes',athenaEyes()]];
  const part=new Array(position.count).fill('scan');
  let start=position.count-parts.reduce((n,[,g])=>n+g.attributes.position.count,0);
  part.fill('cuts',base.attributes.position.count,start);
  for(const [name,g] of parts){
    const n=g.attributes.position.count;
    part.fill(name,start,start+n);
    // The base relief is moved to its place and shaded there. All else arrives as it was carved.
    if(name!=='field')for(const [key,size] of [['position',3],['finish',2]])
      assert.deepEqual(sculpture.attributes[key].array.slice(size*start,size*(start+n)),g.attributes[key].array,name+' '+key);
    start+=n;
  }
  let inlays=0,feathers=0,field=0,roundel=0,foot=Infinity,butt=Infinity;
  let recesses=0,highlights=0;
  // 154,976 triangles at first. Spear, sleeves, crests, eyes and the inner face of
  // the shield (9d84d0d, 0ebc81f, bad3283) made them 274,574; a tenth is to spare.
  assert.ok(sculpture.index.count<3*302000);
  // The assembled ornament omits only exact coincidences at turned poles.
  const ix=sculpture.index.array;
  const same=(a,b)=>position.getX(a)===position.getX(b)&&position.getY(a)===position.getY(b)
    &&position.getZ(a)===position.getZ(b);
  for(let i=base.index.count;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],c=ix[i+2];
    assert.ok(!same(a,b)&&!same(b,c)&&!same(a,c));
  }
  for(let i=0;i<position.count;i++){
    const x=position.getX(i)+castPosition[0],y=position.getY(i)+castPosition[1],z=position.getZ(i)+castPosition[2];
    assert.ok(y>sanctuary.pavement&&y<sanctuary.ceiling);
    if(finish.getY(i)===0){
      assert.ok(y>10.26 && y<10.49 && x>0 && x<.56 && finish.getX(i)===1);
      inlays++;
    }
    if(x< -3.33 && y>8.65)feathers++;
    if(part[i]==='locks'){
      assert.ok(Math.abs(x)<.8&&y>plinthTop+6.6&&y<plinthTop+8.1);
      assert.equal(finish.getX(i),0);
    }else if(part[i]==='shield'){
      assert.ok(x>.8&&x<sanctuary.halfWidth);
      assert.ok(y<plinthTop+4.5&&Math.abs(z-sanctuary.centre)<sanctuary.halfDepth);
      assert.equal(finish.getX(i),0);
      assert.ok(finish.getY(i)>0&&finish.getY(i)<=1);
      if(finish.getY(i)<.60)recesses++;
      if(finish.getY(i)>.90)highlights++;
      foot=Math.min(foot,y);
      roundel++;
    }else if(part[i]==='field'){
      assert.ok(y>sanctuary.pavement+.42 && y<plinthTop-.231 && z>2.35 && z<2.5);
      field++;
    }else if(part[i]==='spear'){
      assert.ok(x>1.6&&x<2.13&&finish.getX(i)===0);
      butt=Math.min(butt,y);
    }else if(part[i]==='eyes')assert.ok(y>10.26&&y<10.49&&x>0&&x<.56);
  }
  assert.ok(inlays>100 && feathers>70 && field>5000);
  assert.ok(roundel>17000&&Math.abs(foot-plinthTop)<.001&&Math.abs(butt-plinthTop)<.001);
  // Both the chased field and the high points of the relief have to
  // survive merging. A bright backing makes the small figures disappear.
  assert.ok(recesses>roundel*.2&&highlights>roundel*.2);
  assert.equal(base.attributes.position.getY(0),position.getY(0));
  base.dispose();sculpture.dispose();for(const [,g] of parts)g.dispose();
});

test('the goddess a visitor sees, with her own head, helmet and aegis, is one draw within its budget',async()=>{
  const {headReady,readHead}=await import('../src/arch/athena-head.js');
  const {castPosition,readCast,templeCast}=await import('../src/arch/parthenon-cast.js');
  const {reliefFigures}=await import('../pipeline/parthenon-bands.mjs');
  const base=readCast(readFileSync(new URL('../src/data/parthenon-cast.bin',import.meta.url)));
  assert.equal(headReady(),false);
  const face=readHead(readFileSync(new URL('../assets/sculpture/parthenos-head-face.bin',import.meta.url)));
  const shown=templeCast(base,reliefFigures()),{position,normal,finish}=shown.attributes,ix=shown.index.array;
  assert.ok(headReady()&&face.index.count>3*40000);
  assert.ok(ix.every(i=>i<position.count)&&[position,normal,finish].every(a=>a.array.every(Number.isFinite)));
  // Her crests stay clear of the ceiling, and nothing of the scan's older head stays beside the new one.
  for(let i=1;i<position.array.length;i+=3)assert.ok(position.array[i]+castPosition[1]<sanctuary.ceiling);
  const scan=base.attributes.position.count;
  for(let i=0;i<ix.length;i+=3)if(ix[i]<scan&&ix[i+1]<scan&&ix[i+2]<scan){
    const at=k=>(position.array[3*ix[i]+k]+position.array[3*ix[i+1]+k]+position.array[3*ix[i+2]+k])/3;
    assert.ok(at(0)<-1||at(1)<7.99,'older head left at '+[at(0),at(1),at(2)]);
  }
  // The new head, helmet, aegis and Medusa (c51a2f3, 1579445) bring her to 474,323 triangles.
  assert.ok(shown.index.count<3*521000);
  base.dispose();shown.dispose();
});

test('all outside and porch drums bear on one flush stone, even at the contracted corners',async()=>{
  const {Mesh,Raycaster,Vector3}=await import('three');
  const dressed=new Mesh(temple.mb.dressed.geometry());
  const probe=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.04);
  for(const [name,d,y,n,head] of [['columns',plan.D,0,46,plan.colH],['porchColumns',plan.pD,plan.floorY,12,plan.porchTop]]){
    const {geometry,matrices}=temple.inst.get(name);
    assert.equal(matrices.length,n);
    geometry.computeBoundingBox();
    for(const m of matrices){
      // Check the actual bottom plane at the centre and just inside the
      // outer rim, accounting for the four possible abacus orientations.
      for(let j=0;j<=8;j++){
        const a=j*Math.PI/4,r=j===8?0:d*.487;
        const foot=new Vector3(Math.cos(a)*r,geometry.boundingBox.min.y,Math.sin(a)*r).applyMatrix4(m);
        assert.ok(Math.abs(foot.y-y)<1e-5,'tilted foot on '+name);
        probe.ray.origin.copy(foot);
        probe.ray.origin.y+=.02;
        const hit=probe.intersectObject(dressed,false)[0];
        assert.ok(hit && Math.abs(hit.point.y-y)<1e-5,'missing seat at '+foot.toArray());
        assert.ok(hit.face.normal.y>.999,'bevel or joint below the drum');
        assert.ok(Math.abs(parthenonFloor(profile,...summitPoint(foot.x,foot.z))-profile.base-y)<1e-5);
      }
      const top=new Vector3(0,geometry.boundingBox.max.y,0).applyMatrix4(m);
      assert.ok(Math.abs(top.y-head)<1e-5);
    }
  }
  dressed.geometry.dispose();
});

test('west stair sides and high retaining face stop a walker but leave the treads and stone ledge open',()=>{
  const {axis,half}=profile.flights[0];
  const at=(x,z)=>summitPoint(x,z);
  // Check cheek-wall collision strictly over the flat-plateau west stair run (clear of podium at -37.15)
  for(const z of [-37.6,-38.0]){
    const mid=at(axis,z);
    const y=parthenonFloor(profile,...mid);
    assert.equal(world.resolveCapsule(...mid,y).hitTag,null);
    for(const side of [-1,1]){
      const wall=at(axis+side*(half+.2),z);
      assert.equal(world.resolveCapsule(...wall,y).hitTag,'monument:parthenon-stair-side');
      const near=at(axis+side*(half+.58),z);
      const ground=heightAt(...near);
      assert.equal(world.resolveCapsule(...near,ground).hitTag,'monument:parthenon-stair-side');
    }
  }
  const face=at(-7,-37.24),ledge=at(-7,-36.53);
  const y=parthenonFloor(profile,...ledge);
  // The surveyed terrace meets this ledge almost level on the west front.
  if(y-heightAt(...face)>.45)assert.equal(world.resolveCapsule(...face,heightAt(...face)).hitTag,'monument:parthenon-podium');
  assert.ok(Math.abs(y-profile.base+1.53)<1e-6);
  assert.equal(world.resolveCapsule(...ledge,y).hitTag,null);
});

test('marble at the hill contact darkens below the dry courses without changing the visibility data',async()=>{
  const {Group,Mesh,MeshBasicMaterial}=await import('three');
  const {applyParthenonLight}=await import('../src/arch/parthenon-light.js');
  const group=new Group();
  group.position.y=profile.base;
  for(const name of ['dressed','columns','porchColumns','tiles']){
    const geometry=temple.mb[name]?.geometry()??temple.inst.get(name).geometry.clone();
    const m=new Mesh(geometry);
    m.name='Parthenon:'+name;
    group.add(m);
  }
  const bytes=readFileSync(new URL('../src/data/parthenon-light.bin',import.meta.url));
  const stone=new MeshBasicMaterial({vertexColors:true});
  const g=group.children[0].geometry;
  applyParthenonLight(group,bytes,stone,()=>NaN);
  const dry=g.attributes.color;
  assert.ok(dry.array.every(Number.isFinite));
  const tiles=group.children[3].geometry.attributes.color;
  applyParthenonLight(group,bytes,stone,heightAt);
  assert.deepEqual(group.children[3].geometry.attributes.color.array,tiles.array);
  const {position:p,color,aux}=g.attributes;
  const tint=new Set();
  let affected=0;
  for(let i=0;i<p.count;i++){
    if(p.getY(i)>-.4)assert.equal(color.getX(i),dry.getX(i));
    if(color.getZ(i)<dry.getZ(i)-.025){
      const h=profile.base+p.getY(i)-heightAt(...summitPoint(p.getX(i),p.getZ(i)));
      assert.ok(h<.92);
      assert.ok(color.getX(i)/dry.getX(i)>color.getZ(i)/dry.getZ(i));
      affected++;
      tint.add(aux.getW(i));
    }
  }
  assert.ok(affected>500&&tint.size>80);
});
