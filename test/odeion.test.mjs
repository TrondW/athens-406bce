import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three/webgpu';
import {buildOdeionOfPericles} from '../src/world/athens_monuments.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {odeionLevel,odeionPlan} from '../src/arch/odeion.js';
import {odeionHips} from '../src/arch/odeion-finish.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {SHOTS} from '../tools/city-views.mjs';

const spec=MONUMENTS_406BCE.odeion_pericles,plan=odeionPlan(spec);
const world=new AthensCollisionWorld();
let site,placement,floor,walk;
const near=(a,b)=>assert.ok(Math.abs(a-b)<.0001,a+' expected '+b);
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const bounds=name=>new T.Box3().setFromObject(site.getObjectByName(name),true);
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
    globalThis.document={createElement:()=>({getContext:()=>null})};
    globalThis.Image=class {};
    site=buildOdeionOfPericles();
    site.updateMatrixWorld(true);
    floor=site.position.y;
    placement=site.matrixWorld.clone();
    walk=buildAthensCrowds(null,{monuments:site},{people:false}).walkableHeightAt;
    world.populateMonumentsAndProps();
    // Inspect bearings in the hall's local frame.
    site.position.set(0,0,0);
    site.rotation.y=0;
    site.updateMatrixWorld(true);
  }finally{
    globalThis.fetch=fetch;
    if(document===undefined)delete globalThis.document; else globalThis.document=document;
    if(Image===undefined)delete globalThis.Image; else globalThis.Image=Image;
  }
});

test('one south colonnade bears on the top step and carries the lintels and porch deck',()=>{
  const rows=[];
  site.traverse(m=>{if(m.isInstancedMesh)rows.push(m)});
  assert.equal(rows.length,1);
  const [columns]=rows;
  assert.equal(columns.count,9);
  const base=bounds('monument:stepped-crepidoma'),beams=bounds('Odeion:beams');
  const deck=bounds('Odeion:deck'),hall=bounds('Odeion:hall');
  near(hall.max.x-hall.min.x,62.4);
  near(hall.min.z,-34.3);
  near(beams.max.y,deck.min.y);
  const matrix=new T.Matrix4();
  for(let i=0;i<columns.count;i++){
    columns.getMatrixAt(i,matrix);
    const b=new T.Box3().setFromBufferAttribute(columns.geometry.attributes.position).applyMatrix4(matrix);
    const c=b.getCenter(vec());
    near(c.x,(i-4)*6.15);
    near(c.z,33.85);
    near(b.min.y,base.max.y);
    near(b.max.y,beams.min.y);
    assert.ok(b.max.z<base.max.z && b.min.z>hall.max.z);
  }
  // From outside the central pair of bays, both doors should be visible.
  for(const x of [-3.075,3.075]){
    const [hit]=new T.Raycaster(vec(x,2,36),vec(0,0,-1)).intersectObject(site);
    assert.ok(hit.point.z>hall.max.z&&hit.point.z<hall.max.z+.65);
  }
});

test('porch stones vary by block, with warmer dust against the wall and darker joint beds',()=>{
  const steps=site.getObjectByName('monument:stepped-crepidoma');
  const {position:p,normal:n,color}=steps.geometry.attributes;
  assert.ok(steps.material.vertexColors&&color.count===p.count);
  const tones=new Set();
  let wall=0,seams=0;
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i),y=p.getY(i);
    if(z<plan.back||y<-.017)continue;
    const r=color.getX(i),g=color.getY(i),b=color.getZ(i);
    if(y<-.012){
      assert.ok(g<.86);
      seams++;
    }else if(n.getY(i)>.999){
      if(z-plan.back<.03){
        assert.ok(r-b>.01&&g<.95);
        wall++;
      }else{
        assert.ok(g>.937&&g<1.026);
        tones.add(g);
      }
    }
  }
  assert.ok(tones.size>260&&wall>70&&seams>2000);
});

test('the porch receives contact around all nine shafts, both sills and returns, with daylight between bays',()=>{
  const steps=site.getObjectByName('monument:stepped-crepidoma');
  const {aoMap}=steps.material;
  const adapter=createGLFinishes();
  assert.equal(adapter.convert(steps.material,steps).aoMap,aoMap);
  assert.equal(aoMap.channel,1);
  assert.ok(aoMap.generateMipmaps);
  assert.ok(!site.getObjectByName('Odeion:apron').material.aoMap);
  const {data,width,height}=aoMap.image;
  assert.ok(data.length===width*height&&data.length<250000);
  function visibility(x,z){
    const [{uv1}]=new T.Raycaster(vec(x,.4,z),vec(0,-1,0)).intersectObject(steps);
    return data[Math.floor(uv1.y*height)*width+Math.floor(uv1.x*width)]/255;
  }
  for(const x of plan.columns)for(let j=0;j<8;j++){
    const sample=r=>visibility(x+r*Math.sin(j*Math.PI/4),plan.axis+r*Math.cos(j*Math.PI/4));
    assert.ok(sample(.54)<.63&&sample(.74)>.81);
  }
  for(const side of [-1,1]){
    const x=side*plan.bay/2;
    assert.ok(visibility(x,plan.back+.537)<.62);
    assert.ok(visibility(side*(plan.W/2-plan.thickness-.04),31)<.69);
    for(const z of [plan.back+2,plan.axis,plan.L/2+1.14])assert.ok(visibility(x,z)>.99);
  }
  adapter.dispose();
});

test('the three game views frame the whole roof, the south porch and both doors',()=>{
  const local=placement.clone().invert();
  const point=([x,z],h)=>vec(x,heightAt(x,z)+h,z).applyMatrix4(local);
  for(const {id,posXZ,dy,targetXZ,tdy,fov} of SHOTS.slice(0,3)){
    const camera=new T.PerspectiveCamera(fov,16/9,.05,3500);
    camera.position.copy(point(posXZ,dy));
    camera.lookAt(point(targetXZ,tdy));
    camera.updateMatrixWorld(true);
    const framed=p=>{
      const q=p.clone().project(camera);
      assert.ok(Math.abs(q.x)<.93&&Math.abs(q.y)<.93&&q.z>0&&q.z<1,'shot '+id);
    };
    if(id===1){
      const roof=site.getObjectByName('Odeion:slopes');
      const positions=roof.geometry.attributes.position;
      for(let i=0;i<positions.count;i++)
        framed(vec().fromBufferAttribute(positions,i).applyMatrix4(roof.matrixWorld));
    }else if(id===2){
      assert.ok(camera.position.z>plan.L/2);
      for(const x of plan.columns)for(const y of [0,7.5])framed(vec(x,y,plan.axis));
    }else{
      const [x,z]=posXZ,feet=walk(x,z);
      assert.ok(Math.abs(heightAt(x,z)+dy-feet-1.64)<.025);
      assert.equal(world.resolveCapsule(x,z,feet).hitTag,null);
      for(const x of [-plan.bay/2,plan.bay/2]){
        for(const y of [.25,4.97])framed(vec(x,y,plan.back+.25));
        const ray=new T.Raycaster(camera.position,vec(x,2.2,plan.back+.25).sub(camera.position).normalize());
        const hit=ray.intersectObject(site,true)[0];
        assert.ok(hit.point.z>plan.back&&hit.point.z<plan.back+.65);
      }
    }
  }
});

test('the four tiled planes meet at one apex and no tower breaks their profile',()=>{
  const shell=site.getObjectByName('Odeion:slopes');
  const {position:p,normal:n}=shell.geometry.attributes;
  assert.equal(p.count,12);
  const hips=new Set();
  for(let i=0;i<p.count;i+=3){
    assert.ok(n.getY(i)>.9);
    const x=p.getX(i),z=p.getZ(i);
    near(Math.abs(x),32.25);
    near(Math.abs(z),35.35);
    hips.add([x,z].join(','));
    near(p.getY(i),0);
    near(p.getY(i+1),0);
    near(p.getX(i+2),0);
    near(p.getY(i+2),14.5);
    near(p.getZ(i+2),0);
  }
  assert.equal(hips.size,4);
  const roof=bounds('Odeion:slopes'),top=new T.Box3().setFromObject(site,true).max.y;
  assert.ok(top>roof.max.y && top<roof.max.y+.21);
  const tiles=site.getObjectByName('Odeion:cover-tiles').geometry.attributes.position;
  for(let i=0;i<tiles.count;i++){
    const y=14.5*(1-Math.max(Math.abs(tiles.getX(i))/32.25,Math.abs(tiles.getZ(i))/35.35));
    const gap=tiles.getY(i)-y;
    assert.ok(gap>-.02&&gap<.26,'cover tile offset '+gap);
  }
});

test('all four corners of each of the 384 uphill tile ends lie beneath the hip coverings',()=>{
  const W=32.25,L=35.35,rise=14.5;
  const hips=new T.Mesh(odeionHips(W,L,rise));
  const ray=new T.Raycaster(vec(),vec(0,-1,0));
  let count=0;
  for(const alongZ of [true,false]){
    const half=alongZ?W:L,depth=alongZ?L:W,n=Math.round(half/.695);
    const point=(u,y,v)=>alongZ?vec(u,y,v):vec(v,y,u);
    for(const sign of [-1,1]){
      const up=point(0,depth,sign*rise).normalize();
      for(let i=1-n;i<n;i++){
        const t=Math.abs(i)/n,end=point(i*half/n,rise*(1-t),sign*depth*t);
        for(const side of [-1,1])for(const [w,h] of [[.0725,0],[.03625,.09]]){
          const q=end.clone().addScaledVector(up,h-.012).add(point(side*w,0,0));
          ray.ray.origin.copy(q).add(vec(0,1,0));
          const [cover]=ray.intersectObject(hips);
          assert.ok(cover?.point.y>=q.y,'open tile at '+[alongZ,sign,i,w,side]);
          count++;
        }
      }
    }
  }
  assert.equal(count,1536);
});

test('north and side ashlar has staggered vertical joints and a recessed horizontal bed',()=>{
  const courses=site.getObjectByName('Odeion:courses');
  const {position:p,color,normal}=courses.geometry.attributes;
  assert.ok(courses.material.vertexColors&&color.count===p.count);
  const north=[];
  for(let i=0;i<p.count;i+=4){
    if(normal.getZ(i)>-.999)continue;
    const row=Math.round((p.getY(i)-1.254)/.7035);
    (north[row]??=[]).push({x:p.getX(i),tone:color.getY(i)});
    near(p.getZ(i),-34.319);
    near(color.getY(i),color.getY(i+1));
  }
  assert.equal(north.length,10);
  assert.ok(new Set(north.flat().map(s=>s.tone)).size>400);
  for(let i=1;i<north.length;i++){
    const offset=Math.abs(north[i][1].x-north[i-1][1].x);
    assert.ok(offset>.70&&offset<.76,'staggered header at '+i);
  }
  for(const [x,z,dx,dz] of [[1,-36,0,1],[32,2,-1,0],[-32,-2,1,0]]){
    const depth=y=>new T.Raycaster(vec(x,y,z),vec(dx,0,dz)).intersectObject(courses)[0].distance;
    assert.ok(depth(1.245+.7035+.001)-depth(1.6)>.015);
  }
});

test('each clerestory grille seats into the sill, lintel and jambs and stands clear of the backing',()=>{
  const trim=site.getObjectByName('Odeion:trim');
  const bronze=site.getObjectByName('Odeion:bronze');
  const recess=site.getObjectByName('Odeion:recess');
  for(const s of [-1,1])for(const n of [-4,-3,-2,-1,1,2,3,4]){
    const ray=(u,y)=>new T.Raycaster(vec(32*s,5.45+y,n*plan.bay-s*u),vec(-s,0,0));
    for(const side of [-1,1]){
      const opening=ray(side*.24,.12);
      const [back]=opening.intersectObjects([trim,bronze,recess]);
      assert.equal(back.object,recess);
      for(const [x,y] of [[side*.41,.822],[side*.41,-.822],[side*.761,.264],[side*.761,-.264]]){
        const r=ray(x,y);
        assert.ok(r.intersectObject(bronze)[0]?.distance<back.distance-.045,'bar at '+[s,n,x,y]);
      }
      const joint=ray(side*.761,.264);
      assert.ok(joint.intersectObject(trim)[0]?.distance<joint.intersectObject(bronze)[0]?.distance);
    }
  }
});

test('both edges of every hip meet the tiled slopes and each run has lapped courses',()=>{
  const roof=site.getObjectByName('Odeion:cover-tiles');
  const ray=new T.Raycaster(vec(),vec(0,-1,0));
  const w=32.25,l=35.35,rise=14.5,run=Math.hypot(w,l),slope=Math.hypot(run,rise);
  const base=roof.parent.position.y;
  for(const sx of [-1,1])for(const sz of [-1,1]){
    function offsets(t,u){
      const x=sx*w*(1-t)+sz*l*u/run;
      const z=sz*l*(1-t)-sx*w*u/run;
      const y=base+rise*(1-Math.max(Math.abs(x)/w,Math.abs(z)/l));
      ray.ray.origin.set(x,base+rise+1,z);
      return ray.intersectObject(roof).map(hit=>hit.point.y-y);
    }
    for(const t of [.021,.1327,.4761,.8224,.974]){
      // Sample 3.5 mm inside both arrises. The old straight extrusion
      // left each edge suspended several centimetres above the clay.
      for(const u of [-.2115,.2115]){
        const hits=offsets(t,u);
        assert.ok(hits.some(h=>h>-.009&&h<.005),'open hip '+[sx,sz,t,u,hits]);
      }
    }
    const step=(1-.29/run)/Math.round(slope/.72);
    for(const i of [1,16,51,63]){
      const [lower]=offsets(i*step-.035/slope,.016);
      const [upper]=offsets(i*step+.018/slope,.016);
      assert.ok(upper-lower>.018&&upper-lower<.04);
    }
  }
});

test('each visible corner has a single exposed face on the fascia, parapet and roof edge',()=>{
  // Two faces at the first hit turn black in the path-traced study.
  // Offset each sample from the diagonal of the triangulated stone.
  function single(mesh,origin,direction,distance){
    const hits=new T.Raycaster(origin,direction).intersectObject(mesh);
    const front=hits.filter(h=>Math.abs(h.distance-distance)<.0001);
    assert.equal(front.length,1,'faces at '+origin.toArray().join(', '));
    near(hits[0].distance,distance);
  }
  const lip=site.getObjectByName('Odeion:antefixes');
  const wall=site.getObjectByName('podium:analemma-buttresses');
  const cap=site.getObjectByName('podium:parapet-caps');
  assert.equal(cap.userData.walkable,false);
  const down=vec(0,-1,0);
  for(let i=-19;i<=19;i++){
    const [hit]=new T.Raycaster(vec(i*plan.bay/4,8.08,36),vec(0,0,-1)).intersectObject(site);
    assert.equal(hit.object.name,'Odeion:fascia','exposed joist '+i);
  }
  for(const sx of [-1,1]){
    single(site,vec(40*sx,8.071,33.91),vec(-sx,0,0),40-31.2);
    single(site,vec(40*sx,8.33,33.91),vec(-sx,0,0),40-31.345);
    // Sample each side of the joint between the return and the frieze.
    for(const x of [30.28,30.32])single(site,vec(x*sx,8.071,40),vec(0,0,-1),40-34.3);
    for(const sz of [-1,1]){
      single(wall,vec(40*sx,-.361,37.54*sz),vec(-sx,0,0),40-34.7);
      single(wall,vec(34.52*sx,-.361,40*sz),vec(0,0,-sz),40-37.8);
      single(cap,vec(34.52*sx,1,37.54*sz),down,1-.16);
      single(lip,vec(32.165*sx,10,35.221*sz),down,10-8.985);
    }
  }
});

// The walking sampler builds its own world-space triangle grid at startup.
function at(x,z){
  const point=vec(x,0,z).applyMatrix4(placement);
  const y=walk(point.x,point.z);
  const hit=world.resolveCapsule(point.x,point.z,y).hitTag;
  return {y:y-floor,grade:heightAt(point.x,point.z)-floor,hit};
}

test('the raised terrace meets terrain at both stair feet and no open joint drops a walker',()=>{
  near(floor,odeionLevel(spec,heightAt));
  // Includes the centre line of the western flight. A stone joint there
  // previously exposed a drop to ground level on every other step.
  for(const west of [false,true]){
    const edge=west ? 2.75 : 3.15;
    for(const u of [-edge,-1,0,.1,1,edge]){
      const point=v=>west?at(-v,u):at(u,v);
      const start=west?33:35.8,finish=west?54:69;
      let previous=point(start);
      near(previous.y,-.76);
      for(let v=start+.05;v<=finish;v+=.05){
        const q=point(v);
        assert.ok(Math.abs(q.y-previous.y)<.203,'height jump at '+[west,u,v,q.y,previous.y]);
        assert.equal(q.hit,null);
        previous=q;
      }
      assert.ok(Math.abs(previous.y-previous.grade)<.015);
    }
  }
});

test('the stair walls catch sideways steps and stop at the actual lower newels',()=>{
  for(const side of ['west','south']){
    const west=side==='west';
    const wall=bounds('monument:approach-cheeks-odeion-of-pericles-'+side+'-staircase');
    const end=west ? -wall.min.x : wall.max.z;
    const edge=west ? 3.3 : 3.7;
    for(const s of [-1,1]){
      const point=v=>west ? at(-v,s*(edge-.08)) : at(s*(edge-.08),v);
      for(let v=west?35.6:38.6;v<end-.85;v+=.2){
        assert.equal(point(v).hit,'monument:odeion-stair-wall',side+' at '+v);
      }
      assert.equal(point(end+.45).hit,null);
    }
  }
});

test('outer stairs have staggered stonework recessed behind the coping on both flights',()=>{
  for(const side of ['west','south']){
    const west=side==='west',edge=west?3.94:4.34;
    const name='odeion-of-pericles-'+side+'-staircase';
    const stone=site.getObjectByName('Odeion:ashlar-'+name);
    const wall=site.getObjectByName('monument:approach-cheeks-'+name);
    assert.ok(stone.receiveShadow&&!stone.castShadow);
    assert.equal(stone.userData.walkable,false);
    const {position:p,normal:n,color}=stone.geometry.attributes;
    const tones=new Set();
    for(let j=0;j<p.count;j++){
      const q=vec().fromBufferAttribute(p,j);
      const u=west?-q.x-34.65:q.z-37.75;
      const d=Math.abs(west?q.z:q.x)-edge;
      assert.ok(d>=.015&&d<.023);
      const rake=-.78+.72-.19/.35*u;
      assert.ok(q.y<rake-.078);
      tones.add(color.getY(j));
    }
    assert.ok(tones.size>100);
    const index=stone.geometry.index;
    for(let k=0;k<index.count;k+=3){
      const points=[0,1,2].map(j=>vec().fromBufferAttribute(p,index.getX(k+j)));
      const outward=vec().fromBufferAttribute(n,index.getX(k));
      const tri=new T.Triangle(...points);
      assert.ok(tri.getNormal(vec()).dot(outward)>.999);
      // The upper raking stones and lowest course tuck inside the
      // projecting cap and apron. Look for the bed behind the face.
      const origin=tri.getMidpoint(vec());
      const ray=new T.Raycaster(origin,outward.negate());
      const [hit]=ray.intersectObject(wall);
      assert.ok(hit&&hit.distance>.015&&hit.distance<.023);
    }
  }
});

test('columns bear directly on uninterrupted stone with space to pass between all ten bays',()=>{
  const pavement=site.getObjectByName('monument:stepped-crepidoma');
  for(const x of plan.columns){
    for(let i=0;i<20;i++){
      const a=i*Math.PI/10;
      const above=vec(x+.528*Math.sin(a),.2,plan.axis+.528*Math.cos(a));
      const [hit]=new T.Raycaster(above,vec(0,-1,0)).intersectObject(pavement);
      near(hit.point.y,0);
    }
    assert.equal(at(x,plan.axis).hit,'monument:odeion-column');
  }
  for(let i=-5;i<5;i++)for(let z=29.4;z<=35.5;z+=.15){
    const q=at((i+.5)*plan.bay,z);
    assert.equal(q.hit,null,'obstructed bay '+i);
    if(z<34.65)assert.ok(Math.abs(q.y)<.017);
  }
  for(let x=-29.7;x<=29.7;x+=.25){
    const q=at(x,31);
    assert.ok(Math.abs(q.y)<.017);
    assert.equal(q.hit,null);
  }
  for(const s of [-1,1]){
    assert.equal(at(s*30.71,31).hit,'monument:odeion-return');
    assert.equal(at(s*3.075,28.69).hit,'monument:odeion-jamb');
    assert.equal(at(s*12,37.52).hit,'monument:odeion-parapet');
  }
});

test('all eight handles have open rings in front of the door leaves at hand height',()=>{
  for(const door of plan.doors){
    const rot=new T.Matrix4().makeRotationY(door.angle).setPosition(door.x,0,door.z);
    const approach=vec(0,0,-1).transformDirection(rot);
    function front(x,y){
      const from=vec(x,y,1).applyMatrix4(rot);
      return new T.Raycaster(from,approach).intersectObject(site)[0];
    }
    for(const s of [-1,1]){
      const grip=front(s*.346,1.309);
      assert.equal(grip.object.name,'Odeion:bronze');
      assert.ok(grip.distance<.81);
      assert.equal(front(s*.346,1.388).object.name,'Odeion:bronze'); // ring backplate
      const timber=front(s*.346,1.28);
      assert.equal(timber.object.name,'Odeion:boards');
      assert.ok(timber.distance>grip.distance);
      assert.equal(front(s*.346,2).object.name,'Odeion:bronze');
    }
    // The two leaves have a deep reveal at their meeting stiles.
    assert.ok(front(0,1).distance>front(.1,1).distance+.1);
  }
});

test('the completed hall and its original orders remain within the local study budget',()=>{
  // The hall keeps the budget it was built to. What came later has its own, a
  // tenth above its cost: the furniture of the porch (fc58cf8), 12,740 triangles,
  // and the carved tile ends of the eaves (dbc75ce), 59,904 where one stands close.
  const furniture=site.getObjectByName('Odeion:south-porch-decor');
  const hall={count:0,triangles:0},porch={count:0,triangles:0},near={count:0,triangles:0},far={count:0,triangles:0};
  site.traverse(m=>{
    if(!m.isMesh)return;
    let part=hall;
    for(let o=m;o!==site;o=o.parent){
      if(o===furniture)part=porch;
      if(o.parent.isLOD)part=o.parent.levels[0].object===o ? near : far;
    }
    part.count++;
    part.triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)*(m.isInstancedMesh?m.count:1)/3;
  });
  assert.ok(hall.triangles<120000&&hall.count<36);
  assert.ok(porch.triangles<14000&&porch.count<=8);
  assert.ok(near.triangles<65900&&near.count<=13);
  // Each run of tile ends is drawn in one of its two forms, the plain one from some fifty metres on.
  assert.ok(far.count===near.count&&far.triangles<near.triangles/9);
  site.traverse(o=>{if(o.isLOD)assert.ok(o.levels.length===2&&o.levels[1].distance<55)});
});

test('the narrow Odeion beds keep their full recess without flashing between shade and sun',()=>{
  const {position,normal,color}=site.getObjectByName('Odeion:courses').geometry.attributes;
  let lips=0;
  for(let i=0;i<position.count;i+=4){
    const normalY=normal.getY(i);
    if(Math.abs(normalY)<.00001)continue;
    const first=vec().fromBufferAttribute(position,i),end=vec().fromBufferAttribute(position,i+3);
    near(Math.abs(first.y-end.y),.009);
    near(Math.hypot(first.x-end.x,first.z-end.z),.021);
    const inner=normalY<0?i:i+3,outer=normalY<0?i+3:i;
    assert.ok(color.getY(inner)<color.getY(outer)-.09);
    const n=vec().fromBufferAttribute(normal,inner),face=vec(n.x,0,n.z).normalize();
    const lip=vec().fromBufferAttribute(normal,outer);
    for(let j=i;j<i+4;j++)assert.ok(Math.abs(vec().fromBufferAttribute(normal,j).length()-1)<1e-6);
    assert.ok(Math.abs(lip.y)<Math.abs(n.y)&&n.y*lip.y>0);
    assert.ok(n.dot(face)>.989&&lip.dot(face)>.998);
    // At the sun altitude of v097 the lower bevel used to go black.
    const light=face.clone().multiplyScalar(.824).add(vec(0,.518,0));
    for(const v of [inner,outer]){
      const lit=vec().fromBufferAttribute(normal,v).dot(light)*color.getY(v);
      assert.ok(lit>.55&&lit<.88);
    }
    lips++;
  }
  assert.equal(lips,80);
});

test('Odeion stair nosings retain a shaded lower edge on both flights',()=>{
  for(const [side,face] of [['west',vec(-1,0,0)],['south',vec(0,0,1)]]){
    const part=site.getObjectByName('monument:approach-stairs-odeion-of-pericles-'+side+'-staircase');
    const {position,normal}=part.geometry.attributes;
    const sun=face.clone().multiplyScalar(.824).add(vec(0,.518,0));
    let treads=0,lips=0;
    for(let i=0;i<position.count;i+=3){
      const points=[0,1,2].map(j=>vec().fromBufferAttribute(position,i+j));
      const normals=[0,1,2].map(j=>vec().fromBufferAttribute(normal,i+j));
      const n=T.Triangle.getNormal(...points,vec());
      for(const v of normals)assert.ok(Math.abs(v.length()-1)<1e-6);
      const distances=points.map(p=>p.dot(face));
      const span=Math.max(...distances)-Math.min(...distances);
      if(n.y> .99&&Math.abs(span-.425)<.00001)treads++;
      if(n.y>-.99||Math.abs(span-.425)>.00001){
        for(const v of normals)assert.ok(v.dot(n)>.9999);
        continue;
      }
      for(const [j,v] of normals.entries()){
        if(distances[j]<Math.max(...distances)-.005){
          assert.ok(v.dot(n)>.9999);
          continue;
        }
        assert.ok(v.y<0&&v.dot(face)>.94);
        // At v097 the 47 mm return previously switched from fully lit
        // to black within one pixel. Keep some shadow out to its edge.
        for(const t of [0,.047/.425]){
          const light=v.clone().lerp(n,t).normalize().dot(sun);
          assert.ok(light>.55&&light<.735);
        }
      }
      lips++;
    }
    assert.ok(treads>350);
    assert.equal(lips,treads);
  }
});
