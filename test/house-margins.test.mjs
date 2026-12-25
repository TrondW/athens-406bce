// Stairs, terraces and add-ons of the hillside houses. The planned quarters
// have their own checks in city-plan.test.mjs.
import {wallMoved} from './old-plan.mjs';
import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3,DoubleSide,Matrix4,Mesh,MeshBasicMaterial,Raycaster,Triangle,Vector3} from 'three/webgpu';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {isInsideKerameikosFarmOrKilns} from '../src/world/field-reserves.js';
import {buildAthensNeighborhoods,prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {approachTexture,originX,originZ,planSpan} from '../src/city/house-approaches.js';
import {airingSite,airingTable,benchSite,householdResidents} from '../src/city/kydathenaion.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,distToPolylineWithTangent,roadWidthAt,queryNearestRoad} from '../src/city/athens_master_plan.js';
import {kilnPlots} from '../src/city/kiln-plots.js';
import {leafThickness,shutterFaces} from '../src/city/house-shutters.js';
import {turningLanding} from '../src/city/hillside-terraces.js';
import {distantHouseGeometry} from '../src/city/hewn-house.js';
import {classifyFinish} from '../src/materials/gl-finish.js';

let city,soil,plan;
before(async()=>{
  const {fetch,document,Image}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    globalThis.document={createElement:()=>({getContext:()=>null}),createElementNS:()=>({addEventListener(){}})};
    globalThis.Image=class {};
    const core=buildAtticaCoreGeometry();
    const inner=terrainSurface(core.attributes.position,heightAt);
    // The basin is drawn from its own surface outside the core grid.
    soil=(x,z)=>Math.max(Math.abs(x),Math.abs(z))<1171?inner(x,z):atticaGround(x,z,heightAt);
    plan=prepareNeighborhoodPlan();
    assert.equal(prepareNeighborhoodPlan(),plan);
    // Excavated plots and the new through streets replace procedural lots.
    assert.ok(plan.houseColliders.length+plan.siteBases.length>5100);
    assert.ok(plan.stairBases.length>1.8*plan.houseColliders.length);
    assert.ok(plan.basementSpots.length>.77*plan.houseColliders.length);
    assert.notEqual(buildAthensNeighborhoods({layoutOnly:true}).houseColliders,plan.houseColliders);
    city=buildAthensNeighborhoods({pathsOnly:true}).group;
    assert.equal(city.userData.houseColliders,plan.houseColliders);
  }finally{Object.assign(globalThis,{fetch,document,Image})}
});

test('bakery arches open onto a lined clay chamber and stay inside the fitted slab',()=>{
  const {oven,socle}=plan.archetypes[13],x=5.15,z=-1.504;
  let count=0;
  city.traverse(m=>{
    if(!m.name.startsWith('neighborhoods:arch13-oven:'))return;
    // The dome and the plastered block it stands on, which only these houses have (B163).
    assert.ok(m.geometry.attributes.position.count>oven.index.count);
    m.geometry.computeBoundingBox();assert.ok(m.geometry.boundingBox.min.y<-2);
    assert.equal(classifyFinish(m.material,m),'pottery');
    assert.ok(m.castShadow&&m.userData.filteredTrees&&m.userData.isNeighborhoodFull);
    assert.ok(m.material.vertexColors&&m.instanceColor);
    count+=m.count;
  });
  assert.equal(count,plan.lots.filter(l=>l.role==='bread'||l.role==='oven').length);
  assert.ok(count<plan.placements[13].length/2);
  assert.ok(count>0&&oven.index.count/3<1600);
  const mat=new MeshBasicMaterial(),shell=new Mesh(oven,mat),base=new Mesh(socle,mat);
  const cast=(from,dir,mesh=shell)=>new Raycaster(new Vector3(...from),new Vector3(...dir))
    .intersectObject(mesh,false)[0]?.point;
  const deck=cast([x,2,z],[0,-1,0],base).y;
  oven.computeBoundingBox();
  const {min,max}=oven.boundingBox;
  assert.ok(min.x>x-.975&&max.x<x+.975&&min.z>z-1.025&&max.z<z+1.025);
  assert.ok(min.y<deck&&min.y>deck-.015);
  assert.ok(cast([x,deck+.22,z-1.5],[0,0,1]).z>z+.68);
  assert.ok(cast([x+.36,deck+.12,z-1.5],[0,0,1]).z<z-.98);
  assert.equal(cast([x,deck+.22,z+.08],[0,1,0]),undefined);
  const {color,normal}=oven.attributes;
  assert.ok(color.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
  for(let i=0;i<color.count;i++)assert.ok(color.getX(i)>color.getY(i)&&color.getY(i)>color.getZ(i));
});

test('the 55 workshop kilns stand on buried footings with open stoking space beside houses',()=>{
  const mesh=city.getObjectByName('neighborhoods:artisan-kilns');
  assert.equal(mesh.count,55);
  assert.equal(mesh.count,kilnPlots.length);
  assert.ok(mesh.userData.filteredTrees&&mesh.material.vertexColors);
  const m=new Matrix4(),v=new Vector3(),p=mesh.geometry.attributes.position;
  const plots=plan.houseColliders.concat(plan.stairBases,plan.hillsideBases,
    plan.basementSpots.map(t=>({cx:t.x,cz:t.z,rotY:t.rotY,halfW:t.scaleX*.518,halfD:t.scaleZ*.518})));
  for(const [i,{x,z,k,c,s}] of kilnPlots.entries()){
    mesh.getMatrixAt(i,m);
    v.setFromMatrixPosition(m);
    assert.ok(Math.hypot(v.x-x,v.z-z)<.001);
    let bottom=0;
    for(let j=0;j<p.count;j++){
      if(p.getY(j)>-.63)continue;
      v.fromBufferAttribute(p,j).applyMatrix4(m);
      assert.ok(v.y<soil(v.x,v.z)-.018,'the jambs and lower ring enter the bank');
      bottom++;
    }
    assert.ok(bottom>40);
    for(const u of [-.41,0,.41]){
      v.set(u,.13,3.32).applyMatrix4(m);
      assert.ok(v.y>soil(v.x,v.z)+.025,'the channel stays clear of the apron');
    }
    for(const road of ANCIENT_ROADS){
      const gap=distToPolylineWithTangent(x,z,road.pts).dist-roadWidthAt(road,x,z)/2;
      assert.ok(gap>4.45*k);
    }
    for(const q of plots){
      if(Math.abs(q.cx-x)>24||Math.abs(q.cz-z)>24)continue;
      const a=Math.cos(q.rotY),b=Math.sin(q.rotY);
      const gap=t=>{
        const dx=x+t*k*s-q.cx,dz=z+t*k*c-q.cz;
        return Math.hypot(Math.max(0,Math.abs(dx*a-dz*b)-q.halfW),
          Math.max(0,Math.abs(dx*b+dz*a)-q.halfD));
      };
      assert.ok(gap(0)>2.18*k+.6);
      for(const t of [2,2.8,3.4,4.2])assert.ok(gap(t)>.67*k+.44);
    }
  }
});

test('the two household work areas shade the soil and connect the foot traffic to the lane',()=>{
  const {data,width}=approachTexture().image;
  const sample=({x,z},channel)=>data[2*(Math.floor((x-originX)*width/planSpan)
    +width*Math.floor((z-originZ)*width/planSpan))+channel];
  const {x,z,rotY}=airingSite,{x:u,z:v}=airingTable;
  const table={x:x+u*Math.cos(rotY)+v*Math.sin(rotY),z:z-u*Math.sin(rotY)+v*Math.cos(rotY)};
  for(const point of [table,benchSite])assert.ok(sample(point,0)>80);
  for(const person of Object.values(householdResidents)){
    assert.ok(sample(person,1)>85);
    assert.ok(sample(person,0)<20);
  }
});

test('low house margins follow the terrain faces and leave the walked entrances clear',()=>{
  const batches=city.getObjectByName('neighborhoods:terrace-margins').children;
  assert.equal(batches.length,4);
  const {data,width}=approachTexture().image,scale=width/planSpan;
  const m=new Matrix4(),v=new Vector3(),s=new Vector3(),pieces=[];
  const counts={};
  for(const batch of batches){
    assert.ok(batch.userData.filteredTrees&&batch.userData.streetDetailMaxDist<=40);
    const kind=batch.name.split(':').at(-1),plant=!!batch.material.userData.groundFlora;
    const roots=[];
    counts[kind]=batch.count;
    if(plant){
      assert.ok(batch.count>500&&batch.count<52000);
      assert.ok(batch.geometry.index.count/3<225&&!batch.castShadow);
      const {color,position,normal}=batch.geometry.attributes;
      assert.equal(color.count,position.count);
      assert.ok(normal.array.every(Number.isFinite));
      let green=0,pink=0;
      for(let k=0;k<position.count;k++){
        const r=color.getX(k),g=color.getY(k),b=color.getZ(k);
        if(g>1.2*r&&g>1.5*b)green++;
        if(r>1.15*g&&b>g)pink++;
        if(position.getY(k)<0)roots.push(new Vector3().fromBufferAttribute(position,k));
        assert.ok(Math.hypot(position.getX(k),position.getZ(k))<(kind==='wall-grass'?.40:.49));
      }
      assert.ok(green>position.count*.5&&roots.length>20);
      assert.equal(pink>10,kind==='mallow');
    }else assert.ok(batch.count>500&&batch.count<3000);
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,m);
      const {x,y,z}=v.setFromMatrixPosition(m);
      const bury=soil(x,z)-y;
      assert.ok(bury>0&&bury<.02,'submerged by a few millimetres '+[kind,x,z,bury]);
      for(const root of roots){
        v.copy(root).applyMatrix4(m);
        assert.ok(v.y<soil(v.x,v.z),'outer shoot suspended above soil');
      }
      const col=Math.floor((x-originX)*scale),row=Math.floor((z-originZ)*scale);
      assert.ok(data[2*(row*width+col)+1]<14);
      s.setFromMatrixScale(m);
      const radius=plant?(kind==='wall-grass'?.40:.49)*s.x:.29*s.x/.264;
      assert.ok(!isInsideKerameikosFarmOrKilns(x,z,radius),'vineyard rows stay clear');
      pieces.push({x,z,radius,plant});
      for(const road of ANCIENT_ROADS){
        const gap=distToPolylineWithTangent(x,z,road.pts).dist-roadWidthAt(road,x,z)/2;
        assert.ok(gap-radius>.31);
      }
    }
  }
  assert.ok(counts['silver-herbs']>10000&&counts['wall-grass']>10000);
  assert.ok(counts.mallow<counts['silver-herbs']*.15);
  pieces.sort((a,b)=>a.x-b.x);
  for(const [i,a] of pieces.entries())for(let j=i+1;j<pieces.length&&pieces[j].x-a.x<1.18;j++){
    const b=pieces[j];
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>a.radius+b.radius-.001);
  }
  // The whole leaf envelope stays outside stone, even in the narrow
  // lane between two stairs. Check the fitted rectangles directly.
  function planted({cx,cz,halfW,halfD,rotY}){
    const c=Math.cos(rotY),s=Math.sin(rotY),reach=halfW+halfD+1.5;
    let low=0,high=pieces.length,near=false;
    while(low<high){
      const mid=(high+low)>>1;
      if(pieces[mid].x<cx-reach)low=mid+1;else high=mid;
    }
    for(let i=low;i<pieces.length&&pieces[i].x<cx+reach;i++){
      const {x,z,radius,plant}=pieces[i];
      if(!plant||Math.abs(z-cz)>reach)continue;
      const a=Math.abs(c*(x-cx)-s*(z-cz))-halfW;
      const b=Math.abs(s*(x-cx)+c*(z-cz))-halfD;
      assert.ok(Math.max(a,b)>radius-.001,'plant against stone at '+[x,z]);
      if(Math.hypot(Math.max(0,a),Math.max(0,b))-radius<.42)near=true;
    }
    return near;
  }
  const foundations=city.userData.footings;
  assert.ok(foundations.slice(0,plan.houseColliders.length).filter(planted).length>500);
  assert.ok(foundations.slice(plan.houseColliders.length).filter(planted).length>2900);
  assert.ok(plan.stairBases.filter(planted).length>2000);
  for(const b of [...plan.hillsideBases,...plan.yardBases,...plan.houseColliders])planted(b);
});

test('both flues, each dovecote and all four arbor posts bear on a single roof',()=>{
  const material=new MeshBasicMaterial({side:DoubleSide});
  const rows=plan.archetypes.flatMap((arch,i)=>{
    const pieces=['roof','wall','socle','wood'].map(k=>new Mesh(arch[k],material));
    return plan.placements[i].map(p=>({p,pieces,c:Math.cos(p.rotY),s:Math.sin(p.rotY)}));
  });
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0)),v=new Vector3(),m=new Matrix4();
  for(const [kind,minCount,limit,points] of [
    ['chimney',320,.72,[-.32,.32].flatMap(u=>[[u-.23,0],[u+.23,0],[u,.23],[u,-.23]])],
    ['dovecote-wall',190,1.12,[-.875,0,.875].flatMap(u=>[[u,-.825],[u,.825],[u,0]])],
    ['pergola-wood',85,.035,[-1,1].flatMap(s=>[[s*1.87,.76],[s*1.87,-.76],[s*1.64,.53]])],
  ]){
    const mesh=city.children.find(mesh=>mesh.name.startsWith('neighborhoods:addon-'+kind+':'));
    assert.ok(mesh.count>minCount&&mesh.userData.filteredTrees);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      const {x,y,z}=v.setFromMatrixPosition(m);
      const supported=rows.some(({p,pieces,c,s})=>{
        if(Math.abs(x-p.x)>14||Math.abs(z-p.z)>14)return false;
        return points.every(([u,d])=>{
          v.set(u,0,d).applyMatrix4(m);
          const dx=v.x-p.x,dz=v.z-p.z;
          ray.ray.origin.set((dx*c-dz*s)/p.scaleX,15,(dx*s+dz*c)/p.scaleZ);
          const [hit]=ray.intersectObjects(pieces,false);
          if(!hit)return false;
          const overlap=(p.y+hit.point.y*p.scaleY-y)/m.elements[5];
          return overlap>0&&overlap<limit;
        });
      });
      assert.ok(supported,'unsupported or buried '+kind+' at '+[x,z]);
    }
  }
});

// Compare the final instance bounds. Use the exact geometry extents,
// including flared courses, end returns, projecting copings and cheeks.
function footprint(mesh,index){
  const g=mesh.geometry,m=new Matrix4();
  if(!g.boundingBox)g.computeBoundingBox();
  mesh.getMatrixAt(index,m);
  const axis=new Vector3().setFromMatrixColumn(m,0).normalize();
  const scale=new Vector3().setFromMatrixScale(m);
  const {x,z}=g.boundingBox.getCenter(new Vector3()).applyMatrix4(m);
  const size=g.boundingBox.getSize(new Vector3()).multiply(scale);
  return {x,z,w:size.x/2,d:size.z/2,c:axis.x,s:-axis.z,m};
}

function gap(a,b){
  const x=b.x-a.x,z=b.z-a.z,c=Math.abs(a.c*b.c+a.s*b.s),s=Math.abs(a.c*b.s-a.s*b.c);
  return Math.max(
    Math.abs(x*a.c-z*a.s)-a.w-b.w*c-b.d*s,
    Math.abs(z*a.c+x*a.s)-a.d-b.d*c-b.w*s,
    Math.abs(x*b.c-z*b.s)-b.w-a.w*c-a.d*s,
    Math.abs(z*b.c+x*b.s)-b.d-a.d*c-a.w*s,
  );
}

test('balcony rails and struts return to solid walls and clear neighbouring roofs',()=>{
  const material=new MeshBasicMaterial({side:DoubleSide});
  const walls=plan.archetypes.flatMap((arch,i)=>{
    const mesh=new Mesh(arch.wall,material);
    return plan.placements[i].map(p=>({p,mesh,bays:arch.recess.attributes}));
  });
  const batch=city.children.find(m=>m.name.startsWith('neighborhoods:addon-balcony-wood:'));
  assert.ok(batch.count>230&&batch.userData.filteredTrees);
  const ray=new Raycaster(new Vector3(),new Vector3(),0,.62);
  for(let j=0;j<batch.count;j++){
    const b=footprint(batch,j),{x,z,c,s,m}=b;
    const y=m.elements[13],scale=m.elements[5];
    let owners=0;
    for(const [i,house] of plan.houseColliders.entries()){
      const {cx,cz,rotY,halfW,halfD,minY,maxY}=house;
      if(Math.abs(cx-x)>17||Math.abs(cz-z)>17||minY>y+1.21*scale||maxY+1.65<y-.91*scale)continue;
      const distance=gap(b,{x:cx,z:cz,c:Math.cos(rotY),s:Math.sin(rotY),w:halfW,d:halfD});
      if(distance>.42)continue;
      owners++;
      const {mesh,p,bays}=walls[i];
      mesh.position.set(p.x,p.y,p.z);
      mesh.scale.set(p.scaleX,p.scaleY,p.scaleZ);
      mesh.rotation.y=rotY;
      mesh.updateMatrixWorld();
      let access=false;
      const toBalcony=m.clone().invert().multiply(mesh.matrixWorld);
      for(let k=0;k+5<bays.position.count;k+=6){
        if(bays.uv.getX(k)<1.5)continue;
        const centre=new Vector3().fromBufferAttribute(bays.position,k)
          .lerp(new Vector3().fromBufferAttribute(bays.position,k+2),.5).applyMatrix4(toBalcony);
        if(Math.abs(centre.x)<.001&&centre.z>.05&&centre.z<.15&&centre.y>.42&&centre.y<1.28)access=true;
      }
      assert.ok(access,'no upper opening at '+[x,z]);
      ray.ray.direction.set(-s,0,-c);
      for(const side of [-1,1])for(const [u,h] of [[1.008,-.82],[1.344,.94]]){
        ray.ray.origin.set(u*side,h,.59).applyMatrix4(m);
        const [hit]=ray.intersectObject(mesh);
        assert.ok(hit&&Math.abs(.59*scale-hit.distance-.055)<.001,'unsupported balcony at '+[x,z]);
      }
    }
    assert.equal(owners,1,'balcony against another property at '+[x,z]);
  }
});

test('cellar leaves clear the battered stone, their thresholds and the principal stairs',()=>{
  const steps=[],doors=[],p=new Vector3();
  city.traverse(m=>{
    if(!m.isInstancedMesh)return;
    const group=/^neighborhoods:cellar-stone:/.test(m.name)?doors:
      /^neighborhoods:(entry-stairs|contour-walls)/.test(m.name)?steps:null;
    if(group)for(let i=0;i<m.count;i++)group.push(footprint(m,i));
  });
  assert.ok(doors.length>145&&steps.length>=plan.stairBases.length);
  for(const {m,c,s} of doors){
    const {x,y,z}=p.set(0,-1.86,0).applyMatrix4(m);
    const wall=plan.basementSpots.find(t=>
      Math.abs(Math.sin(t.rotY)-s)+Math.abs(Math.cos(t.rotY)-c)<.0001&&
      Math.abs((x-t.x)*c-(z-t.z)*s)<t.scaleX*.5-.78&&
      Math.abs((x-t.x)*s+(z-t.z)*c-(.5+.04*(t.y-.24-y)/7.36)*t.scaleZ)<.0002);
    assert.ok(wall&&wall.y-m.elements[13]>.28,'sill at the masonry face below its coping');
    for(let i=-8;i<=8;i++)for(const d of [.04,.325]){
      p.set(.77*i/8,-1.86,d).applyMatrix4(m);
      const rise=p.y-atticaGround(p.x,p.z);
      assert.ok(rise>.02&&rise<.21,'buried or unsupported sill at '+[x,z]);
    }
    const landing={x:x+.64*s,z:z+.64*c,c,s,w:.78,d:.64};
    for(const step of steps){
      if(Math.abs(x-step.x)+Math.abs(z-step.z)>2*(step.w+step.d+2))continue;
      assert.ok(gap(landing,step)>.02,'blocked landing at '+[x,z]);
    }
  }
});

test('every entry flight meets the visible slope without burying the walking line',t=>{
  let checked=0;
  for(const tier of plan.stairTiers){
    const {nSteps,sideAccess}=tier;
    const {landing,tread}=sideAccess?turningLanding(nSteps):{landing:.36,tread:.31};
    const g=tier.geometry();
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    for(const p of tier.placements){
      const c=Math.cos(p.rotY),s=Math.sin(p.rotY);
      // Only the stone profile scales with the instance. The lateral
      // walking band and the 18 cm apron beyond its toe are in metres.
      assert.ok(p.scaleZ>0&&Number.isFinite(p.scaleZ));
      const bottom=(landing+(nSteps-1)*tread)*p.scaleZ;
      const grade=(d,u=0)=>atticaGround(p.x+s*d+c*u,p.z+c*d-s*u);
      const rise=p.scaleY*.185;
      assert.ok(rise>0&&rise<=.22,'tall riser at '+[p.x,p.z]);
      for(let i=0;i<nSteps;i++){
        const d=(i===0?landing*.5:landing+(i-.5)*tread)*p.scaleZ;
        const y=p.y-i*rise;
        assert.ok(y-grade(d)>.01,'buried tread at '+[p.x,p.z,i]);
      }
      const low=Math.min(grade(bottom),grade(bottom,-.31),grade(bottom,.31),grade(bottom+.18));
      const first=p.y-(nSteps-1)*rise;
      assert.ok(first>grade(bottom)&&first-low<=.22,'ground step at '+[p.x,p.z]);
      if(p.scaleZ!==1){
        const x=p.x+s*bottom,z=p.z+c*bottom;
        const id=plan.landings.findIndex(d=>d.rotY===p.rotY&&Math.hypot(x-d.x,z-d.z)<1e-6);
        assert.ok(id>=0,'landing disagrees with scaled flight at '+[x,z]);
        t.diagnostic(JSON.stringify({landing:id,upper:[p.x,p.z],toe:[x,z],nSteps,
          scaleZ:p.scaleZ,run:bottom,rise,apronRise:first-low}));
      }
      const foot=p.y+min.y*p.scaleY;
      for(const u of [-.94,.94])assert.ok(foot<grade(bottom,u*p.scaleX),'hanging stair '+[p.x,p.z]);
      // A turned flight can seat its final tread yet expose the far
      // corner under the cheek. Include the return into the landing.
      // Keep every original interval on shorter stones and cap the
      // installed spacing at 24 cm if an instance is stretched.
      const n=Math.ceil((max.z-min.z)*Math.max(1,p.scaleZ)/.24);
      for(let j=0;j<=n;j++){
        const z=(min.z+(max.z-min.z)*j/n)*p.scaleZ;
        for(const u of [min.x,0,max.x]){
          const x=p.x+s*z+c*u*p.scaleX,w=p.z+c*z-s*u*p.scaleX;
          assert.ok(foot+.04<atticaGround(x,w,soil),'exposed stair sole at '+[x,w]);
        }
      }
      checked++;
    }
  }
  assert.equal(checked,plan.stairBases.length);
});

test('stone stair bedding enters both the cheek and the soil without affecting the walk surface',()=>{
  const mesh=city.getObjectByName('neighborhoods:cheek-bedding');
  assert.ok(mesh.count>9000&&mesh.userData.filteredTrees&&mesh.receiveShadow);
  assert.ok(!mesh.userData.walkable&&!mesh.castShadow);
  // Bedding strips are made from the stair reservations. Check their
  // source length independently of the strip matrices, which already
  // include the fitted length when we sample the soil below.
  for(const {nSteps,sideAccess,placements} of plan.stairTiers){
    const {landing,tread}=sideAccess?turningLanding(nSteps):{landing:.36,tread:.31};
    for(const p of placements){
      if(p.scaleZ===1)continue;
      const depth=(landing+(nSteps-1)*tread)*p.scaleZ;
      const x=p.x+Math.sin(p.rotY)*depth/2,z=p.z+Math.cos(p.rotY)*depth/2;
      const base=plan.stairBases.find(b=>b.rotY===p.rotY&&Math.hypot(b.cx-x,b.cz-z)<1e-6);
      assert.ok(base&&Math.abs(2*base.halfD-depth)<1e-6,'bedding length at '+[p.x,p.z]);
    }
  }
  const matrix=new Matrix4(),p=new Vector3(),vertices=mesh.geometry.attributes.position;
  let inMelite=0;
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);
    assert.ok(matrix.determinant()>0);
    if(Math.hypot(matrix.elements[12]+747.49,matrix.elements[14]-146.73)<.1)inMelite++;
    for(let j=0;j<vertices.count;j+=3){
      p.fromBufferAttribute(vertices,j).applyMatrix4(matrix);
      assert.ok(vertices.getX(j)<0&&p.y>atticaGround(p.x,p.z)+.014);
      p.fromBufferAttribute(vertices,j+2).applyMatrix4(matrix);
      assert.ok(p.y<atticaGround(p.x,p.z)-.012);
    }
  }
  assert.equal(inMelite,1);
});

test('turning flights admit the terrace from the inside and retain their street-side coping',()=>{
  let count=0;
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,1);
  for(const tier of plan.stairTiers){
    const {sideAccess,nSteps}=tier;
    if(!sideAccess)continue;
    count+=tier.placements.length;
    const mesh=new Mesh(tier.geometry());
    const level=(x,z)=>{
      ray.ray.origin.set(x,.5,z);
      return ray.intersectObject(mesh)[0]?.point.y;
    };
    // The jamb axis is 35 cm along the head of the flight.
    for(const x of [1.04,.87,.52,.22,0])assert.ok(Math.abs(level(x*sideAccess,.35))<.0001);
    assert.ok(level(-sideAccess*1.04,.35)>.15);
    assert.ok(Math.abs(level(0,.52))<.0001);
    mesh.geometry.computeBoundingBox();
    assert.ok(Math.abs(mesh.geometry.boundingBox.max.z-(.36+(nSteps-1)*.31+.0075))<.0001);
  }
  assert.ok(count>1000);
});

test('contour retaining walls stop short of the streets, stepped platforms and household entrances',()=>{
  const contours=[],houses=[];
  city.traverse(m=>{
    if(!m.isInstancedMesh)return;
    const group=/^neighborhoods:(contour-walls|entry-stairs-contour):/.test(m.name)?contours:
      /^neighborhoods:(entry-stairs|stepped-terraces)/.test(m.name)?houses:null;
    if(group)for(let i=0;i<m.count;i++)group.push(footprint(m,i));
  });
  // Guards the size of the sample only. Since 24 December 2026 (B156) a length
  // is built only where it holds a bank and ends at something: 133 of 443 in the
  // city, 20 with 4 flights in the archived plan that this test builds.
  assert.ok(contours.length>=24&&houses.length>13000);
  for(const {pts,width} of ANCIENT_ROADS)for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[u,v]=pts[i],length=Math.hypot(u-x,v-z);
    if(length<.01)continue;
    houses.push({x:(x+u)/2,z:(z+v)/2,c:(u-x)/length,s:(z-v)/length,w:length/2,d:width/2});
  }
  for(const a of contours)for(const b of houses){
    const range=a.w+a.d+b.w+b.d+1;
    if(Math.abs(a.x-b.x)>range||Math.abs(a.z-b.z)>range)continue;
    assert.ok(gap(a,b)>.12,'blocked entrance at '+[a.x,a.z]);
  }
});

test('the player keeps footing over every worn nosing on contour stairs',async()=>{
  const {buildAthensCrowds}=await import('../src/living/crowds.js');
  const neighborhoods=city.getObjectByName('athens-hillside-contour-terraces');
  const {walkableHeightAt:walk}=buildAthensCrowds(null,{neighborhoods},{people:false,animals:false});
  const m=new Matrix4(),p=new Vector3();
  let checked=0;
  for(const mesh of neighborhoods.children){
    if(!mesh.userData.walkable)continue;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      // Cross every bevel at 1 cm intervals, including the traffic lanes near the cheeks.
      for(const offset of [-.82,-.24,0,.29,.78]){
        let previous;
        for(let j=0;j<405;j++){
          p.set(offset,0,.58+j*.01).applyMatrix4(m);
          const y=walk(p.x,p.z);
          if(j)assert.ok(Math.abs(y-previous)<.22,'exposed soil between treads at '+[p.x,p.z]);
          previous=y;checked++;
        }
      }
    }
  }
  assert.ok(checked>=4*5*404); // four flights, see the count of the walls above
});

test('every contour flight starts a riser below its own coping and seats every tread above soil',()=>{
  const contours=city.getObjectByName('athens-hillside-contour-terraces');
  const walls=[],flights=[];
  for(const mesh of contours.children){
    const list=mesh.userData.walkable?flights:walls;
    for(let i=0;i<mesh.count;i++)list.push(footprint(mesh,i));
  }
  assert.ok(flights.length>=4); // the others climbed over walls that held nothing (B156)
  const p=new Vector3();
  for(const flight of flights){
    const m=flight.m.elements,rise=m[5]*2.65/14;
    assert.ok(rise>.1&&rise<=.211);
    assert.ok(walls.some(w=>gap(flight,w)<0&&Math.abs(w.m.elements[13]+.95-m[13]-rise)<.0001));
    for(let j=0;j<14;j++)for(let i=-10;i<=10;i++){
      const {x,y,z}=p.set(i/10,-j*2.65/14,.54+.30*j).applyMatrix4(flight.m);
      assert.ok(y>soil(x,z));
      if(j===13){
        const toe=p.set(i/10,-j*2.65/14,4.75).applyMatrix4(flight.m);
        const first=toe.y-soil(toe.x,toe.z);
        assert.ok(first>0&&first<.22);
      }
    }
  }
});

test('gravel and bank plants meet the earth outside the Eridanos masonry and leave door paths clear',()=>{
  const {data,width}=approachTexture().image,scale=width/planSpan;
  const at=(x,z)=>2*(Math.floor((x-originX)*scale)+width*Math.floor((z-originZ)*scale));
  const batches=city.getObjectByName('neighborhoods:eridanos-verge').children;
  const m=new Matrix4(),v=new Vector3(),river=ANCIENT_STREAMS.eridanos;
  let checked=0,shaded=0;
  assert.equal(batches.length,3);
  for(const batch of batches){
    assert.ok(batch.userData.filteredTrees&&batch.userData.streetDetailMaxDist<=62);
    const p=batch.geometry.attributes.position;
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,m);
      const {x,z}=v.setFromMatrixPosition(m),k=at(x,z);
      assert.ok(data[k+1]<=13&&queryNearestRoad(x,z).clearance>.96);
      assert.ok(x<=-470||x>=-318);
      if(data[k]>80)shaded++;
      const dist=distToPolylineWithTangent(x,z,river.pts).dist;
      let low=Infinity,high=-Infinity,radius=0;
      for(let j=0;j<p.count;j++){
        v.fromBufferAttribute(p,j).applyMatrix4(m);
        // Outside the walls the brook has earth banks of their own above the core soil (B221, B266): the plants stand on those.
        const gap=v.y-Math.max(soil(v.x,v.z),atticaGround(v.x,v.z));
        low=Math.min(low,gap);
        high=Math.max(high,gap);
        radius=Math.max(radius,Math.hypot(v.x-x,v.z-z));
      }
      assert.ok(low<0&&high>.001);
      assert.ok(dist-radius>river.width/2+.925);
      checked++;
    }
  }
  assert.ok(checked>1600&&shaded>checked*.25);
});

function planBox(bounds,p){
  const c=Math.cos(p.rotY),s=Math.sin(p.rotY);
  const {min,max}=bounds,u=(min.x+max.x)*p.scaleX*.5,v=(min.z+max.z)*p.scaleZ*.5;
  return {x:p.x+c*u+s*v,z:p.z-s*u+c*v,w:(max.x-min.x)*p.scaleX*.5,
    d:(max.z-min.z)*p.scaleZ*.5,c,s};
}

test('neighbouring roofs and house walls clear across all districts',()=>{
  const plots=[];
  plan.archetypes.forEach(({wall,roof},i)=>{
    wall.computeBoundingBox();
    roof.computeBoundingBox();
    for(const p of plan.placements[i]){
      plots.push({wall:planBox(wall.boundingBox,p),roof:planBox(roof.boundingBox,p)});
    }
  });
  assert.equal(plots.length,plan.houseColliders.length);
  assert.ok(plots.length>5000);
  for(const part of ['wall','roof']){
    const list=plots.map(plot=>{
      const box=plot[part];
      const radius=Math.abs(box.c)*box.w+Math.abs(box.s)*box.d;
      return {...box,left:box.x-radius,right:box.x+radius};
    }).sort((a,b)=>a.left-b.left);
    for(let i=0;i<list.length;i++){
      const a=list[i];
      for(let j=i+1;j<list.length&&list[j].left<a.right;j++){
        const b=list[j];
        if(Math.abs(a.z-b.z)>a.w+b.w+a.d+b.d)continue;
        assert.ok(gap(a,b)>0,part+' overlap near '+[a.x,a.z,b.x,b.z]);
      }
    }
  }
});

test('all streets and bends clear the walls, socles, terrace foundations and stair cheeks',wallMoved,async()=>{
  const {roadTrace}=await import('../src/city/athens_master_plan.js');
  const parts=[];
  for(const [i,{wall,socle}] of plan.archetypes.entries()){
    wall.computeBoundingBox();
    socle.computeBoundingBox();
    const bounds=wall.boundingBox.clone().union(socle.boundingBox);
    for(const p of plan.placements[i])parts.push(planBox(bounds,p));
  }
  for(const tier of [plan.terraces,...plan.stairTiers]){
    const g=tier.geometry();
    g.computeBoundingBox();
    for(const p of tier.placements)parts.push(planBox(g.boundingBox,p));
    g.dispose();
  }
  const streets=[],ends=[];
  for(const road of ANCIENT_ROADS){
    const path=roadTrace(road);
    for(let i=0;i<path.length;i++){
      const [x,z]=path[i];
      ends.push({x,z,r:roadWidthAt(road,x,z)*.5});
      if(i===0)continue;
      const [a,b]=path[i-1],length=Math.hypot(x-a,z-b);
      if(!length)continue;
      streets.push({x:(x+a)*.5,z:(z+b)*.5,w:length*.5,d:road.width*.5,
        c:(x-a)/length,s:(b-z)/length,name:road.id});
    }
  }
  for(const p of parts){
    for(const road of streets){
      const reach=p.w+p.d+road.w+road.d;
      if(Math.abs(p.x-road.x)>reach||Math.abs(p.z-road.z)>reach)continue;
      assert.ok(gap(p,road)>0,'blocked '+road.name+' near '+[p.x,p.z]);
    }
    // Where two segments meet, an outside corner can be inside the
    // turning circle without entering either rectangular strip.
    for(const end of ends){
      const x=end.x-p.x,z=end.z-p.z;
      if(Math.max(Math.abs(x),Math.abs(z))>p.w+p.d+end.r)continue;
      const u=Math.max(0,Math.abs(x*p.c-z*p.s)-p.w);
      const v=Math.max(0,Math.abs(z*p.c+x*p.s)-p.d);
      assert.ok(u*u+v*v>end.r*end.r,'blocked bend near '+[end.x,end.z]);
    }
  }
});

test('stair courses wrap both cheeks and short returns at placed scale, clear of walking surfaces',()=>{
  for(const tier of plan.stairTiers){
    const g=tier.geometry();
    const {position:p,normal:n,cheekChart:chart}=g.attributes;
    const span=i=>.93*chart.getX(i)+chart.getY(i);
    let sides=0,returns=0,back=0;
    for(let i=0;i<p.count;i+=3){
      const outer=Math.max(Math.abs(p.getX(i)),Math.abs(p.getX(i+1)),Math.abs(p.getX(i+2)))>1.119;
      const cheek=outer&&Math.abs(n.getX(i))>.99;
      const rear=n.getZ(i)<-.99&&Math.abs(p.getZ(i)+.1475)<.00001;
      const end=rear||outer&&Math.abs(n.getZ(i))>.99;
      if(rear)back++;
      if(cheek)sides++;
      if(end)returns++;
      for(let j=i;j<i+3;j++){
        if(chart.getZ(j)<0){
          assert.ok(!cheek&&!end&&Math.abs(p.getX(j))<.941);
          assert.ok(chart.getX(j)>=0&&chart.getY(j)>=0);
          continue;
        }
        assert.equal(chart.getZ(j),Number(cheek||end));
        if(!chart.getZ(j))continue;
        const k=j===i+2?i:j+1;
        const run=Math.hypot(.93*(p.getX(j)-p.getX(k)),p.getZ(j)-p.getZ(k));
        assert.ok(Math.abs(Math.abs(span(j)-span(k))-run)<1e-5);
        if(rear)assert.ok(Math.abs(span(j)-.93*p.getX(j))<1e-5);
        if(Math.abs(p.getX(j))>1.119)
          assert.ok(Math.abs(span(j)-Math.sign(p.getX(j))*(.93*1.12+p.getZ(j)+.1475))<1e-5);
      }
    }
    assert.equal(back,6,'both cheeks and the wall between them');
    assert.ok(sides>=4&&returns>=10);
    g.dispose();
  }
});

test('dressed steps round each toe and enclose the stair in a single masonry shell',()=>{
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  let boxTriangles=0,triangleCount=0;
  for(const {nSteps,sideAccess,geometry,placements} of plan.stairTiers){
    const mesh=new Mesh(geometry());
    const p=mesh.geometry.attributes.position;
    const {landing,tread}=sideAccess?turningLanding(nSteps):{landing:.36,tread:.31};
    for(let i=0;i<nSteps;i++){
      const toe=landing+i*tread+.0075;
      ray.ray.origin.set(.27,.5,toe-.02);
      const top=ray.intersectObject(mesh);
      assert.equal(top.length,1);
      assert.ok(Math.abs(top[0].point.y+i*.185)<.00001);
      ray.ray.origin.z=toe-.004;
      const [edge]=ray.intersectObject(mesh);
      assert.ok(edge.face.normal.y>.80&&edge.face.normal.z>.3);
      assert.ok(edge.point.y<top[0].point.y);
    }
    // The area-weighted normals cancel around a solid.
    const a=new Vector3(),b=new Vector3(),c=new Vector3(),sum=new Vector3();
    for(let i=0;i<p.count;i+=3){
      a.fromBufferAttribute(p,i);
      b.fromBufferAttribute(p,i+1);
      c.fromBufferAttribute(p,i+2);
      const area=b.sub(a).cross(c.sub(a));
      assert.ok(area.length()>1e-7);
      sum.add(area);
    }
    assert.ok(sum.length()<1e-5);
    triangleCount+=p.count/3*placements.length;
    boxTriangles+=12*(nSteps+2*(nSteps<=2?1:Math.min(5,nSteps)))*placements.length;
  }
  assert.ok(triangleCount<boxTriangles*.95);
});

test('house stair nosings vary across the flight and the outside coping corners are broken in relief',()=>{
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  let flights=0;
  for(const {geometry,nSteps,placements,sideAccess} of plan.stairTiers){
    const mesh=new Mesh(geometry());
    const {uv,color}=mesh.geometry.attributes;
    for(let i=0;i<uv.count;i+=3){
      const u=j=>uv.getX(i+j)-uv.getX(i),v=j=>uv.getY(i+j)-uv.getY(i);
      assert.ok(Math.abs(u(1)*v(2)-u(2)*v(1))>1e-8,'collapsed stone projection');
    }
    if(color)continue; // The four market flights have a separately scalloped profile.
    const height=(x,z)=>{
      ray.ray.origin.set(x,1,z);
      return ray.intersectObject(mesh,false)[0].point.y;
    };
    const {landing,tread}=sideAccess?turningLanding(nSteps):{landing:.36,tread:.31};
    const toe=landing+(nSteps-1)*tread+.0075;
    for(const sign of [-1,1]){
      const crest=height(sign*1.119,toe-.08);
      const corner=height(sign*1.119,toe-.001);
      assert.ok(crest-corner>.002&&crest-corner<.07);
    }
    if(nSteps>=9){
      // At least two exposed returns on a high flight should be
      // chipped through the full width, including the inner edge.
      const length=toe+.1325,first=Math.max(length/5,landing+.14);
      let broken=0;
      for(let j=0;j<4;j++){
        const at=first+j*(length-first)/4-.1325;
        for(const sign of [-1,1]){
          if([.945,1.03,1.115].every(x=>height(sign*x,at-.105)-height(sign*x,at-.001)>.012))broken++;
        }
      }
      assert.ok(broken>=2,'square profile on '+nSteps+' steps');
    }
    let taper=0;
    for(let i=0;i<nSteps;i++){
      const lip=landing+i*tread+.0035;
      taper=Math.max(taper,Math.abs(height(.87,lip)-height(-.87,lip)));
    }
    assert.ok(taper>.0015,'machine-straight nosing on '+nSteps+' steps');
    flights+=placements.length;
  }
  assert.equal(flights,plan.stairBases.length-4);
});

test('close stair nosings wear down the walking line and leave the bed and side landings level',()=>{
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  let count=0;
  for(const {nSteps,sideAccess,geometry,placements} of plan.stairTiers){
    const g=geometry(true);
    if(g.hasAttribute('color'))continue;
    const mesh=new Mesh(g),plain=new Mesh(geometry());
    const {landing,tread}=sideAccess?turningLanding(nSteps):{landing:.36,tread:.31};
    const sample=(m,x,z)=>{
      ray.ray.origin.set(x,.5,z);
      const [hit]=ray.intersectObject(m,false);
      assert.ok(hit&&hit.face.normal.y>.7,'hole or steep edge');
      return hit.point.y;
    };
    for(let i=0;i<nSteps;i++){
      const toe=landing+i*tread+.0075;
      for(const x of [-.89,-.57,-.21,.03,.24,.51,.88]){
        assert.ok(Math.abs(sample(mesh,x,toe-.034)+i*.185)<1e-6);
        const worn=sample(mesh,x,toe-.002);
        const level=sample(plain,x,toe-.002);
        if(sideAccess&&i===0)assert.equal(worn,level);
        else{
          assert.ok(Math.abs(worn-level)<.024);
          if(x===.03)assert.ok(worn<level-.001);
        }
      }
    }
    count+=placements.length;
  }
  assert.equal(count,plan.stairBases.length-4);
});

test('tall stair backs have closed, illuminated cuts on both sides with the same seated tread profile',()=>{
  const shapes=new Set();
  city.traverse(m=>{
    if(/^neighborhoods:entry-stairs-(9|12|16|22|30)step:/.test(m.name)&&
        !m.geometry.hasAttribute('color'))shapes.add(m.geometry);
  });
  assert.ok(shapes.size>=15);
  for(const g of shapes){
    const far=distantHouseGeometry(g);
    const {position:p,normal:n,cheekChart:h,uv}=g.attributes;
    const halves=new Set(),sum=new Vector3(),a=new Vector3(),b=new Vector3(),c=new Vector3();
    const treads=mesh=>{
      const {position:p,cheekChart:h}=mesh.attributes;
      // At the cheeks all seats and lips must agree down to the last
      // float. Inside the opening only the close mesh has extra samples.
      const points=new Set();
      for(let i=0;i<p.count;i++)if(h.getZ(i)<0&&Math.abs(p.getX(i))>.93)
        points.add([p.getX(i),p.getY(i),p.getZ(i)].join('/'));
      return points;
    };
    assert.deepEqual(treads(g),treads(far));
    for(let i=0;i<p.count;i+=3){
      a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);
      const area=b.sub(a).cross(c.sub(a));
      assert.ok(area.length()>1e-7);
      sum.add(area);
      const du=k=>uv.getX(i+k)-uv.getX(i),dv=k=>uv.getY(i+k)-uv.getY(i);
      assert.ok(Math.abs(du(1)*dv(2)-du(2)*dv(1))>1e-8);
      if(n.getZ(i)<-.1&&Math.abs(n.getX(i))>.1){
        assert.ok(n.getX(i)*a.x>0&&h.getZ(i)===1);
        halves.add(Math.sign(a.x));
      }
    }
    assert.equal(halves.size,2);
    assert.ok(sum.length()<1e-5);
  }
});

test('every spring court has an open well, supported furnishings and a walkable approach',async()=>{
  const {AthensCollisionWorld}=await import('../src/core/collision_world.js');
  const {buildAthensCrowds}=await import('../src/living/crowds.js');
  const world=new AthensCollisionWorld();
  world.populateNeighborhoodHouses(plan.houseColliders);
  const arch=plan.archetypes[11],ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  const level=(part,x,z)=>{
    ray.ray.origin.set(x,3,z);
    return ray.intersectObject(new Mesh(arch[part]))[0]?.point.y;
  };
  assert.ok(Math.abs(level('socle',2.05,2.53)-.70)<.0001);
  assert.ok(Math.abs(level('recess',2.05,2.53)-.79)<.0001);
  assert.ok(Math.abs(level('socle',2.05,2.88)-1.64)<.0001);
  assert.ok(Math.abs(level('recess',1.5,-2.25)-1.465)<.0001);
  assert.ok(Math.abs(level('socle',-3.65,1.36)-1.244)<.0001);
  const courts=city.children.filter(m=>m.name.startsWith('neighborhoods:arch11-socle:'));
  assert.ok(courts.length>0&&courts.every(m=>m.userData.walkable));
  const neighborhoods={updateMatrixWorld(){},traverse(fn){courts.forEach(fn)}};
  const {walkableHeightAt}=buildAthensCrowds(null,{neighborhoods},{people:false});
  const sites=plan.placements[11];
  assert.ok(sites.length===plan.lots.filter(l=>l.role==="well").length&&sites.length>=40);
  assert.equal(plan.houseColliders.filter(h=>h.fixtures?.length===5).length,sites.length);
  for(const p of sites){
    const c=Math.cos(p.rotY),s=Math.sin(p.rotY),floor=p.y+.70*p.scaleY;
    const point=(u,v)=>[p.x+u*p.scaleX*c+v*p.scaleZ*s,p.z-u*p.scaleX*s+v*p.scaleZ*c];
    const hit=(u,v)=>world.resolveCapsule(...point(u,v),floor).hitTag;
    assert.equal(hit(2.05,2.64),'court:well');
    assert.equal(hit(-3.65,2.1),'court:bench');
    assert.equal(hit(-2.2,2.15),'court:jar'); // on the open side of the jar, clear of the bench
    for(const z of [1.63,2.25,3.65]){
      assert.equal(hit(0,z),null);
      assert.ok(Math.abs(walkableHeightAt(...point(0,z))-floor)<.003,'court at '+[p.x,p.z]);
    }
    assert.ok(Math.abs(walkableHeightAt(...point(2.05,2.25))-floor)<.003,'well cannot be climbed');
  }
});

test('the irregular terrace arrises form a continuous rim above the battered wall',()=>{
  const shapes=new Set();
  city.traverse(m=>{
    if(m.name.startsWith('neighborhoods:stepped-terraces:'))shapes.add(m.geometry);
  });
  assert.ok(shapes.size>=2);
  for(const g of shapes){
    const {position:p,normal:n}=g.attributes;
    const outline=new Set(),rim=new Set(),lip=new Set(),shoulders=new Set();
    const vertex=i=>[p.getX(i),p.getY(i),p.getZ(i)].join(',');
    let clipped=0;
    for(let i=0;i<p.count;i+=3){
      const outward=n.getX(i)*p.getX(i)+n.getZ(i)*p.getZ(i);
      assert.ok(outward>0||n.getY(i)>.999,'inverted facet at '+vertex(i));
      // The two triangles on an upright stone face share their diagonal.
      // A twist here catches the sun in a conspicuous triangular flash.
      if(p.getY(i)<-.25&&vertex(i)===vertex(i+3)&&vertex(i+2)===vertex(i+4)){
        const dot=n.getX(i)*n.getX(i+3)+n.getY(i)*n.getY(i+3)+n.getZ(i)*n.getZ(i+3);
        assert.ok(dot>.9999,'twisted stone at '+vertex(i));
      }
      if(n.getY(i)>.999)assert.ok(Math.abs(p.getY(i)+.02)<1e-6);
      for(let k=0;k<3;k++){
        const a=i+k,b=i+(k+1)%3;
        if(p.getY(a)<-7&&p.getY(b)<-7)continue; // open bottom beneath the soil
        const u=vertex(a),v=vertex(b);
        if(!outline.delete(v+'/'+u))outline.add(u+'/'+v);
        if(p.getY(a)>-.127&&p.getY(a)<-.026)rim.add(p.getY(a));
        if(p.getY(a)<-.25&&p.getY(a)>-3.5)shoulders.add(p.getY(a));
        if(p.getY(a)>-.03&&p.getZ(a)<-.5)lip.add(p.getZ(a));
        if(Math.abs(p.getX(a))>.502&&Math.abs(p.getZ(a))>.502&&p.getY(a)>-.03)clipped++;
      }
    }
    assert.equal(outline.size,0,'open seam in stone return');
    assert.ok(shoulders.size>=8,'the exposed corner needs breaks along its height');
    assert.ok(lip.size>=6,'the long coping edge needs uneven stone shoulders');
    assert.ok(rim.size>=12&&clipped>=4);
  }
});

test('sloping lane walls, cellar stones and farmyards keep their cut corners within the fitted spans',()=>{
  const groups=new Set();
  city.traverse(m=>{
    const key=/^neighborhoods:(contour-walls|cellar-stone|entry-stairs-contour|farmyard-stone):/.exec(m.name)?.[1];
    if(!key||groups.has(key))return;
    groups.add(key);
    const {position:p,hew:h}=m.geometry.attributes;
    assert.equal(h.count,p.count);
    let bevels=0;
    for(let i=0;i<h.count;i++){
      assert.ok(h.getX(i)>0&&h.getY(i)>0);
      if(key==='contour-walls')assert.ok(h.getX(i)<=1.041,'span counted twice in stone chart');
      if(h.getW(i)>0)bevels++;
    }
    assert.ok(bevels>30);
  });
  assert.equal(groups.size,4);
});

test('terrace walls and their projecting copings leave the neighbouring shutters and window stones clear',()=>{
  const decks=[];
  city.traverse(mesh=>{
    if(!mesh.isInstancedMesh||!mesh.name.startsWith('neighborhoods:stepped-terraces:'))return;
    const points=mesh.geometry.attributes.position;
    for(let i=0;i<mesh.count;i++){
      const m=new Matrix4();
      mesh.getMatrixAt(i,m);
      decks.push({m,points,...new Vector3().setFromMatrixPosition(m)});
    }
  });
  assert.equal(decks.length,plan.basementSpots.length);
  const tri=new Triangle(),intersections=[];
  for(const [i,arch] of plan.archetypes.entries()){
    const parts=shutterFaces(arch).map(({matrix,w,h})=>({
      name:'leaf',matrix,
      bounds:new Box3(new Vector3(-w*.5,-h*.5,-leafThickness),new Vector3(w*.5,h*.5,.045)),
    }));
    // Include the windows with closed shutters and the lintels above them.
    const {position:p,uv,normal}=arch.recess.attributes;
    for(let k=0;k+5<p.count;k+=6){
      if(uv.getX(k)<1.5)continue;
      const a=new Vector3().fromBufferAttribute(p,k),b=new Vector3().fromBufferAttribute(p,k+2);
      const w=Math.hypot(a.x-b.x,a.z-b.z),h=Math.abs(a.y-b.y);
      const matrix=new Matrix4().makeRotationY(Math.atan2(normal.getX(k),normal.getZ(k))).setPosition(a.lerp(b,.5));
      parts.push(
        {name:'sill',matrix,bounds:new Box3().setFromCenterAndSize(new Vector3(0,-h*.5-.065,.112),new Vector3(w+.28,.144,.349))},
        {name:'lintel',matrix,bounds:new Box3().setFromCenterAndSize(new Vector3(0,h*.5+.08,.097),new Vector3(w+.36,.176,.292))},
      );
    }
    for(const p of plan.placements[i]){
      const neighbours=decks.filter(t=>Math.abs(t.x-p.x)<24&&Math.abs(t.z-p.z)<24&&t.y>p.y+1);
      if(!neighbours.length)continue;
      const house=new Matrix4().makeRotationY(p.rotY).scale(new Vector3(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
      for(const {name,matrix,bounds} of parts){
        const part=house.clone().multiply(matrix),floor=part.elements[13]+bounds.min.y*p.scaleY;
        for(const {points,m,x,y,z} of neighbours){
          if(y-.02<floor)continue;
          const local=part.clone().invert().multiply(m);
          for(let k=0;k<points.count;k+=3){
            tri.setFromAttributeAndIndices(points,k,k+1,k+2);
            tri.a.applyMatrix4(local);
            tri.b.applyMatrix4(local);
            tri.c.applyMatrix4(local);
            if(!bounds.intersectsTriangle(tri))continue;
            intersections.push({name,i,x,z});
            break;
          }
        }
      }
    }
  }
  assert.deepEqual(intersections,[]);
});

test('entry steps, retaining walls, socles and raised terraces are actual shadow casters',()=>{
  const counts=[0,0,0,0,0];
  city.traverse(m=>{
    if(!m.isInstancedMesh)return;
    const key=m.name.startsWith('neighborhoods:entry-stairs-contour:') ? 4 : ['entry-stairs','contour-walls','stepped-terraces','socle'].findIndex(k=>m.name.includes(k));
    if(key<0)return;
    assert.ok(m.castShadow&&m.userData.castShadow!==false&&m.receiveShadow,m.name);
    assert.ok(m.userData.filteredTrees,m.name);
    counts[key]+=m.count;
  });
  assert.equal(counts[0],plan.stairBases.length);
  assert.equal(counts[2],plan.basementSpots.length);
  assert.equal(counts[3],plan.houseColliders.length);
  assert.ok(counts[1]>0&&counts[4]>0);
});

test('the same view and sun cuts apply to every opaque residential wall and roof',()=>{
  let walls=0,roofs=0;
  city.traverse(m=>{
    if(!m.isInstancedMesh||!m.userData.isNeighborhoodFull)return;
    assert.ok(m.userData.filteredTrees&&!m.material.transparent,m.name);
    if(m.name.includes('-roof:'))roofs+=m.count;
    if(m.name.includes('-wall:'))walls+=m.count;
  });
  assert.equal(walls,plan.houseColliders.length);
  assert.equal(roofs,walls);
});
